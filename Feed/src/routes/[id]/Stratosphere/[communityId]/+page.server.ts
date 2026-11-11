import { and } from '@prisma/orm-postgres/orm-client';
import { error, fail, type ActionFailure } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getViewerId } from '$lib/server/session';
import { getUserNotifications } from '$lib/server/FetchNotifications';
import { connectDatabase, db } from '$lib/server/db';
import { displayNameFor } from '$lib/server/social';
import { getCommunityAdmin, canPinOwnPosts, isAdminMode } from '$lib/server/community-admin';
import { toggleReaction } from '$lib/server/AddLikeDislikeComment';
import { evaluateCommunityContent } from '$lib/server/laya-moderator';
import type {
	AdminMode,
	CommunityDetail,
	CommunityFeedPost,
	CommunityRosterMember
} from '$lib/types/stratosphere';

/** How many posts the page opens with, newest first with the pinned ahead. */
const INITIAL_POST_COUNT = 25;

/** How many recent members the public roster shows before a future paged view. */
const MEMBER_PREVIEW_COUNT = 50;

/** How much of a report reason a member may attach to their report. */
const REPORT_REASON_LIMIT = 200;

type ViewerFailure = ActionFailure<{ success: false; message: string }>;

/** The viewer, but only when somebody is signed in. */
function requireViewer(locals: App.Locals): number | ViewerFailure {
	const viewerId = getViewerId(locals);
	if (viewerId === null) {
		return fail(401, { success: false, message: 'Sign in to continue.' });
	}
	return viewerId;
}

/**
 * The community this page is about, or the failure result the action hands
 * back when the id is not usable or the community is gone.
 */
async function communityOf(params: { communityId: string }) {
	const communityId = Number(params.communityId);
	if (!Number.isInteger(communityId)) {
		return { failure: fail(400, { success: false, message: 'That community is not valid.' }) };
	}

	await connectDatabase();
	const community = await db.orm.public.Community.where({ id: communityId }).first();
	if (!community) {
		return { failure: fail(404, { success: false, message: 'That community no longer exists.' }) };
	}

	return { community };
}

/**
 * The page of one community inside the Stratosphere.
 *
 * Like the directory above it, a community is readable by guests. Guests get
 * the community and its posts and a sign-in link where the join button would
 * be; everything else they see is the same.
 *
 * Joining is a request here rather than a membership right away: the request
 * waits for the absolute admin, and the board answers it. Members carry the
 * report button on every post, and seat holders control their own posts.
 */
