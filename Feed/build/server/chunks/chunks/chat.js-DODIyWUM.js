import { c as connectDatabase, d as db } from './db.js-D5dFr2LK.js';
import { g as getFriends } from './social.js-C7kNrCnr.js';
import { r as resolveFriendRelations } from './LoadFriends.js-CL2J-xJB.js';
import { randomUUID } from 'node:crypto';
import { and } from '@prisma/orm-postgres/orm-client';
import Valkey from 'iovalkey';

var valkey = new Valkey("redis://localhost:6379");
/**
* The connection that listens to the channels.
*
* A connection that has subscribed cannot run any other command, so the
* listening happens on a connection of its own. Without this, the first
* subscription would take the whole application offline for Valkey.
*/
var valkeySubscriber = valkey.duplicate();
valkey.on("connect", () => console.log("⚡ Valkey connected successfully via Bun!"));
valkey.on("error", (err) => console.error("❌ Valkey connection error:", err));
//#endregion
//#region src/lib/server/chat-cache.ts
/**
* The read cache for conversations, and the channel the sockets listen on.
*
* Postgres is the truth about a conversation: every message is written there
* first. Valkey sits in front of it for the reads that happen while someone
* scrolls back through a conversation, because those reads are the same
* handful of rows over and over and a sorted set answers them without
* touching the database.
*
* The messages of a conversation live in one sorted set, scored by the
* message id. The id is monotonic, so the score is the order of the
* conversation, and it is also the cursor the pages are built from: the
* page "before this id" is a range query and nothing else.
*
* The same prefix carries the pub/sub channel. A message written on one
* instance is published there, and every instance holding a socket for that
* conversation picks it up and pushes it to its own clients. That is what
* makes the feature work when the app runs in more than one place.
*/
/** How long a cached conversation is kept after the last message. */
var CACHE_TTL_SECONDS = 86400;
/** The key of the sorted set that holds the messages of a conversation. */
function messageCacheKey(chatId) {
	return `chat:${chatId}:messages`;
}
/** The pub/sub channel of a conversation. */
function eventChannel(chatId) {
	return `chat:${chatId}:events`;
}
function parseMessage(raw) {
	try {
		const message = JSON.parse(raw);
		if (typeof message.id !== "number") return null;
		if (typeof message.chatId !== "number") return null;
		if (typeof message.senderId !== "number") return null;
		if (typeof message.body !== "string") return null;
		if (typeof message.sentAt !== "string") return null;
		return {
			id: message.id,
			chatId: message.chatId,
			senderId: message.senderId,
			body: message.body,
			sentAt: message.sentAt
		};
	} catch {
		return null;
	}
}
/**
* The cached messages of a conversation, newest first.
*
* `before` is the id of the newest message the caller already has: the
* result is the hundred messages before it. Without it the result is the
* newest hundred.
*/
async function readCachedMessages(chatId, before, limit) {
	const key = messageCacheKey(chatId);
	return (before ? await valkey.zrevrangebyscore(key, `(${before}`, "-inf", "LIMIT", 0, limit) : await valkey.zrevrangebyscore(key, "+inf", "-inf", "LIMIT", 0, limit)).map(parseMessage).filter((message) => message !== null);
}
/**
* Puts messages into the cache and trims it back to its cap.
*
* The cap keeps the newest messages, so a conversation that is read often
* stays in the cache and the old end is what falls off.
*/
async function cacheMessages(chatId, messages) {
	if (!messages.length) return;
	const key = messageCacheKey(chatId);
	const pipeline = valkey.multi();
	for (const message of messages) pipeline.zadd(key, message.id, JSON.stringify(message));
	pipeline.zremrangebyrank(key, 0, -501);
	pipeline.expire(key, CACHE_TTL_SECONDS);
	await pipeline.exec();
}
/** Removes a conversation from the cache. */
async function clearCachedMessages(chatId) {
	await valkey.del(messageCacheKey(chatId));
}
/**
* Announces something that happened in a conversation.
*
* Every instance listening on the channel hears it, including the one that
* wrote it. That is deliberate: the writer pushes to its own clients through
* the same path as everybody else, so there is only one code path.
*/
async function publishChatEvent(chatId, frame) {
	await valkey.publish(eventChannel(chatId), JSON.stringify(frame));
}
/**
* The listeners of a channel.
*
* The listening connection is shared by every conversation, and one message
* on it is handed to the listeners of the channel it was sent on.
*/
var listeners = /* @__PURE__ */ new Map();
valkeySubscriber.on("message", (channel, raw) => {
	const handlers = listeners.get(channel);
	if (!handlers) return;
	let frame;
	try {
		frame = JSON.parse(raw);
	} catch {
		return;
	}
	for (const handler of handlers) handler(frame);
});
/**
* Listens to a conversation, and gives back the way to stop listening.
*
* The listener is called with every frame published on the channel.
*/
async function subscribeToChatEvents(chatId, onFrame) {
	const channel = eventChannel(chatId);
	const handlers = listeners.get(channel) ?? /* @__PURE__ */ new Set();
	handlers.add(onFrame);
	listeners.set(channel, handlers);
	await valkeySubscriber.subscribe(channel);
	return () => {
		handlers.delete(onFrame);
		if (handlers.size) return;
		listeners.delete(channel);
		valkeySubscriber.unsubscribe(channel);
	};
}
//#endregion
//#region src/lib/server/chat.ts
/**
* Conversations between two people.
*
* A conversation is identified by the two accounts in it, not by an id of its
* own: the row holds the two people through `ChatParticipant`, and a
* conversation between the same pair is the same row however it is reached.
*
* Postgres holds the truth. Every message is written there first, and the
* cache in `chat-cache.ts` only ever answers reads.
*
* The rules that shape this module:
*
*  - A conversation between two friends is open from the start.
*  - A conversation between two people who are not friends starts as
*    `pending`: both of them see it, but the messages are held until the
*    other side accepts. The person who asked can write, and the person who
*    was asked sees a request rather than the messages.
*  - Every write is made by the visitor, never by the person whose profile
*    is on screen.
*/
var ACTIVE = "active";
var PENDING = "pending";
var DECLINED = "declined";
function toStatus(value) {
	if (value === PENDING) return "pending";
	if (value === DECLINED) return "declined";
	return "active";
}
function toMessage(row) {
	return {
		id: row.id,
		chatId: row.chatId,
		senderId: row.senderId,
		body: row.content,
		sentAt: new Date(row.createdAt).toISOString()
	};
}
/**
* The conversation between two accounts, if there is one.
*
* The two lists of memberships are read and crossed here rather than in one
* query: the contract has no join across the participant table, and the
* lists are small.
*/
async function findChatBetween(first, second) {
	await connectDatabase();
	const mine = await db.orm.public.ChatParticipant.where((p) => p.userId.eq(first)).select("chatId").all();
	if (!mine.length) return null;
	const theirs = await db.orm.public.ChatParticipant.where((p) => p.userId.eq(second)).select("chatId").all();
	if (!theirs.length) return null;
	const shared = mine.map((row) => row.chatId).find((chatId) => theirs.some((row) => row.chatId === chatId));
	if (shared === void 0) return null;
	return db.orm.public.Chat.where({ id: shared }).first();
}
/** The conversation a token opens, if the token is one of ours. */
async function getChatByToken(token) {
	if (!token) return null;
	await connectDatabase();
	return db.orm.public.Chat.where({ token }).first();
}
/** The conversation with this id, if it is there. */
async function getChatById(chatId) {
	await connectDatabase();
	return db.orm.public.Chat.where({ id: chatId }).first();
}
/** True when the account takes part in the conversation. */
async function isParticipant(chatId, userId) {
	await connectDatabase();
	return await db.orm.public.ChatParticipant.where((p) => and(p.chatId.eq(chatId), p.userId.eq(userId))).select("id").first() !== null;
}
/** The other person in a conversation. */
async function getPartner(chatId, viewerId) {
	await connectDatabase();
	const participant = await db.orm.public.ChatParticipant.where((p) => and(p.chatId.eq(chatId), p.userId.neq(viewerId))).select("userId").first();
	if (!participant) return null;
	const user = await db.orm.public.User.where({ id: participant.userId }).select("id", "username", "name").first();
	if (!user) return null;
	return {
		id: user.id,
		username: user.username,
		name: user.name
	};
}
/**
* The conversation between the visitor and another account, opened if it does
* not exist yet.
*
* A conversation with somebody who is not a friend starts as `pending`, with
* the visitor as the person who asked for it. The token is minted here and
* is what opens the socket for the conversation.
*/
async function getOrCreateChat(viewerId, partnerId) {
	const existing = await findChatBetween(viewerId, partnerId);
	if (existing) {
		const partner = await getPartner(existing.id, viewerId);
		if (!partner) throw new Error("The conversation has no other side.");
		return {
			chat: existing,
			partner,
			status: toStatus(existing.status),
			created: false
		};
	}
	const partner = await db.orm.public.User.where({ id: partnerId }).select("id", "username", "name").first();
	if (!partner) throw new Error("That account no longer exists.");
	const isFriend = (await resolveFriendRelations(viewerId, [partnerId])).get(partnerId)?.relation === "friends";
	return {
		chat: await db.transaction(async (tx) => {
			const created = await tx.orm.public.Chat.create({
				token: randomUUID(),
				status: isFriend ? ACTIVE : PENDING,
				requesterId: isFriend ? null : viewerId
			});
			await tx.orm.public.ChatParticipant.create({
				chatId: created.id,
				userId: viewerId
			});
			await tx.orm.public.ChatParticipant.create({
				chatId: created.id,
				userId: partnerId
			});
			return created;
		}),
		partner: {
			id: partner.id,
			username: partner.username,
			name: partner.name
		},
		status: isFriend ? "active" : "pending",
		created: true
	};
}
/**
* Whether the messages of a conversation are open to the visitor.
*
* A conversation that is still pending keeps its messages to the person who
* asked for it. The other side sees the request, and the messages arrive
* once they accept.
*/
function canSeeMessages(chat, viewerId) {
	if (toStatus(chat.status) === "active") return true;
	return chat.requesterId === viewerId;
}
/** Whether the visitor may write in a conversation. */
function canSendMessages(chat, viewerId) {
	if (toStatus(chat.status) === "active") return true;
	return chat.requesterId === viewerId;
}
/**
* The messages of a conversation, oldest first.
*
* `before` is the id of the newest message the caller already has, and the
* result is the page of messages before it. Without it the result is the
* newest page.
*
* The cache answers first. When it cannot answer the whole page, the
* database does, and what the database read is put back into the cache for
* the next time.
*/
async function readMessages(chat, viewerId, options = {}) {
	const limit = options.limit ?? 100;
	const before = options.before ?? null;
	if (!canSeeMessages(chat, viewerId)) return {
		messages: [],
		hasMore: false
	};
	const cached = await readCachedMessages(chat.id, before, limit);
	if (cached.length >= limit) return {
		messages: oldestFirst(cached),
		hasMore: true
	};
	await connectDatabase();
	const messages = (await db.orm.public.Message.where((m) => {
		const inChat = m.chatId.eq(chat.id);
		return before ? and(inChat, m.id.lt(before)) : inChat;
	}).orderBy((m) => m.id.desc()).limit(limit).all()).map(toMessage).reverse();
	await cacheMessages(chat.id, messages);
	return {
		messages,
		hasMore: messages.length === limit
	};
}
/** The newest message of a conversation, when there is one. */
async function readLastMessage(chatId) {
	await connectDatabase();
	const row = await db.orm.public.Message.where((m) => m.chatId.eq(chatId)).orderBy((m) => m.id.desc()).limit(1).first();
	return row ? toMessage(row) : null;
}
/**
* The messages that came after a message.
*
* This is what the fallback polling asks for: everything the visitor has not
* seen yet, in one go.
*/
async function readNewerMessages(chat, viewerId, after, limit = 100) {
	if (!canSeeMessages(chat, viewerId)) return [];
	await connectDatabase();
	return (await db.orm.public.Message.where((m) => and(m.chatId.eq(chat.id), m.id.gt(after))).orderBy((m) => m.id.asc()).limit(limit).all()).map(toMessage);
}
/**
* Writes a message and tells everybody about it.
*
* The message is written to the database first, then put into the cache, and
* only then announced. If the process dies between those steps the message
* is still in the database, and the next read picks it up.
*/
async function writeMessage(chat, senderId, body) {
	await connectDatabase();
	const message = toMessage(await db.orm.public.Message.create({
		chatId: chat.id,
		senderId,
		content: body
	}));
	await cacheMessages(chat.id, [message]);
	if (toStatus(chat.status) === "active") await publishChatEvent(chat.id, {
		type: "message",
		message
	});
	else {
		const partner = await getPartner(chat.id, senderId);
		if (partner) await publishChatEvent(chat.id, {
			type: "request",
			chatId: chat.id,
			partner
		});
	}
	return message;
}
/**
* Opens a conversation that was waiting for an answer.
*
* The messages held while it was pending become visible to both sides, so
* they are announced one by one.
*/
async function acceptChat(chatId, viewerId) {
	await connectDatabase();
	if (!await db.orm.public.ChatParticipant.where((p) => and(p.chatId.eq(chatId), p.userId.eq(viewerId))).select("id").first()) return null;
	const chat = await db.orm.public.Chat.where({ id: chatId }).first();
	if (!chat) return null;
	const updated = await db.orm.public.Chat.where({ id: chatId }).update({ status: ACTIVE });
	const messages = await readMessages(chat, viewerId, { limit: 100 });
	for (const message of messages.messages) await publishChatEvent(chatId, {
		type: "message",
		message
	});
	return (Array.isArray(updated) ? updated[0] : updated) ?? chat;
}
/** Turns a conversation down. */
async function declineChat(chatId, viewerId) {
	await connectDatabase();
	if (!await db.orm.public.ChatParticipant.where((p) => and(p.chatId.eq(chatId), p.userId.eq(viewerId))).select("id").first()) return null;
	const updated = await db.orm.public.Chat.where({ id: chatId }).update({ status: DECLINED });
	await clearCachedMessages(chatId);
	const current = await db.orm.public.Chat.where({ id: chatId }).first();
	return (Array.isArray(updated) ? updated[0] : updated) ?? current;
}
/**
* The conversations the visitor takes part in, newest first.
*
* A conversation that was turned down is left out. A conversation that is
* still waiting for an answer is in the list for both sides: the person who
* asked sees it as waiting, the other side sees it as a request.
*/
async function listConversations(viewerId) {
	await connectDatabase();
	const participants = await db.orm.public.ChatParticipant.where((p) => p.userId.eq(viewerId)).select("chatId").all();
	if (!participants.length) return [];
	const chatIds = participants.map((row) => row.chatId);
	const chats = await db.orm.public.Chat.where((c) => c.id.in(chatIds)).all();
	const summaries = [];
	for (const chat of chats) {
		const status = toStatus(chat.status);
		if (status === "declined") continue;
		const partner = await getPartner(chat.id, viewerId);
		if (!partner) continue;
		summaries.push({
			id: chat.id,
			status,
			partner,
			lastMessage: await readLastMessage(chat.id),
			requested: chat.requesterId === viewerId
		});
	}
	summaries.sort((a, b) => {
		const left = a.lastMessage?.sentAt ?? "";
		return (b.lastMessage?.sentAt ?? "").localeCompare(left);
	});
	return summaries;
}
/** The friends of the visitor, for the friends panel. */
async function getViewerFriends(viewerId) {
	return getFriends(viewerId);
}
function oldestFirst(messages) {
	return [...messages].reverse();
}

export { getPartner as a, getChatById as b, canSendMessages as c, declineChat as d, acceptChat as e, getViewerFriends as f, getChatByToken as g, getOrCreateChat as h, isParticipant as i, findChatBetween as j, readNewerMessages as k, listConversations as l, readMessages as r, subscribeToChatEvents as s, valkey as v, writeMessage as w };
//# sourceMappingURL=chat.js-DODIyWUM.js.map
