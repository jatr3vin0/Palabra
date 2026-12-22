import assert from "node:assert/strict";
import {
  well,
  lastPrismStack,
  points,
  scan,
  cycle,
  reachable,
  plan,
  collapse,
  type Jewel,
  type Token,
} from "../../src/quest/games/prismWell";
const apple = { id: "fruit", es: "manzana", en: "apple", emoji: "🍎", cat: "" };
const dog = { ...apple, id: "pet", es: "perro", emoji: "🐶" };
let cases = 0;
function test(name: string, fn: () => void) {
  fn();
  cases++;
  console.log("PASS", name);
}
function row(k = 0) {
  const a = well();
  for (let i = 0; i < 3; i++) a[i].push({ k });
  return a;
}
test("bidirectional cycle on long stacks", () => {
  for (let n = 3; n <= 5; n++) {
    const stack = Array.from({ length: n }, (_, k) => ({ k }));
    cycle(stack, 1);
    assert.equal(stack[0].k, n - 1);
    cycle(stack, -1);
    assert.equal(stack[0].k, 0);
  }
});
test("pair never triggers a match", () => {
  const b = row();
  b[0] = [];
  assert(!scan(b).removed.size);
});
test("shared picture on three different hues", () => {
  const b = row();
  for (let i = 0; i < 3; i++) {
    b[i][0].k = i;
    b[i][0].word = apple;
  }
  b[5].push({ k: 4 });
  const w = scan(b);
  assert(w.words.has(apple));
  assert.equal(w.removed.size, 4);
  assert(!w.dual);
});
test("dog digs through a single lane", () => {
  const b = row();
  b[2][0].word = dog;
  b[2].push({ k: 4 }, { k: 1 });
  b[4].push({ k: 2 });
  const w = scan(b);
  assert.equal(w.removed.size, 5);
  assert(!w.removed.has(b[4][0]));
});
test("combined color and picture double", () => {
  const b = row();
  for (const a of b.flat()) a.word = apple;
  const w = scan(b);
  assert(w.dual);
  assert.equal(points(w, 1, 3, -1).score, 600);
});
test("frozen neighbor thaws before a later wave", () => {
  const b = row();
  b[3].push({ k: 1, ice: true }, { k: 1 }, { k: 1 });
  const w = scan(b);
  assert.equal(w.removed.size, 3);
  assert.equal(w.thaw.size, 1);
  collapse(b, w, 1);
  assert.equal(scan(b).removed.size, 3);
});
test("diagonal triple and color trail", () => {
  const b = well();
  for (let i = 0; i < 4; i++)
    for (let y = 0; y <= i; y++)
      b[i].push({ k: y === i && i !== 3 ? 0 : ((i + 2 * y) % 4) + 1 });
  const w = scan(b);
  assert(w.diagonal);
  assert.equal(points(w, 1, -1, -1).score, 900);
  assert.equal(collapse(b, w, 1).painted.length, 1);
  assert.equal(b[3][3].k, 0);
});
test("flash, call, cascade and long multiplier", () => {
  const b = row(),
    w = scan(b);
  assert.equal(points(w, 1, 0, 1).score, 0);
  assert.equal(points(w, 1, 0, -1).score, 600);
  assert(points(w, 1, 0, -1).bonus);
  for (let i = 1; i <= 5; i++)
    assert.equal(points(w, i, 1, -1).score, 300 * 2 ** (i - 1));
  b[0][0].long = true;
  assert.equal(points(scan(b), 2, 1, -1).score, 1200);
});
test("timed explosion 3 by 3", () => {
  const b = well();
  for (let i = 0; i < 5; i++)
    for (let j = 0; j < 5; j++) b[i].push({ k: (2 * i + j) % 5 });
  b[2][2].fuse = 0;
  assert.equal(scan(b, { fuses: true }).removed.size, 9);
});
test("matching the bomb defuses it", () => {
  const b = row();
  b[1][0].fuse = 0;
  b[1].push({ k: 4 });
  assert.equal(scan(b, { fuses: true }).removed.size, 3);
});
test("rocks require an adjacent matching line", () => {
  for (const gold of [0, 4])
    for (const k of [0, 1]) {
      const b = row();
      b[3].push({ k, rock: true, gold });
      const w = scan(b);
      assert.equal(w.removed.has(b[3][0]), k === 0);
      assert.equal(w.gold, Number(k === 0 && gold > 0));
    }
});
test("protected treasure resists the first clear", () => {
  const b = row();
  b[0][0] = { k: 0, buried: 1, word: apple };
  b[4].push({ k: 1, word: dog, buried: 2 });
  const w = scan(b);
  assert.equal(collapse(b, w, 1).found.length, 0);
  assert.equal(b[0].length, 1);
  b[1].push({ k: 0 });
  b[2].push({ k: 0 });
  assert.deepEqual(collapse(b, scan(b), 2).found, [apple]);
  assert.equal(b[4].length, 1);
});
test("shaft removes only tallest column", () => {
  const b = well();
  b[1].push({ k: 0 });
  b[3].push({ k: 2 }, { k: 3 });
  assert.equal(scan(b, { shaft: true }).removed.size, 2);
});
test("burst reaches across a wall, plan stays reachable", () => {
  const b = well();
  b[2].push({ k: 1 }, { k: 2 }, { k: 1 });
  b[5].push({ k: 2 });
  const p: Jewel[] = [{ k: 0 }, { k: 1 }, { k: 2 }];
  assert.equal(reachable(b, 0, 2).hi, 1);
  assert(plan(b, p, 0, 2).at <= 1);
  assert.equal(scan(b, { burst: 2 }).removed.size, 2);
});
test("a stripped final prism can be earned on the second wave", () => {
  for (let k = 0; k < 5; k++)
    for (const cover of [0, 1]) {
      const b = well();
      b[3].push({ k, buried: k, word: { id: "sol", es: "sol" } as Token });
      if (cover) b[3].push({ k });
      const piece = lastPrismStack(b[3])!;
      b[3].push(...piece);
      assert.equal(collapse(b, scan(b), 1).found.length, 0);
      assert.equal(collapse(b, scan(b), 2).found.length, 1);
    }
});
test("the last prism can be uncovered after a diagonal changes its cover", () => {
  for (const [color, cap] of [[1, 3], [3, 1]]) {
    const b = well();
    b[5].push({ k: color, buried: color, word: apple }, { k: cap });
    // Another lane offers an immediate match with the same incoming stack.
    b[1].push({ k: cap }, { k: cap });
    const uncover = lastPrismStack(b[5])!;
    assert.equal(plan(b, uncover, 2, 8).at, 5);
    b[5].push(...uncover);
    assert.deepEqual(collapse(b, scan(b), 1).found, []);
    assert.equal(b[5].length, 1);
    b[5].push(...lastPrismStack(b[5])!);
    assert.deepEqual(collapse(b, scan(b), 1).found, []);
    assert.deepEqual(collapse(b, scan(b), 2).found, [apple]);
  }
});
test("an ice layer is thawed by matching the incoming stack", () => {
  const b = well();
  const cap = { k: 4, ice: true };
  b[3].push({ k: 1, buried: 1, word: dog }, cap);
  b[3].push(...lastPrismStack(b[3])!);
  assert.deepEqual(collapse(b, scan(b), 1).found, []);
  assert.equal(cap.ice, false);
  b[3].push(...lastPrismStack(b[3])!);
  assert.deepEqual(collapse(b, scan(b), 1).found, []);
  assert.equal(b[3].length, 1);
});
console.log(cases, "checks");
