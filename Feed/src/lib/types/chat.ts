import type { SocialUser } from './social';

/**
 * A message in a conversation.
 *
 * The type is shared by the server, which stores the messages, and the
 * browser, which renders them. The transport is not part of it: today the
 * messages travel with a form post, and the websocket layer that comes later
 * will hand over exactly the same shape.
 */
export type ChatMessage = {
	/** Unique per message, so the list can be keyed and re-ordered safely. */
	id: string;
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
	/** The id of the other person in the conversation. */
	chatId: number;
	/** The other person in the conversation. */
	partner: ChatPartner;
	/** The messages of the conversation, oldest first. */
	messages: ChatMessage[];
};

/**
 * The data of the conversations page.
 *
 * See `ChatPageData` for why it is written down here.
 */
export type ConversationsPageData = {
	/** The account the section belongs to. */
	viewerId: number;
	/** The viewer's own friends, the conversations they can open. */
	friends: SocialUser[];
};
