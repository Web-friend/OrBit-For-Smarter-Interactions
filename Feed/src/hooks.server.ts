import { getIronSession, type CookieJar } from 'iron-session';
import type { Handle, HandleServerError, ServerInit } from '@sveltejs/kit';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_PUBLISHABLE_KEY } from '$env/static/public';
import { env } from '$env/dynamic/private';
import { getSessionOptions, lockSessionIdentity, type SessionData } from '$lib/server/session';
import { valkey } from '$lib/server/valkey';
import { startPostWriteBehind } from '$lib/server/post-write-behind';
import { applySecurityHeaders } from '$lib/server/security-headers';
import { seed } from '../prisma/seed';
// The realtime server is started with the HTTP server it lives on. See the
// module for why it is started this way.
import '$lib/server/realtime-boot';

/**
 * The server's Supabase client.
 *
 * Writes go through the service-role key when it is configured, so the
 * publishable key can stay read-only under row-level security. Falling back to
 * the publishable key keeps local development working, but that fallback logs
 * a warning: the migration in `supabase/migrations` denies anon writes, so a
 * deployment without the service key cannot publish posts.
 */
const supabaseKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim() || PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const supabase = createClient(PUBLIC_SUPABASE_URL, supabaseKey);

if (!env.SUPABASE_SERVICE_ROLE_KEY?.trim()) {
	console.warn(
		'[supabase] SUPABASE_SERVICE_ROLE_KEY is not set; falling back to the publishable key. Enable the service key before deploying so RLS can deny anonymous writes.'
	);
}

/**
 * Seeds the deterministic test accounts when the deployment explicitly asks
 * for them. This is opt-in so a production database never receives known
 * passwords by accident.
 */
export const init: ServerInit = async () => {
	if (process.env.SEED_TEST_ACCOUNTS === 'true') {
		await seed();
		console.info('Seeded deterministic test accounts.');
	}
};

export const handleError: HandleServerError = ({ error, event, status }) => {
	console.error(`[http] ${status} ${event.request.method} ${event.url.pathname}`, error);
	return {
		message: status === 404 ? 'Not found' : 'Something went wrong. Please try again.'
	};
};

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.supabase = supabase;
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

	const response = await resolve(event);
	return applySecurityHeaders(response, secureCookie);
};
