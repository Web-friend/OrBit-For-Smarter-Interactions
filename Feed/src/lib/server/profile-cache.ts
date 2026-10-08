import { connectDatabase, db } from '$lib/server/db';
import type { valkey as ValkeyClient } from '$lib/server/valkey';
import type { PublicProfile } from '$lib/types/public-profile';

const PROFILE_CACHE_TTL_SECONDS = 300;

export async function getCachedProfile(valkey: typeof ValkeyClient, profileId: number) {
	const cacheKey = `profile:${profileId}`;
	const cachedProfile = await valkey.get(cacheKey);

	if (cachedProfile) {
		try {
			return JSON.parse(cachedProfile) as PublicProfile;
		} catch {
			await valkey.del(cacheKey);
		}
	}

	await connectDatabase();
	const profile = await (db.orm.public.User.select as any)(
		'id',
		'username',
		'name',
		'description',
		'workspaceType',
		'selectedPlan',
		'skills'
	)
		.where({ id: profileId })
		.first();

	if (profile) {
		await valkey.set(cacheKey, JSON.stringify(profile), 'EX', PROFILE_CACHE_TTL_SECONDS);
	}

	return profile as PublicProfile | null;
}
