import { paintObject } from "../objects";
import { setPiece } from "./scenery";
// Continuous falling pieces. Matching a side battery grants power while gravity stays live.
import { art, boxed, fill, scene, squeeze } from "./paint";
import { artPic } from "../art";
import { mission, tier, onSurge } from "./review";
import { lin, rr, txt, rowCard } from "../draw";
import type { GameCtx, GameDef, Round } from "../engine";

type Cell = {
  family?: string;
  ice?: boolean;
  fuse?: number;
  armor?: number;
  k: number;
  kind?: "gem" | "crash" | "virus" | "junk";
  pid?: number;
  pop?: boolean;
};
type Grid = (Cell | null)[][];
type PCell = { dc: number; dr: number; cell: Cell };
type Piece = { cells: PCell[]; c: number; r: number; cycle?: boolean; norot?: boolean };

type Variant = {
  id: string;
  mechanic: string;
  es: string;
  en: string;
  icon: string;
  howEs: string;
  howEn: string;
  theme: string;
  goal: number;
  C: number;
  R: number;
  cs: number;
  colors: string[];
  linked?: boolean;
  rowShift?: boolean;
  crossingArt?: { freight:string[]; surface:string[]; guardians:string[]; hammer:string; screw:string };
  make(): Piece;
  find(g: Grid, C: number, R: number): boolean[][] | null;
  seed?(g: Grid, ctx: GameCtx): void;
  refill?(g: Grid, ctx: GameCtx): void;
};

const GEM = ["#ff5d73", "#ffcf3f", "#3ec6ff", "#5bd66f", "#b07cff"];
const mkGrid = (C: number, R: number): Grid => Array.from({ length: R }, () => Array<Cell | null>(C).fill(null));
const copyGrid = (g: Grid): Grid => g.map((row) => row.map((c) => (c ? { ...c } : null)));
const ri = (n: number) => Math.floor(Math.random() * n);

/** Runs of ≥ `min` same-colour cells in a row, column or diagonal. */
function runs(
  g: Grid,
  C: number,
  R: number,
  min: number,
  dirs: Array<[number, number]>,
  same: (a: Cell, b: Cell) => boolean,
): boolean[][] | null {
  const out = Array.from({ length: R }, () => Array<boolean>(C).fill(false));
  let any = false;
  for (let r = 0; r < R; r++)
    for (let c = 0; c < C; c++) {
      const a = g[r][c];
      if (!a) continue;
      for (const [dc, dr] of dirs) {
        const pr = r - dr,
          pc = c - dc;
        if (pr >= 0 && pr < R && pc >= 0 && pc < C && g[pr][pc] && same(g[pr][pc]!, a)) continue; // not the start of a run
        let n = 1;
        while (true) {
          const rr2 = r + dr * n,
            cc = c + dc * n;
          if (rr2 < 0 || rr2 >= R || cc < 0 || cc >= C || !g[rr2][cc] || !same(a, g[rr2][cc]!)) break;
          n++;
        }
        if (n >= min) {
          any = true;
          for (let i = 0; i < n; i++) out[r + dr * i][c + dc * i] = true;
        }
      }
    }
  return any ? out : null;
}

const TETRO: Array<{ o: Array<[number, number]>; norot?: boolean }> = [
  {
    o: [
      [-1, 0],
      [0, 0],
      [1, 0],
      [2, 0],
    ],
  }, // I
  {
    o: [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ],
    norot: true,
  }, // O
  {
    o: [
      [-1, 0],
      [0, 0],
      [1, 0],
      [0, 1],
    ],
  }, // T
  {
    o: [
      [-1, 1],
      [0, 1],
      [0, 0],
      [1, 0],
    ],
  }, // S
  {
    o: [
      [-1, 0],
      [0, 0],
      [0, 1],
      [1, 1],
    ],
  }, // Z
  {
    o: [
      [-1, 0],
      [0, 0],
      [1, 0],
      [1, 1],
    ],
  }, // L
  {
    o: [
      [-1, 0],
      [0, 0],
      [1, 0],
      [-1, 1],
    ],
  }, // J
];
const TCOL = ["#4dd0e1", "#ffd93d", "#b07cff", "#5bd66f", "#ff5d73", "#ff9f43", "#4f8cf0"];

// The four games share the drawing code. Keep shared painting names
// before the first definition so gameart.py preloads them for each one.
const puzzleArt = {
  serum: "e-pill", heart: "pwheart", bridge: "wagon", wall: "stoneblock",
  crystal: "crystal", cup: "ui-copa",
  strains: ["germgreen", "germblue", "germpurple", "germyellow", "horned1"],
  rivals: ["horned3", "horned2", "horned1"],
};
/** Which painting a cell shows. A pill half turns towards its other half; alone it is a round ball. */
const HUE = ["red", "yellow", "blue", "green", "violet"];
const painting = (v: Variant, a: Cell, turn?: number): string =>
  a.kind === "junk" ? "usedblock" : a.kind === "virus" ? ["horned1", "germyellow", "horned2"][a.k % 3] : a.kind === "crash" ? `ball${HUE[a.k % 5]}`
  : v.id === "pildoras" ? `${turn == null ? "ball" : "half"}${HUE[a.k % 3]}` : v.id === "bloques" ? `blk${[5, 1, 4, 3, 6, 2, 7][a.k % 7]}` : `gem${HUE[a.k % 5]}`;

const VARIANTS: Variant[] = [
  {
    id: "bloques",
    mechanic: "row-stack",
    es: "Bloques de Palabras",
    en: "Word Blocks",
    icon: "🧱",
    howEs: "Completa líneas. Usa la palabra que oyes para frenar la caída.",
    howEn: "Clear lines. Use the named bonus to slow the fall.",
    theme: "night",
    goal: 10,
    C: 8,
    R: 11,
    cs: 42,
    colors: TCOL,
    rowShift: true,
    crossingArt: {
      freight: ["wagon","minecart","truck","cart","wagon","truck","cart","minecart","truck","wagon"],
      surface: ["platwood","platsteel","platstone","platcloud","platbrass","platsteel","platsnow","platlava","platsteel","platbrass"],
      guardians: ["dragonblue", "dragonred"],
      hammer: "mkhammer",
      screw: "e-screw",
    },
    make() {
      const i = ri(TETRO.length);
      return { cells: TETRO[i].o.map(([dc, dr]) => ({ dc, dr, cell: { k: i } })), c: 3, r: 0, norot: TETRO[i].norot };
    },
    find(g, C, R) {
      const out = Array.from({ length: R }, () => Array<boolean>(C).fill(false));
      let any = false;
      for (let r = 0; r < R; r++)
        if (g[r].every((x) => x)) {
          any = true;
          out[r].fill(true);
        }
      return any ? out : null;
    },
  },
  {
    id: "columnas",
    mechanic: "jewel-cycle",
    es: "Columnas de Gemas",
    en: "Gem Columns",
    icon: "💎",
    howEs: "Junta tres gemas iguales. La palabra correcta frena la caída.",
    howEn: "Match three gems. The named bonus slows the fall.",
    theme: "cave",
    goal: 10,
    C: 6,
    R: 11,
    cs: 42,
    colors: GEM,
    make() {
      return {
        cells: [-1, 0, 1].map((dr) => ({ dc: 0, dr, cell: { k: ri(5), kind: "gem" as const } })),
        c: 2,
        r: 1,
        cycle: true,
      };
    },
    find: (g, C, R) =>
      runs(
        g,
        C,
        R,
        3,
        [
          [1, 0],
          [0, 1],
          [1, 1],
          [1, -1],
        ],
        (a, b) => !a.ice && !b.ice && a.k === b.k,
      ),
  },
  {
    id: "pildoras",
    mechanic: "linked-capsules",
    es: "Pastillas y Virus",
    en: "Pills & Germs",
    icon: "💊",
    howEs: "Junta cuatro colores iguales. Elimina los virus antes de quedarte sin dosis.",
    howEn: "Match four of one color. Cure all viruses before doses run out.",
    theme: "meadow",
    goal: 10,
    C: 8,
    R: 11,
    cs: 42,
    colors: ["#ff5d73", "#ffcf3f", "#3ec6ff"],
    linked: true,
    make() {
      return {
        cells: [
          { dc: 0, dr: 0, cell: { k: ri(3) } },
          { dc: 1, dr: 0, cell: { k: ri(3) } },
        ],
        c: 3,
        r: 1,
      };
    },
    find: (g, C, R) =>
      runs(
        g,
        C,
        R,
        4,
        [
          [1, 0],
          [0, 1],
        ],
        (a, b) => a.k === b.k,
      ),
    seed(g, ctx) {
      const n = 4 + tier(ctx) * 3;
      const C = g[0].length,
        R = g.length;
      let tries = 0,
        placed = 0;
      while (placed < n && tries++ < 400) {
        const c = ri(C),
          r = R - 1 - ri(4 + ((ctx as GameCtx & { level: number }).level % 3));
        if (g[r][c]) continue;
        g[r][c] = { k: ri(3), kind: "virus" };
        if (
          runs(
            g,
            C,
            R,
            3,
            [
              [1, 0],
              [0, 1],
            ],
            (a, b) => a.k === b.k,
          )
        ) {
          g[r][c] = null;
          continue;
        }
        placed++;
      }
    },
    refill(g, ctx) {
      if (!g.some((row) => row.some((c) => c?.kind === "virus"))) this.seed!(g, ctx);
    },
  },
  {
    id: "gemas",
    mechanic: "crystal-chain",
    es: "Gemas Rompedoras",
    en: "Crash Gems",
    icon: "🔮",
    howEs: "Revienta grupos con gemas brillantes para atacar al rival.",
    howEn: "Burst matching groups with bright gems to attack your rival.",
    theme: "sunset",
    goal: 10,
    C: 6,
    R: 11,
    cs: 42,
    colors: GEM.slice(0, 4),
    make() {
      const crash = Math.random() < 0.4 ? ri(2) : -1;
      return {
        cells: [0, 1].map((dr) => ({
          dc: 0,
          dr,
          cell: { k: ri(4), kind: dr === crash ? ("crash" as const) : ("gem" as const) },
        })),
        c: 2,
        r: 0,
      };
    },
    find(g, C, R) {
      const out = Array.from({ length: R }, () => Array<boolean>(C).fill(false));
      let any = false;
      const N4 = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ];
      for (let r = 0; r < R; r++)
        for (let c = 0; c < C; c++) {
          const a = g[r][c];
          if (!a || a.kind !== "crash") continue;
          const near = N4.some(([dc, dr]) => {
            const x = g[r + dr]?.[c + dc];
            return x && (x.kind === "gem" || x.kind === "crash") && x.k === a.k;
          });
          if (!near) continue;
          any = true;
          const st: Array<[number, number]> = [[r, c]];
          out[r][c] = true;
          while (st.length) {
            const [y, x] = st.pop()!;
            for (const [dc, dr] of N4) {
              const q = g[y + dr]?.[x + dc];
              if (q && q.k === a.k && (q.kind === "gem" || q.kind === "crash") && !out[y + dr][x + dc]) {
                out[y + dr][x + dc] = true;
                st.push([y + dr, x + dc]);
              }
            }
          }
        }
      return any ? out : null;
    },
  },
];

function fits(g: Grid, cells: PCell[], c: number, r: number, C: number, R: number): boolean {
  for (const p of cells) {
    const x = c + p.dc,
      y = r + p.dr;
    if (x < 0 || x >= C || y < 0 || y >= R || g[y][x]) return false;
  }
  return true;
}
const rotCells = (p: Piece): Piece =>
  p.cycle
    ? { ...p, cells: p.cells.map((q, i, a) => ({ ...q, cell: a[(i + 1) % a.length].cell })) }
    : p.norot
      ? p
      : { ...p, cells: p.cells.map((q) => ({ dc: -q.dr, dr: q.dc, cell: q.cell })) };

/** Gravity after a clear. Rows shift in Tetris; in the others cells (or linked pills) fall until nothing moves. */
function settle(v: Variant, g: Grid): void {
  const C = v.C,
    R = v.R;
  if (v.rowShift) {
    const keep = g.filter((row) => row.some((x) => x));
    const empty = R - keep.length;
    for (let r = 0; r < R; r++) g[r] = r < empty ? Array<Cell | null>(C).fill(null) : keep[r - empty];
    return;
  }
  let moved = true;
  while (moved) {
    moved = false;
    for (let r = R - 2; r >= 0; r--)
      for (let c = 0; c < C; c++) {
        const a = g[r][c];
        if (!a || (v.linked && a.kind === "virus")) continue;
        const mate =
          v.linked && a.pid != null
            ? [
                [1, 0],
                [-1, 0],
                [0, 1],
                [0, -1],
              ]
                .map(([dc, dr]) => ({ x: c + dc, y: r + dr }))
                .find((q) => g[q.y]?.[q.x]?.pid === a.pid)
            : undefined;
        if (mate) {
          const group = [
            { x: c, y: r, cell: a },
            { x: mate.x, y: mate.y, cell: g[mate.y][mate.x]! },
          ];
          const ok = group.every(
            (q) => q.y + 1 < R && (!g[q.y + 1][q.x] || group.some((o) => o.x === q.x && o.y === q.y + 1)),
          );
          if (!ok) continue;
          group
            .sort((p, q) => q.y - p.y)
            .forEach((q) => {
              g[q.y + 1][q.x] = q.cell;
              g[q.y][q.x] = null;
            });
          moved = true;
        } else if (r + 1 < R && !g[r + 1][c]) {
          g[r + 1][c] = a;
          g[r][c] = null;
          moved = true;
        }
      }
  }
}

/** Removes the marked cells; a pill half whose mate was removed becomes a plain cell. */
function removeMarked(v: Variant, g: Grid, m: boolean[][]): number {
  let n = 0;
  const gone = new Set<number>();
  for (let r = 0; r < v.R; r++)
    for (let c = 0; c < v.C; c++)
      if (m[r][c] && g[r][c]) {
        if (g[r][c]!.pid != null) gone.add(g[r][c]!.pid!);
        g[r][c] = null;
        n++;
      }
  if (v.linked) for (const row of g) for (const x of row) if (x && x.pid != null && gone.has(x.pid)) x.pid = undefined;
  return n;
}

