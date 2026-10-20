// @ts-nocheck
import { error, fail, redirect, type ActionFailure } from '@sveltejs/kit';
import { and } from '@prisma/orm-postgres/orm-client';
import type { Actions, PageServerLoad } from './$types';
import { getCachedProfile } from '$lib/server/profile-cache';
import type { UserPost } from '$lib/types/user-post';
import { queuePostForPublish } from '$lib/server/post-write-behind';
import { connectDatabase, db } from '$lib/server/db';
import {
	ACCEPTED,
	PENDING,
	REJECTED,
	getAllCommunities,
	getFollowers,
	getFollowing,
	getFriendRequests,
	getFriends,
	getMembershipIds,
	getOwnedCommunities,
	getProfileStats,
	getUserCommunities,
	isFollowing
} from '$lib/server/social';

type PendingProfilePost = Pick<UserPost, 'userId' | 'title' | 'content'> & {
	id: string;
	pending: true;
};

const COMMUNITY_BROWSE_LIMIT = 50;

const PROFILE_TABS = ['profile', 'friends', 'communities', 'requests', 'settings'] as const;

type ProfileTab = (typeof PROFILE_TABS)[number];

function resolveTab(value: string | null): ProfileTab {
	return PROFILE_TABS.includes(value as ProfileTab) ? (value as ProfileTab) : 'profile';
}

type ViewerFailure = ActionFailure<{ success: false; message: string }>;

function requireViewer(locals: App.Locals): number | ViewerFailure {
	const viewerId = Number(locals.session.userId);
	if (!Number.isInteger(viewerId)) {
		return fail(401, { success: false, message: 'Sign in to continue.' });
	}
	return viewerId;
}

export const load = async ({ params, url, locals }: Parameters<PageServerLoad>[0]) => {
	const profileId = Number(params.id);
	if (!Number.isInteger(profileId)) throw redirect(303, '/');

	const profile = await getCachedProfile(locals.valkey, profileId);
	if (!profile) throw redirect(303, '/');

	const { data: savedPosts, error: postsError } = await locals.supabase
		.from('UserPosts32')
		.select('id,userId,title,content')
		.eq('userId', profileId)
		.order('id', { ascending: false })
		.overrideTypes<UserPost[]>();

	if (postsError) {
		console.error('Failed to load user posts:', postsError);
		error(500, 'Could not load profile posts');
	}

	const pendingIds = await locals.valkey.zrange(`posts:user-pending:${profileId}`, 0, -1);
	const pendingPosts = (await Promise.all(
		pendingIds.map(async (id) => {
			const payload = await locals.valkey.get(`posts:pending:${id}`);
			if (!payload) return null;

			try {
				const post = JSON.parse(payload) as Pick<UserPost, 'userId' | 'title' | 'content'>;
				return {
					id: `queued-${id}`,
					userId: Number(post.userId),
					title: post.title,
					content: post.content,
					pending: true
				};
			} catch {
				return null;
			}
		})
	)).filter((post): post is PendingProfilePost => post !== null);

	const posts = [
		...pendingPosts,
		...(savedPosts ?? []).map((post) => ({ ...post, pending: false }))
	];

	const viewerId = locals.session.userId != null ? Number(locals.session.userId) : null;
	const isOwner = viewerId !== null && viewerId === profileId;

	const [stats, friends, followers, following, communities, ownedCommunities, browse] =
		await Promise.all([
			getProfileStats(profileId),
			getFriends(profileId),
			getFollowers(profileId),
			getFollowing(profileId),
			getUserCommunities(profileId),
			getOwnedCommunities(profileId),
			getAllCommunities(viewerId)
		]);

	const [friendRequests, viewerFollows] = await Promise.all([
		isOwner ? getFriendRequests(profileId) : Promise.resolve([]),
		viewerId !== null && !isOwner ? isFollowing(viewerId, profileId) : Promise.resolve(false)
	]);

	return {
		profile,
		posts,
		stats,
		friends,
		followers,
		following,
		communities,
		ownedCommunities,
		browseCommunities: browse.slice(0, COMMUNITY_BROWSE_LIMIT),
		friendRequests,
		viewerFollowsProfile: viewerFollows,
		viewerId,
		tab: resolveTab(url.searchParams.get('tab')),
		canCreatePost: isOwner
	};
};

