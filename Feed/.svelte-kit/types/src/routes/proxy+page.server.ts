// @ts-nocheck
import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load = ({ locals }: Parameters<PageServerLoad>[0]) => {
	if (locals.session.userId) {
		throw redirect(303, `/${locals.session.userId}`);
	}

	return { isGuest: true };
};
