// @ts-nocheck
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { queuePostForPublish } from '$lib/server/post-write-behind';
import { getViewerId } from '$lib/server/session';

export const load = async ({ locals }: Parameters<PageServerLoad>[0]) => {
	const viewerId = getViewerId(locals);
	if (viewerId === null) throw redirect(303, '/Auth');

	return { userId: String(viewerId) };
};

export const actions = {
	publish: async ({ request, locals }: import('./$types').RequestEvent) => {
		const viewerId = getViewerId(locals);
		if (viewerId === null) {
			return fail(401, { success: false, message: 'Sign in to publish a post.' });
		}

		const formData = await request.formData();
		const title = String(formData.get('title') ?? '').trim();
		const content = String(formData.get('content') ?? '').trim();
		if (!title) return fail(400, { success: false, message: 'Please provide a title for the post.' });
		if (title.split(/\s+/).length < 5) {
			return fail(400, { success: false, message: 'The title must contain at least five words.' });
		}

		try {
			const queuedPost = await queuePostForPublish(locals.valkey, {
				userId: String(viewerId),
				title,
				content
			});
			return { success: true, queued: true, ...queuedPost };
		} catch (cause) {
			console.error('Failed to queue post in Valkey:', cause);
			return fail(503, { success: false, message: 'Could not queue your post. Please try again.' });
		}
	}
};;null as any as Actions;