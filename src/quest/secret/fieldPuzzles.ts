import {drift} from "./riverPlan";
import {offerings} from "./gardenPlan";
import { lines } from "./directions";
export type Tool = "glass" | "ice" | "stone" | "water" | "wheel";
export type Site = readonly [
  stage: number,
  tool: Tool,
  fromX: number,
  fromRow: number,
  toX: number,
  toRow: number,
];
export const fieldLines = {
  jar: "Busca la vasija oculta.",
  box: "Rompe la caja.",
  ice: "Derrite el hielo.",
  water: "¡Fuego! Apaga el fuego con agua.",
  glass: "Enciende la lámpara.",
  stone: "Lleva la piedra al centro.",
  wheel: "Gira la válvula.",
  slide: "Empuja la piedra a la placa de peso.",
  turn: lines.turn,
  ready: "La salida está libre.",
};
const plans: Record<number, readonly Site[]> = {
  // First journey has three different halls. Index them separately.
  11: [[0, "ice", 6, 9, 5, 5]],
  12: [
    [2, "wheel", 4, 7, 9, 8],
    [3, "water", 9, 9, 6, 7],
  ],
  13: [[2, "glass", 3, 5, 7, 4]],
  2: [
    [1, "ice", 9, 16, 7, 14],
    [6, "wheel", 10, 10, 6, 9],
  ],
  3: [
    [1, "water", 9, 16, 6, 18],
    [4, "glass", 5, 8, 2, 6],
  ],
  4: [
    [1, "glass", 7, 17, 2, 16],
    [4, "stone", 14, 12, 9, 10],
  ],
  5: [
    [2, "stone", 4, 20, 8, 20],
    [5, "ice", 9, 15, 6, 12],
    [8, "wheel", 7, 6, 12, 7],
  ],
  6: [
    [2, "wheel", 13, 20, 9, 21],
    [4, "water", 7, 13, 11, 14],
    [7, "stone", 9, 9, 6, 6],
  ],
  7: [
    [0, "glass", 10, 19, 10, 16],
    [12, "ice", 10, 8, 10, 5],
  ],
  8: [
    [0, "water", 10, 20, 7, 21],
    [14, "glass", 12, 5, 9, 3],
  ],
};
export function routePlan(level: number, hall: number, row: (i: number) => number) {
  if(level===12)return drift;
  if(level===11)return offerings;
  if (level !== 9) return plans[level === 1 ? 10 + hall : level] ?? [];
  const tools: Tool[] = ["ice", "glass", "water", "stone", "wheel", "ice", "glass", "stone"];
  const sites = tools.map((tool, i): Site => {
    const at = i * 2,
      z = row(at);
    return [at, tool, 12, z + (i ? 3 : -2), 12, z - (i ? 4 : 11)];
  });
  // Take a flame and water around the two longer bends before the ambushes.
  sites.push([5, "ice", 12, row(5) + 2, 16, row(5) - 5], [11, "water", 12, row(11) + 2, 8, row(11) - 5]);
  return sites.sort((a, b) => a[0] - b[0]);
}
export const mirrors = [
  { inlet: 2, exit: 1, cells: [8, 0, 2, 6, 11], start: 1 },
  { inlet: 0, exit: 2, cells: [1, 5, 7, 3, 6, 10], start: 0 },
  { inlet: 1, exit: 0, cells: [4, 8, 10, 2, 7, 1], start: 12 },
];
// A ray can cross a mirror more than once. Stop on a repeated directed edge.
export function traceLight(pattern: number, mask: number) {
  const { inlet, exit, cells } = mirrors[pattern];
  let x = -1,
    y = inlet,
    dx = 1,
    dy = 0;
  const path = [[-0.42, y + 0.5]],
    lit = new Set<number>(),
    seen = new Set<number>();
  for (;;) {
    x += dx;
    y += dy;
    if (x < 0 || x >= 4 || y < 0 || y >= 3) {
      path.push([Math.min(4.25, Math.max(-0.13, x + 0.5)), Math.min(3.13, Math.max(-0.13, y + 0.5))]);
      return { path, lit, hit: x === 4 && y === exit };
    }
    const key = (y * 4 + x) * 8 + dx + dy * 2;
    if (seen.has(key)) return { path, lit, hit: false };
    seen.add(key);
    const i = cells.indexOf(y * 4 + x);
    if (i < 0) continue;
    path.push([x + 0.5, y + 0.5]);
    lit.add(i);
    [dx, dy] = mask & (1 << i) ? [dy, dx] : [-dy, -dx];
  }
}
// Sliding stones stop only at a wall or post. A groove catches a passing
// stone at the target, so returning from a wrong move never needs a restart.
export const courses = [
  { start: 12, end: 5, walls: [2, 9, 11] },
  { start: 3, end: 10, walls: [1, 6, 8, 13] },
  { start: 0, end: 6, walls: [1, 5, 14] },
];
const vectors = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
function slide(p: number, code: number, i: number) {
  const c = courses[p],
    [dx, dy] = vectors[i];
  let x = code % 4,
    y = Math.floor(code / 4);
  while (x + dx >= 0 && x + dx < 4 && y + dy >= 0 && y + dy < 4 && !c.walls.includes((y + dy) * 4 + x + dx)) {
    x += dx;
    y += dy;
    if (y * 4 + x === c.end) break;
  }
  return y * 4 + x;
}
// Two linked valves turn with each handle. A turn advances the adjacent
// gauge the other way. The three hands keep a constant total modulo four.
export function dial(code: number, i: number) {
  return (code >> (i * 2)) & 3;
}
export function initial(k: Tool, p: number) {
  if (k === "glass") return mirrors[p].start;
  if (k === "stone") return courses[p].start;
  return k === "wheel" ? [1 + 8 + 16, 2 + 4 + 16, 3 + 8 + 48][p] : 0;
}
export function goal(k: Tool, p: number, code: number) {
  return k === "glass" ? traceLight(p, code).hit : k === "stone" ? courses[p].end === code : code === 0;
}
export function options(k: Tool, p: number) {
  return k === "glass" ? mirrors[p].cells.length : k === "stone" ? 4 : k === "wheel" ? 3 : 0;
}
export function switchTool(k: Tool, p: number, code: number, i: number) {
  if (k === "glass") return code ^ (1 << i);
  if (k === "stone") return slide(p, code, i);
  const j = (i + 1) % 3;
  return (
    (code & ~((3 << (2 * i)) | (3 << (2 * j)))) |
    (((dial(code, i) + 1) & 3) << (2 * i)) |
    (((dial(code, j) + 3) & 3) << (2 * j))
  );
}
export function validPosition(k: Tool, p: number, code: number) {
  if (!options(k, p) || !Number.isInteger(code) || code < 0 || code > 63 || goal(k, p, code)) return false;
  if (k === "glass") return code < 1 << mirrors[p].cells.length;
  if (k === "wheel") return (dial(code, 0) + dial(code, 1) + dial(code, 2)) % 4 === 0;
  const reachable = new Set([courses[p].start]);
  for (const pos of reachable) {
    if (pos === code) return true;
    if (pos !== courses[p].end) for (let i = 0; i < 4; i++) reachable.add(slide(p, pos, i));
  }
  return false;
}
// Breadth-first hints use the actual board. No memorized sequence and no
// effect on the separate vocabulary score.
export function nextMove(k: Tool, p: number, code: number) {
  const queue = [[code, -1]],
    seen = new Set([code]);
  for (const [state, first] of queue) {
    if (goal(k, p, state)) return first;
    for (let i = 0; i < options(k, p); i++) {
      const after = switchTool(k, p, state, i);
      if (!seen.has(after)) {
        queue.push([after, first === -1 ? i : first]);
        seen.add(after);
      }
    }
  }
  return -1;
}
