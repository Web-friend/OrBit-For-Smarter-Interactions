import { z as redirect } from '../../../chunks/utils.js-C0tMACF7.js';
import '../../../chunks/shared.js-A7--o266.js';
import '../../../chunks/server.js-BAwDMdxv.js';

//#region src/routes/logout/+server.ts
var POST = async ({ locals }) => {
	await locals.session.destroy();
	throw redirect(303, "/");
};

export { POST };
//# sourceMappingURL=_server.ts.js-D5AXtE9d.js.map
