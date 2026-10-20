import * as server from '../entries/pages/_page.server.ts.js';

export const index = 2;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/+page.server.ts";
export const imports = ["_app/immutable/nodes/2.CqLRSnW7.js","_app/immutable/chunks/D4s2Q_uZ.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/2ymSQjLn.js","_app/immutable/chunks/D2x3vB39.js","_app/immutable/chunks/DAA4o7hg.js","_app/immutable/chunks/B0FGmpa3.js","_app/immutable/chunks/BeXlHXfT.js"];
export const stylesheets = [];
export const fonts = [];
