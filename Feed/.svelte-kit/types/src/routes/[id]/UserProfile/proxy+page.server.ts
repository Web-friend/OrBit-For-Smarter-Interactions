// @ts-nocheck
import { error, fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getCachedProfile } from '$lib/server/profile-cache';
import type { UserPost } from '$lib/types/user-post';
import { queuePostForPublish } from '$lib/server/post-write-behind';

type PendingProfilePost = Pick<UserPost, 'userId' | 'title' | 'content'> & {
	id: string;
	pending: true;
};

export const load = async ({ params, locals }: Parameters<PageServerLoad>[0]) => {
	const profileId = Number(params.id);
	if (!Number.isInteger(profileId)) throw redirect(303, '/');

	const profile = await getCachedProfile(locals.valkey, profileId);
	if (!profile) throw redirect(303, '/');

	const { data: savedPosts, error: postsError } = await locals.supabase
		.from('UserPosts32')
		.select('id,userId,title,content')
		.eq('userId', profileId)
		.order('id', { ascending: false })
		.overrideTypes<UserPost[]>();

	if (postsError) {
		console.error('Failed to load user posts:', postsError);
		error(500, 'Could not load profile posts');
	}

	const pendingIds = await locals.valkey.zrange(`posts:user-pending:${profileId}`, 0, -1);
	const pendingPosts = (await Promise.all(
		pendingIds.map(async (id) => {
			const payload = await locals.valkey.get(`posts:pending:${id}`);
			if (!payload) return null;

			try {
				const post = JSON.parse(payload) as Pick<UserPost, 'userId' | 'title' | 'content'>;
				return {
					id: `queued-${id}`,
					userId: Number(post.userId),
					title: post.title,
					content: post.content,
					pending: true
				};
			} catch {
				return null;
			}
		})
	)).filter((post): post is PendingProfilePost => post !== null);

	const posts = [
		...pendingPosts,
		...(savedPosts ?? []).map((post) => ({ ...post, pending: false }))
	];

	return {
		profile,
		posts,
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
};
;null as any as Actions;