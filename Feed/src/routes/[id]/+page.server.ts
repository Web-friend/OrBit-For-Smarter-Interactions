import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ params, locals }) => {
	const userId = locals.session.userId;

	if (userId && params.id !== userId) {
		throw redirect(303, `/${userId}`);
	}

	return { isGuest: !userId, userId: userId ?? null };
};
