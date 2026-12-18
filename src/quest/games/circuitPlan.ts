import type { Word } from "../words";

// Keep a constructive solution per town, including the second lane of each
// trunk and both decks of the crossing. No search or pathfinding during play.
export function circuitPlan(
  n: number,
  chapter: number,
  board: number,
  words: Word[],
  finale: boolean,
) {
  const lines = finale ? 8 : 4;
  const route: number[][] = [];
  const walls: number[] = [];
  const offsets = new Int16Array(lines);
  const bridge = finale || board === 2 || board === 5;
  const trunks = !bridge && (board === 3 || board === 6);
  const turn = (chapter + board * 3) % 8;
  function map(j: number) {
    let x = j % n,
      y = Math.floor(j / n);
    if (turn & 1) x = n - 1 - x;
    if (turn & 2) y = n - 1 - y;
    return turn & 4 ? x * n + y : y * n + x;
  }
  function stripe(x: number, y: number, w: number, h: number) {
    const a: number[] = [];
    for (let r = 0; r < h; r++)
      for (let c = 0; c < w; c++)
        a.push(map((r + y) * n + x + (r % 2 ? w - 1 - c : c)));
    return a;
  }
  function split(order: number[], parts: number) {
    for (let i = 0; i < parts; i++)
      route.push(
        order.slice(
          Math.floor((i * order.length) / parts),
          Math.floor(((i + 1) * order.length) / parts),
        ),
      );
  }
  let crossing = -1;
  if (bridge) {
    const m = Math.floor(n / 2),
      b = n - m - 1;
    crossing = map(m * n + m);
    const across = stripe(0, m, n, 1),
      down = stripe(m, 0, 1, n);
    const nw = stripe(0, 0, m, m),
      ne = stripe(m + 1, 0, b, m),
      sw = stripe(0, m + 1, m, b),
      se = stripe(m + 1, m + 1, b, b);
    if (finale) {
      route.push(across, down, nw, se);
      split(ne, 2);
      split(sw, 2);
    } else {
      // Approach the crossing from the two opposite districts. Each
      // approach leaves a free turn beyond the underpass in either order.
      route.push(
        sw.reverse().concat(across),
        ne.reverse().concat(down),
        nw,
        se,
      );
    }
  } else {
    let band = 0;
    if (trunks) {
      // The longest words are laid first. Each run reserves its outside
      // lane as it advances; the rest of the grid stays open to thin wires.
      const sorted = words
        .slice(0, lines)
        .sort((a, b) => b.es.length - a.es.length);
      for (let i = 0; i < lines; i++) words[i] = sorted[i];
      const heavy = sorted.filter((w) => w.es.length >= 7).length;
      // Small blocks cannot stack every wide line as parallel rows. Turn
      // a two-lane road around each corner. Narrow leads fold back along
      // the inside lane, so every cell remains reachable on a 5x5 board.
      if (heavy > n - lines) {
        const rotate = (x: number, y: number, side: number) => {
          for (let turn = 0; turn < side; turn++) [x, y] = [n - 1 - y, x];
          return map(y * n + x);
        };
        for (let side = 0; side < 4; side++) {
          const lane: number[] = [];
          for (let x = 0; x < n - 2; x++) lane.push(rotate(x, 0, side));
          if (side < heavy) offsets[side] = rotate(0, 1, side) - lane[0];
          else for (let x = n - 3; x >= 0; x--) lane.push(rotate(x, 1, side));
          route.push(lane);
        }
        walls.push(...stripe(2, 2, n - 4, n - 4));
        return { route, walls, offsets, crossing };
      }
      while (band < heavy) {
        const row = band * 2;
        route.push(stripe(0, row, n, 1));
        offsets[band] = map((row + 1) * n) - map(row * n);
        band++;
      }
    }
    const order = stripe(0, 2 * band, n, n - 2 * band);
    // Join the tip to an adjacent interior cell and reverse the tail.
    // This preserves adjacency and coverage while changing corners, dead ends
    // and the choice of which empty streets a player can take as a shortcut.
    let seed = (chapter + 1) * 391 + board * 149;
    for (let iter = 0; iter < 2 + chapter + board; iter++) {
      const tip = order[0],
        choices: number[] = [];
      for (let i = 2; i < order.length; i++) {
        const other = order[i];
        if (
          Math.abs((other % n) - (tip % n)) +
            Math.abs(Math.floor(other / n) - Math.floor(tip / n)) ===
          1
        )
          choices.push(i);
      }
      if (!choices.length) break;
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      const end = choices[seed % choices.length];
      for (let j = 0; j < Math.floor(end / 2); j++) {
        const v = order[j];
        order[j] = order[end - j - 1];
        order[end - j - 1] = v;
      }
      if (iter % 2 === 0) order.reverse();
    }
    if (board % 3 === 0) order.reverse();
    if (board > 1 && order.length >= 3 * (lines - band) + 2) {
      walls.push(order.shift()!, order.pop()!);
    }
    if (band < lines) split(order, lines - band);
    else walls.push(...order);
  }
  return { route, walls, offsets, crossing };
}
