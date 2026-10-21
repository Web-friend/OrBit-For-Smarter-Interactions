import { n as getViewerId } from "../../../../chunks/session.js";
import { c as getFriends } from "../../../../chunks/social.js";
import { redirect } from "@sveltejs/kit";
//#region src/routes/[id]/main/+page.server.ts
var load = async ({ params, locals }) => {
	const viewerId = getViewerId(locals);
	if (viewerId === null) throw redirect(303, "/Auth");
	if (Number(params.id) !== viewerId) throw redirect(303, `/${viewerId}/main`);
	return {
		viewerId,
		friends: await getFriends(viewerId)
	};
};
//#endregion
export { load };
