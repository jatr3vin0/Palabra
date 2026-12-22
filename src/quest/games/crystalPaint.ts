import { person, type Look } from "../draw";
import type { GameCtx } from "../engine";
import { slab, line, oval, type G } from "./field";
import { setPiece } from "./scenery";
import { horizon } from "./horizons";
import { arenaRelief, type crystalArena } from "./crystalArenas";
import { T } from "../spoken";
import { C, offsets, type Well, type Drop } from "./crystalWell";
import {
  type crystalDuel,
  canReturn,
  returnCall,
  cell,
  base,
  ox,
  hues,
  skills,
  hits,
  rivals,
} from "./crystalDuel";
type State = ReturnType<ReturnType<typeof crystalDuel>["dbg"]>;
const dark = "#100f26",
  paper = "#fff8df",
  mint = "#72ffdd",
  gold = "#ffda67",
  red = "#ff5072";
const bright = [red, "#3cdda3", "#419cff", "#ffcc40"],
  shade = ["#961735", "#046150", "#163999", "#a14314"],
  glints = ["#ff9dad", "#9cffe6", "#aadfff", "#ffed9f"];
const arrows = ["", "←", "↑", "→"];
const words = [
  "¡ya!",
  "uno",
  "dos",
  "tres",
  "cuatro",
  "cinco",
  "seis",
  "siete",
  "ocho",
  "nueve",
];
const stages = ["", "", "grande", "enorme", "¡gigante!"];
const moves = ["◀", "↻", "▶", "▼"],
  verbs = ["izquierda", "girar", "derecha", "soltar"];
