// Local quest build. Bundle in memory, serve original assets read-only.
import { build } from "vite";
import tailwind from "@tailwindcss/vite";
import { createServer } from "node:http";
import { createReadStream, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
const here = fileURLToPath(new URL(".", import.meta.url)),
  modules = here + "node_modules/";
// Optional in-memory comparison, only for already fetched revisions.
// No second working directory, staging, or changes to the application tree.
const staticSite = process.argv[2] === "--built";
const ref = staticSite ? undefined : process.argv[2];
if (ref && !/^[0-9a-f]{40}$/.test(ref)) throw Error("Expected a full local commit id");
const git = (...args) => execFileSync("git", args, { maxBuffer: 32 * 1024 * 1024 });
const changed = new Set(
  ref ? git("diff", "--name-only", "HEAD", ref, "--", "src", "public").toString().trim().split("\n") : [],
);
const revision = {
  name: "independent-compare",
  enforce: "pre",
  load(id) {
    const path = relative(process.cwd(), id.split("?")[0]);
    if (changed.has(path) && path.startsWith("src/")) return git("show", ref + ":" + path).toString();
  },
};
const built = staticSite ? { output: [] } : await build({
  configFile: false,
  publicDir: false,
  cacheDir: here + ".cache",
  plugins: [revision, tailwind()],
  resolve: {
    alias: {
      "~": resolve("src"),
      "react-dom": modules + "react-dom",
      react: modules + "react",
      tailwindcss: modules + "tailwindcss/index.css",
    },
  },
  build: { write: false, rollupOptions: { input: "quest.html" } },
  worker: { format: "es" },
});
const files = new Map(built.output.map((f) => [f.fileName, f.code ?? f.source]));
const mime = {
  html: "text/html",
  js: "text/javascript",
  css: "text/css",
  json: "application/json",
  webp: "image/webp",
  png: "image/png",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  woff2: "font/woff2",
  svg: "image/svg+xml",
};
createServer((req, res) => {
  try {
    const name = decodeURIComponent(new URL(req.url, "http://localhost").pathname.slice(1)) || "quest.html";
    res.setHeader("Content-Type", mime[name.split(".").pop()] || "application/octet-stream");
    if (files.has(name)) return res.end(files.get(name));
    if (changed.has("public/" + name)) return res.end(git("show", ref + ":public/" + name));
    if (staticSite && (name === "quest.html" || name.startsWith("assets/"))) {
      const path = resolve("dist-quest",name);
      if (path.startsWith(resolve("dist-quest")+sep) && statSync(path,{throwIfNoEntry:false})?.isFile())
        return createReadStream(path).pipe(res);
    }
    const p = resolve("public", name);
    if (!p.startsWith(resolve("public") + sep) || !statSync(p).isFile()) throw Error();
    res.setHeader("Cache-Control", "max-age=3600");
    createReadStream(p).pipe(res);
  } catch {
    res.writeHead(404);
    res.end();
  }
}).listen(8218, "127.0.0.1", () => console.log("Palabra 8218 ready", ref || "base", changed.size));
