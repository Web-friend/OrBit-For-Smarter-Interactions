import * as server from '../entries/pages/_id_/main/_page.server.ts.js';

export const index = 6;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/_id_/main/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/[id]/main/+page.server.ts";
export const imports = ["_app/immutable/nodes/6.zq1-cB3t.js","_app/immutable/chunks/D4s2Q_uZ.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/BfWo9yKe.js","_app/immutable/chunks/BP0DiVUr.js","_app/immutable/chunks/X_LyYIr-.js","_app/immutable/chunks/V40KVaHw.js","_app/immutable/chunks/b3s7QET5.js"];
export const stylesheets = [];
export const fonts = [];
