/**
 * Conversations between two people.
 *
 * A conversation is identified by the two accounts in it, not by an id of its
 * own: the key is the pair of user ids, sorted, so both people land on the
 * same conversation no matter who opens it.
 *
 * The messages live in Valkey for now, as a capped list per conversation.
 * That keeps the transport in one place: the chat window reads and writes
 * through these functions, so the websocket layer that comes later can push
 * into the same store, or a database table can take it over, without the
 * window changing.
 */
import { randomUUID } from 'node:crypto';
import { valkey } from '$lib/server/valkey';
import type { ChatMessage } from '$lib/types/chat';

/** How long a conversation is kept after the last message. */
const CHAT_TTL_SECONDS = 60 * 60 * 24 * 30;

/** How many messages a conversation keeps. The oldest are dropped. */
const MAX_MESSAGES_PER_CHAT = 200;

/** How many messages the chat window shows at once. */
export const DEFAULT_MESSAGE_LIMIT = 100;

/**
 * The Valkey key for the conversation between two accounts.
 *
 * The ids are sorted, so the key is the same whichever person asks for it.
 */
export function chatKey(first: number, second: number): string {
	const low = Math.min(first, second);
	const high = Math.max(first, second);
	return `chat:${low}:${high}:messages`;
}

function parseMessage(raw: string): ChatMessage | null {
	try {
		const message = JSON.parse(raw) as Partial<ChatMessage>;
		if (typeof message.id !== 'string') return null;
		if (typeof message.senderId !== 'number') return null;
		if (typeof message.body !== 'string') return null;
		if (typeof message.sentAt !== 'string') return null;

		return {
			id: message.id,
			senderId: message.senderId,
			body: message.body,
			sentAt: message.sentAt
		};
	} catch {
		return null;
	}
}

/**
 * The messages of a conversation, oldest first.
 *
 * Only the newest `limit` messages are read, because the list is capped from
 * the other end: the oldest messages are the ones that fall off.
 */
export async function getChatMessages(
	first: number,
	second: number,
	limit: number = DEFAULT_MESSAGE_LIMIT
): Promise<ChatMessage[]> {
	const key = chatKey(first, second);
	const raw = await valkey.lrange(key, -limit, -1);

	return raw.map(parseMessage).filter((message): message is ChatMessage => message !== null);
}

/**
 * Adds a message to a conversation and returns it.
 *
 * The message is appended to the end of the list, and the list is trimmed
 * back to its cap, so a long conversation cannot grow without bound.
 */
export async function saveChatMessage(
	first: number,
	second: number,
	senderId: number,
	body: string
): Promise<ChatMessage> {
	const key = chatKey(first, second);
	const message: ChatMessage = {
		id: randomUUID(),
		senderId,
		body,
		sentAt: new Date().toISOString()
	};

	await valkey
		.multi()
		.rpush(key, JSON.stringify(message))
		.ltrim(key, -MAX_MESSAGES_PER_CHAT, -1)
		.expire(key, CHAT_TTL_SECONDS)
		.exec();

	return message;
}
