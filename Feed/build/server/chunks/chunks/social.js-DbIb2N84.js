import { c as connectDatabase, d as db } from './db.js-BhiMFhxc.js';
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
	const seen = /* @__PURE__ */ new Set();
	for (const request of requests) {
		const counterpartId = request.senderId === userId ? request.receiverId : request.senderId;
		if (seen.has(counterpartId)) continue;
		seen.add(counterpartId);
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
async function getAllCommunities(viewerId, limit) {
	await connectDatabase();
	const communities = await db.orm.public.Community.select("id", "name", "description", "creatorId").include("memberships", (members) => members.count()).orderBy((c) => c.createdAt.desc()).all();
	const limited = limit ? communities.slice(0, limit) : communities;
	if (viewerId === null) return limited.map((community) => ({
		id: community.id,
		name: community.name,
		description: community.description,
		role: "none",
		memberCount: community.memberships,
		creatorId: community.creatorId
	}));
	const memberships = await db.orm.public.CommunityMembership.where((m) => m.userId.eq(viewerId)).all();
	const roleByCommunity = new Map(memberships.map((m) => [m.communityId, String(m.role)]));
	return limited.map((community) => ({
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
/**
* Loads a page of posts, newest first, with the author joined in.
*
* The Supabase client is passed in rather than created here, because the
* application already builds one per request in the hooks and hands it to
* the load functions through `event.locals`.
*/
async function loadPosts(supabase, options = {}) {
	const limit = Math.min(Math.max(1, options.limit ?? 20), 50);
	const offset = Math.max(0, options.offset ?? 0);
	const { data, error } = await supabase.from("UserPosts32").select("id,userId,title,content").order("id", { ascending: false }).range(offset, offset + limit);
	if (error) throw new Error(`Could not load posts: ${error.message}`);
	const rows = data ?? [];
	const hasMore = rows.length > limit;
	const page = hasMore ? rows.slice(0, limit) : rows;
	const authors = await loadPostAuthors(page.map((row) => row.userId));
	return {
		posts: page.map((row) => ({
			id: row.id,
			userId: row.userId,
			title: row.title,
			content: row.content,
			authorName: authors.get(row.userId)?.name ?? null,
			authorUsername: authors.get(row.userId)?.username ?? null
		})),
		hasMore
	};
}
/**
* Looks up the accounts behind a set of posts.
*
* A single query covers every author on the page, so the cost does not grow
* with the number of posts.
*/
async function loadPostAuthors(userIds) {
	const authors = /* @__PURE__ */ new Map();
	const unique = [...new Set(userIds)];
	if (!unique.length) return authors;
	await connectDatabase();
	const users = await db.orm.public.User.where((user) => user.id.in(unique)).select("id", "name", "username").all();
	for (const user of users) authors.set(user.id, {
		name: user.name,
		username: user.username
	});
	return authors;
}

export { ACCEPTED as A, PENDING as P, REJECTED as R, getMembershipIds as a, getProfileStats as b, getFriends as c, getFollowers as d, getFollowing as e, getUserCommunities as f, getAllCommunities as g, getOwnedCommunities as h, getFriendRequests as i, isFollowing as j, loadPosts as l };
//# sourceMappingURL=social.js-DbIb2N84.js.map