const text = (
  g: G,
  s: string,
  x: number,
  y: number,
  n = 22,
  col = paper,
  max = 700,
) => {
  g.font = "900 " + n + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = col;
  g.fillText(s, x, y, max);
};
function crystal(
  g: G,
  x: number,
  y: number,
  n: number,
  k: number,
  crash = false,
) {
  const h = n * 0.5;
  slab(g, x - h, y - h + 2, n, n, shade[k], n * 0.21);
  slab(g, x - h, y - h, n, n * 0.85, bright[k], n * 0.17);
  g.beginPath();
  g.moveTo(x - h, y - h * 0.6);
  g.lineTo(x + h * 0.6, y - h);
  g.lineTo(x + h * 0.27, y - h * 0.47);
  g.lineTo(x - h * 0.47, y + h * 0.32);
  g.closePath();
  g.fillStyle = glints[k];
  g.fill();
  line(
    g,
    x - h * 0.59,
    y - h * 0.77,
    x + h * 0.28,
    y - h * 0.77,
    paper,
    Math.max(1, n * 0.064),
  );
  if (crash) {
    oval(g, x, y, h * 0.81, h * 0.81, dark);
    oval(g, x, y, h * 0.65, h * 0.65, bright[k]);
    text(g, "✦", x, y, n * 0.82, "#fff");
  } else if (n > 22) {
    if (k === 0) oval(g, x, y, h * 0.35, h * 0.35, shade[k]);
    if (k === 1)
      line(
        g,
        x - h * 0.32,
        y + h * 0.33,
        x + h * 0.32,
        y - h * 0.33,
        shade[k],
        n * 0.15,
      );
    if (k === 2)
      slab(g, x - h * 0.35, y - h * 0.35, h * 0.7, h * 0.7, shade[k], 2);
    if (k === 3) text(g, "◆", x, y, h, shade[k]);
  }
}
function falling(g: G, d: Drop, r: number, x: number, y: number, s: number) {
  const os = offsets(d.cells.length, r);
  for (let i = 0; i < os.length; i++) {
    const t = d.cells[i],
      xx = x + (os[i] % C) * s,
      yy = y - Math.floor(os[i] / C) * s;
    if (d.diamond) {
      oval(g, xx, yy, s * 0.65, s * 0.65, bright[t.k]);
      text(g, "◆", xx, yy, s * 1.13);
    } else crystal(g, xx, yy, s - 3, t.k, t.crash);
  }
}
export function duelPainter(look: Look) {
  const back = setPiece("gemas");
  const scenery = new Map<number, HTMLCanvasElement | undefined>();
  const rivalColors = [
    "#d89053",
    "#926dde",
    "#4769db",
    "#599fd2",
    "#bd3fd3",
    "#de3a4e",
    "#583983",
    "#a96a3b",
    "#364577",
    "#df284a",
  ];
  // Enamel masks, mantles and weapons belong to the rival, independent of the player's outfit.
  function rival(
    g: G,
    x: number,
    y: number,
    level: number,
    t: number,
    hit: number,
  ) {
    const paint = rivalColors[level],
      trim = level % 3 === 1 ? mint : level % 3 === 2 ? paper : gold;
    const bob = 2 * Math.sin(t * 5),
      s = level === 8 ? 1.14 : level === 9 ? 1.08 : 1;
    g.save();
    g.translate(x, y);
    g.scale(s, s);
    oval(g, 0, 0, 36, 5, "#0b031caa");
    for (let side = -1; side <= 1; side += 2) {
      slab(g, side * 13 - 9, -23, 18, 22, dark, 7);
      line(g, side * 12, -4, side * 20, -4, trim, 3);
    }
    g.translate(0, bob);
    g.beginPath();
    g.moveTo(-21, -57);
    g.lineTo(24, -62);
    g.lineTo(44 + 6 * Math.sin(t * 7), -8);
    g.lineTo(0, -15);
    g.lineTo(-30, -9);
    g.closePath();
    g.fillStyle = paint;
    g.fill();
    slab(g, -22, -60, 44, 42, "#100f26", 12);
    for (let i = 0; i < 3; i++) {
      line(g, -19, -52 + i * 9, 0, -42 + i * 9, paint, 6);
      line(g, 19, -52 + i * 9, 0, -42 + i * 9, paint, 6);
    }
    oval(g, 0, -43, 6, 7, trim);
    for (let side = -1; side <= 1; side += 2) {
      oval(g, side * 25, -51, 13, 11, trim);
      oval(g, side * 25, -48, 12, 10, paint);
      if (level > 3) {
        line(g, side * 15, -77, side * (26 + level), -79, trim, 7);
        line(
          g,
          side * (26 + level),
          -79,
          side * 29,
          -87 - (level % 4) * 3,
          trim,
          5,
        );
      }
    }
    slab(g, -21, -90, 42, 35, trim, 12);
    slab(g, -20, -88, 40, 31, paint, 11);
    slab(g, -19, -79, 35, 18, dark, 8);
    for (const j of [-1, 1])
      line(g, j * 13 - 2, -74, j * 5 - 2, -71, paper, 3.7);
    if (level === 1 || level === 4) slab(g, -30, -86, 60, 9, trim, 5);
    if (level === 9 || level === 0)
      for (let i = -1; i <= 1; i++)
        line(g, i * 13, -88, i * 17, -98 + Math.abs(i) * 5, trim, 6);
    g.translate(-30 - Math.max(0, hit) * 34, -39);
    g.rotate(-0.32 - 0.3 * Math.sin(t * 3) - Math.max(0, hit));
    line(g, 0, 24, 0, -31, gold, 4);
    if (level % 3 === 0) {
      oval(g, 0, -33, 9, 12, trim);
      oval(g, 0, -33, 5, 7, paint);
    }
    if (level % 3 === 1) {
      slab(g, -16, -38, 32, 15, trim, 4);
      slab(g, -10, -35, 21, 7, paint, 3);
    }
    if (level % 3 === 2) {
      line(g, -11, -14, 11, -14, gold, 4);
      line(g, 0, -18, 0, -48, paper, 7);
    }
    oval(g, 0, 0, 8, 8, trim);
    g.restore();
  }
  function board(
    g: G,
    w: Well,
    side: number,
    t: number,
    arena: ReturnType<typeof crystalArena>,
    relief: HTMLCanvasElement | undefined,
    mark = -1,
  ) {
    const x = ox(side);
    slab(g, x - 5, 284, C * cell + 10, 470, arena.stone, 14);
    slab(g, x - 2, 289, C * cell + 4, 460, dark, 9);
    for (let j = 0; j < C; j++)
      slab(
        g,
        x + j * cell + 1,
        291,
        cell - 2,
        454,
        j === mark ? arena.stone : j % 2 ? "#211934" : "#191934",
        6,
      );
    if (relief) {
      g.save();
      g.globalAlpha = 0.37;
      g.drawImage(
        relief,
        side ? 390 : 0,
        18,
        330,
        490,
        x + 2,
        293,
        C * cell - 4,
        449,
      );
      g.restore();
    }
    if (mark >= 0) {
      const left = x + mark * cell;
      g.strokeStyle = arena.light;
      g.lineWidth = 2;
      g.strokeRect(left + 3, 292, cell - 6, 451);
      text(g, "✦", left + cell / 2, 283, 21, arena.light);
    }
    for (let j = 0; j < 12; j++)
      line(g, x + 19 * j, 366, x + 19 * j + 11, 366, "#ff496996", 3);
    for (let i = 0; i < w.a.length; i++) {
      const a = w.a[i];
      if (!a) continue;
      const xx = x + ((i % C) + 0.5) * cell,
        yy = base - (Math.floor(i / C) + 0.5) * cell;
      if (a.ttl) {
        slab(g, xx - 19, yy - 19, 38, 38, "#455274", 3);
        const edge = i % C === 0 || w.a[i - 1]?.slab !== a.slab;
        if (edge) line(g, xx - 18, yy - 17, xx - 18, yy + 17, mint, 3);
        if (w.a[i + C]?.slab !== a.slab)
          line(g, xx - 18, yy - 17, xx + 18, yy - 17, bright[a.k], 4);
        text(
          g,
          a.lock ? arrows[a.lock] : words[Math.min(a.ttl, 9)],
          xx,
          yy,
          a.lock ? 24 : 15,
          a.lock ? gold : paper,
          36,
        );
        if (a.lock) oval(g, xx, yy - 11, 5, 5, gold);
      } else {
        crystal(g, xx, yy, 35, a.k, a.crash);
        if (a.fire) {
          oval(g, xx, yy - 10, 10, 14 + Math.sin(t * 14 + i) * 5, "#ff5119");
          oval(g, xx, yy - 7, 6, 10, gold);
        }
        if (a.reflected)
          line(g, xx - 10, yy + 13, xx + 10, yy + 13, "#1a162e", 4);
        if (a.fracture) {
          line(g, xx - 9, yy - 15, xx + 2, yy, mint, 2);
          line(g, xx + 2, yy, xx - 4, yy + 14, mint, 2);
        }
      }
    }
    for (const p of w.powers) {
      const xx = x + (p.x + p.n * 0.5) * cell,
        yy = base - (p.y + p.n * 0.5) * cell,
        n = p.n * cell - 3;
      crystal(g, xx, yy, n, p.k);
      if (p.n === 4) {
        g.lineWidth = 4 + 2 * Math.sin(t * 8);
        g.strokeStyle = paper;
        g.strokeRect(xx - n / 2, yy - n / 2, n, n);
      }
      slab(g, xx - n * 0.5, yy - 14, n, 28, "#0a0b26c9", 6);
      text(g, stages[p.n], xx, yy, 20, paper, n - 3);
    }
  }
  return (g: G, c: GameCtx, v: Omit<State, "sideWord" | "gapText">): void => {
    back(g, c.t);
    horizon(g, c, 0.74);
    const arena = v.arena;
    if (!scenery.has(arena.crest)) scenery.set(arena.crest, arenaRelief(arena));
    const relief = scenery.get(arena.crest);
    if (relief) g.drawImage(relief, 0, 238);
    const { self, cpu, piece, phase, level, elapsed: t } = v;
    const sprint = phase === "sprint",
      rescue = phase === "rescue";
    const shake = Math.max(0, v.jolt);
    g.save();
    if (shake)
      g.translate(shake * 12 * Math.sin(t * 71), shake * 9 * Math.cos(t * 64));
    board(
      g,
      self,
      0,
      t,
      arena,
      relief,
      phase === "play" && !v.openingClaimed ? arena.lane : -1,
    );
    board(g, cpu, 1, t, arena, relief);
    if (v.openingFlash > 0 && phase === "play") {
      const x = ox(0) + (arena.lane + 0.5) * cell;
      const expansion = 1 - v.openingFlash / 0.95;
      g.save();
      g.beginPath();
      g.rect(ox(0), 286, C * cell, 460);
      g.clip();
      g.strokeStyle = arena.light;
      for (let wave = 0; wave < 2; wave++) {
        g.globalAlpha = (1 - expansion) * (wave ? 0.58 : 0.88);
        g.lineWidth = 8 - 5 * expansion;
        g.beginPath();
        g.ellipse(
          x,
          526,
          12 + expansion * 114 + wave * 19,
          28 + expansion * 156 + wave * 16,
          0,
          0,
          2 * Math.PI,
        );
        g.stroke();
      }
      g.restore();
    }
    slab(g, 252, 263, 216, 27, "#13132be6", 7);
    text(g, arena.name, 360, 276, 17, arena.light, 200);
    let incoming: State["shots"][number] | undefined,
      ready = false;
    for (const a of v.shots)
      if (canReturn(a) && (!incoming || a.wait < incoming.wait)) incoming = a;
    if (incoming) {
      const a = incoming,
        anchor = self.project(a.shape, a.n, a.x),
        hit = self.rebound(anchor, a.k);
      ready = hit >= 0;
      const tint = ready ? mint : bright[a.k];
      g.save();
      g.lineWidth = 2.5;
      g.strokeStyle = tint;
      g.fillStyle = tint;
      for (const offset of self.footprint) {
        const at = anchor + offset;
        if (at >= C * 12) continue;
        const left = ox(0) + (at % C) * cell + 4,
          top = base - (1 + Math.floor(at / C)) * cell + 4;
        g.globalAlpha = 0.16 + 0.09 * Math.sin(t * 10);
        g.fillRect(left, top, cell - 8, cell - 8);
        g.globalAlpha = 0.92;
        g.strokeRect(left, top, cell - 8, cell - 8);
      }
      if (ready) {
        g.beginPath();
        g.arc(
          ox(0) + ((hit % C) + 0.5) * cell,
          base - (0.5 + Math.floor(hit / C)) * cell,
          19 + 3 * Math.sin(t * 13),
          0,
          Math.PI * 2,
        );
        g.stroke();
      }
      g.restore();
      slab(
        g,
        ox(0),
        750,
        C * cell * Math.max(0.01, a.wait / a.delay),
        5,
        tint,
        2,
      );
    }
    if (phase === "play" || sprint || rescue) {
      const h = self.floor(v.x, piece.cells.length, v.r),
        px = ox(0) + (v.x + 0.5) * cell;
      if (!rescue) {
        g.globalAlpha = 0.35;
        falling(g, piece, v.r, px, base - (h + 0.5) * cell, cell);
        g.globalAlpha = 1;
      }
      const current =
        v.flight > 0
          ? v.landing + (v.y - v.landing) * (v.flight / v.duration) ** 2
          : v.y;
      const py = base - (current + 0.5) * cell;
      if (v.command && !rescue) {
        const X = v.direction === 1 ? ox(0) + cell * 3 : ox(0);
        const width = v.direction ? cell * 3 : cell * C;
        const tint = v.waiting ? "#ffd570" : "#6bffcd";
        line(g, X, base + 2, X + width, base + 2, tint, 5);
      }
      if (rescue || v.dropLead > 0 || (v.shout > 0 && piece.cells[0].crash))
        oval(
          g,
          px,
          py,
          28 + 5 * Math.sin(t * 13),
          28 + 5 * Math.sin(t * 13),
          "#ffda6766",
        );
      falling(g, piece, v.r, px, py, cell);
      if (piece.cells.length > 2)
        text(
          g,
          v.age < 1.65 ? T.duelSplit : T.duelJoin,
          px + 18,
          py + 29,
          17,
          gold,
          88,
        );
      if (!sprint && !rescue) {
        const fy = cpu.floor(v.foeX, v.enemy.cells.length, v.foeR);
        falling(
          g,
          v.enemy,
          v.foeR,
          ox(1) + (v.foeX + 0.5) * cell,
          base - (10.5 - (10 - fy) * Math.min(1, v.foeTime / v.foeRate)) * cell,
          cell,
        );
      }
    }
    if (v.danger && !sprint) {
      slab(g, 485, 291, 228, 39, dark, 9);
      text(g, T.duelNear, 599, 311, 25, gold);
    }
    if (v.smoke > 0) slab(g, 7, 420, 228, 210, "#080520cb", 10);
    for (const a of v.drops)
      if (a.t > 0) {
        const q = a.t / 0.4;
        crystal(g, a.x, a.y - (a.y - 280) * q * q, 31, a.k);
      }
    let defend = v.enemyMarch > 0;
    for (const a of v.shots) {
      if (!a.side) defend = true;
      const u = Math.min(1, 1 - a.wait / a.delay);
      if (a.returned)
        line(
          g,
          65 + 510 * u,
          398 - 107 * Math.sin(u * Math.PI),
          120 + 510 * u,
          398 - 107 * Math.sin(u * Math.PI),
          mint,
          9,
        );
      const dest = a.side ? 590 : 120;
      for (let i = 0; i < Math.min(8, a.n); i++) {
        const q = Math.max(0, u - i * 0.026);
        crystal(
          g,
          720 - dest + (dest * 2 - 720) * q,
          398 - 107 * Math.sin(q * Math.PI) + 9 * Math.sin(i),
          18,
          a.k,
        );
      }
    }
    for (let j = 0; j < 2; j++) {
      const inv = j ? v.enemyMarch : v.march,
        side = j ? v.enemySide : v.side;
      const from = j ? 420 : 300,
        to = ox(1 - j) + (side ? 5.45 : 0.55) * cell;
      const q = inv > 0 ? Math.min(1, (2.4 - inv) * 2, inv * 2) : 0;
      const xx =
        from +
        (to - from) * q +
        (j ? 1 : -1) * 25 * Math.max(0, j ? v.foePain : v.ouch);
      const yy =
        383 + q * 210 - 45 * Math.sin(q * Math.PI) + 4 * Math.sin(t * 5);
      const face = j ? -1 : 1;
      if (j) rival(g, xx, yy, level, t, v.foeHit);
      else
        person(g, xx, yy, 0.78, look, c.t, {
          face,
          walk: inv > 0 ? 1 : 0,
          glow: inv > 0 || v.glow > 0,
        });
      const hit = j ? v.foeHit : v.heroHit;
      if (hit > 0) {
        line(g, xx + face * 12, yy - 36, xx + face * 64, yy - 64, mint, 7);
        oval(g, xx + face * 64, yy - 64, 9, 9, gold);
      }
    }
    g.restore();
    slab(g, 10, 180, 700, 65, dark, 16);
    if (v.closing && phase === "play") {
      const left = c.goal - c.progress;
      text(g, v.armed ? "⚡  ↓" : "◆  " + left, 76, 214, 27, gold, 118);
      text(
        g,
        v.armed ? "Drop to strike" : "Charge with the word",
        263,
        214,
        22,
        mint,
        232,
      );
    } else if (!v.turn && !v.tournament && phase === "play" && !v.armed) {
      text(g, "Torneo", 201, 214, 23, gold, 120);
      text(g, "Rayo 30 s", 329, 214, 20, mint, 118);
    } else {
      text(
        g,
        sprint
          ? "Rayo " + Math.ceil(v.deadline)
          : v.tournament
            ? "Torneo " + v.match + "/3"
            : v.score + " pts",
        100,
        214,
        21,
        gold,
        180,
      );
      text(g, "×" + v.multi + "   ◇ " + self.shield, 277, 214, 22, mint, 153);
    }
    const available = v.unlocked && !v.recalled && phase === "play";
    const cycle = available && !!(v.unlocked & (v.unlocked - 1));
    if (available) slab(g, 392, 185, cycle ? 87 : 139, 55, "#204954", 10);
    text(
      g,
      available ? skills[v.selected] : "VS",
      cycle ? 435 : 463,
      214,
      20,
      available ? mint : paper,
      cycle ? 82 : 130,
    );
    if (cycle) {
      slab(g, 482, 185, 51, 55, "#594387", 10);
      text(g, "↻", 507, 214, 32, gold);
    }
    if (v.mutation > 0) {
      slab(g, 532, 189, 166, 49, "#951d42", 12);
      text(
        g,
        hues[0] + " · " + Math.ceil(v.mutation) + " s",
        615,
        210,
        23,
        paper,
        150,
      );
      line(g, 545, 230, 545 + (140 * v.mutation) / 3, 230, gold, 4);
    } else text(g, rivals[level], 615, 214, 20, paper, 167);
    slab(g, 244, 389, 232, 123, dark, 17);
    if (v.second > 0) {
      const age = 0.8 - v.heartbeat;
      const radius =
        28 + 10 * Math.max(0, 1 - 7 * Math.min(age, Math.abs(age - 0.185)));
      const ready = Math.abs(v.beatAt + 0.8 - v.clock) < 0.26 && v.beats < 4;
      oval(g, 295, 448, radius, radius, ready ? mint : "#9e304d");
      text(g, "♥", 295, 449, 34, ready ? dark : paper);
      text(g, T.duelBreathe, 401, 420, 25, paper, 135);
      text(g, Math.ceil(v.second) + " s", 402, 453, 27, gold);
      for (let j = 0; j < 4; j++)
        oval(g, 358 + j * 29, 486, 8, 8, j < v.beats ? mint : "#465272");
    } else {
      text(g, T.duelHold + " +1", 300, 410, 17, gold, 107);
      text(g, "Siguiente", 419, 410, 17, mint, 105);
      if (v.hold) falling(g, v.hold, 0, 281, 476, 32);
      else text(g, "+", 300, 461, 36, v.spent ? "#576078" : gold);
      falling(g, v.next, 0, 402, 476, 32);
    }
    slab(g, 244, 520, 232, 141, dark, 16);
    if (phase === "play" && !v.armed && c.progress < c.goal) {
      if (v.seam >= 0 && !v.closing)
        text(g, "Carga · " + hues[v.seam], 360, 539, 17, arena.light, 215);
      else if (!v.turn && !v.openingClaimed)
        text(g, "Charge the breaker", 360, 539, 17, arena.light, 215);
      for (let j = 0; j < 2; j++)
        if (v.rd.options[j])
          c.item(g, v.rd.options[j], v.rd.mode, j ? 417 : 303, 595, 70, {
            hl: c.hintOn && v.rd.target === v.rd.options[j] ? 1 : 0,
          });
    } else {
      text(
        g,
        phase === "play" && v.seam >= 0 && !v.closing ? hues[v.seam] :
        v.ward
          ? "★  " + v.ward
          : !v.openingClaimed && phase === "play" && v.armed
            ? arena.badge
            : v.combo
              ? "×" + v.combo + " " + T.gridChain
              : "⚡",
        360,
        561,
        28,
        gold,
        203,
      );
      text(
        g,
        phase === "play" && v.seam >= 0 && !v.closing ? "Rompe la veta" :
        v.ward
          ? "Tap a column"
          : !v.openingClaimed && phase === "play" && v.armed
            ? "Break in the marked lane"
            : sprint
              ? "+" + v.bonus + " ◇"
              : v.rd.target.es,
        360,
        618,
        !v.openingClaimed && v.armed ? 18 : 22,
        mint,
        209,
      );
    }
    const n = self.meter;
    slab(
      g,
      244,
      668,
      232,
      82,
      defend && n >= 2 ? "#087863" : n >= 9 ? "#aa353f" : "#362b59",
      14,
    );
    text(
      g,
      n >= 9 ? hits[3] : n >= 5 ? hits[2] : hits[1],
      360,
      694,
      22,
      n >= 2 ? gold : "#a497bd",
      211,
    );
    for (let j = 0; j < 12; j++)
      slab(g, 255 + j * 17.6, 721, 14, 15, n > j ? gold : "#110e29", 3);
    for (let j = 0; j < 8; j++)
      slab(g, 489 + j * 28, 749, 25, 6, cpu.meter > j ? red : dark, 3);
    if (piece.diamond && !rescue) {
      for (let j = 0; j < 4; j++) {
        slab(
          g,
          j * 180 + 5,
          758,
          170,
          57,
          j === v.declared ? bright[j] : dark,
          12,
        );
        text(
          g,
          hues[j],
          90 + 180 * j,
          786,
          24,
          j === v.declared ? dark : bright[j],
        );
      }
    } else {
      const ordered = !rescue && v.command && (phase === "play" || sprint);
      slab(g, 10, 758, 700, 54, dark, 12);
      if (ordered) {
        slab(g, 12, 760, 300, 50, v.waiting ? "#583119" : "#134442", 10);
        oval(g, 33, 785, 12, 12, bright[v.called]);
        text(g, v.command, 178, 785, 26, v.waiting ? gold : mint, 251);
      }
      text(
        g,
        rescue
          ? colorCallForRescue(v.called) + "  " + Math.ceil(v.deadline)
          : incoming
            ? returnCall(incoming, ready)
            : v.warnTime > 0
              ? v.warning
              : ordered && v.tell === v.command
                ? "✦  " + hues[v.called]
                : v.note > 0
                  ? v.tell
                  : v.stop > 0
                    ? T.duelStop
                    : v.danger
                      ? T.duelNear
                      : "✦  " +
                        (v.called >= 0
                          ? hues[v.called]
                          : "Break a matching group"),
        ordered ? 510 : 360,
        785,
        25,
        rescue || v.warnTime > 0 ? gold : mint,
        ordered ? 375 : 675,
      );
    }
    for (let j = 0; j < 4; j++) {
      const xx = j * 180 + 90;
      slab(g, xx - 82, 828, 164, 145, "#110b25", 20);
      slab(g, xx - 82, 821, 164, 142, j === 3 ? "#b84b2aeb" : "#343062ea", 20);
      line(g, xx - 68, 828, xx + 68, 828, j === 3 ? gold : "#9995ff", 4);
      text(g, moves[j], xx, 877, 44, v.stop > 0 && j === 1 ? "#776b97" : paper);
      text(g, j === 1 && v.stop > 0 ? T.duelStop : verbs[j], xx, 930, 21);
    }
    if (phase === "won" || phase === "lost" || phase === "between") {
      slab(g, 60, 405, 600, 214, dark, 28);
      text(
        g,
        phase === "lost"
          ? "KO"
          : phase === "between"
            ? "★   Rayo 30 s   ›"
            : "★   " + T.duelFinal,
        360,
        476,
        44,
        phase === "lost" ? red : gold,
        558,
      );
      text(g, v.score + " pts    ×" + v.multi, 360, 562, 29);
    }
  };
}
function colorCallForRescue(k: number) {
  return T[("duelQuick" + k) as keyof typeof T];
}
