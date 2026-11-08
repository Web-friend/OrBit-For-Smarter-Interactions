import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from 'node:crypto';
import * as OTPAuth from 'otpauth';

const ISSUER = 'Orbit';
const TOKEN_DIGITS = 6;
const TOKEN_PERIOD_SECONDS = 30;
const RECOVERY_CODE_COUNT = 10;

export function createTotpEnrollment(email: string): { secret: string; uri: string } {
	const secret = new OTPAuth.Secret({ size: 20 });
	const totp = new OTPAuth.TOTP({
		issuer: ISSUER,
		label: email,
		algorithm: 'SHA1',
		digits: TOKEN_DIGITS,
		period: TOKEN_PERIOD_SECONDS,
		secret
	});

	return { secret: secret.base32, uri: totp.toString() };
}

export function verifyTotpCode(
	secretBase32: string,
	token: string,
	lastAcceptedCounter: number | null,
	timestamp = Date.now()
): number | null {
	if (!new RegExp(`^\\d{${TOKEN_DIGITS}}$`).test(token)) return null;

	const totp = new OTPAuth.TOTP({
		issuer: ISSUER,
		label: 'account',
		algorithm: 'SHA1',
		digits: TOKEN_DIGITS,
		period: TOKEN_PERIOD_SECONDS,
		secret: OTPAuth.Secret.fromBase32(secretBase32)
	});
	const delta = totp.validate({ token, timestamp, window: 1, afterCounter: lastAcceptedCounter });

	return delta === null ? null : totp.counter({ timestamp }) + delta;
}

export function encryptTotpSecret(secret: string): string {
	const iv = randomBytes(12);
	const cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv);
	const ciphertext = Buffer.concat([cipher.update(secret, 'utf8'), cipher.final()]);

	return [
		'v1',
		iv.toString('base64url'),
		cipher.getAuthTag().toString('base64url'),
		ciphertext.toString('base64url')
	].join('.');
}

export function decryptTotpSecret(value: string): string {
	const [version, encodedIv, encodedTag, encodedCiphertext, extra] = value.split('.');
	if (version !== 'v1' || !encodedIv || !encodedTag || !encodedCiphertext || extra !== undefined) {
		throw new Error('Stored two-step verification secret is invalid.');
	}

	const iv = Buffer.from(encodedIv, 'base64url');
	const tag = Buffer.from(encodedTag, 'base64url');
	if (iv.length !== 12 || tag.length !== 16) {
		throw new Error('Stored two-step verification secret is invalid.');
	}

	const decipher = createDecipheriv('aes-256-gcm', encryptionKey(), iv);
	decipher.setAuthTag(tag);
	return Buffer.concat([
		decipher.update(Buffer.from(encodedCiphertext, 'base64url')),
		decipher.final()
	]).toString('utf8');
}

export function generateRecoveryCodes(): string[] {
	return Array.from({ length: RECOVERY_CODE_COUNT }, () => randomBytes(9).toString('hex').toUpperCase());
}

export function normalizeRecoveryCode(code: string): string {
	return code.replace(/[\s-]/g, '').toUpperCase();
}

export function hashRecoveryCode(code: string): string {
	return createHash('sha256').update(normalizeRecoveryCode(code)).digest('hex');
}

function encryptionKey(): Buffer {
	const password = process.env.SESSION_PASSWORD;
	if (!password || password.length < 32) {
		throw new Error('SESSION_PASSWORD must be set to encrypt two-step verification secrets.');
	}

	return Buffer.from(
		hkdfSync(
			'sha256',
			password,
			'feed:totp-secret:v1',
			'authenticated-encryption-key',
			32
		)
	);
}