export const load: PageServerLoad = async ({ params, locals }) => {
	const viewerId = getViewerId(locals);

	// Both ids have to be integers, in the same way the routes above this one
	// validate theirs. A community that is not there is a 404 as well.
	if (!Number.isInteger(Number(params.id)) || !Number.isInteger(Number(params.communityId))) {
		error(404, 'Not found');
	}
	const communityId = Number(params.communityId);

	const notifications =
		viewerId === null
			? { notifications: [], unreadCount: 0 }
			: await getUserNotifications(viewerId);

	await connectDatabase();

	const [community, membership, seat] = await Promise.all([
		db.orm.public.Community.where({ id: communityId })
			.include('memberships', (members) => members.count())
			.include('creator', (creator) => creator.select('id', 'name', 'username'))
			.first(),
		viewerId === null
			? Promise.resolve(null)
			: db.orm.public.CommunityMembership.where((m) =>
					and(m.userId.eq(viewerId), m.communityId.eq(communityId))
				).first(),
		viewerId === null
			? Promise.resolve(null)
			: getCommunityAdmin(communityId, viewerId)
	]);

	if (!community) error(404, 'Not found');
	const isMember = membership !== null;

	// The request on record while the viewer waits at the gate. It rides with
	// the load so the header can turn the join button into its status.
	const pendingRequest =
		viewerId !== null && !isMember
			? await db.orm.public.CommunityJoinRequest.where((request) =>
					and(request.userId.eq(viewerId), request.communityId.eq(communityId))
				).first()
			: null;

	const [posts, membershipRows, adminRows] = await Promise.all([
		db.orm.public.CommunityPost.where((post) =>
			and(post.communityId.eq(communityId), post.moderationStatus.eq('approved'))
		)
			.include('author', (author) => author.select('id', 'name', 'username'))
			.orderBy((post) => post.createdAt.desc())
			.limit(INITIAL_POST_COUNT)
			.all(),
		db.orm.public.CommunityMembership.where((member) => member.communityId.eq(communityId))
			.include('user', (user) => user.select('id', 'name', 'username'))
			.orderBy((member) => member.createdAt.desc())
			.limit(MEMBER_PREVIEW_COUNT)
			.all(),
		db.orm.public.Admin.where((admin) => admin.communityId.eq(communityId))
			.select('userId', 'mode')
			.all()
	]);

	const postIds = posts.map((post) => post.id);
	const [likeRows, dislikeRows, viewerReactionRows] = await Promise.all([
		postIds.length
			? db.orm.public.Reaction.where((reaction) =>
					and(
						reaction.itemType.eq('community_post'),
						reaction.value.eq('LIKE'),
						reaction.itemId.in(postIds)
					)
				)
				.groupBy('itemId')
				.aggregate((aggregate) => ({ total: aggregate.count() }))
			: Promise.resolve([]),
		postIds.length
			? db.orm.public.Reaction.where((reaction) =>
					and(
						reaction.itemType.eq('community_post'),
						reaction.value.eq('DISLIKE'),
						reaction.itemId.in(postIds)
					)
				)
				.groupBy('itemId')
				.aggregate((aggregate) => ({ total: aggregate.count() }))
			: Promise.resolve([]),
		viewerId !== null && postIds.length
			? db.orm.public.Reaction.where((reaction) =>
					and(
						reaction.userId.eq(viewerId),
						reaction.itemType.eq('community_post'),
						reaction.itemId.in(postIds)
					)
				)
				.select('itemId', 'value')
				.all()
			: Promise.resolve([])
	]);
	const likesByPostId = new Map(likeRows.map((row) => [row.itemId, row.total]));
	const dislikesByPostId = new Map(dislikeRows.map((row) => [row.itemId, row.total]));
	const viewerReactionByPostId = new Map(
		viewerReactionRows.map((row) => [
			row.itemId,
			row.value === 'LIKE' || row.value === 'DISLIKE' ? row.value : null
		])
	);

	// The super posts go first, oldest pinned ahead of the others, and the
	// ordinary feed follows in the order it was written.
	const pinnedPosts = posts.filter((post) => post.pinnedAt !== null);
	const plainPosts = posts.filter((post) => post.pinnedAt === null);
	const orderedPosts = [...pinnedPosts, ...plainPosts];

	const feedPosts: CommunityFeedPost[] = orderedPosts.map((post) => ({
		id: post.id,
		title: post.title,
		content: post.content,
		authorId: post.authorId,
		authorName: post.author ? displayNameFor(post.author) : null,
		authorHandle: post.author?.username ?? null,
		createdAt: new Date(post.createdAt).toISOString(),
		likes: likesByPostId.get(post.id) ?? 0,
		dislikes: dislikesByPostId.get(post.id) ?? 0,
		viewerReaction: viewerReactionByPostId.get(post.id) ?? null,
		pinnedAt: post.pinnedAt ? new Date(post.pinnedAt).toISOString() : null
	}));
	const communityCommentRows = postIds.length
		? await db.orm.public.CommunityComment.where((comment) =>
				and(comment.communityPostId.in(postIds), comment.moderationStatus.eq('approved'))
			)
			.include('author', (author) => author.select('id', 'name', 'username'))
			.orderBy((comment) => comment.createdAt.asc())
			.limit(300)
			.all()
		: [];
	const commentsByPost = new Map<number, Array<{ id: number; content: string; authorName: string; parentId: number | null }>>();
	for (const comment of communityCommentRows) {
		const current = commentsByPost.get(comment.communityPostId) ?? [];
		current.push({
			id: comment.id,
			content: comment.content,
			authorName: comment.author ? displayNameFor(comment.author) : 'Community member',
			parentId: comment.parentId
		});
		commentsByPost.set(comment.communityPostId, current);
	}

	const adminModeByUser = new Map(adminRows.map((row) => [row.userId, String(row.mode)]));
	const members: CommunityRosterMember[] = membershipRows
		.map((membership) => {
			const adminMode = adminModeByUser.get(membership.userId);
			return {
				userId: membership.userId,
				name: membership.user ? displayNameFor(membership.user) : null,
				username: membership.user?.username ?? null,
				membershipRole: String(membership.role),
				joinedAt: new Date(membership.createdAt).toISOString(),
				adminMode: adminMode && isAdminMode(adminMode) ? (adminMode as AdminMode) : null
			};
		})
		.sort((a, b) => {
			if ((a.adminMode !== null) !== (b.adminMode !== null)) return a.adminMode ? -1 : 1;
			return b.joinedAt.localeCompare(a.joinedAt);
		});

	// What the viewer has already reported, so the report button folds into a
	// quiet mark when the work is done.
	const reportedPostIds =
		viewerId === null || posts.length === 0
			? []
			: (
					await db.orm.public.CommunityReport.where((report) =>
						and(report.reporterId.eq(viewerId), report.communityId.eq(communityId))
					).all()
				)
					.map((report) => report.communityPostId)
					.filter((postId): postId is number => typeof postId === 'number');

	// The counts the admin entry shows on its badge. Only seats ask for them,
	// so an outburst of queries never reaches a plain member.
	let adminPendingJoinRequests = 0;
	let adminOpenReports = 0;
	if (seat) {
		const [joinRequestRows, openReportRows] = await Promise.all([
			db.orm.public.CommunityJoinRequest.where((request) =>
				request.communityId.eq(communityId)
			).all(),
			db.orm.public.CommunityReport.where((report) =>
				and(report.communityId.eq(communityId), report.status.eq('open'))
			).all()
		]);
		adminPendingJoinRequests = joinRequestRows.length;
		adminOpenReports = openReportRows.length;
	}

	const detail: CommunityDetail = {
		id: community.id,
		name: community.name,
		description: community.description,
		creatorId: community.creatorId,
		creatorName: community.creator ? displayNameFor(community.creator) : null,
		creatorHandle: community.creator?.username ?? null,
		memberCount: community.memberships,
		createdAt: new Date(community.createdAt).toISOString()
	};

	// The board lives one address over, always under the same name as the
	// viewer: both ends of the working link match up with the session.
	const adminBoardHref =
		seat && viewerId !== null
			? `/${viewerId}/Stratosphere/${community.id}/AdminDashboard/${viewerId}`
			: null;

	return {
		isGuest: viewerId === null,
		userId: viewerId === null ? null : String(viewerId),
		// The id in the URL, used to build Stratosphere links while browsing as
		// a guest.
		spaceId: params.id,
		notifications: notifications.notifications,
		unreadCount: notifications.unreadCount,
		community: detail,
		members,
		// The role the viewer holds in this community, or null when they are
		// not a member (or the viewer is a guest).
		viewerRole: membership ? String(membership.role) : null,
		// The seat the viewer holds on the board, when the community gave one.
		viewerAdminMode: seat ? seat.mode : null,
		adminBoardHref,
		adminPendingJoinRequests,
		adminOpenReports,
		hasPendingJoinRequest: pendingRequest !== null,
		// The posts the viewer has already reported, so the button shows the
		// state instead of repeating it.
		reportedPostIds,
		posts: feedPosts.map((post) => ({ ...post, comments: commentsByPost.get(post.id) ?? [] }))
	};
};

