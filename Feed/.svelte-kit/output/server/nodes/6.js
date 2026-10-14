import * as server from '../entries/pages/_id_/UserProfile/_page.server.ts.js';

export const index = 6;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/_id_/UserProfile/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/[id]/UserProfile/+page.server.ts";
export const imports = ["_app/immutable/nodes/6.OcmzjTLG.js","_app/immutable/chunks/BDmCLBm4.js","_app/immutable/chunks/BBe9E1oW.js","_app/immutable/chunks/xihTtKlq.js","_app/immutable/chunks/DM4ivXNy.js","_app/immutable/chunks/4iC03uZK.js","_app/immutable/chunks/CyMYQe8a.js","_app/immutable/chunks/B4WLDWLd.js","_app/immutable/chunks/C79D2UMB.js","_app/immutable/chunks/DdpkjHgL.js"];
export const stylesheets = [];
export const fonts = [];
