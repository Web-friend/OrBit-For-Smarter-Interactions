import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { MAX_COMMENT_LENGTH } from '$lib/limits';
import { getViewerId } from '$lib/server/session';
import { addComment } from '$lib/server/AddLikeDislikeComment';
import {
	COMMENT_PAGE_SIZE,
	MAX_COMMENT_PAGE_SIZE,
	loadCommentById,
	loadCommentPage
} from '$lib/server/LoadComments';

function parseId(value: string | undefined): number {
	const id = Number(value);
	if (!Number.isInteger(id) || id <= 0) error(400, 'Invalid id.');
	return id;
}

/** One page of main comments. `cursor` is the last root id from the last page. */
export const GET: RequestHandler = async ({ params, url, locals }) => {
	const postId = parseId(params.id);
	const cursor = Number(url.searchParams.get('cursor') ?? 0);
	const limit = Number(url.searchParams.get('limit') ?? COMMENT_PAGE_SIZE);

	if (!Number.isInteger(cursor) || cursor < 0) error(400, 'Invalid cursor.');
	if (!Number.isInteger(limit) || limit < 1) error(400, 'Invalid limit.');

	const page = await loadCommentPage({
		postId,
		viewerId: getViewerId(locals),
		cursor,
		limit: Math.min(limit, MAX_COMMENT_PAGE_SIZE)
	});

	return json(page);
};

/** Adds a main comment or a reply. The viewer always comes from the session. */
export const POST: RequestHandler = async ({ params, request, locals }) => {
	const viewerId = getViewerId(locals);
	if (viewerId === null) error(401, 'Sign in to comment.');

	const postId = parseId(params.id);

	// Comments have no foreign key to the post because posts live in Supabase.
	// A quick read confirms the id is real; if Supabase itself is unreachable,
	// the write is still allowed rather than failing the whole feature.
	const { data: post, error: postError } = await locals.supabase
		.from('UserPosts32')
		.select('id')
		.eq('id', postId)
		.maybeSingle();

	if (postError) {
		console.error('Could not confirm the post exists:', postError);
	} else if (!post) {
		error(404, 'Post not found.');
	}

	const body = (await request.json().catch(() => null)) as {
		content?: unknown;
		parentId?: unknown;
	} | null;

	const content = typeof body?.content === 'string' ? body.content.trim() : '';
	if (!content) error(400, 'Write something first.');
	if (content.length > MAX_COMMENT_LENGTH) {
		error(400, `Comments are limited to ${MAX_COMMENT_LENGTH} characters.`);
	}

	const parentId = body?.parentId == null ? null : Number(body.parentId);
	if (parentId !== null && (!Number.isInteger(parentId) || parentId <= 0)) {
		error(400, 'Invalid parent comment.');
	}

	try {
		const created = await addComment({ authorId: viewerId, content, postId, parentId });
		if (!created) error(500, 'The comment was saved but could not be loaded.');

		const comment = await loadCommentById({ commentId: created.id, viewerId });

		if (!comment) error(500, 'The comment was saved but could not be loaded.');

		return json({ comment }, { status: 201 });
	} catch (cause) {
		console.error('Could not add the comment:', cause);
		error(400, cause instanceof Error ? cause.message : 'Could not add the comment.');
	}
};
