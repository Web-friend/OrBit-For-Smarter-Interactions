import { g as getCachedProfile } from '../../../chunks/profile-cache.js-fi4XBPJc.js';
import { y as redirect } from '../../../chunks/utils.js-B1oUlmY1.js';

//#region src/routes/[id]/+page.server.ts
var load = async ({ params, locals }) => {
	const userId = locals.session.userId;
	if (userId && params.id !== userId) throw redirect(303, `/${userId}`);
	const profileId = Number(params.id);
	if (!Number.isInteger(profileId)) throw redirect(303, "/");
	const FullUser = await getCachedProfile(locals.valkey, profileId);
	if (!FullUser) throw redirect(303, "/");
	return {
		isGuest: !userId,
		userId: userId ?? null,
		profile: FullUser
	};
};

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

export { _page_server_ts as _ };
//# sourceMappingURL=_page.server.ts.js-CeszLjE5.js.map
