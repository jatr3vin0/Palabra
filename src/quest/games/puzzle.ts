// CONTRACT fixed: [bloques: blocks, board, line rules and instructions]   swappable: [four cards that unlock a block]
// CONTRACT fixed: [columnas: columns, board, color runs and instructions]   swappable: [four cards that unlock a column]
// CONTRACT fixed: [pildoras: viruses, pill shapes, board and instructions]   swappable: [four cards that unlock a pill]
// CONTRACT fixed: [gemas: gem colors, crash shapes, board and instructions]   swappable: [four cards that unlock gems]
/**
 * FALLING-PIECE PUZZLE KIT — four arcade puzzlers on one engine (bloques/Tetris, columnas/Columns, pildoras/Dr. Mario, gemas/Puzzle Fighter).
 *
 * LEARNING RULE (same in all four): a piece is never free. The prompt names a word (spoken, plus the picture/word the session decides),
 * four cards show the candidates, and only the RIGHT card hands you the next piece. A wrong card costs a life and the word comes back later.
 * Then you place the piece (drag sideways, tap = turn, let go = drop) and the board clears as in the real game. Board hazards (stack too
 * high) cost a life through ctx.hurt and never mark a word wrong.
 */
import { backdrop, card, lin, rr, txt } from "../draw";
import type { GameCtx, GameDef, Round } from "../engine";
import { wordImpact, type RoundWord as Word } from "./kit";

type Cell = { k: number; kind?: "gem" | "crash" | "virus" | "junk"; pid?: number; pop?: boolean };
type Grid = (Cell | null)[][];
type PCell = { dc: number; dr: number; cell: Cell };
type Piece = { cells: PCell[]; c: number; r: number; cycle?: boolean; norot?: boolean };

type Variant = {
  id: string; mechanic: string; es: string; en: string; icon: string; howEs: string; howEn: string; theme: string; goal: number;
  C: number; R: number; cs: number; colors: string[]; linked?: boolean; rowShift?: boolean;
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
function runs(g: Grid, C: number, R: number, min: number, dirs: Array<[number, number]>, same: (a: Cell, b: Cell) => boolean): boolean[][] | null {
  const out = Array.from({ length: R }, () => Array<boolean>(C).fill(false));
  let any = false;
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
    const a = g[r][c];
    if (!a) continue;
    for (const [dc, dr] of dirs) {
      const pr = r - dr, pc = c - dc;
      if (pr >= 0 && pr < R && pc >= 0 && pc < C && g[pr][pc] && same(g[pr][pc]!, a)) continue; // not the start of a run
      let n = 1;
      while (true) {
        const rr2 = r + dr * n, cc = c + dc * n;
        if (rr2 < 0 || rr2 >= R || cc < 0 || cc >= C || !g[rr2][cc] || !same(a, g[rr2][cc]!)) break;
        n++;
      }
      if (n >= min) { any = true; for (let i = 0; i < n; i++) out[r + dr * i][c + dc * i] = true; }
    }
  }
  return any ? out : null;
}

const TETRO: Array<{ o: Array<[number, number]>; norot?: boolean }> = [
  { o: [[-1, 0], [0, 0], [1, 0], [2, 0]] }, // I
  { o: [[0, 0], [1, 0], [0, 1], [1, 1]], norot: true }, // O
  { o: [[-1, 0], [0, 0], [1, 0], [0, 1]] }, // T
  { o: [[-1, 1], [0, 1], [0, 0], [1, 0]] }, // S
  { o: [[-1, 0], [0, 0], [0, 1], [1, 1]] }, // Z
  { o: [[-1, 0], [0, 0], [1, 0], [1, 1]] }, // L
  { o: [[-1, 0], [0, 0], [1, 0], [-1, 1]] }, // J
];
const TCOL = ["#4dd0e1", "#ffd93d", "#b07cff", "#5bd66f", "#ff5d73", "#ff9f43", "#4f8cf0"];

