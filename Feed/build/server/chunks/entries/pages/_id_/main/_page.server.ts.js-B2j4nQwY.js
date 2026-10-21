import { a as getViewerId } from '../../../../chunks/session.js-DincdRvY.js';
import { a as getFriends } from '../../../../chunks/social.js-BtRyXE02.js';
import { z as redirect } from '../../../../chunks/utils.js-C0tMACF7.js';

//#region src/routes/[id]/main/+page.server.ts
var load = async ({ params, locals }) => {
	const viewerId = getViewerId(locals);
	if (viewerId === null) throw redirect(303, "/Auth");
	if (Number(params.id) !== viewerId) throw redirect(303, `/${viewerId}/main`);
	return {
		viewerId,
		friends: await getFriends(viewerId)
	};
};

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

export { _page_server_ts as _ };
//# sourceMappingURL=_page.server.ts.js-B2j4nQwY.js.map
