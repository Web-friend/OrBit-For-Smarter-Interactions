import { redirect } from '@sveltejs/kit';
import { fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getViewerId } from '$lib/server/session';
import {
	DEFAULT_POST_PAGE_SIZE,
	getAllCommunities,
	loadPosts
} from '$lib/server/social';
import { getUserNotifications, markNotificationAsRead } from '$lib/server/FetchNotifications';

const CAROUSEL_SIZE = 10;

export const load: PageServerLoad = async ({ locals }) => {
	// The visitor's own id decides where the home page lives. It comes from the
	// session, so it is the visitor's own account by definition.
	const viewerId = getViewerId(locals);
	if (viewerId !== null) {
		throw redirect(303, `/${viewerId}`);
	}

	const [postPage, communities, notificationsData] = await Promise.all([
		loadPosts(locals.supabase, { limit: DEFAULT_POST_PAGE_SIZE, viewerId }),
		getAllCommunities(null, CAROUSEL_SIZE),
		viewerId !== null ? getUserNotifications(viewerId) : Promise.resolve({ notifications: [], unreadCount: 0 })
	]);

	return {
		isGuest: true,
		userId: null,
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
