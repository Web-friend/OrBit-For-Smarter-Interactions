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
import { createHash } from 'node:crypto';
import type { IncomingMessage } from 'node:http';
import type { Duplex } from 'node:stream';

/** The magic string every WebSocket handshake mixes into its key. */
const HANDSHAKE_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

/** The largest message the server accepts, in bytes. */
const MAX_MESSAGE_BYTES = 1024 * 1024;

const OPCODE_CONTINUATION = 0x0;
const OPCODE_TEXT = 0x1;
const OPCODE_BINARY = 0x2;
const OPCODE_CLOSE = 0x8;
const OPCODE_PING = 0x9;
const OPCODE_PONG = 0xa;

const CLOSE_NORMAL = 1000;
const CLOSE_PROTOCOL_ERROR = 1002;
const CLOSE_TOO_LARGE = 1009;

/** What the server does with a connection that is open. */
export type SocketHandlers = {
	/** A whole text message arrived. */
	onMessage: (text: string) => void | Promise<void>;
	/** The connection is gone, for whatever reason. */
	onClose: () => void;
};

/**
 * A frame that was read off the wire.
 */
type Frame = {
	fin: boolean;
	opcode: number;
	payload: Buffer;
};

/**
 * Reads frames off a socket and writes frames back to it.
 */
export class WebSocketConnection {
	readonly #socket: Duplex;
	readonly #handlers: SocketHandlers;

	/** Bytes that arrived but do not make a whole frame yet. */
	#buffer: Buffer = Buffer.alloc(0);
	/** The pieces of a message that was split over several frames. */
	#fragments: Buffer[] = [];
	/** The opcode of the message being assembled. */
	#fragmentOpcode: number | null = null;
	/** Whether the connection is still usable. */
	#closed = false;
	/** Whether the end of the connection has been reported. */
	#finished = false;

