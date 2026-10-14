import { g as getCachedProfile } from '../../../../chunks/profile-cache.js-CFn2b6eH.js';
import { q as queuePostForPublish } from '../../../../chunks/post-write-behind.js-BgCXdSRA.js';
import { z as fail, y as redirect, v as error } from '../../../../chunks/utils.js-B1oUlmY1.js';

//#region src/routes/[id]/UserProfile/+page.server.ts
var load = async ({ params, locals }) => {
	const profileId = Number(params.id);
	if (!Number.isInteger(profileId)) throw redirect(303, "/");
	const profile = await getCachedProfile(locals.valkey, profileId);
	if (!profile) throw redirect(303, "/");
	const { data: savedPosts, error: postsError } = await locals.supabase.from("UserPosts32").select("id,userId,title,content").eq("userId", profileId).order("id", { ascending: false }).overrideTypes();
	if (postsError) {
		console.error("Failed to load user posts:", postsError);
		error(500, "Could not load profile posts");
	}
	const pendingIds = await locals.valkey.zrange(`posts:user-pending:${profileId}`, 0, -1);
	return {
		profile,
		posts: [...(await Promise.all(pendingIds.map(async (id) => {
			const payload = await locals.valkey.get(`posts:pending:${id}`);
			if (!payload) return null;
			try {
				const post = JSON.parse(payload);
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
		}))).filter((post) => post !== null), ...(savedPosts ?? []).map((post) => ({
			...post,
			pending: false
		}))],
		canCreatePost: locals.session.userId != null && Number(locals.session.userId) === profileId
	};
};
var actions = { publish: async ({ request, params, locals }) => {
	const userId = locals.session.userId;
	if (!userId) return fail(401, {
		success: false,
		message: "Sign in to publish a post."
	});
	const profileId = Number(params.id);
	if (!Number.isInteger(profileId) || Number(userId) !== profileId) return fail(403, {
		success: false,
		message: "You can only post to your own profile."
	});
	const formData = await request.formData();
	const title = String(formData.get("title") ?? "").trim();
	const content = String(formData.get("content") ?? "").trim();
	if (!title) return fail(400, {
		success: false,
		message: "Please provide a title for the post."
	});
	if (title.split(/\s+/).length < 5) return fail(400, {
		success: false,
		message: "The title must contain at least five words."
	});
	try {
		return {
			success: true,
			queued: true,
			...await queuePostForPublish(locals.valkey, {
				userId,
				title,
				content
			})
		};
	} catch (cause) {
		console.error("Failed to queue profile post in Valkey:", cause);
		return fail(503, {
			success: false,
			message: "Could not queue your post. Please try again."
		});
	}
} };

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	actions: actions,
	load: load
});

export { _page_server_ts as _ };
//# sourceMappingURL=_page.server.ts.js-BkVr4aIq.js.map
