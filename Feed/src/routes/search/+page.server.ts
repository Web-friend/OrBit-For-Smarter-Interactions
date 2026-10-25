import { fail, type ActionFailure } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getViewerId } from '$lib/server/session';
import {
	acceptFriendRequest,
	addFriend,
	declineFriendRequest,
	removeFriend,
	searchUsers
} from '$lib/server/LoadFriends';
import { normaliseSearchQuery } from '$lib/search';
import type { UserSearchResult } from '$lib/types/social';

type SearchPayload = {
	success: boolean;
	message: string;
	query: string;
	results: UserSearchResult[];
};

/**
 * Re-runs the search after a mutation so the browser receives the new
 * relationship state for every result, not just the person it acted on.
 */
async function resultsFor(viewerId: number | null, query: string): Promise<UserSearchResult[]> {
	if (!query) return [];

	try {
		return await searchUsers(viewerId, query);
	} catch (cause) {
		console.error('People search failed:', cause);
		return [];
	}
}

/**
 * The session check shared by the four relationship actions.
 *
 * A guest can search and browse profiles, but adding, accepting, declining
 * and removing all need a viewer. The failure carries the same payload shape
 * as a successful action so the page can render the message without special
 * casing.
 */
function requireViewer(
	locals: App.Locals,
	query: string
): number | ActionFailure<SearchPayload> {
	const viewerId = getViewerId(locals);
	if (viewerId === null) {
		return fail(401, {
			success: false,
			message: 'Sign in to connect with people.',
			query,
			results: []
		} satisfies SearchPayload);
	}

	return viewerId;
}

export const load: PageServerLoad = async ({ url, locals }) => {
	const viewerId = getViewerId(locals);
	const query = normaliseSearchQuery(url.searchParams.get('q'));

	let results: UserSearchResult[] = [];
	let message = '';

	if (query) {
		try {
			results = await searchUsers(viewerId, query);
		} catch (cause) {
			console.error('People search failed:', cause);
			message = 'The search could not be completed. Please try again.';
		}
	}

	return {
		viewerId,
		userId: viewerId === null ? null : String(viewerId),
		isGuest: viewerId === null,
		query,
		results,
		message
	};
};

export const actions: Actions = {
	addFriend: async ({ request, locals }) => {
		const formData = await request.formData();
		const query = normaliseSearchQuery(String(formData.get('query') ?? ''));
		const targetId = Number(formData.get('userId'));

		const viewerId = requireViewer(locals, query);
		if (typeof viewerId !== 'number') return viewerId;

		if (!Number.isInteger(targetId)) {
			return fail(400, {
				success: false,
				message: 'That account is not valid.',
				query,
				results: await resultsFor(viewerId, query)
			} satisfies SearchPayload);
		}

		const result = await addFriend(viewerId, targetId);
		const results = await resultsFor(viewerId, query);

		if (!result.ok) {
			return fail(result.status, {
				success: false,
				message: result.message,
				query,
				results
			} satisfies SearchPayload);
		}

		return {
			success: true,
			message: 'Friend request sent.',
			query,
			results
		} satisfies SearchPayload;
	},

	removeFriend: async ({ request, locals }) => {
		const formData = await request.formData();
		const query = normaliseSearchQuery(String(formData.get('query') ?? ''));
		const targetId = Number(formData.get('userId'));

		const viewerId = requireViewer(locals, query);
		if (typeof viewerId !== 'number') return viewerId;

		if (!Number.isInteger(targetId)) {
			return fail(400, {
				success: false,
				message: 'That account is not valid.',
				query,
				results: await resultsFor(viewerId, query)
			} satisfies SearchPayload);
		}

		const result = await removeFriend(viewerId, targetId);
		const results = await resultsFor(viewerId, query);

		if (!result.ok) {
			return fail(result.status, {
				success: false,
				message: result.message,
				query,
				results
			} satisfies SearchPayload);
		}

		return {
			success: true,
			message: 'Friend removed.',
			query,
			results
		} satisfies SearchPayload;
	},

	acceptRequest: async ({ request, locals }) => {
		const formData = await request.formData();
		const query = normaliseSearchQuery(String(formData.get('query') ?? ''));
		const requestId = Number(formData.get('requestId'));

		const viewerId = requireViewer(locals, query);
		if (typeof viewerId !== 'number') return viewerId;

		const result = await acceptFriendRequest(viewerId, requestId);
		const results = await resultsFor(viewerId, query);

		if (!result.ok) {
			return fail(result.status, {
				success: false,
				message: result.message,
				query,
				results
			} satisfies SearchPayload);
		}

		return {
			success: true,
			message: 'Friend request accepted.',
			query,
			results
		} satisfies SearchPayload;
	},

	declineRequest: async ({ request, locals }) => {
		const formData = await request.formData();
		const query = normaliseSearchQuery(String(formData.get('query') ?? ''));
		const requestId = Number(formData.get('requestId'));

		const viewerId = requireViewer(locals, query);
		if (typeof viewerId !== 'number') return viewerId;

		const result = await declineFriendRequest(viewerId, requestId);
		const results = await resultsFor(viewerId, query);

		if (!result.ok) {
			return fail(result.status, {
				success: false,
				message: result.message,
				query,
				results
			} satisfies SearchPayload);
		}

		return {
			success: true,
			message: 'Friend request declined.',
			query,
			results
		} satisfies SearchPayload;
	}
};
