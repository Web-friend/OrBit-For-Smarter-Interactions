import { randomUUID } from 'node:crypto';

//#region src/lib/server/post-write-behind.ts
var POST_CACHE_TTL_SECONDS = 60;
var PUBLISH_QUEUE_KEY = "posts:publish-after";
var PUBLISH_LOCK_KEY = "posts:publish-worker-lock";
var PENDING_POST_PREFIX = "posts:pending:";
var CACHED_POST_PREFIX = "posts:cache:";
var USER_PENDING_POST_PREFIX = "posts:user-pending:";
var WORKER_INTERVAL_MS = 2e3;
var WORKER_LOCK_MS = 3e4;
var workerStarted = false;
async function queuePostForPublish(valkey, post) {
	const id = randomUUID();
	const payload = JSON.stringify(post);
	const dueAt = Date.now() + POST_CACHE_TTL_SECONDS * 1e3;
	await valkey.multi().set(`${CACHED_POST_PREFIX}${id}`, payload, "EX", POST_CACHE_TTL_SECONDS).set(`${PENDING_POST_PREFIX}${id}`, payload).zadd(PUBLISH_QUEUE_KEY, dueAt, id).zadd(`${USER_PENDING_POST_PREFIX}${post.userId}`, dueAt, id).exec();
	return {
		id,
		publishAfter: new Date(dueAt).toISOString()
	};
}
async function publishExpiredPosts(valkey, supabase) {
	const lockToken = randomUUID();
	if (await valkey.set(PUBLISH_LOCK_KEY, lockToken, "PX", WORKER_LOCK_MS, "NX") !== "OK") return;
	try {
		const duePostIds = await valkey.zrangebyscore(PUBLISH_QUEUE_KEY, "-inf", Date.now(), "LIMIT", 0, 25);
		for (const id of duePostIds) {
			const pendingKey = `${PENDING_POST_PREFIX}${id}`;
			const payload = await valkey.get(pendingKey);
			if (!payload) {
				await valkey.zrem(PUBLISH_QUEUE_KEY, id);
				continue;
			}
			try {
				const post = JSON.parse(payload);
				const { error } = await supabase.from("UserPosts32").insert(post);
				if (error) throw error;
				await valkey.multi().del(pendingKey).zrem(PUBLISH_QUEUE_KEY, id).zrem(`${USER_PENDING_POST_PREFIX}${post.userId}`, id).exec();
				console.info(`Published cached post ${id} to Supabase.`);
			} catch (error) {
				await valkey.zadd(PUBLISH_QUEUE_KEY, Date.now() + 1e4, id);
				console.error(`Could not publish cached post ${id}; it will retry:`, error);
			}
		}
	} finally {
		await valkey.eval("if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) else return 0 end", 1, PUBLISH_LOCK_KEY, lockToken);
	}
}
function startPostWriteBehind(valkey, supabase) {
	if (workerStarted) return;
	workerStarted = true;
	const poll = () => {
		publishExpiredPosts(valkey, supabase).catch((error) => {
			console.error("Post write-behind worker failed:", error);
		});
	};
	poll();
	setInterval(poll, WORKER_INTERVAL_MS).unref?.();
}

export { queuePostForPublish as q, startPostWriteBehind as s };
//# sourceMappingURL=post-write-behind.js-BgCXdSRA.js.map
