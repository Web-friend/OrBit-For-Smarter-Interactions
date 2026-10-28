import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getViewerId } from '$lib/server/session';
import { getUserNotifications } from '$lib/server/FetchNotifications';

/**
 * The Stratosphere is a community browser, so it is readable by guests too.
 *
 * Only the header data is loaded here for now: the community list and the post
 * feed on this page are still presentational mock data. When the UI is signed
 * off these become real reads from `$lib/server/social` (getAllCommunities and
 * the community-post queries).
 */
export const load: PageServerLoad = async ({ params, locals }) => {
	const viewerId = getViewerId(locals);

	if (!Number.isInteger(Number(params.id))) error(404, 'Not found');

	const notifications =
		viewerId === null
			? { notifications: [], unreadCount: 0 }
			: await getUserNotifications(viewerId);

	return {
		isGuest: viewerId === null,
		userId: viewerId === null ? null : String(viewerId),
		// The id in the URL, used to build community links while browsing as a guest.
		spaceId: params.id,
		notifications: notifications.notifications,
		unreadCount: notifications.unreadCount
	};
};
