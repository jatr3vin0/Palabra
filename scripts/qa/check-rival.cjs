// Run with node scripts/qa/check-rival.cjs from the repository root.
const assert = require("node:assert/strict");
const { buildSync } = require("esbuild");
const source = buildSync({
  entryPoints: ["src/quest/games/pairRival.ts"],
  bundle: true,
  platform: "node",
  write: false,
}).outputFiles[0].text;
const out = { exports: {} };
new Function("module", "exports", source)(out, out.exports);
const { chooseSlot, pairRival } = out.exports;
const c = {
  sfx() {},
  say() {},
  fx: { burst() {}, popup() {}, confetti() {} },
  extraCoins: 0,
};
const ai = pairRival(c, 2);
ai.start(1);
for (const i of [0, 1, 2, 3, 2, 4]) ai.see(i, String(i));
assert.deepEqual(ai.dbg().known, [3, 2, 4]);
ai.start(2);
for (const i of [0, 1, 2, 3, 2, 4]) ai.see(i, String(i));
assert.deepEqual(ai.dbg().known, [0, 1, 3, 2, 4]);
ai.reset();
assert.deepEqual(ai.dbg().known, []);
for (const size of [2, 3]) {
  const slots = Array.from({ length: size * 3 }, (_, i) => i);
  const memory = new Map(slots.slice(1, size + 1).map((i) => [i, "pan"]));
  assert.equal(chooseSlot(slots, memory, undefined, size), 1);
  assert.equal(chooseSlot(slots.slice(2), memory, "pan", size), 2);
}
// Outside a visible flip the model must never read any hidden identity.
const cards = ["pan", "agua", "pan", "agua"].map((id) => ({
  open: 0,
  done: false,
  seenBy: 0,
  hazard: 0,
  get w() {
    assert.equal(this.open, 1, "hidden card read");
    return { id, es: id };
  },
}));
ai.see(1, "agua");
ai.see(3, "agua");
ai.miss();
for (let i = 0; i < 500 && ai.auto(); i++) ai.update(0.02, cards);
assert.equal(ai.dbg().turns, 1);
assert.deepEqual(
  cards.map((x) => x.done),
  [false, true, false, true],
);
assert.equal(ai.dbg().scores[2], 1);
ai.settle();
assert.equal(ai.previewFactor(), 0.5);
ai.reset();
ai.won(false, true);
ai.settle();
assert.equal(ai.previewFactor(), 1);
assert.equal(c.extraCoins, 3);
console.log(
  "PASS memory limits, known sets, hidden-card access, rival penalty and player reward",
);
