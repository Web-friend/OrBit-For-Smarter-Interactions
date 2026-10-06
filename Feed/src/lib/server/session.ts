import { env } from '$env/dynamic/private';
import type { SessionOptions } from 'iron-session';

const password = env.SESSION_PASSWORD;

if (!password || password.length < 32) {
	throw new Error('SESSION_PASSWORD must be set to a value of at least 32 characters.');
}

export interface SessionData {
	userId?: string;
}

export function getSessionOptions(secure: boolean): SessionOptions {
	return {
		password,
		cookieName: 'feed_session',
		cookieOptions: {
			httpOnly: true,
			secure,
			sameSite: 'lax',
			path: '/',
			maxAge: 60 * 60 * 24 * 7
		}
	};
}
