import { n as getViewerId } from "../../../../../chunks/session.js";
import { t as queuePostForPublish } from "../../../../../chunks/post-write-behind.js";
import { fail } from "@sveltejs/kit";
//#region src/routes/GitIgnoresTheseBitches/PostPlayGround/PostCardTemplate/+page.server.ts
var actions = { publish: async ({ request, locals }) => {
	const formData = await request.formData();
	const title = String(formData.get("title") ?? "").trim();
	const content = String(formData.get("content") ?? "").trim();
	const viewerId = getViewerId(locals);
	if (viewerId === null) return fail(401, {
		success: false,
		message: "Sign in to publish a post."
	});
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
	} catch (error) {
		console.error("Failed to queue post in Valkey:", error);
		return fail(503, {
			success: false,
			message: "Could not queue your post. Please try again."
		});
	}
} };
//#endregion
export { actions };
