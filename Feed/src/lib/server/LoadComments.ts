import { and } from '@prisma/orm-postgres/orm-client';
import { connectDatabase, db } from '$lib/server/db';
import type { Comment } from '$lib/types/comment';

/**
 * Loads every comment on a post and assembles the reply tree.
 *
 * The database stores the adjacency list (`parentId`); this function turns
 * those flat rows into the nested `replies` shape the UI recurses on.
 */
export async function loadComments(postId: number, userId: number): Promise<Comment[]> {
	await connectDatabase();

	const rows = await db.orm.public.Comment.where({ postId })
		.include('author')
		.orderBy((c) => c.createdAt.asc())
		.all();

	if (!rows.length) return [];

	const ids = rows.map((row) => row.id);

	// Every reaction on the thread, plus the viewer's own pick, in one query.
	const reactions = await db.orm.public.Reaction.where((r) =>
		and(r.itemType.eq('comment'), r.itemId.in(ids))
	)
		.select('itemId', 'value', 'userId')
		.all();

	const stats = new Map<number, { likes: number; dislikes: number }>();
	const viewerReaction = new Map<number, 'LIKE' | 'DISLIKE'>();

	for (const reaction of reactions) {
		const counts = stats.get(reaction.itemId) ?? { likes: 0, dislikes: 0 };

		if (reaction.value === 'LIKE') counts.likes += 1;
		else if (reaction.value === 'DISLIKE') counts.dislikes += 1;
		stats.set(reaction.itemId, counts);

		if (reaction.userId === userId && (reaction.value === 'LIKE' || reaction.value === 'DISLIKE')) {
			viewerReaction.set(reaction.itemId, reaction.value);
		}
	}

	// Pass 1: create every node, so a child never needs its parent to exist yet.
	const nodes = new Map<number, Comment>();

	for (const row of rows) {
		const counts = stats.get(row.id) ?? { likes: 0, dislikes: 0 };

		nodes.set(row.id, {
			id: row.id,
			content: row.content,
			authorId: row.authorId,
			postId: row.postId,
			parentId: row.parentId,
			depth: row.depth,
			path: row.path,
			rootId: row.rootId,
			createdAt: new Date(row.createdAt).toISOString(),
			updatedAt: new Date(row.updatedAt).toISOString(),
			author: {
				id: row.author.id,
				name: row.author.name,
				username: row.author.username
			},
			stats: { likes: counts.likes, dislikes: counts.dislikes, replies: 0 },
			userReaction: viewerReaction.get(row.id) ?? null,
			replies: []
		});
	}

	// Pass 2: link children to parents.
	const roots: Comment[] = [];

	for (const row of rows) {
		const node = nodes.get(row.id)!;
		const parent = row.parentId == null ? null : nodes.get(row.parentId);

		if (parent) {
			parent.replies.push(node);
			if (parent.stats) parent.stats.replies += 1;
		} else {
			roots.push(node);
		}
	}

	return roots;
}
