import type { Word } from "../words";

type Parcel = { x: number; y: number; w: number; h: number; wide: boolean };
type District = { plots: Parcel[]; unused: number };

export function wideCable(word: string) {
  return (word.normalize("NFC").match(/\p{L}/gu)?.length ?? 0) >= 7;
}

// Split blocks around the bridge into straight double-width streets and
// winding single streets. Empty plots become buildings, never open gaps.
function divide(
  w: number,
  h: number,
  thick: number,
  thin: number,
  cache: Map<string, District | null>,
): District | null {
  const key = [w, h, thick, thin].join();
  if (cache.has(key)) return cache.get(key)!;
  let best: District | null = null;
  if (!thick && !thin) best = { plots: [], unused: w * h };
  else if (6 * thick + 3 * thin <= w * h) {
    if (thin === 1 && !thick)
      best = { plots: [{ x: 0, y: 0, w, h, wide: false }], unused: 0 };
    else if (thick === 1 && !thin && (w === 2 || h === 2))
      best = { plots: [{ x: 0, y: 0, w, h, wide: true }], unused: 0 };
    for (const across of [true, false]) {
      const edge = across ? w : h;
      for (let k = 1; k < edge && best?.unused !== 0; k++) {
        for (let a = 0; a <= thick; a++)
          for (let b = 0; b <= thin; b++) {
            const first = divide(across ? k : w, across ? h : k, a, b, cache);
            if (!first) continue;
            const second = divide(
              across ? w - k : w,
              across ? h : h - k,
              thick - a,
              thin - b,
              cache,
            );
            if (
              !second ||
              (best && first.unused + second.unused >= best.unused)
            )
              continue;
            best = {
              plots: first.plots.concat(
                second.plots.map((p) => ({
                  ...p,
                  x: p.x + (across ? k : 0),
                  y: p.y + (across ? 0 : k),
                })),
              ),
              unused: first.unused + second.unused,
            };
          }
      }
    }
  }
  cache.set(key, best);
  return best;
}

function bridgePlots(
  n: number,
  w: number,
  h: number,
  thick: number,
  thin: number,
) {
  const x = Math.floor((n - w) / 2),
    y = Math.floor((n - h) / 2);
  const right = n - x - w,
    bottom = n - y - h;
  const corners = [
    [0, 0, x, y],
    [x + w, 0, right, y],
    [0, y + h, x, bottom],
    [x + w, y + h, right, bottom],
  ];
  const cache = new Map<string, District | null>();
  const choices = new Map<string, District | null>();
  function choose(i: number, a: number, b: number): District | null {
    if (i === corners.length) return a || b ? null : { plots: [], unused: 0 };
    const key = [i, a, b].join();
    if (choices.has(key)) return choices.get(key)!;
    const [left, top, width, height] = corners[i];
    let best: District | null = null;
    for (let thick = 0; thick <= a; thick++)
      for (let thin = 0; thin <= b; thin++) {
        const block = divide(width, height, thick, thin, cache);
        if (!block) continue;
        const rest = choose(i + 1, a - thick, b - thin);
        if (!rest || (best && block.unused + rest.unused >= best.unused))
          continue;
        best = {
          plots: block.plots
            .map((p) => ({ ...p, x: left + p.x, y: top + p.y }))
            .concat(rest.plots),
          unused: block.unused + rest.unused,
        };
      }
    choices.set(key, best);
    return best;
  }
  const result = choose(0, thick, thin);
  return result && { x, y, plots: result.plots };
}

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
  const widths = words.slice(0, lines).map((w) => wideCable(w.es));
  const wideBridge = bridge && widths.some(Boolean);
  const w = widths[1] ? 2 : 1,
    h = widths[0] ? 2 : 1;
  let blocks = null;
  if (wideBridge) {
    const thick = widths.slice(2).filter(Boolean).length;
    do {
      blocks = bridgePlots(n, w, h, thick, lines - 2 - thick);
      if (!blocks) n++;
    } while (!blocks && n <= 9);
    if (!blocks) throw Error("No supported river district layout");
  }
  const bridgeCells: number[] = [];
  const trunks = !bridge && widths.some(Boolean);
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
  if (blocks) {
    const { x, y, plots } = blocks;
    const occupied = new Uint8Array(n * n);
    crossing = map(y * n + x);
    for (let row = 0; row < h; row++)
      for (let col = 0; col < w; col++)
        bridgeCells.push(map((y + row) * n + x + col));
    route.push(stripe(0, y, n, 1), stripe(x, 0, 1, n));
    if (h === 2) offsets[0] = map((y + 1) * n) - route[0][0];
    if (w === 2) offsets[1] = map(x + 1) - route[1][0];
    for (let i = 2; i < lines; i++) {
      const index = plots.findIndex((p) => p.wide === widths[i]);
      const p = plots.splice(index, 1)[0];
      if (!p.wide) route.push(stripe(p.x, p.y, p.w, p.h));
      else if (p.w === 2) {
        route.push(stripe(p.x, p.y, 1, p.h));
        offsets[i] = map(p.y * n + p.x + 1) - route[i][0];
      } else {
        route.push(stripe(p.x, p.y, p.w, 1));
        offsets[i] = map((p.y + 1) * n + p.x) - route[i][0];
      }
    }
    for (let i = 0; i < lines; i++)
      for (const j of route[i]) {
        occupied[j] = 1;
        if (offsets[i]) occupied[j + offsets[i]] = 1;
      }
    for (let j = 0; j < occupied.length; j++) if (!occupied[j]) walls.push(j);
  } else if (bridge) {
    const m = Math.floor(n / 2),
      b = n - m - 1;
    crossing = map(m * n + m);
    bridgeCells.push(crossing);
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
        .sort((a, b) => Number(wideCable(b.es)) - Number(wideCable(a.es)));
      for (let i = 0; i < lines; i++) words[i] = sorted[i];
      const heavy = sorted.filter((w) => wideCable(w.es)).length;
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
        return { n, route, walls, offsets, crossing, bridgeCells };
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
  return { n, route, walls, offsets, crossing, bridgeCells };
}
