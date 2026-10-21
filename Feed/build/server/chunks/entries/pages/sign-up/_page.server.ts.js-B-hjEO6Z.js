import { s as signIn, a as getViewerId } from '../../../chunks/session.js-DincdRvY.js';
import { c as connectDatabase, d as db } from '../../../chunks/db.js-BhiMFhxc.js';
import { h as hashPassword } from '../../../chunks/password.js-BF7wVyMG.js';
import { y as fail, z as redirect } from '../../../chunks/utils.js-C0tMACF7.js';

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

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	actions: actions,
	load: load
});

export { _page_server_ts as _ };
//# sourceMappingURL=_page.server.ts.js-B-hjEO6Z.js.map
