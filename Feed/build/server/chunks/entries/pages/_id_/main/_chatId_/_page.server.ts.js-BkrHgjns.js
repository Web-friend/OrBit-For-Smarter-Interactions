import { b as getViewerId, c as rememberChat } from '../../../../../chunks/session.js-Cn_fmsIj.js';
import { d as declineChat, e as acceptChat, r as readMessages, c as canSendMessages, w as writeMessage, f as getViewerFriends, h as getOrCreateChat, j as findChatBetween } from '../../../../../chunks/chat.js-DODIyWUM.js';
import { M as MAX_MESSAGE_LENGTH } from '../../../../../chunks/limits.js-BySSZsDE.js';
import { y as fail, z as redirect } from '../../../../../chunks/utils.js-Fhngk_D1.js';

//#region src/routes/[id]/main/[chatId]/+page.server.ts
/**
* The conversation the page is showing.
*
* The route carries two ids: `[id]` is the account the section belongs to
* and `[chatId]` is the person being talked to. The first one has to be the
* visitor, because the section is theirs; the second one is the other side
* of the conversation.
*/
var load = async ({ params, locals }) => {
	const viewerId = getViewerId(locals);
	if (viewerId === null) throw redirect(303, "/Auth");
	if (Number(params.id) !== viewerId) throw redirect(303, `/${viewerId}/main/${params.chatId}`);
	const partnerId = Number(params.chatId);
	if (!Number.isInteger(partnerId) || partnerId <= 0 || partnerId === viewerId) throw redirect(303, `/${viewerId}/main`);
	const { chat, partner, status } = await getOrCreateChat(viewerId, partnerId);
	await rememberChat(locals, {
		token: chat.token,
		chatId: chat.id,
		partnerId: partner.id
	});
	const { messages } = await readMessages(chat, viewerId, { limit: 10 });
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
async function conversationFor(params, locals) {
	const viewerId = getViewerId(locals);
	if (viewerId === null) return {
		ok: false,
		failure: fail(401, {
			success: false,
			message: "Sign in to continue."
		})
	};
	if (Number(params.id) !== viewerId) return {
		ok: false,
		failure: fail(403, {
			success: false,
			message: "This conversation is not yours."
		})
	};
	const partnerId = Number(params.chatId);
	if (!Number.isInteger(partnerId) || partnerId <= 0) return {
		ok: false,
		failure: fail(400, {
			success: false,
			message: "That conversation is not valid."
		})
	};
	const chat = await findChatBetween(viewerId, partnerId);
	if (!chat) return {
		ok: false,
		failure: fail(404, {
			success: false,
			message: "That conversation is no longer there."
		})
	};
	return {
		ok: true,
		viewerId,
		chat
	};
}
var actions = {
	/**
	* The viewer's own friends, for the friends panel.
	*
	* The list always belongs to the visitor: a panel on a profile page never
	* hands over somebody else's connections.
	*/
	loadFriends: async ({ locals }) => {
		const viewerId = getViewerId(locals);
		if (viewerId === null) return fail(401, { message: "Sign in to see your friends." });
		return {
			success: true,
			friends: await getViewerFriends(viewerId)
		};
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
		if (!canSendMessages(chat, viewerId)) return fail(403, {
			success: false,
			message: "You cannot write in this conversation yet."
		});
		const formData = await request.formData();
		const body = String(formData.get("body") ?? "").trim();
		if (!body) return fail(400, {
			success: false,
			message: "Write something first."
		});
		if (body.length > 2e3) return fail(400, {
			success: false,
			message: `That message is too long. Keep it under ${MAX_MESSAGE_LENGTH} characters.`
		});
		try {
			return {
				success: true,
				message: await writeMessage(chat, viewerId, body)
			};
		} catch (cause) {
			console.error("Could not store the chat message:", cause);
			return fail(503, {
				success: false,
				message: "Could not send the message. Please try again."
			});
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
		const before = Number(formData.get("before"));
		if (!Number.isInteger(before) || before <= 0) return fail(400, {
			success: false,
			message: "That page is not valid."
		});
		const { messages, hasMore } = await readMessages(chat, viewerId, {
			before,
			limit: 100
		});
		return {
			success: true,
			messages,
			hasMore
		};
	},
	/** Opens a conversation that was waiting for an answer. */
	acceptChat: async ({ params, locals }) => {
		const conversation = await conversationFor(params, locals);
		if (!conversation.ok) return conversation.failure;
		const { viewerId, chat } = conversation;
		if (!await acceptChat(chat.id, viewerId)) return fail(404, {
			success: false,
			message: "That conversation is no longer there."
		});
		return {
			success: true,
			status: "active"
		};
	},
	/** Turns a conversation down. */
	declineChat: async ({ params, locals }) => {
		const conversation = await conversationFor(params, locals);
		if (!conversation.ok) return conversation.failure;
		const { viewerId, chat } = conversation;
		if (!await declineChat(chat.id, viewerId)) return fail(404, {
			success: false,
			message: "That conversation is no longer there."
		});
		return {
			success: true,
			status: "declined"
		};
	}
};

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	actions: actions,
	load: load
});

export { _page_server_ts as _ };
//# sourceMappingURL=_page.server.ts.js-BkrHgjns.js.map
