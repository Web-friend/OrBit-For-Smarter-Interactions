import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getViewerId } from '$lib/server/session';
import { getReactionCounts, toggleReaction } from '$lib/server/AddLikeDislikeComment';
import { createNotification } from '$lib/server/FetchNotifications';

/** Toggles the viewer's reaction on a post and returns the fresh counts. */
export const POST: RequestHandler = async ({ params, request, locals }) => {
	const viewerId = getViewerId(locals);
	if (viewerId === null) error(401, 'Sign in to react.');

	const itemId = Number(params.id);
	if (!Number.isInteger(itemId) || itemId <= 0) error(400, 'Invalid post id.');

	const { data: post, error: postError } = await locals.supabase
		.from('UserPosts32')
		.select('id,userId')
		.eq('id', itemId)
		.maybeSingle();

	if (postError) {
		console.error('Could not load the post owner for a reaction:', postError);
		error(503, 'Could not load this post. Please try again.');
	}
	if (!post) error(404, 'Post not found.');

	const body = (await request.json().catch(() => null)) as { value?: unknown } | null;
	const value = body?.value;

	if (value !== 'LIKE' && value !== 'DISLIKE') error(400, 'Invalid reaction.');

	const stored = await toggleReaction({ itemId, itemType: 'post', userId: viewerId }, value);
	if (stored && post.userId !== viewerId) {
		const message =
			stored === 'LIKE'
				? 'Someone liked one of your posts.'
				: 'Someone reacted negatively to one of your posts.';
		try {
			await createNotification(post.userId, 'post_reaction', message);
		} catch (cause) {
			// The reaction is already stored. Keep the interaction successful and
			// log the notification failure instead of inviting a duplicate toggle.
			console.error('Could not notify the post owner about a reaction:', cause);
		}
	}
	const counts = await getReactionCounts({ itemId, itemType: 'post' });

	return json({
		...counts,
		userReaction: stored === 'LIKE' || stored === 'DISLIKE' ? stored : null
	});
};
