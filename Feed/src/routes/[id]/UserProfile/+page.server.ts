import { error, fail, type ActionFailure } from '@sveltejs/kit';
import { and } from '@prisma/orm-postgres/orm-client';
import QRCode from 'qrcode';
import type { Actions, PageServerLoad } from './$types';
import { getCachedProfile, invalidateCachedProfile } from '$lib/server/profile-cache';
import { MAX_PROFILE_IMAGE_BYTES, validateProfileImage } from '$lib/server/profile-image';
import { getViewerId } from '$lib/server/session';
import { evaluateCommunityPost } from '$lib/server/laya-moderator';
import { hashPassword, verifyPassword } from '$lib/server/password';
import { passwordProblem } from '$lib/password-policy';
import { MAX_DESCRIPTION_LENGTH, MAX_USERNAME_LENGTH } from '$lib/limits';
import type { UserPost } from '$lib/types/user-post';
import { queuePostForPublish, readPendingPosts } from '$lib/server/post-write-behind';
import { connectDatabase, db } from '$lib/server/db';
import {
	createVerificationToken,
	discardVerificationToken,
	listVerifiedEmails,
	verifyEmailToken
} from '$lib/server/email-verification';
import {
	isValidVerificationEmail,
	normaliseVerificationEmail,
	normaliseVerificationKey
} from '$lib/email-verification';
import { isMailConfigured } from '$lib/server/mailer';
import { sendVerificationEmail } from '$lib/server/verification-mail';
import { verifyTurnstile } from '$lib/server/turnstile';
import { checkLoginAttempt, clearFailedLogins, recordFailedLogin } from '$lib/server/login-rate-limit';
import {
	createTotpEnrollment,
	decryptTotpSecret,
	encryptTotpSecret,
	generateRecoveryCodes,
	hashRecoveryCode,
	normalizeRecoveryCode,
	verifyTotpCode
} from '$lib/server/two-factor';
import {
	MAX_SEARCH_QUERY_LENGTH,
	acceptFriendRequest,
	addFriend,
	declineFriendRequest,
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
	isFollowing,
	loadPostEngagement
} from '$lib/server/social';

type PendingProfilePost = Pick<UserPost, 'userId' | 'title' | 'content'> & {
	id: string;
	pending: true;
};

const COMMUNITY_BROWSE_LIMIT = 50;

/** How many saved profile posts the page opens with, and loads per request. */
const PROFILE_POST_PAGE_SIZE = 10;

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

