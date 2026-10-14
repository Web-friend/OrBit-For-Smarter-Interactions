import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
	if (locals.session.userId) {
		throw redirect(303, `/${locals.session.userId}`);
	}

	return { isGuest: true };
};
