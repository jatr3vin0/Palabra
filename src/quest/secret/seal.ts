import { T } from "../spoken";

// Already recorded in the Palabra road, vocabulary and arcade collections.
export const directions = [T.jetUp, T.escapeRight, T.jetDown, T.escapeLeft];
export const sealLines = {
  slide: "Empuja la caja a la placa.",
  glass: "Gira el espejo para abrir el sello.",
  hint: "pista",
} as const;
export type Place = readonly [number, number];
export const mirrors: Place[] = [
  [1.34, 3.78],
  [1.34, 2],
  [2.91, 2],
  [2.91, 0.14],
  [2.91, 3.78],
];
export const windows: Place[] = [
  [0.06, 0.14],
  [4.04, 0.14],
  [4.04, 3.78],
];
export const sun: Place = [0.06, 3.78];
const along: Place[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
];
export const cell = (pos: number): Place => [pos % 5, Math.floor(pos / 5)];

// Coordinates are in the plane of the gate, with y down. A silver slash
// reflects (x,y) to (-y,-x), a backslash reflects it to (y,x).
export function trace(mask: number) {
  const points: Place[] = [sun];
  let [x, y] = sun,
    dx = 1,
    dy = 0;
  for (let i = 0; i < mirrors.length * 2; i++) {
    let distance = dx ? (dx > 0 ? 4.52 - x : x + 0.52) : dy > 0 ? 4.52 - y : y + 0.52;
    let hit = -1;
    for (const [j, [a, b]] of [...mirrors, ...windows].entries()) {
      const d = dx ? (a - x) * dx : (b - y) * dy;
      if (d > 0.01 && d < distance && Math.abs(dx ? b - y : a - x) < 0.01) {
        distance = d;
        hit = j;
      }
    }
    x += distance * dx;
    y += distance * dy;
    points.push([x, y]);
    if (hit < 0 || hit >= mirrors.length) return { points, window: hit < 0 ? -1 : hit - mirrors.length };
    const sign = mask & (1 << hit) ? 1 : -1;
    [dx, dy] = [dy * sign, dx * sign];
  }
  return { points, window: -1 };
}

export class Seal {
  readonly rocks: number[];
  readonly start: number;
  readonly goal: number;
  readonly kind: "slide" | "glass";
  state: number;
  from: number;
  hinted = -1;
  motion = 0;
  duration = 0;
  opening = 0;
  constructor(glass: boolean, flip: boolean, variant: boolean) {
    this.kind = glass ? "glass" : "slide";
    const reflect = (n: number) => (flip ? n + 4 - 2 * (n % 5) : n);
    this.rocks = glass ? [] : (variant ? [1, 6, 14, 17] : [1, 2, 11, 18]).map(reflect);
    this.goal = glass ? (Number(flip) + Number(variant) * 2) % 3 : 12;
    // The first beam reaches the upper left rail. Even the shortest
    // solution needs three reflections changed on the way to the picture.
    this.start = glass
      ? 2 | (this.goal === 2 ? 0 : 4) | (this.goal === 1 ? 8 : 0)
      : reflect(variant ? 24 : 20);
    this.state = this.from = this.start;
  }
  get solved() {
    return this.opening > 0;
  }
  get wrongWindow() {
    if (this.kind !== "glass" || this.solved) return false;
    const hit = trace(this.state).window;
    return hit >= 0 && hit !== trace(this.from).window;
  }
  get busy() {
    return this.motion > 0 || this.solved;
  }
  get actions() {
    return this.kind === "glass" ? mirrors.length : directions.length;
  }
  matches(state: number) {
    return this.kind === "glass" ? trace(state).window === this.goal : state === this.goal;
  }
  next(state: number, move: number) {
    if (!Number.isInteger(move) || move < 0 || move >= this.actions) return state;
    if (this.kind === "glass") return state ^ (1 << move);
    const [dx, dy] = along[move];
    let [x, y] = cell(state);
    while (
      x + dx >= 0 &&
      x + dx < 5 &&
      y + dy >= 0 &&
      y + dy < 5 &&
      !this.rocks.includes((y + dy) * 5 + x + dx)
    ) {
      x += dx;
      y += dy;
    }
    return y * 5 + x;
  }
  // The graph has at most 32 positions. Recompute from the player's
  // actual state, including detours. Never mutate the puzzle to give a hint.
  advice() {
    const queue = [[this.state, -1]];
    const visited = new Set([this.state]);
    for (let i = 0; i < queue.length; i++) {
      const [at, first] = queue[i];
      if (this.matches(at)) return first;
      for (let j = 0; j < this.actions; j++) {
        const to = this.next(at, j);
        if (visited.has(to)) continue;
        visited.add(to);
        queue.push([to, first < 0 ? j : first]);
      }
    }
    return -1;
  }
  reset() {
    if (this.busy) return;
    this.state = this.from = this.start;
    this.hinted = -1;
  }
  move(index: number) {
    if (this.busy) return false;
    const next = this.next(this.state, index);
    if (next === this.state) return false;
    this.from = this.state;
    this.state = next;
    this.hinted = -1;
    const [a, b] = cell(this.from),
      [c, d] = cell(this.state);
    this.motion = this.duration = this.kind === "glass" ? 0.24 : 0.18 + Math.hypot(a - c, b - d) * 0.077;
    return true;
  }
  tick(dt: number) {
    if (this.opening > 0) {
      this.opening += dt;
      return false;
    }
    if (this.motion <= 0) return false;
    this.motion = Math.max(0, this.motion - dt);
    if (this.motion > 0) return false;
    if (this.matches(this.state)) this.opening = 0.001;
    return true;
  }
}
