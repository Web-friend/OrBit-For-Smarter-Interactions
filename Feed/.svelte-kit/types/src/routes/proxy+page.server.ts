// @ts-nocheck
import { redirect } from '@sveltejs/kit';
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getViewerId } from '$lib/server/session';
import {
	DEFAULT_POST_PAGE_SIZE,
	getAllCommunities,
	loadPosts
} from '$lib/server/social';

const CAROUSEL_SIZE = 10;

export const load = async ({ locals }: Parameters<PageServerLoad>[0]) => {
	// The visitor's own id decides where the home page lives. It comes from the
	// session, so it is the visitor's own account by definition.
	const viewerId = getViewerId(locals);
	if (viewerId !== null) {
		throw redirect(303, `/${viewerId}`);
	}

	const [postPage, communities] = await Promise.all([
		loadPosts(locals.supabase, { limit: DEFAULT_POST_PAGE_SIZE }),
		getAllCommunities(null, CAROUSEL_SIZE)
	]);

	return {
		isGuest: true,
		userId: null,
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