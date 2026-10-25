/**
 * The friend domain, from the point of view of the signed-in user.
 *
 * This module owns two things:
 *
 *  1. Reading — the people search, and resolving how the viewer stands in
 *     relation to each person it returns.
 *  2. Writing — adding and removing a friend, both of which are the same
 *     underlying record: a `FriendRequest` row.
 *
 * A friendship is not a separate table. It is a `FriendRequest` row whose
 * status is `accepted`. That single fact drives every rule here, so it is
 * worth stating plainly:
 *
 *  - `pending`  a request that neither side has answered yet
 *  - `accepted` a friendship
 *
 * Removing a friend deletes the row rather than flagging it, so the pair
 * starts clean and a later "Add friend" behaves like a first request.
 */
import { and, or } from '@prisma/orm-postgres/orm-client';
import { connectDatabase, db } from '$lib/server/db';
import {
	FRIEND_SEARCH_LIMIT,
	MAX_FRIEND_SEARCH_LIMIT,
	MAX_SEARCH_QUERY_LENGTH
} from '$lib/search';
import type { FriendRelation, UserSearchResult } from '$lib/types/social';
import { createNotification } from './FetchNotifications';
import { listVerifiedEmails } from './email-verification';

export { FRIEND_SEARCH_LIMIT, MAX_FRIEND_SEARCH_LIMIT, MAX_SEARCH_QUERY_LENGTH };

const PENDING = 'pending';
const ACCEPTED = 'accepted';
const REJECTED = 'rejected';

/**
 * Escapes the LIKE wildcards so a query is matched literally. A user
 * searching for "100%" should find people whose name contains "100%", not
 * every name. Postgres treats backslash as the default escape character.
 */
function escapeLikePattern(query: string): string {
	return query.replace(/[\\%_]/g, '\\$&');
}

/**
 * The viewer's relation to one other person, and the request row behind it.
 */
export type FriendRelationEntry = {
	relation: FriendRelation;
	requestId: number;
};

/**
 * Resolves the viewer's relation to each of the given user ids.
 *
 * The returned map is keyed by the *other* person's id. Users with no
 * relation are absent from the map, which the callers read as `none`.
 */
export async function resolveFriendRelations(
	viewerId: number,
	userIds: number[]
): Promise<Map<number, FriendRelationEntry>> {
	const relations = new Map<number, FriendRelationEntry>();
	if (!userIds.length) return relations;

	await connectDatabase();

	const requests = await db.orm.public.FriendRequest.where((fr) =>
		and(
			fr.status.in([PENDING, ACCEPTED]),
			or(fr.senderId.eq(viewerId), fr.receiverId.eq(viewerId))
		)
	).all();

	for (const request of requests) {
		const otherId = request.senderId === viewerId ? request.receiverId : request.senderId;
		if (!userIds.includes(otherId)) continue;

		if (request.status === ACCEPTED) {
			// A friendship outranks a stale pending row either way round.
			relations.set(otherId, { relation: 'friends', requestId: request.id });
			continue;
		}

		// Only set a pending relation if a friendship has not already claimed
		// this slot, so the accepted state is never downgraded.
		if (relations.has(otherId)) continue;
		relations.set(otherId, {
			relation: request.senderId === viewerId ? 'request-sent' : 'request-received',
			requestId: request.id
		});
	}

	return relations;
}

/**
 * Searches the platform for people by name or username.
 *
 * A signed-in viewer is never in their own results. A guest passes `null`
 * and receives the public directory: the same fields, but every relation is
 * `none` because there is no viewer to relate them to.
 *
 * Email is deliberately not searched: matching on it would turn the search
 * box into an account enumeration oracle.
 */
export async function searchUsers(
	viewerId: number | null,
	query: string,
	limit: number = FRIEND_SEARCH_LIMIT
): Promise<UserSearchResult[]> {
	const trimmed = query.trim();
	if (!trimmed) return [];

	await connectDatabase();

	const pattern = `%${escapeLikePattern(trimmed)}%`;
	const take = Math.min(Math.max(1, limit), MAX_FRIEND_SEARCH_LIMIT);

	const users = await db.orm.public.User.where((u) => {
		const matches = or(u.name.ilike(pattern), u.username.ilike(pattern));
		return viewerId === null ? matches : and(u.id.neq(viewerId), matches);
	})
		.select('id', 'username', 'name', 'description')
		.orderBy((u) => u.name.asc())
		.limit(take)
		.all();

	if (viewerId === null) {
		return users.map((user) => ({
			id: user.id,
			username: user.username,
			name: user.name,
			description: user.description,
			relation: 'none' as const,
			requestId: null
		}));
	}

	const relations = await resolveFriendRelations(
		viewerId,
		users.map((user) => user.id)
	);

	return users.map((user) => {
		const entry = relations.get(user.id);
		return {
			id: user.id,
			username: user.username,
			name: user.name,
			description: user.description,
			relation: entry?.relation ?? 'none',
			requestId: entry?.requestId ?? null
		};
	});
}

