import { randomUUID } from 'node:crypto';
import type { SupabaseClient } from '@supabase/supabase-js';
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

export async function queuePostForPublish(valkey: typeof ValkeyClient, post: QueuedPost) {
	const id = randomUUID();
	const payload = JSON.stringify(post);
	const dueAt = Date.now() + POST_CACHE_TTL_SECONDS * 1_000;

	// The expiring key is the short-lived cache entry. The pending key and sorted
	// set form a durable write-behind queue so expiration cannot discard the post.
	await valkey
		.multi()
		.set(`${CACHED_POST_PREFIX}${id}`, payload, 'EX', POST_CACHE_TTL_SECONDS)
		.set(`${PENDING_POST_PREFIX}${id}`, payload)
		.zadd(PUBLISH_QUEUE_KEY, dueAt, id)
		.zadd(`${USER_PENDING_POST_PREFIX}${post.userId}`, dueAt, id)
		.exec();

	return { id, publishAfter: new Date(dueAt).toISOString() };
}

async function publishExpiredPosts(valkey: typeof ValkeyClient, supabase: SupabaseClient) {
	const lockToken = randomUUID();
	const lock = await valkey.set(PUBLISH_LOCK_KEY, lockToken, 'PX', WORKER_LOCK_MS, 'NX');
	if (lock !== 'OK') return;

	try {
		const duePostIds = await valkey.zrangebyscore(
			PUBLISH_QUEUE_KEY,
			'-inf',
			Date.now(),
			'LIMIT',
			0,
			25
		);

		for (const id of duePostIds) {
			const pendingKey = `${PENDING_POST_PREFIX}${id}`;
			const payload = await valkey.get(pendingKey);
			if (!payload) {
				await valkey.zrem(PUBLISH_QUEUE_KEY, id);
				continue;
			}

			try {
				const post = JSON.parse(payload) as QueuedPost;
				const { error } = await supabase.from('UserPosts32').insert(post);
				if (error) throw error;

				await valkey
					.multi()
					.del(pendingKey)
					.zrem(PUBLISH_QUEUE_KEY, id)
					.zrem(`${USER_PENDING_POST_PREFIX}${post.userId}`, id)
					.exec();
				console.info(`Published cached post ${id} to Supabase.`);
			} catch (error) {
				// Keep the post queued and back off briefly before retrying.
				await valkey.zadd(PUBLISH_QUEUE_KEY, Date.now() + 10_000, id);
				console.error(`Could not publish cached post ${id}; it will retry:`, error);
			}
		}
	} finally {
		await valkey.eval(
			"if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end",
			1,
			PUBLISH_LOCK_KEY,
			lockToken
		);
	}
}

export function startPostWriteBehind(valkey: typeof ValkeyClient, supabase: SupabaseClient) {
	if (workerStarted) return;
	workerStarted = true;

	const poll = () => {
		void publishExpiredPosts(valkey, supabase).catch((error) => {
			console.error('Post write-behind worker failed:', error);
		});
	};

	poll();
	const timer = setInterval(poll, WORKER_INTERVAL_MS);
	timer.unref?.();
}
