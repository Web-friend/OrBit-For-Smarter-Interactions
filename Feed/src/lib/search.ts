/**
 * Limits shared by the server search layer and the browser search forms.
 *
 * These live outside `LoadFriends.ts` because that module imports the
 * database client. A Svelte component may import this file safely; importing
 * the server module would pull server-only code into the browser bundle.
 */

/** The longest query the people search accepts. */
export const MAX_SEARCH_QUERY_LENGTH = 64;

/** How many people a search returns by default. */
export const FRIEND_SEARCH_LIMIT = 20;

/** The hard ceiling a caller may request. */
export const MAX_FRIEND_SEARCH_LIMIT = 50;

/**
 * Trims a raw query and caps it at the accepted length.
 *
 * The cap is applied here rather than only rejected so a pasted or crafted
 * query cannot make the database do unbounded work. The UI shows the same
 * limit on its inputs.
 */
export function normaliseSearchQuery(value: string | null | undefined): string {
	return (value ?? '').trim().slice(0, MAX_SEARCH_QUERY_LENGTH);
}
