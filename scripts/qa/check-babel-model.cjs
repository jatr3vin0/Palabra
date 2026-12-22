// Run real piece collisions at every pace before opening a browser.
const fs = require("node:fs");
const assert = require("node:assert/strict");
const ts = require("typescript");

const modules = { "./field": {}, "~/lib/voice": {} };
function load(filename) {
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, "utf8"), {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const exports = {};
  new Function("exports", "require", outputText)(exports, (key) => modules[key]);
  return exports;
}
modules["../spoken"] = load("src/quest/spoken.ts");
modules["./arenaWords"] = load("src/quest/games/arenaWords.ts");
modules["./well"] = load("src/quest/games/well.ts");
const { babelForge } = load("src/quest/games/babelForge.ts");
const words = ["casa", "lámina", "oro", "yeso", "silla", "puerta"].map((es) => ({
  id: es,
  es,
  en: es,
  emoji: "",
}));
function scene(pool) {
  const forge = babelForge({
    round: () => ({ target: pool[0], options: pool }),
    sfx() {},
    fx: { burst() {}, popup() {}, confetti() {} },
  });
  pool.forEach(forge.remember);
  return forge;
}
let phases = 0;
for (const speed of [0.44, 0.62, 0.8, 1, 1.24]) {
  for (const kit of [
    undefined,
    { shield: true, slow: 9, ram: true },
    { shield: false, slow: 0, ram: true },
  ]) {
    for (const pool of [words.slice(0, 1), words.slice(0, 2), words])
      for (const cadence of [0.2, 0.42, 0.71]) {
        const forge = scene(pool);
        forge.carry(kit);
        for (let phase = 0; phase < 3; phase++) {
          const step = speed / 60;
          forge.reset(phase, 1 + phase, !!kit);
          let next = 0, result = "none";
          for (let frame = 0; frame < 4500; frame++) {
            if (forge.takeCall()) forge.acknowledge(forge.version(), cadence > 0.42);
            next -= step;
            if (next <= 0) {
              forge.guide();
              next = cadence;
            }
            result = forge.step(step);
            assert.notEqual(result, "wrong", JSON.stringify(forge.debug()));
            if (result === "strike") break;
          }
          const state = forge.debug();
          assert.equal(result, "strike", JSON.stringify({ speed, cadence, phase, state }));
          assert.equal(state.racksCleared, (phase + 1) * 2);
          assert(state.rows >= (phase + 1) * 2, "actual rows cleared");
          phases++;
        }
      }
  }
}
const manual = scene(words);
manual.reset(0, 1, false);
let at = manual.debug();
function dropInto(forge, port) {
  const state = forge.debug();
  const [column, angle] = state.ports[port];
  for (let i = 0; i < 4 && forge.debug().angle !== angle; i++) forge.act();
  for (let i = 0; i < 9 && forge.debug().x !== column; i++)
    forge.dir(forge.debug().x > column ? "left" : "right");
  forge.dir("down");
}
function advance(forge, until, frames = 1600) {
  for (let i = 0; i < frames; i++) {
    const result = forge.step(1 / 60);
    if (until(result, forge.debug())) return result;
  }
  assert.fail(JSON.stringify(forge.debug()));
}
dropInto(manual, 1 - at.target);
assert.equal(advance(manual, (r) => r === "wrong"), "wrong");
assert.equal(manual.debug().word, at.word);
assert.equal(manual.debug().racksCleared, 0);
assert.deepEqual(manual.debug().board, at.board);
advance(manual, (_r, d) => d.rest <= 0);
dropInto(manual, at.target);
advance(manual, (_r, d) => d.charged && d.rest <= 0);
assert.equal(manual.debug().racksCleared, 0);
assert.equal(manual.debug().rows, 0);
dropInto(manual, 1 - at.target);
advance(manual, (_r, d) => d.rackIndex === 1);
assert(manual.debug().rows >= 1);

for (const phase of [0, 1, 2]) {
  for (const shield of [false, true]) {
    const pressed = scene(words);
    pressed.carry({ shield, slow: 0, ram: false });
    pressed.reset(phase, phase, false);
    advance(pressed, (_r, d) => d.warning > 0);
    for (let i = 0; i < 3; i++) pressed.dir(pressed.debug().danger ? "right" : "left");
    // Settle into the marked danger height without committing a hard drop.
    for (let i = 0; i < 11; i++) pressed.down({ x: 493, y: 857 });
    const caught = advance(pressed, (r, d) => r === "hurt" || (shield && !d.shield));
    assert.equal(caught, shield ? "none" : "hurt");
    assert.equal(pressed.debug().racksCleared, 0);
  }
}
console.log({ phases, penaltyRetainsRack: true, realClear: true, protectedAndUnprotectedAttacks: 6 });
