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

/**
 * What is actually stored in Valkey. The `clientId` makes publishing
 * idempotent: it maps to the unique index on UserPosts32."clientId", so a
 * replayed insert is rejected as a duplicate instead of creating a second row.
 */
type QueuedPostPayload = QueuedPost & { clientId: string };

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
	const payload = JSON.stringify({ ...post, clientId: id } satisfies QueuedPostPayload);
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

/**
 * Whether an insert failed because the row already exists.
 *
 * Supabase/PostgREST reports a unique-index violation as SQLSTATE 23505; the
 * message fallback covers drivers or proxies that drop the code.
 */
function isDuplicateKeyError(error: {
	code?: string | null;
	message?: string | null;
	details?: string | null;
}): boolean {
	if (error.code === '23505') return true;
	const text = `${error.message ?? ''} ${error.details ?? ''}`.toLowerCase();
	return text.includes('duplicate key') || text.includes('unique constraint');
}

/**
 * Removes a published post from the pending key and both sorted sets.
 */
async function clearQueuedPost(valkey: typeof ValkeyClient, id: string, userId: string) {
	await valkeyCall('post worker commit', async () => {
		await valkey
			.multi()
			.del(`${PENDING_POST_PREFIX}${id}`)
			.zrem(PUBLISH_QUEUE_KEY, id)
			.zrem(`${USER_PENDING_POST_PREFIX}${userId}`, id)
			.exec();
	});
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
				const parsed = JSON.parse(payload) as QueuedPostPayload;
				// Queue entries written before clientId existed still get a
				// stable idempotency key: the queue id never changes.
				const post: QueuedPostPayload = { ...parsed, clientId: parsed.clientId ?? id };
				const { error } = await supabase.from('UserPosts32').insert(post);

				if (error) {
					if (!isDuplicateKeyError(error)) throw error;

					// The row is already there, which means a previous attempt
					// inserted it but did not finish its cleanup. Treat it as
					// published and clear the queue entry.
					console.info(`Cached post ${id} (clientId ${post.clientId}) is already published.`);
					try {
						await clearQueuedPost(valkey, id, post.userId);
					} catch (cleanupError) {
						console.error(
							`Published post ${id} but could not clear its queue entry; the next attempt is harmless:`,
							cleanupError
						);
					}
					continue;
				}

				await clearQueuedPost(valkey, id, post.userId);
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
