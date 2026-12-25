/**
 * NO PHONE EMOJI IN THE GAMES. Whatever game or road writes an emoji on a canvas (fillText), our own small painting of the same thing is drawn there instead:
 * same place, same size. One sheet (public/hero/emo.webp, 128 px cells), one table (data/emo.json), both made by scripts/art/emo.py from scripts/art/emo.txt.
 * An emoji without a painting, or a sheet still on its way, stays what it was.
 */
import emoJson from "./data/emo.json";
const CELL = 128, COLS = 20, MAP = emoJson as Record<string, number>;
const HAS = /[\u231A-\u23FF\u2600-\u27BF\u2B50\u2B55]|[\uD83C-\uD83E]/, ONE = /\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic}\uFE0F?|[\u{1F3FB}-\u{1F3FF}])*/gu;
type Bit = string | number;
const cut = new Map<string, Bit[] | null>();
let sheet: HTMLImageElement | null = null, ready = false;
const base = (): string => (window as unknown as { __HERO_BASE?: string }).__HERO_BASE || "/hero/";
function load(): boolean {
  if (sheet) return ready;
  const im = (sheet = new Image()); im.onload = () => { ready = true; }; im.onerror = () => window.setTimeout(() => { sheet = null; }, 900); im.src = `${base()}emo.webp`; return false;
}
/** "🦦 5" -> [cell, " 5"]; null when nothing in it is painted. */
function bits(t: string): Bit[] | null {
  const old = cut.get(t); if (old !== undefined) return old;
  const out: Bit[] = []; let at = 0, any = false;
  for (const m of t.matchAll(ONE)) { const n = MAP[m[0].replace(/\uFE0F|[\u{1F3FB}-\u{1F3FF}]/gu, "")]; if (n === undefined) continue; any = true; if (m.index > at) out.push(t.slice(at, m.index)); out.push(n); at = m.index + m[0].length; }
  if (at < t.length) { const rest = t.slice(at).replace(/^\uFE0F/, ""); if (rest) out.push(rest); }
  if (cut.size > 3000) cut.clear();
  const v = any ? out : null; cut.set(t, v); return v;
}
export const emoCell = (e: string): number | undefined => MAP[e.replace(/\uFE0F/g, "")];
export const emoSheet = { cell: CELL, cols: COLS, cells: 1 + Math.max(...Object.values(MAP).map((n) => (n < 0 ? -1 - n : n))), src: () => `${base()}emo.webp` };
export function paintedEmoji(): void {
  if (typeof CanvasRenderingContext2D === "undefined") return;
  const P = CanvasRenderingContext2D.prototype as CanvasRenderingContext2D & { __painted?: boolean }; if (P.__painted) return; P.__painted = true;
  const fill = P.fillText, stroke = P.strokeText;
  const draw = (g: CanvasRenderingContext2D, list: Bit[], x: number, y: number, max: number | undefined, write: typeof fill): void => {
    const f = +(/([\d.]+)px/.exec(g.font)?.[1] ?? 16), W = f * 1.2, al = g.textAlign, bl = g.textBaseline, inked = write === fill;
    const widths = list.map((b) => (typeof b === "number" ? W : g.measureText(b).width)), all = widths.reduce((a, b) => a + b, 0), k = max && all > max ? max / all : 1;
    g.save(); g.translate(x, y); if (k < 1) g.scale(k, 1);
    let at = al === "center" ? -all / 2 : al === "right" || al === "end" ? -all : 0;
    const mid = bl === "middle" ? 0 : bl === "top" || bl === "hanging" ? f * 0.5 : bl === "bottom" || bl === "ideographic" ? -f * 0.5 : -f * 0.35;
    g.textAlign = "left";
    list.forEach((b, i) => {
      if (typeof b === "string") write.call(g, b, at, 0);
      else if (inked) { const n = b < 0 ? -1 - b : b, D = f * 1.16; g.save(); g.translate(at + W / 2, mid); if (b < 0) g.scale(-1, 1); g.drawImage(sheet!, (n % COLS) * CELL, Math.floor(n / COLS) * CELL, CELL, CELL, -D / 2, -D / 2, D, D); g.restore(); }
      at += widths[i];
    });
    g.restore();
  };
  const hook = (write: typeof fill) => function (this: CanvasRenderingContext2D, t: string, x: number, y: number, max?: number): void {
    const s = String(t), list = s.length < 60 && HAS.test(s) ? bits(s) : null;
    if (list && load()) draw(this, list, x, y, max, write);
    else if (max === undefined) write.call(this, s, x, y);
    else write.call(this, s, x, y, max);
  };
  P.fillText = hook(fill); P.strokeText = hook(stroke);
}
paintedEmoji();
