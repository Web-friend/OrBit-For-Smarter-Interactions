import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getViewerId } from '$lib/server/session';
import { getReactionCounts, toggleReaction } from '$lib/server/AddLikeDislikeComment';

/** Toggles the viewer's reaction on a post and returns the fresh counts. */
export const POST: RequestHandler = async ({ params, request, locals }) => {
	const viewerId = getViewerId(locals);
	if (viewerId === null) error(401, 'Sign in to react.');

	const itemId = Number(params.id);
	if (!Number.isInteger(itemId) || itemId <= 0) error(400, 'Invalid post id.');

	const body = (await request.json().catch(() => null)) as { value?: unknown } | null;
	const value = body?.value;

	if (value !== 'LIKE' && value !== 'DISLIKE') error(400, 'Invalid reaction.');

	const stored = await toggleReaction({ itemId, itemType: 'post', userId: viewerId }, value);
	const counts = await getReactionCounts({ itemId, itemType: 'post' });

	return json({
		...counts,
		userReaction: stored === 'LIKE' || stored === 'DISLIKE' ? stored : null
	});
};
