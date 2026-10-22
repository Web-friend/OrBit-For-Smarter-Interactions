import * as server from '../entries/pages/_id_/_page.server.ts.js';

export const index = 5;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/_id_/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/[id]/+page.server.ts";
export const imports = ["_app/immutable/nodes/5.CS2YEgtF.js","_app/immutable/chunks/D4s2Q_uZ.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/D8kyA-Br.js","_app/immutable/chunks/BmCgFH5k.js","_app/immutable/chunks/CiJ61-ae.js","_app/immutable/chunks/y3OajP0h.js","_app/immutable/chunks/Bh30D9_T.js","_app/immutable/chunks/BL7Nv-HY.js","_app/immutable/chunks/B3DZSzrj.js"];
export const stylesheets = [];
export const fonts = [];
