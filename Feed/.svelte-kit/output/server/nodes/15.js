import * as server from '../entries/pages/sign-up/_page.server.ts.js';

export const index = 15;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/sign-up/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/sign-up/+page.server.ts";
export const imports = ["_app/immutable/nodes/15.BGDneJ7w.js","_app/immutable/chunks/BDmCLBm4.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/MTDJBfKr.js"];
export const stylesheets = ["_app/immutable/assets/_page.DYjfCjJN.css"];
export const fonts = [];
