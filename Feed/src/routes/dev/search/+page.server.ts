import type { PageServerLoad } from './$types';
import { getViewerId } from '$lib/server/session';
import { normaliseSearchQuery } from '$lib/search';
import { searchUsers } from '$lib/server/LoadFriends';
import type { UserSearchResult } from '$lib/types/social';

/**
 * A raw view of the people search for debugging.
 *
 * It returns the same data the product page receives, plus timing and the
 * full error message. The page is inside the dev-only layout, so a production
 * build cannot reach it.
 */
export const load: PageServerLoad = async ({ url, locals }) => {
	const viewerId = getViewerId(locals);
	const query = normaliseSearchQuery(url.searchParams.get('q'));

	let results: UserSearchResult[] = [];
	let error = '';
	let durationMs = 0;

	if (query) {
		const started = performance.now();
		try {
			results = await searchUsers(viewerId, query);
		} catch (cause) {
			console.error('Dev people search failed:', cause);
			error = cause instanceof Error ? cause.message : String(cause);
		}
		durationMs = Math.round(performance.now() - started);
	}

	return { viewerId, query, results, error, durationMs };
};
