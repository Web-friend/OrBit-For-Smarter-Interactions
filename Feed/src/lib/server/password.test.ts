// @ts-expect-error -- bun:test ships with the Bun runtime; @types/bun is not a dependency.
import { describe, expect, test } from 'bun:test';
import { hashPassword, verifyPassword } from './password';

describe('hashPassword / verifyPassword', () => {
	test('a hashed password verifies against the original value', async () => {
		const stored = await hashPassword('Correct-Horse9');

		expect(stored.startsWith('pbkdf2$')).toBe(true);
		expect(await verifyPassword('Correct-Horse9', stored)).toBe(true);
	});

	test('a wrong password does not verify', async () => {
		const stored = await hashPassword('Correct-Horse9');

		expect(await verifyPassword('Wrong-Horse9', stored)).toBe(false);
	});

	test('a stored plaintext value is never accepted', async () => {
		expect(await verifyPassword('secret', 'secret')).toBe(false);
	});
});