function requireOwnAccount(locals: App.Locals, params: { id: string }): number | ViewerFailure {
	const viewerId = getViewerId(locals);
	if (viewerId === null) {
		return fail(401, { success: false, message: 'Sign in to manage your account.' });
	}
	if (Number(params.id) !== viewerId) {
		return fail(403, { success: false, message: 'You can only manage your own account.' });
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

export const load: PageServerLoad = async ({ params, url, locals }) => {
	// `params.id` is the subject of the page: whose profile is on screen. The
	// viewer is whoever the session says it is, and the two are kept apart for
	// the whole request.
	const profileId = Number(params.id);
	if (!Number.isInteger(profileId)) error(404, 'Profile not found');

	const profile = await getCachedProfile(locals.valkey, profileId);
	if (!profile) error(404, 'Profile not found');

	// One extra row tells us whether another page exists without a count.
	const { data: savedPosts, error: postsError } = await locals.supabase
		.from('UserPosts32')
		.select('id,userId,title,content')
		.eq('userId', profileId)
		.order('id', { ascending: false })
		.limit(PROFILE_POST_PAGE_SIZE + 1)
		.overrideTypes<UserPost[]>();

	if (postsError) {
		console.error('Failed to load user posts:', postsError);
		error(500, 'Could not load profile posts');
	}

	const viewerId = getViewerId(locals);

	const savedPage = (savedPosts ?? []).slice(0, PROFILE_POST_PAGE_SIZE);
	const hasMoreProfilePosts = (savedPosts ?? []).length > PROFILE_POST_PAGE_SIZE;

	const pendingPosts = (await readPendingPosts(locals.valkey, String(profileId))).map(
		({ id, post }) =>
			({
				id: `queued-${id}`,
				userId: Number(post.userId),
				title: post.title,
				content: post.content,
				pending: true
			}) satisfies PendingProfilePost
	);

	const engagement = await loadPostEngagement(
		savedPage.map((post) => post.id),
		viewerId
	);

	const posts = [
		...pendingPosts,
		...savedPage.map((post) => ({
			...post,
			pending: false,
			likes: engagement.get(post.id)?.likes ?? 0,
			dislikes: engagement.get(post.id)?.dislikes ?? 0,
			commentCount: engagement.get(post.id)?.commentCount ?? 0,
			viewerReaction: engagement.get(post.id)?.viewerReaction ?? null
		}))
	];

	const isOwner = viewerId !== null && viewerId === profileId;

	// Only the owner sees account data. It is read separately from the cached
	// public profile so an address never leaks into the cache or another
	// visitor's page.
	const [account, verifiedEmails] = isOwner
		? await Promise.all([
				(async () => {
					await connectDatabase();
					return await db.orm.public.User.where({ id: profileId })
						.select('email', 'twoFactorEnabledAt')
						.first();
				})(),
				listVerifiedEmails(profileId)
			])
		: [null, [] as string[]];
	const accountEmail = account?.email ?? null;
	const twoFactorEnabled = Boolean(account?.twoFactorEnabledAt);

	let pendingTwoFactorSetup: { secret: string; qrCode: string } | null = null;
	const pendingEnrollment = locals.session.pendingTwoFactorEnrollment;
	if (isOwner && pendingEnrollment?.userId === profileId) {
		if (pendingEnrollment.expiresAt <= Date.now()) {
			delete locals.session.pendingTwoFactorEnrollment;
			await locals.session.save();
		} else {
			pendingTwoFactorSetup = {
				secret: pendingEnrollment.secret,
				qrCode: await QRCode.toDataURL(pendingEnrollment.uri, {
					errorCorrectionLevel: 'M',
					margin: 1,
					width: 240
				})
			};
		}
	}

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
		hasMoreProfilePosts,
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
		canCreatePost: isOwner,
		accountEmail,
		twoFactorEnabled,
		pendingTwoFactorSetup,
		verifiedEmails,
		mailConfigured: isOwner ? isMailConfigured() : false
	};
};

export const actions: Actions = {
	 uploadProfileImage: async ({ request, params, locals }) => {
		const viewerId = requireOwnAccount(locals, params);
		if (typeof viewerId !== 'number') return viewerId;

		const formData = await request.formData();
		const uploaded = formData.get('image');
		if (!uploaded || typeof uploaded === 'string') {
			return fail(400, { success: false, message: 'Choose a JPEG, PNG, or WebP image.' });
		}

		const validated = await validateProfileImage(uploaded);
		if (!validated.ok) {
			const status = validated.reason === 'too-large' ? 413 : 400;
			const message =
				validated.reason === 'too-large'
					? 'Images must be 5 MB or smaller.'
					: validated.reason === 'empty'
						? 'The selected image is empty.'
						: 'Choose a valid JPEG, PNG, or WebP image.';
			return fail(status, { success: false, message });
		}

		if (validated.data.byteLength > MAX_PROFILE_IMAGE_BYTES) {
			return fail(413, { success: false, message: 'Images must be 5 MB or smaller.' });
		}

		await connectDatabase();
		try {
			await db.transaction(async (tx) => {
				const existing = await tx.orm.public.ProfileImage.where({ userId: viewerId }).first();
				if (existing) {
					await tx.orm.public.ProfileImage.where({ userId: viewerId }).update({
						data: validated.data,
						mediaType: validated.mediaType
					});
				} else {
					await tx.orm.public.ProfileImage.create({
						userId: viewerId,
						data: validated.data,
						mediaType: validated.mediaType
					});
				}
			});
			await invalidateCachedProfile(locals.valkey, viewerId);
			return { success: true, message: 'Profile picture updated.' };
		} catch (cause) {
			console.error('Failed to save profile picture:', cause);
			return fail(500, { success: false, message: 'Could not save your profile picture.' });
		}
	},

	removeProfileImage: async ({ params, locals }) => {
		const viewerId = requireOwnAccount(locals, params);
		if (typeof viewerId !== 'number') return viewerId;

		await connectDatabase();
		try {
			await db.orm.public.ProfileImage.where({ userId: viewerId }).delete();
			await invalidateCachedProfile(locals.valkey, viewerId);
			return { success: true, message: 'Profile picture removed.' };
		} catch (cause) {
			console.error('Failed to remove profile picture:', cause);
			return fail(500, { success: false, message: 'Could not remove your profile picture.' });
		}
	},

	searchUsers: async ({ request, params, locals }) => {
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

	addFriend: async ({ request, params, locals }) => {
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

	removeFriend: async ({ request, params, locals }) => {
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

	publish: async ({ request, params, locals }) => {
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

	/** Loads the next page of saved posts for a profile. */
	loadMoreProfilePosts: async ({ request, locals }) => {
		const formData = await request.formData();
		const offset = Number(formData.get('offset'));
		const profileId = Number(formData.get('profileId'));

		if (!Number.isInteger(offset) || offset < 0 || !Number.isInteger(profileId) || profileId <= 0) {
			return fail(400, { success: false, posts: [], hasMore: false });
		}

		try {
			const { data, error: postsError } = await locals.supabase
				.from('UserPosts32')
				.select('id,userId,title,content')
				.eq('userId', profileId)
				.order('id', { ascending: false })
				.range(offset, offset + PROFILE_POST_PAGE_SIZE)
				.overrideTypes<UserPost[]>();

			if (postsError) {
				console.error('Failed to load more profile posts:', postsError);
				return fail(503, { success: false, posts: [], hasMore: false });
			}

			// One extra row tells us whether another page exists, so the last
			// page of an exact multiple does not offer an empty "Load more".
			const rows = data ?? [];
			const page = rows.slice(0, PROFILE_POST_PAGE_SIZE);
			const engagement = await loadPostEngagement(
				page.map((post) => post.id),
				getViewerId(locals)
			);
			const posts = page.map((post) => ({
				...post,
				pending: false,
				likes: engagement.get(post.id)?.likes ?? 0,
				dislikes: engagement.get(post.id)?.dislikes ?? 0,
				commentCount: engagement.get(post.id)?.commentCount ?? 0,
				viewerReaction: engagement.get(post.id)?.viewerReaction ?? null
			}));
			return { success: true, posts, hasMore: rows.length > PROFILE_POST_PAGE_SIZE };
		} catch (cause) {
			console.error('Failed to load more profile posts:', cause);
			return fail(503, { success: false, posts: [], hasMore: false });
		}
	},

	acceptRequest: async ({ request, params, locals }) => {
		const formData = await request.formData();
		const requestId = Number(formData.get('requestId'));
		const query = String(formData.get('query') ?? '').trim();

		const viewerId = requirePeopleViewer(locals, query, params);
		if (typeof viewerId !== 'number') return viewerId;

		const result = await acceptFriendRequest(viewerId, requestId);
		const results = await refreshedResults(viewerId, query);

		if (!result.ok) {
			const gone: PeopleActionResult = {
				success: false,
				message: result.message,
				query,
				results
			};
			return fail(result.status, gone);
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

	declineRequest: async ({ request, params, locals }) => {
		const formData = await request.formData();
		const requestId = Number(formData.get('requestId'));
		const query = String(formData.get('query') ?? '').trim();

		const viewerId = requirePeopleViewer(locals, query, params);
		if (typeof viewerId !== 'number') return viewerId;

		const result = await declineFriendRequest(viewerId, requestId);
		const results = await refreshedResults(viewerId, query);

		if (!result.ok) {
			const gone: PeopleActionResult = {
				success: false,
				message: result.message,
				query,
				results
			};
			return fail(result.status, gone);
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

	follow: async ({ request, locals }) => {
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

	unfollow: async ({ request, locals }) => {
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

	createCommunity: async ({ request, locals }) => {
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

				// The creator signs on as the absolute admin in the same breath:
				// one seat per community, and the community starts with the
				// person who has to answer its join requests.
				await tx.orm.public.Admin.create({
					userId: viewerId,
					communityId: created.id,
					mode: 'absolute'
				});

				return created;
			});

			return { success: true, communityId: community.id };
		} catch (cause) {
			console.error('Failed to create community:', cause);
			return fail(500, { success: false, message: 'Could not create the community.' });
		}
	},

	joinCommunity: async ({ request, locals }) => {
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

		// A member is done: the second call simply acknowledges the membership.
		if (existing) {
			return { success: true, status: 'member' as const, communityId };
		}

		// Joining is a request now. It waits on the absolute admin of the
		// community, and the membership arrives only when they answer it on
		// their board.
		const pending = await db.orm.public.CommunityJoinRequest.where((row) =>
			and(row.userId.eq(viewerId), row.communityId.eq(communityId))
		).first();
		if (!pending) {
			try {
				await db.orm.public.CommunityJoinRequest.create({
					userId: viewerId,
					communityId
				});
			} catch (cause) {
				console.error('Failed to ask to join:', cause);
				return fail(500, { success: false, message: 'Could not send the request.' });
			}
		}

		return {
			success: true,
			status: 'requested' as const,
			communityId
		};
	},

	leaveCommunity: async ({ request, locals }) => {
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

	publishCommunityPost: async ({ request, locals }) => {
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
			const policy = await db.orm.public.CommunityModerationPolicy.where({ communityId }).first();
			const requiresReview = policy?.enabled === true;
			const post = await db.orm.public.CommunityPost.create({
				title,
				content: content || null,
				authorId: viewerId,
				communityId,
				moderationStatus: requiresReview ? 'pending' : 'approved'
			});

			if (requiresReview) {
				try {
					const result = await evaluateCommunityPost({
						title,
						content,
						rules: policy.rulesText.trim() || 'No additional community-specific guidelines.'
					});
					await db.orm.public.CommunityPost.where({ id: post.id }).update({
						moderationLabel: result.flags.join(',') || 'none',
						moderationConfidence: result.confidence,
						moderationModelVersion: result.modelVersion,
						moderationEvaluatedAt: new Date().toISOString()
					});
				} catch (cause) {
					console.error('Laya moderation failed; post remains pending review:', cause);
				}
			}

			return {
				success: true,
				communityPostId: post.id,
				communityId,
				moderationStatus: requiresReview ? 'pending' : 'approved'
			};
		} catch (cause) {
			console.error('Failed to publish community post:', cause);
			return fail(500, { success: false, message: 'Could not publish your post.' });
		}
	},

	beginTwoFactor: async ({ request, params, locals }) => {
		const viewerId = requireOwnAccount(locals, params);
		if (typeof viewerId !== 'number') return viewerId;

		const formData = await request.formData();
		const password = String(formData.get('password') ?? '');
		if (!password) return fail(400, { success: false, message: 'Enter your current password.' });

		await connectDatabase();
		const account = await db.orm.public.User.where({ id: viewerId }).first();
		if (!account?.password) {
			return fail(409, {
				success: false,
				message: 'Set a password before enabling two-step verification.'
			});
		}
		if (!(await verifyPassword(password, account.password))) {
			return fail(400, { success: false, message: 'Your current password is incorrect.' });
		}
		if (account.twoFactorEnabledAt) {
			return fail(409, { success: false, message: 'Two-step verification is already enabled.' });
		}

		try {
			const enrollment = createTotpEnrollment(account.email);
			const qrCode = await QRCode.toDataURL(enrollment.uri, {
				errorCorrectionLevel: 'M',
				margin: 1,
				width: 240
			});
			const expiresAt = Date.now() + 10 * 60 * 1000;
			locals.session.pendingTwoFactorEnrollment = {
				userId: viewerId,
				secret: enrollment.secret,
				uri: enrollment.uri,
				expiresAt
			};
			await locals.session.save();
			return {
				success: true,
				message: 'Scan the QR code, then enter a code from your authenticator app.',
				setup: { secret: enrollment.secret, qrCode }
			};
		} catch (cause) {
			console.error('Failed to start two-step verification enrollment:', cause);
			return fail(503, { success: false, message: 'Could not start two-step verification setup.' });
		}
	},

	confirmTwoFactor: async ({ request, params, locals, getClientAddress, setHeaders }) => {
		const viewerId = requireOwnAccount(locals, params);
		if (typeof viewerId !== 'number') return viewerId;

		const pending = locals.session.pendingTwoFactorEnrollment;
		if (!pending || pending.userId !== viewerId || pending.expiresAt <= Date.now()) {
			delete locals.session.pendingTwoFactorEnrollment;
			await locals.session.save();
			return fail(400, { success: false, message: 'Setup expired. Start two-step verification again.' });
		}

		await connectDatabase();
		const account = await db.orm.public.User.where({ id: viewerId }).select('email').first();
		if (!account) return fail(404, { success: false, message: 'Account not found.' });

		const limit = await checkLoginAttempt(getClientAddress(), account.email);
		if (!limit.allowed) {
			setHeaders({ 'Retry-After': String(limit.retryAfterSeconds) });
			return fail(limit.reason === 'unavailable' ? 503 : 429, {
				success: false,
				message: 'Too many verification attempts. Please wait before trying again.'
			});
		}

		const formData = await request.formData();
		const token = String(formData.get('code') ?? '').trim();
		const counter = verifyTotpCode(pending.secret, token, -1);
		if (counter === null) {
			const failure = await recordFailedLogin(account.email);
			if (!failure.allowed) {
				setHeaders({ 'Retry-After': String(failure.retryAfterSeconds) });
				return fail(failure.reason === 'unavailable' ? 503 : 429, {
					success: false,
					message: 'Too many verification attempts. Please wait before trying again.'
				});
			}
			return fail(400, { success: false, message: 'That authenticator code is invalid.' });
		}

		const recoveryCodes = generateRecoveryCodes();
		try {
			await db.transaction(async (tx) => {
				const updated = await tx.orm.public.User.where({
					id: viewerId,
					twoFactorEnabledAt: null
				}).update({
					twoFactorSecret: encryptTotpSecret(pending.secret),
					twoFactorEnabledAt: new Date().toISOString(),
					twoFactorLastCounter: counter
				});
				if (!updated) throw new Error('Two-step verification was enabled concurrently.');

				for (const code of recoveryCodes) {
					await tx.orm.public.TwoFactorRecoveryCode.create({
						userId: viewerId,
						codeHash: hashRecoveryCode(code)
					});
				}
			});

			await clearFailedLogins(account.email);
			delete locals.session.pendingTwoFactorEnrollment;
			await locals.session.save();
			return {
				success: true,
				message: 'Two-step verification is enabled. Save these recovery codes now.',
				recoveryCodes
			};
		} catch (cause) {
			console.error('Failed to enable two-step verification:', cause);
			return fail(500, { success: false, message: 'Could not enable two-step verification.' });
		}
	},

	disableTwoFactor: async ({ request, params, locals, getClientAddress, setHeaders }) => {
		const viewerId = requireOwnAccount(locals, params);
		if (typeof viewerId !== 'number') return viewerId;

		const formData = await request.formData();
		const password = String(formData.get('password') ?? '');
		const code = String(formData.get('code') ?? '').trim();
		if (!password || !code) {
			return fail(400, { success: false, message: 'Enter your password and authenticator or recovery code.' });
		}

		await connectDatabase();
		const account = await db.orm.public.User.where({ id: viewerId }).first();
		if (!account?.password) {
			return fail(409, { success: false, message: 'This account has no password set.' });
		}
		if (!(await verifyPassword(password, account.password))) {
			return fail(400, { success: false, message: 'Your current password is incorrect.' });
		}
		if (!account.twoFactorEnabledAt || !account.twoFactorSecret) {
			return fail(409, { success: false, message: 'Two-step verification is not enabled.' });
		}

		const limit = await checkLoginAttempt(getClientAddress(), account.email);
		if (!limit.allowed) {
			setHeaders({ 'Retry-After': String(limit.retryAfterSeconds) });
			return fail(limit.reason === 'unavailable' ? 503 : 429, {
				success: false,
				message: 'Too many verification attempts. Please wait before trying again.'
			});
		}

		let counter: number | null;
		try {
			counter = verifyTotpCode(
				decryptTotpSecret(account.twoFactorSecret),
				code,
				account.twoFactorLastCounter
			);
		} catch (cause) {
			console.error('Failed to read the two-step verification secret:', cause);
			return fail(503, { success: false, message: 'Two-step verification is temporarily unavailable.' });
		}

		let disabled = false;
		try {
			disabled = await db.transaction(async (tx) => {
				if (counter !== null) {
					const updated = await tx.orm.public.User.where((candidate) =>
						and(candidate.id.eq(viewerId), candidate.twoFactorLastCounter.lt(counter))
					).update({
						twoFactorSecret: null,
						twoFactorEnabledAt: null,
						twoFactorLastCounter: -1
					});
					if (!updated) return false;
				} else {
					const deleted = await tx.orm.public.TwoFactorRecoveryCode.where({
						userId: viewerId,
						codeHash: hashRecoveryCode(code)
					}).delete();
					if (!deleted) return false;
					await tx.orm.public.User.where({ id: viewerId }).update({
						twoFactorSecret: null,
						twoFactorEnabledAt: null,
						twoFactorLastCounter: -1
					});
				}

				await tx.orm.public.TwoFactorRecoveryCode.where({ userId: viewerId }).delete();
				return true;
			});
		} catch (cause) {
			console.error('Failed to disable two-step verification:', cause);
			return fail(500, { success: false, message: 'Could not disable two-step verification.' });
		}

		if (!disabled) {
			const failure = await recordFailedLogin(account.email);
			if (!failure.allowed) {
				return fail(failure.reason === 'unavailable' ? 503 : 429, {
					success: false,
					message: 'Too many verification attempts. Please wait before trying again.'
				});
			}
			return fail(400, { success: false, message: 'That code is invalid or has already been used.' });
		}

		delete locals.session.pendingTwoFactorEnrollment;
		await locals.session.save();
		return { success: true, message: 'Two-step verification is disabled.' };
	},

	regenerateTwoFactorRecoveryCodes: async ({
		request,
		params,
		locals,
		getClientAddress,
		setHeaders
	}) => {
		const viewerId = requireOwnAccount(locals, params);
		if (typeof viewerId !== 'number') return viewerId;

		const formData = await request.formData();
		const password = String(formData.get('password') ?? '');
		const code = String(formData.get('code') ?? '').trim();
		if (!password || !code) {
			return fail(400, { success: false, message: 'Enter your password and authenticator or recovery code.' });
		}

		await connectDatabase();
		const account = await db.orm.public.User.where({ id: viewerId }).first();
		if (!account?.password) {
			return fail(409, { success: false, message: 'This account has no password set.' });
		}
		if (!(await verifyPassword(password, account.password))) {
			return fail(400, { success: false, message: 'Your current password is incorrect.' });
		}
		if (!account.twoFactorEnabledAt || !account.twoFactorSecret) {
			return fail(409, { success: false, message: 'Two-step verification is not enabled.' });
		}

		const limit = await checkLoginAttempt(getClientAddress(), account.email);
		if (!limit.allowed) {
			setHeaders({ 'Retry-After': String(limit.retryAfterSeconds) });
			return fail(limit.reason === 'unavailable' ? 503 : 429, {
				success: false,
				message: 'Too many verification attempts. Please wait before trying again.'
			});
		}

		let counter: number | null;
		try {
			counter = verifyTotpCode(
				decryptTotpSecret(account.twoFactorSecret),
				code,
				account.twoFactorLastCounter
			);
		} catch (cause) {
			console.error('Failed to read the two-step verification secret:', cause);
			return fail(503, { success: false, message: 'Two-step verification is temporarily unavailable.' });
		}

		const recoveryCodes = generateRecoveryCodes();
		let regenerated = false;
		try {
			regenerated = await db.transaction(async (tx) => {
				if (counter !== null) {
					const updated = await tx.orm.public.User.where((candidate) =>
						and(candidate.id.eq(viewerId), candidate.twoFactorLastCounter.lt(counter))
					).update({ twoFactorLastCounter: counter });
					if (!updated) return false;
				} else {
					const consumed = await tx.orm.public.TwoFactorRecoveryCode.where({
						userId: viewerId,
						codeHash: hashRecoveryCode(code)
					}).delete();
					if (!consumed) return false;
				}

				await tx.orm.public.TwoFactorRecoveryCode.where({ userId: viewerId }).delete();
				for (const recoveryCode of recoveryCodes) {
					await tx.orm.public.TwoFactorRecoveryCode.create({
						userId: viewerId,
						codeHash: hashRecoveryCode(recoveryCode)
					});
				}
				return true;
			});
		} catch (cause) {
			console.error('Failed to regenerate two-step recovery codes:', cause);
			return fail(500, { success: false, message: 'Could not regenerate recovery codes.' });
		}

		if (!regenerated) {
			const failure = await recordFailedLogin(account.email);
			if (!failure.allowed) {
				setHeaders({ 'Retry-After': String(failure.retryAfterSeconds) });
				return fail(failure.reason === 'unavailable' ? 503 : 429, {
					success: false,
					message: 'Too many verification attempts. Please wait before trying again.'
				});
			}
			return fail(400, { success: false, message: 'That code is invalid or has already been used.' });
		}

		await clearFailedLogins(account.email);
		return {
			success: true,
			message: 'Recovery codes were replaced. Save this new set now.',
			recoveryCodes
		};
	},

	/** Saves the account fields the settings page can really change. */
	updateAccount: async ({ request, params, locals }) => {
		const viewerId = getViewerId(locals);
		if (viewerId === null) {
			return fail(401, { success: false, message: 'Sign in to change your account.' });
		}
		if (Number(params.id) !== viewerId) {
			return fail(403, { success: false, message: 'You can only change your own account.' });
		}

		const formData = await request.formData();
		const username = String(formData.get('username') ?? '').trim();
		const name = String(formData.get('name') ?? '').trim();
		const description = String(formData.get('description') ?? '').trim();

		if (!username || !name) {
			return fail(400, { success: false, message: 'A username and a display name are required.' });
		}
		if (username.length > MAX_USERNAME_LENGTH) {
			return fail(400, {
				success: false,
				message: `Your username must be ${MAX_USERNAME_LENGTH} characters or fewer.`
			});
		}
		if (description.length > MAX_DESCRIPTION_LENGTH) {
			return fail(400, {
				success: false,
				message: `Your bio must be ${MAX_DESCRIPTION_LENGTH} characters or fewer.`
			});
		}

		await connectDatabase();
		const taken = await db.orm.public.User.where({ username }).first();
		if (taken && taken.id !== viewerId) {
			return fail(409, { success: false, message: 'That username is already taken.' });
		}

		try {
			await db.orm.public.User.where({ id: viewerId }).update({
				username,
				name,
				description: description || null
			});
			await invalidateCachedProfile(locals.valkey, viewerId);
			return { success: true, message: 'Profile updated.' };
		} catch (cause) {
			console.error('Failed to update the account:', cause);
			return fail(500, { success: false, message: 'Could not save your profile.' });
		}
	},

	/** Changes the viewer's password after re-checking the current one. */
	changePassword: async ({ request, params, locals }) => {
		const viewerId = getViewerId(locals);
		if (viewerId === null) {
			return fail(401, { success: false, message: 'Sign in to change your password.' });
		}
		if (Number(params.id) !== viewerId) {
			return fail(403, { success: false, message: 'You can only change your own password.' });
		}

		const formData = await request.formData();
		const currentPassword = String(formData.get('currentPassword') ?? '');
		const newPassword = String(formData.get('newPassword') ?? '');
		const confirmPassword = String(formData.get('confirmPassword') ?? '');

		if (!currentPassword || !newPassword) {
			return fail(400, { success: false, message: 'Enter your current and new password.' });
		}
		if (newPassword !== confirmPassword) {
			return fail(400, { success: false, message: 'The new passwords do not match.' });
		}

		const problem = passwordProblem(newPassword);
		if (problem) {
			return fail(400, { success: false, message: problem });
		}
		if (newPassword === currentPassword) {
			return fail(400, { success: false, message: 'Choose a password you have not used here before.' });
		}

		await connectDatabase();
		const account = await db.orm.public.User.where({ id: viewerId }).select('password').first();
		if (!account?.password) {
			return fail(409, {
				success: false,
				message: 'This account has no password set. Use the password reset flow instead.'
			});
		}

		try {
			if (!(await verifyPassword(currentPassword, account.password))) {
				return fail(400, { success: false, message: 'Your current password is incorrect.' });
			}

			await db.orm.public.User.where({ id: viewerId }).update({
				password: await hashPassword(newPassword)
			});
			return { success: true, message: 'Password changed.' };
		} catch (cause) {
			console.error('Failed to change the password:', cause);
			return fail(500, { success: false, message: 'Could not change your password.' });
		}
	},

	/** Sends a ten-minute code to an address the viewer wants to verify. */
	sendEmailVerification: async ({ request, params, locals, getClientAddress }) => {
		const viewerId = getViewerId(locals);
		if (viewerId === null) {
			return fail(401, { success: false, message: 'Sign in to verify an email address.' });
		}
		if (Number(params.id) !== viewerId) {
			return fail(403, {
				success: false,
				message: 'You can only verify addresses on your own account.'
			});
		}

		const formData = await request.formData();
		const email = normaliseVerificationEmail(String(formData.get('email') ?? ''));
		if (!isValidVerificationEmail(email)) {
			return fail(400, { success: false, message: 'Enter a valid email address.' });
		}

		const captcha = await verifyTurnstile(
			formData.get('cf-turnstile-response'),
			getClientAddress()
		);
		if (!captcha.ok) return fail(captcha.status, { success: false, message: captcha.message });

		if (!isMailConfigured()) {
			return fail(503, {
				success: false,
				message:
					'Email delivery is not configured on this server. Ask the operator to set GMAIL_USER and GMAIL_APP_PASSWORD.'
			});
		}

		const alreadyVerified = await listVerifiedEmails(viewerId);
		if (alreadyVerified.includes(email)) {
			return fail(409, {
				success: false,
				message: 'That address is already verified on your account.'
			});
		}

		const created = await createVerificationToken(viewerId, email);
		if (!created.ok) {
			return fail(429, {
				success: false,
				message: `A code was just sent. Wait ${created.retryAfterSeconds} seconds before requesting another.`
			});
		}

		try {
			await connectDatabase();
			const account = await db.orm.public.User.where({ id: viewerId }).select('name').first();
			await sendVerificationEmail({
				code: created.token.verificationKey,
				email,
				name: account?.name ?? null
			});
		} catch (cause) {
			console.error('Failed to send the verification email:', cause);
			// A token nobody received would only block the cooldown.
			await discardVerificationToken(created.token.id);

			const detail = cause instanceof Error ? cause.message : '';
			const credentialsRejected =
				/\(534\)|\(535\)|application-specific password|username and password not accepted/i.test(
					detail
				);

			return fail(502, {
				success: false,
				message: credentialsRejected
					? 'The mail server rejected the configured credentials. Set GMAIL_APP_PASSWORD to a 16-character Google app password and restart the server.'
					: 'The verification email could not be sent. Please try again shortly.'
			});
		}

		return {
			success: true,
			message: `A six-digit code was sent to ${email}. It expires in 10 minutes.`
		};
	},

	/** Checks the code and records the address as verified. */
	verifyEmail: async ({ request, params, locals }) => {
		const viewerId = getViewerId(locals);
		if (viewerId === null) {
			return fail(401, { success: false, message: 'Sign in to verify an email address.' });
		}
		if (Number(params.id) !== viewerId) {
			return fail(403, {
				success: false,
				message: 'You can only verify addresses on your own account.'
			});
		}

		const formData = await request.formData();
		const email = normaliseVerificationEmail(String(formData.get('email') ?? ''));
		const verificationKey = normaliseVerificationKey(
			String(formData.get('verificationKey') ?? '')
		);

		if (!isValidVerificationEmail(email)) {
			return fail(400, { success: false, message: 'Enter the address the code was sent to.' });
		}

		const result = await verifyEmailToken(viewerId, email, verificationKey);
		if (!result.ok) return fail(result.status, { success: false, message: result.message });

		return { success: true, message: `${email} is now verified on your account.` };
	}
};
