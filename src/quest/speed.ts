/**
 * EVERY PHONE RUNS SMOOTHLY (owner, 30 Dec 2026, his son's iPhone 7: "it would move one frame at a time"; B198). The work of a frame is kept small for everybody (art.ts: painted ground); this file is the second belt: it counts the
 * pictures a phone really shows while a game or a road runs, and when they are too few it draws a little coarser, without soft shadows, until it runs. A phone that keeps up never notices: it stays at full sharpness for ever.
 */
/** Dots of the canvas for one point of the glass: full, light, lightest. */
const SHARP = [2, 1.4, 1] as const, KEY = "pal-speed", SLOW = 42, STUCK = 90;
type Test = { __palSpeed?: number | "auto" };
let tier = 0, asked = false, raf = 0, last = 0, warm = 0, strikes = 0, list: number[] = [];
const users = new Set<() => void>();
/** The tests run on slow computers that paint without a graphics chip: there the picture never changes by itself (check: scripts/inspect/speed.cjs asks for it). */
const wish = () => (typeof window === "undefined" ? 0 : (window as unknown as Test).__palSpeed ?? (navigator.webdriver ? 0 : "auto"));
/** What was learned about this phone: twice too slow (or once hardly moving at all) = it starts light the next time. After 30 days it may try again. */
const kept = (): { tier: number; n: number; at: number } | null => { try { const v = JSON.parse(localStorage.getItem(KEY) ?? "null"); return v && Date.now() - v.at < 30 * 864e5 && v.tier > 0 && v.tier < SHARP.length ? v : null; } catch { return null; } };
function set(n: number): void {
  tier = Math.max(0, Math.min(SHARP.length - 1, n)); if (!tier) { if (typeof document !== "undefined") delete document.documentElement.dataset.light; return; } calm();
  if (!document.getElementById(KEY)) document.head.appendChild(Object.assign(document.createElement("style"), { id: KEY, textContent: PLAIN }));
  document.documentElement.dataset.light = String(tier);
}
/** The same for the buttons over a game: no frosted glass (it is blurred anew for every picture behind it), and the wanted button has a firm golden rim and fades to and fro (a glow that grows is painted anew for every picture: scripts/inspect/endless.mjs). */
const PLAIN = `[data-light] *{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}[data-light] .pal-lit{box-shadow:0 0 0 7px #ffe27a;animation:pal-lit-plain .5s ease-in-out infinite alternate}@keyframes pal-lit-plain{to{opacity:.55}}[data-light] .pal-fire{filter:none}`;
/** Soft shadows are the dearest strokes there are (a blur for each): on a slow phone the canvases on the glass do without. Pictures that are prepared once and kept have theirs. */
let calmed = false;
function calm(): void {
  if (calmed) return; calmed = true; const P = CanvasRenderingContext2D.prototype;
  for (const k of ["shadowColor", "shadowBlur"] as const) { const d = Object.getOwnPropertyDescriptor(P, k); if (d?.set) Object.defineProperty(P, k, { ...d, set(this: CanvasRenderingContext2D, v: never) { if (!tier || !this.canvas.isConnected) d.set!.call(this, v); } }); }
}
/** Reference for an independent 3D budget. The shared sharp() cap still applies. */
export const glassRatio = (): number => (typeof devicePixelRatio === "number" && devicePixelRatio) || 1;
export const fullSharp = (): number => Math.min(SHARP[0], glassRatio());
/** How finely the canvases on the glass are drawn right now. */
export function sharp(): number {
  if (!asked && typeof window !== "undefined") { asked = true; const w = wish(); if (typeof w === "number") set(w); else { const v = kept(); if (v && v.n > 1) set(v.tier); } }
  return Math.min(SHARP[tier], fullSharp());
}
export const isLight = (): boolean => (sharp(), tier > 0);
const rest = () => { warm = 1200; strikes = 0; list = []; };
function look(t: number): void {
  raf = requestAnimationFrame(look); const d = t - last; last = t;
  if (document.hidden || d <= 0 || d > 4000) return rest();
  if (warm > 0) { warm -= Math.min(d, 400); return; }
  list.push(d); let sum = 0; for (const v of list) sum += v;
  if (sum < 1000 || list.length < 4) return;
  const mid = list.sort((a, b) => a - b)[list.length >> 1]; list = [];
  strikes = mid > STUCK ? strikes + 3 : mid > SLOW ? strikes + 1 : 0; // (saving power, an iPhone shows 30 pictures a second, one every 33 ms: that is not slow)
  if (strikes < 3 || tier === SHARP.length - 1) return;
  set(mid > 2 * STUCK ? SHARP.length - 1 : tier + 1); rest();
  try { localStorage.setItem(KEY, JSON.stringify({ tier, n: (kept()?.n ?? 0) + (mid > 2 * STUCK ? 2 : 1), at: Date.now() })); } catch { /* a full phone still runs */ }
  for (const f of [...users]) f();
}
/** A game or a road runs: count its pictures. `changed` = draw your canvas in the new size. Gives back what ends the counting. */
export function watchSpeed(changed: () => void): () => void {
  sharp(); users.add(changed);
  if (!raf && wish() === "auto") { rest(); last = performance.now(); raf = requestAnimationFrame(look); }
  return () => { users.delete(changed); if (!users.size) { cancelAnimationFrame(raf); raf = 0; } };
}
/** For the tests: this sharpness from now on (0 full, 1 light, 2 lightest). Says what it is. */
export function drawAt(n?: number): number { sharp(); if (n !== undefined) { set(n); for (const f of [...users]) f(); } return tier; }