/** Full chain without animation (the bot's move scorer uses it). */
function chain(v: Variant, g: Grid): number {
  let total = 0;
  for (let i = 0; i < 12; i++) {
    const m = v.find(g, v.C, v.R);
    if (!m) break;
    total += removeMarked(v, g, m);
    settle(v, g);
  }
  return total;
}

// One stamp per material, colour and size. Animation changes opacity, not the artwork.
const tiles = new Map<Variant, Map<number, HTMLCanvasElement>>();
function drawCell(g: CanvasRenderingContext2D, v: Variant, a: Cell, x: number, y: number, s: number, alpha = 1, turn?: number) {
  let atlas = tiles.get(v);
  if (!atlas) {
    atlas = new Map();
    tiles.set(v, atlas);
  }
  const kind = a.kind === "virus" ? 1 : a.kind === "crash" ? 2 : a.kind === "junk" ? 3 : 0;
  const pic = artPic(`art/${painting(v, a, turn)}`), full = v.id === "bloques" || a.kind === "junk" || turn != null;
  if (pic && full) { // blocks and capsule halves join their neighbours: they fill the cell, with true corners
    const name = painting(v, a, turn), q = squeeze(g), up = turn != null && turn % 2 === 1;
    if (turn == null) return void fill(g, name, x, y, s, s, { alpha });
    return void boxed(g, name, x + s / 2, y + s / 2, up ? s + 0.6 : s * q + 0.6, up ? Math.min(0.8 * s * q, 0.76 * s) : 0.8 * s, { rot: (turn * Math.PI) / 2, alpha });
  }
  const key = ((s * 1024 + kind * 32 + a.k) * 8 + (turn == null ? 0 : turn + 1)) * 2 + (pic ? 1 : 0);
  let image = atlas.get(key);
  if (!image) {
    image = document.createElement("canvas");
    image.width = image.height = 2 * s;
    const brush = image.getContext("2d")!;
    brush.scale(2, 2);
    if (pic) {
      const w = pic.naturalWidth, h = pic.naturalHeight, k = (full ? s : s * 0.94) / (full ? 1 : Math.max(w, h)), W = full ? s : w * k, H = full ? (turn != null ? s * 0.8 : s) : h * k;
      brush.translate(s / 2, s / 2); if (turn != null) brush.rotate((turn * Math.PI) / 2);
      brush.drawImage(pic, -W / 2, -H / 2, W, H);
    } else stamp(brush, v, a, 0, 0, s);
    atlas.set(key, image);
  }
  const prev = g.globalAlpha, q = pic ? squeeze(g) : 1, w = q > 1.05 ? s / q : s, h = q < 0.95 ? s * q : s; // a gem or a germ keeps its shape in a wide cell
  g.globalAlpha = prev * alpha;
  g.drawImage(image, 0, 0, 2 * s, 2 * s, x + (s - w) / 2, y + (s - h) / 2, w, h);
  g.globalAlpha = prev;
}
function stamp(g2: CanvasRenderingContext2D, v: Variant, a: Cell, x: number, y: number, s: number, alpha = 1): void {
  g2.save();
  g2.globalAlpha = alpha;
  const col = a.kind === "junk" ? "#8b93a7" : v.colors[a.k % v.colors.length];
  const p = 2;
  if (a.kind === "virus") {
    g2.strokeStyle = col;
    g2.lineWidth = 5;
    for (let j = 0; j < 8; j++) {
      const a = (j * Math.PI) / 4;
      g2.beginPath();
      g2.moveTo(x + s / 2, y + s / 2);
      g2.lineTo(x + s / 2 + s * 0.51 * Math.cos(a), y + s / 2 + s * 0.51 * Math.sin(a));
      g2.stroke();
    }
    g2.fillStyle = col;
    g2.beginPath();
    g2.arc(x + s / 2, y + s / 2, s / 2 - 3, 0, 6.283);
    g2.fill();
    g2.fillStyle = "#fff";
    g2.beginPath();
    g2.arc(x + s * 0.36, y + s * 0.42, s * 0.11, 0, 6.283);
    g2.arc(x + s * 0.64, y + s * 0.42, s * 0.11, 0, 6.283);
    g2.fill();
    g2.fillStyle = "#222";
    g2.beginPath();
    g2.arc(x + s * 0.37, y + s * 0.44, s * 0.05, 0, 6.283);
    g2.arc(x + s * 0.65, y + s * 0.44, s * 0.05, 0, 6.283);
    g2.fill();
    g2.strokeStyle = "#222";
    g2.lineWidth = 2.5;
    g2.beginPath();
    g2.arc(x + s / 2, y + s * 0.66, s * 0.12, 0.2, 2.9);
    g2.stroke();
  } else if (a.kind === "crash") {
    g2.shadowColor = col;
    g2.shadowBlur = 14;
    g2.fillStyle = col;
    g2.beginPath();
    g2.moveTo(x + s / 2, y + p);
    g2.lineTo(x + s - p, y + s / 2);
    g2.lineTo(x + s / 2, y + s - p);
    g2.lineTo(x + p, y + s / 2);
    g2.closePath();
    g2.fill();
    g2.shadowBlur = 0;
    g2.fillStyle = "rgba(255,255,255,.75)";
    g2.beginPath();
    g2.arc(x + s / 2, y + s / 2, s * 0.14, 0, 6.283);
    g2.fill();
  } else if (v.id === "columnas") {
    const corners = [4, 3, 6, 5, 8][a.k],
      angle = a.k === 1 ? Math.PI : Math.PI * 1.5;
    g2.translate(x + s / 2, y + s / 2);
    for (let j = 0; j < corners; j++) {
      const t = angle + (6.283 * j) / corners,
        u = t + 6.283 / corners;
      g2.fillStyle = lin(g2, 0, 0, Math.cos(t) * s * 0.5, Math.sin(t) * s * 0.5, [
        [0, "#ffffff"],
        [0.4, col],
        [1, j % 2 ? "#282055" : col],
      ]);
      g2.beginPath();
      g2.moveTo(0, 0);
      g2.lineTo(Math.cos(t) * s * 0.49, Math.sin(t) * s * 0.49);
      g2.lineTo(Math.cos(u) * s * 0.49, Math.sin(u) * s * 0.49);
      g2.closePath();
      g2.fill();
      g2.strokeStyle = col;
      g2.lineWidth = 0.9;
      g2.stroke();
    }
  } else if (v.id === "gemas") {
    g2.fillStyle = lin(g2, x, y, x + s, y + s, [
      [0, "#ffffff"],
      [0.35, col],
      [1, col],
    ]);
    g2.beginPath();
    g2.moveTo(x + s / 2, y + p);
    g2.lineTo(x + s - p - 3, y + s * 0.3);
    g2.lineTo(x + s - p - 3, y + s * 0.7);
    g2.lineTo(x + s / 2, y + s - p);
    g2.lineTo(x + p + 3, y + s * 0.7);
    g2.lineTo(x + p + 3, y + s * 0.3);
    g2.closePath();
    g2.fill();
    g2.strokeStyle = "rgba(0,0,0,.3)";
    g2.lineWidth = 2;
    g2.stroke();
    g2.fillStyle = "rgba(255,255,255,.55)";
    g2.beginPath();
    g2.ellipse(x + s * 0.38, y + s * 0.3, s * 0.12, s * 0.07, -0.5, 0, 6.283);
    g2.fill();
  } else if (v.id === "pildoras") {
    g2.fillStyle = lin(g2, x, y, x, y + s, [
      [0, "#fff"],
      [0.3, col],
      [1, col],
    ]);
    rr(g2, x + p, y + p, s - p * 2, s - p * 2, s * 0.32);
    g2.fill();
    g2.strokeStyle = "rgba(0,0,0,.28)";
    g2.lineWidth = 2;
    g2.stroke();
  } else {
    g2.fillStyle = lin(g2, x, y, x, y + s, [
      [0, "#fff"],
      [0.25, col],
      [1, col],
    ]);
    rr(g2, x + 1, y + 1, s - 2, s - 2, 6);
    g2.fill();
    g2.strokeStyle = "rgba(0,0,0,.28)";
    g2.lineWidth = 2;
    g2.stroke();
    g2.fillStyle = "rgba(255,255,255,.3)";
    g2.fillRect(x + 6, y + 5, s - 12, 4);
  }
  g2.restore();
}

