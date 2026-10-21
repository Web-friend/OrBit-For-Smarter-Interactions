import { a as getViewerId } from '../../../chunks/session.js-DincdRvY.js';
import { q as queuePostForPublish } from '../../../chunks/post-write-behind.js-BgCXdSRA.js';
import { y as fail, z as redirect } from '../../../chunks/utils.js-C0tMACF7.js';

//#region src/routes/add-post/+page.server.ts
var load = async ({ locals }) => {
	const viewerId = getViewerId(locals);
	if (viewerId === null) throw redirect(303, "/Auth");
	return { userId: String(viewerId) };
};
var actions = { publish: async ({ request, locals }) => {
	const viewerId = getViewerId(locals);
	if (viewerId === null) return fail(401, {
		success: false,
		message: "Sign in to publish a post."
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
				userId: String(viewerId),
				title,
				content
			})
		};
	} catch (cause) {
		console.error("Failed to queue post in Valkey:", cause);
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
//# sourceMappingURL=_page.server.ts.js-xosL6mHy.js.map
