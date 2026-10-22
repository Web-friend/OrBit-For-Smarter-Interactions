import { c as connectDatabase, d as db } from './db.js-D5dFr2LK.js';
import { or, and } from '@prisma/orm-postgres/orm-client';

var PENDING = "pending";
var ACCEPTED = "accepted";
/**
* Escapes the LIKE wildcards so a query is matched literally. A user
* searching for "100%" should find people whose name contains "100%", not
* every name. Postgres treats backslash as the default escape character.
*/
function escapeLikePattern(query) {
	return query.replace(/[\\%_]/g, "\\$&");
}
/**
* Resolves the viewer's relation to each of the given user ids.
*
* The returned map is keyed by the *other* person's id. Users with no
* relation are absent from the map, which the callers read as `none`.
*/
async function resolveFriendRelations(viewerId, userIds) {
	const relations = /* @__PURE__ */ new Map();
	if (!userIds.length) return relations;
	await connectDatabase();
	const requests = await db.orm.public.FriendRequest.where((fr) => and(fr.status.in([PENDING, ACCEPTED]), or(fr.senderId.eq(viewerId), fr.receiverId.eq(viewerId)))).all();
	for (const request of requests) {
		const otherId = request.senderId === viewerId ? request.receiverId : request.senderId;
		if (!userIds.includes(otherId)) continue;
		if (request.status === ACCEPTED) {
			relations.set(otherId, {
				relation: "friends",
				requestId: request.id
			});
			continue;
		}
		if (relations.has(otherId)) continue;
		relations.set(otherId, {
			relation: request.senderId === viewerId ? "request-sent" : "request-received",
			requestId: request.id
		});
	}
	return relations;
}
/**
* Searches the platform for people by name or username.
*
* The viewer is never in their own results. Email is deliberately not
* searched: matching on it would turn the search box into an account
* enumeration oracle.
*/
async function searchUsers(viewerId, query, limit = 20) {
	const trimmed = query.trim();
	if (!trimmed) return [];
	await connectDatabase();
	const pattern = `%${escapeLikePattern(trimmed)}%`;
	const take = Math.min(Math.max(1, limit), 50);
	const users = await db.orm.public.User.where((u) => and(u.id.neq(viewerId), or(u.name.ilike(pattern), u.username.ilike(pattern)))).select("id", "username", "name", "description").orderBy((u) => u.name.asc()).limit(take).all();
	const relations = await resolveFriendRelations(viewerId, users.map((user) => user.id));
	return users.map((user) => {
		const entry = relations.get(user.id);
		return {
			id: user.id,
			username: user.username,
			name: user.name,
			description: user.description,
			relation: entry?.relation ?? "none",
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
async function addFriend(viewerId, targetId) {
	if (viewerId === targetId) return {
		ok: false,
		status: 400,
		message: "You cannot add yourself as a friend."
	};
	await connectDatabase();
	if (!await db.orm.public.User.where({ id: targetId }).first()) return {
		ok: false,
		status: 404,
		message: "That account no longer exists."
	};
	const relation = (await resolveFriendRelations(viewerId, [targetId])).get(targetId)?.relation ?? "none";
	if (relation === "friends") return {
		ok: false,
		status: 400,
		message: "You are already friends."
	};
	if (relation === "request-sent") return {
		ok: false,
		status: 400,
		message: "You already sent them a friend request."
	};
	if (relation === "request-received") return {
		ok: false,
		status: 400,
		message: "They already sent you a friend request. Accept it instead."
	};
	try {
		await db.orm.public.FriendRequest.create({
			senderId: viewerId,
			receiverId: targetId,
			status: PENDING
		});
	} catch (cause) {
		console.error("Failed to create friend request:", cause);
		return {
			ok: false,
			status: 500,
			message: "Could not send the friend request."
		};
	}
	return { ok: true };
}
/**
* Removes the friend relationship between the viewer and the target.
*
* Every row between the two is deleted, whether it is an accepted friendship
* or a pending request in either direction, so the pair is left clean.
*/
async function removeFriend(viewerId, targetId) {
	if (viewerId === targetId) return {
		ok: false,
		status: 400,
		message: "You cannot do that to yourself."
	};
	await connectDatabase();
	const requests = await db.orm.public.FriendRequest.where((fr) => or(and(fr.senderId.eq(viewerId), fr.receiverId.eq(targetId)), and(fr.senderId.eq(targetId), fr.receiverId.eq(viewerId)))).all();
	if (!requests.length) return {
		ok: false,
		status: 404,
		message: "There is nothing to remove."
	};
	for (const request of requests) await db.orm.public.FriendRequest.where({ id: request.id }).delete();
	return { ok: true };
}

export { removeFriend as a, addFriend as b, resolveFriendRelations as r, searchUsers as s };
//# sourceMappingURL=LoadFriends.js-CL2J-xJB.js.map
