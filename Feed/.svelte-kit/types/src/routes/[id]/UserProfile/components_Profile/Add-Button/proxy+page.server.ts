// @ts-nocheck
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { queuePostForPublish } from '$lib/server/post-write-behind';

export const load = async ({ params, locals }: Parameters<PageServerLoad>[0]) => {
	const profileId = Number(params.id);
	if (!Number.isInteger(profileId)) throw redirect(303, '/');

	return {
		profileId,
		canCreatePost: locals.session.userId != null && Number(locals.session.userId) === profileId
	};
};

export const actions = {
	publish: async ({ request, params, locals }: import('./$types').RequestEvent) => {
		const userId = locals.session.userId;
		if (!userId) return fail(401, { success: false, message: 'Sign in to publish a post.' });

		const profileId = Number(params.id);
		if (!Number.isInteger(profileId) || Number(userId) !== profileId) {
			return fail(403, { success: false, message: 'You can only post to your own profile.' });
		}

		const formData = await request.formData();
		const title = String(formData.get('title') ?? '').trim();
		const content = String(formData.get('content') ?? '').trim();
		if (!title) return fail(400, { success: false, message: 'Please provide a title for the post.' });
		if (title.split(/\s+/).length < 5) {
			return fail(400, { success: false, message: 'The title must contain at least five words.' });
		}

		try {
			const queuedPost = await queuePostForPublish(locals.valkey, { userId, title, content });
			return { success: true, queued: true, ...queuedPost };
		} catch (cause) {
			console.error('Failed to queue profile post in Valkey:', cause);
			return fail(503, { success: false, message: 'Could not queue your post. Please try again.' });
		}
	}
};;null as any as Actions;