/**
 * Sends a friend request from the viewer to the target.
 *
 * Refuses when the two are already friends, when the viewer already has a
 * pending request out, or when the target has sent the viewer one — in that
 * last case the request should be accepted rather than duplicated.
 */
export async function addFriend(
	viewerId: number,
	targetId: number
): Promise<{ ok: true } | { ok: false; status: number; message: string }> {
	if (viewerId === targetId) {
		return { ok: false, status: 400, message: 'You cannot add yourself as a friend.' };
	}

	await connectDatabase();

	const target = await db.orm.public.User.where({ id: targetId }).first();
	if (!target) {
		return { ok: false, status: 404, message: 'That account no longer exists.' };
	}

	const relation = (await resolveFriendRelations(viewerId, [targetId])).get(targetId)?.relation ?? 'none';
	if (relation === 'friends') {
		return { ok: false, status: 400, message: 'You are already friends.' };
	}
	if (relation === 'request-sent') {
		return { ok: false, status: 400, message: 'You already sent them a friend request.' };
	}
	if (relation === 'request-received') {
		return {
			ok: false,
			status: 400,
			message: 'They already sent you a friend request. Accept it instead.'
		};
	}

	try {
		await db.orm.public.FriendRequest.create({
			senderId: viewerId,
			receiverId: targetId,
			status: PENDING
		});

		// Notify receiver about friend request
		const verifiedMails = await listVerifiedEmails(targetId);
		if (verifiedMails.length === 0) {
			// User doesn't have verified mail - send notification
			await createNotification(targetId, 'friend_request_no_email', 'You have a pending friend request but no verified email.');
		} else {
			await createNotification(targetId, 'friend_request', 'You have a new friend request.');
		}
	} catch (cause) {
		console.error('Failed to create friend request:', cause);
		return { ok: false, status: 500, message: 'Could not send the friend request.' };
	}

	return { ok: true };
}

/**
 * Accepts a pending request that was sent to the viewer.
 *
 * The `receiverId` and `status` checks are part of the update, so a crafted
 * form cannot accept somebody else's request or revive an answered one.
 */
export async function acceptFriendRequest(
	viewerId: number,
	requestId: number
): Promise<{ ok: true } | { ok: false; status: number; message: string }> {
	if (!Number.isInteger(requestId)) {
		return { ok: false, status: 400, message: 'That friend request is not valid.' };
	}

	await connectDatabase();
	const updated = await db.orm.public.FriendRequest.where((fr) =>
		and(fr.id.eq(requestId), fr.receiverId.eq(viewerId), fr.status.eq(PENDING))
	).update({ status: ACCEPTED });

	if (!updated || (Array.isArray(updated) && updated.length === 0)) {
		return { ok: false, status: 404, message: 'That friend request is no longer pending.' };
	}

	return { ok: true };
}

/**
 * Declines a pending request that was sent to the viewer.
 *
 * Declining marks the row `rejected` rather than deleting it, so the sender
 * cannot immediately recreate the same request and the pair keeps a record of
 * the answer. A later explicit remove deletes the row.
 */
export async function declineFriendRequest(
	viewerId: number,
	requestId: number
): Promise<{ ok: true } | { ok: false; status: number; message: string }> {
	if (!Number.isInteger(requestId)) {
		return { ok: false, status: 400, message: 'That friend request is not valid.' };
	}

	await connectDatabase();
	const updated = await db.orm.public.FriendRequest.where((fr) =>
		and(fr.id.eq(requestId), fr.receiverId.eq(viewerId), fr.status.eq(PENDING))
	).update({ status: REJECTED });

	if (!updated || (Array.isArray(updated) && updated.length === 0)) {
		return { ok: false, status: 404, message: 'That friend request is no longer pending.' };
	}

	return { ok: true };
}

/**
 * Removes the friend relationship between the viewer and the target.
 *
 * Every row between the two is deleted, whether it is an accepted friendship
 * or a pending request in either direction, so the pair is left clean.
 *
 * Product decision: existing conversations stay open when a friendship is
 * removed. Unfriending only changes the relation; it does not delete or lock
 * any chat threads between the two people.
 */
export async function removeFriend(
	viewerId: number,
	targetId: number
): Promise<{ ok: true } | { ok: false; status: number; message: string }> {
	if (viewerId === targetId) {
		return { ok: false, status: 400, message: 'You cannot do that to yourself.' };
	}

	await connectDatabase();

	const requests = await db.orm.public.FriendRequest.where((fr) =>
		or(
			and(fr.senderId.eq(viewerId), fr.receiverId.eq(targetId)),
			and(fr.senderId.eq(targetId), fr.receiverId.eq(viewerId))
		)
	).all();

	if (!requests.length) {
		return { ok: false, status: 404, message: 'There is nothing to remove.' };
	}

	for (const request of requests) {
		await db.orm.public.FriendRequest.where({ id: request.id }).delete();
	}

	return { ok: true };
}