export const actions = {
	publish: async ({ request, params, locals }: import('./$types').RequestEvent) => {
		const userId = locals.session.userId;
		if (!userId) return fail(401, { success: false, message: 'Sign in to publish a post.' });

		const profileId = Number(params.id);
		if (!Number.isInteger(profileId) || Number(userId) !== profileId) {
			return fail(403, { success: false, message: 'You can only post to your own profile.' });
		}

		const formData = await request.formData();
		const title = String(formData.get('title') ?? '').trim();
		const content = String(formData.get('content') ?? '').trim();
		if (!title) return fail(400, { success: false, message: 'Please provide a title for the post.' });
		if (title.split(/\s+/).length < 5) {
			return fail(400, { success: false, message: 'The title must contain at least five words.' });
		}

		try {
			const queuedPost = await queuePostForPublish(locals.valkey, { userId, title, content });
			return { success: true, queued: true, ...queuedPost };
		} catch (cause) {
			console.error('Failed to queue profile post in Valkey:', cause);
			return fail(503, { success: false, message: 'Could not queue your post. Please try again.' });
		}
	},

	acceptRequest: async ({ request, locals }: import('./$types').RequestEvent) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== 'number') return viewerId;

		const formData = await request.formData();
		const requestId = Number(formData.get('requestId'));
		if (!Number.isInteger(requestId)) {
			return fail(400, { success: false, message: 'That friend request is not valid.' });
		}

		await connectDatabase();
		const updated = await db.orm.public.FriendRequest.where((fr) =>
			and(fr.id.eq(requestId), fr.receiverId.eq(viewerId), fr.status.eq(PENDING))
		).update({ status: ACCEPTED });

		if (!updated || (Array.isArray(updated) && updated.length === 0)) {
			return fail(404, { success: false, message: 'That friend request is no longer pending.' });
		}

		return { success: true, requestId, status: ACCEPTED };
	},

	declineRequest: async ({ request, locals }: import('./$types').RequestEvent) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== 'number') return viewerId;

		const formData = await request.formData();
		const requestId = Number(formData.get('requestId'));
		if (!Number.isInteger(requestId)) {
			return fail(400, { success: false, message: 'That friend request is not valid.' });
		}

		await connectDatabase();
		const updated = await db.orm.public.FriendRequest.where((fr) =>
			and(fr.id.eq(requestId), fr.receiverId.eq(viewerId), fr.status.eq(PENDING))
		).update({ status: REJECTED });

		if (!updated || (Array.isArray(updated) && updated.length === 0)) {
			return fail(404, { success: false, message: 'That friend request is no longer pending.' });
		}

		return { success: true, requestId, status: REJECTED };
	},

	follow: async ({ request, locals }: import('./$types').RequestEvent) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== 'number') return viewerId;

		const formData = await request.formData();
		const targetId = Number(formData.get('userId'));
		if (!Number.isInteger(targetId)) {
			return fail(400, { success: false, message: 'That account is not valid.' });
		}
		if (targetId === viewerId) {
			return fail(400, { success: false, message: 'You cannot follow yourself.' });
		}

		await connectDatabase();
		const target = await db.orm.public.User.where({ id: targetId }).first();
		if (!target) return fail(404, { success: false, message: 'That account no longer exists.' });

		const existing = await db.orm.public.Follow.where((f) =>
			and(f.followerId.eq(viewerId), f.followingId.eq(targetId))
		).first();

		if (!existing) {
			await db.orm.public.Follow.create({ followerId: viewerId, followingId: targetId });
		}

		return { success: true, userId: targetId, following: true };
	},

	unfollow: async ({ request, locals }: import('./$types').RequestEvent) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== 'number') return viewerId;

		const formData = await request.formData();
		const targetId = Number(formData.get('userId'));
		if (!Number.isInteger(targetId)) {
			return fail(400, { success: false, message: 'That account is not valid.' });
		}

		await connectDatabase();
		await db.orm.public.Follow.where((f) =>
			and(f.followerId.eq(viewerId), f.followingId.eq(targetId))
		).delete();

		return { success: true, userId: targetId, following: false };
	},

	createCommunity: async ({ request, locals }: import('./$types').RequestEvent) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== 'number') return viewerId;

		const formData = await request.formData();
		const name = String(formData.get('name') ?? '').trim();
		const description = String(formData.get('description') ?? '').trim();
		if (!name) return fail(400, { success: false, message: 'Please give the community a name.' });
		if (name.length > 60) {
			return fail(400, { success: false, message: 'Community names are limited to 60 characters.' });
		}

		await connectDatabase();
		try {
			const community = await db.transaction(async (tx) => {
				const created = await tx.orm.public.Community.create({
					name,
					description: description || null,
					creatorId: viewerId
				});

				await tx.orm.public.CommunityMembership.create({
					userId: viewerId,
					communityId: created.id,
					role: 'owner'
				});

				return created;
			});

			return { success: true, communityId: community.id };
		} catch (cause) {
			console.error('Failed to create community:', cause);
			return fail(500, { success: false, message: 'Could not create the community.' });
		}
	},

	joinCommunity: async ({ request, locals }: import('./$types').RequestEvent) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== 'number') return viewerId;

		const formData = await request.formData();
		const communityId = Number(formData.get('communityId'));
		if (!Number.isInteger(communityId)) {
			return fail(400, { success: false, message: 'That community is not valid.' });
		}

		await connectDatabase();
		const community = await db.orm.public.Community.where({ id: communityId }).first();
		if (!community) return fail(404, { success: false, message: 'That community no longer exists.' });

		const existing = await db.orm.public.CommunityMembership.where((m) =>
			and(m.userId.eq(viewerId), m.communityId.eq(communityId))
		).first();

		if (!existing) {
			await db.orm.public.CommunityMembership.create({
				userId: viewerId,
				communityId,
				role: 'member'
			});
		}

		return { success: true, communityId };
	},

	leaveCommunity: async ({ request, locals }: import('./$types').RequestEvent) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== 'number') return viewerId;

		const formData = await request.formData();
		const communityId = Number(formData.get('communityId'));
		if (!Number.isInteger(communityId)) {
			return fail(400, { success: false, message: 'That community is not valid.' });
		}

		await connectDatabase();
		const community = await db.orm.public.Community.where({ id: communityId }).first();
		if (!community) return fail(404, { success: false, message: 'That community no longer exists.' });
		if (community.creatorId === viewerId) {
			return fail(400, {
				success: false,
				message: 'Community owners cannot leave their own community.'
			});
		}

		await db.orm.public.CommunityMembership.where((m) =>
			and(m.userId.eq(viewerId), m.communityId.eq(communityId))
		).delete();

		return { success: true, communityId };
	},

	publishCommunityPost: async ({ request, locals }: import('./$types').RequestEvent) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== 'number') return viewerId;

		const formData = await request.formData();
		const communityId = Number(formData.get('communityId'));
		const title = String(formData.get('title') ?? '').trim();
		const content = String(formData.get('content') ?? '').trim();

		if (!Number.isInteger(communityId)) {
			return fail(400, { success: false, message: 'Choose a community to post in.' });
		}
		if (!title) return fail(400, { success: false, message: 'Please provide a title for the post.' });
		if (title.split(/\s+/).length < 5) {
			return fail(400, { success: false, message: 'The title must contain at least five words.' });
		}

		await connectDatabase();
		const membershipIds = await getMembershipIds(viewerId);
		if (!membershipIds.includes(communityId)) {
			return fail(403, {
				success: false,
				message: 'Join the community before posting in it.'
			});
		}

		try {
			const post = await db.orm.public.CommunityPost.create({
				title,
				content: content || null,
				authorId: viewerId,
				communityId
			});

			return { success: true, communityPostId: post.id, communityId };
		} catch (cause) {
			console.error('Failed to publish community post:', cause);
			return fail(500, { success: false, message: 'Could not publish your post.' });
		}
	}
};
;null as any as Actions;