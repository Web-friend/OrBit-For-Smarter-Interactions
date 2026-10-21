import { l as lockSessionIdentity, g as getSessionOptions } from '../chunks/session.js-DincdRvY.js';
import { v as valkey } from '../chunks/valkey.js-BnQNbzaB.js';
import { s as startPostWriteBehind } from '../chunks/post-write-behind.js-BgCXdSRA.js';
import { getIronSession } from 'iron-session';
import { createClient } from '@supabase/supabase-js';
import '../chunks/shared-server.js-9-2j12mp.js';
import 'iovalkey';
import 'node:crypto';

//#region \0virtual:env/static/public
/** @type {import('$env/static/public').PUBLIC_SUPABASE_URL} */
var PUBLIC_SUPABASE_URL = "https://skgiwjgyiowafperujzy.supabase.co";
/** @type {import('$env/static/public').PUBLIC_SUPABASE_PUBLISHABLE_KEY} */
var PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_hwJhn4G3f1ce_ZlYgvkSWA_02hjsVzN";
//#endregion
//#region src/hooks.server.ts
var handle = async ({ event, resolve }) => {
	event.locals.supabase = createClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_PUBLISHABLE_KEY);
	event.locals.valkey = valkey;
	startPostWriteBehind(event.locals.valkey, event.locals.supabase);
	const secureCookie = event.url.protocol === "https:";
	const cookieJar = {
		read: (name) => event.cookies.get(name),
		names: () => event.cookies.getAll().map(({ name }) => name),
		write: (name, value, options) => {
			event.cookies.set(name, value, {
				...options,
				path: options.path ?? "/"
			});
		}
	};
	event.locals.session = lockSessionIdentity(await getIronSession(cookieJar, getSessionOptions(secureCookie)));
	return resolve(event);
};

export { handle };
//# sourceMappingURL=hooks.server.js-fqRNyisK.js.map
