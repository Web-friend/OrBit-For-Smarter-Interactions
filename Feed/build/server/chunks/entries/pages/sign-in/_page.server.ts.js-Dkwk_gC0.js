import { c as connectDatabase, d as db } from '../../../chunks/db.js-DDEN-x0Z.js';
import { h as hashPassword } from '../../../chunks/password.js-BF7wVyMG.js';
import { z as fail, y as redirect } from '../../../chunks/utils.js-B1oUlmY1.js';

//#region src/routes/sign-in/+page.server.ts
var load = ({ locals }) => {
	if (locals.session.userId) throw redirect(303, `/${locals.session.userId}`);
	return {};
};
var actions = { register: async ({ request, locals }) => {
	const formData = await request.formData();
	const email = String(formData.get("email") ?? "").trim().toLowerCase();
	const username = String(formData.get("username") ?? "").trim();
	const password = String(formData.get("password") ?? "");
	const workspaceType = String(formData.get("workspaceType") ?? "").trim();
	const description = String(formData.get("description") ?? "").trim();
	const selectedPlan = String(formData.get("selectedPlan") ?? "").trim();
	const skills = formData.getAll("skills").map((value) => String(value).trim()).filter(Boolean);
	const acceptedTerms = String(formData.get("termsAccepted") ?? "") === "true";
	const wordCount = description ? description.split(/\s+/).length : 0;
	if (!email || !username || !password || !workspaceType || !description || !selectedPlan) return fail(400, {
		success: false,
		message: "Please complete all required fields before continuing."
	});
	if (password.length < 12) return fail(400, {
		success: false,
		message: "Password must be at least 12 characters long."
	});
	if (!acceptedTerms) return fail(400, {
		success: false,
		message: "Please accept the terms to continue."
	});
	if (skills.length === 0 || wordCount < 100) return fail(400, {
		success: false,
		message: "Select at least one skill and write at least 100 words about yourself."
	});
	if (![
		"Basic",
		"Elegant Member",
		"Master Member"
	].includes(selectedPlan)) return fail(400, {
		success: false,
		message: "Choose a valid membership plan."
	});
	await connectDatabase();
	const runtimeDb = db;
	if (await runtimeDb.orm.public.User.where({ email }).first()) return fail(400, {
		success: false,
		message: "An account with that email already exists. Please try again."
	});
	if (await runtimeDb.orm.public.User.where({ username }).first()) return fail(400, {
		success: false,
		message: "That username is already taken. Please try again."
	});
	const user = await runtimeDb.orm.public.User.create({
		email,
		username,
		name: username,
		password: await hashPassword(password),
		description,
		workspaceType,
		selectedPlan,
		skills
	});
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
//# sourceMappingURL=_page.server.ts.js-Dkwk_gC0.js.map
