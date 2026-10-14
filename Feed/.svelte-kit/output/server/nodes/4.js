import * as server from '../entries/pages/Auth/_page.server.ts.js';

export const index = 4;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/Auth/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/Auth/+page.server.ts";
export const imports = ["_app/immutable/nodes/4.DpBCXXtN.js","_app/immutable/chunks/C49gynBo.js","_app/immutable/chunks/DyK4P826.js","_app/immutable/chunks/xihTtKlq.js"];
export const stylesheets = ["_app/immutable/assets/_page.DYjfCjJN.css"];
export const fonts = [];
