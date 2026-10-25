import { error } from '@sveltejs/kit';
import { dev } from '$app/environment';
import type { LayoutServerLoad } from './$types';

/**
 * The development area exists only while Vite is serving the app.
 *
 * A production build returns a real 404 for every `/dev` route, including the
 * playground that used to live under a separate top-level path. The guard is
 * in the layout so a new dev page cannot forget it.
 */
export const load: LayoutServerLoad = async () => {
	if (!dev) error(404, 'Not found');

	return {};
};