const VARIANTS: Variant[] = [
  {
    id: "bloques", mechanic: "tetris", es: "Bloques de Palabras", en: "Word Blocks", icon: "🧱",
    howEs: "Elige la palabra correcta para recibir una pieza. Colócala y completa líneas.", howEn: "Pick the right word to get a piece. Place it and complete lines.",
    theme: "night", goal: 8, C: 8, R: 11, cs: 44, colors: TCOL, rowShift: true,
    make() {
      const i = ri(TETRO.length);
      return { cells: TETRO[i].o.map(([dc, dr]) => ({ dc, dr, cell: { k: i } })), c: 3, r: 0, norot: TETRO[i].norot };
    },
    find(g, C, R) {
      const out = Array.from({ length: R }, () => Array<boolean>(C).fill(false));
      let any = false;
      for (let r = 0; r < R; r++) if (g[r].every((x) => x)) { any = true; out[r].fill(true); }
      return any ? out : null;
    },
  },
  {
    id: "columnas", mechanic: "columns", es: "Columnas de Gemas", en: "Gem Columns", icon: "💎",
    howEs: "Elige la palabra correcta para recibir una columna de gemas. Junta 3 del mismo color.", howEn: "Pick the right word to get a column of gems. Line up 3 of a colour.",
    theme: "cave", goal: 8, C: 6, R: 11, cs: 50, colors: GEM,
    make() { return { cells: [-1, 0, 1].map((dr) => ({ dc: 0, dr, cell: { k: ri(5), kind: "gem" as const } })), c: 2, r: 1, cycle: true }; },
    find: (g, C, R) => runs(g, C, R, 3, [[1, 0], [0, 1], [1, 1], [1, -1]], (a, b) => a.k === b.k),
  },
  {
    id: "pildoras", mechanic: "dr-mario", es: "Pastillas y Virus", en: "Pills & Germs", icon: "💊",
    howEs: "Elige la palabra correcta para recibir una pastilla. Junta 4 del mismo color para borrar los virus.", howEn: "Pick the right word to get a pill. Line up 4 of a colour to clear the germs.",
    theme: "meadow", goal: 8, C: 8, R: 11, cs: 44, colors: ["#ff5d73", "#ffcf3f", "#3ec6ff"], linked: true,
    make() { return { cells: [{ dc: 0, dr: 0, cell: { k: ri(3) } }, { dc: 1, dr: 0, cell: { k: ri(3) } }], c: 3, r: 1 }; },
    find: (g, C, R) => runs(g, C, R, 4, [[1, 0], [0, 1]], (a, b) => a.k === b.k),
    seed(g, ctx) {
      const n = 4 + Math.round((ctx.speed - 1) * 7);
      const C = g[0].length, R = g.length;
      let tries = 0, placed = 0;
      while (placed < n && tries++ < 400) {
        const c = ri(C), r = R - 1 - ri(5);
        if (g[r][c]) continue;
        g[r][c] = { k: ri(3), kind: "virus" };
        if (runs(g, C, R, 3, [[1, 0], [0, 1]], (a, b) => a.k === b.k)) { g[r][c] = null; continue; }
        placed++;
      }
    },
    refill(g, ctx) { if (!g.some((row) => row.some((c) => c?.kind === "virus"))) this.seed!(g, ctx); },
  },
  {
    id: "gemas", mechanic: "puzzle-fighter", es: "Gemas Rompedoras", en: "Crash Gems", icon: "🔮",
    howEs: "Elige la palabra correcta para recibir gemas. Las gemas brillantes revientan las del mismo color.", howEn: "Pick the right word to get gems. Bright crash gems burst gems of their colour.",
    theme: "sunset", goal: 8, C: 6, R: 11, cs: 50, colors: GEM.slice(0, 4),
    make() {
      const crash = Math.random() < 0.4 ? ri(2) : -1;
      return { cells: [0, 1].map((dr) => ({ dc: 0, dr, cell: { k: ri(4), kind: dr === crash ? ("crash" as const) : ("gem" as const) } })), c: 2, r: 0 };
    },
    find(g, C, R) {
      const out = Array.from({ length: R }, () => Array<boolean>(C).fill(false));
      let any = false;
      const N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
        const a = g[r][c];
        if (!a || a.kind !== "crash") continue;
        const near = N4.some(([dc, dr]) => { const x = g[r + dr]?.[c + dc]; return x && x.kind === "gem" && x.k === a.k; });
        if (!near) continue;
        any = true;
        const st: Array<[number, number]> = [[r, c]];
        out[r][c] = true;
        while (st.length) {
          const [y, x] = st.pop()!;
          for (const [dc, dr] of N4) {
            const q = g[y + dr]?.[x + dc];
            if (q && q.k === a.k && q.kind === "gem" && !out[y + dr][x + dc]) { out[y + dr][x + dc] = true; st.push([y + dr, x + dc]); }
          }
        }
      }
      return any ? out : null;
    },
  },
];

