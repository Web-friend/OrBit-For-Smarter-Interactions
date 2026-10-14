import * as server from '../entries/pages/_page.server.ts.js';

export const index = 2;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/+page.server.ts";
export const imports = ["_app/immutable/nodes/2.NFDv5hl4.js","_app/immutable/chunks/BDmCLBm4.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/BoNd_odJ.js","_app/immutable/chunks/B4WLDWLd.js","_app/immutable/chunks/BBe9E1oW.js","_app/immutable/chunks/DM4ivXNy.js","_app/immutable/chunks/4iC03uZK.js"];
export const stylesheets = [];
export const fonts = [];
