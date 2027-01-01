import type { Lesson } from "./lesson";

export const sunLines = {
  tower: "la montaña",
  crystal: "Cristal",
  bridge: "puente",
  roll: "Lleva la piedra al centro.",
  listen: "Escucha para encontrar el camino.",
  stone: "Pisa la piedra.",
  pass: "Toma el atajo o el camino largo.",
  open: "¡Lo lograste! Sigue el camino.",
} as const;

// Narrow rim, then a stone bowl and a giant arch. The three spans and
// the secret cut through the first switchback share the collision grid.
export function canyonPlan() {
  const grid = Array.from({ length: 21 }, () => Array<string>(21).fill("#"));
  const path = (...points: number[]) => {
    for (let i = 0; i + 3 < points.length; i += 2) {
      const [x, z, u, v] = points.slice(i, i + 4);
      for (let j = Math.min(z, v); j <= Math.max(z, v); j++)
        for (let k = Math.min(x, u); k <= Math.max(x, u); k++) grid[j][k] = ".";
    }
  };
  path(10, 19, 10, 16, 7, 16, 7, 18, 3, 18, 3, 13, 5, 13, 5, 9);
  path(9, 17, 11, 16);
  path(10, 16, 14, 16, 14, 18, 17, 18, 17, 15, 15, 15);
  path(3, 17, 1, 17, 1, 15);
  path(5, 14, 8, 14, 8, 12, 10, 12);
  path(4, 13, 5, 14);
  path(4, 9, 6, 8);
  path(5, 9, 1, 9, 1, 6, 3, 6, 3, 4, 8, 4, 8, 7, 12, 7);
  path(5, 8, 5, 6, 3, 6);
  path(5, 6, 6, 6, 6, 4);
  path(3, 4, 3, 2, 1, 2);
  path(12, 7, 12, 13, 15, 13, 15, 11, 18, 11, 18, 6, 15, 6, 15, 2, 8, 2, 8, 1);
  path(12, 9, 16, 9, 16, 11);
  path(18, 10, 19, 10, 19, 14, 17, 14);
  path(18, 6, 18, 3, 19, 3);
  path(7, 1, 9, 2);
  path(6, 14, 6, 13);
  path(14, 18, 14, 19);
  path(17, 18, 18, 18);
  path(19, 10, 19, 9);
  const marks: Record<string, number[][]> = {
    S: [[10, 19]],
    U: [[10, 16]],
    W: [[3, 17]],
    A: [[5, 13]],
    N: [[5, 9]],
    R: [[1, 6]],
    Q: [[8, 7]],
    L: [[12, 7]],
    P: [[18, 11]],
    I: [[15, 6]],
    O: [[12, 2]],
    D: [[8, 1]],
    "=": [
      [5, 12],
      [5, 11],
      [5, 10],
    ],
    "+": [
      [9, 7],
      [10, 7],
      [11, 7],
    ],
    "~": [
      [15, 5],
      [15, 4],
      [15, 3],
    ],
    ":": [
      [4, 16],
      [5, 16],
      [6, 16],
    ],
    C: [
      [13, 16],
      [1, 15],
      [10, 12],
      [1, 2],
      [17, 14],
      [19, 3],
    ],
    G: [
      [7, 18],
      [3, 14],
      [2, 9],
      [5, 4],
      [12, 10],
      [18, 8],
      [9, 2],
    ],
    F: [
      [5, 14],
      [8, 5],
      [16, 6],
    ],
    M: [
      [3, 9],
      [12, 8],
      [15, 11],
      [13, 2],
    ],
    B: [
      [5, 18],
      [14, 17],
      [3, 5],
      [14, 9],
      [19, 12],
      [18, 5],
    ],
    H: [
      [9, 17],
      [6, 13],
      [4, 8],
      [18, 18],
      [7, 2],
    ],
    V: [
      [11, 17],
      [17, 15],
      [14, 19],
      [19, 9],
      [9, 1],
    ],
  };
  for (const [k, coords] of Object.entries(marks)) for (const [x, z] of coords) grid[z][x] = k;
  return grid.map((r) => r.join(""));
}

// A stone never stops partway along an open line. Mirroring both the
// blockers and start keeps an equally short solution on the return visit.
export const reflect = (i: number) => i + 4 - 2 * (i % 5);
export const wall = (i: number, flip: boolean) => [2, 3, 5, 13].includes(flip ? reflect(i) : i);
export function rollStone(i: number, dir: number, flip: boolean) {
  for (;;) {
    const j = i + [-5, 1, 5, -1][dir];
    if (j < 0 || j >= 25 || Math.abs((j % 5) - (i % 5)) > 1 || wall(j, flip)) return i;
    i = j;
  }
}
export function stoneHint(start: number, flip: boolean) {
  const visit = new Map([[start, -1]]);
  for (const [i, first] of visit) {
    if (i === 12) return first;
    for (let d = 0; d < 4; d++) {
      const j = rollStone(i, d, flip);
      if (!visit.has(j)) visit.set(j, first < 0 ? d : first);
    }
  }
  return -1;
}
// Recall the three objects that actually powered the trail on this visit.
export const steppingWord = (p: Pick<Lesson, "tasks">, n: number) => p.tasks[2 * n];
