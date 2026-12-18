// From the repo root, run after the static build. Set BROWSER_AUDIO=1 with
// the quest server on port 8123 for a second pass through both Web Audio decoders.
const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto"),
  assert = require("node:assert/strict");
const { buildSync } = require("esbuild");
const ts = require("typescript");
const { spawnSync } = require("node:child_process");
const src = `
import { GAMES } from "./src/quest/games"
import { T, howLine, interceptDecoys } from "./src/quest/spoken"
console.log(JSON.stringify({T,interceptDecoys,games:GAMES.map(g=>[g.id,g.name.es,g.howto.es,howLine(g.howto.es)])}))
`;
const out = buildSync({
  stdin: { contents: src, resolveDir: process.cwd() },
  platform: "node",
  bundle: true,
  format: "esm",
  packages: "external",
  write: false,
}).outputFiles[0];
const result = spawnSync(process.execPath, ["--input-type=module"], {
  input: out.text,
  encoding: "utf8",
});
assert.equal(result.status, 0, result.stderr);
const { games, T, interceptDecoys } = JSON.parse(result.stdout);
assert.equal(new Set(games.map((g) => g[0])).size, 55);
const requested = new Map();
function add(text, ref, voice = "narrator") {
  assert(text && typeof text === "string", ref);
  const file =
    voice +
    "/" +
    crypto
      .createHash("sha1")
      .update(text + "\0" + voice)
      .digest("hex") +
    ".mp3";
  if (!requested.has(file))
    requested.set(file, { file, text, voice, refs: [] });
  requested.get(file).refs.push(ref);
}
for (const [id, name, short, long] of games) {
  add(name, id + " name");
  add(short, id + " guide");
  add(long, id + " guide question");
}
for (const text of interceptDecoys) add(text, "rescue", "villain");
const root = "src/quest/games";
for (const file of fs.readdirSync(root)) {
  if (!file.endsWith(".ts")) continue;
  const source = fs.readFileSync(path.join(root, file), "utf8");
  if (
    !/import\s*\{[^}]*\bT\b[^}]*\}\s*from\s*["']\.\.\/spoken["']/.test(source)
  )
    continue;
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  function visit(node) {
    if (
      ts.isPropertyAccessExpression(node) &&
      node.expression.getText() === "T"
    ) {
      const value = T[node.name.text];
      const member = node.parent;
      // Clip IDs are case sensitive, including explicit transformations at the call site.
      const lower =
        ts.isPropertyAccessExpression(member) &&
        member.name.text === "toLowerCase" &&
        ts.isCallExpression(member.parent) &&
        member.parent.expression === member;
      add(lower ? value.toLowerCase() : value, file);
    }
    if (
      ts.isElementAccessExpression(node) &&
      node.expression.getText() === "T"
    ) {
      const prefix = node.argumentExpression
        .getText()
        .match(/["'](duelQuick|duel|temple|pairCount)["']/)?.[1];
      assert(prefix, "Unreviewed cue family in " + file);
      for (const key of Object.keys(T))
        if (key.startsWith(prefix)) add(T[key], file);
    }
    ts.forEachChild(node, visit);
  }
  visit(tree);
}
const cues = [...requested.values()];
if (process.env.CUE_REPORT)
  fs.writeFileSync(process.env.CUE_REPORT, JSON.stringify(cues, null, 2));
for (const folder of ["public", "dist-quest"]) {
  const base = path.join(folder, "voice-clips");
  const m = JSON.parse(fs.readFileSync(path.join(base, "manifest.json"))).clips;
  const missing = cues.filter(
    ({ voice, text, file }) =>
      m[voice]?.[text] !== file ||
      !fs.existsSync(path.join(base, file)) ||
      fs.statSync(path.join(base, file)).size < 450,
  );
  console.log(
    folder,
    games.length,
    "games",
    cues.length,
    "fixed clips",
    missing.length,
    "missing or mismatched",
  );
  if (missing.length) {
    console.error(missing.slice(0, 3));
    process.exitCode = 1;
  }
}
async function decode() {
  const { chromium, webkit } = require("playwright");
  for (const lib of [chromium, webkit]) {
    const b = await lib.launch();
    try {
      const p = await b.newPage();
      await p.goto("http://127.0.0.1:8123/voice-clips/manifest.json");
      const failures = await p.evaluate(
        async (files) => {
          const ctx = new OfflineAudioContext(1, 16000, 16000);
          const bad = [];
          for (const file of files) {
            try {
              const response = await fetch("/voice-clips/" + file);
              if (!response.ok) throw Error("HTTP " + response.status);
              const buffer = await ctx.decodeAudioData(
                await response.arrayBuffer(),
              );
              const pcm = buffer.getChannelData(0);
              let audible = 0;
              for (const x of pcm) if (Math.abs(x) > 0.015) audible++;
              if (buffer.duration < 0.2 || audible < 300)
                throw Error("Insufficient signal");
            } catch (e) {
              bad.push([file, String(e)]);
            }
          }
          return bad;
        },
        cues.map((c) => c.file),
      );
      console.log(
        lib.name(),
        cues.length,
        "decoded",
        failures.length,
        "failed",
      );
      assert.deepEqual(failures, []);
    } finally {
      await b.close();
    }
  }
}
if (process.env.BROWSER_AUDIO && !process.exitCode)
  decode().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