function fits(g: Grid, cells: PCell[], c: number, r: number, C: number, R: number): boolean {
  return cells.every((p) => { const x = c + p.dc, y = r + p.dr; return x >= 0 && x < C && y >= 0 && y < R && !g[y][x]; });
}
const rotCells = (p: Piece): Piece =>
  p.cycle ? { ...p, cells: p.cells.map((q, i, a) => ({ ...q, cell: a[(i + 1) % a.length].cell })) }
    : p.norot ? p
      : { ...p, cells: p.cells.map((q) => ({ dc: -q.dr, dr: q.dc, cell: q.cell })) };

/** Gravity after a clear. Rows shift in Tetris; in the others cells (or linked pills) fall until nothing moves. */
function settle(v: Variant, g: Grid): void {
  const C = v.C, R = v.R;
  if (v.rowShift) {
    const keep = g.filter((row) => row.some((x) => x));
    const empty = R - keep.length;
    for (let r = 0; r < R; r++) g[r] = r < empty ? Array<Cell | null>(C).fill(null) : keep[r - empty];
    return;
  }
  let moved = true;
  while (moved) {
    moved = false;
    for (let r = R - 2; r >= 0; r--) for (let c = 0; c < C; c++) {
      const a = g[r][c];
      if (!a) continue;
      const mate = v.linked && a.pid != null ? [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dc, dr]) => ({ x: c + dc, y: r + dr })).find((q) => g[q.y]?.[q.x]?.pid === a.pid) : undefined;
      if (mate) {
        const group = [{ x: c, y: r, cell: a }, { x: mate.x, y: mate.y, cell: g[mate.y][mate.x]! }];
        const ok = group.every((q) => q.y + 1 < R && (!g[q.y + 1][q.x] || group.some((o) => o.x === q.x && o.y === q.y + 1)));
        if (!ok) continue;
        group.sort((p, q) => q.y - p.y).forEach((q) => { g[q.y + 1][q.x] = q.cell; g[q.y][q.x] = null; });
        moved = true;
      } else if (r + 1 < R && !g[r + 1][c]) { g[r + 1][c] = a; g[r][c] = null; moved = true; }
    }
  }
}

