import { i as signIn, n as getViewerId } from "../../../chunks/session.js";
import { n as db, t as connectDatabase } from "../../../chunks/db.js";
import { t as hashPassword } from "../../../chunks/password.js";
import { fail, redirect } from "@sveltejs/kit";
//#region src/routes/sign-up/+page.server.ts
var load = ({ locals }) => {
	const viewerId = getViewerId(locals);
	if (viewerId !== null) throw redirect(303, `/${viewerId}`);
	return {};
};
var actions = { register: async ({ request, locals }) => {
	const formData = await request.formData();
	const firstName = String(formData.get("firstName") ?? "").trim();
	const lastName = String(formData.get("lastName") ?? "").trim();
	const email = String(formData.get("email") ?? "").trim().toLowerCase();
	const password = String(formData.get("password") ?? "");
	if (!firstName || !lastName || !email || !password || !formData.get("termsAccepted")) return fail(400, { message: "Please complete all fields and accept the terms." });
	if (password.length < 8) return fail(400, { message: "Password must be at least 8 characters long." });
	await connectDatabase();
	const runtimeDb = db;
	if (await runtimeDb.orm.public.User.where({ email }).first()) return fail(400, { message: "An account with that email already exists." });
	const name = `${firstName} ${lastName}`.trim();
	const user = await runtimeDb.orm.public.User.create({
		email,
		name,
		password: await hashPassword(password)
	});
	await signIn(locals, user.id);
	throw redirect(303, `/${user.id}`);
} };
//#endregion
export { actions, load };
