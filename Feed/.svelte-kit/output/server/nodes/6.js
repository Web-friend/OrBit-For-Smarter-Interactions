import * as server from '../entries/pages/_id_/UserProfile/_page.server.ts.js';

export const index = 6;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/_id_/UserProfile/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/[id]/UserProfile/+page.server.ts";
export const imports = ["_app/immutable/nodes/6.BTcth6eY.js","_app/immutable/chunks/D4s2Q_uZ.js","_app/immutable/chunks/BnoAqLcA.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/8FJSeJa8.js","_app/immutable/chunks/O4w0JVu7.js","_app/immutable/chunks/BAyRbb1S.js","_app/immutable/chunks/3SW-8OCs.js","_app/immutable/chunks/DDzpn9de.js","_app/immutable/chunks/BOV_qp8R.js","_app/immutable/chunks/CXw6VToC.js","_app/immutable/chunks/uvwSWASz.js","_app/immutable/chunks/B1dwMksa.js"];
export const stylesheets = [];
export const fonts = [];
