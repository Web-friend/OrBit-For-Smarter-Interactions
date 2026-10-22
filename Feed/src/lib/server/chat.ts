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
import { randomUUID } from 'node:crypto';
import { and } from '@prisma/orm-postgres/orm-client';
import { connectDatabase, db } from '$lib/server/db';
import { getFriends } from '$lib/server/social';
import { resolveFriendRelations } from '$lib/server/LoadFriends';
import {
	cacheMessages,
	clearCachedMessages,
	publishChatEvent,
	readCachedMessages
} from '$lib/server/chat-cache';
import type { ChatMessage, ChatPartner, ChatStatus, ChatSummary } from '$lib/types/chat';

/**
 * The columns of a conversation row.
 *
 * The query builder hands back the plain columns, without the relations, so
 * the shape is written down here rather than taken from the contract.
 */
type ChatRow = {
	id: number;
	token: string;
	status: string;
	requesterId: number | null;
	createdAt: string;
	updatedAt: string;
};

/** The columns of a message row. */
type MessageRow = {
	id: number;
	chatId: number;
	senderId: number;
	content: string;
	createdAt: string;
	updatedAt: string;
};

const ACTIVE = 'active';
const PENDING = 'pending';
const DECLINED = 'declined';

/** How many messages the page opens with. */
export const INITIAL_MESSAGE_COUNT = 10;

/** How many messages a scroll upwards brings in. */
export const PAGE_SIZE = 100;

function toStatus(value: string): ChatStatus {
	if (value === PENDING) return 'pending';
	if (value === DECLINED) return 'declined';
	return 'active';
}

function toMessage(row: MessageRow): ChatMessage {
	return {
		id: row.id,
		chatId: row.chatId,
		senderId: row.senderId,
		body: row.content,
		sentAt: new Date(row.createdAt).toISOString()
	};
}

/* -------------------------------------------------------------------------
 * Finding conversations
 * ---------------------------------------------------------------------- */

/**
 * The conversation between two accounts, if there is one.
 *
 * The two lists of memberships are read and crossed here rather than in one
 * query: the contract has no join across the participant table, and the
 * lists are small.
 */
export async function findChatBetween(
	first: number,
	second: number
): Promise<ChatRow | null> {
	await connectDatabase();

	const mine = await db.orm.public.ChatParticipant.where((p) => p.userId.eq(first))
		.select('chatId')
		.all();
	if (!mine.length) return null;

	const theirs = await db.orm.public.ChatParticipant.where((p) => p.userId.eq(second))
		.select('chatId')
		.all();
	if (!theirs.length) return null;

	const shared = mine
		.map((row) => row.chatId)
		.find((chatId) => theirs.some((row) => row.chatId === chatId));
	if (shared === undefined) return null;

	return db.orm.public.Chat.where({ id: shared }).first();
}

/** The conversation a token opens, if the token is one of ours. */
export async function getChatByToken(token: string): Promise<ChatRow | null> {
	if (!token) return null;
	await connectDatabase();

	return db.orm.public.Chat.where({ token }).first();
}

/** The conversation with this id, if it is there. */
export async function getChatById(chatId: number): Promise<ChatRow | null> {
	await connectDatabase();

	return db.orm.public.Chat.where({ id: chatId }).first();
}

/** True when the account takes part in the conversation. */
export async function isParticipant(chatId: number, userId: number): Promise<boolean> {
	await connectDatabase();

	const row = await db.orm.public.ChatParticipant.where((p) =>
		and(p.chatId.eq(chatId), p.userId.eq(userId))
	)
		.select('id')
		.first();

	return row !== null;
}

/** The other person in a conversation. */
export async function getPartner(chatId: number, viewerId: number): Promise<ChatPartner | null> {
	await connectDatabase();

	const participant = await db.orm.public.ChatParticipant.where((p) =>
		and(p.chatId.eq(chatId), p.userId.neq(viewerId))
	)
		.select('userId')
		.first();
	if (!participant) return null;

	const user = await db.orm.public.User.where({ id: participant.userId })
		.select('id', 'username', 'name')
		.first();
	if (!user) return null;

	return { id: user.id, username: user.username, name: user.name };
}

/* -------------------------------------------------------------------------
 * Opening a conversation
 * ---------------------------------------------------------------------- */

