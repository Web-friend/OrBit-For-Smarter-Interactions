import { and, or } from '@prisma/orm-postgres/orm-client';
import { connectDatabase, db } from '$lib/server/db';
import {
	commentPageKey,
	commentRepliesKey,
	commentRootKey,
	getCommentCacheVersion,
	readCommentCache,
	readCommentCacheMany,
	touchCommentCacheMany,
	writeCommentCache
} from '$lib/server/comment-cache';
import type { Comment, CommentPage } from '$lib/types/comment';

/** Main comments loaded per page. */
export const COMMENT_PAGE_SIZE = 10;

/** A client may ask for a bigger window when restoring a cached thread. */
export const MAX_COMMENT_PAGE_SIZE = 50;

/** Replies shown under a node before "view all replies" is offered. */
export const REPLIES_PER_NODE = 3;

type CommentRow = {
	id: number;
	content: string;
	authorId: number;
	postId: number;
	parentId: number | null;
	rootId: number | null;
	depth: number;
	path: string | null;
	createdAt: string;
	updatedAt: string;
	author: { id: number; name: string | null; username: string | null };
};

type ReactionCounts = { likes: number; dislikes: number };

type ReactionMaps = {
	counts: Map<number, ReactionCounts>;
	viewer: Map<number, 'LIKE' | 'DISLIKE'>;
};

export type LoadCommentPageInput = {
	postId: number;
	viewerId: number | null;
	/** The last root comment id from the previous page. `0` starts at the top. */
	cursor?: number;
	limit?: number;
};

function toIso(value: string): string {
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? value : date.toISOString();
}

function buildNode(
	row: CommentRow,
	counts: ReactionCounts,
	viewerReaction: 'LIKE' | 'DISLIKE' | null
): Comment {
	return {
		id: row.id,
		content: row.content,
		authorId: row.authorId,
		postId: row.postId,
		parentId: row.parentId,
		depth: row.depth,
		path: row.path,
		rootId: row.rootId,
		createdAt: toIso(row.createdAt),
		updatedAt: toIso(row.updatedAt),
		author: {
			id: row.author.id,
			name: row.author.name,
			username: row.author.username
		},
		stats: { likes: counts.likes, dislikes: counts.dislikes, replies: 0 },
		userReaction: viewerReaction,
		replies: []
	};
}

/**
 * Turns flat rows into the tree the UI recurses on.
 *
 * Every direct child is counted in `stats.replies`, but only the first
 * `REPLIES_PER_NODE` are attached when `truncate` is on. That is what makes
 * "view all N replies" possible without sending the whole branch.
 */
function assembleRows(rows: CommentRow[], truncate: boolean): Comment[] {
	const nodes = new Map<number, Comment>();

	for (const row of rows) {
		nodes.set(row.id, buildNode(row, { likes: 0, dislikes: 0 }, null));
	}

	const roots: Comment[] = [];

	for (const row of rows) {
		const node = nodes.get(row.id)!;
		const parent = row.parentId == null ? null : nodes.get(row.parentId);

		if (parent) {
			parent.stats!.replies += 1;
			if (!truncate || parent.replies.length < REPLIES_PER_NODE) {
				parent.replies.push(node);
			}
			continue;
		}

		if (row.depth === 0) {
			roots.push(node);
			continue;
		}

		// A reply whose parent was deleted. It still belongs to its main
		// comment, so keep it visible there instead of dropping the branch.
		const root = row.rootId == null ? null : nodes.get(row.rootId);
		if (root) {
			root.stats!.replies += 1;
			if (!truncate || root.replies.length < REPLIES_PER_NODE) {
				root.replies.push(node);
			}
		}
	}

	return roots;
}

/** Builds one node and its descendants, leaving the node itself as the root. */
function assembleSubtree(rows: CommentRow[], targetId: number): Comment | null {
	const nodes = new Map<number, Comment>();

	for (const row of rows) {
		nodes.set(row.id, buildNode(row, { likes: 0, dislikes: 0 }, null));
	}

	for (const row of rows) {
		if (row.id === targetId) continue;

		const node = nodes.get(row.id)!;
		const parent = row.parentId == null ? null : nodes.get(row.parentId);

		if (parent) {
			parent.stats!.replies += 1;
			parent.replies.push(node);
		}
	}

	return nodes.get(targetId) ?? null;
}

/** Keeps a node's first few replies, recursively. */
function truncateReplies(node: Comment, keep: number): void {
	node.replies = node.replies.slice(0, keep);
	for (const reply of node.replies) truncateReplies(reply, keep);
}

