import * as server from '../entries/pages/_id_/UserProfile/_page.server.ts.js';

export const index = 6;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/_id_/UserProfile/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/[id]/UserProfile/+page.server.ts";
export const imports = ["_app/immutable/nodes/6.wRjOOaNo.js","_app/immutable/chunks/D4s2Q_uZ.js","_app/immutable/chunks/DAA4o7hg.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/B0FGmpa3.js","_app/immutable/chunks/D2x3vB39.js","_app/immutable/chunks/BeXlHXfT.js","_app/immutable/chunks/WMZObGcC.js","_app/immutable/chunks/DDzpn9de.js","_app/immutable/chunks/BOV_qp8R.js","_app/immutable/chunks/cmlqQjK5.js","_app/immutable/chunks/F0TPOXnl.js","_app/immutable/chunks/DhLfpKio.js"];
export const stylesheets = [];
export const fonts = [];
