import { backdrop, person, pilgrimLook, ringBoard, rr } from "../draw";
import { count, flying, type HeroPose } from "../hero";
import { S } from "../store";
import { stage } from "../stage";
import type { GameCtx, GameDef, Scene, Pt, Round } from "../engine";
export type G = CanvasRenderingContext2D;
export const tau = Math.PI * 2;
export function oval(g: G, x: number, y: number, w: number, h: number, color: string) {
  g.fillStyle = color;
  g.beginPath();
  g.ellipse(x, y, w, h, 0, 0, tau);
  g.fill();
}
export function slab(g: G, x: number, y: number, w: number, h: number, color: string, r = 10) {
  g.fillStyle = color;
  rr(g, x, y, w, h, r);
  g.fill();
  // Catch light along the top of raised controls and tiles. Leave translucent overlays flat.
  if (r >= 6 && w >= 44 && h >= 28 && h < 175 && /^#[0-9a-f]{6}$/i.test(color)) {
    const shine = g.createLinearGradient(0, y, 0, y + h);
    shine.addColorStop(0, "#ffffff38");
    shine.addColorStop(0.09, "#ffffff15");
    shine.addColorStop(0.54, "#ffffff00");
    shine.addColorStop(1, "#03092545");
    g.fillStyle = shine;
    g.fill();
    g.fillStyle = color;
  }
}
// Keep labels at full contrast while the player can still see under the pad.
export function glass(g: G, x: number, y: number, w: number, h: number, color: string, r = 16) {
  if (!g.canvas?.parentElement?.classList.contains("pal-display")) return slab(g, x, y, w, h, color, r);
  g.save();
  g.globalAlpha *= 0.68;
  slab(g, x, y, w, h, color, r);
  g.strokeStyle = "#e2fcff70";
  g.lineWidth = 2;
  g.stroke();
  g.restore();
}
// Anchor a small actor to its board position without changing its proportions: neither when the board is pulled wide or tall, nor when the game has turned the board around him.
export function actor(g: G, x: number, y?: number) {
  g.save();
  const m = g.getTransform?.();
  if (!m || !g.canvas?.parentElement?.classList.contains("pal-display")) return;
  const q = Math.hypot(m.a, m.c) / Math.max(0.001, Math.hypot(m.b, m.d));
  if (y !== undefined && Math.abs(m.b) + Math.abs(m.c) > 0.002) {
    const near = 0.02 * (Math.abs(m.a) + Math.abs(m.b));
    if (Math.abs(Math.abs(m.a) - Math.abs(m.d)) < near && Math.abs(Math.abs(m.b) - Math.abs(m.c)) < near) return; // already in his true shape
    const sx = g.canvas.width / (stage.r - stage.l), sy = g.canvas.height / (stage.b - stage.t), a = m.a / sx, b = m.b / sy, flip = m.a * m.d - m.b * m.c < 0 ? -1 : 1, k = sy * Math.min(1, (1.18 * sx) / sy);
    g.setTransform(k * a, k * b, -k * b * flip, k * a * flip, m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f);
    g.translate(-x, -y);
    return;
  }
  if (y !== undefined && q < 0.85) { g.translate(x, y); g.scale(1.18, 1.18 * q); g.translate(-x, -y); return; } // upright a unit is taller than wide
  g.translate(x, 0);
  g.scale(Math.min(1.18, 1 / q), 1);
  g.translate(-x, 0);
}
export function line(g: G, x: number, y: number, X: number, Y: number, color: string, width = 6) {
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(X, Y);
  g.stroke();
}
export function ring(g: G, x: number, y: number, r: number, c: string, frac = 1) {
  g.strokeStyle = c;
  g.lineWidth = 6;
  if (ringBoard(g, x, y, r, frac)) return;
  g.beginPath();
  g.arc(x, y, r, -tau / 4, tau * (frac - 0.25));
  g.stroke();
}
const rate = new Map<string, { t: number; at: number; run: boolean }>();
export type RunnerOpt = { pose?: HeroPose; /** somebody else: the other child, in plain clothes */ friend?: boolean; face?: number; /** 1 = 108 units tall */ size?: number; /** his place in the world and, in a jump or fall, his speed upwards (negative) or down: from these he runs, stands or flies by himself, whatever `t` does */ at?: number; vy?: number };
/**
 * THE HERO in every game that draws a small figure (18 of the 55): the painted one of hero.ts, in the player's own clothes and armor, feet at (x, y), about 108 units tall.
 * `t` is the game's walking clock: he runs while it runs, and stands when it is 0, still, or slow. `c` only tells one figure from another in the same game.
 */
