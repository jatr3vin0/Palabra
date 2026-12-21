// node scripts/qa/check-arcade-audio.cjs /path/to/Palabra-Arcade.html [optional-lines.json]
// Audit the standalone preview alongside the dist-quest build used to create it.
// Includes direct T/V references, the 55 introductions and starter vocabulary.
// Computed phrases and playback timing require separate runtime tests.
const assert = require("node:assert/strict");
const preview = require("node:fs").readFileSync(process.argv[2], "utf8");
const roster = JSON.parse(
  preview.split("const roster=").at(-1).split(", get=id=>")[0],
);
assert.equal(new Set(roster.map((g) => g.id)).size, 55);
const ts = require("typescript"),
  fs = require("fs"),
  dir = "src/quest/games/",
  audio = require("node:path").resolve(process.env.QUEST_BUILD || "dist-quest", "voice-clips"),
  m = require(audio + "/manifest.json").clips.narrator,
  spoken = {};
new Function(
  "exports",
  ts.transpileModule(fs.readFileSync("src/quest/spoken.ts", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText,
)(spoken);
const tags = new Map();
function tag(t, k) {
  if (!tags.has(t)) tags.set(t, []);
  tags.get(t).push(k);
}
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith(".ts"))) {
  const src = fs.readFileSync(dir + f, "utf8");
  if (!src.includes("../spoken")) continue;
  const ast = ts.createSourceFile(f, src, ts.ScriptTarget.Latest, true);
  function walk(n) {
    if (
      ts.isPropertyAccessExpression(n) &&
      ["T", "V"].includes(n.expression.getText()) &&
      typeof spoken.T[n.name.text] === "string"
    ) {
      const t = spoken.T[n.name.text];
      tag(
        n.parent.getText().endsWith(".toLowerCase") ? t.toLowerCase() : t,
        f + " " + n.name.text,
      );
    }
    ts.forEachChild(n, walk);
  }
  walk(ast);
}
// Temple lessons index these cues at runtime. Include every possible
// Spanish letter name, streak count and featured power, even beyond station 1.
for (let i = 0; i < 33; i++) tag(spoken.T["temple" + i], "letter " + i);
for (let i = 1; i <= 20; i++) tag(spoken.T["pairCount" + i], "streak " + i);
for (const chunk of spoken.TEMPLE_CHAMBER_LINES) tag(chunk, "Deletrea chamber");
const deck = ts.createSourceFile(
  "templeDeck.ts",
  fs.readFileSync(dir + "templeDeck.ts", "utf8"),
  ts.ScriptTarget.Latest,
  true,
);
const powers = deck.statements
  .flatMap((s) =>
    ts.isVariableStatement(s) ? Array.from(s.declarationList.declarations) : [],
  )
  .find((d) => d.name.getText() === "powerWords")?.initializer;
assert(
  powers &&
    ts.isArrayLiteralExpression(powers) &&
    powers.elements.length === 10,
);
for (const item of powers.elements) {
  assert(ts.isStringLiteral(item));
  tag(item.text, "featured spell");
}
for (const g of roster) {
  tag(g.name.es, g.id + " name");
  tag(spoken.howLine(g.howto.es), g.id + " how");
}
for (const w of require(process.cwd() + "/src/quest/data/vocab5000.json"))
  if (w.station === 1) tag(w.es, "initial vocabulary");

const embedded = JSON.parse(
  preview
    .split("window.__clipBoot=Promise.resolve({manifest:{clips:")[1]
    .split("},url:file=>urls[file]")[0],
).narrator;
const urls = JSON.parse(
  preview
    .split(",urls={")[1]
    .split(";\nconst descriptor=")[0]
    .replace(/^/, "{"),
);
// Gemas assembles these property names from the active piece and match.
for (const cue of ["Left", "Right", "Time", "Quick"])
  for (let color = 0; color < 4; color++)
    tag(spoken.T["duel" + cue + color], "crystalDuel.ts " + cue);
const failures = [];
if (process.argv[3])
  fs.writeFileSync(process.argv[3], JSON.stringify([...tags.keys()]));
for (const [text, sources] of tags) {
  if (!m[text] || embedded[text] !== m[text])
    failures.push({
      text,
      source: sources[0],
      reason: m[text] ? "missing or stale preview entry" : "no build clip",
    });
}
for (const [text, file] of Object.entries(embedded)) {
  const src = urls[file],
    prefix = "data:audio/mpeg;base64,";
  if (
    !src?.startsWith(prefix) ||
    !Buffer.from(src.slice(prefix.length), "base64").equals(
      fs.readFileSync(audio + "/" + file),
    )
  )
    failures.push({ text, reason: "clip bytes" });
}
console.log(
  JSON.stringify({
    games: roster.length,
    required: tags.size,
    embedded: Object.keys(embedded).length,
    failures,
  }),
);
if (failures.length) process.exitCode = 1;
