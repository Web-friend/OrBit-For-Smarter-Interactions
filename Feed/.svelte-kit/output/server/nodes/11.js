import * as server from '../entries/pages/add-post/_page.server.ts.js';

export const index = 11;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/add-post/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/add-post/+page.server.ts";
export const imports = ["_app/immutable/nodes/11.eknDpUW3.js","_app/immutable/chunks/D4s2Q_uZ.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/BOV_qp8R.js"];
export const stylesheets = [];
export const fonts = [];
