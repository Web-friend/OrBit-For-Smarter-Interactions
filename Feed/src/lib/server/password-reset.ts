import { createHash, createHmac, randomBytes, randomInt } from 'node:crypto';
import { dev } from '$app/environment';
import { env } from '$env/dynamic/private';
import { render } from 'svelte/server';
import { getMailConfig, sendMail } from '$lib/server/mailer';
import PasswordResetMail from '../../routes/api/Email_Services/password_reset/mail.svelte';
import { valkey, valkeyCall } from '$lib/server/valkey';

const RESET_TOKEN_TTL_SECONDS = 30 * 60;
const RESET_TOKEN_TTL_MINUTES = Math.round(RESET_TOKEN_TTL_SECONDS / 60);
const RESET_WINDOW_SECONDS = 60 * 60;
const RESET_IP_LIMIT = 10;
const RESET_EMAIL_LIMIT = 3;
const RESET_CODE_ATTEMPT_LIMIT = 5;
const RESET_CODE_IP_ATTEMPT_LIMIT = 30;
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

const CONSUME_CODE = `
local pair_attempts = redis.call('INCR', KEYS[2])
if pair_attempts == 1 then redis.call('EXPIRE', KEYS[2], ARGV[1]) end
local ip_attempts = redis.call('INCR', KEYS[3])
if ip_attempts == 1 then redis.call('EXPIRE', KEYS[3], ARGV[1]) end
if pair_attempts > tonumber(ARGV[2]) or ip_attempts > tonumber(ARGV[3]) then
	return nil
end
local user_id = redis.call('GET', KEYS[1])
if user_id then
	redis.call('DEL', KEYS[1])
	return user_id
end
return nil
`;

function secret(): string {
	const value = env.SESSION_PASSWORD;
	if (!value || value.length < 32) {
		throw new Error('SESSION_PASSWORD must be set to secure password-reset data.');
	}
	return value;
}

function hashedKey(
	kind: 'request-ip' | 'request-email' | 'token' | 'reset-code' | 'code-attempts',
	value: string
): string {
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

export function assertPasswordResetEmailConfigured(): void {
	getMailConfig();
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

export async function createPasswordResetCode(userId: number, email: string): Promise<string> {
	const code = String(randomInt(0, 100_000_000)).padStart(8, '0');
	const codeKey = hashedKey('reset-code', `${email}\0${code}`);
	await valkeyCall('password reset code creation', () =>
		valkey.set(codeKey, String(userId), 'EX', RESET_TOKEN_TTL_SECONDS)
	);
	return code;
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

export async function consumePasswordResetCode(
	email: string,
	code: string,
	ipAddress: string
): Promise<number | null> {
	const codeKey = hashedKey('reset-code', `${email}\0${code}`);
	const pairAttemptsKey = hashedKey('code-attempts', `${email}\0${ipAddress}`);
	const ipAttemptsKey = hashedKey('code-attempts', ipAddress);
	const result = await valkeyCall('password reset code consumption', () =>
		valkey.eval(
			CONSUME_CODE,
			3,
			codeKey,
			pairAttemptsKey,
			ipAttemptsKey,
			RESET_TOKEN_TTL_SECONDS,
			RESET_CODE_ATTEMPT_LIMIT,
			RESET_CODE_IP_ATTEMPT_LIMIT
		)
	);
	if (result === null) return null;
	const userId = Number(result);
	return Number.isSafeInteger(userId) && userId > 0 ? userId : null;
}

export async function sendPasswordResetEmail(
	to: string,
	resetUrl: string,
	resetCode: string,
	name?: string | null
): Promise<void> {
	const resetPageUrl = new URL('/reset-password', resetUrl).toString();
	const { body } = render(PasswordResetMail, {
		props: {
			resetUrl,
			resetPageUrl,
			resetCode,
			email: to,
			name: name ?? null,
			expiresInMinutes: RESET_TOKEN_TTL_MINUTES
		}
	});

	const greeting = name ? `Hi ${name},` : 'Hi,';
	const text = [
		greeting,
		'',
		`A password reset was requested for this address. Reset your password within ${RESET_TOKEN_TTL_MINUTES} minutes.`,
		'',
		`Reset your password: ${resetUrl}`,
		'',
		`Or visit ${resetPageUrl} and enter this recovery code: ${resetCode}`,
		'',
		'If the button didn’t work, copy and paste the link into your browser.',
		'',
		'If you did not request this, you can safely ignore this email. Your password won’t change.',
		'',
		'Orbit - Make space for what matters.'
	].join('\n');

	await sendMail({
		to,
		subject: 'Reset your Orbit password',
		text,
		html: body
	});
}
