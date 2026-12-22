const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");

const modules = { "~/lib/voice": {}, "./field": {}, "./leviathanAssault": {} };
function load(file) {
  const { outputText } = ts.transpileModule(fs.readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const e = {};
  new Function("exports", "require", outputText)(e, (key) => modules[key]);
  return e;
}
modules["../spoken"] = load("src/quest/spoken.ts");
modules["./bubbleFlight"] = load("src/quest/games/bubbleFlight.ts");
const { foamWell } = load("src/quest/games/foamWell.ts");

const make = () => foamWell({ sfx() {}, fx: { burst() {}, confetti() {} } });

let phases = 0;
for (const speed of [0.44, 0.62, 0.8, 1, 1.24])
  for (const cadence of [0.18, 0.36, 0.59])
    for (const kit of [undefined, { shell: true, chill: 7, charge: true }])
      for (const spoken of [false, true]) {
        const game = make();
        game.carry(kit);
        for (let phase = 0; phase < 3; phase++) {
          game.reset(phase, 5 - phase, !!kit);
          let next = 0, event;
          for (let f = 0; f < 4800 / speed; f++) {
            if (game.takeCall()) game.acknowledge(game.version(), !spoken);
            next -= speed / 60;
            if (next <= 0) {
              game.guide();
              next = cadence;
            }
            event = game.step(speed / 60);
            assert.notEqual(event, "wrong", JSON.stringify(game.debug()));
            if (event === "strike") break;
          }
          const state = game.debug();
          assert.equal(event, "strike", JSON.stringify({ phase, speed, cadence, state }));
          assert.equal(state.opened, (phase + 1) * 2);
          assert.equal(state.pops, (phase + 1) * 6);
          if (phase === 0) assert(state.shot.bank > 0 && state.cuts >= 4);
          if (phase === 1) assert(state.shot.thread);
          if (phase === 2) assert(state.shot.roof && state.shot.bank > 0 && state.shot.vy > 0);
          phases++;
        }
      }
const wrong = make();
wrong.reset(0, 3, false);
const original = wrong.debug();
wrong.hint();
wrong.act();
let result = "none";
for (let i = 0; i < 160 && result === "none"; i++) result = wrong.step(1 / 60);
assert.equal(result, "wrong");
assert.equal(wrong.debug().word, original.word);
assert.deepEqual(wrong.debug().cells, original.cells);
assert.equal(wrong.debug().opened, 0);
for (let i = 0; i < 90; i++) wrong.step(1 / 60);
wrong.down({ x: 72, y: 866 });
assert.equal(wrong.debug().loaded, wrong.debug().hue, "ammo swap works after a rejected shot");

for (let phase = 0; phase < 3; phase++) {
  for (const shell of [true, false]) {
    const game = make();
    game.reset(phase, 0, false);
    game.carry({ shell, chill: 0, charge: false });
    let caught = false;
    for (let i = 0; i < 1500 && !caught; i++) {
      const state = game.debug();
      if (phase === 2 && i % 100 === 0) {
        game.down({ x: 103 + 103 * ((state.safe + 1) % 6), y: 785 });
        game.up({ x: 0, y: 0 });
      }
      caught = game.step(1 / 60) === "hurt" || (shell && !game.debug().armor);
    }
    assert(caught, "phase " + phase + " applies a real hazard");
    assert.equal(game.debug().opened, 0);
  }
}
console.log({ phases, wrongRetainsCluster: true, hazardCases: 6, wallGateAndRoof: true });
