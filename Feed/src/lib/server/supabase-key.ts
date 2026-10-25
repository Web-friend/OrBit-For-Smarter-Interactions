/**
 * Supabase credential classification.
 *
 * Supabase hands out several credentials that look similar but are not
 * interchangeable:
 *
 * - `sb_publishable_...` — the browser/anon key. Safe to embed; reads only
 *   once row-level security is applied.
 * - `sb_secret_...` — the server secret key. Bypasses RLS and is the runtime
 *   writer. This is the modern replacement for the legacy service-role JWT.
 * - `eyJ...` — a legacy JWT (the old `anon` or `service_role` key).
 * - `sbp_...` — a personal access token for the Supabase CLI and Management
 *   API. It is NOT a project API key; sending it as `apikey` returns
 *   `401 Invalid API key`.
 *
 * The runtime must only ever pass the first three to `createClient`. A
 * personal access token in `SUPABASE_SERVICE_ROLE_KEY` used to break every
 * Supabase read, because the service key is chosen first and is also used for
 * reads. These helpers keep that mistake from taking down the feed.
 */

const API_KEY_PREFIXES = ['sb_secret_', 'sb_publishable_', 'eyJ'] as const;

/** True when the value can be sent to Supabase as an `apikey`. */
export function isSupabaseApiKey(value: string | undefined | null): value is string {
	if (!value) return false;

	const trimmed = value.trim();
	if (!trimmed) return false;

	return API_KEY_PREFIXES.some((prefix) => trimmed.startsWith(prefix));
}

/** True when the value is a CLI/Management API personal access token. */
export function isSupabasePersonalAccessToken(value: string | undefined | null): boolean {
	return Boolean(value?.trim().startsWith('sbp_'));
}
