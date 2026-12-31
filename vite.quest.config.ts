// Static, quest-only build:  bunx vite build -c vite.quest.config.ts  →  dist-quest/  (then copy voice clips + icons, see scripts/build-static.sh)
import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tailwindcss(), tsConfigPaths({ projects: ["./tsconfig.json"] }), viteReact()],
  publicDir: false,
  // the oldest iPhone Palabra plays on: iOS 15.4 (src/quest/older.ts)
  build: { target: ["es2021", "safari15.4", "chrome100", "firefox100"], cssTarget: ["safari16.4", "chrome111", "firefox114"], outDir: "dist-quest", emptyOutDir: true, rollupOptions: { input: "quest.html", output: {
    // Only the main assets directory goes into the always-downloaded offline shell.
    chunkFileNames: c => c.name === "Crossing" ? "secret/[name]-[hash].js" : "assets/[name]-[hash].js",
    assetFileNames: a => /^(Crossing\.css|.*\.glb)$/.test(a.names[0] ?? "") ? "secret/[name]-[hash][extname]" : "assets/[name]-[hash][extname]",
  } } },
  worker: { format: "es" },
});
