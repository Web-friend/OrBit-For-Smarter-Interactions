import { fileTypeFromBuffer } from 'file-type';

export const MAX_PROFILE_IMAGE_BYTES = 5_000_000;

const ALLOWED_MEDIA_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export type ProfileImageValidation =
	| { ok: true; data: Uint8Array; mediaType: string }
	| { ok: false; reason: 'empty' | 'too-large' | 'unsupported-type' | 'type-mismatch' };

export async function validateProfileImage(file: File): Promise<ProfileImageValidation> {
	if (file.size === 0) return { ok: false, reason: 'empty' };
	if (file.size > MAX_PROFILE_IMAGE_BYTES) return { ok: false, reason: 'too-large' };

	const data = new Uint8Array(await file.arrayBuffer());
	const detected = await fileTypeFromBuffer(data);
	if (!detected || !ALLOWED_MEDIA_TYPES.has(detected.mime)) {
		return { ok: false, reason: 'unsupported-type' };
	}
	if (file.type && file.type !== detected.mime) {
		return { ok: false, reason: 'type-mismatch' };
	}

	return { ok: true, data, mediaType: detected.mime };
}