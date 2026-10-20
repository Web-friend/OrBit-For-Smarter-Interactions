import * as server from '../entries/pages/_id_/_page.server.ts.js';

export const index = 5;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/_id_/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/[id]/+page.server.ts";
export const imports = ["_app/immutable/nodes/5.BzavgMXv.js","_app/immutable/chunks/D4s2Q_uZ.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/DNXd0DqK.js","_app/immutable/chunks/8FJSeJa8.js","_app/immutable/chunks/BnoAqLcA.js","_app/immutable/chunks/O4w0JVu7.js","_app/immutable/chunks/BAyRbb1S.js"];
export const stylesheets = [];
export const fonts = [];
