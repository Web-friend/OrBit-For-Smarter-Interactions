import * as server from '../entries/pages/_id_/UserProfile/_page.server.ts.js';

export const index = 6;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/_id_/UserProfile/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/[id]/UserProfile/+page.server.ts";
export const imports = ["_app/immutable/nodes/6.Cf11cVJn.js","_app/immutable/chunks/DyK4P826.js","_app/immutable/chunks/DmaVaCgk.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/CDD0vqqH.js","_app/immutable/chunks/BObdxQeS.js","_app/immutable/chunks/Cufl4eOz.js","_app/immutable/chunks/d2kjI68Z.js","_app/immutable/chunks/DKAllR7c.js"];
export const stylesheets = [];
export const fonts = [];
