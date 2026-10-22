import { n as getViewerId, s as signIn } from "../../../chunks/session.js";
import { n as db, t as connectDatabase } from "../../../chunks/db.js";
import { n as verifyPassword } from "../../../chunks/password.js";
import { fail, redirect } from "@sveltejs/kit";
//#region src/routes/Auth/+page.server.ts
var load = ({ locals }) => {
	const viewerId = getViewerId(locals);
	if (viewerId !== null) throw redirect(303, `/${viewerId}`);
	return {};
};
var actions = { "log-in": async ({ request, locals }) => {
	const formData = await request.formData();
	const email = String(formData.get("email") ?? "").trim().toLowerCase();
	const password = String(formData.get("password") ?? "");
	if (!email || !password) return fail(400, { message: "Enter your email and password." });
	await connectDatabase();
	const user = await db.orm.public.User.where({ email }).first();
	if (!user || typeof user.password !== "string" || !await verifyPassword(password, user.password)) return fail(400, { message: "Invalid email or password." });
	await signIn(locals, user.id);
	throw redirect(303, `/${user.id}`);
} };
//#endregion
export { actions, load };