	constructor(socket: Duplex, handlers: SocketHandlers) {
		this.#socket = socket;
		this.#handlers = handlers;

		socket.on('data', (chunk: Buffer) => this.#onData(chunk));
		socket.on('error', () => this.#finish());
		socket.on('close', () => this.#finish());
	}

	/** Sends a text message. */
	send(text: string): void {
		if (this.#closed) return;
		this.#write(OPCODE_TEXT, Buffer.from(text, 'utf8'));
	}

	/** Asks the other side to close, and closes this end too. */
	close(code: number = CLOSE_NORMAL, reason = ''): void {
		if (this.#closed) return;

		const reasonBytes = Buffer.from(reason, 'utf8');
		const payload = Buffer.alloc(2 + reasonBytes.length);
		payload.writeUInt16BE(code, 0);
		reasonBytes.copy(payload, 2);

		this.#write(OPCODE_CLOSE, payload);
		this.#closed = true;
		this.#socket.end();
		this.#finish();
	}

	/** Whether the connection is still open. */
	get closed(): boolean {
		return this.#closed;
	}

	#onData(chunk: Buffer): void {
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
	#readFrame(): Frame | null {
		if (this.#buffer.length < 2) return null;

		const first = this.#buffer[0];
		const second = this.#buffer[1];

		const fin = (first & 0x80) !== 0;
		const opcode = first & 0x0f;
		const masked = (second & 0x80) !== 0;
		let length = second & 0x7f;
		let offset = 2;

		if (length === 126) {
			if (this.#buffer.length < offset + 2) return null;
			length = this.#buffer.readUInt16BE(offset);
			offset += 2;
		} else if (length === 127) {
			if (this.#buffer.length < offset + 8) return null;
			const big = this.#buffer.readBigUInt64BE(offset);
			if (big > BigInt(MAX_MESSAGE_BYTES)) {
				this.close(CLOSE_TOO_LARGE, 'Message too large');
				return null;
			}
			length = Number(big);
			offset += 8;
		}

		// A client has to mask what it sends.
		if (!masked) {
			this.close(CLOSE_PROTOCOL_ERROR, 'Unmasked frame');
			return null;
		}

		if (this.#buffer.length < offset + 4) return null;
		const mask = this.#buffer.subarray(offset, offset + 4);
		offset += 4;

		if (this.#buffer.length < offset + length) return null;

		const payload = Buffer.alloc(length);
		this.#buffer.copy(payload, 0, offset, offset + length);
		for (let index = 0; index < payload.length; index++) {
			payload[index] ^= mask[index % 4];
		}

		this.#buffer = this.#buffer.subarray(offset + length);
		return { fin, opcode, payload };
	}

	#handleFrame(frame: Frame): void {
		switch (frame.opcode) {
			case OPCODE_PING:
				this.#write(OPCODE_PONG, frame.payload);
				return;
			case OPCODE_PONG:
				return;
			case OPCODE_CLOSE: {
				const code = frame.payload.length >= 2 ? frame.payload.readUInt16BE(0) : CLOSE_NORMAL;
				this.close(code);
				return;
			}
			case OPCODE_BINARY:
				this.close(CLOSE_PROTOCOL_ERROR, 'Binary frames are not supported');
				return;
			case OPCODE_TEXT:
			case OPCODE_CONTINUATION:
				break;
			default:
				this.close(CLOSE_PROTOCOL_ERROR, 'Unknown opcode');
				return;
		}

		// A control frame may not be split and may not be long.
		if (frame.opcode !== OPCODE_CONTINUATION && (frame.opcode & 0x8) !== 0) {
			this.close(CLOSE_PROTOCOL_ERROR, 'Split control frame');
			return;
		}

		if (frame.opcode === OPCODE_CONTINUATION) {
			if (this.#fragmentOpcode === null) {
				this.close(CLOSE_PROTOCOL_ERROR, 'Unexpected continuation');
				return;
			}
		} else {
			this.#fragmentOpcode = frame.opcode;
			this.#fragments = [];
		}

		this.#fragments.push(frame.payload);

		if (this.#fragments.reduce((total, part) => total + part.length, 0) > MAX_MESSAGE_BYTES) {
			this.close(CLOSE_TOO_LARGE, 'Message too large');
			return;
		}

		if (!frame.fin) return;

		const complete = Buffer.concat(this.#fragments);
		const opcode = this.#fragmentOpcode ?? OPCODE_TEXT;
		this.#fragments = [];
		this.#fragmentOpcode = null;

		if (opcode !== OPCODE_TEXT) return;

		void this.#handlers.onMessage(complete.toString('utf8'));
	}

	#write(opcode: number, payload: Buffer): void {
		if (this.#socket.destroyed) return;

		const length = payload.length;
		let header: Buffer;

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

		header[0] = 0x80 | opcode;
		this.#socket.write(Buffer.concat([header, payload]));
	}

	#finish(): void {
		// The end of the connection is reported once, whether it was the other
		// side that hung up or this side that closed it.
		if (this.#finished) return;
		this.#finished = true;
		this.#closed = true;
		this.#handlers.onClose();
	}
}

/**
 * The key the handshake answers with.
 */
function acceptKey(key: string): string {
	return createHash('sha1').update(key + HANDSHAKE_GUID).digest('base64');
}

/**
 * Completes a WebSocket handshake.
 *
 * Returns the connection when the request was a valid handshake, and null
 * when it was not — in which case the socket has already been told to go
 * away.
 */
export function acceptUpgrade(
	request: IncomingMessage,
	socket: Duplex,
	head: Buffer,
	handlers: SocketHandlers
): WebSocketConnection | null {
	const key = request.headers['sec-websocket-key'];
	const version = request.headers['sec-websocket-version'];
	const upgrade = request.headers.upgrade;

	if (
		typeof upgrade !== 'string' ||
		upgrade.toLowerCase() !== 'websocket' ||
		typeof key !== 'string' ||
		version !== '13'
	) {
		socket.write('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');
		socket.destroy();
		return null;
	}

	socket.write(
		'HTTP/1.1 101 Switching Protocols\r\n' +
			'Upgrade: websocket\r\n' +
			'Connection: Upgrade\r\n' +
			`Sec-WebSocket-Accept: ${acceptKey(key)}\r\n\r\n`
	);

	// Sockets that support it are told to send their packets straight away.
	if ('setNoDelay' in socket && typeof socket.setNoDelay === 'function') {
		socket.setNoDelay(true);
	}

	const connection = new WebSocketConnection(socket, handlers);

	// Anything that arrived with the handshake is the first of the message.
	if (head && head.length) {
		socket.unshift(head);
	}

	return connection;
}
