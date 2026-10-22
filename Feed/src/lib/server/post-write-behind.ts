import { randomUUID } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
import { valkeyCall, valkeySafe } from '$lib/server/valkey';
import type { valkey as ValkeyClient } from '$lib/server/valkey';

const POST_CACHE_TTL_SECONDS = 60;
const PUBLISH_QUEUE_KEY = 'posts:publish-after';
const PUBLISH_LOCK_KEY = 'posts:publish-worker-lock';
const PENDING_POST_PREFIX = 'posts:pending:';
const CACHED_POST_PREFIX = 'posts:cache:';
const USER_PENDING_POST_PREFIX = 'posts:user-pending:';
const WORKER_INTERVAL_MS = 2_000;
const WORKER_LOCK_MS = 30_000;

type QueuedPost = {
	userId: string;
	title: string;
	content: string;
};

let workerStarted = false;

/**
 * Puts a post on the write-behind queue.
 *
 * The whole transaction is bounded: a Valkey that is down fails this call
 * within a couple of seconds and the route reports it, instead of leaving
 * the publish action spinning.
 */
export async function queuePostForPublish(valkey: typeof ValkeyClient, post: QueuedPost) {
	const id = randomUUID();
	const payload = JSON.stringify(post);
	const dueAt = Date.now() + POST_CACHE_TTL_SECONDS * 1_000;

	// The expiring key is the short-lived cache entry. The pending key and sorted
	// set form a durable write-behind queue so expiration cannot discard the post.
	await valkeyCall('post queue write', async () => {
		await valkey
			.multi()
			.set(`${CACHED_POST_PREFIX}${id}`, payload, 'EX', POST_CACHE_TTL_SECONDS)
			.set(`${PENDING_POST_PREFIX}${id}`, payload)
			.zadd(PUBLISH_QUEUE_KEY, dueAt, id)
			.zadd(`${USER_PENDING_POST_PREFIX}${post.userId}`, dueAt, id)
			.exec();
	});

	return { id, publishAfter: new Date(dueAt).toISOString() };
}

/**
 * The posts a profile has queued but not published yet.
 *
 * Returns an empty list when the queue cannot be read, so a profile page
 * still shows the posts that are already in Supabase.
 */
export async function readPendingPosts(
	valkey: typeof ValkeyClient,
	userId: string
): Promise<Array<{ id: string; post: QueuedPost }>> {
	const ids = await valkeySafe<string[]>(
		'post queue read',
		() => valkey.zrange(`${USER_PENDING_POST_PREFIX}${userId}`, 0, -1),
		[]
	);

	const posts = await Promise.all(
		ids.map(async (id) => {
			const payload = await valkeySafe<string | null>(
				'post queue read',
				() => valkey.get(`${PENDING_POST_PREFIX}${id}`),
				null
			);
			if (!payload) return null;

			try {
				return { id, post: JSON.parse(payload) as QueuedPost };
			} catch {
				return null;
			}
		})
	);

	return posts.filter((post): post is { id: string; post: QueuedPost } => post !== null);
}

async function publishExpiredPosts(valkey: typeof ValkeyClient, supabase: SupabaseClient) {
	// Nothing to do while the connection is down or still being made. The
	// next poll (two seconds from now) will pick the queue up.
	if (valkey.status !== 'ready') return;

	const lockToken = randomUUID();
	const lock = await valkeyCall('post worker lock', () =>
		valkey.set(PUBLISH_LOCK_KEY, lockToken, 'PX', WORKER_LOCK_MS, 'NX')
	);
	if (lock !== 'OK') return;

	try {
		const duePostIds = await valkeyCall('post worker scan', () =>
			valkey.zrangebyscore(PUBLISH_QUEUE_KEY, '-inf', Date.now(), 'LIMIT', 0, 25)
		);

		for (const id of duePostIds) {
			const pendingKey = `${PENDING_POST_PREFIX}${id}`;
			const payload = await valkeyCall('post worker read', () => valkey.get(pendingKey));
			if (!payload) {
				await valkeySafe('post worker cleanup', () => valkey.zrem(PUBLISH_QUEUE_KEY, id), 0);
				continue;
			}

			try {
				const post = JSON.parse(payload) as QueuedPost;
				const { error } = await supabase.from('UserPosts32').insert(post);
				if (error) throw error;

				await valkeyCall('post worker commit', async () => {
					await valkey
						.multi()
						.del(pendingKey)
						.zrem(PUBLISH_QUEUE_KEY, id)
						.zrem(`${USER_PENDING_POST_PREFIX}${post.userId}`, id)
						.exec();
				});
				console.info(`Published cached post ${id} to Supabase.`);
			} catch (error) {
				// Keep the post queued and back off briefly before retrying.
				await valkeySafe(
					'post worker retry',
					() => valkey.zadd(PUBLISH_QUEUE_KEY, Date.now() + 10_000, id),
					0
				);
				console.error(`Could not publish cached post ${id}; it will retry:`, error);
			}
		}
	} finally {
		await valkeySafe(
			'post worker unlock',
			() =>
				valkey.eval(
					"if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end",
					1,
					PUBLISH_LOCK_KEY,
					lockToken
				),
			0
		);
	}
}

export function startPostWriteBehind(valkey: typeof ValkeyClient, supabase: SupabaseClient) {
	if (workerStarted) return;
	workerStarted = true;

	/**
	 * Whether a poll is still running.
	 *
	 * A slow Valkey must not let a new poll start on top of the previous one:
	 * that is how a queue of overlapping workers builds up and takes the
	 * process down. One poll at a time, always.
	 */
	let running = false;

	const poll = () => {
		if (running) return;
		running = true;

		void publishExpiredPosts(valkey, supabase)
			.catch((error) => {
				console.error('Post write-behind worker failed:', error);
			})
			.finally(() => {
				running = false;
			});
	};

	poll();
	const timer = setInterval(poll, WORKER_INTERVAL_MS);
	timer.unref?.();
}
