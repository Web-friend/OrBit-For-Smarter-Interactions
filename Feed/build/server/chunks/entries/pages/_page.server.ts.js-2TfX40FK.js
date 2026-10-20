import { y as redirect } from '../../chunks/utils.js-YM-IlXTq.js';

//#region src/routes/+page.server.ts
var load = ({ locals }) => {
	if (locals.session.userId) throw redirect(303, `/${locals.session.userId}`);
	return { isGuest: true };
};

var _page_server_ts = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

export { _page_server_ts as _ };
//# sourceMappingURL=_page.server.ts.js-2TfX40FK.js.map
