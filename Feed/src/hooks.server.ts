import { getIronSession, type CookieJar } from 'iron-session';
import type { Handle } from '@sveltejs/kit';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_PUBLISHABLE_KEY } from '$env/static/public';
import { getSessionOptions, lockSessionIdentity, type SessionData } from '$lib/server/session';
import { valkey } from '$lib/server/valkey';
import { startPostWriteBehind } from '$lib/server/post-write-behind';
// The realtime server is started with the HTTP server it lives on. See the
// module for why it is started this way.
import '$lib/server/realtime-boot';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.supabase = createClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_PUBLISHABLE_KEY);
	event.locals.valkey = valkey;
	startPostWriteBehind(event.locals.valkey, event.locals.supabase);

	const secureCookie = event.url.protocol === 'https:';
	const cookieJar: CookieJar = {
		read: (name) => event.cookies.get(name),
		names: () => event.cookies.getAll().map(({ name }) => name),
		write: (name, value, options) => {
			event.cookies.set(name, value, { ...options, path: options.path ?? '/' });
		}
	};

	// The session carries the identity every request runs as. It is locked so
	// that the id cannot be rewritten by a route, a link or a parameter: only
	// `signIn` in $lib/server/session can set it.
	event.locals.session = lockSessionIdentity(
		await getIronSession<SessionData>(cookieJar, getSessionOptions(secureCookie))
	);
	return resolve(event);
};
