import { and } from '@prisma/orm-postgres/orm-client';
import { error, fail, type ActionFailure } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getViewerId } from '$lib/server/session';
import { getUserNotifications } from '$lib/server/FetchNotifications';
import { connectDatabase, db } from '$lib/server/db';
import { displayNameFor } from '$lib/server/social';
import {
	getCommunityAdmin,
	isAdminMode,
	canDecideJoinRequests,
	canKickMembers,
	canAssignAdmins,
	canResolveReports,
	canViewReports
} from '$lib/server/community-admin';
import type {
	AdminBoardJoinRequest,
	AdminBoardMember,
	AdminBoardReport,
	AdminMode
} from '$lib/types/stratosphere';

/**
 * The board the admins of a community work from.
 *
 * The deepest parameter names the acting admin: their user id, matched
 * against the session exactly like the `[id]` routes check theirs. A guest,
 * a URL naming somebody else, or a signed-in member without a seat at all
 * is a 404 — the board is not on the map for anybody else.
 *
 * The three seats the board serves:
 *
 *  - `absolute`  — everything on the board: joins, kicks, seats, reports.
 *  - `partial`   — watches the requests, the roster and the reports, and
 *                  decides nothing.
 *  - `view_only` — sees the roster and nothing else.
 */

/** How much of a reported post the board shows before the title stops. */
const POST_PREVIEW_LENGTH = 220;

/** The powers of the seat in front of the form. */
type PendingDecision = {
	viewerId: number;
	communityId: number;
	seat: { mode: AdminMode };
};

type SeatFailure = ActionFailure<{ success: false; message: string }>;

/**
 * The seat behind a board action.
 *
 * The board route holds the seat in its URL, so every action repeats the
 * same three checks the load makes: the actor is signed in, the URL names
 * them, and the community still stands with their seat in it.
 */
async function seatOf(
	params: { communityId: string; AdminId: string },
	locals: App.Locals
): Promise<{ failure: SeatFailure } | PendingDecision> {
	const viewerId = getViewerId(locals);
	if (viewerId === null) {
		return { failure: fail(404, { success: false, message: 'Not found' }) };
	}

	const communityId = Number(params.communityId);
	const adminId = Number(params.AdminId);
	if (
		!Number.isInteger(communityId) ||
		!Number.isInteger(adminId) ||
		adminId !== viewerId
	) {
		return { failure: fail(404, { success: false, message: 'Not found' }) };
	}

	await connectDatabase();
	const community = await db.orm.public.Community.where({ id: communityId }).first();
	if (!community) {
		return { failure: fail(404, { success: false, message: 'That community no longer exists.' }) };
	}

	const seat = await getCommunityAdmin(communityId, viewerId);
	if (!seat) {
		return { failure: fail(404, { success: false, message: 'Not found' }) };
	}

	return { viewerId, communityId, seat };
}

/** The comment on every decision that does not happen in front of the form. */
function deny(message: string) {
	return fail(403, { success: false, message });
}

async function decideModerationPost(
	params: { communityId: string; AdminId: string },
	request: Request,
	locals: App.Locals,
	status: 'approved' | 'rejected'
) {
	const seat = await seatOf(params, locals);
	if ('failure' in seat) return seat.failure;
	if (!canResolveReports(seat.seat.mode)) {
		return deny('Only the absolute admin reviews community posts.');
	}

	const postId = Number((await request.formData()).get('communityPostId'));
	if (!Number.isInteger(postId) || postId <= 0) {
		return fail(400, { success: false, message: 'That post is not valid.' });
	}

	const post = await db.orm.public.CommunityPost.where((row) =>
		and(
			row.id.eq(postId),
			row.communityId.eq(seat.communityId),
			row.moderationStatus.eq('pending')
		)
	).first();
	if (!post) return fail(404, { success: false, message: 'That post is no longer waiting for review.' });

	try {
		await db.orm.public.CommunityPost.where({ id: post.id }).update({
			moderationStatus: status,
			moderationReviewedById: seat.viewerId,
			moderationReviewedAt: new Date().toISOString()
		});
	} catch (cause) {
		console.error('Failed to save community post review:', cause);
		return fail(500, { success: false, message: 'Could not save the post decision.' });
	}

	return { success: true, status };
}