export function runner(g: G, x: number, y: number, t: number, c = "#18bbb6", o: RunnerOpt = {}) {
  const now = performance.now() / 1000,
    r = rate.get(c),
    s = S(),
    girl = s.gender === "girl";
  if (!r) rate.set(c, { t: o.at ?? t, at: now, run: o.at === undefined && t !== 0 });
  else if (now - r.at > 0.08) {
    const v = o.at ?? t;
    r.run = v !== 0 && Math.abs(v - r.t) / (now - r.at) > (o.at === undefined ? 0.5 : 14);
    r.t = v;
    r.at = now;
  }
  const look = o.friend ? pilgrimLook(girl ? "boy" : "girl", (s.skin + 2) % 5, 1, {}) : pilgrimLook(s.gender, s.skin, s.stage, (s.gear ?? {}) as Record<string, number>),
    run = rate.get(c)!.run;
  actor(g, x, y);
  // A soft light edge, so that brown rags are seen on a dark floor too.
  g.shadowColor = "#fff3d0";
  g.shadowBlur = 9;
  person(g, x, y, 0.72 * (o.size ?? 1), look, run ? t : now, { walk: run ? 1 : 0, face: o.face, pose: o.pose ?? (Math.abs(o.vy ?? 0) > 45 ? flying(o.vy!) : undefined) });
  g.restore();
}
const ways = new Map<string, { x: number; y: number; at: number; way: 0 | 1 | 2; face: number }>();
/** The hero in a game seen from above, feet at (x, y): his back when he goes up, his face when he comes down, his side otherwise; he stands when he stops. */
export function walker(g: G, x: number, y: number, c: string, o: { size?: number; push?: boolean } = {}) {
  const now = performance.now() / 1000, w = ways.get(c) ?? { x, y, at: -1, way: 0 as 0 | 1 | 2, face: 1 }, dx = x - w.x, dy = y - w.y;
  if (Math.abs(dx) + Math.abs(dy) > 0.6) { if (Math.abs(dx) + Math.abs(dy) < 90) { w.at = now; w.way = Math.abs(dy) > Math.abs(dx) ? (dy < 0 ? 1 : 2) : 0; if (!w.way) w.face = dx < 0 ? -1 : 1; } w.x = x; w.y = y; }
  ways.set(c, w);
  const go = now - w.at < 0.2, k = Math.floor(now * 9) % 4;
  runner(g, x, y, 0, c, { size: o.size ?? 0.88, face: w.way ? 1 : w.face, pose: !go ? { view: "side", f: 8 } : w.way === 1 ? { view: "rear", f: [0, 6, 3, 1][k] } : w.way === 2 ? { view: "front", f: [0, 1, 3, 4][k] } : o.push ? { view: "act", f: 6 } : { view: "side", f: [0, 2, 3, 6][k] } });
}
/** A small helmeted rider, for whoever is not the hero. */
export function rider(g: G, x: number, y: number, t: number, c = "#18bbb6") {
  count("rider");
  actor(g, x, y);
  g.translate(x, y);
  const stride = Math.sin(13 * t),
    bob = 3 * Math.abs(stride);
  oval(g, 0, 3, 31, 7, "#0b102a70");
  g.translate(0, -bob);
  for (const side of [-1, 1]) {
    const foot = side * (10 + stride * 13),
      base = bob - Math.max(0, side * stride) * 9;
    line(g, side * 8, -29, foot, base - 6, "#12162f", 13);
    slab(g, foot - 7, base - 10, 20, 11, "#172447", 5);
    line(g, foot - 5, base, foot + 11, base, "#c5deff", 3);
    line(g, side * 13, -51, side * (19 - stride * 9), -31 - side * stride * 7, "#172447", 12);
    oval(g, side * (19 - stride * 9), -31 - side * stride * 7, 6, 7, "#ffcc98");
  }
  slab(g, -21, -63, 42, 43, "#111936", 14);
  slab(g, -18, -61, 36, 35, c, 12);
  slab(g, -18, -39, 36, 6, "#182646", 3);
  slab(g, -3, -40, 11, 8, "#ffdc6c", 2);
  line(g, -15, -58, -31 - 6 * stride, -52 + bob, "#ed6034", 9);
  line(g, -15, -58, 13, -56, "#ffcb50", 8);
  oval(g, 0, -75, 23, 22, "#101733");
  oval(g, 3, -71, 17, 13, "#ffcb93");
  for (const k of [-3, 11]) oval(g, k, -71, 2.6, 4, "#202743");
  slab(g, -22, -94, 44, 17, c, 8);
  line(g, -18, -80, 23, -80, "#0a1530", 5);
  oval(g, 4, -88, 8, 8, "#ffd559");
  oval(g, 5, -89, 4, 4, "#fff7d2");
  g.restore();
}
export interface Stage {
  reset(): void;
  step(dt: number): void;
  paint(g: G): void;
  tap(p: Pt): void;
  release?(): void;
  auto(i: number): void;
  key?(d: string): void;
  act?(): void;
  debug?(): unknown;
}
export class Field {
  rd!: Round;
  age = 0;
  pause = 0;
  cursor = -1;
  selected = -1;
  spots: Pt[] = [];
  glow = { hl: 0 };
  constructor(
    public ctx: GameCtx,
    public n: number,
  ) {}
  get correct() {
    return this.rd.options.indexOf(this.rd.target);
  }
  at(i: number, x: number, y: number) {
    const p = this.spots[i];
    p.x = x;
    p.y = y;
  }
  item(g: G, i: number, size = 82) {
    const p = this.spots[i];
    if (this.cursor === i) ring(g, p.x, p.y, 59, "#7fffea");
    this.glow.hl = +(this.ctx.hintOn && i === this.correct);
    if (this.glow.hl) ring(g, p.x, p.y, 66 + 4 * Math.sin(8 * this.age), "#ffdb53");
    this.ctx.item(g, this.rd.options[i], this.rd.mode, p.x, p.y, size, this.glow);
  }
  near(p: Pt, r = 90) {
    let best = -1;
    for (let i = 0; i < this.spots.length; i++) {
      const q = this.spots[i],
        d = Math.hypot(p.x - q.x, p.y - q.y);
      if (d < r) {
        best = i;
        r = d;
      }
    }
    return best;
  }
  answer(i: number) {
    if (i < 0 || this.pause || this.ctx.over) return;
    const p = this.spots[i];
    this.grade(i === this.correct, p.x, p.y);
  }
  grade(correct: boolean, x: number, y: number) {
    if (this.pause || this.ctx.over) return;
    this.ctx.answer(correct, x, y);
    this.pause = 1.05;
  }
  hurt(x: number, y: number) {
    if (!this.pause) {
      this.ctx.hurt(x, y);
      this.pause = 1;
    }
  }
  scene(theme: string, s: Stage): Scene {
    const f = this,
      c = f.ctx;
    function next() {
      f.rd = c.round(f.n);
      f.spots = f.rd.options.map(() => ({ x: 0, y: 0 }));
      f.cursor = f.selected = -1;
      f.age = f.pause = 0;
      s.reset();
    }
    next();
    function tap(p: Pt) {
      if (!f.pause && !c.over) s.tap(p);
    }
    return {
      update(dt) {
        if (c.over) return;
        dt *= c.speed;
        if (f.pause) {
          f.pause -= dt;
          if (f.pause <= 0) next();
          return;
        }
        f.age += dt;
        s.step(dt);
      },
      draw(g) {
        backdrop(g, 720, 1000, theme, c.t * c.speed);
        g.save();
        s.paint(g);
        g.restore();
      },
      down(p) {
        f.cursor = -1;
        tap(p);
      },
      up() {
        s.release?.();
      },
      dir(d) {
        if (f.pause) return;
        if (s.key) return s.key(d);
        const n = f.spots.length;
        f.cursor = f.cursor < 0 ? 0 : (f.cursor + (d === "left" || d === "up" ? -1 : 1) + n) % n;
        c.sfx("tick");
      },
      act() {
        if (f.pause) return;
        if (s.act) s.act();
        else tap(f.spots[Math.max(f.cursor, 0)]);
      },
      hint() {
        c.sfx("flip");
      },
      solve() {
        if (!c.over && !f.pause && f.age >= 2.85) s.auto(f.correct);
      },
      dbg() {
        return {
          age: f.age,
          spots: f.spots,
          target: f.correct,
          selected: f.selected,
          pause: f.pause,
          state: s.debug?.(),
        };
      },
    };
  }
}
export function game(
  id: string,
  mechanic: string,
  es: string,
  en: string,
  icon: string,
  how: string,
  english: string,
  theme: string,
  n: number,
  build: (f: Field, c: GameCtx) => Stage,
): GameDef {
  return {
    id,
    mechanic,
    name: { es, en },
    icon,
    howto: { es: how, en: english },
    theme,
    goal: 8,
    make(c) {
      const f = new Field(c, n);
      return f.scene(theme, build(f, c));
    },
  };
}

/** Compact live projectiles in place, without allocating an array every frame. */
export function retain<T>(list: T[], keep: (item: T) => boolean) {
  let count = 0;
  for (let i = 0; i < list.length; i++) if (keep(list[i])) list[count++] = list[i];
  list.length = count;
}
