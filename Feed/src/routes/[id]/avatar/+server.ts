import { createHash } from 'node:crypto';
import type { RequestHandler } from './$types';
import { connectDatabase, db } from '$lib/server/db';

const ALLOWED_MEDIA_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

export const GET: RequestHandler = async ({ params, request }) => {
	const userId = Number(params.id);
	if (!Number.isInteger(userId) || userId < 1) {
		return new Response(null, { status: 404, headers: { 'cache-control': 'no-store' } });
	}

	try {
		await connectDatabase();
		const image = await db.orm.public.ProfileImage.where({ userId })
			.select('data', 'mediaType')
			.first();
		if (!image || !ALLOWED_MEDIA_TYPES.has(image.mediaType)) {
			return new Response(null, { status: 404, headers: { 'cache-control': 'no-store' } });
		}

		const etag = `"${createHash('sha256').update(image.data).digest('hex')}"`;
		const headers = new Headers({
			'cache-control': 'public, max-age=0, must-revalidate',
			'content-type': image.mediaType,
			'content-length': String(image.data.byteLength),
			'etag': etag,
			'x-content-type-options': 'nosniff'
		});
		const ifNoneMatch = request.headers.get('if-none-match');
		if (ifNoneMatch?.split(',').some((value) => value.trim() === etag || value.trim() === '*')) {
			return new Response(null, { status: 304, headers });
		}

		const body = new ArrayBuffer(image.data.byteLength);
		new Uint8Array(body).set(image.data);
		return new Response(body, { headers });
	} catch (cause) {
		console.error('Failed to load profile picture:', cause);
		return new Response(null, { status: 503, headers: { 'cache-control': 'no-store' } });
	}
};