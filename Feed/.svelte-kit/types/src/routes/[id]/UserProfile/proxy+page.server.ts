// @ts-nocheck
import { error, redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getCachedProfile } from '$lib/server/profile-cache';
import type { UserPost } from '$lib/types/user-post';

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

	return { profile, posts };
};
