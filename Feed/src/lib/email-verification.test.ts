// @ts-expect-error -- bun:test ships with the Bun runtime; @types/bun is not a dependency.
import { describe, expect, test } from 'bun:test';
import {
	isValidVerificationEmail,
	isVerificationExpired,
	maskVerificationEmail,
	normaliseVerificationEmail,
	normaliseVerificationKey,
	verificationRemainingMs,
	VERIFICATION_CODE_TTL_MS
} from './email-verification';

describe('verification email normalisation', () => {
	test('trims and lower-cases an address', () => {
		expect(normaliseVerificationEmail('  Person@Example.COM ')).toBe('person@example.com');
		expect(normaliseVerificationEmail(null)).toBe('');
	});

	test('accepts ordinary addresses and rejects malformed ones', () => {
		expect(isValidVerificationEmail('person@example.com')).toBe(true);
		expect(isValidVerificationEmail('person@localhost')).toBe(false);
		expect(isValidVerificationEmail('person example.com')).toBe(false);
		expect(isValidVerificationEmail('')).toBe(false);
		expect(isValidVerificationEmail(`${'a'.repeat(250)}@example.com`)).toBe(false);
	});
});

describe('verification keys', () => {
	test('removes spaces and hyphens from a pasted code', () => {
		expect(normaliseVerificationKey(' 123 456 ')).toBe('123456');
		expect(normaliseVerificationKey('123-456')).toBe('123456');
		expect(normaliseVerificationKey(null)).toBe('');
	});

	test('a fresh key is valid and a ten-minute-old key is expired', () => {
		const now = Date.UTC(2026, 9, 25, 12, 0, 0);
		const created = new Date(now).toISOString();

		expect(isVerificationExpired(created, now)).toBe(false);
		expect(verificationRemainingMs(created, now)).toBe(VERIFICATION_CODE_TTL_MS);

		const almostExpired = now + VERIFICATION_CODE_TTL_MS - 1;
		expect(isVerificationExpired(created, almostExpired)).toBe(false);
		expect(verificationRemainingMs(created, almostExpired)).toBe(1);

		expect(isVerificationExpired(created, now + VERIFICATION_CODE_TTL_MS)).toBe(true);
		expect(verificationRemainingMs(created, now + VERIFICATION_CODE_TTL_MS)).toBe(0);
	});

	test('understands the Postgres timestamp form and refuses junk', () => {
		const now = Date.UTC(2026, 9, 25, 12, 0, 0);
		// This is the text form the Postgres driver returns.
		expect(isVerificationExpired('2026-10-25 12:00:00.000+00', now)).toBe(false);
		expect(isVerificationExpired('not-a-date', now)).toBe(true);
	});
});

describe('maskVerificationEmail', () => {
	test('hides all but the first character of the local part', () => {
		expect(maskVerificationEmail('person@example.com')).toBe('p•••••@example.com');
		expect(maskVerificationEmail('not-an-address')).toBe('not-an-address');
	});
});
