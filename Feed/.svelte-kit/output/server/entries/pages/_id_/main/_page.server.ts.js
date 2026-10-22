import { n as getViewerId } from "../../../../chunks/session.js";
import { d as listConversations } from "../../../../chunks/chat.js";
import { redirect } from "@sveltejs/kit";
//#region src/routes/[id]/main/+page.server.ts
var load = async ({ params, locals }) => {
	const viewerId = getViewerId(locals);
	if (viewerId === null) throw redirect(303, "/Auth");
	if (Number(params.id) !== viewerId) throw redirect(303, `/${viewerId}/main`);
	return {
		viewerId,
		chats: await listConversations(viewerId)
	};
};
//#endregion
export { load };
