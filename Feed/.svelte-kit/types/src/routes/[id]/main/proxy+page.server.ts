// @ts-nocheck
import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getViewerId } from '$lib/server/session';
import { listConversations } from '$lib/server/chat';
import type { ConversationsPageData } from '$lib/types/chat';

export const load = async ({ params, locals }: Parameters<PageServerLoad>[0]): Promise<ConversationsPageData> => {
	const viewerId = getViewerId(locals);
	if (viewerId === null) throw redirect(303, '/Auth');

	// The section belongs to the visitor, so a link to somebody else's copy of
	// it is sent to the visitor's own.
	if (Number(params.id) !== viewerId) {
		throw redirect(303, `/${viewerId}/main`);
	}

	return {
		viewerId,
		chats: await listConversations(viewerId)
	};
};
