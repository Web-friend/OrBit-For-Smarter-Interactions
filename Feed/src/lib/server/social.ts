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

	// A join request fills the gap between no membership yet and 'member':
	// the discover list marks those communities as asked-for, still waiting.
	const requests = await db.orm.public.CommunityJoinRequest.where((r) => r.userId.eq(viewerId)).all();
	const requestedByCommunity = new Map(requests.map((r) => [r.communityId, r.id]));

	return limited.map((community) => ({
		id: community.id,
		name: community.name,
		description: community.description,
		role:
			roleByCommunity.get(community.id) ??
			(requestedByCommunity.has(community.id) ? 'request-pending' : 'none'),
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

/** The engagement numbers a post card renders. */
export type PostEngagement = {
	likes: number;
	dislikes: number;
	commentCount: number;
	viewerReaction: 'LIKE' | 'DISLIKE' | null;
};

/**
 * Counts every reaction and comment for a page of posts.
 *
 * One query covers all the reactions, and one `count()` per post covers the
 * comments. That is cheaper than loading the comment rows just to count them,
 * and it keeps the card independent from whether the post itself lives in
 * Supabase or PostgreSQL.
 */
export async function loadPostEngagement(
	postIds: number[],
	viewerId: number | null
): Promise<Map<number, PostEngagement>> {
	const engagement = new Map<number, PostEngagement>();
	if (!postIds.length) return engagement;

	await connectDatabase();

	const [reactions, commentCounts] = await Promise.all([
		db.orm.public.Reaction.where((reaction) =>
			and(reaction.itemType.eq('post'), reaction.itemId.in(postIds))
		)
			.select('itemId', 'value', 'userId')
			.all(),
		Promise.all(
			postIds.map((postId) =>
				db.orm.public.Comment.where({ postId }).aggregate((aggregate) => ({
					total: aggregate.count()
				}))
			)
		)
	]);

	for (const postId of postIds) {
		engagement.set(postId, { likes: 0, dislikes: 0, commentCount: 0, viewerReaction: null });
	}

	for (const reaction of reactions) {
		const entry = engagement.get(reaction.itemId);
		if (!entry) continue;

		if (reaction.value === 'LIKE') entry.likes += 1;
		else if (reaction.value === 'DISLIKE') entry.dislikes += 1;

		if (
			viewerId !== null &&
			reaction.userId === viewerId &&
			(reaction.value === 'LIKE' || reaction.value === 'DISLIKE')
		) {
			entry.viewerReaction = reaction.value;
		}
	}

	postIds.forEach((postId, index) => {
		const entry = engagement.get(postId);
		if (entry) entry.commentCount = commentCounts[index]?.total ?? 0;
	});

	return engagement;
}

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
	options: { limit?: number; offset?: number; viewerId?: number | null } = {}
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
	const engagement = await loadPostEngagement(
		page.map((row) => row.id),
		options.viewerId ?? null
	);

	return {
		posts: page.map((row) => ({
			id: row.id,
			userId: row.userId,
			title: row.title,
			content: row.content,
			authorExists: authors.has(row.userId),
			authorName: authors.get(row.userId)?.name ?? null,
			authorUsername: authors.get(row.userId)?.username ?? null,
			likes: engagement.get(row.id)?.likes ?? 0,
			dislikes: engagement.get(row.id)?.dislikes ?? 0,
			commentCount: engagement.get(row.id)?.commentCount ?? 0,
			viewerReaction: engagement.get(row.id)?.viewerReaction ?? null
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
