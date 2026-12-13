// Static, quest-only build:  bunx vite build -c vite.quest.config.ts  →  dist-quest/  (then copy voice clips + icons, see scripts/build-static.sh)
import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tailwindcss(), tsConfigPaths({ projects: ["./tsconfig.json"] }), viteReact()],
  publicDir: false,
  build: { outDir: "dist-quest", emptyOutDir: true, rollupOptions: { input: "quest.html" } },
  worker: { format: "es" },
});
