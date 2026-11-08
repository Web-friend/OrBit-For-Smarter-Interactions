/**
 * The socket hub.
 *
 * One socket per conversation per visitor. The socket is opened with the
 * token of the conversation, and the session cookie says who is opening it:
 * both have to line up, so a token on its own is not enough to read a
 * conversation.
 *
 * Messages are not pushed straight from the socket to the other sockets of
 * this process. They go through the channel in Valkey, which is what makes
 * the feature work when the app runs in more than one place: every instance
 * that holds a socket for the conversation hears about the message and pushes
 * it to its own clients.
 */
import type { IncomingMessage, Server } from 'node:http';
import type { Duplex } from 'node:stream';
import { acceptUpgrade, type WebSocketConnection } from '$lib/server/websocket';
import {
	getViewerIdFromSession,
	readSessionFromCookieHeader
} from '$lib/server/session';
import {
	canSendMessages,
	getChatById,
	getChatByToken,
	getPartner,
	isParticipant,
	writeMessage
} from '$lib/server/chat';
import { subscribeToChatEvents } from '$lib/server/chat-cache';
import { handleNotificationUpgrade } from '$lib/server/notification-socket';
import { MAX_MESSAGE_LENGTH } from '$lib/limits';
import type { ClientFrame, ServerFrame } from '$lib/types/chat';

/** The path the socket lives on. */
export const REALTIME_PATH = '/ws';

/** A socket that is open, and who opened it. */
type Client = {
	connection: WebSocketConnection;
	viewerId: number;
	chatId: number;
};

/** The open sockets, by conversation. */
const clientsByChat = new Map<number, Set<Client>>();

/** The channel subscription of a conversation, by conversation. */
const subscriptions = new Map<number, () => void>();

/**
 * Handles the upgrade requests of the HTTP server.
 *
 * Anything that is not a socket on the realtime path is left alone: the
 * development server has its own socket for hot reloading, and it has to
 * keep working.
 */
export function handleUpgrade(request: IncomingMessage, socket: Duplex, head: Buffer): void {
	let url: URL;
	try {
		url = new URL(request.url ?? '/', `http://${request.headers.host ?? 'localhost'}`);
	} catch {
		return;
	}

	if (url.pathname !== REALTIME_PATH) {
		// The other socket the app serves — the one that pushes
		// notifications — is dispatched here as well, so both boot wrappers
		// (the Vite plugin and the adapter boot) cover it for free.
		handleNotificationUpgrade(request, socket, head);
		return;
	}

	const token = url.searchParams.get('token') ?? '';
	void openConnection(request, socket, head, token).catch((error) => {
		console.error('Realtime connection failed:', error);
		if (!socket.destroyed) {
			socket.write('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n');
			socket.destroy();
		}
	});
}

