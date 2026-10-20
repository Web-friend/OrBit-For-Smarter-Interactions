import * as server from '../entries/pages/_page.server.ts.js';

export const index = 2;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/+page.server.ts";
export const imports = ["_app/immutable/nodes/2.DuFRWF9x.js","_app/immutable/chunks/D4s2Q_uZ.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/DNXd0DqK.js","_app/immutable/chunks/8FJSeJa8.js","_app/immutable/chunks/BnoAqLcA.js","_app/immutable/chunks/O4w0JVu7.js","_app/immutable/chunks/BAyRbb1S.js"];
export const stylesheets = [];
export const fonts = [];
