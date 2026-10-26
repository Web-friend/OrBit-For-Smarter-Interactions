export type SocialUser = {
	id: number;
	username: string | null;
	name: string | null;
};

export type ProfileStats = {
	friends: number;
	followers: number;
	following: number;
	communities: number;
	ownCommunities: number;
};

export type CommunitySummary = {
	id: number;
	name: string;
	description: string | null;
	role: string;
	memberCount: number;
	creatorId: number;
};

export type FriendRequestSummary = {
	id: number;
	user: SocialUser;
	direction: 'incoming' | 'outgoing';
};

/**
 * How the signed-in viewer stands in relation to another account.
 *
 * - `none`            no friend request exists between the two
 * - `friends`         a request was accepted, so they are friends
 * - `request-sent`    the viewer sent a request that is still pending
 * - `request-received` the other person sent a request that is still pending
 */
export type FriendRelation = 'none' | 'friends' | 'request-sent' | 'request-received';

/** A person returned by the people search, with the viewer's relation to them. */
export type UserSearchResult = {
	id: number;
	username: string | null;
	name: string | null;
	description: string | null;
	relation: FriendRelation;
	/**
	 * The id of the `FriendRequest` row behind the relation, when there is one.
	 * Accepting or declining a request needs this, and it is not the same
	 * number as the person's user id.
	 */
	requestId: number | null;
};

/**
 * A post as the feed needs it.
 *
 * The author fields are joined in from the user table rather than read from
 * the post row, because a post only stores the author's id. They are null
 * when the post points at an account that no longer exists.
 */
export type FeedPost = {
	id: number;
	userId: number;
	title: string;
	content: string | null;
	/** False when Supabase points at a user id that PostgreSQL does not have. */
	authorExists: boolean;
	authorName: string | null;
	authorUsername: string | null;
	/** Live like/dislike counts from the generic `Reaction` table. */
	likes: number;
	dislikes: number;
	/** Every comment on the post, replies included. */
	commentCount: number;
	/** The viewer's own reaction, if the page was loaded with a session. */
	viewerReaction: 'LIKE' | 'DISLIKE' | null;
};

/** A page of posts, with a flag for whether more exist beyond it. */
export type PostPage = {
	posts: FeedPost[];
	hasMore: boolean;
};
