// @ts-expect-error -- bun:test ships with the Bun runtime; @types/bun is not a dependency.
import { describe, expect, test } from 'bun:test';
import { MAX_PROFILE_IMAGE_BYTES, validateProfileImage } from './profile-image';

const PNG_HEADER = new Uint8Array([
	0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52,
	0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0, 0, 0, 0, 0
]);

function pngFile(size: number, type = 'image/png'): File {
	const data = new Uint8Array(size);
	data.set(PNG_HEADER);
	return new File([data], 'avatar.png', { type });
}

describe('validateProfileImage', () => {
	test('accepts a supported image at exactly 5,000,000 bytes', async () => {
		const result = await validateProfileImage(pngFile(MAX_PROFILE_IMAGE_BYTES));

		expect(result.ok).toBe(true);
		if (result.ok) {
			expect(result.data.byteLength).toBe(MAX_PROFILE_IMAGE_BYTES);
			expect(result.mediaType).toBe('image/png');
		}
	});

	test('rejects images one byte over the limit before reading them', async () => {
		const result = await validateProfileImage(pngFile(MAX_PROFILE_IMAGE_BYTES + 1));
		expect(result).toEqual({ ok: false, reason: 'too-large' });
	});

	test('rejects unsupported and mismatched media types', async () => {
		expect(await validateProfileImage(new File(['<svg/>'], 'avatar.svg', { type: 'image/svg+xml' }))).toEqual({
			ok: false,
			reason: 'unsupported-type'
		});
		expect(await validateProfileImage(pngFile(PNG_HEADER.length, 'image/jpeg'))).toEqual({
			ok: false,
			reason: 'type-mismatch'
		});
	});

	test('rejects empty uploads', async () => {
		expect(await validateProfileImage(new File([], 'empty.png', { type: 'image/png' }))).toEqual({
			ok: false,
			reason: 'empty'
		});
	});
});