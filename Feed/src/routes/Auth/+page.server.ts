import { fail, redirect } from '@sveltejs/kit';
import { and } from '@prisma/orm-postgres/orm-client';
import type { Actions, PageServerLoad } from './$types';
import { connectDatabase, db } from '$lib/server/db';
import { verifyPassword } from '$lib/server/password';
import { getViewerId, signIn } from '$lib/server/session';
import { checkLoginAttempt, clearFailedLogins, recordFailedLogin } from '$lib/server/login-rate-limit';
import { verifyTurnstile } from '$lib/server/turnstile';
import {
	decryptTotpSecret,
	hashRecoveryCode,
	normalizeRecoveryCode,
	verifyTotpCode
} from '$lib/server/two-factor';

const TWO_FACTOR_CHALLENGE_TTL_MS = 5 * 60 * 1000;

export const load: PageServerLoad = async ({ locals, url }) => {
	const viewerId = getViewerId(locals);
	if (viewerId !== null) throw redirect(303, `/${viewerId}`);

	const challenge = locals.session.twoFactorChallenge;
	if (challenge && challenge.expiresAt <= Date.now()) {
		delete locals.session.twoFactorChallenge;
		await locals.session.save();
	}

	return {
		passwordReset: url.searchParams.get('reset') === '1',
		needsTwoFactor: Boolean(locals.session.twoFactorChallenge)
	};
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
		const user = await db.orm.public.User.where({ email }).first();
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

		if (user.twoFactorEnabledAt) {
			if (typeof user.twoFactorSecret !== 'string') {
				return fail(503, { message: 'Two-step verification is temporarily unavailable.' });
			}
			locals.session.twoFactorChallenge = {
				userId: user.id,
				expiresAt: Date.now() + TWO_FACTOR_CHALLENGE_TTL_MS
			};
			await locals.session.save();
			return { needsTwoFactor: true };
		}

		// The one place the session picks up an identity.
		await signIn(locals, user.id);
		throw redirect(303, `/${user.id}`);
	},

	'cancel-two-factor': async ({ locals }) => {
		delete locals.session.twoFactorChallenge;
		await locals.session.save();
		return { needsTwoFactor: false };
	},

	'verify-two-factor': async (event) => {
		const { request, locals } = event;
		const challenge = locals.session.twoFactorChallenge;
		if (!challenge || challenge.expiresAt <= Date.now()) {
			delete locals.session.twoFactorChallenge;
			await locals.session.save();
			return fail(400, {
				needsTwoFactor: false,
				message: 'Your sign-in verification expired. Enter your password again.'
			});
		}

		await connectDatabase();
		const user = await db.orm.public.User.where({ id: challenge.userId }).first();
		if (
			!user ||
			typeof user.email !== 'string' ||
			!user.twoFactorEnabledAt ||
			typeof user.twoFactorSecret !== 'string'
		) {
			delete locals.session.twoFactorChallenge;
			await locals.session.save();
			return fail(503, { message: 'Two-step verification is temporarily unavailable.' });
		}

		const limit = await checkLoginAttempt(event.getClientAddress(), user.email);
		if (!limit.allowed) {
			event.setHeaders({ 'Retry-After': String(limit.retryAfterSeconds) });
			return fail(limit.reason === 'unavailable' ? 503 : 429, {
				needsTwoFactor: true,
				message:
					limit.reason === 'unavailable'
						? 'Login is temporarily unavailable. Please try again shortly.'
						: 'Too many login attempts. Please wait before trying again.'
			});
		}

		const formData = await request.formData();
		const code = String(formData.get('code') ?? '').trim();
		let verified = false;

		try {
			const secret = decryptTotpSecret(user.twoFactorSecret);
			const counter = verifyTotpCode(secret, code, user.twoFactorLastCounter);
			if (counter !== null) {
				const updated = await db.orm.public.User.where((candidate) =>
					and(
						candidate.id.eq(user.id),
						candidate.twoFactorLastCounter.lt(counter)
					)
				).update({ twoFactorLastCounter: counter });
				verified = updated !== null;
			}
		} catch (cause) {
			console.error('[auth] Two-step verification failed to read or update the secret.', cause);
			return fail(503, {
				needsTwoFactor: true,
				message: 'Two-step verification is temporarily unavailable.'
			});
		}

		if (!verified) {
			try {
				const deleted = await db.orm.public.TwoFactorRecoveryCode.where({
					userId: user.id,
					codeHash: hashRecoveryCode(normalizeRecoveryCode(code))
				}).delete();
				verified = deleted !== null;
			} catch (cause) {
				console.error('[auth] Recovery-code verification failed.', cause);
				return fail(503, {
					needsTwoFactor: true,
					message: 'Two-step verification is temporarily unavailable.'
				});
			}
		}

		if (!verified) {
			const failure = await recordFailedLogin(user.email);
			if (!failure.allowed) {
				event.setHeaders({ 'Retry-After': String(failure.retryAfterSeconds) });
				return fail(failure.reason === 'unavailable' ? 503 : 429, {
					needsTwoFactor: true,
					message:
						failure.reason === 'unavailable'
							? 'Login is temporarily unavailable. Please try again shortly.'
							: 'Too many login attempts. Please wait before trying again.'
				});
			}
			return fail(400, { needsTwoFactor: true, message: 'That code is invalid or has already been used.' });
		}

		if (!(await clearFailedLogins(user.email))) {
			event.setHeaders({ 'Retry-After': '5' });
			return fail(503, {
				needsTwoFactor: true,
				message: 'Login is temporarily unavailable. Please try again shortly.'
			});
		}

		delete locals.session.twoFactorChallenge;
		await signIn(locals, user.id);
		throw redirect(303, `/${user.id}`);
	}
};
