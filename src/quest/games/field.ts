import { backdrop, rr } from "../draw";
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
  g.beginPath();
  g.arc(x, y, r, -tau / 4, tau * (frac - 0.25));
  g.stroke();
}
export function runner(g: G, x: number, y: number, t: number, c = "#18bbb6") {
  oval(g, x, y + 3, 31, 7, "#10213b55");
  const stride = 12 * Math.sin(13 * t);
  for (let k = -1; k <= 1; k += 2) line(g, x + k * 8, y - 28, x + k * (12 + stride), y, "#202743", 10);
  slab(g, x - 19, y - 62, 38, 41, c, 14);
  line(g, x - 14, y - 51, x + 13, y - 33, "#ffe091", 5);
  oval(g, x, y - 75, 21, 22, "#202743");
  oval(g, x + 3, y - 71, 17, 14, "#ffd09a");
  oval(g, x + 10, y - 73, 3, 4, "#202743");
  slab(g, x - 23, y - 89, 47, 10, c);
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
