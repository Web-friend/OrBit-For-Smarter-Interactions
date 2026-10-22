import type { SocialUser } from './social';

/**
 * A message in a conversation.
 *
 * The type is shared by the server, which stores the messages, and the
 * browser, which renders them. The transport is not part of it: today the
 * messages travel with a form post or a socket frame, and both carry
 * exactly the same shape.
 */
export type ChatMessage = {
	/** The id of the message. It is also the pagination cursor. */
	id: number;
	/** The conversation the message belongs to. */
	chatId: number;
	/** The account that sent the message. */
	senderId: number;
	/** The text of the message. */
	body: string;
	/** When it was sent, as an ISO timestamp. */
	sentAt: string;
};

/** The other person in a conversation, as the chat window needs them. */
export type ChatPartner = SocialUser;

/**
 * The state of a conversation.
 *
 * - `active`    the conversation is open, the messages flow both ways.
 * - `pending`   somebody asked for the conversation and the other side has
 *               not answered yet. The messages are held until they do.
 * - `declined`  the other side said no. The conversation is over.
 */
export type ChatStatus = 'active' | 'pending' | 'declined';

/** A conversation as the list of conversations shows it. */
export type ChatSummary = {
	id: number;
	status: ChatStatus;
	partner: ChatPartner;
	/** The newest message, when there is one. */
	lastMessage: ChatMessage | null;
	/** True when the visitor is the one who asked for the conversation. */
	requested: boolean;
};

/**
 * The data of the conversation page.
 *
 * It is written down here, next to the types it is made of, so the page and
 * the load that fills it agree on one shape. The page imports it directly
 * rather than through the generated route types: those are written by
 * `svelte-kit sync`, and a route that was added after the last sync leaves
 * an editor with an empty `data` and a screen full of errors.
 */
export type ChatPageData = {
	/** The account the conversation runs as. */
	viewerId: number;
	/** The id of the conversation. */
	chatId: number;
	/** The other person in the conversation. */
	partner: ChatPartner;
	/** The state of the conversation. */
	status: ChatStatus;
	/**
	 * The secret that opens the socket for this conversation.
	 *
	 * It belongs to the conversation, not to the visitor, so both people can
	 * open the same socket with it.
	 */
	token: string;
	/** The messages that are on screen when the page opens. */
	messages: ChatMessage[];
	/** True when the visitor asked for this conversation. */
	requested: boolean;
	/** True when the visitor may write in this conversation. */
	canSend: boolean;
};

/**
 * The data of the conversations page.
 *
 * See `ChatPageData` for why it is written down here.
 */
export type ConversationsPageData = {
	/** The account the section belongs to. */
	viewerId: number;
	/** The conversations the visitor takes part in. */
	chats: ChatSummary[];
};

/* -------------------------------------------------------------------------
 * The socket protocol
 *
 * Every frame is a JSON object with a `type`. The client sends `send` and
 * `ping`; the server sends `ready`, `message`, `sent`, `request`, `error` and
 * `pong`. Anything the client does not recognise is ignored, so the protocol
 * can grow without breaking an open socket.
 * ---------------------------------------------------------------------- */

/** A frame the browser sends. */
export type ClientFrame =
	| {
			type: 'send';
			/** The text of the message. */
			body: string;
			/** A client-side id, echoed back so the sender can reconcile. */
			clientId?: string;
	  }
	| { type: 'ping' };

/** A frame the server sends. */
export type ServerFrame =
	| {
			type: 'ready';
			chatId: number;
			partner: ChatPartner;
			status: ChatStatus;
	  }
	| { type: 'message'; message: ChatMessage }
	| { type: 'sent'; clientId: string | null; message: ChatMessage }
	| { type: 'request'; chatId: number; partner: ChatPartner }
	| { type: 'error'; code: string; message: string }
	| { type: 'pong' };
