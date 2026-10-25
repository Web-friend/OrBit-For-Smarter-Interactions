/**
 * Cloudflare Turnstile verification.
 *
 * The widget in the browser produces a short-lived token in the
 * `cf-turnstile-response` form field. The token is checked against
 * Cloudflare's siteverify endpoint before a login, signup, reset request or
 * verification email is allowed to do any work.
 *
 * Configuration is optional in development: without keys the check is
 * skipped and a warning is logged, so the app still runs locally. In a
 * production build a missing key fails closed instead of silently removing
 * the protection.
 */
import { dev } from '$app/environment';
import { env as privateEnv } from '$env/dynamic/private';
import { env as publicEnv } from '$env/dynamic/public';

const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

export type TurnstileResult =
	| { ok: true }
	| { ok: false; status: number; message: string };

export function turnstileSiteKey(): string {
	return publicEnv.PUBLIC_TURNSTILE_SITE_KEY?.trim() ?? '';
}

export function isTurnstileConfigured(): boolean {
	return Boolean(turnstileSiteKey() && privateEnv.TURNSTILE_SECRET_KEY?.trim());
}

type SiteverifyResponse = {
	success?: boolean;
	'error-codes'?: string[];
	action?: string;
};

/**
 * Checks a Turnstile token.
 *
 * `remoteIp` is optional in Cloudflare's API but sending it lets the challenge
 * be bound to the visitor's address. The caller supplies
 * `getClientAddress()`.
 */
export async function verifyTurnstile(
	token: FormDataEntryValue | null | undefined,
	remoteIp?: string
): Promise<TurnstileResult> {
	const secret = privateEnv.TURNSTILE_SECRET_KEY?.trim();
	const siteKey = turnstileSiteKey();

	if (!secret || !siteKey) {
		if (dev) {
			console.warn(
				'[turnstile] PUBLIC_TURNSTILE_SITE_KEY or TURNSTILE_SECRET_KEY is not set; skipping the CAPTCHA check in development.'
			);
			return { ok: true };
		}
		console.error('[turnstile] CAPTCHA is not configured; refusing the request.');
		return {
			ok: false,
			status: 503,
			message: 'The CAPTCHA check is not configured. Please try again later.'
		};
	}

	if (typeof token !== 'string' || !token.trim()) {
		return { ok: false, status: 400, message: 'Complete the CAPTCHA challenge.' };
	}

	const body = new URLSearchParams({ secret, response: token.trim() });
	if (remoteIp) body.set('remoteip', remoteIp);

	try {
		const response = await fetch(SITEVERIFY_URL, {
			method: 'POST',
			headers: { 'content-type': 'application/x-www-form-urlencoded' },
			body,
			signal: AbortSignal.timeout(5_000)
		});

		if (!response.ok) {
			console.error(`[turnstile] siteverify returned HTTP ${response.status}.`);
			return {
				ok: false,
				status: 503,
				message: 'The CAPTCHA check is temporarily unavailable. Please try again.'
			};
		}

		const result = (await response.json()) as SiteverifyResponse;
		if (result.success) return { ok: true };

		console.warn('[turnstile] challenge rejected:', result['error-codes']?.join(', ') ?? 'unknown');
		return {
			ok: false,
			status: 400,
			message: 'The CAPTCHA check failed. Please complete it again.'
		};
	} catch (cause) {
		console.error('[turnstile] verification request failed:', cause);
		return {
			ok: false,
			status: 503,
			message: 'The CAPTCHA check is temporarily unavailable. Please try again.'
		};
	}
}
