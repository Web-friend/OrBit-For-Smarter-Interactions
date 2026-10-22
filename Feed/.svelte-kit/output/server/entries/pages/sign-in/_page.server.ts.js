import { n as getViewerId, s as signIn } from "../../../chunks/session.js";
import { n as db, t as connectDatabase } from "../../../chunks/db.js";
import { t as hashPassword } from "../../../chunks/password.js";
import { t as MAX_DESCRIPTION_LENGTH } from "../../../chunks/limits.js";
import { fail, redirect } from "@sveltejs/kit";
//#region src/routes/sign-in/+page.server.ts
var load = ({ locals }) => {
	const viewerId = getViewerId(locals);
	if (viewerId !== null) throw redirect(303, `/${viewerId}`);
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
	if (description.length > 2e3) return fail(400, {
		success: false,
		message: `Your bio must be ${MAX_DESCRIPTION_LENGTH} characters or fewer.`
	});
	if (username.length > 64) return fail(400, {
		success: false,
		message: `Your username must be 64 characters or fewer.`
	});
	if (workspaceType.length > 64) return fail(400, {
		success: false,
		message: "That workspace type is too long."
	});
	if (![
		"Basic",
		"Elegant Member",
		"Master Member"
	].includes(selectedPlan)) return fail(400, {
		success: false,
		message: "Choose a valid membership plan."
	});
	if (email.length > 254) return fail(400, {
		success: false,
		message: "That email address is too long."
	});
	if (skills.some((skill) => skill.length > 64)) return fail(400, {
		success: false,
		message: "That skill is too long."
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
	await signIn(locals, user.id);
	throw redirect(303, `/${user.id}`);
} };
//#endregion
export { actions, load };
