// @ts-expect-error -- bun:test ships with the Bun runtime; @types/bun is not a dependency.
import { describe, expect, test } from 'bun:test';
import * as OTPAuth from 'otpauth';
import {
	createTotpEnrollment,
	decryptTotpSecret,
	encryptTotpSecret,
	generateRecoveryCodes,
	hashRecoveryCode,
	normalizeRecoveryCode,
	verifyTotpCode
} from './two-factor';

describe('two-factor helpers', () => {
	test('OTPAuth follows the RFC 6238 SHA-1 test vector', () => {
		const totp = new OTPAuth.TOTP({
			issuer: 'test',
			label: 'test',
			algorithm: 'SHA1',
			digits: 8,
			period: 30,
			secret: OTPAuth.Secret.fromUTF8('12345678901234567890')
		});

		expect(totp.generate({ timestamp: 59_000 })).toBe('94287082');
	});

	test('enrollment secrets verify one TOTP only once', () => {
		const timestamp = Date.UTC(2026, 10, 8, 12, 0, 0);
		const enrollment = createTotpEnrollment('alice@example.com');
		const parsed = OTPAuth.URI.parse(enrollment.uri);
		expect(parsed).toBeInstanceOf(OTPAuth.TOTP);
		if (!(parsed instanceof OTPAuth.TOTP)) throw new Error('Expected a TOTP enrollment URI.');

		const token = parsed.generate({ timestamp });
		const counter = verifyTotpCode(enrollment.secret, token, -1, timestamp);
		expect(counter).toBe(parsed.counter({ timestamp }));
		expect(verifyTotpCode(enrollment.secret, token, counter, timestamp)).toBeNull();
		expect(verifyTotpCode(enrollment.secret, 'abc123', null, timestamp)).toBeNull();
	});

	test('encrypted secrets round-trip and reject authentication-tag tampering', () => {
		const secret = createTotpEnrollment('alice@example.com').secret;
		const encrypted = encryptTotpSecret(secret);
		expect(decryptTotpSecret(encrypted)).toBe(secret);

		const [version, iv, tag, ciphertext] = encrypted.split('.');
		const changedTag = `${tag?.[0] === 'A' ? 'B' : 'A'}${tag?.slice(1)}`;
		expect(() => decryptTotpSecret([version, iv, changedTag, ciphertext].join('.'))).toThrow();
	});

	test('recovery codes are unique and hash consistently when formatted', () => {
		const codes = generateRecoveryCodes();
		expect(codes).toHaveLength(10);
		expect(new Set(codes).size).toBe(codes.length);
		for (const code of codes) {
			const formatted = `${code.slice(0, 4)}-${code.slice(4, 8)}-${code.slice(8)}`;
			expect(normalizeRecoveryCode(formatted)).toBe(code);
			expect(hashRecoveryCode(formatted)).toBe(hashRecoveryCode(code));
			expect(hashRecoveryCode(code)).toMatch(/^[a-f0-9]{64}$/);
		}
	});
});