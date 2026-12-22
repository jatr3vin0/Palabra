const assert = require("node:assert/strict");
const fs = require("node:fs");
const ts = require("typescript");

const modules = { "./field": {}, "~/lib/voice": {}, "./idolAssault": {} };
function load(path) {
  const { outputText } = ts.transpileModule(fs.readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  new Function("exports", "require", outputText)(exports, (key) => modules[key]);
  return exports;
}
modules["../spoken"] = load("src/quest/spoken.ts");
modules["./prismWell"] = load("src/quest/games/prismWell.ts");
const { idolWell } = load("src/quest/games/idolWell.ts");

function make() {
  return idolWell({
    fx: { burst() {}, confetti() {} },
    sfx() {},
  });
}
function wait(game, wanted, frames = 1600) {
  for (let i = 0; i < frames; i++) {
    const status = game.step(1 / 60);
    if (wanted(status, game.debug())) return status;
  }
  assert.fail(JSON.stringify(game.debug()));
}
function drop(game, correct, crown = false) {
  for (let i = 0; i < 6; i++) {
    const state = game.debug();
    if ((state.piece[0] === state.hue) === correct &&
        (!crown || state.piece.at(-1) === state.hue)) break;
    game.act();
  }
  for (let n = 0; n < 6 && game.debug().x !== game.debug().lane; n++)
    game.dir(game.debug().x < game.debug().lane ? "right" : "left");
  game.dir("down");
}

let phases = 0;
for (const speed of [0.44, 0.62, 0.8, 1, 1.24])
  for (const seed of [1, 7, 13])
    for (const kit of [
      undefined,
      { shield: true, super: true, jump: true },
      { shield: false, super: true, jump: false },
    ])
      for (const cadence of [0.17, 0.35, 0.6]) {
        const game = make();
        game.carry(kit);
        for (let phase = 0; phase < 3; phase++) {
          game.reset(phase, seed + phase, !!kit);
          let next = 0, result;
          for (let f = 0; f < 4800 / speed; f++) {
            if (game.takeCall()) game.acknowledge(game.version(), cadence === 0.6);
            next -= speed / 60;
            if (next <= 0) {
              game.guide();
              next = cadence;
            }
            result = game.step(speed / 60);
            assert.notEqual(result, "wrong");
            if (result === "strike") break;
          }
          const state = game.debug();
          assert.equal(result, "strike", JSON.stringify({ seed, phase, cadence, speed, state }));
          assert.equal(state.stageWins, (phase + 1) * 2);
          if (phase === 2) {
            assert.equal(state.mined, 2);
            assert(state.deepest >= 2);
          }
          phases++;
        }
      }

const mistaken = make();
mistaken.reset(0, 1, false);
const initial = mistaken.debug();
drop(mistaken, false);
assert.equal(wait(mistaken, (r) => r === "wrong"), "wrong");
assert.equal(mistaken.debug().word, initial.word);
assert.deepEqual(mistaken.debug().board, initial.board);
wait(mistaken, (_r, d) => d.rest === 0);
drop(mistaken, true);
wait(mistaken, (_r, d) => d.sequence === 1);
assert(mistaken.debug().matches >= 1);
assert.equal(mistaken.debug().stageWins, 1);
assert.notDeepEqual(mistaken.debug().board, initial.board, "the same live board persists");
assert(mistaken.debug().board[4].some((j) => j.ice));

for (const phase of [0, 1, 2]) {
  for (const shield of [false, true]) {
    const game = make();
    game.carry({ shield, super: false, jump: false });
    game.reset(phase, 1, false);
    const detected = wait(game, (r, d) => {
      assert.equal(d.wrong, 0, "an untouched automatic fall never rejects a word");
      return r === "hurt" || (shield && !d.guard);
    });
    assert.equal(detected, shield ? "none" : "hurt", "real attacks honor the inherited shield");
    assert.equal(game.debug().stageWins, 0);
    assert(game.debug().alarms > 0);
  }
}
const reserve = make();
reserve.carry({ shield: false, super: true, jump: false });
reserve.reset(0, 2, false);
const starting = reserve.debug();
reserve.down({ x: 115, y: 780 });
const swapped = reserve.debug();
assert.deepEqual(swapped.held, starting.piece, "reserve stores the original ordered stack");
assert.notDeepEqual(swapped.piece, starting.piece, "reserve deals a different color order");
reserve.dir("left");
reserve.dir("down");
wait(reserve, (_, state) => state.mode === "place" && state.board[1].length > starting.board[1].length);
assert.equal(reserve.debug().stageWins, 0, "a free drop leaves real material without claiming a seal");
reserve.dir("left");
reserve.down({ x: 609, y: 780 });
assert.equal(reserve.debug().superMove, false, "Super removes loose material where it is used");
assert.deepEqual(reserve.debug().board[1], starting.board[1], "Super leaves the structural foundation");
console.log({ phases, rejectedKeepsBoard: true, realAttacks: 6, doubleCascade: true, reserveAndSuper: true });
