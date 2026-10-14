import { y as redirect } from '../../../chunks/utils.js-B1oUlmY1.js';
import '../../../chunks/shared.js-aOE7U-Iu.js';

//#region src/routes/logout/+server.ts
var POST = async ({ locals }) => {
	await locals.session.destroy();
	throw redirect(303, "/");
};

export { POST };
//# sourceMappingURL=_server.ts.js-D_ioKmUZ.js.map