function collectIds(nodes: Comment[], into = new Set<number>()): Set<number> {
	for (const node of nodes) {
		into.add(node.id);
		collectIds(node.replies, into);
	}
	return into;
}

async function loadReactionMaps(ids: number[], viewerId: number | null): Promise<ReactionMaps> {
	const counts = new Map<number, ReactionCounts>();
	const viewer = new Map<number, 'LIKE' | 'DISLIKE'>();

	if (!ids.length) return { counts, viewer };

	const reactions = await db.orm.public.Reaction.where((reaction) =>
		and(reaction.itemType.eq('comment'), reaction.itemId.in(ids))
	)
		.select('itemId', 'value', 'userId')
		.all();

	for (const reaction of reactions) {
		const entry = counts.get(reaction.itemId) ?? { likes: 0, dislikes: 0 };

		if (reaction.value === 'LIKE') entry.likes += 1;
		else if (reaction.value === 'DISLIKE') entry.dislikes += 1;
		counts.set(reaction.itemId, entry);

		if (
			viewerId !== null &&
			reaction.userId === viewerId &&
			(reaction.value === 'LIKE' || reaction.value === 'DISLIKE')
		) {
			viewer.set(reaction.itemId, reaction.value);
		}
	}

	return { counts, viewer };
}

/** Applies the live reaction counts and the viewer's own pick to a tree. */
function applyReactions(nodes: Comment[], maps: ReactionMaps): void {
	for (const node of nodes) {
		const counts = maps.counts.get(node.id) ?? { likes: 0, dislikes: 0 };
		node.stats = {
			likes: counts.likes,
			dislikes: counts.dislikes,
			replies: node.stats?.replies ?? 0
		};
		node.userReaction = maps.viewer.get(node.id) ?? null;
		applyReactions(node.replies, maps);
	}
}

async function overlayReactions(nodes: Comment[], viewerId: number | null): Promise<Comment[]> {
	const ids = [...collectIds(nodes)];
	const maps = await loadReactionMaps(ids, viewerId);
	applyReactions(nodes, maps);
	return nodes;
}

/** Every comment on a post, fully nested. Used by tests and small threads. */
export async function loadComments(postId: number, viewerId: number | null): Promise<Comment[]> {
	await connectDatabase();

	const rows = await db.orm.public.Comment.where({ postId })
		.include('author')
		.orderBy((comment) => comment.id.asc())
		.all();

	if (!rows.length) return [];

	const roots = assembleRows(rows as CommentRow[], false);
	return overlayReactions(roots, viewerId);
}

type PageEnvelope = {
	rootIds: number[];
	nextCursor: number | null;
	hasMore: boolean;
	total: number;
};

async function loadPageEnvelope(
	postId: number,
	cursor: number,
	limit: number
): Promise<PageEnvelope> {
	// One extra root tells us whether another page exists without a second
	// query, the same trick the post feed uses.
	const rows = await db.orm.public.Comment.where((comment) => {
		const base = and(comment.postId.eq(postId), comment.parentId.isNull());
		return cursor > 0 ? and(base, comment.id.gt(cursor)) : base;
	})
		.select('id')
		.orderBy((comment) => comment.id.asc())
		.limit(limit + 1)
		.all();

	const hasMore = rows.length > limit;
	const rootIds = rows.slice(0, limit).map((row) => row.id);

	const counted = await db.orm.public.Comment.where({ postId }).aggregate((aggregate) => ({
		total: aggregate.count()
	}));

	return {
		rootIds,
		nextCursor: hasMore ? (rootIds.at(-1) ?? null) : null,
		hasMore,
		total: counted.total
	};
}

