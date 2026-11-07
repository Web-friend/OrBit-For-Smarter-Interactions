import { connectDatabase, db } from '$lib/server/db';
import { invalidateCommentCache } from '$lib/server/comment-cache';
import type { Models } from '../../../prisma/contract';

/** What a reaction can point at. Add the new entity name here when one is added. */
export type ReactionItemType = 'post' | 'comment' | 'community_post';

/** The stored `InteractionType` enum: 'LIKE' | 'DISLIKE' | 'COMMENT'. */
export type InteractionValue = Models.public_Reaction['value'];

/** Identifies the one row a user is allowed to have per item. */
export interface ReactionInput {
	itemId: number;
	itemType: ReactionItemType;
	userId: number;
}

async function findReaction({ itemId, itemType, userId }: ReactionInput) {
	return db.orm.public.Reaction.where({ userId, itemType, itemId }).first();
}

/**
 * Adds a reaction, or changes it when the user already reacted to this item.
 * The unique key is `[userId, itemType, itemId]`, so a second row is never
 * created for the same user and item.
 */
export async function setReaction(
	{ itemId, itemType, userId }: ReactionInput,
	value: InteractionValue
): Promise<void> {
	await connectDatabase();

	const existing = await findReaction({ itemId, itemType, userId });

	if (!existing) {
		await db.orm.public.Reaction.create({ userId, itemType, itemId, value });
		return;
	}

	if (existing.value !== value) {
		await db.orm.public.Reaction.where({ id: existing.id }).update({ value });
	}
}

/** Removes whatever reaction the user has on this item, if any. */
export async function removeReaction(input: ReactionInput): Promise<void> {
	await connectDatabase();

	await db.orm.public.Reaction.where({
		userId: input.userId,
		itemType: input.itemType,
		itemId: input.itemId
	}).delete();
}

/**
 * The button behaviour: clicking the same reaction twice removes it, clicking
 * the other one switches the stored value. Returns the reaction now stored, or
 * `null` when the click removed it.
 */
export async function toggleReaction(
	input: ReactionInput,
	value: Exclude<InteractionValue, 'COMMENT'>
): Promise<InteractionValue | null> {
	await connectDatabase();

	const existing = await findReaction(input);

	if (!existing) {
		await db.orm.public.Reaction.create({ ...input, value });
		return value;
	}

	if (existing.value === value) {
		await db.orm.public.Reaction.where({ id: existing.id }).delete();
		return null;
	}

	await db.orm.public.Reaction.where({ id: existing.id }).update({ value });
	return value;
}

/** Counts for the card footer. `COMMENT` rows are not counted here. */
export async function getReactionCounts({
	itemId,
	itemType
}: Pick<ReactionInput, 'itemId' | 'itemType'>): Promise<{ likes: number; dislikes: number }> {
	await connectDatabase();

	const [likes, dislikes] = await Promise.all([
		db.orm.public.Reaction.where({ itemId, itemType, value: 'LIKE' }).aggregate((a) => ({
			total: a.count()
		})),
		db.orm.public.Reaction.where({ itemId, itemType, value: 'DISLIKE' }).aggregate((a) => ({
			total: a.count()
		}))
	]);

	return { likes: likes.total, dislikes: dislikes.total };
}

/** What the signed-in user already picked, so the buttons can render as active. */
export async function getUserReaction(input: ReactionInput): Promise<InteractionValue | null> {
	await connectDatabase();

	const reaction = await findReaction(input);
	return reaction?.value ?? null;
}

export interface CommentInput {
	authorId: number;
	content: string;
	postId: number;
	/** Set when this comment is a reply to another comment. */
	parentId?: number | null;
}

/**
 * Comments live in their own table, not in `Reaction`. `itemType`/`itemId` are
 * only for like/dislike; the `COMMENT` enum value and `Reaction.content` are
 * left unused.
 */
export async function addComment({ authorId, content, postId, parentId }: CommentInput) {
	await connectDatabase();

	const parent =
		parentId == null ? null : await db.orm.public.Comment.where({ id: parentId }).first();

	if (parentId != null && !parent) {
		throw new Error(`Parent comment ${parentId} does not exist.`);
	}

	if (parent && parent.postId !== postId) {
		throw new Error('A reply must belong to the same post as its parent.');
	}

	const comment = await db.orm.public.Comment.create({
		authorId,
		content,
		postId,
		parentId: parent?.id ?? null,
		depth: parent ? parent.depth + 1 : 0,
		rootId: parent ? (parent.rootId ?? parent.id) : null
	});

	// `path` needs the generated id, so it is written right after the insert.
	// A main comment is "1/", its reply "1/5/", and so on.
	const path = `${parent?.path ?? (parent ? `${parent.id}/` : '')}${comment.id}/`;

	const created = await db.orm.public.Comment.where({ id: comment.id }).update({ path });

	// The cached pages and root trees for this post no longer describe the
	// thread, so the next read rebuilds them.
	await invalidateCommentCache(postId);

	return created;
}
