import { fileURLToPath } from "node:url";
import config from "../vite.quest.config";
import { defineConfig } from "vite";
export default defineConfig({
  ...config,
  root: "pacifico",
  base: "/pacifico/",
  resolve: { alias: { "~": fileURLToPath(new URL("../src", import.meta.url)) } },
  build: { ...config.build, outDir: "../dist-quest/pacifico", rollupOptions: { input: "pacifico/index.html" } },
});
