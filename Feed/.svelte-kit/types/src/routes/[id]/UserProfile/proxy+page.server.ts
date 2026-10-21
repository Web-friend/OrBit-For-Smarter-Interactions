// @ts-nocheck
import { error, fail, redirect, type ActionFailure } from '@sveltejs/kit';
import { and } from '@prisma/orm-postgres/orm-client';
import type { Actions, PageServerLoad } from './$types';
import { getCachedProfile } from '$lib/server/profile-cache';
import { getViewerId } from '$lib/server/session';
import type { UserPost } from '$lib/types/user-post';
import { queuePostForPublish } from '$lib/server/post-write-behind';
import { connectDatabase, db } from '$lib/server/db';
import {
	MAX_SEARCH_QUERY_LENGTH,
	addFriend,
	removeFriend,
	searchUsers
} from '$lib/server/LoadFriends';
import type { UserSearchResult } from '$lib/types/social';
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

/**
 * The payload every people-search action returns.
 *
 * The results ride along with the action rather than being read from the
 * database on the next load, so an add or a remove can hand back a refreshed
 * list with the new relationship state already applied. Every action in this
 * family uses the same shape, which keeps the union the browser sees simple.
 */
type PeopleActionResult = {
	success: boolean;
	message: string;
	query: string;
	results: UserSearchResult[];
};

function requireViewer(locals: App.Locals): number | ViewerFailure {
	const viewerId = getViewerId(locals);
	if (viewerId === null) {
		return fail(401, { success: false, message: 'Sign in to continue.' });
	}
	return viewerId;
}

/**
 * The viewer, but only when the request is for their own profile.
 *
 * A profile shows two different things side by side: the connections of the
 * person the page is about, and the visitor's own relationships with other
 * people. Only the second kind may be changed, and it belongs on the
 * visitor's own profile. A profile you are looking at is read-only: the
 * people in somebody else's friend list are not yours to add, accept, decline
 * or remove.
 *
 * The check lives here as well as in the interface, so a form post that
 * skips the interface is refused in exactly the same way.
 */
function requireOwnProfile(
	locals: App.Locals,
	params: { id: string }
): number | ViewerFailure {
	const viewerId = getViewerId(locals);
	if (viewerId === null) {
		return fail(401, { success: false, message: 'Sign in to continue.' });
	}

	if (Number(params.id) !== viewerId) {
		return fail(403, {
			success: false,
			message: 'You can only manage your own connections.'
		});
	}

	return viewerId;
}

/** Re-runs the people search so a caller gets results reflecting the change it just made. */
async function refreshedResults(viewerId: number, query: string): Promise<UserSearchResult[]> {
	const trimmed = query.trim();
	if (!trimmed) return [];

	try {
		return await searchUsers(viewerId, trimmed);
	} catch (cause) {
		console.error('Failed to refresh the people search:', cause);
		return [];
	}
}

/**
 * The viewer check for the people-search actions.
 *
 * The plain `requireOwnProfile` failure carries a different payload shape,
 * which would leave the browser without the `results` key it needs to render
 * the message. This re-wraps it in the shared people payload so a signed-out
 * visitor, or one looking at somebody else's profile, sees why the search did
 * nothing.
 */
function requirePeopleViewer(
	locals: App.Locals,
	query: string,
	params: { id: string }
): number | ActionFailure<PeopleActionResult> {
	const viewer = requireOwnProfile(locals, params);
	if (typeof viewer === 'number') return viewer;

	return fail(viewer.status, {
		success: false,
		message: viewer.data.message,
		query,
		results: []
	});
}

