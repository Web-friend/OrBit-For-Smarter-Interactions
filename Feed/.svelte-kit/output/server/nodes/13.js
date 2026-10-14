import * as server from '../entries/pages/sign-up/_page.server.ts.js';

export const index = 13;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/sign-up/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/sign-up/+page.server.ts";
export const imports = ["_app/immutable/nodes/13.BkILggdL.js","_app/immutable/chunks/DyK4P826.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/C49gynBo.js"];
export const stylesheets = ["_app/immutable/assets/_page.DYjfCjJN.css"];
export const fonts = [];