async function decideModerationComment(
	params: { communityId: string; AdminId: string },
	request: Request,
	locals: App.Locals,
	status: 'approved' | 'rejected'
) {
	const seat = await seatOf(params, locals);
	if ('failure' in seat) return seat.failure;
	if (!canResolveReports(seat.seat.mode)) return deny('Only the absolute admin reviews community comments.');
	const commentId = Number((await request.formData()).get('communityCommentId'));
	if (!Number.isInteger(commentId) || commentId <= 0) return fail(400, { success: false, message: 'That comment is not valid.' });
	const comment = await db.orm.public.CommunityComment.where((row) =>
		and(row.id.eq(commentId), row.moderationStatus.eq('pending'))
	).include('post', (post) => post.select('communityId')).first();
	if (!comment || comment.post?.communityId !== seat.communityId) {
		return fail(404, { success: false, message: 'That comment is no longer waiting for review.' });
	}
	try {
		await db.orm.public.CommunityComment.where({ id: commentId }).update({
			moderationStatus: status,
			moderationReviewedById: seat.viewerId,
			moderationReviewedAt: new Date().toISOString()
		});
	} catch (cause) {
		console.error('Failed to save community comment review:', cause);
		return fail(500, { success: false, message: 'Could not save the comment decision.' });
	}
	return { success: true, status };
}

