import { t as getCachedProfile } from "../../../chunks/profile-cache.js";
import { redirect } from "@sveltejs/kit";
//#region src/routes/[id]/+page.server.ts
var load = async ({ params, locals }) => {
	const userId = locals.session.userId;
	if (userId && params.id !== userId) throw redirect(303, `/${userId}`);
	const profileId = Number(params.id);
	if (!Number.isInteger(profileId)) throw redirect(303, "/");
	const FullUser = await getCachedProfile(locals.valkey, profileId);
	if (!FullUser) throw redirect(303, "/");
	return {
		isGuest: !userId,
		userId: userId ?? null,
		profile: FullUser
	};
};
//#endregion
export { load };
