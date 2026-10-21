import { a as getViewerId } from '../../../chunks/session.js-DincdRvY.js';
import { l as loadPosts, a as getFriends, g as getAllCommunities } from '../../../chunks/social.js-BtRyXE02.js';
import { g as getCachedProfile } from '../../../chunks/profile-cache.js-Cm5Ajlht.js';
import { y as fail, z as redirect } from '../../../chunks/utils.js-C0tMACF7.js';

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

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	actions: actions,
	load: load
});

export { _page_server_ts as _ };
//# sourceMappingURL=_page.server.ts.js-BX_qNwt8.js.map
