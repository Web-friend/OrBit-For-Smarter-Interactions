import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig, loadEnv, type Plugin } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

/**
 * Attaches the realtime server to the development server.
 *
 * The built server starts the realtime server with the HTTP server it lives
 * on (see `src/lib/server/realtime-boot.ts`). The development server is
 * made before the application is loaded, so the same trick cannot reach it
 * from here, and the socket is attached to it directly instead.
 *
 * The development server has a socket of its own for hot reloading, so only
 * the realtime path is taken over. The module is loaded through the server
 * pipeline, which is what gives it the environment and the aliases the rest
 * of the server code has.
 */
function realtimeDevPlugin(): Plugin {
  return {
    name: "feed:realtime-dev",
    apply: "serve",
    configureServer(server) {
      const httpServer = server.httpServer;
      if (!httpServer) return;

      void server.ssrLoadModule("/src/lib/server/realtime.ts").then((module) => {
        module.attachRealtimeServer(httpServer);
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const projectRoot = fileURLToPath(new URL(".", import.meta.url));
  const env = loadEnv(mode, projectRoot, "");
  if (env.DATABASE_URL) {
    process.env.DATABASE_URL =
      mode === "development" ? env.DATABASE_URL : (process.env.DATABASE_URL ?? env.DATABASE_URL);
  }

  // SvelteKit exposes `.env` values through `$env/dynamic/private`, but
  // `src/lib/server/laya-moderator.ts` reads these two from `process.env`
  // directly (it stays free of `$env` imports so `bun test` can load it).
  // Without this copy the moderator reports "LAYA_SERVICE_URL is not
  // configured" in development even when `.env` sets it. A value exported in
  // the shell still wins; `.env` only fills the gap.
  for (const key of ["LAYA_SERVICE_URL", "LAYA_API_KEY"]) {
    if (env[key]) process.env[key] ??= env[key];
  }

  return {
    plugins: [tailwindcss(), realtimeDevPlugin(), sveltekit()],
  };
});
