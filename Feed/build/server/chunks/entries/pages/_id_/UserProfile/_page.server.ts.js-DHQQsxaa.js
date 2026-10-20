import { c as connectDatabase, d as db } from '../../../../chunks/db.js-BhiMFhxc.js';
import { g as getCachedProfile } from '../../../../chunks/profile-cache.js-Cm5Ajlht.js';
import { q as queuePostForPublish } from '../../../../chunks/post-write-behind.js-BgCXdSRA.js';
import { z as fail, y as redirect, v as error } from '../../../../chunks/utils.js-YM-IlXTq.js';
import { and, or } from '@prisma/orm-postgres/orm-client';

//#region src/lib/server/social.ts
var ACCEPTED = "accepted";
var PENDING = "pending";
var REJECTED = "rejected";
var userFields = [
	"id",
	"username",
	"name"
];
function toSocialUser(row) {
	const user = row;
	return {
		id: user.id,
		username: user.username,
		name: user.name
	};
}
/**
* Counts for the profile summary row. Every count is a `count()` aggregate, so
* an empty set reads as `0` rather than `null`.
*/
async function getProfileStats(userId) {
	await connectDatabase();
	const [friends, followerTotals, followingTotals, membershipTotals, ownedTotals] = await Promise.all([
		getFriends(userId),
		db.orm.public.Follow.where((f) => f.followingId.eq(userId)).aggregate((a) => ({ total: a.count() })),
		db.orm.public.Follow.where((f) => f.followerId.eq(userId)).aggregate((a) => ({ total: a.count() })),
		db.orm.public.CommunityMembership.where((m) => m.userId.eq(userId)).aggregate((a) => ({ total: a.count() })),
		db.orm.public.Community.where((c) => c.creatorId.eq(userId)).aggregate((a) => ({ total: a.count() }))
	]);
	return {
		friends: friends.length,
		followers: followerTotals.total,
		following: followingTotals.total,
		communities: membershipTotals.total,
		ownCommunities: ownedTotals.total
	};
}
/** Users sharing an accepted friend request with `userId`, in either direction. */
async function getFriends(userId) {
	await connectDatabase();
	const requests = await db.orm.public.FriendRequest.where((fr) => and(fr.status.eq(ACCEPTED), or(fr.senderId.eq(userId), fr.receiverId.eq(userId)))).include("sender", (sender) => sender.select(...userFields)).include("receiver", (receiver) => receiver.select(...userFields)).orderBy((fr) => fr.createdAt.desc()).all();
	const friends = /* @__PURE__ */ new Map();
	for (const request of requests) {
		const other = request.senderId === userId ? request.receiver : request.sender;
		if (other) friends.set(other.id, toSocialUser(other));
	}
	return [...friends.values()];
}
/** Users `userId` follows. */
async function getFollowing(userId) {
	await connectDatabase();
	return (await db.orm.public.Follow.where((f) => f.followerId.eq(userId)).include("following", (user) => user.select(...userFields)).orderBy((f) => f.createdAt.desc()).all()).flatMap((follow) => follow.following ? [toSocialUser(follow.following)] : []);
}
/** Users who follow `userId`. */
async function getFollowers(userId) {
	await connectDatabase();
	return (await db.orm.public.Follow.where((f) => f.followingId.eq(userId)).include("follower", (user) => user.select(...userFields)).orderBy((f) => f.createdAt.desc()).all()).flatMap((follow) => follow.follower ? [toSocialUser(follow.follower)] : []);
}
/** True when `viewerId` follows `targetId`. */
async function isFollowing(viewerId, targetId) {
	await connectDatabase();
	return await db.orm.public.Follow.where((f) => and(f.followerId.eq(viewerId), f.followingId.eq(targetId))).first() !== null;
}
/** Pending friend requests split by direction, newest first. */
async function getFriendRequests(userId) {
	await connectDatabase();
	const requests = await db.orm.public.FriendRequest.where((fr) => and(fr.status.eq(PENDING), or(fr.senderId.eq(userId), fr.receiverId.eq(userId)))).include("sender", (sender) => sender.select(...userFields)).include("receiver", (receiver) => receiver.select(...userFields)).orderBy((fr) => fr.createdAt.desc()).all();
	const summaries = [];
	for (const request of requests) {
		if (request.senderId === userId) {
			if (request.receiver) summaries.push({
				id: request.id,
				user: toSocialUser(request.receiver),
				direction: "outgoing"
			});
			continue;
		}
		if (request.sender) summaries.push({
			id: request.id,
			user: toSocialUser(request.sender),
			direction: "incoming"
		});
	}
	return summaries;
}
/** Communities the user belongs to, including the role they hold. */
async function getUserCommunities(userId) {
	await connectDatabase();
	return (await db.orm.public.CommunityMembership.where((m) => m.userId.eq(userId)).include("community", (community) => community.select("id", "name", "description", "creatorId").include("memberships", (members) => members.count())).orderBy((m) => m.createdAt.desc()).all()).flatMap((membership) => {
		const community = membership.community;
		if (!community) return [];
		return [{
			id: community.id,
			name: community.name,
			description: community.description,
			role: String(membership.role),
			memberCount: community.memberships,
			creatorId: community.creatorId
		}];
	});
}
/** Communities the user created, with their membership count. */
async function getOwnedCommunities(userId) {
	await connectDatabase();
	return (await db.orm.public.Community.where((c) => c.creatorId.eq(userId)).select("id", "name", "description", "creatorId").include("memberships", (members) => members.count()).orderBy((c) => c.createdAt.desc()).all()).map((community) => ({
		id: community.id,
		name: community.name,
		description: community.description,
		role: "owner",
		memberCount: community.memberships,
		creatorId: community.creatorId
	}));
}
/** Every community on the platform, with the member count and the viewer's role. */
async function getAllCommunities(viewerId) {
	await connectDatabase();
	const communities = await db.orm.public.Community.select("id", "name", "description", "creatorId").include("memberships", (members) => members.count()).orderBy((c) => c.createdAt.desc()).all();
	if (viewerId === null) return communities.map((community) => ({
		id: community.id,
		name: community.name,
		description: community.description,
		role: "none",
		memberCount: community.memberships,
		creatorId: community.creatorId
	}));
	const memberships = await db.orm.public.CommunityMembership.where((m) => m.userId.eq(viewerId)).all();
	const roleByCommunity = new Map(memberships.map((m) => [m.communityId, String(m.role)]));
	return communities.map((community) => ({
		id: community.id,
		name: community.name,
		description: community.description,
		role: roleByCommunity.get(community.id) ?? "none",
		memberCount: community.memberships,
		creatorId: community.creatorId
	}));
}
/** Community ids the user is a member of. */
async function getMembershipIds(userId) {
	await connectDatabase();
	return (await db.orm.public.CommunityMembership.where((m) => m.userId.eq(userId)).all()).map((membership) => membership.communityId);
}
//#endregion
//#region src/routes/[id]/UserProfile/+page.server.ts
var COMMUNITY_BROWSE_LIMIT = 50;
var PROFILE_TABS = [
	"profile",
	"friends",
	"communities",
	"requests",
	"settings"
];
function resolveTab(value) {
	return PROFILE_TABS.includes(value) ? value : "profile";
}
function requireViewer(locals) {
	const viewerId = Number(locals.session.userId);
	if (!Number.isInteger(viewerId)) return fail(401, {
		success: false,
		message: "Sign in to continue."
	});
	return viewerId;
}
var load = async ({ params, url, locals }) => {
	const profileId = Number(params.id);
	if (!Number.isInteger(profileId)) throw redirect(303, "/");
	const profile = await getCachedProfile(locals.valkey, profileId);
	if (!profile) throw redirect(303, "/");
	const { data: savedPosts, error: postsError } = await locals.supabase.from("UserPosts32").select("id,userId,title,content").eq("userId", profileId).order("id", { ascending: false }).overrideTypes();
	if (postsError) {
		console.error("Failed to load user posts:", postsError);
		error(500, "Could not load profile posts");
	}
	const pendingIds = await locals.valkey.zrange(`posts:user-pending:${profileId}`, 0, -1);
	const posts = [...(await Promise.all(pendingIds.map(async (id) => {
		const payload = await locals.valkey.get(`posts:pending:${id}`);
		if (!payload) return null;
		try {
			const post = JSON.parse(payload);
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
	}))).filter((post) => post !== null), ...(savedPosts ?? []).map((post) => ({
		...post,
		pending: false
	}))];
	const viewerId = locals.session.userId != null ? Number(locals.session.userId) : null;
	const isOwner = viewerId !== null && viewerId === profileId;
	const [stats, friends, followers, following, communities, ownedCommunities, browse] = await Promise.all([
		getProfileStats(profileId),
		getFriends(profileId),
		getFollowers(profileId),
		getFollowing(profileId),
		getUserCommunities(profileId),
		getOwnedCommunities(profileId),
		getAllCommunities(viewerId)
	]);
	const [friendRequests, viewerFollows] = await Promise.all([isOwner ? getFriendRequests(profileId) : Promise.resolve([]), viewerId !== null && !isOwner ? isFollowing(viewerId, profileId) : Promise.resolve(false)]);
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
		tab: resolveTab(url.searchParams.get("tab")),
		canCreatePost: isOwner
	};
};
var actions = {
	publish: async ({ request, params, locals }) => {
		const userId = locals.session.userId;
		if (!userId) return fail(401, {
			success: false,
			message: "Sign in to publish a post."
		});
		const profileId = Number(params.id);
		if (!Number.isInteger(profileId) || Number(userId) !== profileId) return fail(403, {
			success: false,
			message: "You can only post to your own profile."
		});
		const formData = await request.formData();
		const title = String(formData.get("title") ?? "").trim();
		const content = String(formData.get("content") ?? "").trim();
		if (!title) return fail(400, {
			success: false,
			message: "Please provide a title for the post."
		});
		if (title.split(/\s+/).length < 5) return fail(400, {
			success: false,
			message: "The title must contain at least five words."
		});
		try {
			return {
				success: true,
				queued: true,
				...await queuePostForPublish(locals.valkey, {
					userId,
					title,
					content
				})
			};
		} catch (cause) {
			console.error("Failed to queue profile post in Valkey:", cause);
			return fail(503, {
				success: false,
				message: "Could not queue your post. Please try again."
			});
		}
	},
	acceptRequest: async ({ request, locals }) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== "number") return viewerId;
		const formData = await request.formData();
		const requestId = Number(formData.get("requestId"));
		if (!Number.isInteger(requestId)) return fail(400, {
			success: false,
			message: "That friend request is not valid."
		});
		await connectDatabase();
		const updated = await db.orm.public.FriendRequest.where((fr) => and(fr.id.eq(requestId), fr.receiverId.eq(viewerId), fr.status.eq(PENDING))).update({ status: ACCEPTED });
		if (!updated || Array.isArray(updated) && updated.length === 0) return fail(404, {
			success: false,
			message: "That friend request is no longer pending."
		});
		return {
			success: true,
			requestId,
			status: ACCEPTED
		};
	},
	declineRequest: async ({ request, locals }) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== "number") return viewerId;
		const formData = await request.formData();
		const requestId = Number(formData.get("requestId"));
		if (!Number.isInteger(requestId)) return fail(400, {
			success: false,
			message: "That friend request is not valid."
		});
		await connectDatabase();
		const updated = await db.orm.public.FriendRequest.where((fr) => and(fr.id.eq(requestId), fr.receiverId.eq(viewerId), fr.status.eq(PENDING))).update({ status: REJECTED });
		if (!updated || Array.isArray(updated) && updated.length === 0) return fail(404, {
			success: false,
			message: "That friend request is no longer pending."
		});
		return {
			success: true,
			requestId,
			status: REJECTED
		};
	},
	follow: async ({ request, locals }) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== "number") return viewerId;
		const formData = await request.formData();
		const targetId = Number(formData.get("userId"));
		if (!Number.isInteger(targetId)) return fail(400, {
			success: false,
			message: "That account is not valid."
		});
		if (targetId === viewerId) return fail(400, {
			success: false,
			message: "You cannot follow yourself."
		});
		await connectDatabase();
		if (!await db.orm.public.User.where({ id: targetId }).first()) return fail(404, {
			success: false,
			message: "That account no longer exists."
		});
		if (!await db.orm.public.Follow.where((f) => and(f.followerId.eq(viewerId), f.followingId.eq(targetId))).first()) await db.orm.public.Follow.create({
			followerId: viewerId,
			followingId: targetId
		});
		return {
			success: true,
			userId: targetId,
			following: true
		};
	},
	unfollow: async ({ request, locals }) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== "number") return viewerId;
		const formData = await request.formData();
		const targetId = Number(formData.get("userId"));
		if (!Number.isInteger(targetId)) return fail(400, {
			success: false,
			message: "That account is not valid."
		});
		await connectDatabase();
		await db.orm.public.Follow.where((f) => and(f.followerId.eq(viewerId), f.followingId.eq(targetId))).delete();
		return {
			success: true,
			userId: targetId,
			following: false
		};
	},
	createCommunity: async ({ request, locals }) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== "number") return viewerId;
		const formData = await request.formData();
		const name = String(formData.get("name") ?? "").trim();
		const description = String(formData.get("description") ?? "").trim();
		if (!name) return fail(400, {
			success: false,
			message: "Please give the community a name."
		});
		if (name.length > 60) return fail(400, {
			success: false,
			message: "Community names are limited to 60 characters."
		});
		await connectDatabase();
		try {
			return {
				success: true,
				communityId: (await db.transaction(async (tx) => {
					const created = await tx.orm.public.Community.create({
						name,
						description: description || null,
						creatorId: viewerId
					});
					await tx.orm.public.CommunityMembership.create({
						userId: viewerId,
						communityId: created.id,
						role: "owner"
					});
					return created;
				})).id
			};
		} catch (cause) {
			console.error("Failed to create community:", cause);
			return fail(500, {
				success: false,
				message: "Could not create the community."
			});
		}
	},
	joinCommunity: async ({ request, locals }) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== "number") return viewerId;
		const formData = await request.formData();
		const communityId = Number(formData.get("communityId"));
		if (!Number.isInteger(communityId)) return fail(400, {
			success: false,
			message: "That community is not valid."
		});
		await connectDatabase();
		if (!await db.orm.public.Community.where({ id: communityId }).first()) return fail(404, {
			success: false,
			message: "That community no longer exists."
		});
		if (!await db.orm.public.CommunityMembership.where((m) => and(m.userId.eq(viewerId), m.communityId.eq(communityId))).first()) await db.orm.public.CommunityMembership.create({
			userId: viewerId,
			communityId,
			role: "member"
		});
		return {
			success: true,
			communityId
		};
	},
	leaveCommunity: async ({ request, locals }) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== "number") return viewerId;
		const formData = await request.formData();
		const communityId = Number(formData.get("communityId"));
		if (!Number.isInteger(communityId)) return fail(400, {
			success: false,
			message: "That community is not valid."
		});
		await connectDatabase();
		const community = await db.orm.public.Community.where({ id: communityId }).first();
		if (!community) return fail(404, {
			success: false,
			message: "That community no longer exists."
		});
		if (community.creatorId === viewerId) return fail(400, {
			success: false,
			message: "Community owners cannot leave their own community."
		});
		await db.orm.public.CommunityMembership.where((m) => and(m.userId.eq(viewerId), m.communityId.eq(communityId))).delete();
		return {
			success: true,
			communityId
		};
	},
	publishCommunityPost: async ({ request, locals }) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== "number") return viewerId;
		const formData = await request.formData();
		const communityId = Number(formData.get("communityId"));
		const title = String(formData.get("title") ?? "").trim();
		const content = String(formData.get("content") ?? "").trim();
		if (!Number.isInteger(communityId)) return fail(400, {
			success: false,
			message: "Choose a community to post in."
		});
		if (!title) return fail(400, {
			success: false,
			message: "Please provide a title for the post."
		});
		if (title.split(/\s+/).length < 5) return fail(400, {
			success: false,
			message: "The title must contain at least five words."
		});
		await connectDatabase();
		if (!(await getMembershipIds(viewerId)).includes(communityId)) return fail(403, {
			success: false,
			message: "Join the community before posting in it."
		});
		try {
			return {
				success: true,
				communityPostId: (await db.orm.public.CommunityPost.create({
					title,
					content: content || null,
					authorId: viewerId,
					communityId
				})).id,
				communityId
			};
		} catch (cause) {
			console.error("Failed to publish community post:", cause);
			return fail(500, {
				success: false,
				message: "Could not publish your post."
			});
		}
	}
};

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	actions: actions,
	load: load
});

export { _page_server_ts as _ };
//# sourceMappingURL=_page.server.ts.js-DHQQsxaa.js.map
