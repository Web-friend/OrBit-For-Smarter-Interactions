import { createHash, createHmac, randomBytes } from 'node:crypto';
import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import { valkey, valkeyCall } from '$lib/server/valkey';

const RESET_TOKEN_TTL_SECONDS = 30 * 60;
const RESET_WINDOW_SECONDS = 60 * 60;
const RESET_IP_LIMIT = 10;
const RESET_EMAIL_LIMIT = 3;
const KEY_PREFIX = 'feed:password-reset:v1';

const INCREMENT_LIMITS = `
local ip_count = redis.call('INCR', KEYS[1])
if ip_count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
local email_count = redis.call('INCR', KEYS[2])
if email_count == 1 then redis.call('EXPIRE', KEYS[2], ARGV[1]) end
return { ip_count, redis.call('TTL', KEYS[1]), email_count, redis.call('TTL', KEYS[2]) }
`;

const CONSUME_TOKEN = `
local user_id = redis.call('GET', KEYS[1])
if user_id then redis.call('DEL', KEYS[1]) end
return user_id
`;

function secret(): string {
	const value = env.SESSION_PASSWORD;
	if (!value || value.length < 32) {
		throw new Error('SESSION_PASSWORD must be set to secure password-reset data.');
	}
	return value;
}

function hashedKey(kind: 'request-ip' | 'request-email' | 'token', value: string): string {
	const digest =
		kind === 'token'
			? createHash('sha256').update(value).digest('hex')
			: createHmac('sha256', secret()).update(value).digest('hex');
	return `${KEY_PREFIX}:${kind}:${digest}`;
}

export type PasswordResetLimitResult =
	| { allowed: true }
	| { allowed: false; retryAfterSeconds: number; reason: 'rate-limited' | 'unavailable' };

export function passwordResetOrigin(requestOrigin: string): string {
	const configuredOrigin = env.ORIGIN?.trim();
	const value = configuredOrigin || (dev ? requestOrigin : '');
	if (!value) throw new Error('ORIGIN must be configured before sending password reset links.');

	const url = new URL(value);
	if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
		throw new Error('ORIGIN must be a valid HTTP or HTTPS origin.');
	}
	return url.origin;
}

function getPasswordResetEmailConfig(): { apiKey: string; from: string; endpoint: string } {
	const apiKey = env.RESEND_API_KEY?.trim();
	const from = env.RESET_EMAIL_FROM?.trim();
	if (!apiKey || !from) {
		throw new Error('RESEND_API_KEY and RESET_EMAIL_FROM must be configured for password recovery.');
	}
	// The endpoint override exists for tests: a local server can accept the
	// request without delivering mail. Deployments leave it unset.
	const endpoint = env.RESEND_API_URL?.trim() || 'https://api.resend.com/emails';
	return { apiKey, from, endpoint };
}

export function assertPasswordResetEmailConfigured(): void {
	getPasswordResetEmailConfig();
}

export async function checkPasswordResetRequest(
	ipAddress: string,
	email: string
): Promise<PasswordResetLimitResult> {
	try {
		const ipKey = hashedKey('request-ip', ipAddress);
		const emailKey = hashedKey('request-email', email);
		const result: unknown = await valkeyCall('password reset request limits', () =>
			valkey.eval(
				INCREMENT_LIMITS,
				2,
				ipKey,
				emailKey,
				RESET_WINDOW_SECONDS
			)
		);
		if (!Array.isArray(result) || result.length !== 4) {
			throw new Error('Password reset rate limiter returned an invalid result.');
		}
		const [ipCount, ipTtl, emailCount, emailTtl] = result.map(Number);
		if (![ipCount, ipTtl, emailCount, emailTtl].every(Number.isSafeInteger)) {
			throw new Error('Password reset rate limiter returned invalid values.');
		}
		if (ipCount > RESET_IP_LIMIT || emailCount > RESET_EMAIL_LIMIT) {
			return {
				allowed: false,
				retryAfterSeconds: Math.max(1, ipCount > RESET_IP_LIMIT ? ipTtl : emailTtl),
				reason: 'rate-limited'
			};
		}
		return { allowed: true };
	} catch (error) {
		console.error('[auth] Password reset request limiter unavailable.', error);
		return { allowed: false, retryAfterSeconds: 5, reason: 'unavailable' };
	}
}

export async function createPasswordResetToken(userId: number): Promise<string> {
	const token = randomBytes(32).toString('base64url');
	const key = hashedKey('token', token);
	await valkeyCall('password reset token creation', () =>
		valkey.set(key, String(userId), 'EX', RESET_TOKEN_TTL_SECONDS)
	);
	return token;
}

export async function consumePasswordResetToken(token: string): Promise<number | null> {
	const key = hashedKey('token', token);
	const result = await valkeyCall('password reset token consumption', () =>
		valkey.eval(CONSUME_TOKEN, 1, key)
	);
	if (result === null) return null;
	const userId = Number(result);
	return Number.isSafeInteger(userId) && userId > 0 ? userId : null;
}

export async function sendPasswordResetEmail(to: string, resetUrl?: string): Promise<void> {
	const { apiKey, from, endpoint } = getPasswordResetEmailConfig();

	const text = resetUrl
		? `A password reset was requested for this address. Reset your password within 30 minutes: ${resetUrl}\n\nIf you did not request this, ignore this email.`
		: 'A password reset was requested for this address. If an account is associated with it, a separate email will contain a reset link. If you did not request this, ignore this email.';
	const html = resetUrl
		? `<p>A password reset was requested for this address.</p><p><a href="${resetUrl}">Reset your password</a>. This link expires in 30 minutes.</p><p>If you did not request this, ignore this email.</p>`
		: '<p>A password reset was requested for this address. If an account is associated with it, a separate email will contain a reset link.</p><p>If you did not request this, ignore this email.</p>';

	const response = await fetch(endpoint, {
		method: 'POST',
		headers: {
			Authorization: `Bearer ${apiKey}`,
			'Content-Type': 'application/json'
		},
		body: JSON.stringify({
			from,
			to: [to],
			subject: 'Reset your Orbit password',
			text,
			html
		})
	});
	if (!response.ok) {
		throw new Error(`Resend rejected the password reset email with HTTP ${response.status}.`);
	}
}
