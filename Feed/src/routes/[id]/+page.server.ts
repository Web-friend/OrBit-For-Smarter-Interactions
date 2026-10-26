import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getCachedProfile } from '$lib/server/profile-cache';
import { getViewerId } from '$lib/server/session';
import {
	DEFAULT_POST_PAGE_SIZE,
	getAllCommunities,
	getFriends,
	loadPosts
} from '$lib/server/social';
import { getUserNotifications, markNotificationAsRead } from '$lib/server/FetchNotifications';

const CAROUSEL_SIZE = 10;

export const load: PageServerLoad = async ({ params, locals }) => {
	// The route parameter says whose page this is. It never says who is
	// browsing: that comes from the session and from nowhere else. Visiting
	// another person's id therefore shows this feed to the visitor who is
	// signed in, it does not turn the visitor into that person.
	const viewerId = getViewerId(locals);

	if (!Number.isInteger(Number(params.id))) error(404, 'Not found');

	// The profile on this page is the viewer's own, never the one named in the
	// URL.
	const profile = viewerId === null ? null : await getCachedProfile(locals.valkey, viewerId);

	const [postPage, communities, notificationsData] = await Promise.all([
		loadPosts(locals.supabase, { limit: DEFAULT_POST_PAGE_SIZE, viewerId }),
		getAllCommunities(viewerId, CAROUSEL_SIZE),
		viewerId !== null ? getUserNotifications(viewerId) : Promise.resolve({ notifications: [], unreadCount: 0 })
	]);

	return {
		isGuest: viewerId === null,
		userId: viewerId === null ? null : String(viewerId),
		profile,
		posts: postPage.posts,
		hasMorePosts: postPage.hasMore,
		carouselPosts: postPage.posts.slice(0, CAROUSEL_SIZE),
		communities,
		notifications: notificationsData.notifications,
		unreadCount: notificationsData.unreadCount
	};
};

export const actions: Actions = {
	markNotificationRead: async ({ request, locals }) => {
		const viewerId = getViewerId(locals);
		if (viewerId === null) {
			return fail(401, { success: false, message: 'Sign in to continue.' });
		}

		const formData = await request.formData();
		const notificationId = Number(formData.get('notificationId'));
		if (!Number.isInteger(notificationId)) {
			return fail(400, { success: false, message: 'Invalid notification.' });
		}

		try {
			await markNotificationAsRead(viewerId, notificationId);
			return { success: true };
		} catch (cause) {
			console.error('Could not mark notification as read:', cause);
			return fail(503, { success: false, message: 'Could not update notification.' });
		}
	},

	loadFriends: async ({ locals }) => {
		const viewerId = getViewerId(locals);
		if (viewerId === null) {
			return fail(401, { success: false, message: 'Sign in to load your friends.' });
		}

		try {
			const friends = await getFriends(viewerId);
			return { success: true, friends };
		} catch (cause) {
			console.error('Could not load friends:', cause);
			return fail(503, { success: false, message: 'Could not load your friends. Please try again.' });
		}
	},

	/** Loads the next page of posts for the feed. */
	loadMorePosts: async ({ request, locals }) => {
		const formData = await request.formData();
		const offset = Number(formData.get('offset') ?? 0);
		if (!Number.isInteger(offset) || offset < 0) {
			return fail(400, { more: [], hasMore: false });
		}

		try {
			const page = await loadPosts(locals.supabase, {
				limit: DEFAULT_POST_PAGE_SIZE,
				offset,
				viewerId: getViewerId(locals)
			});
			return { more: page.posts, hasMore: page.hasMore };
		} catch (cause) {
			console.error('Could not load more posts:', cause);
			return fail(503, { more: [], hasMore: false });
		}
	}
};
