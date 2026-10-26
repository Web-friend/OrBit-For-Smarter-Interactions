import { connectDatabase, db } from '$lib/server/db';
import { getReactionCounts, getUserReaction } from '$lib/server/AddLikeDislikeComment';

/** The author fields a comment card can render. There is no avatar column yet. */
export interface CommentAuthor {
	id: number;
	name: string | null;
	username: string | null;
}

export interface CommentProps {
	id: number;
	content: string;
	/** ISO timestamp, matching the chat message shape. */
	createdAt: string;
	author: CommentAuthor;
	stats: {
		likes: number;
		dislikes: number;
		replies: number;
	};
	/** Whether the signed-in user already liked or disliked this comment. */
	userReaction: 'LIKE' | 'DISLIKE' | null;
}

export async function getCommentProps(
	commentId: number,
	userId: number
): Promise<CommentProps | null> {
	await connectDatabase();

	const comment = await db.orm.public.Comment.where({ id: commentId }).include('author').first();

	if (!comment) return null;

	const [reactions, replies, storedReaction] = await Promise.all([
		getReactionCounts({ itemId: commentId, itemType: 'comment' }),
		db.orm.public.Comment.where({ parentId: commentId }).aggregate((a) => ({
			total: a.count()
		})),
		getUserReaction({ itemId: commentId, itemType: 'comment', userId })
	]);

	return {
		id: comment.id,
		content: comment.content,
		createdAt: new Date(comment.createdAt).toISOString(),
		author: {
			id: comment.author.id,
			name: comment.author.name,
			username: comment.author.username
		},
		stats: {
			likes: reactions.likes,
			dislikes: reactions.dislikes,
			replies: replies.total
		},
		userReaction: storedReaction === 'LIKE' || storedReaction === 'DISLIKE' ? storedReaction : null
	};
}
