import { b as getViewerId } from '../../../../chunks/session.js-Cn_fmsIj.js';
import { l as listConversations } from '../../../../chunks/chat.js-DODIyWUM.js';
import { z as redirect } from '../../../../chunks/utils.js-Fhngk_D1.js';

//#region src/routes/[id]/main/+page.server.ts
var load = async ({ params, locals }) => {
	const viewerId = getViewerId(locals);
	if (viewerId === null) throw redirect(303, "/Auth");
	if (Number(params.id) !== viewerId) throw redirect(303, `/${viewerId}/main`);
	return {
		viewerId,
		chats: await listConversations(viewerId)
	};
};

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

export { _page_server_ts as _ };
//# sourceMappingURL=_page.server.ts.js-CHIANVcg.js.map