function puzzle(v: Variant): GameDef {
  return mission({
    id: v.id,
    mechanic: v.mechanic,
    name: { es: v.es, en: v.en },
    icon: v.icon,
    howto: { es: v.howEs, en: v.howEn },
    goal: v.goal,
    theme: v.theme,
    dpad: false,
    make(ctx: GameCtx) {
      const scenery = setPiece(v.id as "bloques" | "columnas" | "pildoras" | "gemas", Math.min(4, Math.floor(((ctx as GameCtx & { level: number }).level - 1) / 2)));
      const crossing = ["meadow","mine","lagoon","peaks","castle","waterworks","snow","volcano","site","r38"][ctx.level - 1];
      const prismLand = ["cave", "mine", "deep", "r35", "volcano", "snow", "r16", "station", "space", "palace"][ctx.level - 1];
      const wardLand = ["lab", "camp", "waterworks", "r07", "jungle", "r34", "r31", "r27", "cyber", "r18"][ctx.level - 1];
      const [citadel, guard, masonry, beds] = [
        ["mine", "horned3", "brick", "011110"],
        ["lagoon", "crab", "cubeteal", "211112"],
        ["jungle", "wasp1", "crate", "122100"],
        ["desert", "e-beetle", "cubegold", "321123"],
        ["peaks", "dragonblue", "ice", "132231"],
        ["cave", "bat", "cubeviolet", "232123"],
        ["site", "cannon", "usedblock", "313132"],
        ["volcano", "dragonred", "cubered", "432234"],
        ["night", "r-crow", "cubeblue", "341243"],
        ["r37", "dragonviolet", "starblock", "424424"],
      ][ctx.level - 1] ?? ["mine", "horned3", "brick", "011110"];
      const painted = () => v.rowShift ? !!artPic(`bg/${crossing}`) : v.linked ? !!artPic(`bg/${wardLand}`) : v.id === "columnas" ? !!artPic(`bg/${prismLand}`) : !!artPic(`bg/${citadel}`);
      /** 0..3 = right, down, left, up: where the other half of this pill is. */
      const half = (r: number, c: number): number | undefined => {
        const a = grid[r]?.[c]; if (!lab || !a || a.kind || a.pid == null) return undefined;
        for (let i = 0; i < 4; i++) { const b = grid[r + [0, 1, 0, -1][i]]?.[c + [1, 0, -1, 0][i]]; if (b && !b.kind && b.pid === a.pid) return i; }
        return undefined;
      };
      const halfOf = (p: Piece, i: number): number | undefined => {
        if (!lab || p.cells.length !== 2) return undefined; const a = p.cells[i], b = p.cells[1 - i];
        return b.dc > a.dc ? 0 : b.dr > a.dr ? 1 : b.dc < a.dc ? 2 : 3;
      };
      ctx.manualEnd = true;
      const rank = tier(ctx);
      const { C, R, cs } = v;
      const BX = Math.round((720 - C * cs) / 2),
        BY = 238;
      const grid = mkGrid(C, R);
      const level = (ctx as GameCtx & { level: number }).level;
      const steel = !!v.rowShift,
        site = Math.min(4, Math.floor((level - 1) / 2));
      const girder = ["#73ffe9", "#ffd372", "#76caff", "#ff8c86", "#bca2ff"][site];
      const prism = v.id === "columnas",
        lab = !!v.linked;
      let ward = 0,
        pulse = 0,
        infection = 0;
      const vitals = ["#6bffda", "#8bbfff", "#fcb684", "#ef98ff", "#ff696f"][site];
      const dx = [0, 1, -1, 0],
        dy = [1, 0, 0, -1];
      // Height and depth of each anchored colony. Horizontal partners
      // at the center teach contact before protected strains appear.
      const culture = [
        ["00222200"], ["20022002"], ["04222204"], ["30522530"],
        ["40322304", "00211200"], ["04033040", "03222230"],
        ["53322335", "40211204"], ["35533553", "24200242"],
        ["54433445", "30322303"], ["65533556", "44322344"],
      ][level - 1];
      let core = false, barrier = 0, shell = 0, discharge = 0, serum = false;
      const strain = puzzleArt.strains[site];
      function outbreak() {
        ward++;
        for (let layer = 0; layer < culture.length; layer++) {
          for (let x = 0; x < C; x++) {
            const height = Number(culture[layer][x]);
            if (!height) continue;
            const center = x === 3 || x === 4;
            const col = ward === 2 ? C - 1 - x : x;
            const y = R - height - (ward === 3 && !center && x % 2 ? 1 : 0);
            const k = !layer && center ? nextP.cells[col - 3].cell.k : (Math.floor(x / 2) + ward + site + layer) % 3;
            const shield = level >= 5 && !layer && (x === (level === 5 ? 2 : 1) || (x === 6 && level >= 8) || (level === 10 && x === 0));
            grid[y][col] = { k, kind: "virus", armor: shield ? 1 : 0 };
          }
        }
        infection = countVirus();
      }
      function exposeCore(dose: Piece = nextP) {
        if (!core) {
          core = true;
          barrier = ctx.goal - ctx.progress;
          ctx.sfx("gong", { vol: 0.48 });
        }
        for (const row of grid) row.fill(null);
        shell++;
        // A single treatable node group per remaining charge. Once
        // cleared, the shield must lose a segment before another appears.
        if (ctx.progress < ctx.goal) {
          // The first shield contact is out on the wing. The next
          // folds back toward center, then changes elevation.
          const x = shell === 1 ? (level % 2 ? 0 : 6) : (shell * 3 + level) % 7;
          const y = R - 2 - (shell + site) % 3;
          for (let i = 0; i < 2; i++) grid[y][x + i] = { kind: "virus", k: dose.cells[i].cell.k };
          if (level >= 5) grid[y + 1][x] = { kind: "virus", k: dose.cells[0].cell.k };
          if (level === 10) grid[y + 1][x + 1] = { kind: "virus", k: dose.cells[1].cell.k };
          ctx.sfx("drip", { vol: 0.44, pan: x / 4 - 1 });
        }
        infection = countVirus();
      }
      function countVirus() {
        let n = 0;
        for (const row of grid) for (const a of row) if (a?.kind === "virus") n++;
        return n;
      }
      function contact(x: number, y: number, k: number) {
        const v = grid[y]?.[x];
        return v?.kind === "virus" && v.k === k;
      }
      let savedWard = 0;
      // Read the same contact geometry as the landing. No target is
      // chosen for the player. Both sides may contain usable doses.
      function treatment(p: Piece, col: number) {
        if (!fits(grid, p.cells, col, p.r, C, R)) return false;
        const r = dropRow(p, col);
        for (const q of p.cells) {
          const x = col + q.dc, y = r + q.dr;
          for (let j = 0; j < (serum ? 6 : 4); j++)
            if (contact(x + (j < 4 ? dx[j] : j === 4 ? -1 : 1), y + (j < 4 ? dy[j] : 1), q.cell.k)) return true;
        }
        return false;
      }
      function inject(x: number, y: number, k: number): number {
        if (!contact(x, y, k)) return 0;
        const a = grid[y][x]!;
        if (a.armor) {
          a.armor--;
          ctx.fx.burst(BX + (x + 0.5) * cs, BY + (boardRow(y) + 0.5) * cs, "#a4edff", 23);
          ctx.sfx("metal", { vol: 0.44, pan: x / 4 - 1 });
          return 1;
        }
        grid[y][x] = null;
        ctx.fx.burst(BX + (x + 0.5) * cs, BY + (boardRow(y) + 0.5) * cs, v.colors[k], 19);
        let n = 1;
        for (let i = 0; i < 4; i++) n += inject(x + dx[i], y + dy[i], k);
        return n;
      }
      function monitor(g: CanvasRenderingContext2D) {
        if (!painted()) { g.fillStyle = "#051527"; g.fillRect(0, 143, 720, 746); }
        g.strokeStyle = vitals;
        g.lineWidth = 3;
        g.beginPath();
        for (let x = 0; x <= 720; x += 2) {
          const t = (x + ctx.t * 100) % 160;
          g.lineTo(
            x,
            187 +
              Math.max(0, 14 - Math.abs(t - 48) * 2) -
              Math.max(0, 31 - Math.abs(t - 60) * 3) +
              Math.max(0, 17 - Math.abs(t - 70) * 3),
          );
        }
        g.stroke();
        g.fillStyle = vitals + "38";
        rr(g, BX - 15, BY - 12, C * cs + 30, R * cs + 24, 42);
        g.fill();
        for (let j = 0; j < 3; j++) {
          const y = 550 + j * 55;
          g.fillStyle = j < ward ? vitals : "#374961";
          rr(g, 67, y, 54, 38, 13);
          g.fill();
          g.fillStyle = "#112039";
          g.fillRect(80, y + 16, 28, 7);
          g.fillRect(91, y + 6, 7, 27);
        }
        if (serum) art(g, puzzleArt.serum, 91, 489, 74 + 5 * Math.sin(ctx.t * 6));
        if (core && !convoy) {
          const life = ctx.goal - ctx.progress;
          const x = 619, y = 463;
          art(g, strain, x + 3 * Math.sin(ctx.t * 3), y + 5 * Math.sin(ctx.t * 4), 97 + 16 * discharge);
          g.lineWidth = 6;
          for (let i = 0; i < barrier; i++) {
            g.strokeStyle = i < life ? vitals : "#0513288f";
            const start = -Math.PI / 2 + i * Math.PI * 2 / barrier;
            g.beginPath();
            g.arc(x, y, 64, start, start + Math.PI * 2 / barrier - 0.09);
            g.stroke();
          }
        }
        if (convoy > 0 || pulse > 0) {
          const t = convoy > 0 ? convoy / 1.6 : pulse / 0.5;
          g.globalAlpha = t;
          g.strokeStyle = vitals;
          g.lineWidth = 10;
          g.beginPath();
          g.arc(360, 510, 30 + 390 * (1 - t), 0, 6.29);
          g.stroke();
          g.globalAlpha = 1;
        }
      }
      let glow = 0,
        rayX = 0,
        rayY = 0,
        rayDir = 0,
        rayColor = 0,
        lights = 0,
        matched = false;
      const resonance = 3 + site;
      // Each ray uses two occupied facets. Preview and impact read the
      // same mask, before any of the facets have changed color.
      const fork = level === 5 || level >= 9;
      const shaft = level === 6 || level >= 8;
      const longRay = level === 7 || level >= 9;
      let rejected = 0, railFocus = false, railShift = 0, previousPort = -1, run = 0;
      const startingHearts = ctx.lives;
      let redeemedLight = 0;
      let rayReach = 0, coronation = false, spectrum = false;
      function refract(x: number, y: number, color: number) {
        let best = 0, mask = 0;
        for (let d = -1; d <= 1; d++) {
          if (!d && !shaft && !spectrum) continue;
          const a = grid[y + 1]?.[x + d], b = grid[y + 2]?.[x + 2*d];
          if (!a || !b || a.ice || b.ice) continue;
          const n = Number(a.k === color) + Number(b.k === color);
          if (!n && !spectrum) continue;
          const bit = 1 << (d + 1);
          if (fork || spectrum) mask |= bit;
          else if (n > best) { best = n; mask = bit; }
        }
        return mask;
      }
      function extensions(x: number, y: number, mask: number) {
        if (!longRay) return 0;
        let result = 0;
        for (let d = -1; d <= 1; d++) {
          const bit = 1 << (d + 1), a = grid[y + 3]?.[x + 3*d];
          if ((mask & bit) && a && !a.ice) result |= bit;
        }
        return result;
      }
      function rays(g: CanvasRenderingContext2D, x: number, y: number, mask: number, reach: number, k: number, alpha: number) {
        for (let d = -1; d <= 1; d++) {
          const bit = 1 << (d + 1);
          if (mask & bit) beam(g, x, y, d, k, alpha, reach & bit ? 3 : 2);
        }
      }
      function beam(g: CanvasRenderingContext2D, x: number, y: number, d: number, k: number, a: number, span: number) {
        const px = BX + (x + 0.5) * cs,
          py = BY + (y + 0.5) * cs;
        g.save();
        g.globalAlpha = a;
        g.lineCap = "round";
        g.beginPath();
        g.moveTo(px, py);
        g.lineTo(px + span * d * cs, py + span * cs);
        g.strokeStyle = GEM[k];
        g.lineWidth = 13;
        g.stroke();
        g.strokeStyle = "#fff";
        g.lineWidth = 3;
        g.stroke();
        for (let i = 0; i <= span; i++) {
          g.beginPath();
          g.arc(px + d * i * cs, py + i * cs, 19, 0, 6.29);
          g.stroke();
        }
        // A moving glint shows which end of the column casts the ray.
        const progress = (ctx.t * 1.2) % 1;
        g.fillStyle = "#fff";
        g.beginPath();
        g.arc(px + d * span * cs * progress, py + span * cs * progress, 6, 0, Math.PI * 2);
        g.fill();
        g.restore();
      }
      function grotto(g: CanvasRenderingContext2D) {
        if (rescue > 0) art(g, puzzleArt.heart, 96, 553, 72);
        const stone = 360 - resonance * 26;
        g.fillStyle = "#081327db";
        rr(g, stone - 7, 166, resonance * 52 + 14, 55, 18);
        g.fill();
        const lit = spectrum || coronation ? resonance : lights % resonance;
        for (let j = 0; j < resonance; j++)
          drawCell(g, v, { k: (j + site) % 5 }, stone + j * 52 + 3, 170, 46, j < lit ? 1 : 0.34);
        const pulse = Math.sin(ctx.t * 3);
        art(g, puzzleArt.crystal, 96, 619, (spectrum ? 152 : 110) + pulse * 4);
        if (spectrum) {
          for (let i = 0; i < 5; i++) {
            const t = i * 2 * Math.PI / 5 + ctx.t * 2;
            drawCell(g, v, { k: i }, 78 + Math.sin(t) * 69, 599 + Math.cos(t) * 63, 35);
          }
        }
        if (coronation) {
          g.fillStyle = "#071431b8";
          rr(g, 130, 246, 460, 445, 62);
          g.fill();
          const t = Math.min(1, (2.4 - convoy) / 1.45);
          for (let j = 0; j < resonance; j++) {
            const a = j * Math.PI * 2 / resonance + t * 4;
            drawCell(g, v, { k: (j + site) % 5 }, 330 + Math.cos(a) * 183 * t, 445 + Math.sin(a) * 165 * t, 60);
          }
          art(g, puzzleArt.cup, 360, 465, 80 + 155 * t);
        }
        if (convoy > 0) {
          for (let i = 0; i < 5; i++) {
            g.strokeStyle = GEM[i];
            g.lineWidth = 11;
            g.beginPath();
            g.arc(360, 465, ((coronation ? 2.4 : 1.6) - convoy) * 290 + i * 26, 0, 6.29);
            g.stroke();
          }
        }
      }
      const spans = 4 + site;
      const kit = v.crossingArt;
      const freight = kit?.freight[level-1] ?? puzzleArt.bridge;
      const surface = kit?.surface[level-1] ?? puzzleArt.wall;
      const guardian = level === 5 || level === 10;
      const starter = [1,0,2,0,5,6,3,4,2,5][level-1];
      // One excavation for each crossing. The top cut accepts the first
      // girder, sometimes only after shifting it along the crane rail.
      const trench = [
        ["11100111"], ["10000111"], ["11000111","11101111"],
        ["11110000","10111011"], ["11000111","11110111","10011001"],
        ["11100011","11101111","00111100"],
        ["11100111","11001111","10011001"],
        ["10011111","11001111","11100011","10111101"],
        ["11110001","11111011","01100110","11011011"],
        ["10001111","11101111","00111100","11011011","10100101"]
      ][level-1];
      let rivet = 0, braced = false, freeze = 0, crossingTime = 0;
      const crossingLength = 2.8;
      function crossingFinale(g:CanvasRenderingContext2D) {
        const k = Math.min(1, crossingTime/crossingLength);
        const road = 538;
        g.fillStyle="#07132a47";
        g.fillRect(-1500,0,3720,1000);
        g.strokeStyle=girder;
        g.lineWidth=8;
        g.beginPath();
        for(let i=0;i<=60;i++) g.lineTo(50+620*i/60,286+122*Math.sin(i*Math.PI/60));
        g.stroke();
        for(const x of [50,670]) {
          g.fillStyle=girder;
          g.fillRect(x-7,267,14,road+98-267);
          art(g, kit!.screw, x, 273, 41);
        }
        for (let j=0; j<8; j++) {
          const x = 40 + j*80;
          const rise = Math.max(0,1-k*5+j*0.11);
          fill(g,surface,x,road+rise*194,81,42);
        }
        for (let i=0;i<ctx.goal;i++) {
          const x=50+620*i/(ctx.goal-1);
          const y=286+122*Math.sin(i*Math.PI/(ctx.goal-1));
          g.fillStyle=girder;
          g.fillRect(x-2,y,4,road-y);
        }
        if (guardian && k<0.82) art(g, kit!.guardians[Number(level===10)], 538+450*Math.max(0,k-0.34),407-300*k,155,{rot:-k});
        for(let i=0;i<(guardian?3:2);i++) {
          const x=100+Math.max(0,(k-0.25)*710)-i*160;
          if(x>=80 && x<=640)art(g,freight,x,road-3,78,{at:1});
        }
      }
      let slam = false,
        hammer = 0,
        flash = 0,
        deck = 0,
        convoy = 0,
        blastRow = 0;
      function bridge(g: CanvasRenderingContext2D) {
        const y = 201;
        g.fillStyle = painted() ? "#06162999" : "#061629";
        g.fillRect(-300, 149, 1320, 80);
        g.lineWidth = 4;
        g.strokeStyle = girder;
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(94, 156);
        g.quadraticCurveTo(360, 226, 626, 156);
        g.lineTo(720, y);
        g.stroke();
        for (const x of [90, 622]) {
          g.fillStyle = girder;
          g.fillRect(x, 152, 9, 75);
          g.fillStyle = "#fff";
          g.fillRect(x, 151, 9, 6);
        }
        const width = 520 / spans;
        for (let j = 0; j < spans; j++) {
          const x = 100 + width * j;
          g.fillStyle = j < deck ? girder : "#374c67";
          g.fillRect(x, y, width - 3, 13);
          if (j < deck) fill(g,surface,x,y,width,22);
          g.fillStyle = j < deck ? "#fff" : "#667e99";
          g.fillRect(x, y, width - 3, 3);
          g.fillRect(x, y + 14, 4, 5);
        }
        for(let i=0;i<ctx.goal;i++){
          const x=100+520*(i+0.5)/ctx.goal;
          const top=156+140*(x-94)*(626-x)/(532*532);
          g.fillStyle=i<ctx.progress ? girder : "#ffffff44";
          g.fillRect(x-2,top,4,y-top);
        }
        if(guardian) art(g,kit!.guardians[Number(level===10)],653,179+5*Math.sin(ctx.t*3),63);
        const cab = 50 + Math.min(1, deck / spans,ctx.progress/ctx.goal) * 515;
        if (!art(g, freight, cab, y + 2, 54, { at: 1 })) for (const x of [-12, 11]) {
          g.fillStyle = "#fff";
          g.beginPath();
          g.arc(cab + x, y - 4, 5, 0, 6.3);
          g.fill();
        }
        for (let i = 0; i < 2; i++) {
          const x = i ? BX + C * cs + 10 : BX - 21;
          g.fillStyle = "#1c394e";
          g.fillRect(x, BY, 11, cs * R);
          g.fillStyle = panic ? "#ff6159" : girder;
          g.fillRect(
            x,
            BY + cs * R * (1 - Math.min(1, pid / (ctx.goal * 2))),
            11,
            cs * R * Math.min(1, pid / (ctx.goal * 2)),
          );
        }
        if (piece) {
          const x = BX + (piece.c + 0.5) * cs;
          g.fillStyle = charged ? girder : "#7693a9";
          g.fillRect(x - 3, BY, 6, Math.max(0, piece.r * cs));
          g.fillRect(x - 22, BY - 9, 44, 11);
        }
      }
      let pending = false,
        dropping = 0,
        landing = 0,
        origin = 0;
      let rd!: Round,
        phase: "place" | "pop" = "place",
        popT = 0,
        fallT = 0,
        pid = 0;
      let piece: Piece | null = null,
        startX = -1,
        dragged = false,
        nextP: Piece = v.make();
      let hold: Piece | null = null,
        swapped = false,
        charged = false,
        chainDepth = 0,
        combo = 0,
        score = 0,
        clears = 0,
        spin = false,
        back = false,
        slow = 0,
        panic = false;
      const siege = v.id === "gemas";
      const armedPreview: Cell = { kind: "crash", k: 0 };
      let bolt = 0,
        fromX = 0,
        fromY = 0,
        parry = 0,
        salvo = 0;
      const rampart = ["#ffbc57", "#a6ffeb", "#9fafff", "#ffaaeb", "#ff644b"][site];
      let wallShown = 0, shielded = false, impact = 0, rescue = 0;
      // The incoming stones follow the guard's patrol, one column per arrow.
      const patrols = [
        [2], [0, 5], [1, 2, 3, 4], [0, 5, 1, 4, 2, 3], [0, 2, 4],
        [1, 3, 5, 4, 2, 0], [0, 3], [5, 4, 3, 2, 1, 0], [0, 5, 1, 4, 3, 2], [0, 1, 5, 2, 4, 3],
      ][level - 1] ?? [2];
      function lane(i: number) {
        if (level === 10) return (patrols[salvo % patrols.length] + [0, 2, 3, 5][i]) % C;
        const step = level === 5 ? 3 : level === 7 || level === 9 ? 2 : 1;
        return (patrols[salvo % patrols.length] + i * step) % C;
      }
      const limit = () => special ? 9 : Math.min(8, 2 + Math.floor(7 * ctx.progress / ctx.goal));
      const victoryTime = 2.7;
      function flight(g: CanvasRenderingContext2D) {
        const t = Math.min(1, crossingTime / victoryTime);
        const open = Math.min(1, Math.max(0, (t - 0.22) * 2));
        const swing = Math.sin(open * 1.57);
        art(g, guard, 360 - 900 * t * t, 309 - Math.sin(t * Math.PI) * 103, 166, { rot: -t * 3 });
        art(g, "cage", 360, 492 + 624 * open * open, 272, { rot: open * 0.5 });
        art(g, "lock", 360 + 450 * open, 570 + open * 336, 74, { rot: open * 6 });
        for (let j = 0; j < (level === 10 ? 7 : level === 5 ? 3 : 1); j++) {
          const side = j % 2 ? -1 : 1, rank = Math.ceil(j / 2);
          art(g, (ctx.t * 5 + j) % 2 < 1 ? "dove1" : "dove2",
            360 + side * rank * 94 * swing, 476 - 140 * swing + rank * 78 * swing,
            j ? 90 : 104 + swing * 111, { flip: side < 0 });
        }
        if (t < 0.22) art(g, "key", 360, 791 - 995 * t, 96, { rot: -t * 5 });
      }
      function fortress(g: CanvasRenderingContext2D) {
        g.fillStyle = painted() ? "#130e3230" : "#130e32ba";
        g.fillRect(-1200, 143, 3120, 748);
        g.fillStyle = "#10152c98";
        rr(g, 535, 221, 165, 472, 26);
        g.fill();
        rr(g, 12, 650, 165, 55, 20);
        g.fill();
        const wallY = 643 - (9 - wallShown) * 25;
        g.save();
        g.translate(impact * 23 * Math.sin(ctx.t * 64), 0);
        art(g, "cage", 94, 558, 156, { wide: true });
        art(g, "dove1", 94, 540, 75);
        for (let row = 0; row < 9 - wallShown; row++)
          for (let j = 0; j < 4; j++) {
            const x = 26 + j * 34,
              y = 619 - row * 25;
            if (fill(g, masonry, x - 1, y - 1, 36, 28)) continue;
            g.fillStyle = row % 2 ? "#574469" : "#433955";
            g.fillRect(x, y, 32, 23);
            g.fillStyle = rampart;
            g.fillRect(x, y, 32, 3);
          }
        if (rivalHeight < 9) {
          g.fillStyle = rampart;
          if (!art(g, guard, 93, Math.min(476, wallY) - Math.abs(Math.sin(ctx.t * 5)) * 6, 116, { at: 1, wide: true, rot: pressure + 1 >= rivalPace() ? 0.11 * Math.sin(ctx.t * 9) : 0 })) for (let j = 0; j < 3; j++) g.fillRect(26 + j * 54, wallY - 23, 26, 24);
          if (
            !special &&
            ctx.progress < ctx.goal &&
            rivalHeight === limit()
          ) {
            g.strokeStyle = "#61e5ff";
            g.lineWidth = 6;
            rr(g, 16, wallY - 35, 158, 690 - wallY, 28);
            g.stroke();
          }
          const turns = Math.ceil(rivalPace() - pressure);
          txt(g, "✹ " + turns, 93, 687, { size: 32, color: turns <= 1 ? "#ff6056" : rampart });
          for (let i = 0; i <= rank + Number(special && enemy === 1); i++) {
            const x = BX + (lane(i) + 0.5) * cs;
            g.fillStyle = turns <= 1 ? "#ff483945" : "#ffa3661a";
            g.fillRect(x - cs * 0.5, BY, cs, R * cs);
            txt(g, "▼", x, BY - 21 + 5 * Math.sin(ctx.t * 7), { size: 30, color: turns <= 1 ? "#ff5d54" : rampart });
          }
        } else txt(g, "✓", 96, 548, { size: 85, color: "#9dffee" });
        g.restore();
        if (shielded) art(g, "bigshield", 613, 448, 105);
        if (rescue > 0) art(g, puzzleArt.heart, 95, 250 + 190 * rescue, 66 + 12 * rescue);
        if (rejected) art(g, "gemred", 610, 420 + (1.36 - rejected) * 88, 68, { rot: rejected * 5 });
        if (rivalHeight === 8 && !special) art(g, "lock", 94, 607, 66);
        txt(g, "✦ " + score, 617, 609, { size: score > 9999 ? 23 : 28, color: "#fff" });
        for (let i = 0; i < 3; i++) {
          g.fillStyle = i < attackMeter ? rampart : "#705366";
          g.fillRect(564 + i * 40, 650, 34, 15);
        }
      }
      function shot(g: CanvasRenderingContext2D) {
        const wallY = 643 - (9 - wallShown) * 25;
        if (bolt > 0) {
          const t = 1 - bolt / 0.37;
          g.beginPath();
          g.moveTo(fromX, fromY);
          g.quadraticCurveTo(100, 220, 94, wallY);
          g.lineWidth = 10;
          g.strokeStyle = rampart;
          g.globalAlpha = 1 - t;
          g.stroke();
          g.globalAlpha = 1;
          g.fillStyle = "#fff";
          g.beginPath();
          g.arc(
            fromX * (1 - t) ** 2 + 200 * t * (1 - t) + 94 * t * t,
            fromY * (1 - t) ** 2 + 440 * t * (1 - t) + wallY * t * t,
            16,
            0,
            6.3,
          );
          g.fill();
        }
        if (parry > 0) {
          g.strokeStyle = "#86ffef";
          g.lineWidth = 6;
          g.beginPath();
          g.arc(360, 450, 218, -2.32, -0.82);
          g.stroke();
        }
      }
      let pressure = 0,
        rivalHeight = 0,
        wind = true;
      let dig = false;
      const noHold = () => special && v.rowShift && !dig && rowsCleared >= 20 && rowsCleared < 30;
      let extraDoses = 0;
      let inverted = false,
        reverseFor = 0;
      const boardRow = (r: number) => (inverted ? R - 1 - r : r);
      let jam = 0;
      const rivalPace = () => 5 - rank * 0.5 - (enemy - 1) * 0.6;
      let special = false,
        roundTime = 120,
        rowsCleared = 0,
        patient = 1,
        fever = 0,
        attackMeter = 0,
        enemy = 1;
      function mine() {
        if (pid || special || !v.rowShift) return;
        dig = special = true;
        for (let r = R - 4; r < R; r++)
          for (let x = 0; x < C; x++) if (x !== C - 2) grid[r][x] = { k: 6, kind: "junk" };
        ctx.sfx("tick");
      }
      function challenge() {
        if (pid || special) return;
        special = true;
        ctx.sfx(steel ? "gong" : "win");
        if (v.linked) {
          const chief = grid.flat().find((c) => c?.kind === "virus");
          if (chief) chief.armor = 2;
        }
        if (v.id === "columnas") {
          for (let i = 0; i < 3; i++)
            for (let x = 0; x < C; x++) grid[R - 1 - i][x] = { k: (i + x * 3) % 5, kind: "gem" };
          grid[R - 3][2]!.fuse = 6;
          for (let i = 0; i < C; i += 2) grid[R - 2][i]!.ice = true;
        }
      }
      const bag: number[] = [];
      function generate() {
        if (v.id === "columnas") {
          const p = v.make();
          if (special && pid % 7 === 5) p.cells[1].cell.ice = true;
          if (special && ri(5) === 0) p.cells[0].cell.fuse = pid + 7;
          if (rank > 0 && ri(7) === 0) p.cells.push({ dc: 0, dr: 2, cell: { k: ri(5), kind: "gem" } });
          return p;
        }
        if (!v.rowShift) {
          const p = v.make();
          if (special && v.id === "gemas" && pid % 7 === 5) {
            p.cells[0].cell.kind = "crash";
            p.cells[0].cell.armor = 1;
          }
          return p;
        }
        if (!bag.length) for (let i = 0; i < 7; i++) bag.splice(ri(i + 1), 0, i);
        const k = bag.pop()!;
        const cells = TETRO[k].o.map(([dc, dr]) => ({ dc, dr, cell: { k } }));
        if (special && !dig && pid % 10 === 7) cells.push({ dc: 0, dr: 2, cell: { k } });
        return { cells, c: 3, r: 1, norot: TETRO[k].norot };
      }
      nextP = steel
        ? { cells: TETRO[starter].o.map(([dc, dr]) => ({ dc, dr, cell: { k: starter } })), c: 3, r: 1, norot: TETRO[starter].norot }
        : generate();
      const queue = [generate(), generate()];
      const take = () => {
        const p = nextP;
        nextP = queue.shift()!;
        // Mix the incoming prescription before its first preview. A
        // rotation cannot help if neither half matches a surviving strain.
        if (lab && !special && !core && infection) {
          let color = -1;
          scan: for (const row of grid) for (const a of row) if (a?.kind === "virus") {
            color = a.k;
            if (color === nextP.cells[0].cell.k || color === nextP.cells[1].cell.k) {
              color = -1;
              break scan;
            }
          }
          if (color >= 0) nextP.cells[pid % 2].cell.k = color;
        }
        queue.push(generate());
        return p;
      };
      const swap = () => {
        if (noHold() || !piece || dropping || swapped) return;
        const p = hold ?? nextP;
        if (!fits(grid, p.cells, p.c, p.r, C, R)) return;
        if (!hold) take();
        hold = { ...piece, c: Math.floor(C / 2) - 1, r: Math.max(0, ...piece.cells.map((a) => -a.dr)) };
        piece = p;
        if (siege && charged) p.cells[1].cell.kind = "crash";
        swapped = true;
        fallT = 0;
        ctx.sfx("flip");
      };
      // Three feed rails. Steer the suspended piece to its matching socket, then release.
      // Leave the bottom-right rotate control a full gutter, including the card rim.
      const port = (i: number) => 138 + 163 * i;
      const ports = [0, 1, 2].map(port);
      let lastShift = -Infinity;
      function slide() {
        if ((!prism && !lab && !steel && !siege) || !piece || ctx.t - lastShift < 0.14) return;
        lastShift = ctx.t;
        ctx.sfx(steel ? "ratchet" : lab ? "slide" : siege ? "metalsmall" : "chip", { vol: 0.35, pan: 2 * piece.c / (C - 1) - 1 });
      }
      let loadedAt = -10;
      let rail = 1,
        called = 0;
      function load() {
        rail = 1;
        charged = false;
        called = ctx.t;
        rd = ctx.round(3);
        {
          railFocus = false;
          // A charge powers two drops. After two in the same socket,
          // route the next charge elsewhere, even if a mistake intervenes.
          railShift = !rd.sides && run >= 2 && rd.options.indexOf(rd.target) === previousPort ? 1 + ri(2) : 0;
        }
      }
      const spawn = () => {
        if (ctx.over) return;
        if (lab && !special && ward === 3 && !countVirus() && !core) exposeCore();
        if (lab && !special && !countVirus() && ward < 3) {
          for (const row of grid) row.fill(null);
          outbreak();
          if (pid) {
            ctx.sfx("bell");
            ctx.fx.confetti(720);
          }
        }
        if (
          !special &&
          ctx.progress >= ctx.goal &&
          pid >= ctx.goal * 2 &&
          (v.linked
            ? !grid.some((row) => row.some((c) => c?.kind === "virus"))
            : v.id === "gemas"
              ? rivalHeight === 9
              : steel
                ? deck >= spans
                : prism
                  ? lights >= resonance
                  : clears > 0)
        ) {
          {
            convoy = 1.6;
            ctx.sfx(steel ? "train" : prism || lab ? "confetti" : "win");
            ctx.fx.confetti(720);
            return;
          }
          ctx.finish(ctx.progress >= ctx.goal);
          return;
        }
        if (special && ctx.progress >= ctx.goal) {
          if (v.rowShift && (dig ? !grid.some((row) => row.some((a) => a?.kind === "junk")) : rowsCleared >= 40)) {
            ctx.finish(ctx.progress >= ctx.goal);
            return;
          }
          if (v.linked && !grid.some((row) => row.some((a) => a?.kind === "virus"))) {
            if (++patient > 3) {
              ctx.finish(ctx.progress >= ctx.goal);
              return;
            }
            for (const row of grid) row.fill(null);
            if (patient === 3) {
              reverseFor = 17;
              ctx.fx.popup(360, 410, "⤒", "#b3ffff");
            }
            v.seed?.(grid, ctx);
            const chief = grid.flat().find((c) => c?.kind === "virus");
            if (chief) chief.armor = patient;
            ctx.fx.confetti(720);
            ctx.extraCoins += 4;
          }
          if (v.id === "gemas" && rivalHeight >= 9) {
            if (++enemy > 3) {
              ctx.finish(ctx.progress >= ctx.goal);
              return;
            }
            salvo = 0;
            wallShown = rivalHeight = pressure = 0;
            wind = true;
            ctx.fx.confetti(720);
          }
        }
        // Reserve the last spoken charge until the player has built the
        // required cascades. Keep the prism live for any extra drops.
        const buildCrown = !special && ctx.progress === ctx.goal - 1 &&
          ((prism && lights < resonance) || (steel && deck < spans) || (siege && rivalHeight < 8));
        const reserve = level === 10 ? 3 : 2;
        const needTreatment = lab && !special && (core ? infection > 0 : ctx.progress >= ctx.goal - reserve);
        if (!pid || (charged && !buildCrown && !needTreatment && (core || pid % 2 === 0) && ctx.progress < ctx.goal)) {
          load();
        }
        swapped = false;
        spin = false;
        chainDepth = 0;
        start();
      };
      if (!lab) v.seed?.(grid, ctx);
      if (steel) {
        for (let i=0;i<trench.length;i++)
          for(let x=0;x<C;x++) if(trench[i][x]==="1") grid[R-trench.length+i][x]={ k:(i+level+3)%7 };
      }
      if (prism) {
        // The first piece always projects one legal ray. Mirror the mine,
        // including its launch column, without reflecting the input.
        const beds = [
          [1, 1, 2, 2, 1, 1], [2, 1, 2, 2, 1, 2],
          [3, 1, 2, 2, 1, 3], [4, 2, 2, 2, 1, 2],
          [1, 2, 2, 2, 1, 4], [4, 3, 2, 2, 1, 4],
          [4, 3, 3, 3, 2, 1], [5, 3, 3, 3, 2, 2],
          [3, 3, 3, 3, 2, 5], [3, 5, 3, 4, 2, 5],
        ][level - 1];
        const col = (x: number) => level % 2 ? x : C - 1 - x;
        nextP.c = col(2);
        const tip = nextP.cells[nextP.cells.length - 1].cell.k;
        const h = beds[2];
        for (let x = 0; x < C; x++)
          for (let i = 0; i < beds[x]; i++)
            grid[R - 1 - i][col(x)] = { kind: "gem", k: (tip + 2 * x + i + 10 - (5 + h)) % 5 };
        if (fork) grid[R - h][col(1)]!.k = tip;
        if (shaft) grid[R - h + 1][col(2)]!.k = tip;
      }
      if (siege) {
        const k = nextP.cells[1].cell.k;
        for (let x = 0; x < C; x++) {
          const height = Number(beds[x]);
          for (let i = 0; i < height; i++) {
            const linked = i === height - 1 && (x === 2 || (level <= 4 && x >= 1 && x <= 3));
            grid[R - 1 - i][x] = { k: linked ? k : (x + i + k + level) % 4, kind: "gem" };
          }
        }
      }
      function sweep() {
        pending = false;
        if (v.id === "gemas") {
          const counts = [0, 0, 0, 0];
          for (const row of grid) for (const a of row) if (a) counts[a.k]++;
          const k = counts.indexOf(Math.max(...counts));
          for (const row of grid) for (let x = 0; x < C; x++) if (row[x]?.k === k) row[x] = null;
        }
        if (v.id === "pildoras") {
          // The intervention belongs at the cleared cell, even under reversed gravity.
          for (let y = 0; y < R; y++)
            for (let x = 0; x < C; x++)
              if (grid[y][x]?.kind === "virus") {
                grid[y][x] = null;
                infection = countVirus();
                ctx.sfx("magic", { vol: 0.55, pan: 2 * x / (C - 1) - 1 });
                ctx.fx.burst(BX + (x + 0.5) * cs, BY + (boardRow(y) + 0.5) * cs, vitals, 20);
                settle(v, grid);
                return;
              }
          return;
        }
        if (v.id === "bloques") grid[R - 1].fill(null);
        if (v.id === "columnas") {
          let top = R,
            index = -1;
          for (let x = 0; x < C; x++)
            for (let y = 0; y < top; y++)
              if (grid[y][x]) {
                top = y;
                index = x;
                break;
              }
          if (index >= 0) for (const row of grid) row[index] = null;
        }
        settle(v, grid);
        ctx.fx.burst(360, BY + cs * (R - 1), "#ffb940", 20);
      }
      onSurge(ctx, () => {
        pending = true;
        if (!piece && phase !== "pop" && grid.some((row) => row.some(Boolean))) sweep();
      });
      const dropRow = (p: Piece, c = p.c): number => {
        let r = p.r;
        while (fits(grid, p.cells, c, r + 1, C, R)) r++;
        return r;
      };
      const start = () => {
        if (v.linked && inverted !== (reverseFor > 0 && reverseFor <= 15)) {
          inverted = !inverted;
          grid.reverse();
          settle(v, grid);
          ctx.sfx("flip");
          ctx.fx.popup(360, 470, inverted ? "⤒" : "⤓", "#cbffff");
        }
        const p = take();
        piece = p;
        if (siege && charged) p.cells[1].cell.kind = "crash";
        if ((lab || prism || siege || steel) && !fits(grid, p.cells, p.c, p.r, C, R)) {
          // Check both sides before declaring a top-out. The piece stays vertical.
          const center = p.c;
          for (let radius = 1; radius < C; radius++) {
            if (fits(grid, p.cells, center - radius, p.r, C, R)) {
              p.c = center - radius;
              break;
            }
            if (fits(grid, p.cells, center + radius, p.r, C, R)) {
              p.c = center + radius;
              break;
            }
          }
        }
        if (!fits(grid, p.cells, p.c, p.r, C, R)) {
          // the stack reached the top: sweep the board clean, cost a life
          ctx.hurt(360, BY + 40);
          for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (grid[r][c]?.kind !== "virus") grid[r][c] = null;
          settle(v, grid);
          if (!fits(grid, p.cells, p.c, p.r, C, R)) p.r = 0;
        }
        phase = "place";
        fallT = 0;
      };
      const lock = () => {
        const p = piece!;
        pid++;
        if (charged && pid % 2 === 0) slow = 3;
        if (pid % 6 === 0 && charged && !v.rowShift && !lab) pending = true;
        for (const q of p.cells) {
          const y = p.r + q.dr,
            x = p.c + q.dc;
          if (y >= 0 && y < R && x >= 0 && x < C)
            grid[y][x] = { ...q.cell, pid, family: charged ? rd.target.cat : undefined };
        }
        if (lab) ctx.sfx("tick", { vol: 0.42, pan: 2 * p.c / (C - 1) - 1 });
        if (lab && charged) {
          let n = 0;
          const boosted = serum;
          for (const q of p.cells) {
            const x = p.c + q.dc,
              y = p.r + q.dr;
            let amount = 0;
            for (let i = 0; i < 4; i++) amount += inject(x + dx[i], y + dy[i], q.cell.k);
            if (boosted) for (const d of [-1, 1]) amount += inject(x + d, y + 1, q.cell.k);
            if (amount) {
              grid[y][x] = null;
              n += amount;
            }
          }
          if (n) {
            if (boosted) {
              serum = false;
              ctx.sfx("magic", { vol: 0.46 });
              ctx.fx.burst(90, 489, vitals, 28);
            }
            pulse = 0.5;
            score += n * 250;
            fever += n;
            infection = countVirus();
            if (fever >= 3) {
              slow = 5;
              serum = true;
              if (!special) {
                extraDoses += 2;
                ctx.fx.popup(98, 423, "+2", vitals);
              }
              fever = 0;
              ctx.sfx("power", { vol: 0.65 });
            } else ctx.sfx("bubbles", { vol: 0.58, pitch: n * 2 });
            settle(v, grid);
          }
        }
        if (prism && charged) {
          const tip = p.cells[p.cells.length - 1],
            y = p.r + tip.dr,
            k = tip.cell.k;
          const mask = refract(p.c, y, k);
          if (mask) {
            rayReach = extensions(p.c, y, mask);
            for (let d = -1; d <= 1; d++) {
              const bit = 1 << (d + 1);
              if (mask & bit)
                for (let i = 1; i <= (rayReach & bit ? 3 : 2); i++) grid[y + i][p.c + i * d]!.k = k;
            }
            if (spectrum) {
              spectrum = false;
              ctx.sfx("sparkle", { vol: 0.6 });
              ctx.fx.burst(BX + (p.c + 0.5) * cs, BY + (y + 0.5) * cs, "#77fff5", 42);
            }
            rayDir = mask;
            rayX = p.c;
            rayY = y;
            rayColor = k;
            glow = 0.68;
            ctx.sfx("harp", { vol: 0.6, pan: mask === 1 ? -0.55 : mask === 4 ? 0.55 : 0, pitch: rayReach ? 5 : mask & (mask - 1) ? 3 : 0 });
          }
        }
        if (steel && charged && slam) {
          ctx.sfx("pop", { vol: 0.6, pan: 2 * p.c / (C - 1) - 1 });
          hammer = 0.38;
          freeze = 0.055;
          blastRow = p.r;
          // Crush the last open rivet only on rows actually crossed by this beam.
          let weld = 1 + Number(ctx.combo >= 3);
          // A fourth consecutive delivery fits a double-width splice on
          // the next hard drop. Spend it only on a reachable seam.
          if(braced && !special) {
            for(let r=R-1;r>=0;r--){
              const row=grid[r],hole=row.indexOf(null);
              if(hole<0 || row.lastIndexOf(null)!==hole+1 || !row.some(a=>a?.pid===pid)) continue;
              row[hole]={k:1,pid};
              row[hole+1]={k:1,pid};
              ctx.sfx("metal");
              ctx.fx.burst(BX+(hole+1)*cs,BY+(r+0.5)*cs,girder,26);
              braced=false;
              break;
            }
          }
          for (let r = R - 1; r >= 0 && weld; r--) {
            const row = grid[r],
              hole = row.indexOf(null);
            if (hole < 0 || row.lastIndexOf(null) !== hole || !row.some((a) => a?.pid === pid)) continue;
            row[hole] = { k: 0, pid };
            weld--;
            ctx.fx.burst(BX + (hole + 0.5) * cs, BY + (r + 0.5) * cs, girder, 23);
          }
        }
        slam = false;
        if (special && v.id === "columnas") {
          for (let r = 0; r < R; r++)
            for (let x = 0; x < C; x++) {
              const a = grid[r][x];
              if (a?.fuse && a.fuse <= pid) {
                grid[r].fill(null);
                ctx.sfx("boom");
                ctx.fx.burst(BX + x * cs, BY + r * cs, "#ffb822", 35);
              }
            }
          if (pid % 5 === 0) {
            const x = ri(C);
            if (!grid[0][x]) grid[0][x] = { kind: "gem", k: ri(5) };
          }
          settle(v, grid);
        }
        if (special && v.linked && pid % 5 === 0) {
          const x = ri(C);
          for (let r = R - 1; r >= R - 4; r--)
            if (!grid[r][x]) {
              grid[r][x] = { kind: "virus", k: ri(3) };
              infection++;
              ctx.sfx("squish", { vol: 0.5 });
              break;
            }
        }
        if (v.id === "gemas") {
          if (special && p.cells[0].cell.armor) {
            const color = p.cells[0].cell.k;
            for (const row of grid) for (let x = 0; x < C; x++) if (row[x]?.k === color) row[x] = null;
            settle(v, grid);
            ctx.fx.burst(360, 500, GEM[color], 32);
          }
          // A matching charge on the warned turn intercepts the volley before junk lands.
          if (rivalHeight < 9 && pressure + 1 >= rivalPace() && (v.find(grid, C, R) || shielded)) {
            if (!v.find(grid, C, R)) shielded = false;
            parry = 0.8;
            pressure = -1;
            salvo++;
            ctx.sfx("guard", { vol: 0.66 });
          }
          if (++pressure >= rivalPace() && rivalHeight < 9) {
            pressure = 0;
            ctx.sfx(level === 5 || level === 8 || level === 10 ? "fire" : "ogre", { vol: 0.62, pan: -0.6 });
            if (special && enemy === 3) {
              jam = 3;
              ctx.fx.popup(360, 420, "✋", "#ffba85");
            }
            for (let i = 0; i <= rank + Number(special && enemy === 1); i++) {
              const col = lane(i);
              ctx.fx.burst(BX + (col + 0.5) * cs, BY, "#ff6d42", 24);
              for (let r = R - 1; r >= 0; r--)
                if (!grid[r][col]) {
                  grid[r][col] = { k: enemy === 2 ? p.cells[0].cell.k : ri(4), kind: "junk", pid: pid + 3 };
                  break;
                }
            }
            salvo++;
          }
          for (const row of grid) for (const a of row) if (a?.kind === "junk" && a.pid! <= pid) a.kind = "gem";
          if (wind && grid[2].some(Boolean)) {
            wind = false;
            ctx.sfx("power");
            slow = 7;
            pending = true;
            ctx.fx.popup(360, 485, "❤", "#fc8");
          }
        }
        if (prism && pid % 5 === 0 && charged && !glow && !v.find(grid, C, R)) {
          const k = p.cells[0].cell.k;
          for (const row of grid)
            for (let i = 0; i < C; i++)
              if (row[i]?.k === k) {
                row[i] = null;
                score += 100;
              }
          settle(v, grid);
          if (!prism) ctx.fx.popup(360, 455, "🌈", "#ffccff");
          ctx.sfx("good");
          ctx.fx.burst(360, 500, "#c08bff", 48);
          clears++;
        }
        piece = null;
        if (pending && !prism && !lab) sweep();
        if (prism) ctx.sfx("tick", { vol: 0.5, pan: 2 * p.c / (C - 1) - 1 });
        ctx.fx.burst(BX + (p.c + 0.5) * cs, BY + (p.r + 0.5) * cs, "#ffad53", 13);
        phase = "pop";
        // A new listening round freezes the field. Let the 750 ms
        // impact ring dissipate before a low dose can freeze it over
        // the answer rail. This follows the player's pace at all ranks.
        const refill = !special && ((lab && (core || pid % 2 === 0 || (ward === 3 && !infection))) || (siege && pid % 2 === 0));
        popT = steel ? 0.18 : refill ? Math.max(0.32, ctx.speed * 0.66) : 0.32;
        if (!prism && !lab && (!steel || !hammer)) ctx.sfx("tick");
      };
      const hardDrop = () => {
        if (!piece || phase !== "place") return;
        if (dropping) return;
        origin = piece.r;
        landing = dropRow(piece);
        slam = true;
        dropping = 1;
        startX = -1;
        ctx.sfx(steel || siege ? "jump" : "pop");
      };
      const move = (dc: number) => {
        if (!dropping && piece && phase === "place" && fits(grid, piece.cells, piece.c + dc, piece.r, C, R)) {
          piece.c += dc;
          slide();
        }
      };
      const turn = (silent = false) => {
        if (jam > 0 || !piece || dropping || phase !== "place") return;
        if (steel && piece.norot) {
          rivet = 0.4;
          if (!silent) ctx.sfx("block", { vol: 0.35 });
          return;
        }
        const t = rotCells(piece);
        if (siege && !t.r && t.cells[1].dr < 0) t.r++;
        for (const k of [0, -1, 1, -2, 2])
          if (fits(grid, t.cells, t.c + k, t.r, C, R)) {
            spin = dropRow(piece) - piece.r <= 1;
            piece = { ...t, c: t.c + k };
            if (!silent) ctx.sfx("flip", prism ? { vol: 0.52, pitch: t.cells[0].cell.k } : undefined);
            return;
          }
      };
      const afterPop = () => {
        const m = v.find(grid, C, R);
        if (m) {
          for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (m[r][c] && grid[r][c]) grid[r][c]!.pop = true;
          const rows = m.filter((row) => row.some(Boolean)).length;
          rowsCleared += rows;
          if (prism) {
            ctx.sfx((lights + 1) % resonance === 0 ? "bell" : "glock", { pitch: Math.min(10, chainDepth * 3), vol: 0.75 });
            lights++;
            if (lights % resonance === 0) {
              spectrum = true;
              ctx.fx.burst(96, 616, "#ffe275", 30);
            }
            matched = true;
            for (let r = 0; r < R; r++)
              for (let c = 0; c < C; c++)
                if (m[r][c]) ctx.fx.burst(BX + (c + 0.5) * cs, BY + (r + 0.5) * cs, GEM[grid[r][c]!.k], 12);
            ctx.fx.burst(360 + ((lights - 1) % resonance + 0.5 - resonance / 2) * 52, 192, "#fffa95", 20);
          }
          if (steel) {
            deck += rows;
            ctx.sfx(deck >= spans && deck - rows < spans ? "bell" : "hydraulic", { vol: 0.62, pitch: Math.min(6, rows * 2) });
            flash = 0.5;
            for (let r = 0; r < R; r++)
              if (m[r][0]) {
                ctx.fx.burst(360, BY + (r + 0.5) * cs, girder, 38);
                ctx.fx.burst(100 + 520 * Math.min(1, deck / spans), 201, "#fff198", 20);
              }
          }
          let bonus = 0;
          for (let r = 0; r < R; r++)
            if (m[r].some(Boolean)) {
              const families = new Map<string, number>();
              for (let x = 0; x < C; x++) {
                const a = grid[r][x];
                if (!a || !m[r][x]) continue;
                if (a.family) families.set(a.family, 1 + (families.get(a.family) ?? 0));
                if (v.linked && a.kind === "virus") {
                  fever++;
                  bonus += 200;
                }
                if (v.id === "columnas" && a.k === Math.floor((120 - roundTime) / 20) % 5) bonus += 150;
                if (
                  v.id === "gemas" &&
                  r + 1 < R &&
                  x + 1 < C &&
                  grid[r + 1][x]?.k === a.k &&
                  grid[r][x + 1]?.k === a.k &&
                  grid[r + 1][x + 1]?.k === a.k
                )
                  bonus += 500;
              }
              if (v.rowShift && Math.max(0, ...families.values()) >= 5) {
                bonus += 800;
                ctx.extraCoins++;
              }
            }
          if (fever >= 3) {
            fever = 0;
            slow = 8;
            ctx.fx.popup(360, 430, "🌡", "#ffdf71");
          }
          if (bonus) {
            score += bonus;
            ctx.fx.burst(360, 555, "#a3fef6", 24);
          }
          chainDepth++;
          clears++;
          combo++;
          const huge = !!v.rowShift && rows >= 4;
          score += rows * 100 * combo * (spin ? 2 : 1) * (back && huge ? 2 : 1) * Math.min(16, 2 ** (chainDepth - 1));
          if (v.id === "gemas") {
            bolt = 0.37;
            ctx.sfx("pop", { vol: 0.62, pitch: Math.min(8, chainDepth * 2) });
            for (let r = 0; r < R; r++)
              for (let c = 0; c < C; c++)
                if (m[r][c]) {
                  fromX = BX + (c + 0.5) * cs;
                  fromY = BY + (r + 0.5) * cs;
                  ctx.fx.burst(fromX, fromY, GEM[grid[r][c]!.k], 14);
                }
            attackMeter += chainDepth + (bonus >= 500 ? 1 : 0);
            if (attackMeter >= 3) {
              pending = true;
              attackMeter = 0;
              ctx.fx.popup(360, 437, "⛈", "#fff");
            }
            // More masonry becomes vulnerable as the rack charges. The final word unlocks the cage.
            const cap = limit();
            if (rivalHeight === cap) {
              parry = 0.8;
              pressure = 0;
              score += 250;
            }
            const wasStanding = rivalHeight < 9;
            rivalHeight = Math.min(cap, rivalHeight + chainDepth + Number(rows >= 3));
            if (rivalHeight === 9 && wasStanding) {
              ctx.sfx("giantfall", { pan: -0.6 });
              ctx.fx.confetti(720);
              wind = false;
              score += 1000;
            }
          }
          back = huge;

          ctx.fx.burst(360, 530, "#55ffcf", 32);
          popT = siege ? (pid % 2 ? 0.39 : Math.max(0.39, 0.66 * ctx.speed)) : 0.3;
          phase = "pop";
          if (lab) ctx.sfx("popbig", { pitch: Math.min(chainDepth, 6) });
          else if (!prism && !steel && !siege) ctx.sfx("pop");
          return;
        }
        // Clear the high stack only after registering every projected
        // match and chain. Earlier sweeps could steal a player's ray.
        if (prism && pending) sweep();
        if (v.rowShift && !dig && charged && pid % 5 === 0 && !chainDepth) {
          sweep();
          ctx.fx.popup(360, 630, "▰ −1", "#81ffe3");
        }
        if (!chainDepth) combo = 0;
        if (chainDepth && !grid.some((row) => row.some(Boolean))) {
          score += 2500;
          ctx.extraCoins += 5;
          ctx.fx.confetti(720);
        }
        panic = grid[2].some(Boolean);
        if (panic) {
          slow = 3;
          ctx.sfx(prism ? "gong" : lab || steel ? "clock" : "tick");
        }
        if (v.linked) {
          // An automatic rinse clears spent medicine only. The manual
          // power is the sole sweep that can treat a germ.
          if (pending) sweep();
          else if (pid % 4 === 0 && charged && !special) {
            let rinsed = false;
            for (let y = 0; y < R; y++)
              for (let x = 0; x < C; x++) {
                const a = grid[y][x];
                if (!a || a.kind === "virus" || (a.pid ?? pid) > pid - 2) continue;
                grid[y][x] = null;
                rinsed = true;
                ctx.fx.burst(BX + (x + 0.5) * cs, BY + (y + 0.5) * cs, "#a4efff", 6);
              }
            if (rinsed) {
              settle(v, grid);
              ctx.sfx("swish", { vol: 0.39, pitch: -4 });
            }
          }
          infection = countVirus();
          if (!special && pid >= ctx.goal * 3 + extraDoses && grid.some((row) => row.some((c) => c?.kind === "virus"))) {
            // Out of pills: a heart buys six more.
            extraDoses += 6;
            ctx.hurt(360, BY + 40);
            if (ctx.over) return;
          }
        }
        spawn();
      };

      /** Bot / auto-play: find the best rotation + column for the current piece. */
      const bestMove = (): { rot: number; c: number } => {
        let best = { rot: 0, c: piece!.c, s: -1e9 };
        let t = piece!;
        for (let rot = 0; rot < 4; rot++) {
          for (let c = -3; c < C + 3; c++) {
            if (!fits(grid, t.cells, c, t.r, C, R)) continue;
            let r = t.r;
            while (fits(grid, t.cells, c, r + 1, C, R)) r++;
            const g2 = copyGrid(grid);
            for (const q of t.cells) g2[r + q.dr][c + q.dc] = { ...q.cell, pid: -1 };
            const n = chain(v, g2);
            let holes = 0,
              height = 0;
            for (let x = 0; x < C; x++) {
              let seen = false;
              for (let y = 0; y < R; y++) {
                if (g2[y][x]) {
                  if (!seen) height += R - y;
                  seen = true;
                } else if (seen) holes++;
              }
            }
            let rough = 0,
              previous = 0;
            for (let x = 0; x < C; x++) {
              let top = 0;
              while (top < R && !g2[top][x]) top++;
              if (x) rough += Math.abs(top - previous);
              previous = top;
            }
            let treatment = 0;
            if (lab)
              for (const q of t.cells)
                for (let i = 0; i < 4; i++) if (contact(c + q.dc + dx[i], r + q.dr + dy[i], q.cell.k)) treatment += 175;
            const s = treatment + n * 100 - holes * 18 - height * 1.5 - rough * 2 + (Math.random() - 0.5);
            if (s > best.s) best = { rot, c, s };
          }
          t = rotCells(t);
          if (siege && !t.r && t.cells[1].dr < 0) t.r++;
        }
        return best;
      };

      function release(i: number) {
        if (ctx.over || charged || rejected || !piece || phase !== "place") return;
        rail = i;
        charged = rd.options[(i + 3 - railShift) % 3] === rd.target;
        if (lab && charged && !special && ward > savedWard + 1 && ctx.lives < startingHearts && ctx.combo >= 1) {
          savedWard++;
          rescue = 1;
          ctx.lives++;
          ctx.sfx("power", { vol: 0.5 });
        }
        if (prism && charged && !special && redeemedLight < 2 && lights >= 3 * (redeemedLight + 1)
            && ctx.lives < startingHearts && ctx.combo >= 1) {
          redeemedLight++;
          rescue = 1;
          ctx.lives++;
          ctx.sfx("power", { vol: 0.55 });
        }
        if (charged) loadedAt = ctx.t;
        ctx.answer(charged, port(i), 782, rd.target);
        if (charged) {
          {
            run = previousPort === i ? run + 1 : 1;
            previousPort = i;
            ctx.setPrompt({ say: "", sub: "↻   ↓" });
            if (core) {
              discharge = 1;
              ctx.fx.burst(619, 463, vitals, 36);
              if (ctx.progress >= ctx.goal) {
                piece = null;
                convoy = 1.6;
                ctx.fx.confetti(720);
                return;
              }
              exposeCore(piece);
            }
            if (prism && !special && ctx.progress >= ctx.goal && lights >= resonance) {
              coronation = true;
              convoy = 2.4;
              piece = null;
              ctx.fx.confetti(720);
              return;
            }
          }
          if (steel && !special) {
            rivet = 0.55;
            if (ctx.combo > 0 && ctx.combo % 4 === 0) {
              braced = true;
              ctx.sfx("anvil", {vol:0.5});
              if (ctx.lives<3) ctx.lives++;
            }
            if (ctx.progress >= ctx.goal && deck >= spans) {
              ctx.setPrompt({say:""});
              piece = null;
              convoy = crossingLength;
              ctx.sfx("train");
              ctx.fx.confetti(720);
              return;
            }
          }
          if (dig) {
            let row = R - 1;
            while (row >= 0 && !grid[row].some((a) => a?.kind === "junk")) row--;
            if (row >= 0) {
              grid[row].fill(null);
              settle(v, grid);
              ctx.fx.burst(360, BY + row * cs, "#ffc859", 30);
            }
          }
          if (siege) {
            if (!special && ctx.progress >= ctx.goal && rivalHeight >= 8) {
              rivalHeight = 9;
              crossingTime = 0;
              convoy = victoryTime;
              piece = null;
              ctx.setPrompt({ say: "" });
              ctx.sfx("key");
              ctx.fx.confetti(720);
              return;
            }
            if (ctx.combo > 0 && ctx.combo % 3 === 0 && !shielded) {
              shielded = true;
              ctx.sfx("guard", { vol: 0.48 });
              ctx.fx.burst(613, 448, rampart, 18);
            }
            // The word arms the lower socket. Rotate the fuse into a matching group.
            piece.cells[1].cell.kind = "crash";
            ctx.sfx("glock", { vol: 0.45, pitch: piece.cells[1].cell.k });
          }
          ctx.fx.burst(port(i), 782, "#47ffda", 35 + ctx.combo * 3);
          slow = 3;
          score += 100;
        } else {
          ctx.fx.burst(port(i), 782, "#ff5119", 58);
          // Let the correction land before the next round. Its red
          // feedback has priority over a quick success for 1.6 seconds.
          if (steel) {
            braced=false;
            ctx.sfx("metal",{pan:(i-1)*0.66,vol:0.55});
            ctx.fx.burst(100+520*ctx.progress/ctx.goal,196,"#ff884b",24);
          }
          if (siege) {
            shielded = false;
            ctx.sfx("shatter", { pan: (i - 1) * 0.7, vol: 0.53 });
          }
          rejected = 1.36;
        }
      }
      const launch = () => (charged ? turn() : release(rail));
      spawn();
      return {
        update(dt) {
          if (ctx.over) return;
          if (prism || lab) rescue = Math.max(0, rescue - dt / ctx.speed);
          if (siege) {
            impact = Math.max(0, impact - dt);
            rescue = Math.max(0, rescue - dt / ctx.speed);
            if (freeze > 0) { freeze = Math.max(0, freeze - dt / ctx.speed); return; }
            if (convoy && !special) {
              const step = dt / ctx.speed;
              crossingTime += step;
              if (crossingTime >= 0.59 && crossingTime - step < 0.59) {
                ctx.sfx("gate");
                ctx.fx.burst(360, 552, rampart, 52);
              }
              if (crossingTime >= 1.23 && crossingTime - step < 1.23) {
                ctx.sfx("flap");
                ctx.fx.confetti(720);
              }
              if (crossingTime >= victoryTime) ctx.finish(ctx.progress >= ctx.goal && rivalHeight === 9);
              return;
            }
          }
          if (steel) {
            rivet=Math.max(0,rivet-dt);
            if (freeze>0) {freeze=Math.max(0,freeze-dt/ctx.speed);return;}
            if (convoy && !special) {
              crossingTime+=dt/ctx.speed;
              if (crossingTime>=0.98 && crossingTime-dt/ctx.speed<0.98) {
                ctx.fx.burst(510,389,girder,50);
                ctx.sfx(guardian?"swoop":"bell");
              }
              if(crossingTime>=crossingLength) ctx.finish(ctx.progress>=ctx.goal && deck>=spans);
              return;
            }
          }
          if (rejected) {
            rejected = Math.max(0, rejected - dt / ctx.speed);
            if (!rejected) load();
            return;
          }
          discharge = Math.max(0, discharge - dt * 2);
          glow = Math.max(0, glow - dt);
          {
            if (siege && bolt > 0 && bolt <= dt) {
              // Two supply caches in the tower. Only a matching blast can reach them.
              if (!special && ctx.lives < 3 && ((wallShown < 3 && rivalHeight >= 3) || (wallShown < 6 && rivalHeight >= 6))) {
                ctx.lives++;
                rescue = 1;
                ctx.sfx("power", { vol: 0.54, pan: -0.52 });
                ctx.fx.burst(95, 440, "#ff96bc", 18);
              }
              wallShown = rivalHeight;
              freeze = 0.058;
              impact = 0.28;
              ctx.sfx(level === 5 ? "glass" : "stone", { pan: -0.65, vol: 0.55 });
              ctx.fx.burst(93, 643 - (9 - rivalHeight) * 25, rampart, 32);
            }
            bolt = Math.max(0, bolt - dt);
            parry = Math.max(0, parry - dt);
            pulse = Math.max(0, pulse - dt);
            flash = Math.max(0, flash - dt);
            hammer = Math.max(0, hammer - dt);
            if (convoy > 0) {
              if (core && convoy > 1 && convoy - dt <= 1) {
                ctx.sfx("cheer", { vol: 0.65 });
                ctx.fx.burst(360, 500, vitals, 52);
              }
              if (coronation && convoy > 1 && convoy - dt <= 1) {
                ctx.sfx("bell");
                ctx.fx.burst(360, 465, "#ffde74", 54);
              }
              if ((convoy -= dt) <= 0) ctx.finish(ctx.progress >= ctx.goal);
              return;
            }
          }
          if (!charged) return;
          if (reverseFor > 0) reverseFor = Math.max(0, reverseFor - dt);
          jam -= dt;
          slow -= dt;
          if (v.id === "columnas") {
            roundTime -= dt * ctx.calm;
            if (roundTime <= 0) {
              if (special) {
                ctx.finish(score >= 2000 && ctx.progress >= ctx.goal);
                return;
              }
              roundTime = 120;
            }
          }
          if (phase === "pop") {
            popT -= dt;
            if (popT > 0) return;
            const m = Array.from({ length: R }, (_, r) => Array.from({ length: C }, (_, c) => !!grid[r][c]?.pop));
            if (m.some((row) => row.some(Boolean))) {
              if (special && v.id === "columnas") {
                let thaw = 0;
                for (let y = 0; y < R; y++)
                  for (let x = 0; x < C; x++) {
                    const a = grid[y][x];
                    if (a?.ice && (m[y]?.[x - 1] || m[y]?.[x + 1] || m[y - 1]?.[x] || m[y + 1]?.[x])) {
                      a.ice = false;
                      thaw++;
                      ctx.fx.burst(BX + (x + 0.5) * cs, BY + (y + 0.5) * cs, "#92ffff", 14);
                    }
                  }
                if (thaw) ctx.fx.popup(360, 430, "❄ ×" + thaw, "#92ffff");
              }
              if (v.linked)
                for (let r = 0; r < R; r++)
                  for (let x = 0; x < C; x++) {
                    const a = grid[r][x];
                    if (a?.armor && m[r][x]) {
                      a.armor--;
                      a.pop = false;
                      m[r][x] = false;
                    }
                  }
              removeMarked(v, grid, m);
              settle(v, grid);
            }
            if (lab) infection = countVirus();
            afterPop();
            return;
          }
          if (phase === "place" && piece) {
            if (dropping) {
              dropping = Math.max(0, dropping - dt * (steel ? 5 : 3.5));
              piece.r = Math.round(origin + (landing - origin) * (1 - dropping) ** 2);
              if (!dropping) lock();
              return;
            }
            fallT += dt * ctx.calm * (1.1 + rank * 0.25 + Math.min(1, clears * 0.08)) * (slow > 0 ? 0.55 : 1);
            while (fallT >= 1 && piece) {
              fallT -= 1;
              if (fits(grid, piece.cells, piece.c, piece.r + 1, C, R)) piece.r++;
              else {
                lock();
                return;
              }
            }
          }
        },
        draw(g) {
          if (steel) {
            if (!scene(g, crossing)) scenery(g, ctx.t);
          } else if (lab) {
            if (!scene(g, wardLand)) scenery(g, ctx.t);
          } else if (siege) {
            if (!scene(g, citadel)) scenery(g, ctx.t);
            if (convoy && !special) { flight(g); return; }
          } else if (!prism || !scene(g, prismLand)) scenery(g, ctx.t);
          if (steel && convoy && !special) { crossingFinale(g); return; }
          if (painted() && !siege) { g.fillStyle = "#0a10288c"; for (const [x, w, h] of [[34, 116, lab ? 480 : 260], [548, 144, 470]]) { rr(g, x, 226, w, h, 22); g.fill(); } }
          if (steel) bridge(g);
          if (prism && !coronation) grotto(g);
          if (lab) {
            monitor(g);
            if (rescue) art(g, puzzleArt.heart, 92, 576, 68);
          }
          if (siege) fortress(g);
          g.save();
          g.fillStyle = "rgba(10,16,40,.72)";
          rr(g, BX - 8, BY - 8, C * cs + 16, R * cs + 16, 14);
          g.fill();
          g.strokeStyle = "rgba(255,255,255,.12)";
          g.lineWidth = 1;
          for (let r = 0; r <= R; r++) {
            g.beginPath();
            g.moveTo(BX, BY + r * cs);
            g.lineTo(BX + C * cs, BY + r * cs);
            g.stroke();
          }
          for (let c = 0; c <= C; c++) {
            g.beginPath();
            g.moveTo(BX + c * cs, BY);
            g.lineTo(BX + c * cs, BY + R * cs);
            g.stroke();
          }
          g.restore();
          for (let r = 0; r < R; r++)
            for (let c = 0; c < C; c++) {
              const a = grid[r][c];
              if (a) {
                const alpha = special && v.rowShift && rowsCleared >= 10 && a.pid && pid - a.pid > 5 ? 0.36 : 1;
                drawCell(
                  g,
                  v,
                  a,
                  BX + c * cs,
                  BY + boardRow(r) * cs,
                  cs,
                  a.pop ? 0.4 + 0.4 * Math.sin(ctx.t * (14)) : alpha,
                  half(r, c),
                );
                if (a.ice) {
                  g.fillStyle = "#b8ffff99";
                  g.fillRect(BX + c * cs, BY + r * cs, cs, cs);
                  g.strokeStyle = "#e3ffff";
                  g.lineWidth = 3;
                  g.strokeRect(BX + c * cs + 2, BY + r * cs + 2, cs - 4, cs - 4);
                }
                if (lab && a.armor) {
                  g.strokeStyle = "#aff6ff";
                  g.lineWidth = 3;
                  g.beginPath();
                  g.arc(BX + (c + 0.5) * cs, BY + (boardRow(r) + 0.5) * cs, 20, 0, Math.PI * 2);
                  g.stroke();
                } else if (a.fuse || a.armor || (a.kind === "junk" && a.pid))
                  txt(
                    g,
                    a.armor ? "◆" + a.armor : String((a.fuse ?? a.pid ?? pid) - pid),
                    BX + (c + 0.5) * cs,
                    BY + (boardRow(r) + 0.5) * cs,
                    { size: 17, color: "#fff", stroke: "#152341", sw: 4 },
                  );
              }
            }
          if (steel) {
            if (hammer > 0) {
              g.fillStyle = girder;
              g.globalAlpha = hammer;
              g.fillRect(BX, BY + blastRow * cs, C * cs, cs);
              g.globalAlpha = 1;
            }
            if (flash > 0) {
              g.globalAlpha = flash;
              g.fillStyle = "#fff";
              g.fillRect(100, 198, 520, 24);
              g.globalAlpha = 1;
            }
          }
          if (prism && glow > 0) rays(g, rayX, rayY, rayDir, rayReach, rayColor, Math.min(1, glow * 3));
          if (piece && phase === "place") {
            const gr = dropRow(piece);
            for (const q of piece.cells) {
              const x = BX + (piece.c + q.dc) * cs,
                y = BY + boardRow(gr + q.dr) * cs;
              drawCell(g, v, q.cell, x, y, cs, steel ? 0.42 : 0.59, halfOf(piece, piece.cells.indexOf(q)));
              if (siege) {
                g.strokeStyle = GEM[q.cell.k];
                g.lineWidth = 3;
                g.strokeRect(x + 2, y + 2, cs - 4, cs - 4);
                if (q.cell.kind === "crash" || q === piece.cells[1]) {
                  for (let i = 0; i < 4; i++) {
                    const row = gr + q.dr + dy[i],
                      col = piece.c + q.dc + dx[i],
                      a = grid[row]?.[col];
                    if ((a?.kind === "gem" || a?.kind === "crash") && a.k === q.cell.k) {
                      g.strokeStyle = "#fff";
                      g.beginPath();
                      g.arc(BX + (col + 0.5) * cs, BY + (row + 0.5) * cs, 19 + Math.sin(ctx.t * 9) * 3, 0, 6.29);
                      g.stroke();
                    }
                  }
                }
              }
              if (lab) {
                g.lineWidth = 3;
                g.strokeStyle = v.colors[q.cell.k];
                rr(g, x + 1, y + 1, cs - 2, cs - 2, 12);
                g.stroke();
                for (let j = 0; j < (serum ? 6 : 4); j++) {
                  const col = piece.c + q.dc + (j < 4 ? dx[j] : j === 4 ? -1 : 1),
                    row = gr + q.dr + (j < 4 ? dy[j] : 1);
                  if (contact(col, row, q.cell.k)) {
                    g.strokeStyle = vitals;
                    g.beginPath();
                    g.arc(
                      BX + (col + 0.5) * cs,
                      BY + (boardRow(row) + 0.5) * cs,
                      21 + Math.sin(ctx.t * 7) * 3,
                      0,
                      6.29,
                    );
                    g.stroke();
                  }
                }
              }
              if (steel) {
                g.strokeStyle = girder;
                g.lineWidth = 3;
                g.strokeRect(x + 3, y + 3, cs - 6, cs - 6);
                if (dropping) {
                  g.fillStyle = girder + "55";
                  g.fillRect(x + 3, BY + (origin + q.dr) * cs, cs - 6, (piece.r - origin) * cs);
                }
              }
            }
            if (steel && !dropping) {
              // Mark a guaranteed full span at the ghost position. Do not
              // assume a hard drop, a weld or a bonus from the next word.
              const p = piece;
              for (let i = 0; i < p.cells.length; i++) {
                const dr = p.cells[i].dr, r = gr + dr;
                if (r < 0 || p.cells.some((a, j) => j < i && a.dr === dr)) continue;
                if (!grid[r].every((cell, col) => cell || p.cells.some(a => a.dr === dr && p.c + a.dc === col))) continue;
                g.strokeStyle = "#75ffda";
                g.lineWidth = 4;
                g.strokeRect(BX + 2, BY + boardRow(r) * cs + 2, C * cs - 4, cs - 4);
              }
            }
            if (prism) {
              const tip = piece.cells[piece.cells.length - 1],
                y = gr + tip.dr,
                d = refract(piece.c, y, tip.cell.k);
              if (d) rays(g, piece.c, y, d, extensions(piece.c, y, d), tip.cell.k, 0.64 + 0.3 * Math.sin(ctx.t * 7));
              g.strokeStyle = charged ? GEM[tip.cell.k] : "#c3eaff";
              g.lineWidth = 3;
              rr(g, BX + piece.c * cs - 2, BY + (piece.r - 1) * cs - 2, cs + 4, piece.cells.length * cs + 4, 19);
              g.stroke();
            }
            for (const q of piece.cells)
              drawCell(g, v, q.cell, BX + (piece.c + q.dc) * cs, BY + boardRow(piece.r + q.dr) * cs, cs, 1, halfOf(piece, piece.cells.indexOf(q)));
          }
          // Carry the picked object to the live piece. Follow rotations and
          // drops without delaying gravity or intercepting the next gesture.
          if (charged && piece && phase === "place" && rd.target.emoji && ctx.t-loadedAt < .42) {
            const f = (ctx.t-loadedAt)/.42, head = piece.cells[0];
            const x = BX+(piece.c+head.dc+.5)*cs, y = BY+(boardRow(piece.r+head.dr)+.5)*cs;
            const u = port(rail)+(x-port(rail))*f;
            const h = 782+(y-782)*f;
            paintObject(g, rd.target.emoji, "socket", u, h, 100*(1-f)+cs*f, ctx.t, false);
          }
          const nx = 619;
          if (steel) {
            if(!rejected) art(g,kit!.hammer,93,555+12*Math.sin(ctx.t*6)*rivet,78+30*rivet,{rot:-rivet});
            if(braced) art(g,surface,93,631,35);
            txt(g, "✦ " + score, 618, 590, { size: 26, color: girder });
            txt(g, special ? "▰ " + rowsCleared : Math.min(deck,spans) + "/" + spans, 618, 650, { size: 26, color: "#fff" });
            if (!pid && !special) txt(g, "≡ 40", 627, 505, { size: 26, color: "#a9bcd1" });
          } else if (prism) {
            txt(g, "✦ " + score, 610, 620, { size: 28, color: "#fff" });
            if (special) txt(g, "◷ " + Math.ceil(roundTime), 620, 500, { size: 26, color: "#ffe39b" });
            else drawCell(g, v, { k: Math.floor((120 - roundTime) / 20) % 5 }, 596, 482, 46);
            if (matched) txt(g, "×" + combo, 620, 680, { size: 27, color: "#ffe796" });
          } else if (lab) {
            if (special) txt(g, "∞", 625, 503, { size: 35, color: vitals });
            drawCell(g, v, { k: 0, kind: "virus" }, 550, 577, 44);
            txt(g, "× " + infection, 640, 598, { size: 36, color: "#fff" });
            txt(g, "✦ " + score, 618, 671, { size: 28, color: vitals });
          }
          txt(g, "▼", nx, 245, { size: 20, color: "#fff", stroke: "#192343", sw: 4 });
          if (siege) {
            // The partner of a charged drop is always armed too.
            for (const q of nextP.cells) {
              const armed = q.dr === 1 && charged && (pid % 2 === 0 || ctx.progress >= ctx.goal);
              armedPreview.k = q.cell.k;
              drawCell(g, v, armed ? armedPreview : q.cell, 596, 292 + q.dr * 52, 50);
            }
          } else if (lab) {
            for (const q of nextP.cells) drawCell(g, v, q.cell, 570 + q.dc * 48, 314, 48, 1, halfOf(nextP, nextP.cells.indexOf(q)));
          } else if (prism) {
            for (const q of nextP.cells) drawCell(g, v, q.cell, 593, 322 + q.dr * 47, 47);
          } else
            for (let i = 0; i < 3; i++) {
              const p = i === 0 ? nextP : queue[i - 1];
              for (const q of p.cells) drawCell(g, v, q.cell, nx - 15 + q.dc * 18, 276 + i * 63 + q.dr * 18, 18);
            }
          txt(g, noHold() ? "×" : "⇄", 93, 274, { size: 38, color: (steel || siege) && swapped ? "#596986" : "#fff" });
          if (hold) for (const q of hold.cells) drawCell(g, v, q.cell, 74 + q.dc * 21, 310 + q.dr * 21, 21);
          if (v.linked) {
            txt(g, special ? (inverted ? "↑ " + Math.ceil(reverseFor) : "∞") : "◒ " + (ctx.goal * 3 + extraDoses - pid), 95, 430, {
              size: 29,
              color: "#fff",
              stroke: "#112245",
              sw: 4,
            });
            for (let r = 0; r < R; r++)
              for (let c = 0; c < C; c++) {
                const a = grid[r][c];
                if (a)
                  txt(g, "●▲■"[a.k], BX + (c + 0.5) * cs, BY + (boardRow(r) + 0.52) * cs, {
                    size: 14,
                    color: "#fff",
                    stroke: "#162038",
                    sw: 3,
                  });
              }
          }
          if (v.rowShift && !pid && !special) {
            art(g,kit!.hammer,91,437,56);
          }
          if (v.rowShift && pid >= ctx.goal * 2 && !clears)
            txt(g, "▰ 1", 95, 430, { size: 30, color: "#fff", stroke: "#112245", sw: 4 });
          if (lab && convoy && core) {
            const t = 1 - convoy / 1.6;
            art(g, strain, 360, 470 - 340 * t, 189 * (1 - t));
            art(g, puzzleArt.heart, 360, 500, 80 + 180 * Math.sin(t * Math.PI * 0.8));
            return;
          }
          if (coronation) { grotto(g); return; }
          if (v.id === "columnas") txt(g, "↺", 92, 447, { size: 58, color: "#fff", stroke: "#122341", sw: 5 });
          if (siege) shot(g);
          if (steel && rejected) {
            art(g,kit!.screw,92,530+100*(1-rejected/1.36),75,{rot:rejected*6});
          }
          if (!charged && phase === "place") {
            for (let i = 0; i < 3; i++) {
              const w = rd.options[(i + 3 - railShift) % 3],
                x = port(i);
              // Feeders match the machine: steel girders, gems, capsules, prisms.
              const tint = i === rail && railFocus ? "#ffe6a1" : steel ? "#ffc159" : siege ? "#ed8bff" : lab ? "#55ffd5" : "#80ceff";
              g.lineWidth = 8;
              g.strokeStyle = "#102039";
              g.beginPath();
              if (steel) { g.moveTo(x-59,816); g.lineTo(x-59,836); g.lineTo(x+59,836); g.lineTo(x+59,816); }
              else if (lab) g.arc(x,782,57,.1,Math.PI-.1);
              else {
                g.moveTo(x-59,810); g.lineTo(x-32,835);
                if (siege) g.lineTo(x,846);
                g.lineTo(x+32,835); g.lineTo(x+59,810);
              }
              g.stroke(); g.strokeStyle = tint; g.lineWidth = 4; g.stroke();
              ctx.item(g, w, w.emoji ? "w2p" : "w2e", x, 782, 108, rowCard(ports, (ctx.hintOn || rejected > 0) && w === rd.target));
              if (i === rail && railFocus && !rejected) txt(g, "▼", x, 707, { size: 28, color: "#ffee87", stroke: "#092034", sw: 6 });
            }
          } else if (siege && piece) {
            const k = piece.cells[1].cell.k;
            drawCell(g, v, { kind: "crash", k }, 226, 742, 56);
            drawCell(g, v, { kind: "gem", k }, 285, 742, 56);
            txt(g, "→", 380, 770, { size: 40, color: rampart });
            txt(g, "✹", 453, 770, { size: 65, color: GEM[k] });
          } else if (lab && piece) {
            if (!dropping && phase === "place") {
              let left = false, right = false;
              const hit = treatment(piece, piece.c);
              if (!hit) for (let col = 0; col < C; col++) {
                if (col === piece.c || !treatment(piece, col)) continue;
                if (col < piece.c) left = true;
                else right = true;
              }
              const signal = hit ? "⇓" : left && right ? "↔" : left ? "⇐" : right ? "⇒" : "↻";
              txt(g, signal, 360, 776, { size: 54, color: hit ? "#79ffbc" : "#ffdd72", stroke: "#0a1832", sw: 6 });
            }
            for (let i = 0; i < 2; i++) {
              const k = piece.cells[i].cell.k;
              drawCell(g, v, { k }, 165 + i * 266, 746, 52);
              txt(g, "→", 240 + i * 266, 772, { size: 31, color: vitals });
              drawCell(g, v, { k, kind: "virus" }, 265 + i * 266, 746, 52);
            }
          } else if (prism && piece) {
            const tip = piece.cells[piece.cells.length - 1];
            const d = refract(piece.c, dropRow(piece) + tip.dr, tip.cell.k);
            // Mirror the actual landing pattern on the rail.
            if (!d) {
              txt(g, "←  ↻  →", 360, 773, { size: 43, color: "#ffec94", stroke: "#122341", sw: 5 });
            } else {
              const long = extensions(piece.c, dropRow(piece) + tip.dr, d);
              drawCell(g, v, tip.cell, 338, 712, 44);
              for (let dir = -1; dir <= 1; dir++) {
                const bit = 1 << (dir + 1);
                if (d & bit) for (let j = 1; j <= (long & bit ? 3 : 2); j++)
                  drawCell(g, v, tip.cell, 338 + dir * j * 48, 712 + j * 39, 44);
              }
            }
          } else if (steel) {
            for (let i = 0; i < 3; i++)
              txt(g, "⌄", 360, 731 + i * 28 + Math.sin(ctx.t * 7) * 7, { size: 45, color: girder });
          } else
            txt(g, jam > 0 ? "↻  " + Math.ceil(jam) : inverted ? "↑" : "↻   ↓", 360, 773, {
              size: 38,
              color: "#66ffe3",
            });
        },
        down(p) {
          if (ctx.over || rejected) return;
          if (!piece || dropping) return;
          if (v.rowShift && !pid && p.x < 170 && p.y >= 385 && p.y < 485) {
            mine();
            return;
          }
          if (steel && pid === 0 && p.x > 551 && p.y >= 460 && p.y < 538) {
            challenge();
            return;
          }
          if (p.x < 165 && p.y < 373) {
            swap();
            return;
          }
          if (!charged && p.y >= BY && p.y < 700 && p.x >= BX && p.x < BX + C * cs) {
            startX = p.x;
            dragged = false;
            return;
          }
          if (prism && !charged && p.x < 160 && p.y >= 380 && p.y < 510) {
            for (let i = 1; i < piece.cells.length; i++) turn(i > 1);
            return;
          }
          if (!charged) {
            if (p.y >= 710 && p.y <= 858) for (let i = 0; i < 3; i++) if (Math.abs(p.x - port(i)) <= 70) release(i);
            return;
          }
          if (v.id === "columnas" && p.x < 160 && p.y >= 380 && p.y < 510) {
            for (let j = 1; j < piece.cells.length; j++) turn(j > 1);
            return;
          }
          if (p.x < 165 && p.y < 373) {
            swap();
            return;
          }
          if (phase === "place" && !dropping) {
            startX = p.x;
            dragged = false;
          }
        },
        move(p) {
          if (phase !== "place" || !piece || startX < 0) return;
          if (Math.abs(p.x - startX) > 14) dragged = true;
          if (dragged) {
            const mean = piece.cells.reduce((a, q) => a + q.dc, 0) / piece.cells.length;
            const want = Math.round((p.x - BX) / cs - 0.5 - mean);
            const from = piece.c;
            while (piece.c < want && fits(grid, piece.cells, piece.c + 1, piece.r, C, R)) piece.c++;
            while (piece.c > want && fits(grid, piece.cells, piece.c - 1, piece.r, C, R)) piece.c--;
            if (piece.c !== from) slide();
          }
        },
        cancel() { startX = -1; dragged = false; },
        up() {
          if (phase !== "place" || startX < 0) return;
          startX = -1;
          if (dragged) {
            if (charged) hardDrop();
          } else turn();
          dragged = false;
        },
        dir(d) {
          if (!charged) {
            if (rejected) return;
            if (d === "up") return turn();
            railFocus = true;
            if (d === "left" || d === "right") rail = Math.max(0, Math.min(2, rail + (d === "left" ? -1 : 1)));
            else release(rail);
            return;
          }
          if (d === "up") turn();
          else if (d === "left") move(-1);
          else if (d === "right") move(1);
          else if (d === "down") hardDrop();
        },
        act: launch,
        dbg: () => ({
          phase,
          target: rd.target.es,
          pid,
          charged,
          rail, railShift, deck, spans, braced, convoy, lights, resonance, rejected, ward, infection, core, barrier, shell, serum,
          age: ctx.t - called,
          jam,
          dropping,
          rivalHeight,
          clears,
          plan: () => (piece ? bestMove() : null),
          piece: piece && { c: piece.c, r: piece.r },
          filled: grid.flat().filter(Boolean).length,
        }),
        solve() {
          if (piece && !dropping && !charged) {
            if (ctx.t - called >= 4) release((rd.options.indexOf(rd.target) + railShift) % 3);
            return;
          }
          if (phase === "place" && piece && !dropping) {
            if (jam > 0) return;
            const m = bestMove();
            for (let i = 0; i < m.rot; i++) {
              piece = rotCells(piece!);
              if (siege && !piece.r && piece.cells[1].dr < 0) piece.r++;
            }
            piece!.c = m.c;
            hardDrop();
          }
          return undefined;
        },
      };
    },
  });
}

const [bloques, columnas, pildoras, gemas] = VARIANTS.map(puzzle);
export { bloques, columnas, pildoras, gemas };
