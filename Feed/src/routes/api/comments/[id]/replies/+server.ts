import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getViewerId } from '$lib/server/session';
import { loadCommentReplies } from '$lib/server/LoadComments';

/** Every direct reply to a comment, each with its own first few children. */
export const GET: RequestHandler = async ({ params, locals }) => {
	const commentId = Number(params.id);
	if (!Number.isInteger(commentId) || commentId <= 0) error(400, 'Invalid comment id.');

	const replies = await loadCommentReplies({
		commentId,
		viewerId: getViewerId(locals)
	});

	return json({ replies });
};
