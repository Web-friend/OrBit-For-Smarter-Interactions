// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			session: import('iron-session').IronSession<import('$lib/server/session').SessionData>;
			supabase: import('@supabase/supabase-js').SupabaseClient;
			valkey: typeof import('$lib/server/valkey').valkey;
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
