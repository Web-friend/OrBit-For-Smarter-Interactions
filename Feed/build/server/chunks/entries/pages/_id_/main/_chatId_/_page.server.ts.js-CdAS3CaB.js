import { a as getViewerId } from '../../../../../chunks/session.js-DincdRvY.js';
import { a as getFriends } from '../../../../../chunks/social.js-BtRyXE02.js';
import { M as MAX_MESSAGE_LENGTH } from '../../../../../chunks/limits.js-BySSZsDE.js';
import { v as valkey } from '../../../../../chunks/valkey.js-BnQNbzaB.js';
import { y as fail, z as redirect } from '../../../../../chunks/utils.js-C0tMACF7.js';
import { randomUUID } from 'node:crypto';

//#region src/lib/server/chat.ts
/**
* Conversations between two people.
*
* A conversation is identified by the two accounts in it, not by an id of its
* own: the key is the pair of user ids, sorted, so both people land on the
* same conversation no matter who opens it.
*
* The messages live in Valkey for now, as a capped list per conversation.
* That keeps the transport in one place: the chat window reads and writes
* through these functions, so the websocket layer that comes later can push
* into the same store, or a database table can take it over, without the
* window changing.
*/
/** How long a conversation is kept after the last message. */
var CHAT_TTL_SECONDS = 2592e3;
/**
* The Valkey key for the conversation between two accounts.
*
* The ids are sorted, so the key is the same whichever person asks for it.
*/
function chatKey(first, second) {
	return `chat:${Math.min(first, second)}:${Math.max(first, second)}:messages`;
}
function parseMessage(raw) {
	try {
		const message = JSON.parse(raw);
		if (typeof message.id !== "string") return null;
		if (typeof message.senderId !== "number") return null;
		if (typeof message.body !== "string") return null;
		if (typeof message.sentAt !== "string") return null;
		return {
			id: message.id,
			senderId: message.senderId,
			body: message.body,
			sentAt: message.sentAt
		};
	} catch {
		return null;
	}
}
/**
* The messages of a conversation, oldest first.
*
* Only the newest `limit` messages are read, because the list is capped from
* the other end: the oldest messages are the ones that fall off.
*/
async function getChatMessages(first, second, limit = 100) {
	const key = chatKey(first, second);
	return (await valkey.lrange(key, -limit, -1)).map(parseMessage).filter((message) => message !== null);
}
/**
* Adds a message to a conversation and returns it.
*
* The message is appended to the end of the list, and the list is trimmed
* back to its cap, so a long conversation cannot grow without bound.
*/
async function saveChatMessage(first, second, senderId, body) {
	const key = chatKey(first, second);
	const message = {
		id: randomUUID(),
		senderId,
		body,
		sentAt: (/* @__PURE__ */ new Date()).toISOString()
	};
	await valkey.multi().rpush(key, JSON.stringify(message)).ltrim(key, -200, -1).expire(key, CHAT_TTL_SECONDS).exec();
	return message;
}
//#endregion
//#region src/routes/[id]/main/[chatId]/+page.server.ts
/**
* The conversation the page is showing.
*
* The route carries two ids: `[id]` is the account the section belongs to and
* `[chatId]` is the person being talked to. The first one has to be the
* visitor, because the section is theirs; the second one has to be one of
* their friends, because a conversation is a conversation with a friend.
*
* Returns the id of the other person, or `null` when the route does not
* describe a conversation at all.
*/
function resolveConversation(params, viewerId) {
	const chatId = Number(params.chatId);
	if (!Number.isInteger(chatId) || chatId <= 0) return null;
	if (chatId === viewerId) return null;
	return chatId;
}
var load = async ({ params, locals }) => {
	const viewerId = getViewerId(locals);
	if (viewerId === null) throw redirect(303, "/Auth");
	if (Number(params.id) !== viewerId) throw redirect(303, `/${viewerId}/main/${params.chatId}`);
	const chatId = resolveConversation(params, viewerId);
	if (chatId === null) throw redirect(303, `/${viewerId}/main`);
	const partner = (await getFriends(viewerId)).find((friend) => friend.id === chatId);
	if (!partner) throw redirect(303, `/${viewerId}/main`);
	return {
		viewerId,
		chatId,
		partner,
		messages: await getChatMessages(viewerId, chatId)
	};
};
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
			friends: await getFriends(viewerId)
		};
	},
	/**
	* Sends a message to the person in the conversation.
	*
	* The message is stored and the page is reloaded with it. The websocket
	* layer that comes later will push the same message into the window
	* instead.
	*/
	sendMessage: async ({ request, params, locals }) => {
		const viewerId = getViewerId(locals);
		if (viewerId === null) return fail(401, {
			success: false,
			message: "Sign in to send a message."
		});
		if (Number(params.id) !== viewerId) return fail(403, {
			success: false,
			message: "This conversation is not yours."
		});
		const chatId = resolveConversation(params, viewerId);
		if (chatId === null) return fail(400, {
			success: false,
			message: "That conversation is not valid."
		});
		if (!(await getFriends(viewerId)).some((friend) => friend.id === chatId)) return fail(403, {
			success: false,
			message: "You can only message your friends."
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
				message: await saveChatMessage(viewerId, chatId, viewerId, body)
			};
		} catch (cause) {
			console.error("Could not store the chat message:", cause);
			return fail(503, {
				success: false,
				message: "Could not send the message. Please try again."
			});
		}
	}
};

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	actions: actions,
	load: load
});

export { _page_server_ts as _ };
//# sourceMappingURL=_page.server.ts.js-CdAS3CaB.js.map
