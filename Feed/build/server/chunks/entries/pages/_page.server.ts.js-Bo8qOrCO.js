import { a as getViewerId } from '../../chunks/session.js-DincdRvY.js';
import { l as loadPosts, g as getAllCommunities } from '../../chunks/social.js-C_uCfkE4.js';
import { y as fail, z as redirect } from '../../chunks/utils.js-C0tMACF7.js';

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

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	actions: actions,
	load: load
});

export { _page_server_ts as _ };
//# sourceMappingURL=_page.server.ts.js-Bo8qOrCO.js.map
