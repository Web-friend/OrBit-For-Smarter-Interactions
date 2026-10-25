import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

// Account creation now lives at /sign-up. Keep this old path working for
// bookmarks and links that still point at the original onboarding route.
export const load: PageServerLoad = () => {
	throw redirect(303, '/sign-up');
};
