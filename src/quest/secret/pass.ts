import { tile } from "./vault";
export const region = (z: number) =>
  z / tile >= 19 ? 0 : z / tile >= 12 ? 1 : 2;
export const helper = (m: { z: number }) =>
  ["esperanza", "obstinado", "caridad"][region(m.z)];
export const friends = ["fiel", "interprete", "vigilante"];
export const sisters = ["discrecion", "prudencia", "caridad"];
export const patron = [
  "evangelista",
  "ayuda",
  "esperanza",
  "discrecion",
  "fiel",
  "evangelista",
  "evangelista",
  "pasion",
  "evangelista",
  "esperanza",
  "esperanza",
  "esperanza",
];
export const side = "JY";
export function passPlan() {
  // Each trail curves around a lava shelf. The optional brittle rock is at
  // the mouth of a short cut, never between a spawn and a required stop.
  const grid: string[][] = Array.from({ length: 26 }, () =>
    Array(21).fill("#"),
  );
  const path = (...pts: number[]) => {
    for (let i = 2; i < pts.length; i += 2) {
      const x = pts[i - 2],
        z = pts[i - 1],
        dx = pts[i] - x,
        dz = pts[i + 1] - z;
      for (let j = 0; j <= Math.max(Math.abs(dx), Math.abs(dz)); j++)
        grid[z + Math.sign(dz) * j][x + Math.sign(dx) * j] = ".";
    }
  };
  const put = (x: number, z: number, k: string) => {
    grid[z][x] = k;
  };
  // Descent. Fiel waits between the stone pillars.
  path(10, 24, 10, 22, 8, 22, 8, 20, 2, 20, 2, 23, 5, 23, 5, 22, 7, 22, 2, 22);
  path(10, 24, 13, 24, 13, 22, 18, 22, 18, 24, 15, 24);
  path(10, 22, 11, 22, 11, 19, 16, 19, 16, 21, 14, 21);
  path(10, 23, 9, 23, 9, 22, 10, 22);
  path(3, 20, 3, 19, 1, 19);
  path(5, 20, 5, 19);
  path(9, 24, 8, 24);
  path(12, 19, 12, 20);
  // Ash terraces. An overgrown loop runs west below the bridge.
  path(
    16,
    17,
    16,
    15,
    14,
    15,
    14,
    17,
    8,
    17,
    8,
    15,
    5,
    15,
    5,
    17,
    2,
    17,
    2,
    15,
  );
  path(14, 15, 9, 15, 9, 14, 6, 14, 6, 12, 3, 12);
  path(16, 15, 18, 15, 18, 12, 12, 12, 12, 14, 14, 14);
  path(9, 17, 9, 15);
  path(18, 15, 19, 15, 19, 17);
  path(16, 13, 16, 14);
  path(4, 12, 4, 13);
  path(10, 15, 10, 16);
  // The ridge has a deep southern spur and an open court at the mirrors.
  path(3, 10, 3, 8, 6, 8, 6, 10, 11, 10, 11, 8, 13, 8, 13, 10, 16, 10);
  path(6, 8, 9, 8, 9, 7, 14, 7, 14, 5, 17, 5, 17, 8, 16, 8);
  path(3, 8, 1, 8, 1, 5, 7, 5, 7, 7);
  path(4, 5, 4, 6);
  path(17, 6, 19, 6, 19, 9);
  path(9, 10, 9, 9);
  path(13, 7, 13, 8);
  path(17, 3, 10, 3, 10, 1);
  path(10, 2, 7, 2, 7, 3);
  path(13, 3, 13, 2);
  for (const [z, s] of [
    [24, "8H 10S 13B 15Y"],
    [23, "3X 5G 18M"],
    [22, "2W 6: 7J 10U 15V 17C"],
    [21, "8B 11G 14H"],
    [20, "3G 5X 12C"],
    [19, "1V 5C 14F 16A"],
    [18, "16="],
    [17, "2C 5B 10G 13X 19Y"],
    [16, "8M 10H 16G 19B"],
    [15, "2V 6G 10: 11J 14N 18M"],
    [14, "7B 14V 16H"],
    [13, "4H 6G 18X"],
    [12, "3Q 13C 16B 18R"],
    [11, "3+"],
    [10, "7X 10G 16Y"],
    [9, "3B 6M 9V 13B 19H"],
    [8, "3L 7J 8: 16V"],
    [7, "7C 11F 14G"],
    [6, "1G 4H 19C"],
    [5, "5X 7P 17I"],
    [4, "17~"],
    [3, "7C 10O 12B 15G"],
    [2, "13V"],
    [1, "10D"],
  ] as const)
    for (const token of s.split(" "))
      put(+token.slice(0, -1), z, token.slice(-1));
  return grid.map((r) => r.join(""));
}
// Sliding cargo. A turn keeps rolling to the next stop, including after
// a wrong move. Breadth first search supplies a useful hint from any stop.
export const obstructions = [1, 2, 3, 10, 19];
export function pushCrate(start: number, d: number) {
  if (!Number.isInteger(d) || d < 0 || d > 3) return start;
  let p = start;
  for (;;) {
    const next = p + [-5, 1, 5, -1][d];
    if (
      next < 0 ||
      next > 24 ||
      obstructions.includes(next) ||
      (d % 2 === 1 && Math.floor(p / 5) !== Math.floor(next / 5))
    )
      return p;
    p = next;
    if (p === 12) return p;
  }
}
export function pushHint(p: number) {
  const q = [[p, -1]],
    seen = new Set<number>();
  for (const [cell, first] of q) {
    if (cell === 12) return first;
    if (seen.has(cell)) continue;
    seen.add(cell);
    for (let n = 0; n < 4; n++)
      q.push([pushCrate(cell, n), first === -1 ? n : first]);
  }
  return -1;
}
// A ray enters from the south. The four glass vanes can each turn a
// horizontal ray vertical or vice versa. Stop on the first unlit edge.
export const vanes = [
  [1, 4],
  [3, 4],
  [3, 1],
  [5, 1],
];
export function beam(mask: number) {
  let x = 1,
    y = 5,
    dx = 0,
    dy = -1;
  const points = [[x, y]],
    visits: number[] = [];
  for (let i = 0; i < 28; i++) {
    x += dx;
    y += dy;
    const n = vanes.findIndex(([a, b]) => a === x && b === y);
    if (x < 0 || x > 6 || y < 0 || y > 5 || (x === 5 && y === 4)) {
      points.push([x, y]);
      break;
    }
    if (n < 0) continue;
    visits.push(n);
    points.push([x, y]);
    const s = mask & (1 << n) ? 1 : -1;
    [dx, dy] = [s * dy, s * dx];
  }
  const solved = x === 5 && y === 4;
  return {
    points,
    solved,
    hint: solved
      ? -1
      : (visits.find((n) => !!(mask & (1 << n)) !== (n === 3)) ?? 0),
  };
}
