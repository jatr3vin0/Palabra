import type { Round } from "../engine";
export type Token = Round["target"];
export const W = 6,
  H = 11;
export type Jewel = {
  k: number;
  word?: Token;
  ice?: boolean;
  fuse?: number;
  magic?: boolean;
  long?: boolean;
  rock?: boolean;
  gold?: number;
  buried?: number;
  fromRow?: number;
  fromLane?: number;
  arrival?: number;
};
export type Well = Jewel[][];
export type Spot = { x: number; y: number };
export type Ray = { x: number; y: number; dx: number; dy: number; k: number };
export const well = (): Well => Array.from({ length: W }, () => []);
export function height(b: Well) {
  let h = 0;
  for (let i = 0; i < W; i++) h = Math.max(h, b[i].length);
  return h;
}
export const copy = (b: Well) => b.map((col) => col.map((j) => ({ ...j })));
export const dirs = [
  [1, 0],
  [0, 1],
  [1, 1],
  [1, -1],
];
export function cycle(stack: Jewel[], amount: number) {
  if (amount > 0) stack.unshift(stack.pop()!);
  else stack.push(stack.shift()!);
}
export function reachable(b: Well, from: number, y: number) {
  let lo = from,
    hi = from;
  while (lo > 0 && b[lo - 1].length <= y) lo--;
  while (hi < W - 1 && b[hi + 1].length <= y) hi++;
  return { lo, hi };
}
export type Line = {
  x: number;
  y: number;
  d: number;
  picture: boolean;
  color: boolean;
  j: Jewel;
};
export function lines(b: Well) {
  const out: Line[] = [];
  for (let x = 0; x < W; x++)
    for (let y = 0; y < b[x].length; y++) {
      const j = b[x][y];
      if (j.rock || j.ice) continue;
      for (let d = 0; d < 4; d++) {
        const [dx, dy] = dirs[d],
          u = b[x + dx]?.[y + dy],
          v = b[x + 2 * dx]?.[y + 2 * dy];
        if (!u || !v || u.rock || v.rock || u.ice || v.ice) continue;
        const color = u.k === j.k && v.k === j.k,
          picture =
            !!j.word && j.word.id === u.word?.id && j.word.id === v.word?.id;
        if (color || picture) out.push({ x, y, d, color, picture, j });
      }
    }
  return out;
}
export type Trick = {
  burst?: number;
  lane?: number;
  fuses?: boolean;
  shaft?: boolean;
};
export function scan(b: Well, power: Trick = {}) {
  const inLine = new Set<Jewel>(),
    removed = new Set<Jewel>(),
    thaw = new Set<Jewel>(),
    matched = lines(b),
    rays: Ray[] = [],
    words = new Set<Token>(),
    colors = new Set<number>();
  let gold = 0,
    diagonal = false,
    long = false,
    dual = false;
  function mark(x: number, y: number, force = false) {
    const j = b[x]?.[y];
    if (j && j.buried === undefined && (force || (!j.rock && !j.ice)))
      removed.add(j);
  }
  for (const line of matched) {
    const { x, y, d, j } = line,
      [dx, dy] = dirs[d];
    if (d > 1) {
      diagonal = true;
      rays.push({ x, y, dx, dy, k: j.k });
    }
    if (line.picture && line.color) dual = true;
    for (let i = 0; i < 3; i++) {
      const xx = x + dx * i,
        yy = y + dy * i,
        m = b[xx][yy];
      inLine.add(m);
      removed.add(m);
      colors.add(m.k);
      if (m.long) long = true;
      if (m.word && m.buried === undefined) {
        words.add(m.word);
        // The icon determines the excavation axis, even if the other two jewels have no picture.
        if (
          m.word.es.toLowerCase().includes("perro") ||
          m.word.emoji === "🐕" ||
          m.word.emoji === "🐶"
        ) {
          for (let n = 0; n < b[xx].length; n++) mark(xx, n);
        } else for (let n = 0; n < W; n++) mark(n, yy);
      }
    }
  }
  let tallest = -1;
  if (power.shaft) tallest = b.findIndex((a) => a.length === height(b));
  for (let x = 0; x < W; x++)
    for (let y = 0; y < b[x].length; y++) {
      const a = b[x][y];
      if (x === tallest || power.lane === x) mark(x, y, true);
      if (power.burst === a.k && !a.rock) mark(x, y, true);
      if (
        power.fuses &&
        a.fuse !== undefined &&
        a.fuse <= 0 &&
        !removed.has(a)
      ) {
        for (let i = -1; i <= 1; i++)
          for (let j = -1; j <= 1; j++) mark(x + i, y + j, true);
      }
    }
  for (let x = 0; x < W; x++)
    for (let y = 0; y < b[x].length; y++) {
      const a = b[x][y];
      if (!a.rock && !a.ice) continue;
      for (const [i, j] of [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ]) {
        const n = b[x + i]?.[y + j];
        if (!n || !removed.has(n) || n.rock) continue;
        if (a.ice) thaw.add(a);
        if (a.rock && n.k === a.k && inLine.has(n)) {
          if ((a.gold ?? 0) > 0) gold++;
          removed.add(a);
          break;
        }
      }
    }
  return {
    matched,
    removed,
    thaw,
    words,
    colors,
    gold,
    diagonal,
    long,
    dual,
    rays,
  };
}
export type Wave = ReturnType<typeof scan>;
export function collapse(b: Well, w: Wave, chain: number) {
  const found: Token[] = [];
  for (const a of w.thaw) a.ice = false;
  const painted: Spot[] = [];
  for (const ray of w.rays) {
    for (const sign of [1, -1])
      for (let n = sign === 1 ? 3 : -1; n < W + H && n > -H; n += sign) {
        const x = ray.x + n * ray.dx,
          y = ray.y + n * ray.dy,
          j = b[x]?.[y];
        if (x < 0 || x >= W || y < 0 || y >= H) break;
        if (!j || j.ice || j.rock || w.removed.has(j)) continue;
        j.k = ray.k;
        painted.push({ x, y });
        break;
      }
  }
  for (let x = 0; x < W; x++)
    b[x] = b[x].filter((j) => {
      if (!w.removed.has(j)) return true;
      if (j.buried !== undefined && chain < 2) {
        j.ice = false;
        return true;
      }
      if (j.buried !== undefined && j.word) found.push(j.word);
      return false;
    });
  return { found, painted };
}
export function points(w: Wave, chain: number, boost: number, only: number) {
  let paid = 0,
    bonus = false;
  for (const j of w.removed) {
    if (only >= 0 && j.k !== only) continue;
    if (j.k === boost) {
      paid += 2;
      bonus = true;
    } else paid++;
  }
  return {
    bonus,
    score:
      paid *
      100 *
      (w.diagonal ? 3 : 1) *
      (w.long ? 2 : 1) *
      (w.dual ? 2 : 1) *
      2 ** Math.min(5, chain - 1),
  };
}
// A buried word needs a second wave. Clear unexpected cover first, then
// deal a vertical cascade when the prism has enough room above it.
export function lastPrismStack(col: Jewel[]): Jewel[] | undefined {
  const i = col.findIndex((j) => j.buried !== undefined);
  if (i < 0) return;
  const k = col[i].k,
    cover = col.length - i - 1,
    cap = col[col.length - 1];
  if (
    cover > 1 ||
    (cover === 1 && (cap.k !== k || cap.ice || cap.rock))
  ) {
    if (col.length + 3 > H) return;
    return [{ k: cap.k }, { k: cap.k }, { k: cap.k }];
  }
  const other = (k + 2) % 5;
  const colors = cover ? [other, other, other, k] : [k, other, other, other, k];
  if (col.length + colors.length > H) return;
  return colors.map((k) => ({ k, long: true }));
}
export function plan(
  b: Well,
  p: Jewel[],
  from: number,
  bottom: number,
  charged = false,
  exact = false,
) {
  const { lo, hi } = reachable(b, from, bottom);
  let best = -Infinity,
    at = from,
    turn = 0;
  const piece = p.slice();
  for (let spin = 0; spin < p.length; spin++, cycle(piece, 1)) {
    for (let x = lo; x <= hi; x++) {
      const h = b[x].length;
      if (h + p.length > H && bottom < H) continue;
      const a = copy(b);
      a[x].push(...piece.map((j) => ({ ...j })));
      const power = {
        burst: charged
          ? piece[0].k
          : piece.some((j) => j.magic)
            ? b[x].at(-1)?.k
            : undefined,
        lane: charged ? x : undefined,
      };
      let value = -h * h * 7 - Math.abs(x - from) - spin * 2;
      for (let chain = 1; chain <= 5; chain++) {
        const w = scan(a, chain === 1 ? power : {});
        if (!w.removed.size) break;
        const { found } = collapse(a, w, chain);
        value +=
          w.removed.size * 38 +
          found.length * 900 +
          chain * 45 +
          w.thaw.size * 22 +
          w.gold * 90;
      }
      value -= height(a) * 18;
      for (const col of a) {
        const prism = col.findIndex((j) => j.buried !== undefined);
        if (prism >= 0) value -= (col.length - prism - 1) * 240;
      }
      if (exact && a.every((c) => !c.length)) value += 10000;
      if (value > best) {
        best = value;
        at = x;
        turn = spin;
      }
    }
  }
  return { at, turn };
}
