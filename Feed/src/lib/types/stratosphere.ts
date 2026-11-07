/**
 * The community view inside the Stratosphere.
 *
 * The types are written down here, next to the load that fills them, so the
 * page and the header it renders agree on one shape. See `chat.ts` for why
 * they are not the generated route types.
 */

/** A community as the community page shows it, with its creator joined in. */
export type CommunityDetail = {
	id: number;
	name: string;
	description: string | null;
	creatorId: number;
	/**
	 * The display name of the creator, falling back through name and
	 * username. Null when the account behind the community is gone.
	 */
	creatorName: string | null;
	/** The creator's handle, when they have one. */
	creatorHandle: string | null;
	/** The live membership count, from the membership table. */
	memberCount: number;
	/** When the community was created, as an ISO timestamp. */
	createdAt: string;
};

/**
 * The three seats a community can hand out. `absolute` is the creator's
 * seat — one per community, the only one that decides anything. `partial`
 * watches the content and the reports. `view_only` looks in and may pin
 * its own posts.
 */
export type AdminMode = 'absolute' | 'partial' | 'view_only';

/** A community member as shown in the public roster. */
export type CommunityRosterMember = {
	userId: number;
	name: string | null;
	username: string | null;
	membershipRole: string;
	joinedAt: string;
	adminMode: AdminMode | null;
};

/** A post written inside a community, as the community feed lists it. */
export type CommunityFeedPost = {
	id: number;
	title: string;
	content: string | null;
	authorId: number;
	/**
	 * The display name of the author, falling back through name and
	 * username. Null when the post points at an account that is gone.
	 */
	authorName: string | null;
	/** The author's handle, when their account still exists. */
	authorHandle: string | null;
	/** When the post was written, as an ISO timestamp. */
	createdAt: string;
	/** Current community-post votes, used by the trending order. */
	likes: number;
	dislikes: number;
	viewerReaction: 'LIKE' | 'DISLIKE' | null;
	/**
	 * A super post. Null while the post stands like every other post;
	 * a timestamp once an admin pinned it. Pinned posts come first.
	 */
	pinnedAt: string | null;
};

/* ------------------------------------------------------------------------ *
 * The admin board
 *
 * The board loads one roster and the reports, so the admin holds one
 * screen with every decision on it. The types are written next to the
 * community page's ones, and they are filled by the board's load.
 * ------------------------------------------------------------------------ */

/** A person the roster of the board lists: member first, admin second. */
export type AdminBoardMember = {
	/** The member's user id, which every decision names. */
	userId: number;
	name: string | null;
	username: string | null;
	/** The membership role the member holds, such as `member` or `owner`. */
	membershipRole: string;
	/** When the member joined the community, as an ISO timestamp. */
	joinedAt: string;
	/** The admin seat the member holds, or null when they hold none. */
	adminMode: AdminMode | null;
};

/** A person waiting for the absolute admin to answer their join request. */
export type AdminBoardJoinRequest = {
	id: number;
	userId: number;
	name: string | null;
	username: string | null;
	/** A few words the requester attached, when they wrote any. */
	note: string | null;
	/** When the request was asked for, as an ISO timestamp. */
	requestedAt: string;
};

/** A report of a post, as the board lists it, with its post when it still exists. */
export type AdminBoardReport = {
	id: number;
	status: string;
	reason: string | null;
	/** When the report was filed, as an ISO timestamp. */
	createdAt: string;
	/** The who and when of a decision, when somebody has already made one. */
	resolvedAt: string | null;
	resolverName: string | null;
	/** The member who reported the post. */
	reporterName: string | null;
	/** The post held by the report, null once the post is gone. */
	postId: number | null;
	postTitle: string | null;
	postPreview: string | null;
	postAuthorId: number | null;
	postAuthorName: string | null;
	/** When the post was written, as an ISO timestamp or null. */
	postCreatedAt: string | null;
};

