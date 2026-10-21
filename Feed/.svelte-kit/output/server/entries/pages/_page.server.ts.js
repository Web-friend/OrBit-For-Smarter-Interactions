import { n as getViewerId } from "../../chunks/session.js";
import { i as getAllCommunities, m as loadPosts } from "../../chunks/social.js";
import { fail, redirect } from "@sveltejs/kit";
//#region src/routes/+page.server.ts
var CAROUSEL_SIZE = 10;
var load = async ({ locals }) => {
	const viewerId = getViewerId(locals);
	if (viewerId !== null) throw redirect(303, `/${viewerId}`);
	const [postPage, communities] = await Promise.all([loadPosts(locals.supabase, { limit: 20 }), getAllCommunities(null, CAROUSEL_SIZE)]);
	return {
		isGuest: true,
		userId: null,
		posts: postPage.posts,
		hasMorePosts: postPage.hasMore,
		carouselPosts: postPage.posts.slice(0, CAROUSEL_SIZE),
		communities
	};
};
var actions = { 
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
} };
//#endregion
export { actions, load };
