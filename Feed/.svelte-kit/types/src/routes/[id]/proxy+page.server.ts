// @ts-nocheck
import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getCachedProfile } from '$lib/server/profile-cache';

export const load = async ({ params, locals }: Parameters<PageServerLoad>[0]) => {
	const userId = locals.session.userId;

	if (userId && params.id !== userId) {
		throw redirect(303, `/${userId}`);
	}
	const profileId = Number(params.id);
	if (!Number.isInteger(profileId)) throw redirect(303, '/');

	const FullUser = await getCachedProfile(locals.valkey, profileId);

	if (!FullUser) {
		throw redirect(303, '/');
	}	

	return { isGuest: !userId, userId: userId ?? null, profile: FullUser };
};
