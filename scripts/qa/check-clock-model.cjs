// Fixed-step checks of the flippers, lock, multiball and moving gates.
const fs = require("node:fs");
const assert = require("node:assert/strict");
const ts = require("typescript");

const modules = {
  "./field": {},
  "../draw": { clamp: (x, a, b) => Math.max(a, Math.min(b, x)) },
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
modules["./pinballPhysics"] = load("pinballPhysics");
const { clockmaker } = load("clockmaker");
const vocabulary = ["casa", "mujer", "silla", "agua", "puerta", "cama"].map(
  (es) => ({ id: es, es, en: es, emoji: "" }),
);
const kits = [
  undefined,
  { spare: true, magnet: true, mult: 2 },
  { spare: false, magnet: false, mult: 1 },
];
let phases = 0,
  damage = 0;
for (const speed of [0.44, 0.62, 0.8, 1, 1.24]) {
  for (const [idx, kit] of kits.entries()) {
    for (const size of [1, 2, 6]) {
      for (const slowCall of [false, true]) {
        const pool = vocabulary.slice(0, size);
        const c = {
          t: 0,
          speed,
          held: () => false,
          fx: { burst() {} },
          sfx() {},
          round: () => ({ target: pool[0], options: pool }),
        };
        const table = clockmaker(c);
        pool.forEach(table.remember);
        table.carry(kit);
        let hearts = 3;
        for (let phase = 0; phase < 3; phase++) {
          table.reset(phase, 1 + idx * 3 + phase, idx === 1);
          let result = "none";
          for (let frame = 0; frame < Math.ceil(8600 / speed); frame++) {
            if (table.takeCall() && !slowCall)
              table.acknowledge(table.version());
            table.guide();
            result = table.step(speed / 60);
            if (result === "strike") break;
            if (result === "hurt" || result === "wrong") {
              damage++;
              if (--hearts <= 0) break;
            }
          }
          const state = table.debug();
          assert.equal(
            result,
            "strike",
            JSON.stringify({ speed, idx, slowCall, state }),
          );
          assert.ok(state.kickCount > 0);
          if (phase === 0) assert.equal(state.banks, 3);
          if (phase === 1)
            assert.ok(state.lock && state.multiball && state.hits === 2);
          if (phase === 2) assert.ok(state.banks === 3 && state.hits === 3);
          phases++;
        }
      }
    }
  }
}
console.log({ phases, damage });

// Wrong channel is resolved at the plunger exit. A rejected ball cannot
// arm the gears or advance the original native grade.
const test = clockmaker({
  held: () => false,
  fx: { burst() {} },
  sfx() {},
  extraCoins: 0,
  round: () => ({ target: vocabulary[0], options: vocabulary }),
});
vocabulary.forEach(test.remember);
test.reset(0, 1, true);
const order = test.word();
const first = test.debug();
test.acknowledge(test.version());
test.down({ x: 203 + ((first.target + 1) % 3) * 157, y: 208 });
test.act();
let rejected = 0;
for (let i = 0; i < 130; i++) if (test.step(0.8 / 60) === "wrong") rejected++;
assert.equal(rejected, 1);
assert.equal(test.word(), order);
assert.equal(test.debug().hits, 0);
assert(test.debug().serve);
test.acknowledge(test.version());
test.down({ x: 203 + first.target * 157, y: 208 });
test.act();
let drain = 0;
for (let i = 0; i < 2400 && !drain; i++)
  if (test.step(0.8 / 60) === "hurt") drain++;
assert.equal(drain, 1);
assert.equal(test.word(), order);
assert(
  test.debug().resaves >= 1,
  "the return chute receives a saved ball before an unprotected drain",
);
console.log(
  "PASS wrong lane and unprotected drain each spend one heart and keep the called order",
);
