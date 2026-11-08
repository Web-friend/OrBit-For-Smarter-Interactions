/**
 * The pub/sub channel that carries notifications.
 *
 * Postgres is the truth about whether a notification exists: the inbox row is
 * written first, and only then does anything reach this channel. Valkey
 * carries the news about it. A notification written on one instance is
 * published to the channel of its user, and every instance holding a socket
 * for that user picks it up and pushes it to its own clients. That is what
 * makes the feature work when the app runs in more than one place.
 */
import { valkey, valkeyCall, valkeySubscriber } from '$lib/server/valkey';
import type { ServerFrame } from '$lib/types/notification';

/** The pub/sub channel of one account. */
export function notificationChannel(userId: number): string {
	return `notifications:${userId}`;
}

/**
 * Announces an event that is on its way to a user.
 *
 * The caller publishes before it deletes the outbox row, so a failed
 * publish tries again on the next drain instead of losing the
 * notification. That is why this call reports failure rather than falling
 * back: it has to be heard.
 */
export async function publishNotificationEvent(userId: number, frame: ServerFrame): Promise<void> {
	await valkeyCall('notification publish', () =>
		valkey.publish(notificationChannel(userId), JSON.stringify(frame))
	);
}

/**
 * The listeners of a channel.
 *
 * The listening connection is shared by every account, and one message on
 * it is handed to the listeners of the channel it was sent on.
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

	if (!frame || typeof frame !== 'object' || typeof frame.type !== 'string') return;

	for (const handler of handlers) handler(frame);
});

/**
 * Listens to an account, and gives back the way to stop listening.
 *
 * The listener is called with every frame published on the channel.
 */
export async function subscribeToNotifications(
	userId: number,
	onFrame: (frame: ServerFrame) => void
): Promise<() => void> {
	const channel = notificationChannel(userId);

	const handlers = listeners.get(channel) ?? new Set<(frame: ServerFrame) => void>();
	handlers.add(onFrame);
	listeners.set(channel, handlers);

	// The subscription is bounded: an unreachable Valkey rejects here, and
	// the socket keeps working on its polling fallback rather than hanging
	// the handshake forever.
	await valkeyCall('notification subscribe', () => valkeySubscriber.subscribe(channel));

	return () => {
		handlers.delete(onFrame);
		if (handlers.size) return;

		listeners.delete(channel);
		void valkeyCall('notification unsubscribe', () => valkeySubscriber.unsubscribe(channel)).catch(
			() => {
				// Already reported by valkeyCall; nothing else to do.
			}
		);
	};
}
