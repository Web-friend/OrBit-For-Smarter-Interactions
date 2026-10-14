import { c as connectDatabase, d as db } from '../../../chunks/db.js-C33qkQGc.js';
import { v as verifyPassword } from '../../../chunks/password.js-BF7wVyMG.js';
import { z as fail, y as redirect } from '../../../chunks/utils.js-B1oUlmY1.js';

//#region src/routes/Auth/+page.server.ts
var load = ({ locals }) => {
	if (locals.session.userId) throw redirect(303, `/${locals.session.userId}`);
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
	locals.session.userId = String(user.id);
	await locals.session.save();
	throw redirect(303, `/${user.id}`);
} };

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	actions: actions,
	load: load
});

export { _page_server_ts as _ };
//# sourceMappingURL=_page.server.ts.js-CT-ZpRBF.js.map