export const load: PageServerLoad = async ({ params, locals }) => {
	const viewerId = getViewerId(locals);
	if (viewerId === null) error(404, 'Not found');

	const communityId = Number(params.communityId);
	const adminId = Number(params.AdminId);
	if (
		!Number.isInteger(Number(params.id)) ||
		!Number.isInteger(communityId) ||
		!Number.isInteger(adminId) ||
		adminId !== viewerId
	) {
		error(404, 'Not found');
	}

	const notifications = await getUserNotifications(viewerId);
	await connectDatabase();

	const community = await db.orm.public.Community.where({ id: communityId }).first();
	const seat = await getCommunityAdmin(communityId, viewerId);
	if (!community || !seat) error(404, 'Not found');

	// One parallel sweep brings the whole board up: the roster, the seats,
	// the join requests still waiting and the reports, newest first.
	const [memberships, seats, joinRequestRows, reportRows] = await Promise.all([
		db.orm.public.CommunityMembership.where((member) => member.communityId.eq(communityId))
			.include('user', (user) => user.select('id', 'name', 'username'))
			.orderBy((member) => member.createdAt.desc())
			.all(),
		db.orm.public.Admin.where((row) => row.communityId.eq(communityId)).all(),
		db.orm.public.CommunityJoinRequest.where((request) => request.communityId.eq(communityId))
			.include('user', (user) => user.select('id', 'name', 'username'))
			.orderBy((request) => request.createdAt.desc())
			.all(),
		db.orm.public.CommunityReport.where((report) => report.communityId.eq(communityId))
			.include('post', (post) => post.select('id', 'title', 'content', 'authorId', 'createdAt'))
			.include('reporter', (reporter) => reporter.select('id', 'name', 'username'))
			.include('resolvedBy', (resolver) => resolver.select('id', 'name', 'username'))
			.orderBy((report) => report.id.desc())
			.all()
	]);
	const moderationPolicy = await db.orm.public.CommunityModerationPolicy.where({
		communityId
	}).first();
	const pendingModerationRows = canViewReports(seat.mode)
		? await db.orm.public.CommunityPost.where((post) =>
				and(post.communityId.eq(communityId), post.moderationStatus.eq('pending'))
			)
				.include('author', (author) => author.select('id', 'name', 'username'))
				.orderBy((post) => post.createdAt.asc())
				.limit(50)
				.all()
		: [];
	const communityPostIdsForComments = canViewReports(seat.mode)
		? (await db.orm.public.CommunityPost.where((post) => post.communityId.eq(communityId)).select('id').all()).map((post) => post.id)
		: [];
	const pendingModerationCommentRows = communityPostIdsForComments.length
		? await db.orm.public.CommunityComment.where((comment) =>
				and(comment.communityPostId.in(communityPostIdsForComments), comment.moderationStatus.eq('pending'))
			)
			.include('author', (author) => author.select('id', 'name', 'username'))
			.include('post', (post) => post.select('id', 'title'))
			.orderBy((comment) => comment.createdAt.asc())
			.limit(50)
			.all()
		: [];

	// Reports on posts that drew more than one report carry their author only
	// through the post; the post's author is joined here once per post id.
	const postAuthors =
		reportRows.length === 0
			? new Map()
			: new Map(
					(
						await db.orm.public.User.where((user) =>
							user.id.in(
								reportRows
									.map((report) => report.post?.authorId)
									.filter((authorId): authorId is number => typeof authorId === 'number')
							)
						)
							.select('id', 'name', 'username')
							.all()
					).map((user) => [user.id, user])
				);

	const seatByUser = new Map(seats.map((row) => [row.userId, String(row.mode)]));

	const members: AdminBoardMember[] = memberships
		.map((membership) => {
			const mode = seatByUser.get(membership.userId);
			return {
				userId: membership.userId,
				name: membership.user ? displayNameFor(membership.user) : null,
				username: membership.user?.username ?? null,
				membershipRole: String(membership.role),
				joinedAt: new Date(membership.createdAt).toISOString(),
				adminMode: mode && isAdminMode(mode) ? mode : null
			};
		})
		// The absolute seat owns the board, so the roster puts the seats first
		// and the oldest members ahead of the newest inside both halves.
		.sort((a, b) => {
			if ((a.adminMode !== null) !== (b.adminMode !== null)) return a.adminMode !== null ? -1 : 1;
			return b.joinedAt.localeCompare(a.joinedAt);
		});

	const joinRequests: AdminBoardJoinRequest[] = joinRequestRows.map((request) => ({
		id: request.id,
		userId: request.userId,
		name: request.user ? displayNameFor(request.user) : null,
		username: request.user?.username ?? null,
		note: request.note,
		requestedAt: new Date(request.createdAt).toISOString()
	}));

	const reports: AdminBoardReport[] = reportRows.map((report) => {
		const post = report.post;
		const author = post ? postAuthors.get(post.authorId) : undefined;

		return {
			id: report.id,
			status: String(report.status),
			reason: report.reason,
			createdAt: new Date(report.createdAt).toISOString(),
			resolvedAt: report.resolvedAt ? new Date(report.resolvedAt).toISOString() : null,
			resolverName: report.resolvedBy ? displayNameFor(report.resolvedBy) : null,
			reporterName: report.reporter ? displayNameFor(report.reporter) : null,
			postId: post?.id ?? null,
			postTitle: post?.title ?? null,
			postPreview: post?.content ? post.content.slice(0, POST_PREVIEW_LENGTH) : null,
			postAuthorId: post?.authorId ?? null,
			postAuthorName: author ? displayNameFor(author) : null,
			postCreatedAt: post ? new Date(post.createdAt).toISOString() : null
		};
	});

	return {
		spaceId: params.id,
		userId: String(viewerId),
		// The board answers to the session, so it never renders as a guest page
		// and the shared header keeps its sign-in shape.
		isGuest: false,
		notifications: notifications.notifications,
		unreadCount: notifications.unreadCount,
		community: {
			id: community.id,
			name: community.name,
			description: community.description,
			creatorId: community.creatorId,
			creatorName: null,
			creatorHandle: null,
			memberCount: memberships.length,
			createdAt: new Date(community.createdAt).toISOString()
		},
		// The seat the viewer works from, and which board sections it opens.
		viewerMode: seat.mode,
		mayDecide: canDecideJoinRequests(seat.mode),
		mayKick: canKickMembers(seat.mode),
		mayAssign: canAssignAdmins(seat.mode),
		mayConfigureModerationPolicy: canAssignAdmins(seat.mode),
		mayResolve: canResolveReports(seat.mode),
		mayViewReports: canViewReports(seat.mode),
		members,
		joinRequests,
		reports,
		moderationPolicy: moderationPolicy
			? {
					enabled: moderationPolicy.enabled,
					mode: moderationPolicy.mode,
					rulesText: moderationPolicy.rulesText
				}
			: { enabled: false, mode: 'review', rulesText: '' },
		pendingModerationPosts: pendingModerationRows.map((post) => ({
			id: post.id,
			title: post.title,
			content: post.content,
			authorName: post.author ? displayNameFor(post.author) : 'Community member',
			createdAt: new Date(post.createdAt).toISOString(),
			moderationLabel: post.moderationLabel,
			moderationConfidence: post.moderationConfidence,
			moderationModelVersion: post.moderationModelVersion
		})),
		pendingModerationComments: pendingModerationCommentRows.map((comment) => ({
				id: comment.id,
				content: comment.content,
				postId: comment.communityPostId,
				postTitle: comment.post?.title ?? 'Community post',
				authorName: comment.author ? displayNameFor(comment.author) : 'Community member',
				createdAt: new Date(comment.createdAt).toISOString(),
				moderationLabel: comment.moderationLabel,
				moderationConfidence: comment.moderationConfidence,
				moderationModelVersion: comment.moderationModelVersion
			}))
	};
};

