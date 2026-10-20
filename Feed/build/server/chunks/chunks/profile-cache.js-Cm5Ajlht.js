import { c as connectDatabase, d as db } from './db.js-BhiMFhxc.js';

//#region src/lib/server/profile-cache.ts
var PROFILE_CACHE_TTL_SECONDS = 300;
async function getCachedProfile(valkey, profileId) {
	const cacheKey = `profile:${profileId}`;
	const cachedProfile = await valkey.get(cacheKey);
	if (cachedProfile) try {
		return JSON.parse(cachedProfile);
	} catch {
		await valkey.del(cacheKey);
	}
	await connectDatabase();
	const profile = await db.orm.public.User.select("id", "username", "name", "description", "workspaceType", "selectedPlan", "skills").where({ id: profileId }).first();
	if (profile) await valkey.set(cacheKey, JSON.stringify(profile), "EX", PROFILE_CACHE_TTL_SECONDS);
	return profile;
}

export { getCachedProfile as g };
//# sourceMappingURL=profile-cache.js-Cm5Ajlht.js.map
