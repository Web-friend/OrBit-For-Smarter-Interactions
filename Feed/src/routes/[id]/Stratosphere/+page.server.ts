import { and } from '@prisma/orm-postgres/orm-client';
import { error, fail } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getViewerId } from '$lib/server/session';
import { getUserNotifications } from '$lib/server/FetchNotifications';
import { connectDatabase, db } from '$lib/server/db';
import { displayNameFor, getAllCommunities } from '$lib/server/social';

/** How many communities the directory shows before "Browse all". */
const COMMUNITY_LIMIT = 50;

/** How many recent community posts the directory previews. */
const POST_LIMIT = 30;

/**
 * The Stratosphere is a community browser, so it is readable by guests too.
 *
 * Both halves of the page are real reads now: the communities come from the
 * community tables (with the viewer's membership or pending request attached)
 * and the posts come from `CommunityPost`, newest first. The client keeps the
 * search and sort controls; the server is the source of truth for the rows.
 */
export const load: PageServerLoad = async ({ params, locals }) => {
	const viewerId = getViewerId(locals);

	if (!Number.isInteger(Number(params.id))) error(404, 'Not found');

	const notifications =
		viewerId === null
			? { notifications: [], unreadCount: 0 }
			: await getUserNotifications(viewerId);

	const communities = await getAllCommunities(viewerId, COMMUNITY_LIMIT);

	await connectDatabase();
	const postRows = await db.orm.public.CommunityPost
		.where((post) => post.moderationStatus.eq('approved'))
		.include('author', (author) => author.select('id', 'name', 'username'))
		.include('community', (community) => community.select('id', 'name'))
		.orderBy((post) => post.createdAt.desc())
		.limit(POST_LIMIT)
		.all();

	return {
		isGuest: viewerId === null,
		userId: viewerId === null ? null : String(viewerId),
		// The id in the URL, used to build community links while browsing as a guest.
		spaceId: params.id,
		notifications: notifications.notifications,
		unreadCount: notifications.unreadCount,
		communities,
		posts: postRows.map((post) => ({
			id: post.id,
			communityId: post.communityId,
			communityName: post.community?.name ?? 'Community',
			authorId: post.authorId,
			authorName: post.author ? displayNameFor(post.author) : null,
			authorHandle: post.author?.username ?? null,
			title: post.title,
			content: post.content,
			createdAt: new Date(post.createdAt).toISOString()
		}))
	};
};

export const actions: Actions = {
	/**
	 * Joins, cancels, or leaves a community.
	 *
	 * The directory has one button per community. What it does depends on the
	 * row the viewer already has:
	 *
	 *  - a member leaves (the creator cannot),
	 *  - a pending request is taken back,
	 *  - everyone else asks to join, and the request waits for the absolute
	 *    admin on the board.
	 */
	toggleJoin: async ({ request, locals }) => {
		const viewerId = getViewerId(locals);
		if (viewerId === null) {
			return fail(401, { success: false, message: 'Sign in to join a community.' });
		}

		const formData = await request.formData();
		const communityId = Number(formData.get('communityId'));
		if (!Number.isInteger(communityId)) {
			return fail(400, { success: false, message: 'That community is not valid.' });
		}

		await connectDatabase();
		const community = await db.orm.public.Community.where({ id: communityId }).first();
		if (!community) {
			return fail(404, { success: false, message: 'That community no longer exists.' });
		}

		const membership = await db.orm.public.CommunityMembership.where((row) =>
			and(row.userId.eq(viewerId), row.communityId.eq(communityId))
		).first();

		if (membership) {
			if (community.creatorId === viewerId) {
				return fail(400, {
					success: false,
					message: 'The creator cannot leave their own community.'
				});
			}

			try {
				await db.transaction(async (tx) => {
					await tx.orm.public.Admin.where((row) =>
						and(row.userId.eq(viewerId), row.communityId.eq(communityId))
					).delete();
					await tx.orm.public.CommunityMembership.where((row) =>
						and(row.userId.eq(viewerId), row.communityId.eq(communityId))
					).delete();
					await tx.orm.public.CommunityJoinRequest.where((row) =>
						and(row.userId.eq(viewerId), row.communityId.eq(communityId))
					).delete();
				});
			} catch (cause) {
				console.error('Failed to leave a community from the directory:', cause);
				return fail(500, { success: false, message: 'Could not leave the community.' });
			}

			return { success: true, status: 'left' as const };
		}

		const pendingRequest = await db.orm.public.CommunityJoinRequest.where((row) =>
			and(row.userId.eq(viewerId), row.communityId.eq(communityId))
		).first();

		if (pendingRequest) {
			await db.orm.public.CommunityJoinRequest.where({ id: pendingRequest.id }).delete();
			return { success: true, status: 'cancelled' as const };
		}

		try {
			await db.orm.public.CommunityJoinRequest.create({
				userId: viewerId,
				communityId,
				note: null
			});
		} catch (cause) {
			console.error('Failed to request a place in a community:', cause);
			return fail(500, { success: false, message: 'Could not send the request.' });
		}

		return { success: true, status: 'requested' as const };
	}
};
