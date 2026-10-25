import { createHmac } from 'node:crypto';
import { env } from '$env/dynamic/private';
import { valkey, valkeyCall } from '$lib/server/valkey';

const WINDOW_SECONDS = 15 * 60;
const IP_ATTEMPT_LIMIT = 20;
const ACCOUNT_FAILURE_LIMIT = 5;
const INITIAL_LOCK_SECONDS = 60;
const MAX_LOCK_SECONDS = 15 * 60;
const KEY_PREFIX = 'feed:login-limit:v1';

const INCREMENT_WINDOW = `
local count = redis.call('INCR', KEYS[1])
if count == 1 then
  redis.call('EXPIRE', KEYS[1], ARGV[1])
end
return { count, redis.call('TTL', KEYS[1]) }
`;

const RECORD_FAILURE = `
local failures = redis.call('INCR', KEYS[1])
redis.call('EXPIRE', KEYS[1], ARGV[1])
if failures < tonumber(ARGV[2]) then
  return 0
end
local delay = math.min(
  tonumber(ARGV[3]) * (2 ^ (failures - tonumber(ARGV[2]))),
  tonumber(ARGV[4])
)
redis.call('SET', KEYS[2], '1', 'EX', delay)
return delay
`;

function keyFor(kind: 'ip' | 'account' | 'account-lock', value: string): string {
	const secret = env.SESSION_PASSWORD;
	if (!secret || secret.length < 32) {
		throw new Error('SESSION_PASSWORD must be set to hash login rate-limit keys.');
	}
	const digest = createHmac('sha256', secret).update(value).digest('hex');
	return `${KEY_PREFIX}:${kind}:${digest}`;
}

export type LoginLimitResult =
	| { allowed: true }
	| { allowed: false; retryAfterSeconds: number; reason: 'rate-limited' | 'unavailable' };

export async function checkLoginAttempt(ipAddress: string, email: string): Promise<LoginLimitResult> {
	try {
		const ipKey = keyFor('ip', ipAddress);
		const accountLockKey = keyFor('account-lock', email);
		const result: unknown = await valkeyCall('login IP attempt counter', () =>
			valkey.eval(INCREMENT_WINDOW, 1, ipKey, WINDOW_SECONDS)
		);
		if (!Array.isArray(result) || result.length !== 2) {
			throw new Error('Login IP attempt counter returned an invalid result.');
		}
		const attempts = Number(result[0]);
		const ttl = Number(result[1]);
		if (!Number.isSafeInteger(attempts) || !Number.isSafeInteger(ttl)) {
			throw new Error('Login IP attempt counter returned invalid values.');
		}

		if (attempts > IP_ATTEMPT_LIMIT) {
			return {
				allowed: false,
				retryAfterSeconds: Math.max(ttl, 1),
				reason: 'rate-limited'
			};
		}

		const lockTtl = await valkeyCall('login account lock check', () => valkey.ttl(accountLockKey));
		if (lockTtl > 0) {
			return { allowed: false, retryAfterSeconds: lockTtl, reason: 'rate-limited' };
		}

		return { allowed: true };
	} catch (error) {
		console.error('[auth] Login rate limiter unavailable; refusing login attempt.', error);
		return { allowed: false, retryAfterSeconds: 5, reason: 'unavailable' };
	}
}

export async function recordFailedLogin(email: string): Promise<LoginLimitResult> {
	try {
		const accountKey = keyFor('account', email);
		const accountLockKey = keyFor('account-lock', email);
		const result = await valkeyCall('login account failure counter', () =>
			valkey.eval(
				RECORD_FAILURE,
				2,
				accountKey,
				accountLockKey,
				WINDOW_SECONDS,
				ACCOUNT_FAILURE_LIMIT,
				INITIAL_LOCK_SECONDS,
				MAX_LOCK_SECONDS
			)
		);
		const delay = Number(result);
		if (!Number.isSafeInteger(delay) || delay < 0) {
			throw new Error('Login account failure counter returned an invalid result.');
		}

		return delay > 0
			? { allowed: false, retryAfterSeconds: delay, reason: 'rate-limited' }
			: { allowed: true };
	} catch (error) {
		console.error('[auth] Failed to record login failure.', error);
		return { allowed: false, retryAfterSeconds: 5, reason: 'unavailable' };
	}
}

export async function clearFailedLogins(email: string): Promise<boolean> {
	try {
		const accountKey = keyFor('account', email);
		const accountLockKey = keyFor('account-lock', email);
		await valkeyCall('login account failure reset', () => valkey.del(accountKey, accountLockKey));
		return true;
	} catch (error) {
		console.error('[auth] Failed to clear login failure state.', error);
		return false;
	}
}
