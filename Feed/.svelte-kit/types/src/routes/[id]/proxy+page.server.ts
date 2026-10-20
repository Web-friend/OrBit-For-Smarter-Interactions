// @ts-nocheck
import { redirect } from '@sveltejs/kit';
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getCachedProfile } from '$lib/server/profile-cache';
import {
	DEFAULT_POST_PAGE_SIZE,
	getAllCommunities,
	loadPosts
} from '$lib/server/social';

const CAROUSEL_SIZE = 10;

export const load = async ({ params, locals }: Parameters<PageServerLoad>[0]) => {
	const userId = locals.session.userId;

	if (userId && params.id !== userId) {
		throw redirect(303, `/${userId}`);
	}
	const profileId = Number(params.id);
	if (!Number.isInteger(profileId)) throw redirect(303, '/');

	const FullUser = await getCachedProfile(locals.valkey, profileId);

	if (!FullUser) {
		throw redirect(303, '/');
	}

	const viewerId = userId != null ? Number(userId) : null;

	const [postPage, communities] = await Promise.all([
		loadPosts(locals.supabase, { limit: DEFAULT_POST_PAGE_SIZE }),
		getAllCommunities(viewerId, CAROUSEL_SIZE)
	]);

	return {
		isGuest: !userId,
		userId: userId ?? null,
		profile: FullUser,
		posts: postPage.posts,
		hasMorePosts: postPage.hasMore,
		carouselPosts: postPage.posts.slice(0, CAROUSEL_SIZE),
		communities
	};
};

export const actions = {
	/** Loads the next page of posts for the feed. */
	loadMorePosts: async ({ request, locals }: import('./$types').RequestEvent) => {
		const formData = await request.formData();
		const offset = Number(formData.get('offset') ?? 0);
		if (!Number.isInteger(offset) || offset < 0) {
			return fail(400, { more: [], hasMore: false });
		}

		try {
			const page = await loadPosts(locals.supabase, {
				limit: DEFAULT_POST_PAGE_SIZE,
				offset
			});
			return { more: page.posts, hasMore: page.hasMore };
		} catch (cause) {
			console.error('Could not load more posts:', cause);
			return fail(503, { more: [], hasMore: false });
		}
	}
};
;null as any as Actions;