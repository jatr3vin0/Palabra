// Static, quest-only build:  bunx vite build -c vite.quest.config.ts  →  dist-quest/  (then copy voice clips + icons, see scripts/build-static.sh)
import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tailwindcss(), tsConfigPaths({ projects: ["./tsconfig.json"] }), viteReact()],
  // All drawing runs on the page. Select Three's regular canvas fallback
  // at build time, including when it resizes textures. Keep iOS 15 compatible.
  define: { OffscreenCanvas: "undefined" },
  publicDir: false,
  // the oldest iPhone Palabra plays on: iOS 15.4 (src/quest/older.ts)
  build: { target: ["es2021", "safari15.4", "chrome100", "firefox100"], cssTarget: ["safari16.4", "chrome111", "firefox114"], outDir: "dist-quest", emptyOutDir: true, rollupOptions: { input: "quest.html" } },
  worker: { format: "es" },
});