export const actions: Actions = {
	addCommunityComment: async ({ params, request, locals }) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== 'number') return viewerId;
		const lookup = await communityOf(params);
		if ('failure' in lookup) return lookup.failure;
		const form = await request.formData();
		const postId = Number(form.get('postId'));
		const parentIdValue = String(form.get('parentId') ?? '').trim();
		const parentId = parentIdValue ? Number(parentIdValue) : null;
		const content = String(form.get('content') ?? '').trim();
		if (!Number.isInteger(postId) || postId <= 0 || (parentId !== null && (!Number.isInteger(parentId) || parentId <= 0))) {
			return fail(400, { success: false, message: 'That post or reply is not valid.' });
		}
		if (!content || content.length > 2000) {
			return fail(400, { success: false, message: 'Comments must contain between 1 and 2,000 characters.' });
		}
		const communityId = lookup.community.id;
		const [membership, seat, post] = await Promise.all([
			db.orm.public.CommunityMembership.where((row) => and(row.userId.eq(viewerId), row.communityId.eq(communityId))).first(),
			getCommunityAdmin(communityId, viewerId),
			db.orm.public.CommunityPost.where((row) => and(row.id.eq(postId), row.communityId.eq(communityId), row.moderationStatus.eq('approved'))).first()
		]);
		if (!membership && !seat) return fail(403, { success: false, message: 'Only community members can comment.' });
		if (!post) return fail(404, { success: false, message: 'That post is no longer available.' });
		if (parentId !== null) {
			const parent = await db.orm.public.CommunityComment.where((row) => and(row.id.eq(parentId), row.communityPostId.eq(postId), row.moderationStatus.eq('approved'))).first();
			if (!parent) return fail(404, { success: false, message: 'That comment is no longer available.' });
		}
		const policy = await db.orm.public.CommunityModerationPolicy.where({ communityId }).first();
		const requiresReview = policy?.enabled === true;
		try {
			const comment = await db.orm.public.CommunityComment.create({
				content, communityPostId: postId, authorId: viewerId, parentId,
				moderationStatus: requiresReview ? 'pending' : 'approved'
			});
			if (requiresReview) {
				try {
					const result = await evaluateCommunityContent({
						title: post.title,
						content,
						rules: policy.rulesText.trim() || 'No additional community-specific guidelines.'
					});
					await db.orm.public.CommunityComment.where({ id: comment.id }).update({
						moderationLabel: result.flags.join(',') || 'none',
						moderationConfidence: result.confidence,
						moderationModelVersion: result.modelVersion,
						moderationEvaluatedAt: new Date().toISOString()
					});
				} catch (cause) {
					console.error('Laya moderation failed; comment remains pending review:', cause);
				}
			}
			return { success: true, status: requiresReview ? 'pending' : 'approved' };
		} catch (cause) {
			console.error('Could not save community comment:', cause);
			return fail(500, { success: false, message: 'Could not save your comment.' });
		}
	},

	/**
	 * Asking to join.
	 *
	 * The action keeps the `joinCommunity` name the buttons already point
	 * at, but what it makes is a request: it waits on the absolute admin,
	 * and the membership only arrives when that request is answered.
	 */
	joinCommunity: async ({ params, request, locals }) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== 'number') return viewerId;

		const lookup = await communityOf(params);
		if ('failure' in lookup) return lookup.failure;

		const membership = await db.orm.public.CommunityMembership.where((m) =>
			and(m.userId.eq(viewerId), m.communityId.eq(lookup.community.id))
		).first();
		if (membership) {
			return { success: true, status: 'member' as const };
		}

		const existingRequest = await db.orm.public.CommunityJoinRequest.where((row) =>
			and(row.userId.eq(viewerId), row.communityId.eq(lookup.community.id))
		).first();
		if (existingRequest) {
			return {
				success: true,
				status: 'requested' as const,
				message: 'Your request is already waiting.'
			};
		}

		const formData = await request.formData();
		const note = String(formData.get('note') ?? '').trim();
		if (note.length > 280) {
			return fail(400, {
				success: false,
				message: 'Keep the note under 280 characters.'
			});
		}

		try {
			await db.orm.public.CommunityJoinRequest.create({
				userId: viewerId,
				communityId: lookup.community.id,
				note: note || null
			});
		} catch (cause) {
			console.error('Failed to ask to join:', cause);
			return fail(500, { success: false, message: 'Could not send the request.' });
		}

		return {
			success: true,
			status: 'requested' as const,
			message: 'Request sent. It waits for the absolute admin.'
		};
	},

	/** Taking a join request back, straight off the queue, no answer needed. */
	cancelJoinRequest: async ({ params, locals }) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== 'number') return viewerId;

		const lookup = await communityOf(params);
		if ('failure' in lookup) return lookup.failure;

		await db.orm.public.CommunityJoinRequest.where((row) =>
			and(row.userId.eq(viewerId), row.communityId.eq(lookup.community.id))
		).delete();

		return { success: true };
	},

	leaveCommunity: async ({ params, locals }) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== 'number') return viewerId;

		const lookup = await communityOf(params);
		if ('failure' in lookup) return lookup.failure;

		// The person who made the community is not allowed to walk away from
		// it; it has to have somebody in it.
		if (lookup.community.creatorId === viewerId) {
			return fail(400, {
				success: false,
				message: 'Community owners cannot leave their own community.'
			});
		}

		// Leaving takes the membership and wipes any stale request on the way
		// out, so a person who left can ask again without a rerun.
		await db.transaction(async (tx) => {
			await tx.orm.public.CommunityMembership.where((m) =>
				and(m.userId.eq(viewerId), m.communityId.eq(lookup.community.id))
			).delete();

			await tx.orm.public.CommunityJoinRequest.where((row) =>
				and(row.userId.eq(viewerId), row.communityId.eq(lookup.community.id))
			).delete();
		});

		return { success: true, communityId: lookup.community.id };
	},

	/** Only current members and community admins may vote on community posts. */
	reactToPost: async ({ params, request, locals }) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== 'number') return viewerId;

		const lookup = await communityOf(params);
		if ('failure' in lookup) return lookup.failure;

		const formData = await request.formData();
		const postId = Number(formData.get('postId'));
		const value = String(formData.get('value') ?? '');
		if (!Number.isInteger(postId) || postId <= 0) {
			return fail(400, { success: false, message: 'That post is not valid.' });
		}
		if (value !== 'LIKE' && value !== 'DISLIKE') {
			return fail(400, { success: false, message: 'That vote is not valid.' });
		}

		const post = await db.orm.public.CommunityPost.where((row) =>
			and(
				row.id.eq(postId),
				row.communityId.eq(lookup.community.id),
				row.moderationStatus.eq('approved')
			)
		).first();
		if (!post) return fail(404, { success: false, message: 'That post is no longer there.' });

		const [membership, seat] = await Promise.all([
			db.orm.public.CommunityMembership.where((row) =>
				and(row.userId.eq(viewerId), row.communityId.eq(lookup.community.id))
			).first(),
			getCommunityAdmin(lookup.community.id, viewerId)
		]);
		if (!membership && !seat) {
			return fail(403, { success: false, message: 'Only community members can vote.' });
		}

		try {
			await toggleReaction(
				{ itemId: post.id, itemType: 'community_post', userId: viewerId },
				value
			);
		} catch (cause) {
			console.error('Failed to save a community post vote:', cause);
			return fail(500, { success: false, message: 'Could not save your vote.' });
		}

		return { success: true, postId: post.id };
	},

	/** A member hands a post to the admins, with a word or two about it. */
	reportPost: async ({ params, request, locals }) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== 'number') return viewerId;

		const lookup = await communityOf(params);
		if ('failure' in lookup) return lookup.failure;
		const communityId = lookup.community.id;

		const formData = await request.formData();
		const postId = Number(formData.get('postId'));
		const reason = String(formData.get('reason') ?? '').trim();
		if (!Number.isInteger(postId)) {
			return fail(400, { success: false, message: 'That post is not valid.' });
		}
		if (reason.length > REPORT_REASON_LIMIT) {
			return fail(400, {
				success: false,
				message: `Keep the reason under ${REPORT_REASON_LIMIT} characters.`
			});
		}

		await connectDatabase();
		const post = await db.orm.public.CommunityPost.where((row) =>
			and(
				row.id.eq(postId),
				row.communityId.eq(communityId),
				row.moderationStatus.eq('approved')
			)
		).first();
		if (!post) {
			return fail(404, { success: false, message: 'That post is no longer there.' });
		}

		// Members report, and so do the admins. Any other pass is a no.
		const [membership, seat] = await Promise.all([
			db.orm.public.CommunityMembership.where((row) =>
				and(row.userId.eq(viewerId), row.communityId.eq(communityId))
			).first(),
			getCommunityAdmin(communityId, viewerId)
		]);
		if (!membership && !seat) {
			return fail(403, { success: false, message: 'Only members report posts here.' });
		}

		// One report per person per post — the pair is unique at the table.
		const existing = await db.orm.public.CommunityReport.where((row) =>
			and(row.reporterId.eq(viewerId), row.communityPostId.eq(postId))
		).first();
		if (existing) {
			return fail(400, { success: false, message: 'You have already reported this post.' });
		}

		try {
			await db.orm.public.CommunityReport.create({
				reporterId: viewerId,
				communityId,
				communityPostId: postId,
				reason: reason || null,
				status: 'open'
			});
		} catch (cause) {
			console.error('Failed to file a report:', cause);
			return fail(500, { success: false, message: 'Could not report the post.' });
		}

		return { success: true, communityPostId: postId };
	},

	/**
	 * Pinning a post as a super post.
	 *
	 * The seat decides: a view-only admin's own writing or the absolute
	 * admin's own writing. Nothing pins somebody else's post.
	 */
	pinPost: async ({ params, request, locals }) => {
		return pinAction(params, request, locals, true);
	},

	/** Taking the pin back off a post the viewer holds. */
	unpinPost: async ({ params, request, locals }) => {
		return pinAction(params, request, locals, false);
	}
};

