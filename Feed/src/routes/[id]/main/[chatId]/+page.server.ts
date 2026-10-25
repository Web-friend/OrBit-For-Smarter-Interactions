import { fail, redirect, type ActionFailure } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getViewerId, rememberChat } from '$lib/server/session';
import {
	acceptChat,
	canSendMessages,
	declineChat,
	findChatBetween,
	getOrCreateChat,
	INITIAL_MESSAGE_COUNT,
	PAGE_SIZE,
	readMessages,
	writeMessage
} from '$lib/server/chat';
import { getViewerFriends } from '$lib/server/chat';
import { MAX_MESSAGE_LENGTH } from '$lib/limits';
import type { ChatPageData } from '$lib/types/chat';

/** The columns of a conversation row, as the queries hand them back. */
type ChatRow = {
	id: number;
	token: string;
	status: string;
	requesterId: number | null;
	createdAt: string;
	updatedAt: string;
};

/**
 * The conversation the page is showing.
 *
 * The route carries two ids: `[id]` is the account the section belongs to
 * and `[chatId]` is the person being talked to. The first one has to be the
 * visitor, because the section is theirs; the second one is the other side
 * of the conversation.
 */
export const load: PageServerLoad = async ({ params, locals }): Promise<ChatPageData> => {
	const viewerId = getViewerId(locals);
	if (viewerId === null) throw redirect(303, '/Auth');

	// The section belongs to the visitor, so a link to somebody else's copy of
	// it is sent to the visitor's own.
	if (Number(params.id) !== viewerId) {
		throw redirect(303, `/${viewerId}/main/${params.chatId}`);
	}

	const partnerId = Number(params.chatId);
	if (!Number.isInteger(partnerId) || partnerId <= 0 || partnerId === viewerId) {
		throw redirect(303, `/${viewerId}/main`);
	}

	// The conversation is opened here, if it is not open already. The token
	// that goes with it is put in the session, so the socket handshake can
	// prove which conversation it opens.
	const { chat, partner, status } = await getOrCreateChat(viewerId, partnerId);
	await rememberChat(locals, { token: chat.token, chatId: chat.id, partnerId: partner.id });

	const { messages } = await readMessages(chat, viewerId, { limit: INITIAL_MESSAGE_COUNT });

	return {
		viewerId,
		chatId: chat.id,
		partner,
		status,
		token: chat.token,
		messages,
		requested: chat.requesterId === viewerId,
		canSend: canSendMessages(chat, viewerId)
	};
};

/**
 * The conversation the action is about, with the visitor's own view of it.
 *
 * A conversation that does not involve the visitor is refused, so a form
 * post cannot be aimed at somebody else's conversation. The refusal is
 * returned rather than thrown: a thrown failure is an error, and this is
 * not one.
 */
type ConversationResult =
	| { ok: true; viewerId: number; chat: ChatRow }
	| { ok: false; failure: ActionFailure<{ success: false; message: string }> };

async function conversationFor(
	params: { id: string; chatId: string },
	locals: App.Locals
): Promise<ConversationResult> {
	const viewerId = getViewerId(locals);
	if (viewerId === null) {
		return { ok: false, failure: fail(401, { success: false, message: 'Sign in to continue.' }) };
	}
	if (Number(params.id) !== viewerId) {
		return {
			ok: false,
			failure: fail(403, { success: false, message: 'This conversation is not yours.' })
		};
	}

	const partnerId = Number(params.chatId);
	if (!Number.isInteger(partnerId) || partnerId <= 0) {
		return {
			ok: false,
			failure: fail(400, { success: false, message: 'That conversation is not valid.' })
		};
	}

	const chat = await findChatBetween(viewerId, partnerId);
	if (!chat) {
		return {
			ok: false,
			failure: fail(404, { success: false, message: 'That conversation is no longer there.' })
		};
	}

	return { ok: true, viewerId, chat };
}

