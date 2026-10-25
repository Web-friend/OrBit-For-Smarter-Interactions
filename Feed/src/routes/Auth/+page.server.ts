import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { connectDatabase, db } from '$lib/server/db';
import { verifyPassword } from '$lib/server/password';
import { getViewerId, signIn } from '$lib/server/session';
import { checkLoginAttempt, clearFailedLogins, recordFailedLogin } from '$lib/server/login-rate-limit';
import { verifyTurnstile } from '$lib/server/turnstile';

export const load: PageServerLoad = ({ locals, url }) => {
	const viewerId = getViewerId(locals);
	if (viewerId !== null) throw redirect(303, `/${viewerId}`);
	return { passwordReset: url.searchParams.get('reset') === '1' };
};

export const actions: Actions = {
	'log-in': async (event) => {
		const { request, locals } = event;
		const formData = await request.formData();
		const email = String(formData.get('email') ?? '').trim().toLowerCase();
		const password = String(formData.get('password') ?? '');

		if (!email || !password) {
			return fail(400, { message: 'Enter your email and password.' });
		}

		const captcha = await verifyTurnstile(
			formData.get('cf-turnstile-response'),
			event.getClientAddress()
		);
		if (!captcha.ok) return fail(captcha.status, { message: captcha.message });

		const limit = await checkLoginAttempt(event.getClientAddress(), email);
		if (!limit.allowed) {
			event.setHeaders({ 'Retry-After': String(limit.retryAfterSeconds) });
			return fail(limit.reason === 'unavailable' ? 503 : 429, {
				message:
					limit.reason === 'unavailable'
						? 'Login is temporarily unavailable. Please try again shortly.'
						: 'Too many login attempts. Please wait before trying again.'
			});
		}

		await connectDatabase();
		const runtimeDb = db as any;
		const user = await runtimeDb.orm.public.User.where({ email }).first();
		if (!user || typeof user.password !== 'string' || !(await verifyPassword(password, user.password))) {
			const failure = await recordFailedLogin(email);
			if (!failure.allowed) {
				event.setHeaders({ 'Retry-After': String(failure.retryAfterSeconds) });
				return fail(failure.reason === 'unavailable' ? 503 : 429, {
					message:
						failure.reason === 'unavailable'
							? 'Login is temporarily unavailable. Please try again shortly.'
							: 'Too many login attempts. Please wait before trying again.'
				});
			}
			return fail(400, { message: 'Invalid email or password.' });
		}

		if (!(await clearFailedLogins(email))) {
			event.setHeaders({ 'Retry-After': '5' });
			return fail(503, { message: 'Login is temporarily unavailable. Please try again shortly.' });
		}

		// The one place the session picks up an identity.
		await signIn(locals, user.id);
		throw redirect(303, `/${user.id}`);
	}
};
