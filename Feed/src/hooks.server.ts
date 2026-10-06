import { getIronSession, type CookieJar } from 'iron-session';
import type { Handle } from '@sveltejs/kit';
import { getSessionOptions, type SessionData } from '$lib/server/session';

export const handle: Handle = async ({ event, resolve }) => {
	const secureCookie = event.url.protocol === 'https:';
	const cookieJar: CookieJar = {
		read: (name) => event.cookies.get(name),
		names: () => event.cookies.getAll().map(({ name }) => name),
		write: (name, value, options) => {
			event.cookies.set(name, value, { ...options, path: options.path ?? '/' });
		}
	};

	event.locals.session = await getIronSession<SessionData>(
		cookieJar,
		getSessionOptions(secureCookie)
	);
	return resolve(event);
};
