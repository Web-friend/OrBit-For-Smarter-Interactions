import { q as queuePostForPublish } from '../../../../../../chunks/post-write-behind.js-BgCXdSRA.js';
import { z as fail, y as redirect } from '../../../../../../chunks/utils.js-B1oUlmY1.js';

//#region src/routes/[id]/UserProfile/components_Profile/Add-Button/+page.server.ts
var load = async ({ params, locals }) => {
	const profileId = Number(params.id);
	if (!Number.isInteger(profileId)) throw redirect(303, "/");
	return {
		profileId,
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
//# sourceMappingURL=_page.server.ts.js-C2fTOxQY.js.map
