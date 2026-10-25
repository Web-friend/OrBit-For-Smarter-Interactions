import { env } from '$env/dynamic/private';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';
import { isSupabaseApiKey, isSupabasePersonalAccessToken } from '$lib/server/supabase-key';
import { isMailConfigured } from '$lib/server/mailer';
import { isTurnstileConfigured } from '$lib/server/turnstile';
import type { PageServerLoad } from './$types';

/**
 * A redacted view of the running configuration.
 *
 * Booleans and hosts only: no token, key or connection string is ever sent to
 * the page. This is enough to tell whether a local feature can work without
 * digging through `.env`.
 */
export const load: PageServerLoad = async () => {
	const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

	return {
		supabaseHost: new URL(PUBLIC_SUPABASE_URL).host,
		hasSupabaseSecretKey: isSupabaseApiKey(serviceKey) && !isSupabasePersonalAccessToken(serviceKey),
		serviceKeyLooksLikePersonalToken: isSupabasePersonalAccessToken(serviceKey),
		hasValkey: Boolean(
			env.VALKEY_URL ||
				env.UPSTASH_REDIS_TCP_URL ||
				(env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN)
		),
		hasPasswordRecovery: Boolean(env.RESEND_API_KEY && env.RESET_EMAIL_FROM && env.ORIGIN),
		hasMailDelivery: isMailConfigured(),
		hasTurnstile: isTurnstileConfigured(),
		seedsTestAccounts: env.SEED_TEST_ACCOUNTS === 'true',
		hasDatabaseUrl: Boolean(env.DATABASE_URL),
		nodeEnv: process.env.NODE_ENV ?? 'development'
	};
};
