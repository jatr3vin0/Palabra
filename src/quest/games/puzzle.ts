import { prism } from "./columnas";
import { crystalDuel } from "./crystalDuel";
import { clinic } from "./clinic";
import { horizon } from "./horizons";
import { setPiece } from "./scenery";
// Continuous falling pieces. Matching a side battery grants power while gravity stays live.
import { stageIndex, mission, tier, onSurge } from "./review";
import { card, lin, rr, txt } from "../draw";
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
      const n = 4 + stageIndex(ctx);
      const C = g[0].length,
        R = g.length;
      let tries = 0,
        placed = 0;
      while (placed < n && tries++ < 400) {
        const c = ri(C),
          r = R - 1 - ri(3 + stageIndex(ctx)%4);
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
            return x && x.kind === "gem" && x.k === a.k;
          });
          if (!near) continue;
          any = true;
          const st: Array<[number, number]> = [[r, c]];
          out[r][c] = true;
          while (st.length) {
            const [y, x] = st.pop()!;
            for (const [dc, dr] of N4) {
              const q = g[y + dr]?.[x + dc];
              if (q && q.k === a.k && q.kind === "gem" && !out[y + dr][x + dc]) {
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
        if (!a) continue;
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
function drawCell(g: CanvasRenderingContext2D, v: Variant, a: Cell, x: number, y: number, s: number, alpha = 1) {
  let atlas = tiles.get(v);
  if (!atlas) {
    atlas = new Map();
    tiles.set(v, atlas);
  }
  const kind = a.kind === "virus" ? 1 : a.kind === "crash" ? 2 : a.kind === "junk" ? 3 : 0;
  const key = s * 1024 + kind * 32 + a.k;
  let image = atlas.get(key);
  if (!image) {
    image = document.createElement("canvas");
    image.width = image.height = 2 * s;
    const brush = image.getContext("2d")!;
    brush.scale(2, 2);
    stamp(brush, v, a, 0, 0, s);
    atlas.set(key, image);
  }
  const prev = g.globalAlpha;
  g.globalAlpha = alpha;
  g.drawImage(image, 0, 0, 2 * s, 2 * s, x, y, s, s);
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
  } else if (v.id === "gemas" || v.id === "columnas") {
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
      if (v.id === "pildoras") return clinic(ctx);
      if (v.id === "gemas") return crystalDuel(ctx);
      if (v.id === "columnas") return prism(ctx);
      const scenery = setPiece(v.id as "bloques" | "columnas" | "pildoras" | "gemas");
      ctx.manualEnd = true;
      const stage = stageIndex(ctx), rank = tier(ctx);
      const { C, R, cs } = v;
      const BX = Math.round((720 - C * cs) / 2),
        BY = 238;
      const grid = mkGrid(C, R);
      const controls = ["◀", "↻", "▶", "▼"];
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
      let spare: Piece | null = null,
        blaze = 0,
        impactRows = 0;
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
      const rival = mkGrid(5, 9);
      let pressure = 0,
        rivalHeight = 0,
        wind = true;
      const names = ["rojo", "amarillo", "azul", "verde", "morado"];
      const modeName = v.rowShift ? "40 filas" : v.linked ? "epidemia" : v.id === "columnas" ? "120 s" : "torneo";
      let dig = false,
        marathon = false,
        raceClock = 360,
        rotations = 0,
        tunnel = false;
      const noHold = () => special && v.rowShift && !dig && rowsCleared >= 20 && rowsCleared < 30;
      let splitDose = false,
        strain = 0,
        antibodies = 0;
      let inverted = false,
        reverseFor = 0;
      const boardRow = (r: number) => (inverted ? R - 1 - r : r);
      let rainbow = -1,
        blastColumn = false;
      let cycles = 0,
        tide = 0,
        saveJewel = true;
      let declared = -1,
        rally = 0,
        invasion = 0;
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
        for (const row of grid) row.fill(null);
        for (let r = R - 4; r < R; r++)
          for (let x = 0; x < C; x++)
            if (x !== (rank ? (C + 2 * r) % C : C - 2)) grid[r][x] = { k: rank === 1 ? 1 : 6, kind: "junk" };
        if (rank >= 2) for (let x = 0; x < C; x += 2) grid[R - 5][x] = { k: 5, kind: "junk" };
        ctx.sfx("tick");
      }
      function challenge() {
        if (pid || special) return;
        special = true;
        ctx.sfx("win");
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
          if (special && v.id === "gemas" && pid % 9 === 4) {
            p.cells.push({ dc: -1, dr: 0, cell: { kind: "gem", k: p.cells[0].cell.k } });
          }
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
      nextP = generate();
      const queue = v.rowShift ? [generate(), generate(), generate(), generate()] : [generate(), generate()];
      const take = () => {
        const p = nextP;
        nextP = queue.shift()!;
        queue.push(generate());
        return p;
      };
      const swap = (secondary = false) => {
        if (noHold() || !piece || dropping || swapped) return;
        const stored = secondary ? spare : hold;
        const p = stored ?? nextP;
        if (!fits(grid, p.cells, p.c, p.r, C, R)) return;
        if (!stored) take();
        const carried = { ...piece, c: Math.floor(C / 2) - 1, r: Math.max(0, ...piece.cells.map((a) => -a.dr)) };
        if (secondary) {
          spare = carried;
          slow = 0;
          ctx.fx.popup(360, 490, "mochila", "#ffcd39");
        } else hold = carried;
        piece = p;
        swapped = true;
        fallT = 0;
        ctx.sfx("flip");
      };
      const port = (i: number) => (i ? 626 : 94);
      const spawn = () => {
        if (ctx.over) return;
        if (
          !special &&
          pid >= ctx.goal * 2 &&
          (v.linked
            ? !grid.some((row) => row.some((c) => c?.kind === "virus"))
            : v.id === "gemas"
              ? rivalHeight === 9
              : clears > 0)
        ) {
          ctx.finish(true);
          return;
        }
        if (special) {
          if (
            v.rowShift &&
            !marathon &&
            (dig ? !grid.some((row) => row.some((a) => a?.kind === "junk")) : rowsCleared >= 40)
          ) {
            ctx.finish(true);
            return;
          }
          if (v.linked && !grid.some((row) => row.some((a) => a?.kind === "virus"))) {
            if (++patient > 3) {
              ctx.finish(true);
              return;
            }
            for (const row of grid) row.fill(null);
            if (patient === 3) {
              reverseFor = 17;
              ctx.fx.popup(360, 410, "¡al revés! ↑", "#b3ffff");
            }
            v.seed?.(grid, ctx);
            const chief = grid.flat().find((c) => c?.kind === "virus");
            if (chief) chief.armor = patient;
            ctx.fx.confetti(720);
            ctx.extraCoins += 4;
          }
          if (v.id === "gemas" && rivalHeight >= 9) {
            if (++enemy > 3) {
              ctx.finish(true);
              return;
            }
            for (const row of rival) row.fill(null);
            rivalHeight = pressure = 0;
            wind = true;
            ctx.fx.confetti(720);
          }
        }
        if (!pid || (charged && pid % 2 === 0 && ctx.progress < ctx.goal)) {
          rd = ctx.round(2);
          charged = false;
        }
        declared = -1;
        swapped = false;
        spin = false;
        chainDepth = 0;
        start();
      };
      v.seed?.(grid, ctx);
      if (v.id === "bloques")
        for (let i = 0; i <= rank; i++)
          for (let x = 0; x < C; x++) if ((x + stage * 3 + (stage%2?1:2) * i) % C > 1) grid[R - 1 - i][x] = { k: (i + x) % v.colors.length };
      if (v.id === "columnas")
        for (let x = 0; x < C; x++)
          for (let i = 0; i < 1 + ((x * (stage%3+1) + stage) % (rank + 2 + stage%2)); i++)
            grid[R - i - 1][x] = { kind: "gem", k: (x * 2 + i) % 5 };
      if (v.id === "gemas")
        for (let i = 0; i <= rank; i++)
          for (let x = 0; x < C; x++) grid[R - i - 1][x] = { kind: "gem", k: (i + Math.floor((x + stage%2) / (stage%3===2?3:2)) + stage) % 4 };
      function sweep() {
        pending = false;
        if (v.id === "gemas") {
          const counts = [0, 0, 0, 0];
          for (const row of grid) for (const a of row) if (a) counts[a.k]++;
          const k = counts.indexOf(Math.max(...counts));
          for (const row of grid) for (let x = 0; x < C; x++) if (row[x]?.k === k) row[x] = null;
        }
        if (v.id === "pildoras") {
          cure: for (const row of grid)
            for (let x = 0; x < C; x++)
              if (row[x]?.kind === "virus") {
                row[x] = null;
                break cure;
              }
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
          ctx.fx.popup(360, 470, inverted ? "↑ arriba" : "↓ abajo", "#cbffff");
        }
        splitDose = false;
        blastColumn = false;
        cycles = rotations = 0;
        tunnel = false;
        const p = take();
        if (rainbow >= 0) {
          p.cells[p.cells.length - 1].cell.k = rainbow;
          rainbow = -1;
        }
        piece = p;
        if (v.id === "columnas" && saveJewel && !fits(grid, p.cells, p.c, p.r, C, R)) {
          saveJewel = false;
          slow = 5;
          for (let r = 0; r < 4; r++) grid[r].fill(null);
          settle(v, grid);
          ctx.fx.popup(360, 420, "¡rescate!", "#95ffe1");
          ctx.fx.burst(360, 355, "#59fff0", 45);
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
        if (pid % 6 === 0 && charged && !v.rowShift) pending = true;
        for (const q of p.cells) {
          const y = p.r + q.dr,
            x = p.c + q.dc;
          if (y >= 0 && y < R && x >= 0 && x < C)
            grid[y][x] = { ...q.cell, pid: splitDose ? undefined : pid, family: charged ? rd.target.cat : undefined };
        }
        if (v.linked) {
          if (impactRows >= 5)
            for (const q of p.cells) {
              const y = p.r + q.dr + 1,
                x = p.c + q.dc,
                virus = grid[y]?.[x];
              if (virus?.kind === "virus" && virus.k === q.cell.k && !virus.armor) {
                grid[y][x] = null;
                score += 450;
                ctx.fx.burst(BX + x * cs, BY + boardRow(y) * cs, "#77fcff", 28);
                ctx.fx.popup(360, 443, "¡aplastado!", "#98fcff");
              }
            }
          if (special && pid % 3 === 0) {
            moving: for (let y = R - 1; y > 3; y--)
              for (let x = 0; x < C; x++) {
                const a = grid[y][x];
                if (a?.kind !== "virus" || a.armor) continue;
                const nx = (x + 1) % C;
                if (a.k === 0 && !grid[y][nx]) {
                  grid[y][nx] = a;
                  grid[y][x] = null;
                  break moving;
                }
                if (a.k === 1 && pid % 6 === 0 && !grid[y][nx]) {
                  grid[y][nx] = { ...a };
                  break moving;
                }
                if (a.k === 2) {
                  a.armor = 1;
                  break moving;
                }
              }
          }
          settle(v, grid);
        }
        if (v.rowShift && impactRows >= 7) {
          ctx.fx.burst(BX + (p.c + 0.5) * cs, BY + p.r * cs, "#ffab42", 34);
          score += impactRows * 10;
          if (charged && dig) pending = true;
        }
        if (v.rowShift && tunnel) {
          for (let y = R - 1; y >= 0; y--)
            if (grid[y].some((a) => a?.kind === "junk")) {
              grid[y].fill(null);
              settle(v, grid);
              ctx.fx.popup(360, 460, "¡vuelta!", "#ffdf72");
              break;
            }
        }
        if (dig && rank === 1 && grid[R - 1].some((a) => a?.kind === "junk")) {
          const row = grid[R - 1];
          row.unshift(row.pop()!);
        }
        if (marathon && pid % 8 === 0) {
          if (!charged && !grid[0].some(Boolean)) {
            grid.shift();
            grid.push(Array.from({ length: C }, (_, i) => (i === pid % C ? null : { kind: "junk" as const, k: 6 })));
            ctx.fx.popup(360, 544, "¡muro!", "#ff9a58");
          } else if (charged) {
            score += 500;
            ctx.fx.popup(360, 507, "¡bloqueado!", "#62fafa");
          }
        }
        impactRows = 0;
        if (v.id === "columnas" && blastColumn) {
          for (let y = 0; y < R; y++)
            if (grid[y][p.c]) {
              grid[y][p.c] = null;
              ctx.fx.burst(BX + (p.c + 0.5) * cs, BY + (y + 0.5) * cs, "#ff9a32", 12);
            }
          score += 250;
          ctx.sfx("pop");
        }
        if (special && v.id === "columnas") {
          for (let r = 0; r < R; r++)
            for (let x = 0; x < C; x++) {
              const a = grid[r][x];
              if (a?.fuse && a.fuse <= pid) {
                grid[r].fill(null);
                ctx.sfx("pop");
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
              break;
            }
        }
        if (v.id === "gemas") {
          if (special && p.cells[0].cell.armor) {
            const color = declared >= 0 ? declared : p.cells[0].cell.k;
            if (declared >= 0) {
              const total = [0, 0, 0, 0];
              for (const row of rival) for (const a of row) if (a) total[a.k]++;
              if (total[color] > 0 && total[color] === Math.max(...total)) {
                pressure = 0;
                invasion = 4;
                attackMeter += 2;
                ctx.extraCoins += 3;
                ctx.sfx("win");
              }
            }
            for (const row of grid) for (let x = 0; x < C; x++) if (row[x]?.k === color) row[x] = null;
            settle(v, grid);
            ctx.fx.popup(360, 500, names[color], "#aaffff");
          }
          if (pid % 3 === 0 && rivalHeight < 9) {
            rival[8 - rivalHeight++] = Array.from({ length: 5 }, () => ({ kind: "gem", k: ri(4) }));
          }
          if (invasion <= 0 && ++pressure >= rivalPace() && rivalHeight < 9) {
            pressure = 0;
            if (special && enemy === 3) {
              jam = 3;
              ctx.fx.popup(360, 420, "¡quieto!", "#ffba85");
            }
            for (let i = 0; i <= rank + Number(special && enemy === 1); i++) {
              const col = special && enemy === 1 ? pid % C : (pid + i) % C;
              for (let r = R - 1; r >= 0; r--)
                if (!grid[r][col]) {
                  grid[r][col] = {
                    k: enemy === 2 ? p.cells[0].cell.k : ri(4),
                    kind: "junk",
                    pid: pid + 3 + (enemy === 1 && special ? 2 : 0),
                    armor: special && i === 0 ? 1 : 0,
                  };
                  break;
                }
            }
          }
          for (const row of grid)
            for (const a of row)
              if (a?.kind === "junk" && a.pid! <= pid) {
                a.kind = "gem";
                a.armor = 0;
              }
          if (wind && grid[2].some(Boolean)) {
            wind = false;
            rally = 10;
            slow = 10;
            pending = true;
            ctx.fx.popup(360, 485, "¡ánimo!", "#fc8");
          }
        }
        if (v.id === "columnas" && pid % 5 === 0 && charged) {
          const k = p.cells[0].cell.k;
          for (const row of grid)
            for (let i = 0; i < C; i++)
              if (row[i]?.k === k) {
                row[i] = null;
                score += 100;
              }
          settle(v, grid);
          ctx.fx.popup(360, 455, "¡prisma!", "#ffccff");
          ctx.fx.burst(360, 500, "#c08bff", 48);
          clears++;
        }
        piece = null;
        if (pending) sweep();
        ctx.fx.burst(BX + (p.c + 0.5) * cs, BY + (p.r + 0.5) * cs, "#ffad53", 13);
        phase = "pop";
        popT = 0.55;
        ctx.sfx("tick");
      };
      const hardDrop = () => {
        if (!piece || phase !== "place") return;
        if (dropping) return;
        origin = piece.r;
        landing = dropRow(piece);
        impactRows = landing - origin;
        dropping = 1;
        startX = -1;
        ctx.sfx("pop");
      };
      const move = (dc: number) => {
        if (!dropping && piece && phase === "place" && fits(grid, piece.cells, piece.c + dc, piece.r, C, R))
          piece.c += dc;
      };
      const turn = () => {
        if (jam > 0 || !piece || dropping || phase !== "place") return;
        const t = rotCells(piece);
        for (const k of [0, -1, 1, -2, 2])
          if (fits(grid, t.cells, t.c + k, t.r, C, R)) {
            if (v.id === "columnas" && ++cycles === 3) {
              blastColumn = true;
              slow = 2;
              ctx.fx.popup(360, 442, "¡giro triple!", "#86ffea");
            }
            if (v.rowShift && !piece.norot && ++rotations === 4) {
              tunnel = true;
              ctx.sfx("win");
              ctx.fx.burst(BX + piece.c * cs, BY + piece.r * cs, "#ffcd3d", 18);
            }
            spin = dropRow(piece) - piece.r <= 1;
            piece = { ...t, c: t.c + k };
            ctx.sfx("flip");
            return;
          }
      };
      const afterPop = () => {
        const m = v.find(grid, C, R);
        if (m) {
          for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (m[r][c] && grid[r][c]) grid[r][c]!.pop = true;
          if (v.id === "gemas") {
            for (let y = 0; y < R; y++)
              for (let x = 0; x < C; x++) {
                const cell = grid[y][x];
                if (!cell || cell.pop) continue;
                if (grid[y - 1]?.[x]?.pop || grid[y + 1]?.[x]?.pop || grid[y][x - 1]?.pop || grid[y][x + 1]?.pop) {
                  if (cell.kind === "junk" && cell.armor) {
                    invasion = 4;
                    ctx.extraCoins++;
                    ctx.fx.popup(360, 500, "¡libre!", "#89ffa4");
                  }
                  if ((cell.kind === "junk" && cell.armor) || rally > 0) m[y][x] = true;
                }
              }
            for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) if (m[y][x] && grid[y][x]) grid[y][x]!.pop = true;
          }
          const rows = m.filter((row) => row.some(Boolean)).length;
          rowsCleared += rows;
          let bonus = 0,
            diagonal = false;
          if (v.id === "columnas") {
            for (let y = 1; y < R - 1; y++)
              for (let x = 1; x < C - 1; x++)
                if (m[y][x]) {
                  const k = grid[y][x]?.k;
                  if (
                    k != null &&
                    ((k === grid[y - 1][x - 1]?.k && k === grid[y + 1][x + 1]?.k) ||
                      (k === grid[y - 1][x + 1]?.k && k === grid[y + 1][x - 1]?.k))
                  ) {
                    diagonal = true;
                    rainbow = k;
                    ctx.fx.burst(BX + x * cs, BY + y * cs, "#cd67ff", 28);
                  }
                }
            if (diagonal) {
              slow = 4;
              ctx.fx.popup(360, 417, "diagonal ×3", "#f1a8ff");
            }
            if (chainDepth === 1 && special) {
              const x = ri(C);
              if (!grid[0][x]) grid[0][x] = { k: ri(5), kind: "gem" };
              ctx.fx.popup(360, 350, "¡lluvia!", "#8ffaff");
            }
            if (chainDepth >= 2) {
              for (const row of grid) row.unshift(row.pop()!);
              ctx.fx.popup(360, 351, "¡derecha!", "#eff87a");
              pending = true;
              tide = 0;
            }
          }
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
          if (v.linked) {
            strain = Math.max(0, strain - 0.4);
            let matched = 0;
            for (const row of m) for (const hit of row) if (hit) matched++;
            if (matched >= 5 || chainDepth > 0) {
              antibodies++;
              ctx.fx.popup(360, 387, "anticuerpos +1", "#a4ffde");
            }
          }
          if (fever >= 3) {
            fever = 0;
            slow = 8;
            ctx.fx.popup(360, 430, "¡fiebre!", "#ffdf71");
          }
          if (bonus) {
            score += bonus;
            ctx.fx.burst(360, 555, "#a3fef6", 24);
          }
          chainDepth++;
          clears++;
          combo++;
          const huge = !!v.rowShift && rows >= 4;
          if (huge) {
            blaze = back ? 12 : 5;
            slow = back ? 0 : 5;
            ctx.fx.popup(360, 371, back ? "¡en llamas!" : "¡cuatro filas!", "#ffd159");
            ctx.extraCoins += back ? 8 : 4;
            ctx.fx.confetti(720);
            ctx.sfx("win");
          }
          if (v.rowShift && combo > 1) {
            slow = 3;
            ctx.fx.burst(360, 640, "#ff7242", 40);
          }
          score +=
            (diagonal ? 3 : 1) *
            rows *
            100 *
            combo *
            (spin ? 2 : 1) *
            (back && huge ? 2 : 1) *
            Math.min(16, 2 ** (chainDepth - 1));
          if (v.id === "gemas") {
            pressure = 0;
            attackMeter += chainDepth + (bonus >= 500 ? 1 : 0);
            if (attackMeter >= 3) {
              pending = true;
              attackMeter = 0;
              invasion = 3;
              ctx.fx.popup(360, 437, "¡tormenta!", "#fff");
            }
            if (chainDepth >= 2 || bonus >= 500) {
              ctx.fx.popup(360, 400, bonus >= 500 ? "¡gigante!" : "¡contraataque!", "#ffed91");
              ctx.fx.burst(98, 465, "#ff8042", 50);
              for (const row of grid) for (const a of row) if (a?.kind === "junk") a.pid = pid;
            }
            for (let i = 0; i < chainDepth + Number(bonus >= 500) && rivalHeight < 9; i++)
              rival[8 - rivalHeight++].fill({ k: 2, kind: "junk" });
            if (rivalHeight === 9 && wind) {
              ctx.fx.confetti(720);
              wind = false;
              score += 1000;
            }
          }
          back = huge;
          ctx.fx.popup(360, 490, spin ? "¡giro!" : huge ? "¡cuatro!" : "cadena ×" + combo, "#faff85");
          ctx.fx.burst(360, 530, "#55ffcf", 32);
          popT = 0.3;
          phase = "pop";
          ctx.sfx("pop");
          return;
        }
        if (v.rowShift && !dig && charged && pid % 5 === 0 && !chainDepth) {
          sweep();
          ctx.fx.popup(360, 630, "−1 fila", "#81ffe3");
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
          ctx.sfx("tick");
        }
        if (v.linked) {
          if (!chainDepth) strain = Math.min(0.5, strain + 0.06);
          if (antibodies > 0) {
            antibodies--;
            sweep();
          }
          if (pid % 4 === 0 && charged) sweep();
          if (!special && pid >= ctx.goal * 3 && grid.some((row) => row.some((c) => c?.kind === "virus"))) {
            ctx.finish(false);
            return;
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
            const s = n * 100 - holes * 18 - height * 1.5 - rough * 2 + (Math.random() - 0.5);
            if (s > best.s) best = { rot, c, s };
          }
          t = rotCells(t);
        }
        return best;
      };

      spawn();
      return {
        update(dt) {
          if (ctx.over) return;
          if (reverseFor > 0) reverseFor = Math.max(0, reverseFor - dt);
          if (v.rowShift && special && !dig && !marathon && (raceClock -= dt) <= 0) {
            ctx.finish(false);
            return;
          }
          blaze -= dt;
          invasion -= dt;
          rally -= dt;
          jam -= dt;
          slow -= dt;
          if (v.id === "columnas") {
            roundTime -= dt;
            tide = (1 + Math.sin(roundTime * 0.54)) * 0.5;
            if (roundTime <= 0) {
              if (special) {
                ctx.finish(score >= 2000);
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
                if (thaw) ctx.fx.popup(360, 430, "hielo → agua ×" + thaw, "#92ffff");
              }
              if (special && v.linked)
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
            afterPop();
            return;
          }
          if (phase === "place" && piece) {
            if (dropping) {
              dropping = Math.max(0, dropping - dt);
              piece.r = Math.round(origin + (landing - origin) * (1 - dropping) ** 2);
              if (!dropping) lock();
              return;
            }
            fallT +=
              dt *
              (blaze > 0 ? 1.3 : 1) *
              (1 + tide * 0.35 + strain) *
              (1.1 + rank * 0.25 + Math.min(1, clears * 0.08)) *
              (slow > 0 ? 0.55 : 1);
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
          scenery(g, ctx.t);
          horizon(g, ctx,.81);
          g.save();
          g.fillStyle = "rgba(10,16,40,.61)";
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
                  a.pop ? 0.4 + 0.4 * Math.sin(ctx.t * 30) : alpha,
                );
                if (
                  v.id === "gemas" &&
                  a.kind === "gem" &&
                  grid[r + 1]?.[c]?.k === a.k &&
                  grid[r][c + 1]?.k === a.k &&
                  grid[r + 1]?.[c + 1]?.k === a.k
                ) {
                  g.strokeStyle = "#ffed85";
                  g.lineWidth = 4;
                  g.strokeRect(BX + c * cs + 1, BY + r * cs + 1, cs * 2 - 2, cs * 2 - 2);
                }
                if (a.ice) {
                  g.fillStyle = "#b8ffff99";
                  g.fillRect(BX + c * cs, BY + r * cs, cs, cs);
                  g.strokeStyle = "#e3ffff";
                  g.lineWidth = 3;
                  g.strokeRect(BX + c * cs + 2, BY + r * cs + 2, cs - 4, cs - 4);
                }
                if (a.fuse || a.armor || (a.kind === "junk" && a.pid))
                  txt(
                    g,
                    a.armor ? "◆" + a.armor : String((a.fuse ?? a.pid ?? pid) - pid),
                    BX + (c + 0.5) * cs,
                    BY + (boardRow(r) + 0.5) * cs,
                    { size: 17, color: "#fff", stroke: "#152341", sw: 4 },
                  );
              }
            }
          if (piece && phase === "place") {
            const gr = dropRow(piece);
            if (v.id === "columnas") {
              for (const q of piece.cells) {
                const y = gr + q.dr,
                  k = q.cell.k;
                if (
                  grid[y]?.[piece.c - 1]?.k === k ||
                  grid[y]?.[piece.c + 1]?.k === k ||
                  grid[y + 1]?.[piece.c]?.k === k
                ) {
                  g.strokeStyle = "#7effda";
                  g.lineWidth = 2;
                  g.strokeRect(BX + piece.c * cs, BY + y * cs, cs, cs);
                }
              }
              if (blastColumn) {
                g.fillStyle = "#ff924550";
                g.fillRect(BX + piece.c * cs, BY, cs, cs * R);
                txt(g, "¡bomba!", 360, 700, { size: 26, color: "#ffd664", stroke: "#523029", sw: 5 });
              }
            }
            for (const q of piece.cells)
              drawCell(g, v, q.cell, BX + (piece.c + q.dc) * cs, BY + boardRow(gr + q.dr) * cs, cs, 0.22);
            for (const q of piece.cells)
              drawCell(g, v, q.cell, BX + (piece.c + q.dc) * cs, BY + boardRow(piece.r + q.dr) * cs, cs);
          }
          txt(
            g,
            (panic ? "¡cuidado!  " : "") +
              pid +
              (special ? "" : "/" + ctx.goal * 2) +
              "    " +
              score +
              " pts    ×" +
              combo,
            360,
            205,
            {
              size: 23,
              color: "#fff",
              stroke: "#172437",
              sw: 5,
            },
          );
          const nx = 619;
          if (pid === 0) {
            card(g, 555, 465, 145, 75, { fill: special ? "#00967e" : "#365287", fill2: "#102038", r: 18 });
            txt(g, modeName, 627, 503, { size: 20, color: "#fff" });
          } else {
            const status = v.rowShift
              ? rowsCleared + " filas"
              : v.linked
                ? "sala " + patient + " · " + fever + "/3"
                : v.id === "gemas"
                  ? "VS " + enemy + " · " + attackMeter + "/3"
                  : names[Math.floor((120 - roundTime) / 20) % 5];
            txt(g, status, 625, 508, { size: 20, color: "#ffde9a", stroke: "#152341", sw: 4 });
          }
          txt(g, "sigue", nx, 245, { size: 20, color: "#fff", stroke: "#192343", sw: 4 });
          if (blaze > 0) {
            g.lineWidth = 7;
            g.strokeStyle = "#ff862d";
            g.strokeRect(BX - 4, BY - 4, C * cs + 8, R * cs + 8);
            txt(g, "¡fuego!", 360, 724, { size: 22, color: "#ffe479" });
          }
          for (let i = 0; i < (v.rowShift ? 5 : 3); i++) {
            const p = i === 0 ? nextP : queue[i - 1];
            const scale = v.rowShift ? 14 : 21;
            for (const q of p.cells) {
              const x = nx - 12 + q.dc * scale,
                y = 276 + i * (v.rowShift ? 40 : 79) + q.dr * scale;
              if (i === 4 && !charged) {
                g.fillStyle = "#7787a0";
                g.fillRect(x, y, 13, 13);
              } else drawCell(g, v, q.cell, x, y, scale);
            }
          }
          card(g, 30, 252, 126, 112, { fill: swapped ? "#465167" : "#266993", fill2: "#15213e", r: 17 });
          txt(g, noHold() ? "cerrado" : "reserva", 93, 274, { size: 18, color: "#fff" });
          if (v.rowShift && pid) {
            card(g, 30, 383, 126, 107, { fill: "#45588e", fill2: "#15213e", r: 18 });
            txt(g, "mochila", 93, 403, { size: 18, color: "#fff" });
            if (spare) for (const q of spare.cells) drawCell(g, v, q.cell, 74 + q.dc * 19, 438 + q.dr * 19, 19);
          }
          if (hold) for (const q of hold.cells) drawCell(g, v, q.cell, 74 + q.dc * 21, 310 + q.dr * 21, 21);
          if (v.id === "gemas") {
            if (invasion > 0) {
              const x = 91 + 24 * Math.sin(ctx.t * 7);
              g.fillStyle = "#ffdf81";
              g.fillRect(x - 14, 338, 28, 27);
              g.fillStyle = "#183858";
              g.fillRect(x - 10, 346, 20, 6);
            }
            if (piece?.cells[0].cell.armor) {
              for (let i = 0; i < 4; i++)
                txt(g, names[i], 265 + i * 65, 718, {
                  size: 16,
                  color: declared === i ? "#ffee83" : "#fff",
                  stroke: "#182243",
                  sw: 4,
                });
            }
            txt(g, "rival " + Math.ceil(rivalPace() - pressure), 95, 383, {
              size: 18,
              color: "#fff",
              stroke: "#122341",
              sw: 4,
            });
            g.fillStyle = "#10182c";
            g.fillRect(49, 398, 91, 144);
            for (let r = 0; r < 9; r++)
              for (let c = 0; c < 5; c++) {
                const a = rival[r][c];
                if (a) drawCell(g, v, a, 54 + c * 16, 399 + r * 16, 16);
              }
          }
          if (v.linked) {
            txt(g, splitDose ? "separada" : "separar", 94, 496, {
              size: 24,
              color: splitDose ? "#ff9092" : "#86fff4",
              stroke: "#152341",
              sw: 5,
            });
            g.fillStyle = "#f66855";
            g.fillRect(35, 465, 230 * strain, 7);
            txt(
              g,
              special ? (inverted ? "↑ " + Math.ceil(reverseFor) : "dosis ∞") : "dosis " + (ctx.goal * 3 - pid),
              95,
              430,
              { size: 22, color: "#fff", stroke: "#112245", sw: 4 },
            );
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
          if (v.rowShift && ((!pid && !special) || marathon)) {
            card(g, 538, 693, 170, 67, { fill: "#356685", fill2: "#183154", r: 18 });
            txt(g, marathon ? (rowsCleared >= 5 ? "salir ✓" : "5 filas") : "maratón", 622, 727, {
              size: 23,
              color: "#fff",
            });
          }
          if (v.rowShift && !pid && !special) {
            card(g, 26, 398, 130, 79, { fill: "#af692f", fill2: "#40284b", r: 21 });
            txt(g, "excavar", 91, 437, { size: 23, color: "#fff" });
          }
          if (v.rowShift && pid >= ctx.goal * 2 && !clears)
            txt(g, "¡una fila!", 95, 430, { size: 22, color: "#fff", stroke: "#112245", sw: 4 });
          if (v.id === "columnas") {
            g.fillStyle = "#42d5ff3d";
            g.fillRect(BX, BY + R * cs - 90 * tide, C * cs, 90 * tide);
          }
          if (v.id === "columnas") txt(g, "↺", 92, 447, { size: 58, color: "#fff", stroke: "#122341", sw: 5 });
          if (!charged && phase === "place")
            for (let i = 0; i < 2; i++) {
              const w = rd.options[i],
                x = port(i);
              card(g, x - 73, 547, 146, 145, {
                fill: "#fff",
                fill2: "#9ef5ef",
                r: 36,
                glow: ctx.hintOn && w === rd.target ? "#ffb11b" : undefined,
              });
              ctx.item(g, w, rd.mode, x, 615, 79);
            }
          const objective = special
            ? v.rowShift
              ? dig
                ? "excava ↓"
                : marathon
                  ? rowsCleared + " filas ∞"
                  : rowsCleared + " / 40   " + Math.ceil(raceClock) + " s"
              : v.linked
                ? "sala " + patient + " / 3"
                : v.id === "gemas"
                  ? "VS " + enemy + " / 3"
                  : Math.ceil(roundTime) + " s   " + score + " / 2000"
            : charged
              ? "energía"
              : "extra";
          if (!(v.id === "gemas" && piece?.cells[0].cell.armor))
            txt(g, objective, 360, 733, {
              size: 21,
              color: "#fff",
              stroke: "#122341",
              sw: 5,
            });
          if (phase === "place") {
            for (let i = 0; i < 4; i++) {
              const x = 90 + 180 * i;
              card(g, x - 79, 776, 158, 158, {
                fill: i === 3 ? "#da7733" : "#255978",
                fill2: "#101e3d",
                r: 25,
                border: "#80e4f8",
              });
              txt(g, inverted && i === 3 ? "▲" : jam > 0 && i === 1 ? String(Math.ceil(jam)) : controls[i], x, 853, {
                size: 57,
                color: "#fff",
              });
            }
          }
        },
        down(p) {
          if (ctx.over) return;
          if (!piece || dropping) return;
          if (v.id === "gemas" && piece.cells[0].cell.armor && p.y >= 683 && p.y < 763 && p.x >= 232 && p.x < 492) {
            declared = Math.floor((p.x - 232) / 65);
            ctx.sfx("flip");
            return;
          }
          if (v.linked && p.x < 170 && p.y >= 465 && p.y < 537) {
            splitDose = !splitDose;
            ctx.sfx("flip");
            return;
          }
          if (v.rowShift && p.y >= 706 && p.y < 765 && p.x > 535) {
            if (!pid && !special) {
              marathon = special = true;
              ctx.sfx("win");
            } else if (marathon && rowsCleared >= 5) ctx.finish(true);
            return;
          }
          if (v.rowShift && !pid && p.x < 170 && p.y >= 385 && p.y < 485) {
            mine();
            return;
          }
          if (pid === 0 && p.x > 551 && p.y >= 460 && p.y < 538) {
            challenge();
            return;
          }
          if (v.id === "columnas" && p.x < 160 && p.y >= 380 && p.y < 510) {
            for (let j = 1; j < piece.cells.length; j++) turn();
            return;
          }
          if (v.rowShift && pid && p.x < 165 && p.y >= 373 && p.y < 505) {
            swap(true);
            return;
          }
          if (p.x < 165 && p.y < 373) {
            swap();
            return;
          }
          if (!charged && p.y > 535 && p.y < 706 && Math.abs(p.x - 360) > 187) {
            const i = p.x < 360 ? 0 : 1;
            charged = rd.options[i] === rd.target;
            ctx.answer(charged, port(i), 615, rd.target);
            if (charged) {
              if (dig) {
                let row = R - 1;
                while (row >= 0 && !grid[row].some((a) => a?.kind === "junk")) row--;
                if (row >= 0) {
                  grid[row].fill(null);
                  settle(v, grid);
                  ctx.fx.burst(360, BY + row * cs, "#ffc859", 30);
                }
              }
              slow = 3;
              score += 100;
            }
            return;
          }
          if (phase === "place" && !dropping) {
            if (p.y >= 765) {
              const index = Math.min(3, Math.floor(p.x / 180));
              if (index === 0) move(-1);
              else if (index === 1) turn();
              else if (index === 2) move(1);
              else hardDrop();
              return;
            }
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
            while (piece.c < want && fits(grid, piece.cells, piece.c + 1, piece.r, C, R)) piece.c++;
            while (piece.c > want && fits(grid, piece.cells, piece.c - 1, piece.r, C, R)) piece.c--;
          }
        },
        up() {
          if (phase !== "place" || startX < 0) return;
          startX = -1;
          if (dragged) hardDrop();
          else turn();
          dragged = false;
        },
        dir(d) {
          if (d === "left") move(-1);
          else if (d === "right") move(1);
          else if (d === "down") hardDrop();
        },
        act: turn,
        dbg: () => ({ gapText: v.linked?grid.flat().filter(cell=>cell?.kind==="virus").length+" germs left":v.id==="gemas"?Math.max(0,9-rivalHeight)+" rival rows left":Math.max(0,ctx.goal*2-pid)+" drops · "+clears+" clears",
          phase,
          target: rd.target.es,
          piece: piece && { c: piece.c, r: piece.r },
          filled: grid.flat().filter(Boolean).length,
        }),
        solve() {
          if (piece && !dropping && !charged && ctx.progress < ctx.goal)
            return { x: port(rd.options.indexOf(rd.target)), y: 615 };
          if (phase === "place" && piece && !dropping) {
            if (jam > 0) return;
            const m = bestMove();
            for (let i = 0; i < m.rot; i++) piece = rotCells(piece!);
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
