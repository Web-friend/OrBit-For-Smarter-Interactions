// @ts-nocheck
import { redirect } from '@sveltejs/kit';
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getCachedProfile } from '$lib/server/profile-cache';
import { getViewerId } from '$lib/server/session';
import {
	DEFAULT_POST_PAGE_SIZE,
	getAllCommunities,
	getFriends,
	loadPosts
} from '$lib/server/social';

const CAROUSEL_SIZE = 10;

export const load = async ({ params, locals }: Parameters<PageServerLoad>[0]) => {
	// The route parameter says whose page this is. It never says who is
	// browsing: that comes from the session and from nowhere else. Visiting
	// another person's id therefore shows this feed to the visitor who is
	// signed in, it does not turn the visitor into that person.
	const viewerId = getViewerId(locals);

	if (!Number.isInteger(Number(params.id))) throw redirect(303, '/');

	// The profile on this page is the viewer's own, never the one named in the
	// URL.
	const profile = viewerId === null ? null : await getCachedProfile(locals.valkey, viewerId);

	const [postPage, communities] = await Promise.all([
		loadPosts(locals.supabase, { limit: DEFAULT_POST_PAGE_SIZE }),
		getAllCommunities(viewerId, CAROUSEL_SIZE)
	]);

	return {
		isGuest: viewerId === null,
		userId: viewerId === null ? null : String(viewerId),
		profile,
		posts: postPage.posts,
		hasMorePosts: postPage.hasMore,
		carouselPosts: postPage.posts.slice(0, CAROUSEL_SIZE),
		communities
	};
};

export const actions = {
	loadFriends: async ({ locals }: import('./$types').RequestEvent) => {
		const viewerId = getViewerId(locals);
		if (viewerId === null) {
			return fail(401, { success: false, message: 'Sign in to load your friends.' });
		}

		try {
			const friends = await getFriends(viewerId);
			return { success: true, friends };
		} catch (cause) {
			console.error('Could not load friends:', cause);
			return fail(503, { success: false, message: 'Could not load your friends. Please try again.' });
		}
	},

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