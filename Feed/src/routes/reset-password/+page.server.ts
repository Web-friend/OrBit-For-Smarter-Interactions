import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { MAX_EMAIL_LENGTH } from '$lib/limits';
import { passwordProblem } from '$lib/password-policy';
import { connectDatabase, db } from '$lib/server/db';
import { hashPassword } from '$lib/server/password';
import { clearFailedLogins } from '$lib/server/login-rate-limit';
import {
	assertPasswordResetEmailConfigured,
	checkPasswordResetRequest,
	consumePasswordResetCode,
	consumePasswordResetToken,
	createPasswordResetCode,
	createPasswordResetToken,
	passwordResetOrigin,
	sendPasswordResetEmail
} from '$lib/server/password-reset';
import { verifyTurnstile } from '$lib/server/turnstile';

export const load: PageServerLoad = ({ url }) => ({
	token: url.searchParams.get('token') ?? ''
});

export const actions: Actions = {
	'request-reset': async (event) => {
		const formData = await event.request.formData();
		const email = String(formData.get('email') ?? '').trim().toLowerCase();
		if (
			!email ||
			email.length > MAX_EMAIL_LENGTH ||
			!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
		) {
			return fail(400, { message: 'Enter a valid email address.' });
		}

		const captcha = await verifyTurnstile(
			formData.get('cf-turnstile-response'),
			event.getClientAddress()
		);
		if (!captcha.ok) return fail(captcha.status, { message: captcha.message });

		const limit = await checkPasswordResetRequest(event.getClientAddress(), email);
		if (!limit.allowed) {
			event.setHeaders({ 'Retry-After': String(limit.retryAfterSeconds) });
			return fail(limit.reason === 'unavailable' ? 503 : 429, {
				message:
					limit.reason === 'unavailable'
						? 'Password recovery is temporarily unavailable. Please try again shortly.'
						: 'Too many reset requests. Please wait before trying again.'
			});
		}

		let origin: string;
		try {
			assertPasswordResetEmailConfigured();
			origin = passwordResetOrigin(event.url.origin);
		} catch (error) {
			console.error('[auth] Password recovery is not configured.', error);
			event.setHeaders({ 'Retry-After': '30' });
			return fail(503, {
				message: 'Password recovery is temporarily unavailable. Please try again shortly.'
			});
		}

		await connectDatabase();
		const runtimeDb = db as any;
		const user = await runtimeDb.orm.public.User.where({ email }).first();
		if (user) {
			let token: string;
			let code: string;
			try {
				token = await createPasswordResetToken(user.id);
				code = await createPasswordResetCode(user.id, email);
			} catch (error) {
				console.error('[auth] Password reset token creation failed.', error);
				event.setHeaders({ 'Retry-After': '30' });
				return fail(503, {
					message: 'Password recovery is temporarily unavailable. Please try again shortly.'
				});
			}

			const url = new URL('/reset-password', origin);
			url.searchParams.set('token', token);
			try {
				await sendPasswordResetEmail(email, url.toString(), code, user.name ?? null);
			} catch (error) {
				console.error('[auth] Password reset email delivery failed.', error);
				event.setHeaders({ 'Retry-After': '30' });
				return fail(503, {
					message: 'Password recovery is temporarily unavailable. Please try again shortly.'
				});
			}
		}

		return {
			message: 'If an account exists for that email, password reset instructions will be sent shortly.'
		};
	},

	'reset-password': async (event) => {
		const formData = await event.request.formData();
		const token = String(formData.get('token') ?? '');
		const email = String(formData.get('email') ?? '').trim().toLowerCase();
		const code = String(formData.get('code') ?? '').trim();
		const password = String(formData.get('password') ?? '');
		const confirmation = String(formData.get('confirmPassword') ?? '');

		const usingToken = /^[A-Za-z0-9_-]{43}$/.test(token);
		const usingCode =
			!token &&
			email.length <= MAX_EMAIL_LENGTH &&
			/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
			/^\d{8}$/.test(code);
		if (!usingToken && !usingCode) {
			return fail(400, {
				message: 'This reset link or recovery code is invalid or expired. Request a new one.'
			});
		}
		const passwordIssue = passwordProblem(password);
		if (passwordIssue) return fail(400, { message: passwordIssue });
		if (password !== confirmation) {
			return fail(400, { message: 'The passwords do not match.' });
		}

		let userId: number | null;
		try {
			userId = usingToken
				? await consumePasswordResetToken(token)
				: await consumePasswordResetCode(email, code, event.getClientAddress());
		} catch (error) {
			console.error('[auth] Password reset credential validation failed.', error);
			event.setHeaders({ 'Retry-After': '5' });
			return fail(503, {
				message: 'Password recovery is temporarily unavailable. Please try again shortly.'
			});
		}
		if (userId === null) {
			return fail(400, {
				message: 'This reset link or recovery code is invalid or expired. Request a new one.'
			});
		}

		await connectDatabase();
		const runtimeDb = db as any;
		const user = await runtimeDb.orm.public.User.where({ id: userId }).first();
		if (!user) {
			return fail(400, {
				message: 'This reset link or recovery code is invalid or expired. Request a new one.'
			});
		}
		await runtimeDb.orm.public.User.where({ id: userId }).update({
			password: await hashPassword(password)
		});
		await clearFailedLogins(user.email);
		throw redirect(303, '/Auth?reset=1');
	}
};
