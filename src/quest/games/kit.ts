import type { GameCtx } from "../engine";
export type RoundWord = ReturnType<GameCtx["round"]>["target"];
import { lin } from "../draw";
export const dist = (a: number, b: number, c: number, d: number) => Math.hypot(a - c, b - d);
export const pick = <T,>(a: T[]): T => a[Math.floor(Math.random() * a.length)];
export const rand = (a: number, b: number) => a + Math.random() * (b - a);
/** Glossy glass bubble. */
export function glass(g: CanvasRenderingContext2D, x: number, y: number, r: number, c = "#8fd3ff", a = 0.85): void {
  g.save();
  g.globalAlpha = a;
  const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
  gr.addColorStop(0, "rgba(255,255,255,.95)");
  gr.addColorStop(0.35, c);
  gr.addColorStop(1, "rgba(60,110,200,.75)");
  g.shadowColor = "rgba(20,40,90,.3)";
  g.shadowBlur = 14;
  g.shadowOffsetY = 5;
  g.fillStyle = gr;
  g.beginPath();
  g.arc(x, y, r, 0, 6.283);
  g.fill();
  g.shadowColor = "transparent";
  g.strokeStyle = "rgba(255,255,255,.9)";
  g.lineWidth = 3;
  g.stroke();
  g.fillStyle = "rgba(255,255,255,.7)";
  g.beginPath();
  g.ellipse(x - r * 0.38, y - r * 0.45, r * 0.22, r * 0.12, -0.6, 0, 6.283);
  g.fill();
  g.restore();
}
export const wood = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => {
  g.fillStyle = lin(g, x, y, x, y + h, [[0, "#c8884a"], [1, "#8a5a2c"]]);
  g.fillRect(x, y, w, h);
};
/** QA bot only: the lane to stand in so a shot at `target` is not intercepted. Returns `target` when its lane is clear, else the emptiest lane. */
export function freeLane(target: number, blockers: number[], lo: number, hi: number, gap = 72): number {
  if (blockers.every((b) => Math.abs(b - target) >= gap)) return target;
  let best = lo, bd = -1;
  for (let x = lo; x <= hi; x += 12) { const d = Math.min(...blockers.map((b) => Math.abs(b - x)), 999); if (d > bd) { bd = d; best = x; } }
  return best;
}

type Cue = Parameters<GameCtx["sfx"]>[0];
type WordImpact = { prize: string; failure: string; good: Cue; bad: Cue; spread: number };
const wordStreak = new WeakMap<GameCtx, number>();

/** Game art and sound only. The caller submits the answer to the session. */
export function wordImpact(ctx: GameCtx, x: number, y: number, correct: boolean, look: WordImpact) {
  const chain = correct ? (wordStreak.get(ctx) ?? 0) + 1 : 0;
  wordStreak.set(ctx, chain);
  const climax = correct && [3, 5, 10].includes(chain);
  const dx = look.spread;
  ctx.sfx(correct ? look.good : look.bad);
  ctx.fx.burst(x, y, correct ? look.prize : look.failure, climax ? 65 : correct ? 41 : 46);
  ctx.fx.burst(x - dx, y + dx / 3, correct ? "#fff4b7" : "#ffe2dd", 21);
  ctx.fx.burst(x + dx, y - dx / 3, correct ? look.prize : "#63344b", 20);
  if (climax) {
    ctx.sfx("win");
    ctx.fx.confetti(ctx.W);
  }
}
