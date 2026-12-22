// Fixed-clock checks of the shipping maze, fuses and finale navigator.
const fs = require("node:fs");
const assert = require("node:assert/strict");
const ts = require("typescript");

const modules = {
  "./field": {},
  "./wordCards": { wordCards: () => () => {} },
};

function load(name) {
  const filename = "src/quest/games/" + name + ".ts";
  const source = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const exports = {};
  new Function("exports", "require", source)(exports, (key) => modules[key]);
  return exports;
}

modules["./arenaWords"] = load("arenaWords");
modules["./sparkGrid"] = load("sparkGrid");
const { sparkMecha } = load("sparkMecha");
const { sparkNeighbor, sparkRays } = modules["./sparkGrid"];

const walls = new Uint8Array(81);
walls[39] = 2;
walls[41] = 1;
const visited = [];
sparkRays(walls, 40, 3, (tile) => visited.push(tile));
assert(visited.includes(39), "a crate takes the hit");
assert(!visited.includes(38), "the crate protects the next cell");
assert(!visited.includes(41) && !visited.includes(42), "steel stops the ray");
assert.equal(sparkNeighbor(8, 3), -1, "blast cannot wrap a row");

const kits = [
  undefined,
  { range: 2, capacity: 1, shield: false, remote: false, glove: false },
  { range: 4, capacity: 4, shield: true, remote: true, glove: true },
];
const vocabulary = [
  ["casa", "house"],
  ["silla", "chair"],
  ["perro", "dog"],
  ["verde", "green"],
  ["manzana", "apple"],
  ["puerta", "door"],
];
let phases = 0;
let oneHeart = 0;
let hazards = 0;
for (const speed of [0.44, 0.62, 0.8, 1, 1.24]) {
  for (const cadence of [4, 7, 10, 15]) {
    for (const hearts of [1, 3]) {
      for (const [run, kit] of kits.entries()) {
        const c = {
          speed,
          lives: hearts,
          extraCoins: 0,
          fx: { burst() {}, confetti() {} },
          sfx() {},
          held: () => false,
        };
        const scene = sparkMecha(c);
        for (const [es, en] of vocabulary)
          scene.remember({ id: es, es, en, emoji: "" });
        scene.carry(kit);
        for (let phase = 0; phase < 3; phase++) {
          scene.reset(phase, run * 3 + phase + 1, run !== 0);
          let result;
          for (let frame = 0; frame < 5000; frame++) {
            if (frame % cadence === 0) scene.guide();
            if (scene.takeCall()) scene.acknowledge(scene.version());
            result = scene.step(speed / 60);
            if (result === "strike") break;
            if (result === "hurt" || result === "wrong") {
              hazards++;
              if (--c.lives === 0) break;
            }
          }
          const state = scene.debug();
          assert.equal(
            result,
            "strike",
            JSON.stringify({ speed, cadence, hearts, run, state }),
          );
          assert.equal(state.gates, phase + 1);
          if (phase === 1) assert(state.thrown > 0 && state.chains > 0);
          if (phase === 2) assert(state.hits === 3 && state.pos === 80);
          phases++;
          if (hearts === 1) oneHeart++;
        }
      }
    }
  }
}
console.log({ phases, oneHeart, hazards });
