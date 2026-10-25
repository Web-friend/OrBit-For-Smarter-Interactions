/**
 * Runs a TypeScript module through Vite so it sees SvelteKit's virtual
 * modules.
 *
 * Some server modules import `$env/dynamic/private` or a `$lib` alias. Bun
 * can load the TypeScript, but it cannot resolve those SvelteKit-only names.
 * Loading the script through Vite gives it the same resolution as the app.
 * The dynamic environment module is mapped to `process.env`, which is what a
 * one-off script wants: there is no request to supply per-request values.
 *
 * Usage:
 *   bun scripts/run-with-vite.ts scripts/check-chat-consent.ts
 */
import { createServer } from "vite";
import { relative, resolve } from "node:path";

const target = process.argv[2];
if (!target) {
  console.error("Usage: bun scripts/run-with-vite.ts <module>");
  process.exit(2);
}

const envShim = resolve(import.meta.dir, "sveltekit-env-shim.ts");

const server = await createServer({
  server: { middlewareMode: true },
  appType: "custom",
  logLevel: "warn",
  ssr: { noExternal: [/^\$env/] },
  resolve: {
    alias: {
      "$env/dynamic/private": envShim,
    },
  },
});

try {
  await server.ssrLoadModule(`/${relative(process.cwd(), resolve(target)).replace(/\\/g, "/")}`);
} finally {
  await server.close();
}
