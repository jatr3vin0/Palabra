import { clinicPlans } from "./clinicPlans";

// Board coordinates always run from the inlet to the base. Reversing the
// bottle mirrors the settled cells, so the same collision rules work upward.
export const H = 12,
  W = 10;
export type Kind = "germ" | "dose" | "wall" | "core" | "junk";
export type Unit = {
  k: number;
  kind: Kind;
  link: number;
  ice: number;
  infected: number;
  armor: number;
};
export const unit = (k: number, kind: Kind = "dose", link = 0): Unit => ({
  k,
  kind,
  link,
  ice: 0,
  infected: 0,
  armor: 0,
});
export const order = [0, 2, 1];
export type Wave = {
  kills: number[];
  broken: number;
  chain: number;
  powder: number;
  crush: number;
  vitamin: boolean;
  healed: boolean;
  king: number;
  antibody: number;
  infected: number;
  best: number;
  spots: number[];
};
export const wave = (): Wave => ({
  kills: [0, 0, 0],
  broken: 0,
  chain: 0,
  powder: 0,
  crush: 0,
  vitamin: false,
  healed: false,
  king: 0,
  antibody: -1,
  infected: 0,
  best: 0,
  spots: [],
});
export type Dose = { colors: number[]; spot: boolean; super: boolean };
export type Exposure = { source: number; cell: number; parent: Unit };
export type GermAction = Exposure & { target?: Unit };
export class Bottle {
  a: (Unit | null)[] = Array(H * W).fill(null);
  width = 8;
  hp = 0;
  max = 0;
  up = false;
  sealed = false;
  first = -1;
  heat = 0;
  turns = 0;
  par = 0;
  shape = 0;
  get narrow() {
    return (
      this.shape === 1 ||
      this.shape === 4 ||
      this.shape === 6 ||
      this.shape === 8
    );
  }
  constructor(
    public level: number,
    public index: number,
    n: number,
    king = 0,
  ) {
    this.shape = (level - 1 + index) % 10;
    this.width = [8, 7, 9, 8, 8, 9, 8, 9, 9, 9][this.shape];
    if (this.narrow)
      for (
        let y = 0;
        y < (this.shape === 6 ? 2 : this.shape === 8 ? 4 : 3);
        y++
      ) {
        this.a[y * W] = unit(-1, "wall");
        this.a[y * W + this.width - 1] = unit(-1, "wall");
      }
    if (this.shape === 3 || this.shape === 4)
      for (const x of [0, this.width - 1]) this.a[W * 5 + x] = unit(-1, "wall");
    // Later profiles stagger the shelf heights, keeping the core lanes
    // and an inlet for a three-part dose open in either gravity direction.
    if (this.shape >= 5) {
      const shelves = [
        [50, 51],
        [57],
        [40, 57, 48],
        [50, 58],
        [40, 50, 56, 58, 48],
      ][this.shape - 5];
      for (const i of shelves) this.a[i] = unit(-1, "wall");
    }
    if (king) this.crown(king, 3, H - 2);
    const depth: readonly number[] = clinicPlans[this.shape].depth;
    const seats: number[] = [];
    for (let y = H - 1; y >= 6; y--)
      for (let j = 0; j < this.width; j++) {
        const x = (j + level + index) % this.width;
        const i = y * W + x;
        if (!this.a[i] && !(king && (x === 3 || x === 4))) seats.push(i);
      }
    const grade = (i: number) => Math.floor(i / W) - depth[i % W];
    seats.sort((a, b) => grade(b) - grade(a));
    const openColor = (x: number, y: number, first: number, avoidRed = false) => {
      const run = (dx: number, dy: number, k: number) => {
        let count = 0;
        for (
          let u = x + dx, v = y + dy;
          u >= 0 && u < this.width && v >= 0 && v < H &&
            this.a[v * W + u]?.k === k;
          u += dx, v += dy
        ) count++;
        return count;
      };
      let chosen = first;
      for (let offset = 0; offset < 3; offset++) {
        const k = (first + offset) % 3;
        if (run(1, 0, k) + run(-1, 0, k) >= 3 ||
            run(0, 1, k) + run(0, -1, k) >= 3) continue;
        chosen = k;
        if (!avoidRed || k) break;
      }
      return chosen;
    };
    for (const i of seats) {
      if (n <= 0) break;
      const x = i % W, y = Math.floor(i / W);
      const k = openColor(x, y, (x + y * 2 + index + level) % 3, !!king && (x === 2 || x === 5));
      const t = unit(k, "germ");
      if (level >= 4 && (x * 5 + y + level) % 9 === 0) t.armor = 1;
      this.a[i] = t;
      n--;
    }
    if (level >= 6)
      for (let x = 1; x < this.width; x += 4) {
        const y = this.top(x);
        if (y > 6 && y < H && this.a[y * W + x]?.kind === "germ")
          this.a[(y - 1) * W + x] = unit(openColor(x, y - 1, (level + x) % 3), "junk");
      }
    this.par = Math.ceil(this.remaining() * 1.75) + 2;
  }
  top(x: number) {
    for (let y = 0; y < H; y++) if (this.a[y * W + x]) return y;
    return H;
  }
  remaining() {
    let n = this.hp;
    for (const a of this.a) if (a?.kind === "germ") n++;
    return n;
  }
  crown(hp: number, x: number, y: number) {
    if (this.hp || x < 0 || y < 0 || x + 1 >= this.width || y + 1 >= H)
      return false;
    const ids = [
      y * W + x,
      y * W + x + 1,
      (y + 1) * W + x,
      (y + 1) * W + x + 1,
    ];
    if (ids.some((i) => this.a[i])) return false;
    this.hp = this.max = hp;
    for (const i of ids) this.a[i] = unit(0, "core");
    return true;
  }
  // Land an intrusion in a reachable column without overwriting a dose.
  add(k: number, kind: Kind = "germ", start = 0) {
    for (let j = 0; j < this.width; j++) {
      const x = (start + j) % this.width,
        y = this.top(x) - 1;
      if (y < 4 || this.a[(y + 1) * W + x]?.kind === "wall") continue;
      this.a[y * W + x] = unit(k, kind);
      return true;
    }
    return false;
  }
  // Pick an exposed neighbor, never a floating deposit in a different
  // column. Both gravity directions use coordinates relative to the inlet.
  exposure(offset: number) {
    if (this.sealed) return;
    for (let row = H - 1; row >= 4; row--) {
      for (let j = 0; j < this.width; j++) {
        const x = (offset + j) % this.width,
          source = row * W + x,
          parent = this.a[source];
        if (parent?.kind !== "germ") continue;
        for (let dir = 0; dir < 3; dir++) {
          const u = x + (dir === 0 ? 0 : dir === 1 ? 1 : -1),
            v = row - Number(dir === 0);
          if (u < 0 || u >= this.width || v < 4 || this.top(u) !== v + 1)
            continue;
          if (this.hp && (u === 3 || u === 4)) continue;
          return { source, cell: v * W + u, parent };
        }
      }
    }
  }
  infect(site: Exposure) {
    const { source, cell, parent } = site;
    if (
      this.sealed ||
      this.a[source] !== parent ||
      parent.kind !== "germ" ||
      cell < 4 * W ||
      cell >= H * W ||
      cell % W >= this.width ||
      this.a[cell] ||
      Math.abs((source % W) - (cell % W)) +
        Math.abs(Math.floor(source / W) - Math.floor(cell / W)) !==
        1 ||
      this.top(cell % W) !== Math.floor(cell / W) + 1 ||
      (this.hp && (cell % W === 3 || cell % W === 4))
    )
      return false;
    this.a[cell] = unit(parent.k, "germ");
    return true;
  }
  germAction(
    k: number,
    offset = 0,
    blocked?: (source: number, cell: number) => boolean,
  ): GermAction | undefined {
    if (this.sealed) return;
    for (let row = H - 1; row >= 5; row--)
      for (let j = 0; j < this.width; j++) {
        const x = (offset + j) % this.width,
          source = row * W + x,
          parent = this.a[source];
        if (parent?.kind !== "germ" || parent.k !== k) continue;
        if (k === 2) {
          const cell = source - W,
            target = this.a[cell];
          if (
            target?.kind === "dose" &&
            !target.ice &&
            !blocked?.(source, cell)
          )
            return { source, cell, parent, target };
          continue;
        }
        if (k === 0 && this.top(x) !== row) continue;
        for (const dx of [1, -1]) {
          const lane = x + dx;
          if (
            lane < 0 ||
            lane >= this.width ||
            (this.hp && (lane === 3 || lane === 4))
          )
            continue;
          const y = this.top(lane) - 1;
          if (y < 5 || Math.abs(y - row) > (k === 0 ? 1 : 0)) continue;
          const cell = y * W + lane;
          if (!blocked?.(source, cell)) return { source, cell, parent };
        }
        if (
          k === 1 &&
          this.top(x) === row &&
          row > 5 &&
          !blocked?.(source, source - W)
        ) {
          return { source, cell: source - W, parent };
        }
      }
  }
  actOnGerm(action: GermAction) {
    const { source, cell, parent, target } = action;
    if (this.sealed || this.a[source] !== parent || parent.kind !== "germ")
      return false;
    if (parent.k === 2) {
      if (
        cell !== source - W ||
        target?.kind !== "dose" ||
        this.a[cell] !== target ||
        target.ice
      )
        return false;
      target.ice = 3;
      return true;
    }
    if (parent.k === 1) return this.infect(action);
    const lane = cell % W,
      row = Math.floor(cell / W),
      originalRow = Math.floor(source / W);
    if (
      row < 5 ||
      row >= H ||
      lane >= this.width ||
      Math.abs(lane - (source % W)) !== 1 ||
      Math.abs(row - originalRow) > 1 ||
      (this.hp && (lane === 3 || lane === 4)) ||
      this.a[cell] ||
      this.top(source % W) !== originalRow ||
      this.top(lane) !== row + 1
    )
      return false;
    this.a[cell] = parent;
    this.a[source] = null;
    return true;
  }
  spread(k: number) {
    const action = this.germAction(k);
    return !!action && this.actOnGerm(action);
  }
  flip() {
    // The inlet trades ends with the base. Keep the fixed layers at the
    // base and reflect free segments. Unlink halves separated by a shelf.
    this.up = !this.up;
    const links = new Map<number, number[]>();
    for (let j = 0; j < this.width; j++) {
      let stop = H;
      for (let i = H - 1; i >= -1; i--) {
        const u = this.a[i * W + j];
        if (i >= 0 && (!u || u.kind === "dose" || u.kind === "junk")) continue;
        for (let k = i + 1; k < (i + 1 + stop) / 2; k++) {
          const m = k * W + j,
            n = (stop + i - k) * W + j,
            t = this.a[m];
          this.a[m] = this.a[n];
          this.a[n] = t;
        }
        stop = i;
      }
    }
    this.a.forEach((t, i) => {
      if (t?.link) {
        if (!links.has(t.link)) links.set(t.link, []);
        links.get(t.link)!.push(i);
      }
    });
    for (const ids of links.values())
      if (ids.some((i, j) => j && ![1, W].includes(i - ids[j - 1])))
        for (const i of ids) this.a[i]!.link = 0;
    this.gravity();
  }
  hit(i: number, w: Wave, k = -1) {
    const t = this.a[i];
    if (!t || t.kind === "wall") return;
    if (t.kind === "core") {
      if (w.king || w.healed) return;
      if (k !== -1 && k !== t.k) {
        if (this.hp < this.max) {
          this.hp++;
          w.healed = true;
        } else return;
      } else {
        w.king = 1;
        this.hp--;
        w.kills[t.k]++;
      }
      for (let j = 0; j < this.a.length; j++)
        if (this.a[j]?.kind === "core") {
          if (!this.hp) {
            this.a[j] = null;
            w.spots.push(j);
          } else this.a[j]!.k = order[this.max - this.hp];
        }
      return;
    }
    if (t.armor > 0) {
      t.armor--;
      w.spots.push(i);
      return;
    }
    if (t.kind === "germ") w.kills[t.k]++;
    this.a[i] = null;
    w.spots.push(i);
    w.broken++;
  }
  gravity(w?: Wave) {
    // Move each linked component one row per pass. Only broken links may shear.
    const fell = new Map<Unit, number>();
    for (let pass = 0; pass < H; pass++) {
      const seen = new Set<number>();
      let moved = false;
      for (let i = W * (H - 1) - 1; i >= 0; i--) {
        const t = this.a[i];
        if (
          !t ||
          (t.kind !== "dose" && t.kind !== "junk") ||
          t.ice > 0 ||
          (t.link && seen.has(t.link))
        )
          continue;
        const ids = [i];
        if (t.link) {
          seen.add(t.link);
          for (let j = 0; j < this.a.length; j++)
            if (j !== i && this.a[j]?.link === t.link) ids.push(j);
        }
        if (
          ids.some(
            (j) =>
              this.a[j]!.ice > 0 ||
              j >= W * (H - 1) ||
              (!!this.a[j + W] && !ids.includes(j + W)),
          )
        )
          continue;
        ids.sort((a, b) => b - a);
        for (const j of ids) {
          const u = this.a[j]!;
          this.a[j + W] = u;
          this.a[j] = null;
          fell.set(u, (fell.get(u) || 0) + 1);
        }
        moved = true;
      }
      if (!moved) break;
    }
    if (w)
      for (const [t, d] of fell)
        if (d >= 4) {
          const j = this.a.indexOf(t);
          if (j >= 0) this.impact(j, d, w);
        }
  }
  impact(i: number, height: number, w: Wave) {
    const a = this.a[i],
      b = this.a[i + W];
    if (!a || !b || a.kind !== "dose") return;
    if (b.kind === "core") {
      this.hit(i + W, w, a.k);
      this.hit(i, w);
      return;
    }
    if (b.kind === "junk" && height >= 4) {
      this.hit(i + W, w);
      this.hit(i, w);
      return;
    }
    if (b.kind !== "germ" || b.k !== a.k || height < 4) return;
    if (height >= 8) {
      w.powder++;
      for (let j = i + W; j < this.a.length; j += W)
        if (this.a[j]?.kind === "germ" && this.a[j]?.k === a.k) this.hit(j, w);
    } else {
      w.crush++;
      this.hit(i + W, w);
    }
    this.hit(i, w);
  }
  matches(w: Wave) {
    const hits = new Set<number>();
    for (let y = 0; y < H; y++)
      for (let x = 0; x < this.width; x++) {
        const i = y * W + x,
          t = this.a[i];
        if (!t || t.k < 0) continue;
        for (const d of [1, W]) {
          if ((d === W ? y : x) > 0 && this.a[i - d]?.k === t.k) continue;
          let n = 1;
          const lim = d === W ? H - y : this.width - x;
          while (n < lim && this.a[i + n * d]?.k === t.k) n++;
          if (n >= 4) {
            w.best = Math.max(w.best, n);
            for (let l = 0; l < n; l++) hits.add(i + l * d);
          }
        }
      }
    if (!hits.size) return false;
    w.chain++;
    const first = hits.values().next().value!,
      k = this.a[first]!.k;
    const before = w.broken;
    let divide = false;
    for (const j of hits) {
      if (
        this.a[j]?.kind === "germ" &&
        this.level > 5 &&
        this.a[j - 1]?.kind === "germ" &&
        this.a[j - 1]?.k === 1 &&
        !hits.has(j - 1) &&
        j % W > 0
      )
        divide = true;
      this.hit(j, w);
    }
    if (divide) this.spread(1);
    if (w.chain > 1) {
      let id = -1,
        best = Infinity;
      for (let i = 0; i < this.a.length; i++)
        if (this.a[i]?.kind === "germ" && this.a[i]?.k === k) {
          const d =
            Math.abs((i % W) - (first % W)) +
            Math.abs(Math.floor(i / W) - Math.floor(first / W));
          if (d < best) {
            best = d;
            id = i;
          }
        }
      if (id >= 0) {
        w.antibody = k;
        this.hit(id, w);
      }
    }
    if (w.best >= 5 && !w.vitamin && this.width < W) {
      this.width++;
      w.vitamin = true;
    }
    return w.broken > before;
  }
  settle(w: Wave) {
    for (let n = 0; n < 32; n++) {
      const before = w.broken;
      this.gravity(w);
      if (!this.matches(w) && w.broken === before) break;
    }
  }
  land(
    ids: number[],
    colors: number[],
    height: number,
    split: boolean,
    dose: Dose,
  ) {
    this.turns++;
    const w = wave();
    for (const a of this.a)
      if (a) {
        if (a.ice > 0) a.ice--;
        if (a.infected > 0 && !--a.infected) {
          a.kind = "germ";
          a.link = 0;
          w.infected++;
        }
      }
    for (let j = 0; j < ids.length; j++) {
      const i = ids[j];
      let k = colors[j];
      if (k === 3)
        k =
          this.a[i + W]?.k ??
          this.a[i - 1]?.k ??
          colors.find((c) => c < 3) ??
          0;
      this.a[i] = unit(Math.max(0, k), "dose", split ? 0 : this.turns);
      if (dose.spot && j === 0) this.a[i]!.infected = 5;
    }
    const anchor = this.a[ids[0]]!;
    if (dose.super) {
      const row = ids[0] - (ids[0] % W);
      for (let j = row; j < row + this.width; j++)
        if (this.a[j]?.k === anchor.k) this.hit(j, w);
    }
    for (const i of ids) this.impact(i, height, w);
    this.settle(w);
    return w;
  }
}
