import { connectDatabase, db } from '$lib/server/db';
import { valkeySafe } from '$lib/server/valkey';
import type { valkey as ValkeyClient } from '$lib/server/valkey';
import type { PublicProfile } from '$lib/types/public-profile';

const PROFILE_CACHE_TTL_SECONDS = 300;

/**
 * Drops the cached copy of a profile.
 *
 * Account settings change the same fields the profile cache holds. Without
 * this, the profile page would keep showing the old name or bio for up to the
 * cache lifetime after a successful save.
 */
export async function invalidateCachedProfile(
	valkey: typeof ValkeyClient,
	profileId: number
): Promise<void> {
	await valkeySafe('profile cache delete', () => valkey.del(`profile:${profileId}`), 0);
}

export async function getCachedProfile(valkey: typeof ValkeyClient, profileId: number) {
	const cacheKey = `profile:${profileId}`;

	// A cache that cannot answer is a miss, not an error: the database is
	// the source of truth and the page still renders.
	const cachedProfile = await valkeySafe<string | null>(
		'profile cache read',
		() => valkey.get(cacheKey),
		null
	);

	if (cachedProfile) {
		try {
			return JSON.parse(cachedProfile) as PublicProfile;
		} catch {
			await valkeySafe('profile cache delete', () => valkey.del(cacheKey), 0);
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
		await valkeySafe(
			'profile cache write',
			() => valkey.set(cacheKey, JSON.stringify(profile), 'EX', PROFILE_CACHE_TTL_SECONDS),
			'OK'
		);
	}

	return profile as PublicProfile | null;
}
