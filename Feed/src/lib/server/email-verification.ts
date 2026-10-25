/**
 * The server side of email verification.
 *
 * A code lives in `VerificationToken` for ten minutes. Only the newest code
 * for a user/address pair is valid; sending another one replaces it. A
 * successful check writes a `VerifiedMail` row and deletes the token, so a
 * code cannot be replayed.
 */
import { randomInt } from 'node:crypto';
import { and } from '@prisma/orm-postgres/orm-client';
import { connectDatabase, db } from '$lib/server/db';
import { valkey, valkeyCall, valkeySafe } from '$lib/server/valkey';
import {
	isVerificationExpired,
	normaliseVerificationEmail,
	VERIFICATION_CODE_PATTERN,
	VERIFICATION_CODE_TTL_MS,
	VERIFICATION_RESEND_COOLDOWN_MS
} from '$lib/email-verification';

const ATTEMPT_LIMIT = 5;
const ATTEMPT_WINDOW_SECONDS = Math.round(VERIFICATION_CODE_TTL_MS / 1000);
const ATTEMPT_PREFIX = 'feed:email-verification:v1:attempts';

export type CreateTokenResult =
	| { ok: true; token: { id: number; verificationKey: string; createdAt: string } }
	| { ok: false; reason: 'cooldown'; retryAfterSeconds: number };

export type VerifyTokenResult =
	| { ok: true }
	| {
			ok: false;
			status: number;
			message: string;
	  };

/** A six-digit code, including leading zeroes. */
export function generateVerificationKey(): string {
	return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

function attemptKey(userId: number): string {
	return `${ATTEMPT_PREFIX}:${userId}`;
}

async function consumeAttempt(
	userId: number
): Promise<{ allowed: true } | { allowed: false; reason: 'too-many' | 'unavailable' }> {
	try {
		const count = await valkeyCall('email verification attempts', () =>
			valkey.incr(attemptKey(userId))
		);
		// Refresh the window on every attempt so a counter that briefly lost
		// its expiry can never lock an account out permanently. A persistent
		// guesser simply stays inside the same sliding window.
		await valkeySafe(
			'email verification attempt expiry',
			() => valkey.expire(attemptKey(userId), ATTEMPT_WINDOW_SECONDS),
			1
		);
		return count > ATTEMPT_LIMIT ? { allowed: false, reason: 'too-many' } : { allowed: true };
	} catch {
		// Verification is a security boundary; a cache that cannot count
		// attempts must not turn into an unlimited guessing window.
		return { allowed: false, reason: 'unavailable' };
	}
}

async function clearAttempts(userId: number): Promise<void> {
	await valkeySafe(
		'email verification attempts clear',
		() => valkey.del(attemptKey(userId)),
		0
	);
}

/** The newest token for one user/address pair, or null. */
async function latestToken(userId: number, email: string) {
	await connectDatabase();
	return db.orm.public.VerificationToken.where((token) =>
		and(token.userId.eq(userId), token.destinationMail.eq(email))
	)
		.orderBy((token) => token.createdAt.desc())
		.first();
}

/**
 * Issues a new code, replacing any older one for the same address.
 *
 * The cooldown is read from the previous row rather than a separate counter,
 * so it survives a Valkey outage and cannot be bypassed by clearing a cache.
 */
export async function createVerificationToken(
	userId: number,
	destinationMail: string
): Promise<CreateTokenResult> {
	const email = normaliseVerificationEmail(destinationMail);
	const previous = await latestToken(userId, email);

	if (previous && !isVerificationExpired(previous.createdAt)) {
		const createdAt = new Date(previous.createdAt).getTime();
		const elapsed = Date.now() - createdAt;
		if (elapsed < VERIFICATION_RESEND_COOLDOWN_MS) {
			return {
				ok: false,
				reason: 'cooldown',
				retryAfterSeconds: Math.max(
					1,
					Math.ceil((VERIFICATION_RESEND_COOLDOWN_MS - elapsed) / 1000)
				)
			};
		}
	}

	await connectDatabase();
	await db.orm.public.VerificationToken.where((token) =>
		and(token.userId.eq(userId), token.destinationMail.eq(email))
	).delete();

	const token = await db.orm.public.VerificationToken.create({
		userId,
		destinationMail: email,
		verificationKey: generateVerificationKey()
	});

	return {
		ok: true,
		token: {
			id: token.id,
			verificationKey: token.verificationKey,
			createdAt: token.createdAt
		}
	};
}

/** Removes a token whose message could not be delivered. */
export async function discardVerificationToken(id: number): Promise<void> {
	await connectDatabase();
	await db.orm.public.VerificationToken.where({ id }).delete();
}

/** The addresses this account has verified, newest first. */
export async function listVerifiedEmails(userId: number): Promise<string[]> {
	await connectDatabase();
	const rows = await db.orm.public.VerifiedMail.where({ userId })
		.select('email')
		.orderBy((mail) => mail.verifiedAt.desc())
		.all();
	return rows.map((row) => row.email);
}

/**
 * Checks a code and records the address as verified.
 *
 * Every failure is counted per user in Valkey. Five failures inside the
 * ten-minute window lock further attempts until the window expires; a
 * successful check clears the counter.
 */
export async function verifyEmailToken(
	userId: number,
	destinationMail: string,
	verificationKey: string
): Promise<VerifyTokenResult> {
	const email = normaliseVerificationEmail(destinationMail);
	const key = verificationKey.trim();

	if (!VERIFICATION_CODE_PATTERN.test(key)) {
		return { ok: false, status: 400, message: 'Enter the six-digit code from the email.' };
	}

	const attempt = await consumeAttempt(userId);
	if (!attempt.allowed) {
		return attempt.reason === 'too-many'
			? {
					ok: false,
					status: 429,
					message: 'Too many incorrect codes. Request a new code in a few minutes.'
				}
			: {
					ok: false,
					status: 503,
					message: 'Verification is temporarily unavailable. Please try again shortly.'
				};
	}

	await connectDatabase();
	const token = await db.orm.public.VerificationToken.where((row) =>
		and(
			row.userId.eq(userId),
			row.destinationMail.eq(email),
			row.verificationKey.eq(key)
		)
	)
		.orderBy((row) => row.createdAt.desc())
		.first();

	if (!token) {
		return {
			ok: false,
			status: 400,
			message: 'That code is not valid for this address. Check the email and try again.'
		};
	}

	if (isVerificationExpired(token.createdAt)) {
		await db.orm.public.VerificationToken.where({ id: token.id }).delete();
		return {
			ok: false,
			status: 400,
			message: 'That code has expired. Request a new one.'
		};
	}

	const owner = await db.orm.public.VerifiedMail.where({ email }).first();
	if (owner && owner.userId !== userId) {
		return {
			ok: false,
			status: 409,
			message: 'That address is already verified by another account.'
		};
	}

	if (!owner) {
		try {
			await db.orm.public.VerifiedMail.create({ userId, email });
		} catch (cause) {
			// A concurrent verification can win the unique constraint. Treat
			// that as success only when the winner is this same account.
			const after = await db.orm.public.VerifiedMail.where({ email }).first();
			if (!after || after.userId !== userId) {
				console.error('Failed to record a verified email:', cause);
				return {
					ok: false,
					status: 409,
					message: 'That address is already verified by another account.'
				};
			}
		}
	}

	await db.orm.public.VerificationToken.where((row) =>
		and(row.userId.eq(userId), row.destinationMail.eq(email))
	).delete();
	await clearAttempts(userId);

	return { ok: true };
}
