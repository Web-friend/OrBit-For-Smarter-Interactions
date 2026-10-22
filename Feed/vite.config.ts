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

  return {
    plugins: [tailwindcss(), realtimeDevPlugin(), sveltekit()],
  };
});
