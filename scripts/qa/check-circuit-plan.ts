// bun scripts/qa/check-circuit-plan.ts
import { circuitPlan } from "../../src/quest/games/circuitPlan";
import { strict as assert } from "node:assert";
let plans = 0;
for (const [chapter, baseSize] of [5, 6, 5, 6, 7, 6, 7, 8, 7, 9].entries()) {
  for (let board = 1; board <= (chapter === 9 ? 6 : 7); board++) {
    const finale = board === 6 && chapter === 9;
    for (let mask = 0; mask < (finale ? 256 : 16); mask++) {
      const words = Array.from({ length: finale ? 8 : 4 }, (_, i) => ({
        es: mask & (1 << i) ? "mariposa" : "sol",
        id: String(i),
        emoji: "",
        cat: "",
        en: "",
      }));
      const { n, route, walls, crossing, offsets, bridgeCells } = circuitPlan(
        baseSize,
        chapter,
        board,
        words,
        finale,
      );
      assert.equal(route.length, words.length);
      const occupied = new Uint8Array(n * n);
      const step = (j: number, k: number) =>
        Math.abs((j % n) - (k % n)) +
        Math.abs(Math.floor(j / n) - Math.floor(k / n));
      for (const j of walls) occupied[j]++;
      for (const [i, a] of route.entries()) {
        assert.ok(a.length >= 3);
        assert.equal(
          Boolean(offsets[i]),
          words[i].es === "mariposa",
          `chapter ${chapter + 1} town ${board} mask ${mask} wire ${i} ${words[i].es}`,
        );
        for (const [k, j] of a.entries()) {
          assert.ok(j >= 0 && j < n * n);
          if (k) assert.equal(step(j, a[k - 1]), 1);
          if (j === crossing) assert.equal(a[k + 1] - j, j - a[k - 1]);
          occupied[j]++;
          if (offsets[i]) {
            const q = j + offsets[i];
            assert.equal(step(j, q), 1);
            occupied[q]++;
          }
        }
      }
      for (const [j, h] of occupied.entries())
        assert.equal(h, bridgeCells.includes(j) ? 2 : 1);
      if (crossing >= 0) {
        assert.equal(
          bridgeCells.length,
          (offsets[0] ? 2 : 1) * (offsets[1] ? 2 : 1),
        );
        const axes = route
          .slice(0, 2)
          .map((a) => Math.abs(crossing - a[a.indexOf(crossing) - 1]));
        assert.deepEqual(
          axes.sort((a, b) => a - b),
          [1, n],
        );
      }
      plans++;
    }
  }
}
console.log(plans, "circuit layouts passed");
