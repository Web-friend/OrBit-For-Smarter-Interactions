import { sveltekit } from "@sveltejs/kit/vite";
import { defineConfig, loadEnv } from "vite";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

export default defineConfig(({ mode }) => {
  const projectRoot = fileURLToPath(new URL(".", import.meta.url));
  const env = loadEnv(mode, projectRoot, "");
  if (env.DATABASE_URL) {
    process.env.DATABASE_URL =
      mode === "development" ? env.DATABASE_URL : (process.env.DATABASE_URL ?? env.DATABASE_URL);
  }

  return {
    plugins: [tailwindcss(), sveltekit()],
  };
});
