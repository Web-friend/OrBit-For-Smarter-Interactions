import * as server from '../entries/pages/_page.server.ts.js';

export const index = 2;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/+page.server.ts";
export const imports = ["_app/immutable/nodes/2.BpUbFzLj.js","_app/immutable/chunks/D4s2Q_uZ.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/McWChAkL.js","_app/immutable/chunks/YtzYu_7Y.js","_app/immutable/chunks/CJbDSux8.js","_app/immutable/chunks/CWjFuf08.js","_app/immutable/chunks/CiZlzPfq.js","_app/immutable/chunks/BfHZLvq-.js"];
export const stylesheets = [];
export const fonts = [];
