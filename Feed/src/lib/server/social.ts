import { and, or } from '@prisma/orm-postgres/orm-client';
import type { SupabaseClient } from '@supabase/supabase-js';
import { connectDatabase, db } from '$lib/server/db';
import type {
	CommunitySummary,
	FriendRequestSummary,
	FeedPost,
	PostPage,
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
	const seen = new Set<number>();

	for (const request of requests) {
		// The contract does not put a unique constraint on the (sender, receiver)
		// pair, so the same person can appear twice if a request was somehow
		// duplicated. Only the newest request per person is kept.
		const counterpartId = request.senderId === userId ? request.receiverId : request.senderId;
		if (seen.has(counterpartId)) continue;
		seen.add(counterpartId);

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
export async function getAllCommunities(
	viewerId: number | null,
	limit?: number
): Promise<CommunitySummary[]> {
	await connectDatabase();

	const communities = await db.orm.public.Community.select('id', 'name', 'description', 'creatorId')
		.include('memberships', (members) => members.count())
		.orderBy((c) => c.createdAt.desc())
		.all();

	const limited = limit ? communities.slice(0, limit) : communities;

	if (viewerId === null) {
		return limited.map((community) => ({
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

	return limited.map((community) => ({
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

/* -------------------------------------------------------------------------
 * Posts
 *
 * Posts live in Supabase rather than in the user database. The write-behind
 * queue publishes them there after a delay, and the table is a flat list of
 * `id, userId, title, content` with no timestamps and no foreign key.
 *
 * Two consequences shape the code below:
 *
 *  - Ordering falls back to the id, which is the only monotonic column the
 *    table has.
 *  - A post can point at an author that no longer exists. The author is
 *    joined in from the user database, and a post with no matching account
 *    simply has no author name.
 * ---------------------------------------------------------------------- */

export const DEFAULT_POST_PAGE_SIZE = 20;
export const MAX_POST_PAGE_SIZE = 50;

/** The name to show for an account, falling back through the fields we have. */
export function displayNameFor(user: {
	name: string | null;
	username: string | null;
	id: number;
}): string {
	return user.name ?? user.username ?? `User ${user.id}`;
}

/**
 * Loads a page of posts, newest first, with the author joined in.
 *
 * The Supabase client is passed in rather than created here, because the
 * application already builds one per request in the hooks and hands it to
 * the load functions through `event.locals`.
 */
export async function loadPosts(
	supabase: SupabaseClient,
	options: { limit?: number; offset?: number } = {}
): Promise<PostPage> {
	const limit = Math.min(Math.max(1, options.limit ?? DEFAULT_POST_PAGE_SIZE), MAX_POST_PAGE_SIZE);
	const offset = Math.max(0, options.offset ?? 0);

	// One extra row is fetched so the caller can be told whether more exist
	// without paying for a second count query.
	const { data, error } = await supabase
		.from('UserPosts32')
		.select('id,userId,title,content')
		.order('id', { ascending: false })
		.range(offset, offset + limit);

	if (error) {
		throw new Error(`Could not load posts: ${error.message}`);
	}

	const rows = (data ?? []) as {
		id: number;
		userId: number;
		title: string;
		content: string | null;
	}[];

	const hasMore = rows.length > limit;
	const page = hasMore ? rows.slice(0, limit) : rows;

	const authors = await loadPostAuthors(page.map((row) => row.userId));

	return {
		posts: page.map((row) => ({
			id: row.id,
			userId: row.userId,
			title: row.title,
			content: row.content,
			authorExists: authors.has(row.userId),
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
async function loadPostAuthors(
	userIds: number[]
): Promise<Map<number, { name: string | null; username: string | null }>> {
	const authors = new Map<number, { name: string | null; username: string | null }>();
	const unique = [...new Set(userIds)];
	if (!unique.length) return authors;

	await connectDatabase();

	const users = await db.orm.public.User.where((user) => user.id.in(unique))
		.select('id', 'name', 'username')
		.all();

	for (const user of users) {
		authors.set(user.id, { name: user.name, username: user.username });
	}

	return authors;
}
