import { l as lockSessionIdentity, g as getSessionOptions, r as readSessionFromCookieHeader, a as getViewerIdFromSession } from '../chunks/session.js-Cn_fmsIj.js';
import { v as valkey, g as getChatByToken, i as isParticipant, a as getPartner, s as subscribeToChatEvents, b as getChatById, c as canSendMessages, w as writeMessage } from '../chunks/chat.js-DODIyWUM.js';
import { M as MAX_MESSAGE_LENGTH } from '../chunks/limits.js-BySSZsDE.js';
import { s as startPostWriteBehind } from '../chunks/post-write-behind.js-BgCXdSRA.js';
import { getIronSession } from 'iron-session';
import { createHash } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import http from 'node:http';
import '../chunks/shared-server.js-9-2j12mp.js';
import '../chunks/db.js-D5dFr2LK.js';
import '@prisma/orm-postgres/runtime';
import 'temporal-polyfill/global';
import '@prisma/composer/node';
import '@prisma/composer-prisma-cloud';
import '@prisma/composer-prisma-cloud/orm';
import '../chunks/social.js-C7kNrCnr.js';
import '@prisma/orm-postgres/orm-client';
import '../chunks/LoadFriends.js-CL2J-xJB.js';
import 'iovalkey';

//#region \0virtual:env/static/public
/** @type {import('$env/static/public').PUBLIC_SUPABASE_URL} */
var PUBLIC_SUPABASE_URL = "https://skgiwjgyiowafperujzy.supabase.co";
/** @type {import('$env/static/public').PUBLIC_SUPABASE_PUBLISHABLE_KEY} */
var PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_hwJhn4G3f1ce_ZlYgvkSWA_02hjsVzN";
//#endregion
//#region src/lib/server/websocket.ts
/**
* A small WebSocket server, written against RFC 6455.
*
* It is written here rather than taken from a package for one reason: the
* deploy copies the built output and never ships `node_modules`, so
* everything the server needs has to be inside the bundle. A dependency
* would be a boot-time failure on the platform, and this is the piece that
* has to work there.
*
* What is implemented is what a chat needs: the handshake, text messages,
* fragmentation, ping, pong and a clean close. Binary frames are refused,
* and a frame that breaks the rules gets the connection closed with the
* matching status code.
*/
/** The magic string every WebSocket handshake mixes into its key. */
var HANDSHAKE_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
/** The largest message the server accepts, in bytes. */
var MAX_MESSAGE_BYTES = 1048576;
var OPCODE_CONTINUATION = 0;
var OPCODE_TEXT = 1;
var OPCODE_BINARY = 2;
var OPCODE_CLOSE = 8;
var OPCODE_PING = 9;
var OPCODE_PONG = 10;
var CLOSE_NORMAL = 1e3;
var CLOSE_PROTOCOL_ERROR = 1002;
var CLOSE_TOO_LARGE = 1009;
/**
* Reads frames off a socket and writes frames back to it.
*/
var WebSocketConnection = class {
	#socket;
	#handlers;
	/** Bytes that arrived but do not make a whole frame yet. */
	#buffer = Buffer.alloc(0);
	/** The pieces of a message that was split over several frames. */
	#fragments = [];
	/** The opcode of the message being assembled. */
	#fragmentOpcode = null;
	/** Whether the connection is still usable. */
	#closed = false;
	/** Whether the end of the connection has been reported. */
	#finished = false;
	constructor(socket, handlers) {
		this.#socket = socket;
		this.#handlers = handlers;
		socket.on("data", (chunk) => this.#onData(chunk));
		socket.on("error", () => this.#finish());
		socket.on("close", () => this.#finish());
	}
	/** Sends a text message. */
	send(text) {
		if (this.#closed) return;
		this.#write(OPCODE_TEXT, Buffer.from(text, "utf8"));
	}
	/** Asks the other side to close, and closes this end too. */
	close(code = CLOSE_NORMAL, reason = "") {
		if (this.#closed) return;
		const reasonBytes = Buffer.from(reason, "utf8");
		const payload = Buffer.alloc(2 + reasonBytes.length);
		payload.writeUInt16BE(code, 0);
		reasonBytes.copy(payload, 2);
		this.#write(OPCODE_CLOSE, payload);
		this.#closed = true;
		this.#socket.end();
		this.#finish();
	}
	/** Whether the connection is still open. */
	get closed() {
		return this.#closed;
	}
	#onData(chunk) {
		if (this.#closed) return;
		this.#buffer = this.#buffer.length ? Buffer.concat([this.#buffer, chunk]) : chunk;
		while (!this.#closed) {
			const frame = this.#readFrame();
			if (!frame) return;
			this.#handleFrame(frame);
		}
	}
	/**
	* Reads one frame off the buffer, or returns null when there is not a
	* whole one yet.
	*/
	#readFrame() {
		if (this.#buffer.length < 2) return null;
		const first = this.#buffer[0];
		const second = this.#buffer[1];
		const fin = (first & 128) !== 0;
		const opcode = first & 15;
		const masked = (second & 128) !== 0;
		let length = second & 127;
		let offset = 2;
		if (length === 126) {
			if (this.#buffer.length < offset + 2) return null;
			length = this.#buffer.readUInt16BE(offset);
			offset += 2;
		} else if (length === 127) {
			if (this.#buffer.length < offset + 8) return null;
			const big = this.#buffer.readBigUInt64BE(offset);
			if (big > BigInt(MAX_MESSAGE_BYTES)) {
				this.close(CLOSE_TOO_LARGE, "Message too large");
				return null;
			}
			length = Number(big);
			offset += 8;
		}
		if (!masked) {
			this.close(CLOSE_PROTOCOL_ERROR, "Unmasked frame");
			return null;
		}
		if (this.#buffer.length < offset + 4) return null;
		const mask = this.#buffer.subarray(offset, offset + 4);
		offset += 4;
		if (this.#buffer.length < offset + length) return null;
		const payload = Buffer.alloc(length);
		this.#buffer.copy(payload, 0, offset, offset + length);
		for (let index = 0; index < payload.length; index++) payload[index] ^= mask[index % 4];
		this.#buffer = this.#buffer.subarray(offset + length);
		return {
			fin,
			opcode,
			payload
		};
	}
	#handleFrame(frame) {
		switch (frame.opcode) {
			case OPCODE_PING:
				this.#write(OPCODE_PONG, frame.payload);
				return;
			case OPCODE_PONG: return;
			case OPCODE_CLOSE: {
				const code = frame.payload.length >= 2 ? frame.payload.readUInt16BE(0) : CLOSE_NORMAL;
				this.close(code);
				return;
			}
			case OPCODE_BINARY:
				this.close(CLOSE_PROTOCOL_ERROR, "Binary frames are not supported");
				return;
			case OPCODE_TEXT:
			case OPCODE_CONTINUATION: break;
			default:
				this.close(CLOSE_PROTOCOL_ERROR, "Unknown opcode");
				return;
		}
		if (frame.opcode !== OPCODE_CONTINUATION && (frame.opcode & 8) !== 0) {
			this.close(CLOSE_PROTOCOL_ERROR, "Split control frame");
			return;
		}
		if (frame.opcode === OPCODE_CONTINUATION) {
			if (this.#fragmentOpcode === null) {
				this.close(CLOSE_PROTOCOL_ERROR, "Unexpected continuation");
				return;
			}
		} else {
			this.#fragmentOpcode = frame.opcode;
			this.#fragments = [];
		}
		this.#fragments.push(frame.payload);
		if (this.#fragments.reduce((total, part) => total + part.length, 0) > MAX_MESSAGE_BYTES) {
			this.close(CLOSE_TOO_LARGE, "Message too large");
			return;
		}
		if (!frame.fin) return;
		const complete = Buffer.concat(this.#fragments);
		const opcode = this.#fragmentOpcode ?? OPCODE_TEXT;
		this.#fragments = [];
		this.#fragmentOpcode = null;
		if (opcode !== OPCODE_TEXT) return;
		this.#handlers.onMessage(complete.toString("utf8"));
	}
	#write(opcode, payload) {
		if (this.#socket.destroyed) return;
		const length = payload.length;
		let header;
		if (length < 126) {
			header = Buffer.alloc(2);
			header[1] = length;
		} else if (length < 65536) {
			header = Buffer.alloc(4);
			header[1] = 126;
			header.writeUInt16BE(length, 2);
		} else {
			header = Buffer.alloc(10);
			header[1] = 127;
			header.writeBigUInt64BE(BigInt(length), 2);
		}
		header[0] = 128 | opcode;
		this.#socket.write(Buffer.concat([header, payload]));
	}
	#finish() {
		if (this.#finished) return;
		this.#finished = true;
		this.#closed = true;
		this.#handlers.onClose();
	}
};
/**
* The key the handshake answers with.
*/
function acceptKey(key) {
	return createHash("sha1").update(key + HANDSHAKE_GUID).digest("base64");
}
/**
* Completes a WebSocket handshake.
*
* Returns the connection when the request was a valid handshake, and null
* when it was not — in which case the socket has already been told to go
* away.
*/
function acceptUpgrade(request, socket, head, handlers) {
	const key = request.headers["sec-websocket-key"];
	const version = request.headers["sec-websocket-version"];
	const upgrade = request.headers.upgrade;
	if (typeof upgrade !== "string" || upgrade.toLowerCase() !== "websocket" || typeof key !== "string" || version !== "13") {
		socket.write("HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n");
		socket.destroy();
		return null;
	}
	socket.write(`HTTP/1.1 101 Switching Protocols\r
Upgrade: websocket\r
Connection: Upgrade\r
Sec-WebSocket-Accept: ${acceptKey(key)}\r\n\r\n`);
	if ("setNoDelay" in socket && typeof socket.setNoDelay === "function") socket.setNoDelay(true);
	const connection = new WebSocketConnection(socket, handlers);
	if (head && head.length) socket.unshift(head);
	return connection;
}
/** The open sockets, by conversation. */
var clientsByChat = /* @__PURE__ */ new Map();
/** The channel subscription of a conversation, by conversation. */
var subscriptions = /* @__PURE__ */ new Map();
/**
* Handles the upgrade requests of the HTTP server.
*
* Anything that is not a socket on the realtime path is left alone: the
* development server has its own socket for hot reloading, and it has to
* keep working.
*/
function handleUpgrade(request, socket, head) {
	let url;
	try {
		url = new URL(request.url ?? "/", `http://${request.headers.host ?? "localhost"}`);
	} catch {
		return;
	}
	if (url.pathname !== "/ws") return;
	openConnection(request, socket, head, url.searchParams.get("token") ?? "");
}
async function openConnection(request, socket, head, token) {
	const session = await readSessionFromCookieHeader(request.headers.cookie);
	const viewerId = getViewerIdFromSession(session);
	if (viewerId === null) {
		socket.write("HTTP/1.1 401 Unauthorized\r\nConnection: close\r\n\r\n");
		socket.destroy();
		return;
	}
	const chat = await getChatByToken(token);
	if (!chat) {
		socket.write("HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n");
		socket.destroy();
		return;
	}
	if (!await isParticipant(chat.id, viewerId)) {
		socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
		socket.destroy();
		return;
	}
	const partner = await getPartner(chat.id, viewerId);
	if (!partner) {
		socket.write("HTTP/1.1 404 Not Found\r\nConnection: close\r\n\r\n");
		socket.destroy();
		return;
	}
	let connection = null;
	connection = acceptUpgrade(request, socket, head, {
		onMessage: (text) => {
			if (connection) handleFrame(chat, viewerId, connection, text);
		},
		onClose: () => {
			if (connection) removeClient(chat.id, viewerId, connection);
		}
	});
	if (!connection) return;
	const client = {
		connection,
		viewerId,
		chatId: chat.id
	};
	addClient(chat.id, client);
	send(connection, {
		type: "ready",
		chatId: chat.id,
		partner,
		status: chat.status === "pending" ? "pending" : "active"
	});
}
function addClient(chatId, client) {
	const clients = clientsByChat.get(chatId) ?? /* @__PURE__ */ new Set();
	clients.add(client);
	clientsByChat.set(chatId, clients);
	if (!subscriptions.has(chatId)) subscribeToChatEvents(chatId, (frame) => {
		for (const other of clientsByChat.get(chatId) ?? []) send(other.connection, frame);
	}).then((unsubscribe) => {
		subscriptions.set(chatId, unsubscribe);
	});
}
function removeClient(chatId, viewerId, connection) {
	const clients = clientsByChat.get(chatId);
	if (!clients) return;
	for (const client of clients) if (client.connection === connection && client.viewerId === viewerId) clients.delete(client);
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
async function handleFrame(chat, viewerId, connection, text) {
	let frame;
	try {
		frame = JSON.parse(text);
	} catch {
		return;
	}
	if (!frame || typeof frame !== "object" || typeof frame.type !== "string") return;
	if (frame.type === "ping") {
		send(connection, { type: "pong" });
		return;
	}
	if (frame.type !== "send") return;
	const body = String(frame.body ?? "").trim();
	if (!body) {
		send(connection, {
			type: "error",
			code: "empty",
			message: "Write something first."
		});
		return;
	}
	if (body.length > 2e3) {
		send(connection, {
			type: "error",
			code: "too-long",
			message: `That message is too long. Keep it under ${MAX_MESSAGE_LENGTH} characters.`
		});
		return;
	}
	const current = await getChatById(chat.id);
	if (!current) {
		send(connection, {
			type: "error",
			code: "gone",
			message: "That conversation is no longer there."
		});
		return;
	}
	if (!canSendMessages(current, viewerId)) {
		send(connection, {
			type: "error",
			code: "not-allowed",
			message: "You cannot write in this conversation yet."
		});
		return;
	}
	const message = await writeMessage(current, viewerId, body);
	const clients = clientsByChat.get(chat.id);
	if (clients) {
		for (const client of clients) if (client.viewerId === viewerId) send(client.connection, {
			type: "sent",
			clientId: frame.clientId ?? null,
			message
		});
	}
}
function send(connection, frame) {
	connection.send(JSON.stringify(frame));
}
/**
* The servers the realtime server is already attached to.
*
* A server can be handed over more than once — the development server is
* attached by the plugin, and the built server by the boot — and attaching
* twice would answer a handshake twice.
*/
var attachedServers = /* @__PURE__ */ new WeakSet();
/**
* Attaches the realtime server to an HTTP server.
*
* The development server and the built server both call this, which is why
* it takes the server rather than making one.
*/
function attachRealtimeServer(server) {
	if (attachedServers.has(server)) return;
	attachedServers.add(server);
	server.on("upgrade", (request, socket, head) => {
		handleUpgrade(request, socket, head);
	});
}
//#endregion
//#region src/lib/server/realtime-boot.ts
/**
* Starts the realtime server with the server it belongs to.
*
* The Node adapter creates the HTTP server in its own entry file, after the
* server modules have been loaded, and hands it to the framework. There is
* no other way to reach that server from here: the framework does not pass
* it to the application, and the application cannot ask for it.
*
* So the one function that makes a server is wrapped instead. The wrapper
* attaches the realtime server to the server the moment it is made, which
* is exactly when the socket has to be ready.
*
* The wrapper is installed when this module is loaded, which the hooks
* arrange: the hooks are loaded while the server is starting, and the
* adapter creates the HTTP server after that. If the adapter ever changed
* the order, the wrapper would find no server to attach to and the chat
* would fall back to polling — which is why the page has one.
*/
var createServer = http.createServer;
http.createServer = function createServerWithRealtime(...args) {
	const server = createServer.apply(this, args);
	attachRealtimeServer(server);
	return server;
};
//#endregion
//#region src/hooks.server.ts
var handle = async ({ event, resolve }) => {
	event.locals.supabase = createClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_PUBLISHABLE_KEY);
	event.locals.valkey = valkey;
	startPostWriteBehind(event.locals.valkey, event.locals.supabase);
	const secureCookie = event.url.protocol === "https:";
	const cookieJar = {
		read: (name) => event.cookies.get(name),
		names: () => event.cookies.getAll().map(({ name }) => name),
		write: (name, value, options) => {
			event.cookies.set(name, value, {
				...options,
				path: options.path ?? "/"
			});
		}
	};
	event.locals.session = lockSessionIdentity(await getIronSession(cookieJar, getSessionOptions(secureCookie)));
	return resolve(event);
};

export { handle };
//# sourceMappingURL=hooks.server.js-GiRGj5OC.js.map
