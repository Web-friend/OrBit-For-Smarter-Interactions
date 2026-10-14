import { b as private_env } from '../chunks/shared-server.js-9-2j12mp.js';
import { s as startPostWriteBehind } from '../chunks/post-write-behind.js-BgCXdSRA.js';
import { getIronSession } from 'iron-session';
import { createClient } from '@supabase/supabase-js';
import Valkey from 'iovalkey';
import 'node:crypto';

//#region \0virtual:env/static/public
/** @type {import('$env/static/public').PUBLIC_SUPABASE_URL} */
var PUBLIC_SUPABASE_URL = "https://skgiwjgyiowafperujzy.supabase.co";
/** @type {import('$env/static/public').PUBLIC_SUPABASE_PUBLISHABLE_KEY} */
var PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_hwJhn4G3f1ce_ZlYgvkSWA_02hjsVzN";
//#endregion
//#region src/lib/server/session.ts
var password = private_env.SESSION_PASSWORD;
if (!password || password.length < 32) throw new Error("SESSION_PASSWORD must be set to a value of at least 32 characters.");
function getSessionOptions(secure) {
	return {
		password,
		cookieName: "feed_session",
		cookieOptions: {
			httpOnly: true,
			secure,
			sameSite: "lax",
			path: "/",
			maxAge: 604800
		}
	};
}
var valkey = new Valkey("redis://localhost:6379");
valkey.on("connect", () => console.log("⚡ Valkey connected successfully via Bun!"));
valkey.on("error", (err) => console.error("❌ Valkey connection error:", err));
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
	event.locals.session = await getIronSession(cookieJar, getSessionOptions(secureCookie));
	return resolve(event);
};

export { handle };
//# sourceMappingURL=hooks.server.js-BsE6d4xm.js.map