async function openConnection(
	request: IncomingMessage,
	socket: Duplex,
	head: Buffer,
	token: string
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

		const chat = await getChatByToken(token);
		if (!chat) {
			socket.write('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');
			socket.destroy();
			return;
		}

		if (!(await isParticipant(chat.id, viewerId))) {
			socket.write('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
			socket.destroy();
			return;
		}

		const partner = await getPartner(chat.id, viewerId);
		if (!partner) {
			socket.write('HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n');
			socket.destroy();
			return;
		}

		connection = acceptUpgrade(request, socket, head, {
			onMessage: (text) => {
				if (connection) void handleFrame(chat, viewerId, connection, text);
			},
			onClose: () => {
				if (connection) removeClient(chat.id, viewerId, connection);
			}
		});

		if (!connection) return;

		const client: Client = { connection, viewerId, chatId: chat.id };
		addClient(chat.id, client);

		send(connection, {
			type: 'ready',
			chatId: chat.id,
			partner,
			status: chat.status === 'pending' ? 'pending' : 'active'
		});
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

function addClient(chatId: number, client: Client): void {
	const clients = clientsByChat.get(chatId) ?? new Set<Client>();
	clients.add(client);
	clientsByChat.set(chatId, clients);

	if (!subscriptions.has(chatId)) {
		void subscribeToChatEvents(chatId, (frame) => {
			for (const other of clientsByChat.get(chatId) ?? []) {
				send(other.connection, frame);
			}
		})
			.then((unsubscribe) => {
				// The last client may have gone while the subscription was
				// being made; in that case it is released straight away
				// instead of being kept for a conversation nobody is in.
				if (!clientsByChat.has(chatId)) {
					unsubscribe();
					return;
				}
				subscriptions.set(chatId, unsubscribe);
			})
			.catch((error) => {
				// Valkey being unreachable leaves the socket on its polling
				// fallback; the handshake must not hang or crash because of it.
				console.error('Could not subscribe to the conversation channel:', error);
			});
	}
}

function removeClient(chatId: number, viewerId: number, connection: WebSocketConnection): void {
	const clients = clientsByChat.get(chatId);
	if (!clients) return;

	for (const client of clients) {
		if (client.connection === connection && client.viewerId === viewerId) {
			clients.delete(client);
		}
	}

	if (clients.size) return;

	clientsByChat.delete(chatId);
	const unsubscribe = subscriptions.get(chatId);
	subscriptions.delete(chatId);
	unsubscribe?.();
}

/**
 * Reads one frame from a client.
 *
 * A frame the client should not be able to send — a message in a
 * conversation that is not open yet, say — is answered with an error and
 * nothing else happens.
 */
async function handleFrame(
	chat: { id: number },
	viewerId: number,
	connection: WebSocketConnection,
	text: string
): Promise<void> {
	let frame: ClientFrame;
	try {
		frame = JSON.parse(text) as ClientFrame;
	} catch {
		return;
	}

	if (!frame || typeof frame !== 'object' || typeof frame.type !== 'string') return;

	if (frame.type === 'ping') {
		send(connection, { type: 'pong' });
		return;
	}

	if (frame.type !== 'send') return;

	const body = String(frame.body ?? '').trim();
	if (!body) {
		send(connection, {
			type: 'error',
			code: 'empty',
			message: 'Write something first.'
		});
		return;
	}
	if (body.length > MAX_MESSAGE_LENGTH) {
		send(connection, {
			type: 'error',
			code: 'too-long',
			message: `That message is too long. Keep it under ${MAX_MESSAGE_LENGTH} characters.`
		});
		return;
	}

	// The conversation is read again here, because its state can have
	// changed since the socket was opened: it may have been accepted, or
	// turned down, while the socket was open.
	const current = await getChatById(chat.id);
	if (!current) {
		send(connection, {
			type: 'error',
			code: 'gone',
			message: 'That conversation is no longer there.'
		});
		return;
	}

	if (!canSendMessages(current, viewerId)) {
		send(connection, {
			type: 'error',
			code: 'not-allowed',
			message: 'You cannot write in this conversation yet.'
		});
		return;
	}

	const message = await writeMessage(current, viewerId, body);

	// The message is on its way to everybody through the channel. The sender
	// is told as well, so the browser can match the message it sent with the
	// one that comes back.
	const clients = clientsByChat.get(chat.id);
	if (clients) {
		for (const client of clients) {
			if (client.viewerId === viewerId) {
				send(client.connection, {
					type: 'sent',
					clientId: frame.clientId ?? null,
					message
				});
			}
		}
	}
}

function send(connection: WebSocketConnection, frame: ServerFrame): void {
	connection.send(JSON.stringify(frame));
}

/**
 * The servers the realtime server is already attached to.
 *
 * A server can be handed over more than once — the development server is
 * attached by the plugin, and the built server by the boot — and attaching
 * twice would answer a handshake twice.
 */
const attachedServers = new WeakSet<object>();

/** True once a server has been handed to the realtime hub. */
let attached = false;

/**
 * Attaches the realtime server to an HTTP server.
 *
 * The development server and the built server both call this, which is why
 * it takes the server rather than making one.
 */
export function attachRealtimeServer(server: Server): void {
	if (attachedServers.has(server)) {
		attached = true;
		return;
	}
	attachedServers.add(server);
	attached = true;

	server.on('upgrade', (request, socket, head) => {
		handleUpgrade(request, socket, head);
	});
}

/**
 * Whether the realtime server found an HTTP server to live on.
 *
 * This is set by the attach function itself, so it is right in development
 * (where the Vite plugin attaches directly) as well as in the built server
 * (where the `http.createServer` wrapper attaches it).
 */
export function isRealtimeServerAttached(): boolean {
	return attached;
}
