// Fixed-step checks of the scaffold, lift, rotating warnings and rescue.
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
const { giantDespair } = load("giantDespair");
const vocabulary = ["casa", "mujer", "silla", "agua", "puerta", "cama"].map(
  (es) => ({ id: es, es, en: es, emoji: "" }),
);
const kits = [
  undefined,
  { brace: true, quick: true },
  { brace: false, quick: false },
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
        const scaffold = giantDespair(c);
        pool.forEach(scaffold.remember);
        scaffold.carry(kit);
        let hearts = 3;
        for (let phase = 0; phase < 3; phase++) {
          scaffold.reset(phase, 1 + idx * 3 + phase, idx === 1);
          let result = "none";
          for (let frame = 0; frame < Math.ceil(6500 / speed); frame++) {
            if (scaffold.takeCall() && !slowCall)
              scaffold.acknowledge(scaffold.version());
            scaffold.guide();
            result = scaffold.step(speed / 60);
            if (result === "strike") break;
            if (result === "hurt" || result === "wrong") {
              damage++;
              if (--hearts <= 0) break;
            }
          }
          const state = scaffold.debug();
          assert.equal(
            result,
            "strike",
            JSON.stringify({ speed, idx, slowCall, state }),
          );
          if (phase === 0) assert.equal(state.broken, 3);
          if (phase === 1)
            assert.ok(state.lifted && state.crossed && state.jumps > 0);
          if (phase === 2)
            assert.ok(state.rescued && state.drops === 3 && state.deck === 0);
          phases++;
        }
      }
    }
  }
}
console.log({ phases, damage });

// Ignoring the visible launch gate breaks the brace, then spends a heart.
// The vocabulary order remains exactly the one waiting on the benches.
const still = giantDespair({
  held: () => false,
  fx: { burst() {} },
  sfx() {},
  round: () => ({ target: vocabulary[0], options: vocabulary }),
});
vocabulary.forEach(still.remember);
still.reset(0, 1, true);
const order = still.word();
let firstHit = "";
for (let frame = 0; frame < 1200; frame++) {
  const result = still.step(0.8 / 60);
  if (result !== "none") {
    firstHit = result;
    break;
  }
}
assert.equal(firstHit, "hurt");
assert.equal(still.debug().brace, false);
assert.equal(still.debug().tool, false);
assert.equal(still.word(), order);
console.log(
  "PASS physical barrel impact spends the brace before a heart and retains the order",
);
