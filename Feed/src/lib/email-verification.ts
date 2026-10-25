/**
 * Rules shared by the settings form and the server-side verification flow.
 *
 * A verification key is a six-digit code that is valid for ten minutes. The
 * constants live here so the browser can show the same length and expiry the
 * server enforces; nothing in this module touches the database.
 */

/** How many digits a verification key contains. */
export const VERIFICATION_CODE_LENGTH = 6;

/** How long a key remains valid after it was created. */
export const VERIFICATION_CODE_TTL_MS = 10 * 60 * 1000;

/** The shortest interval between two codes sent to the same address. */
export const VERIFICATION_RESEND_COOLDOWN_MS = 60 * 1000;

/** A verification key is exactly six ASCII digits. */
export const VERIFICATION_CODE_PATTERN = /^\d{6}$/;

/** The longest address the platform accepts, matching the signup limit. */
export const MAX_VERIFICATION_EMAIL_LENGTH = 254;

/** Lower-cases and trims an address so the database has one spelling. */
export function normaliseVerificationEmail(value: string | null | undefined): string {
	return (value ?? '').trim().toLowerCase();
}

/** A deliberately simple check; delivery is the real proof of ownership. */
export function isValidVerificationEmail(value: string): boolean {
	return (
		value.length > 0 &&
		value.length <= MAX_VERIFICATION_EMAIL_LENGTH &&
		/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
	);
}

/** Normalises a pasted key by removing spaces and hyphens. */
export function normaliseVerificationKey(value: string | null | undefined): string {
	return (value ?? '').replace(/[\s-]+/g, '');
}

/**
 * Converts the `createdAt` value the Postgres driver returns into a date.
 *
 * `TimestamptzString` columns come back as Postgres' text form
 * (`2026-10-25 17:00:00.123+00`), which `Date` understands. A `Date` is also
 * accepted so the helper stays useful in tests and callers that already have
 * one.
 */
export function verificationCreatedAt(value: string | Date): Date | null {
	const date = value instanceof Date ? value : new Date(value);
	return Number.isNaN(date.getTime()) ? null : date;
}

/** True once ten minutes have passed since the key was created. */
export function isVerificationExpired(
	createdAt: string | Date,
	now: number = Date.now()
): boolean {
	const date = verificationCreatedAt(createdAt);
	if (!date) return true;
	return now - date.getTime() >= VERIFICATION_CODE_TTL_MS;
}

/** Milliseconds left before a key expires; never negative. */
export function verificationRemainingMs(
	createdAt: string | Date,
	now: number = Date.now()
): number {
	const date = verificationCreatedAt(createdAt);
	if (!date) return 0;
	return Math.max(0, VERIFICATION_CODE_TTL_MS - (now - date.getTime()));
}

/** Hides most of an address in a status message. */
export function maskVerificationEmail(email: string): string {
	const [local, domain] = email.split('@');
	if (!local || !domain) return email;
	const visible = local.slice(0, 1);
	return `${visible}${'•'.repeat(Math.max(1, local.length - 1))}@${domain}`;
}