/**
 * The one move behind pinning and unpinning.
 *
 * Both turn on the same three checks — the seat may pin, the post belongs
 * to this community, and the viewer wrote it — and differ only in the
 * timestamp they leave behind.
 */
async function pinAction(
	params: { communityId: string },
	request: Request,
	locals: App.Locals,
	pinning: boolean
) {
	const viewerId = requireViewer(locals);
	if (typeof viewerId !== 'number') return viewerId;

	const lookup = await communityOf(params);
	if ('failure' in lookup) return lookup.failure;

	const seat = await getCommunityAdmin(lookup.community.id, viewerId);
	if (!seat || !canPinOwnPosts(seat.mode)) {
		return fail(403, {
			success: false,
			message: 'Only the absolute or a view-only admin pins posts.'
		});
	}

	const formData = await request.formData();
	const postId = Number(formData.get('postId'));
	if (!Number.isInteger(postId)) {
		return fail(400, { success: false, message: 'That post is not valid.' });
	}

	const post = await db.orm.public.CommunityPost.where((row) =>
		and(
			row.id.eq(postId),
			row.communityId.eq(lookup.community.id),
			row.moderationStatus.eq('approved')
		)
	).first();
	if (!post) {
		return fail(404, { success: false, message: 'That post is no longer there.' });
	}
	if (post.authorId !== viewerId) {
		return fail(403, { success: false, message: 'Only your own posts can be pinned.' });
	}

	await db.orm.public.CommunityPost.where({ id: postId }).update({
		pinnedAt: pinning ? new Date().toISOString() : null
	});

	return { success: true, communityPostId: postId, pinned: pinning };
}
