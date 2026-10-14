import { redirect } from "@sveltejs/kit";
//#region src/routes/logout/+server.ts
var POST = async ({ locals }) => {
	await locals.session.destroy();
	throw redirect(303, "/");
};
//#endregion
export { POST };
