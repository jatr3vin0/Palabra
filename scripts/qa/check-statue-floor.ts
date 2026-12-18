// Bundle with esbuild --bundle --platform=node, then run with node.
// Exhaustively exercise every ordering of one to six stones, including
// all prefixes with one or more decoys left on the board.
import { strict as assert } from "node:assert";
import { statueFloor, neighbor } from "../../src/quest/games/statueFloor";
const board = statueFloor();
let moves = 0,
  turns = 0,
  routes = 0,
  deliveries = 0;
function checkOrder(order: number[], row: number, ice: boolean) {
  board.reset(row);
  let pilgrim = 9;
  for (let i = 0; i < order.length; i++) board.put(i * 8 + 10, i);
  for (const index of order) {
    let pos = 10 + index * 8;
    // Stage each statue in the central aisle, align it, then send it east.
    for (let k = 0; k < 12 && pos !== board.gate; k++) {
      const shift = row - Math.floor(pos / 8);
      const step = pos % 8 >= 4 && shift ? Math.sign(shift) * 8 : 1;
      const behind = neighbor(pos, -step);
      assert.equal(board.at(pos), index);
      assert(board.walk(pilgrim, behind));
      while (board.length) {
        const n = board.next();
        assert.equal(board.at(n), -1);
        assert.notEqual(n, board.gate);
        assert.equal(
          Math.abs((n % 8) - (pilgrim % 8)) +
            Math.abs((n >> 3) - (pilgrim >> 3)),
          1,
        );
        pilgrim = n;
      }
      assert.equal(pilgrim, behind);
      const next = board.end(pos, step, ice);
      assert.notEqual(next, pos);
      for (let q = pos + step; ; q += step) {
        assert.equal(board.at(q), -1);
        assert(q >= 0 && q < 64);
        if (q === next) break;
      }
      board.put(pos, -1);
      pilgrim = pos;
      pos = next;
      if (pos !== board.gate) board.put(pos, index);
      if (step !== 1) turns++;
      moves++;
    }
    assert.equal(pos, board.gate);
    deliveries++;
  }
  routes++;
}
function visit(done: number[], left: number[]) {
  if (!left.length) {
    for (let r = 2; r <= 5; r++)
      for (const ice of [true, false]) checkOrder(done, r, ice);
    return;
  }
  for (const n of left)
    visit(
      [...done, n],
      left.filter((k) => k !== n),
    );
}
for (let count = 1; count <= 6; count++)
  visit(
    [],
    Array.from({ length: count }, (_, i) => i),
  );
assert.equal(routes, 6984);
board.reset(3);
board.put(27, 0);
board.put(28, 1);
assert.equal(board.end(27, 1, true), 27);
assert.equal(board.end(27, -1, true), 25);
assert.equal(board.end(27, 8, true), 51);
assert.equal(board.end(27, -8, true), 11);
assert(!board.walk(19, 27));
assert(!board.walk(19, board.gate));
assert.equal(neighbor(7, 1), -1);
assert.equal(neighbor(8, -1), -1);
console.log({ routes, deliveries, moves, turns });
