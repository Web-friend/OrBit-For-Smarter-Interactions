import { n as getViewerId } from "../../../chunks/session.js";
import { c as getFriends, i as getAllCommunities, m as loadPosts } from "../../../chunks/social.js";
import { t as getCachedProfile } from "../../../chunks/profile-cache.js";
import { fail, redirect } from "@sveltejs/kit";
//#region src/routes/[id]/+page.server.ts
var CAROUSEL_SIZE = 10;
var load = async ({ params, locals }) => {
	const viewerId = getViewerId(locals);
	if (!Number.isInteger(Number(params.id))) throw redirect(303, "/");
	const profile = viewerId === null ? null : await getCachedProfile(locals.valkey, viewerId);
	const [postPage, communities] = await Promise.all([loadPosts(locals.supabase, { limit: 20 }), getAllCommunities(viewerId, CAROUSEL_SIZE)]);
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
var actions = {
	loadFriends: async ({ locals }) => {
		const viewerId = getViewerId(locals);
		if (viewerId === null) return fail(401, {
			success: false,
			message: "Sign in to load your friends."
		});
		try {
			return {
				success: true,
				friends: await getFriends(viewerId)
			};
		} catch (cause) {
			console.error("Could not load friends:", cause);
			return fail(503, {
				success: false,
				message: "Could not load your friends. Please try again."
			});
		}
	},
	/** Loads the next page of posts for the feed. */
	loadMorePosts: async ({ request, locals }) => {
		const formData = await request.formData();
		const offset = Number(formData.get("offset") ?? 0);
		if (!Number.isInteger(offset) || offset < 0) return fail(400, {
			more: [],
			hasMore: false
		});
		try {
			const page = await loadPosts(locals.supabase, {
				limit: 20,
				offset
			});
			return {
				more: page.posts,
				hasMore: page.hasMore
			};
		} catch (cause) {
			console.error("Could not load more posts:", cause);
			return fail(503, {
				more: [],
				hasMore: false
			});
		}
	}
};
//#endregion
export { actions, load };
