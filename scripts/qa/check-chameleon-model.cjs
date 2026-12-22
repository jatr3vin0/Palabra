// Fixed-step checks of the real grid, word clues, shutters and exit chase.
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
modules["./codeLetters"] = load("codeLetters");
const { chameleonKeep } = load("chameleonKeep");
const { grade, foldCode } = modules["./codeLetters"];
assert.deepEqual(
  grade("CASA", "ASAA"),
  [1, 1, 0, 2],
  "duplicate letters are consumed once",
);
assert.equal(foldCode("el pingüino"), "ELPINGUINO");
const words = ["caña", "calle", "piedra", "ventana", "el globo", "agua"].map(
  (es) => ({ id: es, es, en: es, emoji: "" }),
);
const kits = [
  undefined,
  { ward: true, replay: true, coins: 6 },
  { ward: false, replay: false, coins: 2 },
];
let phases = 0,
  damage = 0,
  pursuits = 0;
for (const speed of [0.44, 0.62, 0.8, 1, 1.24]) {
  for (const [idx, kit] of kits.entries()) {
    for (const pool of [words.slice(0, 1), words.slice(1, 3), words]) {
      for (const delayed of [false, true]) {
        const c = {
          t: 0,
          speed,
          held: () => false,
          extraCoins: 0,
          fx: { burst() {} },
          sfx() {},
          pool: () => pool,
          round: (_count, options) => ({
            target: options?.from?.[0] ?? pool[0],
            options: pool,
          }),
        };
        const room = chameleonKeep(c);
        pool.forEach(room.remember);
        room.carry(kit);
        let hearts = 3;
        for (let phase = 0; phase < 3; phase++) {
          room.reset(phase, 1 + idx * 3 + phase, idx === 1);
          let result = "none";
          for (let frame = 0; frame < Math.ceil(6000 / speed); frame++) {
            if (room.takeCall() && !delayed) room.acknowledge(room.version());
            room.guide();
            result = room.step(speed / 60);
            if (result === "strike") break;
            if (result === "hurt" || result === "wrong") {
              damage++;
              if (--hearts <= 0) break;
            }
          }
          const state = room.debug();
          assert.equal(
            result,
            "strike",
            JSON.stringify({ speed, idx, delayed, state }),
          );
          assert.equal(state.seals, 7);
          assert.equal(state.x, state.exit);
          assert(state.solved && state.steps >= 9);
          if (phase === 2) {
            assert(state.escaped && state.animal >= 0);
            pursuits++;
          }
          phases++;
        }
      }
    }
  }
}
console.log({ phases, damage, pursuits });

// A gate cannot be bypassed, but a real green in a partial guess opens it.
// Exhausting the probe reserve returns to the same unfinished code.
const casa = { id: "casa", es: "casa", en: "house", emoji: "" };
const keys = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
const exam = chameleonKeep({
  held: () => false,
  fx: { burst() {} },
  sfx() {},
  extraCoins: 0,
  pool: () => [casa],
  round: () => ({ target: casa, options: [casa] }),
});
exam.remember(casa);
exam.reset(0, 1, false);
const start = exam.debug().start;
function tick(n) {
  let last = "none";
  for (let i = 0; i < n; i++) {
    const result = exam.step(0.8 / 60);
    if (result !== "none") last = result;
  }
  return last;
}
function submit(word) {
  for (const letter of word) {
    const k = keys.indexOf(letter);
    exam.down({ x: 50 + (k % 9) * 76, y: 817 + Math.floor(k / 9) * 46 });
  }
  exam.act();
  return tick(1);
}
exam.dir("right");
tick(18);
assert.equal(exam.debug().x, start + 1);
exam.dir("right");
tick(18);
assert.equal(exam.debug().x, start + 1);
assert.equal(submit("COCA"), "none");
assert.deepEqual(exam.debug().probes[0].result, [2, 0, 0, 2]);
assert.equal(exam.debug().solved, false);
exam.dir("right");
tick(18);
assert.equal(exam.debug().x, start + 2);
assert.equal(exam.debug().seals, 1);
for (const probe of ["PATO", "TAPA", "VASO"])
  assert.equal(submit(probe), "none");
assert.equal(submit("NASA"), "wrong");
assert.equal(exam.debug().secret, "CASA");
assert.equal(exam.debug().seals, 1);
assert.equal(exam.debug().solved, false);
console.log(
  "PASS a partial green unlocks a physical gate and failed probes retain the code and seal",
);