export const actions: Actions = {
	/**
	 * The viewer's own friends, for the friends panel.
	 *
	 * The list always belongs to the visitor: a panel on a profile page never
	 * hands over somebody else's connections.
	 */
	loadFriends: async ({ locals }) => {
		const viewerId = getViewerId(locals);
		if (viewerId === null) {
			return fail(401, { message: 'Sign in to see your friends.' });
		}

		return { success: true, friends: await getViewerFriends(viewerId) };
	},

	/**
	 * Sends a message.
	 *
	 * This is the way out for a browser whose socket is not open, and the
	 * way the socket falls back to when the page is opened without it. The
	 * socket and this action write through the same function, so a message
	 * is a message whichever way it arrived.
	 */
	sendMessage: async ({ request, params, locals }) => {
		const conversation = await conversationFor(params, locals);
		if (!conversation.ok) return conversation.failure;
		const { viewerId, chat } = conversation;

		if (!canSendMessages(chat, viewerId)) {
			return fail(403, {
				success: false,
				message: 'You cannot write in this conversation yet.'
			});
		}

		const formData = await request.formData();
		const body = String(formData.get('body') ?? '').trim();
		if (!body) {
			return fail(400, { success: false, message: 'Write something first.' });
		}
		if (body.length > MAX_MESSAGE_LENGTH) {
			return fail(400, {
				success: false,
				message: `That message is too long. Keep it under ${MAX_MESSAGE_LENGTH} characters.`
			});
		}

		try {
			const message = await writeMessage(chat, viewerId, body);
			return { success: true, message };
		} catch (cause) {
			console.error('Could not store the chat message:', cause);
			return fail(503, { success: false, message: 'Could not send the message. Please try again.' });
		}
	},

	/**
	 * The page of messages before the oldest one on screen.
	 *
	 * The cursor is the id of the oldest message the browser has, so the
	 * pages follow one another without a gap and without a repeat.
	 */
	loadOlder: async ({ request, params, locals }) => {
		const conversation = await conversationFor(params, locals);
		if (!conversation.ok) return conversation.failure;
		const { viewerId, chat } = conversation;

		const formData = await request.formData();
		const before = Number(formData.get('before'));
		if (!Number.isInteger(before) || before <= 0) {
			return fail(400, { success: false, message: 'That page is not valid.' });
		}

		const { messages, hasMore } = await readMessages(chat, viewerId, {
			before,
			limit: PAGE_SIZE
		});

		return { success: true, messages, hasMore };
	},

	/** Opens a conversation that was waiting for an answer. */
	acceptChat: async ({ params, locals }) => {
		const conversation = await conversationFor(params, locals);
		if (!conversation.ok) return conversation.failure;
		const { viewerId, chat } = conversation;

		if (chat.requesterId === viewerId) {
			return fail(403, {
				success: false,
				message: 'You cannot accept your own request.'
			});
		}

		if (chat.status !== 'pending') {
			return fail(409, {
				success: false,
				message: 'That conversation is no longer waiting for an answer.'
			});
		}

		const updated = await acceptChat(chat.id, viewerId);
		if (!updated) {
			return fail(404, { success: false, message: 'That conversation is no longer there.' });
		}

		return { success: true, status: 'active' };
	},

	/** Turns a conversation down. */
	declineChat: async ({ params, locals }) => {
		const conversation = await conversationFor(params, locals);
		if (!conversation.ok) return conversation.failure;
		const { viewerId, chat } = conversation;

		if (chat.requesterId === viewerId) {
			return fail(403, {
				success: false,
				message: 'You cannot decline your own request.'
			});
		}

		if (chat.status !== 'pending') {
			return fail(409, {
				success: false,
				message: 'That conversation is no longer waiting for an answer.'
			});
		}

		const updated = await declineChat(chat.id, viewerId);
		if (!updated) {
			return fail(404, { success: false, message: 'That conversation is no longer there.' });
		}

		return { success: true, status: 'declined' };
	}
};
