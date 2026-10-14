import { redirect } from "@sveltejs/kit";
//#region src/routes/+page.server.ts
var load = ({ locals }) => {
	if (locals.session.userId) throw redirect(303, `/${locals.session.userId}`);
	return { isGuest: true };
};
//#endregion
export { load };
