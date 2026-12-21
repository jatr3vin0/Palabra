// Columns grow from the bottom. A counter slab remains rigid until its
// outside layer thaws, so a hole in an incoming ring is a real cavity.
export const C = 6,
  H = 12;
export type Tile = {
  k: number;
  crash: boolean;
  ttl: number;
  slab: number;
  lock: number;
  fire: boolean;
  fracture: boolean;
  reflected?: boolean;
  originalColor?: number;
};
export const tile = (k: number, crash = false): Tile => ({
  k,
  crash,
  ttl: 0,
  slab: 0,
  lock: 0,
  fire: false,
  fracture: false,
});
export type Drop = { cells: Tile[]; diamond: boolean };
export type Power = { x: number; y: number; n: number; k: number };
export type Impact = {
  size: number;
  hits: number[];
  chains: number[];
  color: number;
  rescue: number;
  missed: number;
  thaw: number;
  formed: number;
  giant: number;
  stolen: number;
  breaker: number;
};
export const result = (): Impact => ({
  size: 0,
  hits: [],
  chains: [],
  color: -1,
  rescue: -1,
  missed: 0,
  thaw: -1,
  formed: 0,
  giant: -1,
  stolen: 0,
  breaker: -1,
});
export type Pattern =
  "stairs" | "wall" | "check" | "ring" | "tower" | "square" | "fire";
const around = (i: number) => [
  i + C,
  i - C,
  i % C ? i - 1 : -1,
  i % C < C - 1 ? i + 1 : -1,
];
const pairs = [
    [0, 1],
    [0, C],
    [1, 0],
    [C, 0],
  ],
  fixed = [[], [0], [], [0, 1, C], [0, 1, C, C + 1]];
export function offsets(n: number, r: number) {
  return n === 2 ? pairs[r] : fixed[n];
}
export const wide = (n: number, r: number) =>
  n > 2 || (n === 2 && !(r % 2)) ? 2 : 1;
