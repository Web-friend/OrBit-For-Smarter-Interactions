import * as server from '../entries/pages/_id_/UserProfile/_page.server.ts.js';

export const index = 8;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/_id_/UserProfile/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/[id]/UserProfile/+page.server.ts";
export const imports = ["_app/immutable/nodes/8.Dkbj9vJN.js","_app/immutable/chunks/D4s2Q_uZ.js","_app/immutable/chunks/CiJ61-ae.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/y3OajP0h.js","_app/immutable/chunks/BmCgFH5k.js","_app/immutable/chunks/Bh30D9_T.js","_app/immutable/chunks/CY8DJBd5.js","_app/immutable/chunks/DDzpn9de.js","_app/immutable/chunks/CB21POIx.js","_app/immutable/chunks/BOV_qp8R.js","_app/immutable/chunks/Bd5xV_FZ.js","_app/immutable/chunks/Sxsq7Rws.js","_app/immutable/chunks/OG6wkrct.js"];
export const stylesheets = [];
export const fonts = [];
