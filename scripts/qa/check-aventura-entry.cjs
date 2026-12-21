// Exercise the same map builder used by Aventura without booting the UI.
const fs = require("node:fs");
const assert = require("node:assert/strict");
const ts = require("typescript");

function compile(source, imports = {}) {
  const js = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const result = {};
  new Function("exports", "require", js)(result, (name) => imports[name]);
  return result;
}

const entry = compile(
  fs.readFileSync("src/quest/games/pilgrimEntries.ts", "utf8"),
);
const source = fs.readFileSync("src/quest/games/platformer.ts", "utf8");
const draw = fs.readFileSync("src/quest/draw.ts", "utf8");
const rng = draw.slice(
  draw.indexOf("export function rng("),
  draw.indexOf("export function shuffle("),
);
const map = source.slice(
  source.indexOf("export const TS"),
  source.indexOf("\n}\n", source.indexOf("export function build(")) + 2,
);
const { build, WORLDS, ROWS, GR, TS, LEVELS_PER_WORLD } = compile(
  'import { entryLift, pilgrimEntry, type EntryPiece } from "./pilgrimEntries";\n' +
    rng +
    map,
  { "./pilgrimEntries": entry },
);
const approaches = new Set();
const segments = new Set();
let crossings = 0;

for (let w = 0; w < WORLDS.length; w++) {
  for (let n = 0; n < LEVELS_PER_WORLD; n++) {
    const level = build(w, n);
    const cols = level.entryEnd / TS;
    const training = level.tiles.slice(0, 24 * ROWS);
    const authored = level.tiles.slice(24 * ROWS, cols * ROWS);
    assert.ok(cols > 35);
    assert.equal(training.filter((t) => t === 3).length, 4);
    for (let c = 0; c < 24; c++) {
      assert.equal(training[c * ROWS + GR], 1, "training floor");
      assert.equal(training[c * ROWS + GR - 1], 0, "practice yard access");
    }
    const firstGate = level.gates[0].c0 * TS;
    assert.ok(firstGate > level.entryEnd + 3 * TS);
    let end = 0;
    for (const gap of level.crossings) {
      assert.ok(gap.lip >= end && gap.bank > gap.lip, "crossings ordered");
      const startCol = gap.lip / TS, endCol = gap.bank / TS;
      assert.equal(level.tiles[(startCol - 1) * ROWS + GR], 1, "solid launch lip");
      assert.equal(level.tiles[endCol * ROWS + GR], 1, "solid landing bank");
      for (let c = startCol; c < endCol; c++) {
        assert.equal(level.tiles[c * ROWS + GR], 0);
        if (gap.bridge) assert.notEqual(level.tiles[c * ROWS + GR - 3], 0);
      }
      end = gap.bank;
      crossings++;
    }
    for (const flyer of level.ens.filter(enemy => enemy.kind === "flyer")) {
      for (const walker of level.ens.filter(enemy => enemy.kind === "walker")) {
        if (walker.x < flyer.x0 - 84) assert.ok(walker.x1 <= flyer.x0 - 84);
        if (walker.x > flyer.x1 + 84) assert.ok(walker.x0 >= flyer.x1 + 84);
      }
    }
    approaches.add(JSON.stringify([[...training], level.entry.terrain]));
    segments.add(Buffer.from(authored).toString("base64"));
    for (let x = 0; x <= 900; x++) {
      const h = entry.entryLift(level.entry.terrain, x);
      assert.ok(h >= 0 && h <= 128, "ridge height");
      assert.ok(
        Math.abs(h - entry.entryLift(level.entry.terrain, x + 1)) < 1,
        "ridge slope",
      );
    }
    console.log(
      [
        w * LEVELS_PER_WORLD + n + 1,
        WORLDS[w].id,
        ...level.entry.panels,
        cols,
        firstGate / TS,
      ].join(","),
    );
  }
}
assert.equal(approaches.size, 32);
assert.equal(segments.size, 32);
console.log("PASS: 32 distinct approach profiles and obstacle sequences");
console.log("PASS: " + crossings + " marked crossings and buffered flight corridors");