export class Well {
  a: (Tile | null)[] = Array(C * H).fill(null);
  powers: Power[] = [];
  meter = 0;
  shield = 0;
  overflow = false;
  serial = 0;
  trapped = false;
  thaws = 0;
  constructor(public cap = 4) {}
  seed(rows: number, salt: number) {
    for (let j = 0; j < C; j++)
      for (let h = 0; h < rows; h++)
        this.a[h * C + j] = tile(
          (Math.floor(j / 2) + Math.floor(h / 2) + salt) % 4,
        );
    this.fuse();
  }
  top(x: number) {
    for (let i = H - 1; i >= 0; i--) if (this.a[i * C + x]) return i + 1;
    return 0;
  }
  height() {
    let n = 0;
    for (let x = 0; x < C; x++) n = Math.max(n, this.top(x));
    return n;
  }
  count() {
    let n = 0;
    for (const t of this.a) if (t) n++;
    return n;
  }
  private red = false;
  private tint(t: Tile) {
    if (!this.red || t.ttl) return;
    t.originalColor ??= t.k;
    t.k = 0;
  }
  redSpell(active: boolean) {
    this.red = active;
    for (const t of this.a) {
      if (!t) continue;
      if (active) this.tint(t);
      else if (t.originalColor !== undefined) {
        t.k = t.originalColor;
        t.originalColor = undefined;
      }
    }
    this.fuse();
    if (!active) {
      this.settle();
      this.fuse();
    }
  }
  clone() {
    const b = new Well(this.cap);
    b.a = this.a.map((t) => (t ? { ...t } : null));
    b.powers = this.powers.slice();
    b.red = this.red;
    b.trapped = this.trapped;
    b.serial = this.serial;
    return b;
  }
  // Only a real square forms a power gem. Larger squares take priority.
  fuse() {
    const prev = this.powers,
      used = new Set<number>();
    this.powers = [];
    let formed = 0;
    for (let n = this.cap; n >= 2; n--)
      for (let y = 0; y <= H - n; y++)
        for (let x = 0; x <= C - n; x++) {
          const i = y * C + x,
            t = this.a[i];
          if (!t || t.crash || t.ttl || used.has(i)) continue;
          let ok = true;
          for (let dy = 0; dy < n && ok; dy++)
            for (let dx = 0; dx < n; dx++) {
              const j = i + dy * C + dx,
                a = this.a[j];
              if (!a || a.k !== t.k || a.crash || a.ttl || used.has(j)) {
                ok = false;
                break;
              }
            }
          if (!ok) continue;
          this.powers.push({ x, y, n, k: t.k });
          for (let dy = 0; dy < n; dy++)
            for (let dx = 0; dx < n; dx++) used.add(i + dy * C + dx);
          if (
            !prev.some(
              (p) => p.x === x && p.y === y && p.n === n && p.k === t.k,
            )
          )
            formed = Math.max(formed, n);
        }
    return formed;
  }
  // Loose halves shear under gravity. Power gems and frozen sheets move as units.
  settle() {
    const groups = new Map<number, number[]>();
    this.a.forEach((t, i) => {
      if (!t) return;
      const p = this.powers.findIndex(
        (p) =>
          p.k === t.k &&
          i % C >= p.x &&
          i % C < p.x + p.n &&
          Math.floor(i / C) >= p.y &&
          Math.floor(i / C) < p.y + p.n,
      );
      const key = t.slab ? 1000 + t.slab : p >= 0 ? 100 + p : i;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key)!.push(i);
    });
    for (let pass = 0; pass < H; pass++) {
      let more = false;
      for (const ids of groups.values()) {
        if (ids.some((i) => i < C || (this.a[i - C] && !ids.includes(i - C))))
          continue;
        for (let j = 0; j < ids.length; j++) {
          const i = ids[j];
          this.a[i - C] = this.a[i];
          this.a[i] = null;
          ids[j] -= C;
        }
        more = true;
      }
      if (!more) break;
    }
  }
  breakSet(ids: Set<number>, w: Impact) {
    for (const p of this.powers) {
      let hit = false;
      for (let u = 0; u < p.n; u++)
        for (let v = 0; v < p.n; v++)
          if (ids.has((p.y + u) * C + p.x + v)) hit = true;
      if (hit) {
        w.size = Math.max(w.size, p.n);
        for (let u = 0; u < p.n; u++)
          for (let v = 0; v < p.n; v++) ids.add((p.y + u) * C + p.x + v);
      }
    }
    const before = w.hits.length;
    for (const id of ids) {
      const a = this.a[id];
      if (!a || a.ttl) continue;
      if (w.color < 0) w.color = a.k;
      for (const j of around(id)) {
        const b = this.a[j];
        if (!b?.lock) continue;
        const side = b.lock === 1 ? -1 : b.lock === 2 ? C : 1;
        if (j + side === id) {
          b.lock = 0;
          b.ttl = 0;
          this.tint(b);
          b.slab = 0;
          w.rescue = j % C;
        }
      }
      this.a[id] = null;
      w.hits.push(id);
    }
    if (before === w.hits.length) return;
    w.chains.push(w.hits.length - before);
    this.fuse();
    this.settle();
    w.formed = Math.max(w.formed, this.fuse());
  }
  pop(w: Impact, blast = false, tracked?: Tile) {
    for (let depth = 0; depth < H * C; depth++) {
      const ids = new Set<number>();
      for (let i = 0; i < this.a.length; i++) {
        const a = this.a[i];
        if (!a?.crash || a.ttl || ids.has(i)) continue;
        const near = (j: number) => this.a[j]?.k === a.k && !this.a[j]?.ttl;
        if (!around(i).some(near)) continue;
        const stack = [i];
        while (stack.length) {
          const j = stack.pop()!;
          if (ids.has(j) || !near(j)) continue;
          ids.add(j);
          stack.push(...around(j));
        }
      }
      if (!ids.size) break;
      // Record the active breaker before blast spillover adds bystanders.
      if (tracked)
        for (const i of ids) if (this.a[i] === tracked) w.breaker = i % C;
      if (blast)
        for (const j of [...ids])
          for (const u of around(j))
            if (this.a[u] && !this.a[u]?.ttl) ids.add(u);
      this.breakSet(ids, w);
    }
  }
  thaw(w: Impact) {
    for (const t of this.a)
      if (t?.ttl) {
        t.ttl--;
        if (t.ttl <= 5 && (w.thaw < 0 || t.ttl < w.thaw)) w.thaw = t.ttl;
        if (!t.ttl) {
          this.tint(t);
          t.slab = 0;
          if (t.lock) {
            w.missed++;
            t.lock = 0;
          }
        }
      }
    if (w.thaw === 0) {
      this.thaws++;
      this.settle();
    }
  }
  land(d: Drop, x: number, r: number, declare = -1, blast = false) {
    const w = result();
    let tracked: Tile | undefined;
    this.thaw(w);
    const os = offsets(d.cells.length, r);
    const base = this.floor(x, d.cells.length, r);
    if (!this.fits(x, base, d.cells.length, r)) {
      this.overflow = true;
      return w;
    }
    if (d.diamond) {
      if (declare >= 0) {
        const t = this.surface(x);
        if (t?.k === declare && !t.ttl) w.stolen = 1;
        const hits = new Set<number>();
        this.a.forEach((a, i) => {
          if (a?.k === declare && !a.ttl) hits.add(i);
        });
        this.breakSet(hits, w);
      } else {
        const gem = tile(d.cells[0].k);
        this.tint(gem);
        this.a[base * C + x] = gem;
      }
    } else {
      for (let j = 0; j < os.length; j++) {
        const t = { ...d.cells[j] };
        if (!j && t.crash) tracked = t;
        if (this.trapped && t.crash) {
          t.ttl = 3;
          this.trapped = false;
        }
        this.tint(t);
        this.a[base * C + x + os[j]] = t;
      }
      this.settle();
    }
    w.formed = Math.max(w.formed, this.fuse());
    this.pop(w, blast, tracked);
    if (w.formed >= 3) {
      for (const p of this.powers)
        if (p.n >= 3) {
          for (let h = 0; h < p.n; h++)
            for (const col of [p.x - 1, p.x + p.n]) {
              if (col < 0 || col >= C) continue;
              const i = (p.y + h) * C + col,
                t = this.a[i];
              if (!t || t.ttl) continue;
              t.fracture = true;
              const dest = i + (col < p.x ? -1 : 1);
              if (col > 0 && col < C - 1 && !this.a[dest]) {
                this.a[dest] = t;
                this.a[i] = null;
              }
            }
        }
      this.settle();
      this.fuse();
      this.pop(w, blast, tracked);
    }
    if (w.missed) this.send("wall", w.missed * 2, 1, 0);
    return w;
  }
  surface(x: number) {
    return this.a[(this.top(x) - 1) * C + x];
  }
  floor(x: number, n: number, r: number) {
    return wide(n, r) === 1
      ? this.top(x)
      : Math.max(this.top(x), this.top(x + 1));
  }
  fits(x: number, h: number, n: number, r: number) {
    return (
      x >= 0 &&
      x + wide(n, r) <= C &&
      h >= this.floor(x, n, r) &&
      h + (n > 2 || (n === 2 && r % 2) ? 2 : 1) <= H
    );
  }
  // Reuse a single footprint for the landing preview and collision. Indices
  // are relative to the anchor, including cavities in a ring or staircase.
  readonly footprint: number[] = [];
  project(shape: Pattern, count: number, start: number) {
    const cells = this.footprint;
    const sq = Math.min(4, Math.max(2, Math.floor(Math.sqrt(count))));
    const span =
      shape === "square"
        ? sq
        : shape === "ring"
          ? 3
          : shape === "tower"
            ? 1
            : shape === "stairs"
              ? 3
              : C;
    cells.length = 0;
    for (let h = 0; h < H && cells.length < count; h++)
      for (let j = 0; j < span && cells.length < count; j++) {
        if (
          (shape === "check" && (j + h) % 2) ||
          (shape === "ring" && j === 1 && h % 3 === 1) ||
          (shape === "stairs" && h % 3 > j)
        )
          continue;
        cells.push(h * C + j);
      }
    const x = Math.min(start % C, C - span);
    let base = 0;
    for (const i of cells)
      base = Math.max(base, this.top(x + (i % C)) - Math.floor(i / C));
    return base * C + x;
  }
  // Only the exposed face of a free crystal can rebound an attack.
  // A strike above a hole does not touch the lower stack in that lane.
  rebound(anchor: number, color: number) {
    for (const offset of this.footprint) {
      const at = anchor + offset - C;
      const t = this.a[at];
      if (t && t.k === color && !t.ttl && !t.fire && !t.lock && !t.reflected)
        return at;
    }
    return -1;
  }
  send(
    shape: Pattern,
    count: number,
    k: number,
    start: number,
    slow = 0,
    lock = 0,
  ) {
    if (this.shield) {
      const z = Math.min(this.shield, count);
      count -= z;
      this.shield -= z;
    }
    if (count < 1) return [];
    const cells = this.footprint;
    const anchor = this.project(shape, count, start);
    const placed: number[] = [];
    const id = ++this.serial;
    for (const i of cells) {
      const at = anchor + i;
      if (at >= C * H) {
        this.overflow = true;
        continue;
      }
      const t = tile(k);
      const inside = around(i).every((j) => cells.includes(j));
      t.ttl = shape === "fire" ? 0 : 5 + slow + Number(inside) * 2;
      t.slab = t.ttl ? id : 0;
      t.fire = shape === "fire";
      this.a[at] = t;
      placed.push(at);
    }
    if (lock) {
      const at = placed.find((i) =>
        lock === 1 ? i % C > 0 : lock === 3 ? i % C < C - 1 : i < C * (H - 1),
      );
      if (at !== undefined) this.a[at]!.lock = lock;
    }
    if (shape === "ring" && placed.length >= 8) this.trapped = true;
    return placed;
  }
  // Replace a standing stack with one locked counter. Other columns stay intact.
  stomp(column: number, color: number) {
    for (let i = column; i < this.a.length; i += C) this.a[i] = null;
    const counter = tile(color);
    counter.ttl = 3;
    this.a[column] = counter;
    this.overflow = this.height() >= H;
    this.fuse();
    this.settle();
  }
  trim(height: number) {
    for (let i = height * C; i < this.a.length; i++) this.a[i] = null;
    this.overflow = false;
    this.fuse();
  }
}
export function best(
  w: Well,
  d: Drop,
  canRotate: boolean,
  preferBuild = false,
  bankAttack = false,
) {
  let x = 0,
    r = 0,
    s = -Infinity;
  for (let j = 0; j < C; j++)
    for (let i = 0; i < (canRotate && d.cells.length === 2 ? 4 : 1); i++) {
      if (!w.fits(j, w.floor(j, d.cells.length, i), d.cells.length, i))
        continue;
      const b = w.clone(),
        v = b.land(d, j, i, d.diamond ? d.cells[0].k : -1);
      let score =
        v.hits.length * (preferBuild ? 1 : 8) +
        v.chains.length * 4 +
        v.size * 6 +
        v.stolen * 16 +
        v.formed * (preferBuild ? 10 : 3);
      for (let u = 0; u < C; u++) {
        const h = b.top(u);
        score -= h * h * 0.27;
        if (u && h && b.surface(u)?.k === b.surface(u - 1)?.k) score += 1.5;
      }
      if (bankAttack) score -= v.hits.length * 8 + v.size * 10;
      if (score > s) {
        s = score;
        x = j;
        r = i;
      }
    }
  return { x, r };
}
