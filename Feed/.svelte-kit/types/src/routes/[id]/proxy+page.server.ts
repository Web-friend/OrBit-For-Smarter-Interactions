// @ts-nocheck
import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load = ({ params, locals }: Parameters<PageServerLoad>[0]) => {
	const userId = locals.session.userId;

	if (userId && params.id !== userId) {
		throw redirect(303, `/${userId}`);
	}

	return { isGuest: !userId, userId: userId ?? null };
};
