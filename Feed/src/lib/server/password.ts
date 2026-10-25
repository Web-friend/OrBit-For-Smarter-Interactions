import { pbkdf2, randomBytes, timingSafeEqual } from 'node:crypto';

const ITERATIONS = 310_000;
const KEY_LENGTH = 32;
const DIGEST = 'sha256';

function derive(password: string, salt: Buffer, iterations: number): Promise<Buffer> {
	return new Promise((resolve, reject) => {
		pbkdf2(password, salt, iterations, KEY_LENGTH, DIGEST, (error, key) => {
			if (error) reject(error);
			else resolve(key);
		});
	});
}

export async function hashPassword(password: string): Promise<string> {
	const salt = randomBytes(16);
	const key = await derive(password, salt, ITERATIONS);
	return `pbkdf2$${ITERATIONS}$${salt.toString('hex')}$${key.toString('hex')}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
	const [algorithm, iterationText, saltHex, keyHex] = stored.split('$');
	if (algorithm !== 'pbkdf2' || !iterationText || !saltHex || !keyHex) {
		// Legacy plaintext values are rejected. They cannot be verified safely,
		// so the account must be reset through the password-reset flow.
		return false;
	}

	const iterations = Number(iterationText);
	const salt = Buffer.from(saltHex, 'hex');
	const expected = Buffer.from(keyHex, 'hex');
	if (!Number.isSafeInteger(iterations) || iterations < 1 || expected.length !== KEY_LENGTH || salt.length !== 16) {
		return false;
	}

	const actual = await derive(password, salt, iterations);
	return timingSafeEqual(actual, expected);
}
