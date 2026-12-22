// Isolated checks of written crossings, route seals, the press and binding.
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
modules["./crossGrid"] = load("crossGrid");
const { censorLibrary } = load("censorLibrary");
const words = [
  "casa",
  "sal",
  "tierra",
  "ventana",
  "puerta",
  "calma",
  "piedra",
  "norte",
].map((es) => ({ id: es, es, en: es, emoji: "" }));
const kits = [
  undefined,
  { vellum: true, coins: 6, cross: true },
  { vellum: false, coins: 2, cross: false },
];
let phases = 0,
  damage = 0,
  keptPress = 0;
for (const speed of [0.44, 0.62, 0.8, 1, 1.24]) {
  for (const [idx, kit] of kits.entries()) {
    for (const pool of [words.slice(0, 1), words.slice(0, 2), words]) {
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
            options: options?.from ?? pool,
          }),
        };
        const hall = censorLibrary(c);
        pool.forEach(hall.remember);
        hall.carry(kit);
        let hearts = 3;
        for (let phase = 0; phase < 3; phase++) {
          hall.reset(phase, 1 + idx * 3 + phase, idx === 1);
          let result = "none";
          for (let frame = 0; frame < Math.ceil(6600 / speed); frame++) {
            if (hall.takeCall() && !delayed) hall.acknowledge(hall.version());
            hall.guide();
            result = hall.step(speed / 60);
            if (result === "strike") break;
            if (result === "hurt" || result === "wrong") {
              damage++;
              if (--hearts <= 0) break;
            }
          }
          const state = hall.debug();
          assert.equal(
            result,
            "strike",
            JSON.stringify({ speed, idx, delayed, state }),
          );
          assert.equal(state.leaves, (1 << state.clues.length) - 1);
          assert.equal(state.at, state.exit);
          assert(
            state.crossings.length >= 1 &&
              state.steps >= 7 &&
              state.clues.every((clue) => clue.done),
          );
          if (phase === 1 && state.braces) keptPress++;
          if (phase === 2) assert(state.carried && state.censor >= 0);
          phases++;
        }
      }
    }
  }
}
console.log({ phases, damage, keptPress });

// Moving before copying is impossible. A failed checked entry keeps its
// target. A shared letter from an accepted entry cannot be erased by its neighbor.
const bank = words.slice();
const held = censorLibrary({
  held: () => false,
  extraCoins: 0,
  fx: { burst() {} },
  sfx() {},
  pool: () => bank,
  round: (_n, options) => ({
    target: options?.from?.[0] ?? bank[0],
    options: options?.from ?? bank,
  }),
});
bank.forEach(held.remember);
held.reset(0, 1, false);
const start = held.debug();
const first = start.clues[0],
  crossing = start.crossings[0];
const alphabet = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
function tick(n) {
  let result = "none";
  for (let i = 0; i < n; i++) {
    const out = held.step(0.8 / 60);
    if (out !== "none") result = out;
  }
  return result;
}
function tapTile(index) {
  const t = held.debug().tiles[index];
  held.down({ x: t.x, y: t.y });
  return tick(16);
}
function type(word) {
  for (const char of word) {
    const n = alphabet.indexOf(char);
    held.down({ x: 55 + (n % 9) * 76, y: 816 + Math.floor(n / 9) * 46 });
  }
}
tapTile(first.slots[0]);
assert.equal(held.debug().at, start.origin);
type("Z".repeat(first.text.length));
held.act();
assert.equal(tick(1), "wrong");
assert.equal(held.debug().clues[0].word, first.word);
assert.equal(held.debug().copies, 0);
tick(80);
type(first.text);
assert.equal(held.debug().copies, 1);
const sharedLetter = held.debug().tiles[crossing].letter;
assert(sharedLetter);
const state = held.debug();
const branch = state.clues.findIndex((q, i) => i && q.slots.includes(crossing));
held.down({ x: 35 + ((branch + 0.5) * 650) / state.clues.length, y: 202 });
tapTile(crossing);
type("Z");
assert.equal(held.debug().tiles[crossing].letter, sharedLetter);
tapTile(first.slots[0]);
assert.equal(held.debug().at, first.slots[0]);
console.log(
  "PASS accepted letters become real floor and a neighbor cannot overwrite the crossing",
);
