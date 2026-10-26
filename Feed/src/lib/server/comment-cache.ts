import { valkey, valkeySafe } from '$lib/server/valkey';

/**
 * Valkey cache for assembled comment pages.
 *
 * Comments are read far more often than they are written, and the tree has to
 * be rebuilt from flat rows on every read. The cache stores two things:
 *
 *  - a page envelope (which root ids belong to a cursor/limit window, plus the
 *    total count), and
 *  - one assembled tree per root comment, with its replies already nested.
 *
 * A page response is then a cache read of the envelope plus a multi-get of the
 * root trees. A root that is not cached is rebuilt from the database and
 * written back, so one slow first page does not make every later page slow.
 *
 * Cached trees deliberately do not store like/dislike counts or the viewer's
 * own reaction. Those change constantly and are cheap to read in one query for
 * the page, so keeping them out means a reaction never invalidates the tree.
 *
 * Everything here is best-effort. `valkeySafe` turns a missing or broken Valkey
 * into a cache miss, never into a failed request.
 */

/** How long an unused page or tree stays in Valkey. Reads slide the window. */
export const COMMENT_CACHE_TTL_SECONDS = 30 * 60;

/** The version key outlives the entries it names, so a reset cannot resurrect them. */
const VERSION_TTL_SECONDS = 24 * 60 * 60;

function versionKey(postId: number): string {
	return `comments:version:${postId}`;
}

export function commentPageKey(
	postId: number,
	version: number,
	cursor: number,
	limit: number
): string {
	return `comments:page:${postId}:${version}:${cursor}:${limit}`;
}

export function commentRootKey(postId: number, version: number, rootId: number): string {
	return `comments:root:${postId}:${version}:${rootId}`;
}

export function commentRepliesKey(
	postId: number,
	version: number,
	commentId: number
): string {
	return `comments:replies:${postId}:${version}:${commentId}`;
}

/** The cache generation for a post. A write bumps it, orphaning every old key. */
export async function getCommentCacheVersion(postId: number): Promise<number> {
	const raw = await valkeySafe('comment cache version', () => valkey.get(versionKey(postId)), null);
	const version = Number(raw);
	return Number.isInteger(version) && version > 0 ? version : 0;
}

/**
 * Invalidates every cached page and tree for a post.
 *
 * The old entries are not deleted one by one. They keep their version in the
 * key, so the next read misses and rebuilds; the stale copies expire on their
 * own TTL.
 */
export async function invalidateCommentCache(postId: number): Promise<void> {
	await valkeySafe(
		'comment cache invalidate',
		async () => {
			await valkey
				.multi()
				.incr(versionKey(postId))
				.expire(versionKey(postId), VERSION_TTL_SECONDS)
				.exec();
			return 1;
		},
		0
	);
}

/** Reads and parses one JSON entry. A hit refreshes its 30-minute TTL. */
export async function readCommentCache<T>(key: string): Promise<T | null> {
	const raw = await valkeySafe('comment cache read', () => valkey.get(key), null);
	if (!raw) return null;

	// Sliding expiry: a page that is still being used is not thrown away.
	void valkeySafe('comment cache touch', () => valkey.expire(key, COMMENT_CACHE_TTL_SECONDS), 0);

	try {
		return JSON.parse(raw) as T;
	} catch {
		return null;
	}
}

export async function writeCommentCache(key: string, value: unknown): Promise<void> {
	const payload = JSON.stringify(value);
	await valkeySafe(
		'comment cache write',
		() => valkey.set(key, payload, 'EX', COMMENT_CACHE_TTL_SECONDS),
		'OK'
	);
}

/** One round trip for every root tree on a page. Missing keys come back as null. */
export async function readCommentCacheMany(keys: string[]): Promise<(string | null)[]> {
	if (!keys.length) return [];
	return valkeySafe(
		'comment cache read many',
		() => valkey.mget(keys),
		keys.map(() => null)
	);
}

/** Slides the TTL of every key that was just served from the cache. */
export async function touchCommentCacheMany(keys: string[]): Promise<void> {
	if (!keys.length) return;

	await valkeySafe(
		'comment cache touch many',
		async () => {
			const pipeline = valkey.multi();
			for (const key of keys) pipeline.expire(key, COMMENT_CACHE_TTL_SECONDS);
			await pipeline.exec();
			return 1;
		},
		0
	);
}
