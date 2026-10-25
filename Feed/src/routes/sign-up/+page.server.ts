import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { connectDatabase, db } from '$lib/server/db';
import { hashPassword } from '$lib/server/password';
import { getViewerId, signIn } from '$lib/server/session';
import {
	MAX_DESCRIPTION_LENGTH,
	MAX_EMAIL_LENGTH,
	MAX_SKILL_LENGTH,
	MAX_USERNAME_LENGTH,
	MAX_WORKSPACE_TYPE_LENGTH
} from '$lib/limits';
import { passwordProblem } from '$lib/password-policy';
import { verifyTurnstile } from '$lib/server/turnstile';

export const load: PageServerLoad = ({ locals }) => {
	const viewerId = getViewerId(locals);
	if (viewerId !== null) throw redirect(303, `/${viewerId}`);
	return {};
};

export const actions: Actions = {
	register: async ({ request, locals, getClientAddress }) => {
		const formData = await request.formData();
		const email = String(formData.get('email') ?? '').trim().toLowerCase();
		const username = String(formData.get('username') ?? '').trim();
		const password = String(formData.get('password') ?? '');
		const workspaceType = String(formData.get('workspaceType') ?? '').trim();
		const description = String(formData.get('description') ?? '').trim();
		const selectedPlan = String(formData.get('selectedPlan') ?? '').trim();
		const skills = formData.getAll('skills').map((value) => String(value).trim()).filter(Boolean);
		const acceptedTerms = String(formData.get('termsAccepted') ?? '') === 'true';
		const wordCount = description ? description.split(/\s+/).length : 0;

		if (!email || !username || !password || !workspaceType || !description || !selectedPlan) {
			return fail(400, {
				success: false,
				message: 'Please complete all required fields before continuing.'
			});
		}

		const captcha = await verifyTurnstile(
			formData.get('cf-turnstile-response'),
			getClientAddress()
		);
		if (!captcha.ok) return fail(captcha.status, { success: false, message: captcha.message });

		const passwordIssue = passwordProblem(password);
		if (passwordIssue) {
			return fail(400, { success: false, message: passwordIssue });
		}

		if (!acceptedTerms) {
			return fail(400, { success: false, message: 'Please accept the terms to continue.' });
		}
		if (skills.length === 0 || wordCount < 100) {
			return fail(400, {
				success: false,
				message: 'Select at least one skill and write at least 100 words about yourself.'
			});
		}
		if (description.length > MAX_DESCRIPTION_LENGTH) {
			return fail(400, {
				success: false,
				message: `Your bio must be ${MAX_DESCRIPTION_LENGTH} characters or fewer.`
			});
		}
		if (username.length > MAX_USERNAME_LENGTH) {
			return fail(400, {
				success: false,
				message: `Your username must be ${MAX_USERNAME_LENGTH} characters or fewer.`
			});
		}
		if (workspaceType.length > MAX_WORKSPACE_TYPE_LENGTH) {
			return fail(400, {
				success: false,
				message: 'That workspace type is too long.'
			});
		}
		if (!['Basic', 'Elegant Member', 'Master Member'].includes(selectedPlan)) {
			return fail(400, { success: false, message: 'Choose a valid membership plan.' });
		}
		if (email.length > MAX_EMAIL_LENGTH) {
			return fail(400, { success: false, message: 'That email address is too long.' });
		}
		if (skills.some((skill) => skill.length > MAX_SKILL_LENGTH)) {
			return fail(400, { success: false, message: 'That skill is too long.' });
		}

		await connectDatabase();
		const runtimeDb = db as any;
		const existingEmailUser = await runtimeDb.orm.public.User.where({ email }).first();
		if (existingEmailUser) {
			return fail(400, {
				success: false,
				message: 'An account with that email already exists. Please try again.'
			});
		}
		const existingUsernameUser = await runtimeDb.orm.public.User.where({ username }).first();
		if (existingUsernameUser) {
			return fail(400, {
				success: false,
				message: 'That username is already taken. Please try again.'
			});
		}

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

		// The one place the session picks up an identity.
		await signIn(locals, user.id);
		throw redirect(303, `/${user.id}`);
	}
};
