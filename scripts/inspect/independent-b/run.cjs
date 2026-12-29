// From repository root: TZ=UTC node scripts/inspect/independent-b/run.cjs schedule [args]
const esbuild = require("esbuild");
const path = require("node:path");
const file = path.join(__dirname, process.argv.splice(2, 1)[0] + ".mjs");
const code = esbuild.buildSync({
  entryPoints: [file],
  bundle: true,
  format: "cjs",
  write: false,
  platform: "node",
  nodePaths: [path.join(__dirname, "node_modules")],
  alias: { "~": path.resolve("src") },
  logLevel: "error",
}).outputFiles[0].text;
process.env.TZ = "UTC";
module._compile(code, file);
