import { and, or } from '@prisma/orm-postgres/orm-client';
import { connectDatabase, db } from '$lib/server/db';
import type {
	CommunitySummary,
	FriendRequestSummary,
	ProfileStats,
	SocialUser
} from '$lib/types/social';

const ACCEPTED = 'accepted';
const PENDING = 'pending';
const REJECTED = 'rejected';

const userFields = ['id', 'username', 'name'] as const;

function toSocialUser(row: unknown): SocialUser {
	const user = row as { id: number; username: string | null; name: string | null };
	return { id: user.id, username: user.username, name: user.name };
}

/**
 * Counts for the profile summary row. Every count is a `count()` aggregate, so
 * an empty set reads as `0` rather than `null`.
 */
export async function getProfileStats(userId: number): Promise<ProfileStats> {
	await connectDatabase();

	const [friends, followerTotals, followingTotals, membershipTotals, ownedTotals] =
		await Promise.all([
			getFriends(userId),
			db.orm.public.Follow.where((f) => f.followingId.eq(userId)).aggregate((a) => ({
				total: a.count()
			})),
			db.orm.public.Follow.where((f) => f.followerId.eq(userId)).aggregate((a) => ({
				total: a.count()
			})),
			db.orm.public.CommunityMembership.where((m) => m.userId.eq(userId)).aggregate((a) => ({
				total: a.count()
			})),
			db.orm.public.Community.where((c) => c.creatorId.eq(userId)).aggregate((a) => ({
				total: a.count()
			}))
		]);

	return {
		// Counted from the de-duplicated list so the stat always matches the
		// friends panel, even if two requests exist for the same pair.
		friends: friends.length,
		followers: followerTotals.total,
		following: followingTotals.total,
		communities: membershipTotals.total,
		ownCommunities: ownedTotals.total
	};
}

/** Users sharing an accepted friend request with `userId`, in either direction. */
export async function getFriends(userId: number): Promise<SocialUser[]> {
	await connectDatabase();

	const requests = await db.orm.public.FriendRequest.where((fr) =>
		and(fr.status.eq(ACCEPTED), or(fr.senderId.eq(userId), fr.receiverId.eq(userId)))
	)
		.include('sender', (sender) => sender.select(...userFields))
		.include('receiver', (receiver) => receiver.select(...userFields))
		.orderBy((fr) => fr.createdAt.desc())
		.all();

	const friends = new Map<number, SocialUser>();
	for (const request of requests) {
		const other = request.senderId === userId ? request.receiver : request.sender;
		if (other) friends.set(other.id, toSocialUser(other));
	}

	return [...friends.values()];
}

/** Users `userId` follows. */
export async function getFollowing(userId: number): Promise<SocialUser[]> {
	await connectDatabase();

	const follows = await db.orm.public.Follow.where((f) => f.followerId.eq(userId))
		.include('following', (user) => user.select(...userFields))
		.orderBy((f) => f.createdAt.desc())
		.all();

	return follows.flatMap((follow) => (follow.following ? [toSocialUser(follow.following)] : []));
}

/** Users who follow `userId`. */
export async function getFollowers(userId: number): Promise<SocialUser[]> {
	await connectDatabase();

	const follows = await db.orm.public.Follow.where((f) => f.followingId.eq(userId))
		.include('follower', (user) => user.select(...userFields))
		.orderBy((f) => f.createdAt.desc())
		.all();

	return follows.flatMap((follow) => (follow.follower ? [toSocialUser(follow.follower)] : []));
}

/** True when `viewerId` follows `targetId`. */
export async function isFollowing(viewerId: number, targetId: number): Promise<boolean> {
	await connectDatabase();

	const follow = await db.orm.public.Follow.where((f) =>
		and(f.followerId.eq(viewerId), f.followingId.eq(targetId))
	).first();

	return follow !== null;
}

/** Pending friend requests split by direction, newest first. */
export async function getFriendRequests(userId: number): Promise<FriendRequestSummary[]> {
	await connectDatabase();

	const requests = await db.orm.public.FriendRequest.where((fr) =>
		and(fr.status.eq(PENDING), or(fr.senderId.eq(userId), fr.receiverId.eq(userId)))
	)
		.include('sender', (sender) => sender.select(...userFields))
		.include('receiver', (receiver) => receiver.select(...userFields))
		.orderBy((fr) => fr.createdAt.desc())
		.all();

	const summaries: FriendRequestSummary[] = [];
	for (const request of requests) {
		if (request.senderId === userId) {
			if (request.receiver) {
				summaries.push({
					id: request.id,
					user: toSocialUser(request.receiver),
					direction: 'outgoing'
				});
			}
			continue;
		}

		if (request.sender) {
			summaries.push({
				id: request.id,
				user: toSocialUser(request.sender),
				direction: 'incoming'
			});
		}
	}

	return summaries;
}

/** Communities the user belongs to, including the role they hold. */
export async function getUserCommunities(userId: number): Promise<CommunitySummary[]> {
	await connectDatabase();

	const memberships = await db.orm.public.CommunityMembership.where((m) => m.userId.eq(userId))
		.include('community', (community) =>
			community
				.select('id', 'name', 'description', 'creatorId')
				.include('memberships', (members) => members.count())
		)
		.orderBy((m) => m.createdAt.desc())
		.all();

	return memberships.flatMap((membership) => {
		const community = membership.community;
		if (!community) return [];

		return [
			{
				id: community.id,
				name: community.name,
				description: community.description,
				role: String(membership.role),
				memberCount: community.memberships,
				creatorId: community.creatorId
			}
		];
	});
}

/** Communities the user created, with their membership count. */
export async function getOwnedCommunities(userId: number): Promise<CommunitySummary[]> {
	await connectDatabase();

	const communities = await db.orm.public.Community.where((c) => c.creatorId.eq(userId))
		.select('id', 'name', 'description', 'creatorId')
		.include('memberships', (members) => members.count())
		.orderBy((c) => c.createdAt.desc())
		.all();

	return communities.map((community) => ({
		id: community.id,
		name: community.name,
		description: community.description,
		role: 'owner',
		memberCount: community.memberships,
		creatorId: community.creatorId
	}));
}

/** Every community on the platform, with the member count and the viewer's role. */
export async function getAllCommunities(viewerId: number | null): Promise<CommunitySummary[]> {
	await connectDatabase();

	const communities = await db.orm.public.Community.select('id', 'name', 'description', 'creatorId')
		.include('memberships', (members) => members.count())
		.orderBy((c) => c.createdAt.desc())
		.all();

	if (viewerId === null) {
		return communities.map((community) => ({
			id: community.id,
			name: community.name,
			description: community.description,
			role: 'none',
			memberCount: community.memberships,
			creatorId: community.creatorId
		}));
	}

	const memberships = await db.orm.public.CommunityMembership.where((m) => m.userId.eq(viewerId)).all();
	const roleByCommunity = new Map(memberships.map((m) => [m.communityId, String(m.role)]));

	return communities.map((community) => ({
		id: community.id,
		name: community.name,
		description: community.description,
		role: roleByCommunity.get(community.id) ?? 'none',
		memberCount: community.memberships,
		creatorId: community.creatorId
	}));
}

/** Community ids the user is a member of. */
export async function getMembershipIds(userId: number): Promise<number[]> {
	await connectDatabase();

	const memberships = await db.orm.public.CommunityMembership.where((m) => m.userId.eq(userId)).all();
	return memberships.map((membership) => membership.communityId);
}

export { ACCEPTED, PENDING, REJECTED };