async function loadRootTrees(
	postId: number,
	version: number,
	rootIds: number[]
): Promise<Comment[]> {
	if (!rootIds.length) return [];

	const keys = rootIds.map((rootId) => commentRootKey(postId, version, rootId));
	const cached = await readCommentCacheMany(keys);
	const trees = new Map<number, Comment>();
	const missing: number[] = [];
	const hitKeys: string[] = [];

	rootIds.forEach((rootId, index) => {
		const raw = cached[index];
		if (!raw) {
			missing.push(rootId);
			return;
		}

		try {
			trees.set(rootId, JSON.parse(raw) as Comment);
			hitKeys.push(keys[index]);
		} catch {
			missing.push(rootId);
		}
	});

	if (missing.length) {
		const rows = await db.orm.public.Comment.where((comment) =>
			and(comment.postId.eq(postId), or(comment.id.in(missing), comment.rootId.in(missing)))
		)
			.include('author')
			.orderBy((comment) => comment.id.asc())
			.all();

		const grouped = new Map<number, CommentRow[]>();

		for (const row of rows as CommentRow[]) {
			const rootId = missing.includes(row.id) ? row.id : row.rootId;
			if (rootId == null || !missing.includes(rootId)) continue;

			const group = grouped.get(rootId) ?? [];
			group.push(row);
			grouped.set(rootId, group);
		}

		await Promise.all(
			missing.map(async (rootId) => {
				const group = grouped.get(rootId);
				if (!group?.length) return;

				const [tree] = assembleRows(group, true);
				if (!tree) return;

				trees.set(rootId, tree);
				await writeCommentCache(commentRootKey(postId, version, rootId), tree);
			})
		);
	}

	void touchCommentCacheMany(hitKeys);

	return rootIds.map((rootId) => trees.get(rootId)).filter((tree): tree is Comment => !!tree);
}

/**
 * Loads one page of main comments, with the first few replies under each.
 *
 * The page is served from Valkey when possible. Only the tree structure is
 * cached; the like/dislike counts and the viewer's own reaction are read live
 * in a single query for every comment on the page.
 */
export async function loadCommentPage({
	postId,
	viewerId,
	cursor = 0,
	limit = COMMENT_PAGE_SIZE
}: LoadCommentPageInput): Promise<CommentPage> {
	await connectDatabase();

	const safeLimit = Math.min(Math.max(1, Math.trunc(limit)), MAX_COMMENT_PAGE_SIZE);
	const safeCursor = Number.isInteger(cursor) && cursor > 0 ? cursor : 0;

	const version = await getCommentCacheVersion(postId);
	const pageKey = commentPageKey(postId, version, safeCursor, safeLimit);

	let envelope = await readCommentCache<PageEnvelope>(pageKey);

	if (!envelope) {
		envelope = await loadPageEnvelope(postId, safeCursor, safeLimit);
		await writeCommentCache(pageKey, envelope);
	}

	const comments = await loadRootTrees(postId, version, envelope.rootIds);
	await overlayReactions(comments, viewerId);

	return {
		comments,
		nextCursor: envelope.nextCursor,
		hasMore: envelope.hasMore,
		total: envelope.total
	};
}

/**
 * Expands one node: every direct reply, each still showing its first few
 * children. The result replaces the truncated `replies` array in the UI.
 */
export async function loadCommentReplies({
	commentId,
	viewerId
}: {
	commentId: number;
	viewerId: number | null;
}): Promise<Comment[]> {
	await connectDatabase();

	const target = await db.orm.public.Comment.where({ id: commentId }).first();
	if (!target) return [];

	const version = await getCommentCacheVersion(target.postId);
	const key = commentRepliesKey(target.postId, version, commentId);
	const cached = await readCommentCache<Comment[]>(key);

	if (cached) {
		await overlayReactions(cached, viewerId);
		return cached;
	}

	const rows = target.path
		? await db.orm.public.Comment.where((comment) =>
				and(comment.postId.eq(target.postId), comment.path.like(`${target.path}%`))
			)
				.include('author')
				.orderBy((comment) => comment.id.asc())
				.all()
		: await db.orm.public.Comment.where({ postId: target.postId })
				.include('author')
				.orderBy((comment) => comment.id.asc())
				.all();

	const tree = assembleSubtree(rows as CommentRow[], commentId);
	const replies = tree?.replies ?? [];

	// The direct replies are all here; only their own children are truncated.
	for (const reply of replies) {
		truncateReplies(reply, REPLIES_PER_NODE);
	}

	await writeCommentCache(key, replies);
	await overlayReactions(replies, viewerId);

	return replies;
}

/** One freshly created (or edited) comment, with author and live counts. */
export async function loadCommentById({
	commentId,
	viewerId
}: {
	commentId: number;
	viewerId: number | null;
}): Promise<Comment | null> {
	await connectDatabase();

	const row = await db.orm.public.Comment.where({ id: commentId }).include('author').first();
	if (!row) return null;

	const replies = await db.orm.public.Comment.where({ parentId: commentId }).aggregate((aggregate) => ({
		total: aggregate.count()
	}));

	const node = buildNode(row as CommentRow, { likes: 0, dislikes: 0 }, null);
	node.stats!.replies = replies.total;

	await overlayReactions([node], viewerId);

	return node;
}
