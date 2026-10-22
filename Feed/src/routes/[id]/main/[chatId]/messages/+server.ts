import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getViewerId } from '$lib/server/session';
import { findChatBetween, readNewerMessages } from '$lib/server/chat';

/**
 * The messages that arrived after a message.
 *
 * This is the fallback for a browser whose socket could not be opened — an
 * ingress that does not forward upgrades, a proxy that strips them, a
 * browser that closed the tab. The page asks for whatever it has not seen
 * yet, and gets it in one answer.
 */
export const GET: RequestHandler = async ({ params, url, locals }) => {
	const viewerId = getViewerId(locals);
	if (viewerId === null) throw error(401, 'Sign in to continue.');
	if (Number(params.id) !== viewerId) {
		throw error(403, 'This conversation is not yours.');
	}

	const partnerId = Number(params.chatId);
	if (!Number.isInteger(partnerId) || partnerId <= 0) {
		throw error(400, 'That conversation is not valid.');
	}

	const chat = await findChatBetween(viewerId, partnerId);
	if (!chat) throw error(404, 'That conversation is no longer there.');

	const after = Number(url.searchParams.get('after') ?? 0);
	if (!Number.isInteger(after) || after < 0) {
		throw error(400, 'That cursor is not valid.');
	}

	// The batch is bigger than a page of the conversation, so a browser that
	// has been away for a while catches up in one answer.
	const messages = await readNewerMessages(chat, viewerId, after, 500);
	return json({ messages });
};
