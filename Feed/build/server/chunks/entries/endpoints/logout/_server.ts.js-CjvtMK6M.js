import { z as redirect } from '../../../chunks/utils.js-Fhngk_D1.js';
import '../../../chunks/shared.js-DYB8ZcVp.js';
import '../../../chunks/server.js-DX6i2g-V.js';

//#region src/routes/logout/+server.ts
var POST = async ({ locals }) => {
	await locals.session.destroy();
	throw redirect(303, "/");
};

export { POST };
//# sourceMappingURL=_server.ts.js-CjvtMK6M.js.map
