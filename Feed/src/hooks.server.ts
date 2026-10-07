import { getIronSession, type CookieJar } from 'iron-session';
import type { Handle } from '@sveltejs/kit';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_PUBLISHABLE_KEY } from '$env/static/public';
import { getSessionOptions, type SessionData } from '$lib/server/session';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.supabase = createClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_PUBLISHABLE_KEY);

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
