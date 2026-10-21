import * as server from '../entries/pages/_id_/_page.server.ts.js';

export const index = 5;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/_id_/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/[id]/+page.server.ts";
export const imports = ["_app/immutable/nodes/5.D14-1gMd.js","_app/immutable/chunks/D4s2Q_uZ.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/McWChAkL.js","_app/immutable/chunks/YtzYu_7Y.js","_app/immutable/chunks/CJbDSux8.js","_app/immutable/chunks/CWjFuf08.js","_app/immutable/chunks/CiZlzPfq.js","_app/immutable/chunks/BfHZLvq-.js","_app/immutable/chunks/L_yNbOCb.js"];
export const stylesheets = [];
export const fonts = [];
