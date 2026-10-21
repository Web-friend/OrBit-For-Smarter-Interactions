// @ts-nocheck
import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import { getViewerId } from '$lib/server/session';
import { getChatMessages, saveChatMessage } from '$lib/server/chat';
import { getFriends } from '$lib/server/social';
import { MAX_MESSAGE_LENGTH } from '$lib/limits';
import type { ChatPageData } from '$lib/types/chat';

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
function resolveConversation(
	params: { id: string; chatId: string },
	viewerId: number
): number | null {
	const chatId = Number(params.chatId);
	if (!Number.isInteger(chatId) || chatId <= 0) return null;
	if (chatId === viewerId) return null;

	return chatId;
}

export const load = async ({ params, locals }: Parameters<PageServerLoad>[0]): Promise<ChatPageData> => {
	const viewerId = getViewerId(locals);
	if (viewerId === null) throw redirect(303, '/Auth');

	// The section belongs to the visitor, so a link to somebody else's copy of
	// it is sent to the visitor's own.
	if (Number(params.id) !== viewerId) {
		throw redirect(303, `/${viewerId}/main/${params.chatId}`);
	}

	const chatId = resolveConversation(params, viewerId);
	if (chatId === null) throw redirect(303, `/${viewerId}/main`);

	// The friend list holds the accepted connections, so it answers both
	// questions at once: who the other person is, and whether there is a
	// conversation with them at all.
	const friends = await getFriends(viewerId);
	const partner = friends.find((friend) => friend.id === chatId);
	if (!partner) throw redirect(303, `/${viewerId}/main`);

	const messages = await getChatMessages(viewerId, chatId);

	return {
		viewerId,
		chatId,
		partner,
		messages
	};
};

export const actions = {
	/**
	 * The viewer's own friends, for the friends panel.
	 *
	 * The list always belongs to the visitor: a panel on a profile page never
	 * hands over somebody else's connections.
	 */
	loadFriends: async ({ locals }: import('./$types').RequestEvent) => {
		const viewerId = getViewerId(locals);
		if (viewerId === null) {
			return fail(401, { message: 'Sign in to see your friends.' });
		}

		return { success: true, friends: await getFriends(viewerId) };
	},

	/**
	 * Sends a message to the person in the conversation.
	 *
	 * The message is stored and the page is reloaded with it. The websocket
	 * layer that comes later will push the same message into the window
	 * instead.
	 */
	sendMessage: async ({ request, params, locals }: import('./$types').RequestEvent) => {
		const viewerId = getViewerId(locals);
		if (viewerId === null) {
			return fail(401, { success: false, message: 'Sign in to send a message.' });
		}

		if (Number(params.id) !== viewerId) {
			return fail(403, { success: false, message: 'This conversation is not yours.' });
		}

		const chatId = resolveConversation(params, viewerId);
		if (chatId === null) {
			return fail(400, { success: false, message: 'That conversation is not valid.' });
		}

		// A message only goes to a friend. The list of accepted connections is
		// the check, so a request cannot open a conversation with a stranger.
		const friends = await getFriends(viewerId);
		if (!friends.some((friend) => friend.id === chatId)) {
			return fail(403, { success: false, message: 'You can only message your friends.' });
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
			const message = await saveChatMessage(viewerId, chatId, viewerId, body);
			return { success: true, message };
		} catch (cause) {
			console.error('Could not store the chat message:', cause);
			return fail(503, { success: false, message: 'Could not send the message. Please try again.' });
		}
	}
};
;null as any as Actions;