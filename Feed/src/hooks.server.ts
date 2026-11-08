import { getIronSession, type CookieJar } from 'iron-session';
import type { Handle, HandleServerError, ServerInit } from '@sveltejs/kit';
import { createClient } from '@supabase/supabase-js';
import { PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_PUBLISHABLE_KEY } from '$env/static/public';
import { env } from '$env/dynamic/private';
import { getSessionOptions, lockSessionIdentity, type SessionData } from '$lib/server/session';
import { valkey } from '$lib/server/valkey';
import { startPostWriteBehind } from '$lib/server/post-write-behind';
import { applySecurityHeaders } from '$lib/server/security-headers';
import { isSupabaseApiKey, isSupabasePersonalAccessToken } from '$lib/server/supabase-key';
import { seed } from '../prisma/seed';
// The realtime server is started with the HTTP server it lives on. See the
// module for why it is started this way.
import '$lib/server/realtime-boot';
import { startNotificationOutboxLoop } from '$lib/server/notification-outbox';

// The outbox drainer belongs to the server process as a whole, not to any
// request: it is started once here, and a guard in the module keeps a
// development reload from starting it twice.
startNotificationOutboxLoop();

/**
 * The server's Supabase client.
 *
 * Writes go through the secret key when it is configured, so the publishable
 * key can stay read-only under row-level security. The secret key is also used
 * for reads, which is why an unusable value must be rejected here: a personal
 * access token (`sbp_...`) or any other non-API value would make every read
 * fail with `401 Invalid API key`, including the public feed.
 *
 * Falling back to the publishable key keeps reads working. The migration in
 * `supabase/migrations` denies anonymous writes, so a deployment without the
 * secret key can read the feed but cannot publish posts.
 */
const configuredServiceKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
const serviceKey = isSupabaseApiKey(configuredServiceKey) ? configuredServiceKey : undefined;

if (!serviceKey) {
	if (isSupabasePersonalAccessToken(configuredServiceKey)) {
		console.warn(
			'[supabase] SUPABASE_SERVICE_ROLE_KEY looks like a personal access token (sbp_...). Move it to SUPABASE_ACCESS_TOKEN; the runtime needs the project secret key (sb_secret_...) or the legacy service_role JWT. Falling back to the publishable key: reads will work, but writes are rejected once row-level security is applied.'
		);
	} else if (configuredServiceKey) {
		console.warn(
			'[supabase] SUPABASE_SERVICE_ROLE_KEY is not a recognised Supabase API key. Expected sb_secret_..., sb_publishable_..., or a legacy JWT. Falling back to the publishable key: reads will work, but writes are rejected once row-level security is applied.'
		);
	} else {
		console.warn(
			'[supabase] SUPABASE_SERVICE_ROLE_KEY is not set; falling back to the publishable key. Set the project secret key before deploying so the app can publish posts under row-level security.'
		);
	}
}

const supabaseKey = serviceKey ?? PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const supabase = createClient(PUBLIC_SUPABASE_URL, supabaseKey);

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
