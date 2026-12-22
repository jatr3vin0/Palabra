// Fixed-clock runs through the production deduction, input and extraction logic.
const fs = require("node:fs");
const assert = require("node:assert/strict");
const ts = require("typescript");

const modules = {
  "./field": {},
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
modules["./surveyGrid"] = load("surveyGrid");
const { surveySembrador } = load("surveySembrador");
const vocabulary = [
  "puerta",
  "silla",
  "casa",
  "perro",
  "manzana",
  "ventana",
].map((es) => ({ id: es, es, en: es, emoji: "" }));
const loadouts = [
  undefined,
  { ward: false, sonar: true },
  { ward: true, sonar: false },
];
let phases = 0;
let losses = 0;
for (const speed of [0.44, 0.62, 0.8, 1, 1.24]) {
  for (const cadence of [4, 7, 10, 15]) {
    for (const [index, loadout] of loadouts.entries()) {
      for (const size of [1, 2, 6]) {
        const pool = vocabulary.slice(0, size);
        const c = {
          t: 0,
          speed,
          fx: { burst() {} },
          sfx() {},
          round: () => ({ target: pool[0], options: pool }),
        };
        const s = surveySembrador(c);
        pool.forEach(s.remember);
        s.carry(loadout);
        for (let phase = 0; phase < 3; phase++) {
          s.reset(phase, index + 1, index === 2);
          let finish = "";
          for (let f = 0; f < 9000; f++) {
            c.t += 1 / 60;
            if (f % cadence === 0) s.guide();
            if (s.takeCall()) s.acknowledge(s.version());
            finish = s.step(speed / 60);
            if (finish === "hurt" || finish === "wrong") losses++;
            if (finish === "strike") break;
          }
          const state = s.debug();
          assert.equal(
            finish,
            "strike",
            JSON.stringify({ phase, speed, pool, state }),
          );
          assert.equal(state.cuts, Math.min(size, phase + 1));
          assert.equal(state.safe + state.flags, 36);
          if (phase === 2) assert.equal(state.pos, state.exit);
          phases++;
        }
      }
    }
  }
}
assert.equal(losses, 0);
console.log({ phases, losses });
