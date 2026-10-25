/**
 * The `$env/dynamic/private` shim used by `bun-sveltekit-env.ts`.
 *
 * The real module is a live view of the environment that SvelteKit fills in
 * per request. A one-off script only needs the values present when it starts,
 * so `process.env` is the same answer without the request context.
 */
export const env: Record<string, string | undefined> = process.env;