export const load = async ({ params, url, locals }: Parameters<PageServerLoad>[0]) => {
	// `params.id` is the subject of the page: whose profile is on screen. The
	// viewer is whoever the session says it is, and the two are kept apart for
	// the whole request.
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

	const viewerId = getViewerId(locals);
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
	searchUsers: async ({ request, params, locals }: import('./$types').RequestEvent) => {
		const formData = await request.formData();
		const query = String(formData.get('query') ?? '').trim();

		const viewerId = requirePeopleViewer(locals, query, params);
		if (typeof viewerId !== 'number') return viewerId;

		if (!query) {
			const empty: PeopleActionResult = {
				success: true,
				message: '',
				query: '',
				results: []
			};
			return empty;
		}

		if (query.length > MAX_SEARCH_QUERY_LENGTH) {
			const tooLong: PeopleActionResult = {
				success: false,
				message: `That search is too long. Keep it under ${MAX_SEARCH_QUERY_LENGTH} characters.`,
				query,
				results: []
			};
			return fail(400, tooLong);
		}

		try {
			const results = await searchUsers(viewerId, query);
			return {
				success: true,
				message: '',
				query,
				results
			} satisfies PeopleActionResult;
		} catch (cause) {
			console.error('People search failed:', cause);
			const failed: PeopleActionResult = {
				success: false,
				message: 'The search could not be completed.',
				query,
				results: []
			};
			return fail(500, failed);
		}
	},

	addFriend: async ({ request, params, locals }: import('./$types').RequestEvent) => {
		const formData = await request.formData();
		const targetId = Number(formData.get('userId'));
		const query = String(formData.get('query') ?? '').trim();

		const viewerId = requirePeopleViewer(locals, query, params);
		if (typeof viewerId !== 'number') return viewerId;

		if (!Number.isInteger(targetId)) {
			const invalid: PeopleActionResult = {
				success: false,
				message: 'That account is not valid.',
				query,
				results: await refreshedResults(viewerId, query)
			};
			return fail(400, invalid);
		}

		const result = await addFriend(viewerId, targetId);
		const results = await refreshedResults(viewerId, query);

		if (!result.ok) {
			const refused: PeopleActionResult = {
				success: false,
				message: result.message,
				query,
				results
			};
			return fail(result.status, refused);
		}

		return {
			success: true,
			message: 'Friend request sent.',
			query,
			results
		} satisfies PeopleActionResult;
	},

	removeFriend: async ({ request, params, locals }: import('./$types').RequestEvent) => {
		const formData = await request.formData();
		const targetId = Number(formData.get('userId'));
		const query = String(formData.get('query') ?? '').trim();

		const viewerId = requirePeopleViewer(locals, query, params);
		if (typeof viewerId !== 'number') return viewerId;

		if (!Number.isInteger(targetId)) {
			const invalid: PeopleActionResult = {
				success: false,
				message: 'That account is not valid.',
				query,
				results: await refreshedResults(viewerId, query)
			};
			return fail(400, invalid);
		}

		const result = await removeFriend(viewerId, targetId);
		const results = await refreshedResults(viewerId, query);

		if (!result.ok) {
			const refused: PeopleActionResult = {
				success: false,
				message: result.message,
				query,
				results
			};
			return fail(result.status, refused);
		}

		return {
			success: true,
			message: 'Friend removed.',
			query,
			results
		} satisfies PeopleActionResult;
	},

	publish: async ({ request, params, locals }: import('./$types').RequestEvent) => {
		const viewerId = getViewerId(locals);
		if (viewerId === null) {
			return fail(401, { success: false, message: 'Sign in to publish a post.' });
		}

		// A post is published by the visitor, into the visitor's own profile.
		// The profile in the URL only says where the visitor is looking.
		const profileId = Number(params.id);
		if (!Number.isInteger(profileId) || viewerId !== profileId) {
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
			const queuedPost = await queuePostForPublish(locals.valkey, {
				userId: String(viewerId),
				title,
				content
			});
			return { success: true, queued: true, ...queuedPost };
		} catch (cause) {
			console.error('Failed to queue profile post in Valkey:', cause);
			return fail(503, { success: false, message: 'Could not queue your post. Please try again.' });
		}
	},

	acceptRequest: async ({ request, params, locals }: import('./$types').RequestEvent) => {
		const formData = await request.formData();
		const requestId = Number(formData.get('requestId'));
		const query = String(formData.get('query') ?? '').trim();

		const viewerId = requirePeopleViewer(locals, query, params);
		if (typeof viewerId !== 'number') return viewerId;

		if (!Number.isInteger(requestId)) {
			const invalid: PeopleActionResult = {
				success: false,
				message: 'That friend request is not valid.',
				query,
				results: await refreshedResults(viewerId, query)
			};
			return fail(400, invalid);
		}

		await connectDatabase();
		const updated = await db.orm.public.FriendRequest.where((fr) =>
			and(fr.id.eq(requestId), fr.receiverId.eq(viewerId), fr.status.eq(PENDING))
		).update({ status: ACCEPTED });

		const results = await refreshedResults(viewerId, query);

		if (!updated || (Array.isArray(updated) && updated.length === 0)) {
			const gone: PeopleActionResult = {
				success: false,
				message: 'That friend request is no longer pending.',
				query,
				results
			};
			return fail(404, gone);
		}

		return {
			success: true,
			message: 'Friend request accepted.',
			requestId,
			status: ACCEPTED,
			query,
			results
		};
	},

	declineRequest: async ({ request, params, locals }: import('./$types').RequestEvent) => {
		const formData = await request.formData();
		const requestId = Number(formData.get('requestId'));
		const query = String(formData.get('query') ?? '').trim();

		const viewerId = requirePeopleViewer(locals, query, params);
		if (typeof viewerId !== 'number') return viewerId;

		if (!Number.isInteger(requestId)) {
			const invalid: PeopleActionResult = {
				success: false,
				message: 'That friend request is not valid.',
				query,
				results: await refreshedResults(viewerId, query)
			};
			return fail(400, invalid);
		}

		await connectDatabase();
		const updated = await db.orm.public.FriendRequest.where((fr) =>
			and(fr.id.eq(requestId), fr.receiverId.eq(viewerId), fr.status.eq(PENDING))
		).update({ status: REJECTED });

		const results = await refreshedResults(viewerId, query);

		if (!updated || (Array.isArray(updated) && updated.length === 0)) {
			const gone: PeopleActionResult = {
				success: false,
				message: 'That friend request is no longer pending.',
				query,
				results
			};
			return fail(404, gone);
		}

		return {
			success: true,
			message: 'Friend request declined.',
			requestId,
			status: REJECTED,
			query,
			results
		};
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