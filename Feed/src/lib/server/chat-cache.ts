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
import { valkey, valkeyCall, valkeySafe, valkeySubscriber } from '$lib/server/valkey';
import type { ChatMessage, ServerFrame } from '$lib/types/chat';

/** How long a cached conversation is kept after the last message. */
const CACHE_TTL_SECONDS = 60 * 60 * 24;

/** How many messages a conversation keeps in the cache. */
export const MAX_CACHED_MESSAGES = 500;

/** The key of the sorted set that holds the messages of a conversation. */
export function messageCacheKey(chatId: number): string {
	return `chat:${chatId}:messages`;
}

/** The pub/sub channel of a conversation. */
export function eventChannel(chatId: number): string {
	return `chat:${chatId}:events`;
}

function parseMessage(raw: string): ChatMessage | null {
	try {
		const message = JSON.parse(raw) as Partial<ChatMessage>;
		if (typeof message.id !== 'number') return null;
		if (typeof message.chatId !== 'number') return null;
		if (typeof message.senderId !== 'number') return null;
		if (typeof message.body !== 'string') return null;
		if (typeof message.sentAt !== 'string') return null;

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
export async function readCachedMessages(
	chatId: number,
	before: number | null,
	limit: number
): Promise<ChatMessage[]> {
	const key = messageCacheKey(chatId);

	// The reverse range is what a conversation is read in: the newest first.
	// Without a cursor the newest messages are the answer, and with one the
	// answer is the newest messages below it.
	//
	// A cache that cannot answer is not an error: the caller falls through to
	// Postgres, which is the truth anyway.
	const raw = await valkeySafe<string[]>(
		'chat cache read',
		() =>
			before
				? valkey.zrevrangebyscore(key, `(${before}`, '-inf', 'LIMIT', 0, limit)
				: valkey.zrevrangebyscore(key, '+inf', '-inf', 'LIMIT', 0, limit),
		[]
	);

	return raw.map(parseMessage).filter((message): message is ChatMessage => message !== null);
}

/**
 * Puts messages into the cache and trims it back to its cap.
 *
 * The cap keeps the newest messages, so a conversation that is read often
 * stays in the cache and the old end is what falls off.
 */
export async function cacheMessages(chatId: number, messages: ChatMessage[]): Promise<void> {
	if (!messages.length) return;

	const key = messageCacheKey(chatId);

	await valkeySafe('chat cache write', async () => {
		const pipeline = valkey.multi();

		for (const message of messages) {
			pipeline.zadd(key, message.id, JSON.stringify(message));
		}

		// Keep the newest MAX_CACHED_MESSAGES, by score.
		pipeline.zremrangebyrank(key, 0, -(MAX_CACHED_MESSAGES + 1));
		pipeline.expire(key, CACHE_TTL_SECONDS);

		await pipeline.exec();
		return true;
	}, false);
}

/** Removes a conversation from the cache. */
export async function clearCachedMessages(chatId: number): Promise<void> {
	await valkeySafe('chat cache clear', () => valkey.del(messageCacheKey(chatId)), 0);
}

/**
 * Announces something that happened in a conversation.
 *
 * Every instance listening on the channel hears it, including the one that
 * wrote it. That is deliberate: the writer pushes to its own clients through
 * the same path as everybody else, so there is only one code path.
 */
export async function publishChatEvent(chatId: number, frame: ServerFrame): Promise<void> {
	// The message is already in Postgres, so a failed announcement is not a
	// failed write: the other instances catch up through the polling
	// fallback instead. Waiting on a dead channel is never allowed to hold up
	// the sender.
	await valkeySafe(
		'chat publish',
		() => valkey.publish(eventChannel(chatId), JSON.stringify(frame)),
		0
	);
}

/**
 * The listeners of a channel.
 *
 * The listening connection is shared by every conversation, and one message
 * on it is handed to the listeners of the channel it was sent on.
 */
const listeners = new Map<string, Set<(frame: ServerFrame) => void>>();

valkeySubscriber.on('message', (channel: string, raw: string) => {
	const handlers = listeners.get(channel);
	if (!handlers) return;

	let frame: ServerFrame;
	try {
		frame = JSON.parse(raw) as ServerFrame;
	} catch {
		// A frame we cannot read is a frame we ignore.
		return;
	}

	for (const handler of handlers) handler(frame);
});

/**
 * Listens to a conversation, and gives back the way to stop listening.
 *
 * The listener is called with every frame published on the channel.
 */
export async function subscribeToChatEvents(
	chatId: number,
	onFrame: (frame: ServerFrame) => void
): Promise<() => void> {
	const channel = eventChannel(chatId);

	const handlers = listeners.get(channel) ?? new Set<(frame: ServerFrame) => void>();
	handlers.add(onFrame);
	listeners.set(channel, handlers);

	// The subscription is bounded: an unreachable Valkey rejects here, and
	// the socket keeps working on the polling fallback rather than hanging
	// the handshake forever.
	await valkeyCall('chat subscribe', () => valkeySubscriber.subscribe(channel));

	return () => {
		handlers.delete(onFrame);
		if (handlers.size) return;

		listeners.delete(channel);
		void valkeyCall('chat unsubscribe', () => valkeySubscriber.unsubscribe(channel)).catch(
			() => {
				// Already reported by valkeyCall; nothing else to do.
			}
		);
	};
}