/** Removes the marked cells; a pill half whose mate was removed becomes a plain cell. */
function removeMarked(v: Variant, g: Grid, m: boolean[][]): number {
  let n = 0;
  const gone = new Set<number>();
  for (let r = 0; r < v.R; r++) for (let c = 0; c < v.C; c++) if (m[r][c] && g[r][c]) { if (g[r][c]!.pid != null) gone.add(g[r][c]!.pid!); g[r][c] = null; n++; }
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

function drawCell(g2: CanvasRenderingContext2D, v: Variant, a: Cell, x: number, y: number, s: number, alpha = 1): void {
  g2.save();
  g2.globalAlpha = alpha;
  const col = a.kind === "junk" ? "#8b93a7" : v.colors[a.k % v.colors.length];
  const p = 2;
  if (a.kind === "virus") {
    g2.fillStyle = col; g2.beginPath(); g2.arc(x + s / 2, y + s / 2, s / 2 - 3, 0, 6.283); g2.fill();
    g2.fillStyle = "#fff"; g2.beginPath(); g2.arc(x + s * 0.36, y + s * 0.42, s * 0.11, 0, 6.283); g2.arc(x + s * 0.64, y + s * 0.42, s * 0.11, 0, 6.283); g2.fill();
    g2.fillStyle = "#222"; g2.beginPath(); g2.arc(x + s * 0.37, y + s * 0.44, s * 0.05, 0, 6.283); g2.arc(x + s * 0.65, y + s * 0.44, s * 0.05, 0, 6.283); g2.fill();
    g2.strokeStyle = "#222"; g2.lineWidth = 2.5; g2.beginPath(); g2.arc(x + s / 2, y + s * 0.66, s * 0.12, 0.2, 2.9); g2.stroke();
  } else if (a.kind === "crash") {
    g2.shadowColor = col; g2.shadowBlur = 14;
    g2.fillStyle = col;
    g2.beginPath(); g2.moveTo(x + s / 2, y + p); g2.lineTo(x + s - p, y + s / 2); g2.lineTo(x + s / 2, y + s - p); g2.lineTo(x + p, y + s / 2); g2.closePath(); g2.fill();
    g2.shadowBlur = 0;
    g2.fillStyle = "rgba(255,255,255,.75)"; g2.beginPath(); g2.arc(x + s / 2, y + s / 2, s * 0.14, 0, 6.283); g2.fill();
  } else if (v.id === "gemas" || v.id === "columnas") {
    g2.fillStyle = lin(g2, x, y, x + s, y + s, [[0, "#ffffff"], [0.35, col], [1, col]]);
    g2.beginPath(); g2.moveTo(x + s / 2, y + p); g2.lineTo(x + s - p - 3, y + s * 0.3); g2.lineTo(x + s - p - 3, y + s * 0.7); g2.lineTo(x + s / 2, y + s - p); g2.lineTo(x + p + 3, y + s * 0.7); g2.lineTo(x + p + 3, y + s * 0.3); g2.closePath(); g2.fill();
    g2.strokeStyle = "rgba(0,0,0,.3)"; g2.lineWidth = 2; g2.stroke();
    g2.fillStyle = "rgba(255,255,255,.55)"; g2.beginPath(); g2.ellipse(x + s * 0.38, y + s * 0.3, s * 0.12, s * 0.07, -0.5, 0, 6.283); g2.fill();
  } else if (v.id === "pildoras") {
    g2.fillStyle = lin(g2, x, y, x, y + s, [[0, "#fff"], [0.3, col], [1, col]]);
    rr(g2, x + p, y + p, s - p * 2, s - p * 2, s * 0.32); g2.fill();
    g2.strokeStyle = "rgba(0,0,0,.28)"; g2.lineWidth = 2; g2.stroke();
  } else {
    g2.fillStyle = lin(g2, x, y, x, y + s, [[0, "#fff"], [0.25, col], [1, col]]);
    rr(g2, x + 1, y + 1, s - 2, s - 2, 6); g2.fill();
    g2.strokeStyle = "rgba(0,0,0,.28)"; g2.lineWidth = 2; g2.stroke();
    g2.fillStyle = "rgba(255,255,255,.3)"; g2.fillRect(x + 6, y + 5, s - 12, 4);
  }
  g2.restore();
}

function puzzle(v: Variant): GameDef {
  return {
    id: v.id, mechanic: v.mechanic, name: { es: v.es, en: v.en }, icon: v.icon, howto: { es: v.howEs, en: v.howEn }, goal: v.goal, theme: v.theme, dpad: true,
    make(ctx: GameCtx) {
      const { C, R, cs } = v;
      ctx.manualEnd = true;
      const BX = Math.round((720 - C * cs) / 2), BY = 200;
      const grid = mkGrid(C, R);
      let rd!: Round, phase: "ask" | "wait" | "place" | "pop" = "ask", waitT = 0, popT = 0, fallT = 0, pid = 0;
      let piece: Piece | null = null, startX = -1, dragged = false, selected = -1, loaded = false, nextP: Piece = v.make();
      const cardX = (i: number) => 99 + i * 174, CY = 726;
      const spawn = () => {
        if (ctx.over) return;
        rd = ctx.round(4);
        selected = -1;
        phase = "ask";
      };
      v.seed?.(grid, ctx);
      spawn();

      const dropRow = (p: Piece, c = p.c): number => { let r = p.r; while (fits(grid, p.cells, c, r + 1, C, R)) r++; return r; };
      const start = () => {
        const p = nextP; nextP = v.make();
        piece = p;
        if (!fits(grid, p.cells, p.c, p.r, C, R)) {
          // the stack reached the top: sweep the board clean, cost a life
          ctx.hurt(360, BY + 40);
          for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (grid[r][c]?.kind !== "virus") grid[r][c] = null;
          settle(v, grid);
          if (!fits(grid, p.cells, p.c, p.r, C, R)) p.r = 0;
        }
        phase = "place"; fallT = 0;
      };
      const lock = () => {
        const p = piece!;
        pid++;
        for (const q of p.cells) { const y = p.r + q.dr, x = p.c + q.dc; if (y >= 0 && y < R && x >= 0 && x < C) grid[y][x] = { ...q.cell, pid }; }
        piece = null;
        phase = "pop"; popT = 0.12;
        ctx.sfx("tick");
      };
      const hardDrop = () => { if (!piece || phase !== "place") return; piece.r = dropRow(piece); lock(); };
      const move = (dc: number) => { if (piece && phase === "place" && fits(grid, piece.cells, piece.c + dc, piece.r, C, R)) piece.c += dc; };
      const turn = () => {
        if (!piece || phase !== "place") return;
        const t = rotCells(piece);
        for (const k of [0, -1, 1, -2, 2]) if (fits(grid, t.cells, t.c + k, t.r, C, R)) { piece = { ...t, c: t.c + k }; ctx.sfx("flip"); return; }
      };
      const afterPop = () => {
        const m = v.find(grid, C, R);
        if (m) {
          for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) if (m[r][c] && grid[r][c]) grid[r][c]!.pop = true;
          popT = 0.3; phase = "pop"; ctx.sfx("pop");
          return;
        }
        v.refill?.(grid, ctx);
        if (ctx.progress >= ctx.goal) ctx.finish(true);
        else spawn();
      };
      const chooseCard = (i: number) => {
        const word = rd.options[i];
        if (!word || phase !== "ask" || ctx.over) return;
        loaded = word.id === rd.target.id;
        ctx.say(word.es);
        ctx.answer(loaded, cardX(i), CY, rd.target);
        wordImpact(ctx, cardX(i), CY, loaded, {
          prize: v.colors[0], failure: v.colors[v.colors.length - 1],
          good: v.id === "gemas" ? "good" : "tick",
          bad: v.id === "pildoras" ? "pop" : "flip", spread: v.cs * .8,
        });
        phase = "wait";
        waitT = .5;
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
            let holes = 0, height = 0;
            for (let x = 0; x < C; x++) { let seen = false; for (let y = 0; y < R; y++) { if (g2[y][x]) { if (!seen) height += R - y; seen = true; } else if (seen) holes++; } }
            const s = n * 100 - holes * 12 - height * 1.5 + (Math.random() - 0.5);
            if (s > best.s) best = { rot, c, s };
          }
          t = rotCells(t);
        }
        return best;
      };

      return {
        update(dt) {
          if (ctx.over) return;
          if (phase === "wait") {
            waitT -= dt * ctx.speed;
            if (waitT <= 0) { if (loaded) start(); else spawn(); }
            return;
          }
          if (phase === "pop") {
            popT -= dt;
            if (popT > 0) return;
            const m = Array.from({ length: R }, (_, r) => Array.from({ length: C }, (_, c) => !!grid[r][c]?.pop));
            if (m.some((row) => row.some(Boolean))) { removeMarked(v, grid, m); settle(v, grid); }
            afterPop();
            return;
          }
          if (phase === "place" && piece) {
            fallT += dt * (1.1 * ctx.speed);
            while (fallT >= 1 && piece) {
              fallT -= 1;
              if (fits(grid, piece.cells, piece.c, piece.r + 1, C, R)) piece.r++;
              else { lock(); return; }
            }
          }
        },
        draw(g) {
          backdrop(g, ctx.W, ctx.H, v.theme, ctx.t);
          g.save();
          g.fillStyle = "rgba(10,16,40,.72)"; rr(g, BX - 8, BY - 8, C * cs + 16, R * cs + 16, 14); g.fill();
          g.strokeStyle = "rgba(255,255,255,.12)"; g.lineWidth = 1;
          for (let r = 0; r <= R; r++) { g.beginPath(); g.moveTo(BX, BY + r * cs); g.lineTo(BX + C * cs, BY + r * cs); g.stroke(); }
          for (let c = 0; c <= C; c++) { g.beginPath(); g.moveTo(BX + c * cs, BY); g.lineTo(BX + c * cs, BY + R * cs); g.stroke(); }
          g.restore();
          for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) {
            const a = grid[r][c];
            if (a) drawCell(g, v, a, BX + c * cs, BY + r * cs, cs, a.pop ? 0.4 + 0.4 * Math.sin(ctx.t * 30) : 1);
          }
          if (piece && phase === "place") {
            const gr = dropRow(piece);
            for (const q of piece.cells) drawCell(g, v, q.cell, BX + (piece.c + q.dc) * cs, BY + (gr + q.dr) * cs, cs, 0.22);
            for (const q of piece.cells) drawCell(g, v, q.cell, BX + (piece.c + q.dc) * cs, BY + (piece.r + q.dr) * cs, cs);
          }
          const nx = BX + C * cs + 24;
          if (nx + 110 < 720) {
            txt(g, "sigue", nx + 40, BY + 12, { size: 22, color: "#fff" });
            for (const q of nextP.cells) drawCell(g, v, q.cell, nx + 26 + q.dc * 26, BY + 60 + q.dr * 26, 26, 0.9);
          }
          if (phase === "ask") {
            rd.options.forEach((w: Word, i: number) => {
              const x = cardX(i), isT = w.id === rd.target.id;
              card(g, x - 82, CY - 100, 164, 200, { fill: "#ffffff", fill2: "#dce8ff", r: 20, glow: selected === i || ctx.hintOn && isT ? "#ffd93d" : undefined });
              ctx.item(g, w, rd.mode, x, CY, 62);
            });
          } else if (phase === "place") {
            card(g, 60, 790, 600, 130, { fill: "rgba(255,255,255,.22)", fill2: "rgba(255,255,255,.1)", r: 24 });
            txt(g, "◀   ↻   ▶    ▼", 360, 851, { size: 40, color: "#fff", stroke: "rgba(20,30,70,.6)", sw: 5 });
          }
        },
        down(p) {
          if (ctx.over) return;
          if (phase === "ask") {
            chooseCard(rd.options.findIndex((_, k) => Math.abs(p.x - cardX(k)) < 82 && Math.abs(p.y - CY) < 100));
            return;
          }
          if (phase === "place") { startX = p.x; dragged = false; }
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
          if (dragged) hardDrop(); else turn();
          dragged = false;
        },
        dir(d) {
          if (phase === "ask") {
            const count = rd.options.length;
            if (count) selected = selected < 0 ? 0 : (selected + (d === "left" || d === "up" ? count - 1 : 1)) % count;
          } else if (d === "left") move(-1);
          else if (d === "right") move(1);
          else if (d === "down") hardDrop();
          else turn();
        },
        act() { if (phase === "ask") chooseCard(selected); else turn(); },
        hint() { if (phase === "ask") selected = rd.options.findIndex(w => w.id === rd.target.id); },
        dbg: () => ({ phase, target: rd.target.es, piece: piece && { c: piece.c, r: piece.r }, filled: grid.flat().filter(Boolean).length }),
        solve() {
          if (phase === "ask") {
            const i = rd.options.findIndex((w: Word) => w.id === rd.target.id);
            return i >= 0 ? { x: cardX(i), y: CY } : undefined;
          }
          if (phase === "place" && piece) {
            const m = bestMove();
            for (let i = 0; i < m.rot; i++) piece = rotCells(piece!);
            piece!.c = m.c;
            hardDrop();
          }
          return undefined;
        },
      };
    },
  };
}

const [bloques, columnas, pildoras, gemas] = VARIANTS.map(puzzle);
export { bloques, columnas, pildoras, gemas };
