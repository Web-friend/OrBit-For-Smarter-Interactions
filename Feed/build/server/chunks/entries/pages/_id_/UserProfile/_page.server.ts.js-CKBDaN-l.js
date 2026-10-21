import { a as getViewerId } from '../../../../chunks/session.js-DincdRvY.js';
import { c as connectDatabase, d as db } from '../../../../chunks/db.js-BZA4FV54.js';
import { b as getMembershipIds, P as PENDING$1, R as REJECTED, A as ACCEPTED$1, c as getProfileStats, a as getFriends, d as getFollowers, e as getFollowing, f as getUserCommunities, h as getOwnedCommunities, g as getAllCommunities, i as getFriendRequests, j as isFollowing } from '../../../../chunks/social.js-C_uCfkE4.js';
import { g as getCachedProfile } from '../../../../chunks/profile-cache.js-DGK0dxlS.js';
import { q as queuePostForPublish } from '../../../../chunks/post-write-behind.js-BgCXdSRA.js';
import { y as fail, z as redirect, v as error } from '../../../../chunks/utils.js-C0tMACF7.js';
import { and, or } from '@prisma/orm-postgres/orm-client';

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
//#endregion
//#region src/routes/[id]/UserProfile/+page.server.ts
var COMMUNITY_BROWSE_LIMIT = 50;
var PROFILE_TABS = [
	"profile",
	"friends",
	"communities",
	"requests",
	"settings"
];
function resolveTab(value) {
	return PROFILE_TABS.includes(value) ? value : "profile";
}
function requireViewer(locals) {
	const viewerId = getViewerId(locals);
	if (viewerId === null) return fail(401, {
		success: false,
		message: "Sign in to continue."
	});
	return viewerId;
}
/**
* The viewer, but only when the request is for their own profile.
*
* A profile shows two different things side by side: the connections of the
* person the page is about, and the visitor's own relationships with other
* people. Only the second kind may be changed, and it belongs on the
* visitor's own profile. A profile you are looking at is read-only: the
* people in somebody else's friend list are not yours to add, accept, decline
* or remove.
*
* The check lives here as well as in the interface, so a form post that
* skips the interface is refused in exactly the same way.
*/
function requireOwnProfile(locals, params) {
	const viewerId = getViewerId(locals);
	if (viewerId === null) return fail(401, {
		success: false,
		message: "Sign in to continue."
	});
	if (Number(params.id) !== viewerId) return fail(403, {
		success: false,
		message: "You can only manage your own connections."
	});
	return viewerId;
}
/** Re-runs the people search so a caller gets results reflecting the change it just made. */
async function refreshedResults(viewerId, query) {
	const trimmed = query.trim();
	if (!trimmed) return [];
	try {
		return await searchUsers(viewerId, trimmed);
	} catch (cause) {
		console.error("Failed to refresh the people search:", cause);
		return [];
	}
}
/**
* The viewer check for the people-search actions.
*
* The plain `requireOwnProfile` failure carries a different payload shape,
* which would leave the browser without the `results` key it needs to render
* the message. This re-wraps it in the shared people payload so a signed-out
* visitor, or one looking at somebody else's profile, sees why the search did
* nothing.
*/
function requirePeopleViewer(locals, query, params) {
	const viewer = requireOwnProfile(locals, params);
	if (typeof viewer === "number") return viewer;
	return fail(viewer.status, {
		success: false,
		message: viewer.data.message,
		query,
		results: []
	});
}
var load = async ({ params, url, locals }) => {
	const profileId = Number(params.id);
	if (!Number.isInteger(profileId)) throw redirect(303, "/");
	const profile = await getCachedProfile(locals.valkey, profileId);
	if (!profile) throw redirect(303, "/");
	const { data: savedPosts, error: postsError } = await locals.supabase.from("UserPosts32").select("id,userId,title,content").eq("userId", profileId).order("id", { ascending: false }).overrideTypes();
	if (postsError) {
		console.error("Failed to load user posts:", postsError);
		error(500, "Could not load profile posts");
	}
	const pendingIds = await locals.valkey.zrange(`posts:user-pending:${profileId}`, 0, -1);
	const posts = [...(await Promise.all(pendingIds.map(async (id) => {
		const payload = await locals.valkey.get(`posts:pending:${id}`);
		if (!payload) return null;
		try {
			const post = JSON.parse(payload);
			return {
				id: `queued-${id}`,
				userId: Number(post.userId),
				title: post.title,
				content: post.content,
				pending: true
			};
		} catch {
			return null;
		}
	}))).filter((post) => post !== null), ...(savedPosts ?? []).map((post) => ({
		...post,
		pending: false
	}))];
	const viewerId = getViewerId(locals);
	const isOwner = viewerId !== null && viewerId === profileId;
	const [stats, friends, followers, following, communities, ownedCommunities, browse] = await Promise.all([
		getProfileStats(profileId),
		getFriends(profileId),
		getFollowers(profileId),
		getFollowing(profileId),
		getUserCommunities(profileId),
		getOwnedCommunities(profileId),
		getAllCommunities(viewerId)
	]);
	const [friendRequests, viewerFollows] = await Promise.all([isOwner ? getFriendRequests(profileId) : Promise.resolve([]), viewerId !== null && !isOwner ? isFollowing(viewerId, profileId) : Promise.resolve(false)]);
	return {
		profile,
		posts,
		stats,
		friends,
		followers,
		following,
		communities,
		ownedCommunities,
		browseCommunities: browse.slice(0, COMMUNITY_BROWSE_LIMIT),
		friendRequests,
		viewerFollowsProfile: viewerFollows,
		viewerId,
		tab: resolveTab(url.searchParams.get("tab")),
		canCreatePost: isOwner
	};
};
var actions = {
	searchUsers: async ({ request, params, locals }) => {
		const formData = await request.formData();
		const query = String(formData.get("query") ?? "").trim();
		const viewerId = requirePeopleViewer(locals, query, params);
		if (typeof viewerId !== "number") return viewerId;
		if (!query) return {
			success: true,
			message: "",
			query: "",
			results: []
		};
		if (query.length > 64) return fail(400, {
			success: false,
			message: `That search is too long. Keep it under 64 characters.`,
			query,
			results: []
		});
		try {
			return {
				success: true,
				message: "",
				query,
				results: await searchUsers(viewerId, query)
			};
		} catch (cause) {
			console.error("People search failed:", cause);
			return fail(500, {
				success: false,
				message: "The search could not be completed.",
				query,
				results: []
			});
		}
	},
	addFriend: async ({ request, params, locals }) => {
		const formData = await request.formData();
		const targetId = Number(formData.get("userId"));
		const query = String(formData.get("query") ?? "").trim();
		const viewerId = requirePeopleViewer(locals, query, params);
		if (typeof viewerId !== "number") return viewerId;
		if (!Number.isInteger(targetId)) {
			const invalid = {
				success: false,
				message: "That account is not valid.",
				query,
				results: await refreshedResults(viewerId, query)
			};
			return fail(400, invalid);
		}
		const result = await addFriend(viewerId, targetId);
		const results = await refreshedResults(viewerId, query);
		if (!result.ok) {
			const refused = {
				success: false,
				message: result.message,
				query,
				results
			};
			return fail(result.status, refused);
		}
		return {
			success: true,
			message: "Friend request sent.",
			query,
			results
		};
	},
	removeFriend: async ({ request, params, locals }) => {
		const formData = await request.formData();
		const targetId = Number(formData.get("userId"));
		const query = String(formData.get("query") ?? "").trim();
		const viewerId = requirePeopleViewer(locals, query, params);
		if (typeof viewerId !== "number") return viewerId;
		if (!Number.isInteger(targetId)) {
			const invalid = {
				success: false,
				message: "That account is not valid.",
				query,
				results: await refreshedResults(viewerId, query)
			};
			return fail(400, invalid);
		}
		const result = await removeFriend(viewerId, targetId);
		const results = await refreshedResults(viewerId, query);
		if (!result.ok) {
			const refused = {
				success: false,
				message: result.message,
				query,
				results
			};
			return fail(result.status, refused);
		}
		return {
			success: true,
			message: "Friend removed.",
			query,
			results
		};
	},
	publish: async ({ request, params, locals }) => {
		const viewerId = getViewerId(locals);
		if (viewerId === null) return fail(401, {
			success: false,
			message: "Sign in to publish a post."
		});
		const profileId = Number(params.id);
		if (!Number.isInteger(profileId) || viewerId !== profileId) return fail(403, {
			success: false,
			message: "You can only post to your own profile."
		});
		const formData = await request.formData();
		const title = String(formData.get("title") ?? "").trim();
		const content = String(formData.get("content") ?? "").trim();
		if (!title) return fail(400, {
			success: false,
			message: "Please provide a title for the post."
		});
		if (title.split(/\s+/).length < 5) return fail(400, {
			success: false,
			message: "The title must contain at least five words."
		});
		try {
			return {
				success: true,
				queued: true,
				...await queuePostForPublish(locals.valkey, {
					userId: String(viewerId),
					title,
					content
				})
			};
		} catch (cause) {
			console.error("Failed to queue profile post in Valkey:", cause);
			return fail(503, {
				success: false,
				message: "Could not queue your post. Please try again."
			});
		}
	},
	acceptRequest: async ({ request, params, locals }) => {
		const formData = await request.formData();
		const requestId = Number(formData.get("requestId"));
		const query = String(formData.get("query") ?? "").trim();
		const viewerId = requirePeopleViewer(locals, query, params);
		if (typeof viewerId !== "number") return viewerId;
		if (!Number.isInteger(requestId)) {
			const invalid = {
				success: false,
				message: "That friend request is not valid.",
				query,
				results: await refreshedResults(viewerId, query)
			};
			return fail(400, invalid);
		}
		await connectDatabase();
		const updated = await db.orm.public.FriendRequest.where((fr) => and(fr.id.eq(requestId), fr.receiverId.eq(viewerId), fr.status.eq(PENDING$1))).update({ status: ACCEPTED$1 });
		const results = await refreshedResults(viewerId, query);
		if (!updated || Array.isArray(updated) && updated.length === 0) return fail(404, {
			success: false,
			message: "That friend request is no longer pending.",
			query,
			results
		});
		return {
			success: true,
			message: "Friend request accepted.",
			requestId,
			status: ACCEPTED$1,
			query,
			results
		};
	},
	declineRequest: async ({ request, params, locals }) => {
		const formData = await request.formData();
		const requestId = Number(formData.get("requestId"));
		const query = String(formData.get("query") ?? "").trim();
		const viewerId = requirePeopleViewer(locals, query, params);
		if (typeof viewerId !== "number") return viewerId;
		if (!Number.isInteger(requestId)) {
			const invalid = {
				success: false,
				message: "That friend request is not valid.",
				query,
				results: await refreshedResults(viewerId, query)
			};
			return fail(400, invalid);
		}
		await connectDatabase();
		const updated = await db.orm.public.FriendRequest.where((fr) => and(fr.id.eq(requestId), fr.receiverId.eq(viewerId), fr.status.eq(PENDING$1))).update({ status: REJECTED });
		const results = await refreshedResults(viewerId, query);
		if (!updated || Array.isArray(updated) && updated.length === 0) return fail(404, {
			success: false,
			message: "That friend request is no longer pending.",
			query,
			results
		});
		return {
			success: true,
			message: "Friend request declined.",
			requestId,
			status: REJECTED,
			query,
			results
		};
	},
	follow: async ({ request, locals }) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== "number") return viewerId;
		const formData = await request.formData();
		const targetId = Number(formData.get("userId"));
		if (!Number.isInteger(targetId)) return fail(400, {
			success: false,
			message: "That account is not valid."
		});
		if (targetId === viewerId) return fail(400, {
			success: false,
			message: "You cannot follow yourself."
		});
		await connectDatabase();
		if (!await db.orm.public.User.where({ id: targetId }).first()) return fail(404, {
			success: false,
			message: "That account no longer exists."
		});
		if (!await db.orm.public.Follow.where((f) => and(f.followerId.eq(viewerId), f.followingId.eq(targetId))).first()) await db.orm.public.Follow.create({
			followerId: viewerId,
			followingId: targetId
		});
		return {
			success: true,
			userId: targetId,
			following: true
		};
	},
	unfollow: async ({ request, locals }) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== "number") return viewerId;
		const formData = await request.formData();
		const targetId = Number(formData.get("userId"));
		if (!Number.isInteger(targetId)) return fail(400, {
			success: false,
			message: "That account is not valid."
		});
		await connectDatabase();
		await db.orm.public.Follow.where((f) => and(f.followerId.eq(viewerId), f.followingId.eq(targetId))).delete();
		return {
			success: true,
			userId: targetId,
			following: false
		};
	},
	createCommunity: async ({ request, locals }) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== "number") return viewerId;
		const formData = await request.formData();
		const name = String(formData.get("name") ?? "").trim();
		const description = String(formData.get("description") ?? "").trim();
		if (!name) return fail(400, {
			success: false,
			message: "Please give the community a name."
		});
		if (name.length > 60) return fail(400, {
			success: false,
			message: "Community names are limited to 60 characters."
		});
		await connectDatabase();
		try {
			return {
				success: true,
				communityId: (await db.transaction(async (tx) => {
					const created = await tx.orm.public.Community.create({
						name,
						description: description || null,
						creatorId: viewerId
					});
					await tx.orm.public.CommunityMembership.create({
						userId: viewerId,
						communityId: created.id,
						role: "owner"
					});
					return created;
				})).id
			};
		} catch (cause) {
			console.error("Failed to create community:", cause);
			return fail(500, {
				success: false,
				message: "Could not create the community."
			});
		}
	},
	joinCommunity: async ({ request, locals }) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== "number") return viewerId;
		const formData = await request.formData();
		const communityId = Number(formData.get("communityId"));
		if (!Number.isInteger(communityId)) return fail(400, {
			success: false,
			message: "That community is not valid."
		});
		await connectDatabase();
		if (!await db.orm.public.Community.where({ id: communityId }).first()) return fail(404, {
			success: false,
			message: "That community no longer exists."
		});
		if (!await db.orm.public.CommunityMembership.where((m) => and(m.userId.eq(viewerId), m.communityId.eq(communityId))).first()) await db.orm.public.CommunityMembership.create({
			userId: viewerId,
			communityId,
			role: "member"
		});
		return {
			success: true,
			communityId
		};
	},
	leaveCommunity: async ({ request, locals }) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== "number") return viewerId;
		const formData = await request.formData();
		const communityId = Number(formData.get("communityId"));
		if (!Number.isInteger(communityId)) return fail(400, {
			success: false,
			message: "That community is not valid."
		});
		await connectDatabase();
		const community = await db.orm.public.Community.where({ id: communityId }).first();
		if (!community) return fail(404, {
			success: false,
			message: "That community no longer exists."
		});
		if (community.creatorId === viewerId) return fail(400, {
			success: false,
			message: "Community owners cannot leave their own community."
		});
		await db.orm.public.CommunityMembership.where((m) => and(m.userId.eq(viewerId), m.communityId.eq(communityId))).delete();
		return {
			success: true,
			communityId
		};
	},
	publishCommunityPost: async ({ request, locals }) => {
		const viewerId = requireViewer(locals);
		if (typeof viewerId !== "number") return viewerId;
		const formData = await request.formData();
		const communityId = Number(formData.get("communityId"));
		const title = String(formData.get("title") ?? "").trim();
		const content = String(formData.get("content") ?? "").trim();
		if (!Number.isInteger(communityId)) return fail(400, {
			success: false,
			message: "Choose a community to post in."
		});
		if (!title) return fail(400, {
			success: false,
			message: "Please provide a title for the post."
		});
		if (title.split(/\s+/).length < 5) return fail(400, {
			success: false,
			message: "The title must contain at least five words."
		});
		await connectDatabase();
		if (!(await getMembershipIds(viewerId)).includes(communityId)) return fail(403, {
			success: false,
			message: "Join the community before posting in it."
		});
		try {
			return {
				success: true,
				communityPostId: (await db.orm.public.CommunityPost.create({
					title,
					content: content || null,
					authorId: viewerId,
					communityId
				})).id,
				communityId
			};
		} catch (cause) {
			console.error("Failed to publish community post:", cause);
			return fail(500, {
				success: false,
				message: "Could not publish your post."
			});
		}
	}
};

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	actions: actions,
	load: load
});

export { _page_server_ts as _ };
//# sourceMappingURL=_page.server.ts.js-CKBDaN-l.js.map
