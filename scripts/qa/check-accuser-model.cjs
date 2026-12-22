// Fixed-step checks of the actual flight, projectiles, cargo and extraction.
const fs = require("node:fs");
const assert = require("node:assert/strict");
const ts = require("typescript");

const modules = {
  "./field": {},
  "./squadronArt": {},
  "../draw": { clamp: (x, a, b) => Math.max(a, Math.min(b, x)) },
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
const { accuserFleet } = load("accuserFleet");
const vocabulary = ["casa", "mujer", "silla", "agua", "puerta", "cama"].map(
  (es) => ({ id: es, es, en: es, emoji: "" }),
);
const kits = [
  undefined,
  { wing: true, focus: 4, shield: 3 },
  { wing: false, focus: 1, shield: 2 },
];
const damageByCause = {};
let phases = 0,
  damage = 0,
  pulses = 0,
  blockedShots = 0;
for (const speed of [0.44, 0.62, 0.8, 1, 1.24]) {
  for (const cadence of [4, 8, 12, 16]) {
    for (const [idx, kit] of kits.entries()) {
      for (const size of [1, 3, 6]) {
        const pool = vocabulary.slice(0, size);
        const c = {
          t: 0,
          speed,
          held: () => false,
          fx: { burst() {} },
          sfx() {},
          round: () => ({ target: pool[0], options: pool }),
        };
        const fleet = accuserFleet(c);
        pool.forEach(fleet.remember);
        fleet.carry(kit);
        let hearts = 3;
        for (let phase = 0; phase < 3; phase++) {
          fleet.reset(phase, 1 + idx * 3 + phase, idx === 1);
          let result = "none";
          for (let frame = 0; frame < Math.ceil(7400 / speed); frame++) {
            if (fleet.takeCall()) fleet.acknowledge(fleet.version());
            if (frame % cadence === 0) fleet.guide();
            result = fleet.step(speed / 60);
            if (result === "strike") break;
            if (result === "hurt" || result === "wrong") {
              damage++;
              const cause = phase + " " + fleet.debug().lastThreat;
              damageByCause[cause] = (damageByCause[cause] || 0) + 1;
              if (--hearts <= 0) break;
            }
          }
          const state = fleet.debug();
          assert.equal(
            result,
            "strike",
            JSON.stringify({ speed, cadence, idx, state }),
          );
          assert.ok(state.hits >= 8);
          if (phase === 0) assert.equal(state.destroyed, 2);
          if (phase === 1)
            assert.ok(state.wing && state.rescued && state.mineWave > 0);
          if (phase === 2)
            assert.ok(state.escape && state.y <= 620 && state.objective === 2);
          pulses += state.pulses;
          blockedShots += state.doorBlocks;
          phases++;
        }
      }
    }
  }
}
console.log({ phases, damage, pulses, blockedShots, damageByCause });