export const actions: Actions = {
	approveModerationPost: async ({ params, request, locals }) =>
		decideModerationPost(params, request, locals, 'approved'),

	rejectModerationPost: async ({ params, request, locals }) =>
		decideModerationPost(params, request, locals, 'rejected'),

	approveModerationComment: async ({ params, request, locals }) =>
		decideModerationComment(params, request, locals, 'approved'),

	rejectModerationComment: async ({ params, request, locals }) =>
		decideModerationComment(params, request, locals, 'rejected'),

	/** The absolute admin answers a join request, and the person walks in. */
	acceptJoinRequest: async ({ params, request, locals }) => {
		const seat = await seatOf(params, locals);
		if ('failure' in seat) return seat.failure;
		if (!canDecideJoinRequests(seat.seat.mode)) {
			return deny('Only the absolute admin accepts people in.');
		}

		const formData = await request.formData();
		const requestId = Number(formData.get('requestId'));
		if (!Number.isInteger(requestId)) {
			return fail(400, { success: false, message: 'That request is not valid.' });
		}

		await connectDatabase();
		const joinRequest = await db.orm.public.CommunityJoinRequest.where((row) =>
			and(row.id.eq(requestId), row.communityId.eq(seat.communityId))
		).first();
		if (!joinRequest) {
			return fail(404, { success: false, message: 'That request is already answered.' });
		}

		try {
			await db.transaction(async (tx) => {
				// The membership is the whole point: the request row is the
				// ticket and the membership is what remains after it is torn.
				const existing = await tx.orm.public.CommunityMembership.where((row) =>
					and(row.userId.eq(joinRequest.userId), row.communityId.eq(seat.communityId))
				).first();

				if (!existing) {
					await tx.orm.public.CommunityMembership.create({
						userId: joinRequest.userId,
						communityId: seat.communityId,
						role: 'member'
					});
				}

				await tx.orm.public.CommunityJoinRequest.where({ id: joinRequest.id }).delete();
			});
		} catch (cause) {
			console.error('Failed to accept a join request:', cause);
			return fail(500, { success: false, message: 'Could not accept the request.' });
		}

		return { success: true };
	},

	/** The absolute admin declines a join request, and the row goes away. */
	declineJoinRequest: async ({ params, request, locals }) => {
		const seat = await seatOf(params, locals);
		if ('failure' in seat) return seat.failure;
		if (!canDecideJoinRequests(seat.seat.mode)) {
			return deny('Only the absolute admin answers requests.');
		}

		const formData = await request.formData();
		const requestId = Number(formData.get('requestId'));
		if (!Number.isInteger(requestId)) {
			return fail(400, { success: false, message: 'That request is not valid.' });
		}

		await connectDatabase();
		await db.orm.public.CommunityJoinRequest.where((row) =>
			and(row.id.eq(requestId), row.communityId.eq(seat.communityId))
		).delete();

		return { success: true };
	},

	/** The absolute admin removes a member, and any seat the member held. */
	kickMember: async ({ params, request, locals }) => {
		const seat = await seatOf(params, locals);
		if ('failure' in seat) return seat.failure;
		if (!canKickMembers(seat.seat.mode)) {
			return deny('Only the absolute admin kicks people out.');
		}

		const formData = await request.formData();
		const targetId = Number(formData.get('userId'));
		if (!Number.isInteger(targetId)) {
			return fail(400, { success: false, message: 'That member is not valid.' });
		}

		await connectDatabase();
		const community = await db.orm.public.Community.where({ id: seat.communityId }).first();
		if (!community) {
			return fail(404, { success: false, message: 'That community no longer exists.' });
		}
		if (community.creatorId === targetId) {
			return fail(400, {
				success: false,
				message: 'The creator of the community cannot be kicked.'
			});
		}
		if (targetId === seat.viewerId) {
			return fail(400, { success: false, message: 'You cannot kick yourself out.' });
		}

		try {
			await db.transaction(async (tx) => {
				// A kicked member loses their seat with their membership, so a
				// former admin walks out whole.
				await tx.orm.public.Admin.where((row) =>
					and(row.userId.eq(targetId), row.communityId.eq(seat.communityId))
				).delete();

				await tx.orm.public.CommunityMembership.where((row) =>
					and(row.userId.eq(targetId), row.communityId.eq(seat.communityId))
				).delete();
			});
		} catch (cause) {
			console.error('Failed to kick a member:', cause);
			return fail(500, { success: false, message: 'Could not kick the member.' });
		}

		return { success: true };
	},

	/** The absolute admin names a member partial or view-only admin. */
	assignAdmin: async ({ params, request, locals }) => {
		const seat = await seatOf(params, locals);
		if ('failure' in seat) return seat.failure;
		if (!canAssignAdmins(seat.seat.mode)) {
			return deny('Only the absolute admin hands out seats.');
		}

		const formData = await request.formData();
		const targetId = Number(formData.get('userId'));
		const mode = String(formData.get('mode') ?? '');
		if (!Number.isInteger(targetId)) {
			return fail(400, { success: false, message: 'That member is not valid.' });
		}
		if (mode !== 'partial' && mode !== 'view_only') {
			return fail(400, {
				success: false,
				message: 'Seats are handed out as partial or view-only.'
			});
		}

		await connectDatabase();
		const community = await db.orm.public.Community.where({ id: seat.communityId }).first();
		if (!community) {
			return fail(404, { success: false, message: 'That community no longer exists.' });
		}
		if (community.creatorId === targetId) {
			return fail(400, {
				success: false,
				message: 'The creator already holds the absolute seat.'
			});
		}

		const membership = await db.orm.public.CommunityMembership.where((row) =>
			and(row.userId.eq(targetId), row.communityId.eq(seat.communityId))
		).first();
		if (!membership) {
			return fail(400, {
				success: false,
				message: 'Only a member of the community can be made an admin.'
			});
		}

		const existing = await db.orm.public.Admin.where((row) =>
			and(row.userId.eq(targetId), row.communityId.eq(seat.communityId))
		).first();
		if (existing && String(existing.mode) === 'absolute') {
			return fail(400, { success: false, message: 'The absolute seat cannot be changed.' });
		}

		try {
			if (existing) {
				await db.orm.public.Admin.where({ id: existing.id }).update({ mode });
			} else {
				await db.orm.public.Admin.create({
					userId: targetId,
					communityId: seat.communityId,
					mode
				});
			}
		} catch (cause) {
			console.error('Failed to hand out an admin seat:', cause);
			return fail(500, { success: false, message: 'Could not hand out the seat.' });
		}

		return { success: true };
	},

	/** The absolute admin takes a seat away, the absolute one excepted. */
	revokeAdmin: async ({ params, request, locals }) => {
		const seat = await seatOf(params, locals);
		if ('failure' in seat) return seat.failure;
		if (!canAssignAdmins(seat.seat.mode)) {
			return deny('Only the absolute admin takes seats back.');
		}

		const formData = await request.formData();
		const targetId = Number(formData.get('userId'));
		if (!Number.isInteger(targetId)) {
			return fail(400, { success: false, message: 'That admin is not valid.' });
		}

		await connectDatabase();
		const community = await db.orm.public.Community.where({ id: seat.communityId }).first();
		if (!community) {
			return fail(404, { success: false, message: 'That community no longer exists.' });
		}
		if (community.creatorId === targetId) {
			return fail(400, {
				success: false,
				message: 'The absolute seat comes with the community.'
			});
		}

		await db.orm.public.Admin.where((row) =>
			and(row.userId.eq(targetId), row.communityId.eq(seat.communityId))
		).delete();

		return { success: true };
	},

	saveModerationPolicy: async ({ params, request, locals }) => {
		const seat = await seatOf(params, locals);
		if ('failure' in seat) return seat.failure;
		if (!canAssignAdmins(seat.seat.mode)) {
			return deny('Only the absolute admin changes moderation settings.');
		}

		const formData = await request.formData();
		const enabled = formData.get('enabled') === 'on';
		const mode = 'review';
		const rulesText = String(formData.get('rulesText') ?? '').trim();

		if (rulesText.length > 4000) {
			return fail(400, { success: false, message: 'Keep community rules under 4,000 characters.' });
		}
		if (enabled && !rulesText) {
			return fail(400, { success: false, message: 'Add community rules before enabling AI review.' });
		}

		try {
			const existing = await db.orm.public.CommunityModerationPolicy.where({
				communityId: seat.communityId
			}).first();
			const values = { enabled, mode, rulesText };

			if (existing) {
				await db.orm.public.CommunityModerationPolicy.where({ id: existing.id }).update(values);
			} else {
				await db.orm.public.CommunityModerationPolicy.create({
					communityId: seat.communityId,
					...values
				});
			}
		} catch (cause) {
			console.error('Failed to save community moderation policy:', cause);
			return fail(500, { success: false, message: 'Could not save the moderation policy.' });
		}

		return { success: true, message: 'Moderation policy saved.' };
	},

	/** The absolute admin clears a report, and the post stays. */
	dismissReport: async ({ params, request, locals }) => {
		const seat = await seatOf(params, locals);
		if ('failure' in seat) return seat.failure;
		if (!canResolveReports(seat.seat.mode)) {
			return deny('Only the absolute admin acts on reports.');
		}

		const formData = await request.formData();
		const reportId = Number(formData.get('reportId'));
		if (!Number.isInteger(reportId)) {
			return fail(400, { success: false, message: 'That report is not valid.' });
		}

		await connectDatabase();
		const report = await db.orm.public.CommunityReport.where((row) =>
			and(row.id.eq(reportId), row.communityId.eq(seat.communityId))
		).first();
		if (!report) {
			return fail(404, { success: false, message: 'That report is no longer there.' });
		}

		await db.orm.public.CommunityReport.where({ id: report.id }).update({
			status: 'dismissed',
			resolvedById: seat.viewerId,
			resolvedAt: new Date().toISOString()
		});

		return { success: true };
	},

	/**
	 * The absolute admin finds a post dangerous, and it goes away.
	 *
	 * Every open report on the same post is marked removed with the decision,
	 * so the board never shows an open report on a post that is no longer
	 * there.
	 */
	removePost: async ({ params, request, locals }) => {
		const seat = await seatOf(params, locals);
		if ('failure' in seat) return seat.failure;
		if (!canResolveReports(seat.seat.mode)) {
			return deny('Only the absolute admin deletes posts.');
		}

		const formData = await request.formData();
		const reportId = Number(formData.get('reportId'));
		if (!Number.isInteger(reportId)) {
			return fail(400, { success: false, message: 'That report is not valid.' });
		}

		await connectDatabase();
		const report = await db.orm.public.CommunityReport.where((row) =>
			and(row.id.eq(reportId), row.communityId.eq(seat.communityId))
		).first();
		if (!report) {
			return fail(404, { success: false, message: 'That report is no longer there.' });
		}
		if (!report.communityPostId) {
			// The post is already gone; the report just needs its decision.
			await db.orm.public.CommunityReport.where({ id: report.id }).update({
				status: 'removed',
				resolvedById: seat.viewerId,
				resolvedAt: new Date().toISOString()
			});
			return { success: true, removed: true };
		}

		const resolvedAt = new Date().toISOString();

		try {
			await db.transaction(async (tx) => {
				await tx.orm.public.CommunityReport.where((row) =>
					and(row.communityPostId.eq(report.communityPostId), row.status.eq('open'))
				).update({
					status: 'removed',
					resolvedById: seat.viewerId,
					resolvedAt
				});

				await tx.orm.public.CommunityPost.where({ id: report.communityPostId }).delete();
			});
		} catch (cause) {
			console.error('Failed to remove a reported post:', cause);
			return fail(500, { success: false, message: 'Could not remove the post.' });
		}

		return { success: true, removed: true };
	}
};