/**
 * The conversation between the visitor and another account, opened if it does
 * not exist yet.
 *
 * A conversation with somebody who is not a friend starts as `pending`, with
 * the visitor as the person who asked for it. The token is minted here and
 * is what opens the socket for the conversation.
 */
export async function getOrCreateChat(
	viewerId: number,
	partnerId: number
): Promise<{
	chat: ChatRow;
	partner: ChatPartner;
	status: ChatStatus;
	created: boolean;
}> {
	const existing = await findChatBetween(viewerId, partnerId);
	if (existing) {
		const partner = await getPartner(existing.id, viewerId);
		if (!partner) throw new Error('The conversation has no other side.');

		return {
			chat: existing,
			partner,
			status: toStatus(existing.status),
			created: false
		};
	}

	const partner = await db.orm.public.User.where({ id: partnerId })
		.select('id', 'username', 'name')
		.first();
	if (!partner) throw new Error('That account no longer exists.');

	const relations = await resolveFriendRelations(viewerId, [partnerId]);
	const isFriend = relations.get(partnerId)?.relation === 'friends';

	const chat = await db.transaction(async (tx) => {
		const created = await tx.orm.public.Chat.create({
			token: randomUUID(),
			status: isFriend ? ACTIVE : PENDING,
			requesterId: isFriend ? null : viewerId
		});

		await tx.orm.public.ChatParticipant.create({ chatId: created.id, userId: viewerId });
		await tx.orm.public.ChatParticipant.create({ chatId: created.id, userId: partnerId });

		return created;
	});

	return {
		chat,
		partner: { id: partner.id, username: partner.username, name: partner.name },
		status: isFriend ? 'active' : 'pending',
		created: true
	};
}

/* -------------------------------------------------------------------------
 * Who may see and write
 * ---------------------------------------------------------------------- */

/**
 * Whether the messages of a conversation are open to the visitor.
 *
 * A conversation that is still pending keeps its messages to the person who
 * asked for it. The other side sees the request, and the messages arrive
 * once they accept.
 */
export function canSeeMessages(chat: ChatRow, viewerId: number): boolean {
	if (toStatus(chat.status) === 'active') return true;
	return chat.requesterId === viewerId;
}

/** Whether the visitor may write in a conversation. */
export function canSendMessages(chat: ChatRow, viewerId: number): boolean {
	if (toStatus(chat.status) === 'active') return true;
	return chat.requesterId === viewerId;
}

/* -------------------------------------------------------------------------
 * Reading messages
 * ---------------------------------------------------------------------- */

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
export async function readMessages(
	chat: ChatRow,
	viewerId: number,
	options: { before?: number | null; limit?: number } = {}
): Promise<{ messages: ChatMessage[]; hasMore: boolean }> {
	const limit = options.limit ?? PAGE_SIZE;
	const before = options.before ?? null;

	const visible = canSeeMessages(chat, viewerId);
	if (!visible) return { messages: [], hasMore: false };

	const cached = await readCachedMessages(chat.id, before, limit);
	if (cached.length >= limit) {
		return { messages: oldestFirst(cached), hasMore: true };
	}

	// The cache cannot answer the whole page, so the database does. The
	// newest messages below the cursor are wanted, so the query runs the
	// other way round and the answer is put back in order afterwards.
	await connectDatabase();
	const rows = await db.orm.public.Message.where((m) => {
		const inChat = m.chatId.eq(chat.id);
		return before ? and(inChat, m.id.lt(before)) : inChat;
	})
		.orderBy((m) => m.id.desc())
		.limit(limit)
		.all();

	const messages = rows.map(toMessage).reverse();
	await cacheMessages(chat.id, messages);

	return { messages, hasMore: messages.length === limit };
}

/** The newest message of a conversation, when there is one. */
export async function readLastMessage(chatId: number): Promise<ChatMessage | null> {
	await connectDatabase();

	const row = await db.orm.public.Message.where((m) => m.chatId.eq(chatId))
		.orderBy((m) => m.id.desc())
		.limit(1)
		.first();

	return row ? toMessage(row) : null;
}

/**
 * The messages that came after a message.
 *
 * This is what the fallback polling asks for: everything the visitor has not
 * seen yet, in one go.
 */
export async function readNewerMessages(
	chat: ChatRow,
	viewerId: number,
	after: number,
	limit: number = PAGE_SIZE
): Promise<ChatMessage[]> {
	if (!canSeeMessages(chat, viewerId)) return [];

	await connectDatabase();
	const rows = await db.orm.public.Message.where((m) =>
		and(m.chatId.eq(chat.id), m.id.gt(after))
	)
		.orderBy((m) => m.id.asc())
		.limit(limit)
		.all();

	return rows.map(toMessage);
}

