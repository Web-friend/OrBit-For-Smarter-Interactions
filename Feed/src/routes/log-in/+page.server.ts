import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

// The login form is served from /Auth. This legacy path used to return a 500
// because it had no page or load function.
export const load: PageServerLoad = () => {
	throw redirect(303, '/Auth');
};
