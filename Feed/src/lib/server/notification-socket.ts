/**
 * The notifications socket.
 *
 * One socket per browser per account. There is no token to present and no
 * conversation to name: the session cookie says who is opening it, and the
 * socket carries the notifications of that account and nothing else.
 *
 * Notifications are not pushed straight from this process to its sockets.
 * They go through the channel in Valkey (see the outbox drainer), which is
 * what makes the feature work when the app runs in more than one place:
 * every instance that holds a socket for the account hears the notification
 * and pushes it to its own clients.
 */
import type { IncomingMessage } from 'node:http';
import type { Duplex } from 'node:stream';
import { acceptUpgrade, type WebSocketConnection } from '$lib/server/websocket';
import {
	getViewerIdFromSession,
	readSessionFromCookieHeader
} from '$lib/server/session';
import { subscribeToNotifications } from '$lib/server/notification-events';
import type { ClientFrame, ServerFrame } from '$lib/types/notification';

/** The path the socket lives on. */
export const NOTIFICATIONS_PATH = '/ws/notifications';

/** A socket that is open, and who opened it. */
type Client = {
	connection: WebSocketConnection;
	viewerId: number;
};

/** The open sockets, by account. */
const clientsByUser = new Map<number, Set<Client>>();

/** The channel subscription of an account, by account. */
const subscriptions = new Map<number, () => void>();

/**
 * Handles the upgrade requests of the notifications path.
 *
 * Anything that is not a socket on the path is left alone; the caller owns
 * every other upgrade on the server.
 */
export function handleNotificationUpgrade(
	request: IncomingMessage,
	socket: Duplex,
	head: Buffer
): void {
	let url: URL;
	try {
		url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);
	} catch {
		return;
	}

	if (url.pathname !== NOTIFICATIONS_PATH) return;

	void openConnection(request, socket, head).catch((error) => {
		console.error('Notifications connection failed:', error);
		if (!socket.destroyed) {
			socket.write('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n');
			socket.destroy();
		}
	});
}

async function openConnection(
	request: IncomingMessage,
	socket: Duplex,
	head: Buffer
): Promise<void> {
	// The connection is made first, and the handlers close over it, so a
	// frame that arrives right after the handshake has somewhere to go.
	let connection: WebSocketConnection | null = null;

	try {
		const session = await readSessionFromCookieHeader(request.headers.cookie);
		const viewerId = getViewerIdFromSession(session);
		if (viewerId === null) {
			socket.write('HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n');
			socket.destroy();
			return;
		}

		connection = acceptUpgrade(request, socket, head, {
			onMessage: (text) => {
				if (connection) handleFrame(connection, text);
			},
			onClose: () => {
				if (connection) removeClient(viewerId, connection);
			}
		});

		if (!connection) return;

		addClient(viewerId, { connection, viewerId });

		send(connection, { type: 'ready', viewerId });
	} catch (error) {
		// A failed lookup before the handshake must not leave the client
		// waiting on a socket that will never answer. The caller answers 503
		// when the upgrade has not happened yet; an upgraded socket is closed
		// with a server error instead.
		if (connection) {
			connection.close(1011, 'Server error');
		} else if (!socket.destroyed) {
			socket.write('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n');
			socket.destroy();
		}
		throw error;
	}
}

function addClient(viewerId: number, client: Client): void {
	const clients = clientsByUser.get(viewerId) ?? new Set<Client>();
	clients.add(client);
	clientsByUser.set(viewerId, clients);

	if (!subscriptions.has(viewerId)) {
		void subscribeToNotifications(viewerId, (frame) => {
			for (const other of clientsByUser.get(viewerId) ?? []) {
				send(other.connection, frame);
			}
		})
			.then((unsubscribe) => {
				// The last client may have gone while the subscription was
				// being made; in that case it is released straight away
				// instead of being kept for an account nobody is listening to.
				if (!clientsByUser.has(viewerId)) {
					unsubscribe();
					return;
				}
				subscriptions.set(viewerId, unsubscribe);
			})
			.catch((error) => {
				// Valkey being unreachable leaves the browser on what it was
				// served with until the next page load; the handshake must not
				// hang or crash because of it.
				console.error('Could not subscribe to the notification channel:', error);
			});
	}
}

function removeClient(viewerId: number, connection: WebSocketConnection): void {
	const clients = clientsByUser.get(viewerId);
	if (!clients) return;

	for (const client of clients) {
		if (client.connection === connection) {
			clients.delete(client);
		}
	}

	if (clients.size) return;

	clientsByUser.delete(viewerId);
	const unsubscribe = subscriptions.get(viewerId);
	subscriptions.delete(viewerId);
	unsubscribe?.();
}

/** The only frames a browser sends on this socket are pings. */
function handleFrame(connection: WebSocketConnection, text: string): void {
	let frame: ClientFrame;
	try {
		frame = JSON.parse(text) as ClientFrame;
	} catch {
		return;
	}

	if (!frame || typeof frame !== 'object' || frame.type !== 'ping') return;
	send(connection, { type: 'pong' });
}

function send(connection: WebSocketConnection, frame: ServerFrame): void {
	connection.send(JSON.stringify(frame));
}