/* -------------------------------------------------------------------------
 * Writing messages
 * ---------------------------------------------------------------------- */

/**
 * Writes a message and tells everybody about it.
 *
 * The message is written to the database first, then put into the cache, and
 * only then announced. If the process dies between those steps the message
 * is still in the database, and the next read picks it up.
 */
export async function writeMessage(
	chat: ChatRow,
	senderId: number,
	body: string
): Promise<ChatMessage> {
	await connectDatabase();

	const row = await db.orm.public.Message.create({
		chatId: chat.id,
		senderId,
		content: body
	});

	const message = toMessage(row);
	await cacheMessages(chat.id, [message]);

	if (toStatus(chat.status) === 'active') {
		await publishChatEvent(chat.id, { type: 'message', message });
	} else {
		// The conversation is still pending, so the message is held. The other
		// side is told that somebody asked to talk, not what was said.
		const partner = await getPartner(chat.id, senderId);
		if (partner) {
			await publishChatEvent(chat.id, {
				type: 'request',
				chatId: chat.id,
				partner
			});
		}
	}

	return message;
}

/* -------------------------------------------------------------------------
 * Answering a request
 * ---------------------------------------------------------------------- */

/**
 * Opens a conversation that was waiting for an answer.
 *
 * The messages held while it was pending become visible to both sides, so
 * they are announced one by one.
 */
export async function acceptChat(chatId: number, viewerId: number): Promise<ChatRow | null> {
	await connectDatabase();

	const participant = await db.orm.public.ChatParticipant.where((p) =>
		and(p.chatId.eq(chatId), p.userId.eq(viewerId))
	)
		.select('id')
		.first();
	if (!participant) return null;

	const chat = await db.orm.public.Chat.where({ id: chatId }).first();
	if (!chat) return null;

	const updated = await db.orm.public.Chat.where({ id: chatId }).update({ status: ACTIVE });

	const messages = await readMessages(chat, viewerId, { limit: 100 });
	for (const message of messages.messages) {
		await publishChatEvent(chatId, { type: 'message', message });
	}

	return (Array.isArray(updated) ? updated[0] : updated) ?? chat;
}

/** Turns a conversation down. */
export async function declineChat(chatId: number, viewerId: number): Promise<ChatRow | null> {
	await connectDatabase();

	const participant = await db.orm.public.ChatParticipant.where((p) =>
		and(p.chatId.eq(chatId), p.userId.eq(viewerId))
	)
		.select('id')
		.first();
	if (!participant) return null;

	const updated = await db.orm.public.Chat.where({ id: chatId }).update({ status: DECLINED });

	await clearCachedMessages(chatId);

	const current = await db.orm.public.Chat.where({ id: chatId }).first();
	return (Array.isArray(updated) ? updated[0] : updated) ?? current;
}

/* -------------------------------------------------------------------------
 * The list of conversations
 * ---------------------------------------------------------------------- */

/**
 * The conversations the visitor takes part in, newest first.
 *
 * A conversation that was turned down is left out. A conversation that is
 * still waiting for an answer is in the list for both sides: the person who
 * asked sees it as waiting, the other side sees it as a request.
 */
export async function listConversations(viewerId: number): Promise<ChatSummary[]> {
	await connectDatabase();

	const participants = await db.orm.public.ChatParticipant.where((p) => p.userId.eq(viewerId))
		.select('chatId')
		.all();
	if (!participants.length) return [];

	const chatIds = participants.map((row) => row.chatId);
	const chats = await db.orm.public.Chat.where((c) => c.id.in(chatIds)).all();

	const summaries: ChatSummary[] = [];
	for (const chat of chats) {
		const status = toStatus(chat.status);
		if (status === 'declined') continue;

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
		const left = a.lastMessage?.sentAt ?? '';
		const right = b.lastMessage?.sentAt ?? '';
		return right.localeCompare(left);
	});

	return summaries;
}

/** The friends of the visitor, for the friends panel. */
export async function getViewerFriends(viewerId: number): Promise<ChatPartner[]> {
	return getFriends(viewerId);
}

function oldestFirst(messages: ChatMessage[]): ChatMessage[] {
	return [...messages].reverse();
}
