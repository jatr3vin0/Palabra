/**
 * Vector drawing kit — gradients, soft shadows, glossy cards, particles,
 * parallax scenery and a layered paper-doll pilgrim. No bitmaps, no fetches.
 */
import { displayName } from "./labels";
import { jewel, socket, type mounting } from "./games/relief";
import { paintObject, type ObjectKind } from "./objects";
import { drawBg } from "./art";
import { count, paintHero, POSES, running, type HeroPose } from "./hero";
import { heroStageOf } from "./herostage";
import { drawPic, isOwn, isPic, picWanted } from "./pictos";
import type { Word } from "./words";

export const FONT = '"Baloo 2","Nunito","Trebuchet MS","Segoe UI",system-ui,sans-serif';
export const EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const easeBack = (t: number) => {
  const c = 1.9, x = clamp(t, 0, 1) - 1;
  return 1 + x * x * ((c + 1) * x + c);
};
export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
/** "DERECHA" STANDS ON THE RIGHT, "IZQUIERDA" ON THE LEFT, wherever answers lie side by side (29 Dec 2026): who hears "derecha" and steers to the right is right.
 *  One rule for the 55 games, the lessons and the 40 roads; `cols` = plates in one row. Guarded by scripts/inspect/sides.cjs. */
const RIGHT = ["derecha", "este"], LEFT = ["izquierda", "oeste", "izquierdo"], UP = ["arriba", "sube", "subir", "encima", "norte"], DOWN = ["abajo", "baja", "bajar", "debajo", "sur"]; // the strongest first: it gets the outermost place
/** `tall`: the answers stand one above the other, so "sube" and "arriba" come first (on top), "baja" and "abajo" last. */
export const isSide = (es: string, tall = false): -1 | 0 | 1 => ((tall ? DOWN : RIGHT).includes(es) ? 1 : (tall ? UP : LEFT).includes(es) ? -1 : 0);
const strongest = (es: string[], d: number, tall: boolean): number => { for (const w of d < 0 ? (tall ? UP : LEFT) : tall ? DOWN : RIGHT) { const i = es.indexOf(w); if (i >= 0) return i; } return -1; };
export function sided<T>(list: T[], es: (t: T) => string, cols = list.length, tall = false): T[] {
  if (cols >= list.length) { // one row, or one pile
    const rank = (t: T) => { const w = es(t), d = isSide(w, tall); return d && d * (100 - (d < 0 ? (tall ? UP : LEFT) : tall ? DOWN : RIGHT).indexOf(w)); };
    return [...list].sort((a, b) => rank(a) - rank(b)); // (keeps the order of the others)
  }
  const r = [...list];
  for (const d of [-1, 1]) {
    const i = strongest(r.map(es), d, tall); if (i < 0) continue;
    let from = i - (i % cols); if (r.length - from < 2) from = 0; // alone in its row: up to the first one
    const j = d < 0 ? from : Math.min(from + cols, r.length) - 1; [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}
/** A number word: no other digits may stand on or beside its card. */
export const isNumber = (w: { es: string }): boolean => NUMBERS.has(w.es);
const NUMBERS = new Set("cero uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciséis diecisiete dieciocho diecinueve veinte veintidós cien ciento trescientos cuatrocientos mil docena decena primero segundo tercero quinto quinta par doble mitad medio tercio".split(" "));
/** The same rule where the plates lie about on a board: `spots[i]` belongs to `es[i]`. */
export function sidedSpots<T>(spots: T[], x: (t: T) => number, es: string[], tall = false): T[] {
  const r = [...spots];
  for (const d of [-1, 1]) {
    const i = strongest(es, d, tall); if (i < 0 || i >= r.length) continue;
    let j = i; for (let k = 0; k < Math.min(r.length, es.length); k++) if (d * (x(r[k]) - x(r[j])) > 0) j = k;
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}
/** Answers that lie about in both ways (a board, a maze, two shelves): "derecha" furthest to the right, "izquierda" furthest to the left, and "sube" highest, "baja" lowest of the others. */
export function placed<T>(spots: T[], x: (t: T) => number, y: (t: T) => number, es: string[]): T[] {
  const r = sidedSpots(spots, x, es), free = es.map((_, i) => i).filter((i) => i < r.length && !isSide(es[i]));
  sidedSpots(free.map((i) => r[i]), y, free.map((i) => es[i]), true).forEach((t, k) => { r[free[k]] = t; });
  return r;
}
export function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

export function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const k = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + k, y);
  g.arcTo(x + w, y, x + w, y + h, k);
  g.arcTo(x + w, y + h, x, y + h, k);
  g.arcTo(x, y + h, x, y, k);
  g.arcTo(x, y, x + w, y, k);
  g.closePath();
}
export function lin(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, stops: Array<[number, string]>): CanvasGradient {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) gr.addColorStop(o, c);
  return gr;
}

type TxtOpt = { size?: number; weight?: number; color?: string; align?: CanvasTextAlign; stroke?: string; sw?: number; shadow?: boolean; base?: CanvasTextBaseline; alpha?: number };
export function txt(g: CanvasRenderingContext2D, s: string, x: number, y: number, o: TxtOpt = {}): void {
  s = displayName(s);
  g.save();
  g.font = `${o.weight ?? 800} ${o.size ?? 28}px ${FONT}`;
  g.textAlign = o.align ?? "center";
  g.textBaseline = o.base ?? "middle";
  g.lineJoin = "round";
  if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.shadow) {
    g.shadowColor = "rgba(0,0,0,.35)";
    g.shadowBlur = 6;
    g.shadowOffsetY = 2;
  }
  if (o.stroke) {
    g.lineWidth = o.sw ?? 6;
    g.strokeStyle = o.stroke;
    g.strokeText(s, x, y);
  }
  g.fillStyle = o.color ?? "#fff";
  g.fillText(s, x, y);
  g.restore();
}
const GLYPHS = new Map<string, number>();
const seg = typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter("en", { granularity: "grapheme" }) : null;
/** How many pictures an emoji string shows side by side. */
export function glyphs(e: string): number {
  let n = GLYPHS.get(e);
  if (n == null) { n = seg ? [...seg.segment(e)].length : 1; GLYPHS.set(e, n); }
  return n;
}
export function emoji(g: CanvasRenderingContext2D, e: string, x: number, y: number, size: number, shadow = true): void {
  if (isPic(e)) { drawPic(g, e, x, y, size * 1.05); return; }
  const count = glyphs(e);
  if (count > 1) size *= 1.25 / count; // "🟫💦": several emoji share the space of one
  g.save();
  g.font = `${size}px ${EMOJI}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#000"; // colour emoji ignore the colour but not its alpha: never inherit a see-through fill
  if (shadow) {
    g.shadowColor = "rgba(20,30,60,.35)";
    g.shadowBlur = size * 0.18;
    g.shadowOffsetY = size * 0.06;
  }
  g.fillText(e, x, y + size * 0.04);
  g.restore();
}
/** Glossy rounded card (buttons, tiles, bricks). */
export function card(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, o: { fill?: string; fill2?: string; border?: string; r?: number; shadow?: number; glow?: string; alpha?: number } = {}): void {
  const r = o.r ?? 18;
  g.save();
  if (o.alpha != null) g.globalAlpha = o.alpha;
  g.shadowColor = o.glow ?? "rgba(15,25,60,.30)";
  g.shadowBlur = o.glow ? 22 : (o.shadow ?? 14);
  g.shadowOffsetY = o.glow ? 0 : 5;
  rr(g, x, y, w, h, r);
  g.fillStyle = lin(g, x, y, x, y + h, [[0, o.fill ?? "#ffffff"], [1, o.fill2 ?? "#dfe9ff"]]);
  g.fill();
  g.shadowColor = "transparent";
  g.lineWidth = 3;
  g.strokeStyle = o.border ?? "rgba(255,255,255,.9)";
  g.stroke();
  // top gloss
  rr(g, x + 4, y + 4, w - 8, h * 0.42, Math.max(4, r - 4));
  g.fillStyle = "rgba(255,255,255,.35)";
  g.fill();
  g.restore();
}

// WORD BOARDS AND THEIR RINGS. A ring that marks a choice is a circle around a picture; around a written word it follows the word's board, or it would run across the letters. The boards of this picture and of the last one, on the glass:
type Board = { x: number; y: number; w: number; h: number; anchor?: number };
let boards: Board[] = [], older: Board[] = [];
export const newFrame = (): void => { older = boards; boards = []; shown = plates; plates = []; };
function boardAt(g: CanvasRenderingContext2D, x: number, y: number): Board | undefined { const m = g.getTransform(), X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f, near = (b: Board) => Math.abs((b.anchor ?? b.x) - X) < b.h && Math.abs(b.y - Y) < b.h * 0.6; return boards.find(near) ?? older.find(near); }
function noteBoard(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, anchor?: number): void { const m = g.getTransform(); boards.push({ anchor, x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f, w: (w / 2) * Math.hypot(m.a, m.b), h: (h / 2) * Math.hypot(m.c, m.d) }); }
/** Strokes the ring (x, y, r) around the word board that lies there, in the colour and width already set; `frac` = how much of it. False: no word there, or the ring is wide enough: draw the circle. */
export function ringBoard(g: CanvasRenderingContext2D, x: number, y: number, r: number, frac = 1): boolean {
  const b = r < 115 ? boardAt(g, x, y) : undefined; if (!b) return false;
  const m = g.getTransform(), kx = Math.hypot(m.a, m.b), ky = Math.hypot(m.c, m.d); if (r * Math.min(kx, ky) > b.w + 3 * ky) return false;
  if (Math.abs(m.b) > 0.02 * kx) return true; // a turning ring: not around a word
  // The plate can shift inward at an edge. Follow its offset while the
  // target moves instead of drawing the ring through the end of the word.
  if (b.anchor != null) x += (b.x - b.anchor) / m.a;
  const w = b.w / ky + 7, h = b.h / ky + 7, k = Math.min(h, 24), round = 4 * (w + h) - 8 * k + 2 * Math.PI * k;
  g.save(); g.translate(x, y); g.scale(ky / kx, 1); if (frac < 1) g.setLineDash([Math.max(0, frac) * round, round]); rr(g, -w, -h, w * 2, h * 2, k); g.stroke(); g.restore(); return true;
}
/** What stands on an answer plate for a word without a picture: the first sense only ("weight; peso (coin)" -> "weight"); clash.ts sees to it that two answers never share one. */
export const meaning = (en: string): string => en.replace(/(\S|^)\/(?!\s)/, "$1,").split(/[,;(]/)[0].replace(/\s+/g, " ").trim() || en;
/** The answers drawn in the picture on the glass, for the inspector (scripts/inspect/games.cjs): none of them may be an empty plate (owner, 26 Dec: "Words are spoken but there's nothing"). */
export type Plate = { object?: ObjectKind; x: number; y: number; w: number; h: number; pic: boolean; label: string; /** height of its letters */ fs?: number; /** the light board under them: half its width and half its height */ board?: [number, number]; /** where its thing stands, before the board was moved into its room */ mid?: number; /** the height of its row, when the word had to step out of it */ row?: number };
let plates: Plate[] = [], shown: Plate[] = [];
export const platesNow = (): Plate[] => shown;
function notePlate(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, pic: boolean, label: string, fs?: number, object?: ObjectKind): void { const m = g.getTransform(); if (g.globalAlpha > 0.6) { const p = { object, x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f, w: w * Math.hypot(m.a, m.b), h: h * Math.hypot(m.c, m.d), pic, label, fs: fs && fs * Math.hypot(m.c, m.d) } as Plate, under = boards[boards.length - 1]; if (!pic && under && Math.abs(under.x - p.x) < 1 && Math.abs(under.y - p.y) < 1) p.board = [under.w, under.h]; if (!pic && stands !== undefined) { p.mid = stands; stands = undefined; } if (!pic && stepped !== undefined) p.row = stepped; stepped = undefined; plates.push(p); (globalThis as { plate_?: (g: CanvasRenderingContext2D, p: Plate) => void }).plate_?.(g, p); } }
/** An answer is written past the "only what can be heard" filter of the board (heard.ts, engine.ts): the English meaning has no clip, and an answer without letters can not be played. */
const writer = (g: CanvasRenderingContext2D): ((t: string, x: number, y: number) => void) => (g as CanvasRenderingContext2D & { always?: (t: string, x: number, y: number) => void }).always ?? ((t, x, y) => g.fillText(t, x, y));
/**
 * EVERY WRITTEN ANSWER KEEPS TO ITS OWN ROOM (29 Dec 2026, seen in Gemas: "to dedicate" lay half under "reason"). The board of a word may reach to the middle between it and its neighbour
 * of the last picture, and to the edge of the glass, never further. Glass pixels: how far to the left and to the right of its middle. The room changes softly, so nothing jumps when things fly past each other.
 */
let stands: number | undefined, stepped: number | undefined;
const rooms = new Map<string, { l: number; r: number; at: number; x: number; y: number }>();
function roomFor(g: CanvasRenderingContext2D, label: string, x: number, y: number, half: number, row?: { centers: readonly number[]; scale: number; rim: number }): [number, number] {
  const m = g.getTransform(), X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f, H = half * Math.hypot(m.c, m.d), W = g.canvas.width, gap = 0.006 * W, now = performance.now(); stands = X;
  if (X < 0 || X > W || Math.abs(m.b) > 0.05 * Math.hypot(m.a, m.b)) return [1e6, 1e6]; // still outside, or it turns
  let l = X - gap, r = W - X - gap;
  // A row knows all its centres even on the first frame. Use their live
  // midpoints, including the horizontal scale removed for upright letters.
  // A previous frame or interpolation would let an incoming card cover ink.
  if (row) {
    const k = Math.hypot(m.a, m.b);
    l -= row.rim;
    r -= row.rim;
    for (const center of row.centers) {
      const d = (center - x) * row.scale;
      const free = (Math.abs(d) - gap) / 2 - row.rim;
      if (d < 0) l = Math.min(l, free);
      if (d > 0) r = Math.min(r, free);
    }
    return [Math.max(0, l) / k, Math.max(0, r) / k];
  }
  for (const o of shown) {
    const d = (o.mid ?? o.x) - X, oy = o.row ?? o.y, high = o.pic ? o.h / 2 : (o.board?.[1] ?? o.h / 2); // who stepped out of the row still belongs to it: else both would come back at once and tremble
    if ((o.label === label && Math.hypot(d, oy - Y) < 0.12 * W) || Math.abs(d) < 0.03 * W || Math.abs(oy - Y) > H + high) continue; // itself, a pile, or another row
    const free = o.pic ? Math.abs(d) - o.w * 0.62 - gap : Math.abs(d) / 2 - gap / 2;
    if (d > 0) r = Math.min(r, free); else l = Math.min(l, free);
  }
  const key = label, was = rooms.get(key); if (rooms.size > 90) rooms.clear();
  if (was && now - was.at < 250 && Math.hypot(was.x - X, was.y - Y) < 0.12 * W) { const k = Math.min(1, (now - was.at) / 130); l = was.l + (l - was.l) * k; r = was.r + (r - was.r) * k; }
  rooms.set(key, { l, r, at: now, x: X, y: Y });
  const k = Math.hypot(m.a, m.b); return [Math.max(0, l) / k, Math.max(0, r) / k];
}
/** A long word that has no room between its neighbours may cover the empty ground beside it, but never leaves the glass ("understanding" lost its first letter in the maze). */
function onGlass(g: CanvasRenderingContext2D, x: number, y: number, half: number): number {
  const m = g.getTransform(), k = Math.hypot(m.a, m.b), X = m.a * x + m.c * y + m.e, W = g.canvas.width, h = half * k + 3;
  return X < 0 || X > W || h * 2 > W || Math.abs(m.b) > 0.05 * k ? x : x + (Math.max(0, h - X) - Math.max(0, X + h - W)) / k;
}
/** Where a word goes that is too long for its room: one step up, or down when a neighbour of this very picture already went up (both went up in the pyramid: "neverthele psychological"). */
function stepAside(g: CanvasRenderingContext2D, x: number, y: number, broad: number, tall: number): number {
  const m = g.getTransform(), kx = Math.hypot(m.a, m.b), ky = Math.hypot(m.c, m.d), X = m.a * x + m.c * y + m.e, Y = m.b * x + m.d * y + m.f; stepped = Y;
  for (const d of [-1, 1, -2]) if (!plates.some((o) => !o.pic && Math.abs(o.x - X) < (broad * kx) / 2 + (o.board?.[0] ?? o.w / 2) && Math.abs(o.y - Y - d * tall * ky) < (tall * ky) / 2 + (o.board?.[1] ?? o.h / 2) - 2)) return d * tall;
  return -tall;
}
/** The words in at most three lines, in the biggest letters that fit. Whole words, never cut. */
function fitLines(g: CanvasRenderingContext2D, label: string, width: number, high: number, most: number): { lines: string[]; font: number; wide: number } {
  const words = label.trim().split(/\s+/); let best = { lines: [label], font: 0, wide: 0 }; g.font = `800 100px ${FONT}`; const size = (s: string) => g.measureText(s).width / 100;
  for (let n = 1; n <= Math.min(3, words.length); n++) {
    let lines: string[] = []; // the most even division into n lines
    const cut = (from: number, left: number, done: string[]): void => { if (left === 1) { const l = [...done, words.slice(from).join(" ")]; if (!lines.length || Math.max(...l.map(size)) < Math.max(...lines.map(size))) lines = l; return; } for (let i = from + 1; i <= words.length - left + 1; i++) cut(i, left - 1, [...done, words.slice(from, i).join(" ")]); };
    cut(0, n, []); const wide = Math.max(...lines.map(size)), font = Math.min(most, width / wide, high / (n * 1.08 + 0.5));
    if (font > best.font * 1.04) best = { lines, font, wide: wide * font };
  }
  return best;
}
/** Letters under 10.5 real pixels cannot be read on a phone: this is that height in the units of the drawing. A long word may then stand out a little over its plate. */
const ratio = { c: null as HTMLCanvasElement | null, h: 0, at: 0, k: 1 };
function readable(g: CanvasRenderingContext2D): number {
  const c = g.canvas, now = performance.now();
  if (ratio.c !== c || ratio.h !== c.height || now - ratio.at > 700) { ratio.c = c; ratio.h = c.height; ratio.at = now; ratio.k = (c.getBoundingClientRect().height || c.height) / Math.max(1, c.height); }
  const m = g.getTransform(); return 10.5 / Math.max(1e-3, Math.hypot(m.c, m.d) * ratio.k);
}
type ItemStyle = { hl?: number; alpha?: number; tint?: string; box?: number; bare?: boolean; row?: readonly number[] };
/** GameCtx.item forwards the drawing style after choosing picture or meaning. */
export const rowCard = (row: readonly number[], highlight = false, box?: number): ItemStyle => ({ row, hl: +highlight, box });

/** A quiz item: picture (w2p) or Spanish word chip (p2w). */
export function drawItem(g: CanvasRenderingContext2D, w: Word, mode: "w2p" | "p2w" | "w2e" | "e2w", x: number, y: number, size: number, o: ItemStyle = {}, kind?: ObjectKind, time = 0, mount?: ReturnType<typeof mounting>): void {
  if (mode === "w2p" && (!w.emoji || !picWanted(w.emoji))) mode = "w2e"; // its picture is still on the way: its meaning, never an empty ball and never the answer itself
  g.save();
  // A tall phone stretches the board: draw answer cards in their natural proportions.
  const m = g.getTransform(), q = Math.hypot(m.a, m.b) / Math.max(1e-4, Math.hypot(m.c, m.d));
  if (q < 0.95) { g.translate(x, y); g.scale(1, q); g.translate(-x, -y); }
  // Sideways a unit is wide: letters are drawn in their true shape and the room for them is as many times wider, so a long word is as big as a short one and its board is only as wide as the word.
  const K = 1.2, L = q > 1.1 && mode !== "w2p" ? q / K : 1;
  if (L !== 1) { g.translate(x, y); g.scale(1 / L, K); g.translate(-x, -y); }
  if (o.alpha != null) g.globalAlpha = o.alpha;
  if (mode === "w2p") {
    if (kind) {
      // The scene can be stretched to the phone. Keep paintings round without
      // changing the game's input coordinates or taking more than its slot.
      g.save();
      if (q > 1.05) {
        g.translate(x,y); g.scale(1/q, 1); g.translate(-x,-y);
      }
      if(mount)socket(g,mount,x,y,size,time);
      if (paintObject(g,w.emoji,kind,x,y,size,time,!!o.hl)) {
        notePlate(g,x,y,size*.82,size*.82,true,w.es,undefined,kind);
        g.restore();
        g.restore();
        return;
      }
      g.restore();
    }
    g.beginPath();
    g.arc(x, y, size * 0.56, 0, Math.PI * 2);
    g.fillStyle = lin(g, x, y - size / 2, x, y + size / 2, [[0, "#ffffff"], [1, o.tint ?? "#dbe8ff"]]);
    g.shadowColor = o.hl ? "#ffd93d" : "rgba(15,25,60,.3)";
    g.shadowBlur = o.hl ? 26 : 12;
    g.shadowOffsetY = o.hl ? 0 : 4;
    g.fill();
    g.shadowColor = "transparent";
    g.lineWidth = o.hl ? 5 : 3;
    g.strokeStyle = o.hl ? "#ffd93d" : "rgba(255,255,255,.95)";
    g.stroke();
    emoji(g, w.emoji, x, y, size * (isOwn(w.emoji) ? 0.95 : 0.7));
    notePlate(g, x, y, size * 0.76, size * 0.76, true, w.es);
  } else {
    // Measure before correcting the letter aspect ratio. A row's focus
    // ring is seven units outside the plate with a six-unit stroke.
    const row = o.row && { centers: o.row, scale: Math.hypot(m.a, m.b), rim: 10 * Math.hypot(m.c, m.d) };
    // Text chip: Spanish (p2w / e2w) or the English meaning (w2e).
    const label = mode === "w2e" ? meaning(w.en) : displayName(w.es);
    // A compact board cell has no room for the usual double-width word chip.
    if (o.box) {
      const width = o.box * L, high = o.box * (L === 1 ? 1 : 0.92);
      // Fit whole words, including long vocabulary and accented phrases.
      const words = label.trim().split(/\s+/);
      let font = o.box * .32;
      const lines: string[] = [];
      for (;;) {
        lines.length = 0;
        g.font = `800 ${font}px ${FONT}`;
        let line = "";
        let fits = true;
        for (const word of words) {
          if (g.measureText(word).width > width * .91) { fits = false; break; }
          const next = line ? line + " " + word : word;
          if (line && g.measureText(next).width > width * .91) {
            lines.push(line);
            line = word;
          } else line = next;
        }
        if (line) lines.push(line);
        if (fits && lines.length * font * 1.08 <= high * .94) break;
        font *= .91;
      }
      const least = readable(g), [l, r] = o.bare ? [1e6, 1e6] : roomFor(g, label, x, y, Math.max(high * 0.5, font), row);
      if (font < least) { // as big as it must be to be read, as long as it does not run into its neighbours
        g.font = `800 ${font}px ${FONT}`;
        const broadest = Math.max(...lines.map((l) => g.measureText(l).width));
        font = Math.min(least, font * Math.max(1, (o.bare ? width * 0.97 : Math.max(width * 1.3, Math.min(width * 2.2, (l + r) * 0.86))) / broadest), Math.max(font, (high * 1.15) / (lines.length * 1.08))); g.font = `800 ${font}px ${FONT}`;
      }
      if (!o.bare) font = Math.max(font, least * 0.86); // under this nothing can be read: the board grows, or fitLines divides it
      // Dark letters always lie on their own light board: the same in every game, on every ground.
      g.font = `800 ${font}px ${FONT}`;
      let broadest = Math.max(...lines.map((l) => g.measureText(l).width));
      const plank = (): [number, number] => [Math.min(Math.max(width * 1.08, broadest + font * 0.5), broadest + font * 0.9), lines.length * font * 1.08 + font * 0.5];
      let [broad, tall] = plank();
      if (!o.bare) {
        if (broad > l + r) { // more lines or smaller letters, down to what can still be read
          const f = fitLines(g, label, (l + r) * 0.92, Math.max(tall, high), font); font = Math.max(f.font, least * 0.86); lines.splice(0, 9, ...f.lines); g.font = `800 ${font}px ${FONT}`; broadest = Math.max(...lines.map((s) => g.measureText(s).width)); [broad, tall] = plank(); broad = Math.max(broadest + font * 0.4, Math.min(broad, l + r));
        }
        if (broad > (l + r) * 1.03) y += stepAside(g, x, y, broad, tall); // five long words side by side: this one stands a step higher
        if (l < 1e5) x = onGlass(g, Math.min(Math.max(x, x - l + broad / 2), x + r - broad / 2), y, broad / 2);
      }
      if (!o.bare) noteBoard(g, x, y, broad, tall, row && stands);
      if (!o.bare) card(g, x - broad / 2, y - tall / 2, broad, tall, { fill: "#fffaf0", fill2: "#ffeccb", r: Math.min(tall / 2, font * 0.5), glow: o.hl ? "#ffd93d" : undefined });
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = "#112440";
      const write = writer(g);
      for (let i = 0; i < lines.length; i++) write(lines[i], x, y + (i - (lines.length - 1) / 2) * font * 1.08);
      notePlate(g, x, y, Math.max(...lines.map((l) => g.measureText(l).width)), lines.length * font, false, label, font);
      g.restore();
      return;
    }
    g.font = `800 ${size * 0.4}px ${FONT}`;
    const tw = Math.max(size * 0.9, g.measureText(label).width + size * 0.45);
    const most0 = size * 2.3 * L, fs0 = tw > most0 ? size * 0.4 * (most0 / tw) : size * 0.4, fs = Math.max(fs0, Math.min(readable(g), size * 0.5, fs0 * 1.35), readable(g) * 0.86 /* "representative" in the maze stood at 8 px */), most = most0 * Math.max(1, fs / fs0);
    g.font = `800 ${fs}px ${FONT}`;
    const [l, r] = roomFor(g, label, x, y, size * 0.34, row);
    let ww = Math.min(most, Math.max(size * 0.9, g.measureText(label).width + size * 0.45)), tall = size * 0.68, lines = [label], font = fs;
    if (ww > l + r) {
      const f = fitLines(g, label, (l + r) * 0.9, size * 0.95, fs); lines = f.lines; font = Math.max(f.font, readable(g) * 0.86); g.font = `800 ${font}px ${FONT}`;
      ww = Math.max(Math.max(...lines.map((s) => g.measureText(s).width)) + font * 0.4, Math.min(ww, l + r)); tall = Math.max(tall, lines.length * font * 1.08 + font * 0.5);
    }
    if (ww > (l + r) * 1.03) y += stepAside(g, x, y, ww, tall);
    if (l < 1e5) x = onGlass(g, Math.min(Math.max(x, x - l + ww / 2), x + r - ww / 2), y, ww / 2);
    noteBoard(g, x, y, ww, tall, row && stands);
    card(g, x - ww / 2, y - tall / 2, ww, tall, { fill: "#ffffff", fill2: o.tint ?? (mode === "w2e" ? "#ffeccf" : "#e6efff"), r: size * 0.3, glow: o.hl ? "#ffd93d" : undefined });
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#1f2a44"; const write = writer(g);
    lines.forEach((s, i) => write(s, x, y + 1 + (i - (lines.length - 1) / 2) * font * 1.08));
    notePlate(g, x, y, Math.max(...lines.map((s) => g.measureText(s).width)), lines.length * font, false, label, font);
  }
  g.restore();
}

// ------------------------------------------------------------------ FX
type P = { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string; s: number; rot: number; vr: number; shape: number };
export class FX {
  ps: P[] = [];
  pops: Array<{ x: number; y: number; t: string; c: string; life: number }> = [];
  burst(x: number, y: number, c = "#ffd93d", n = 16, reward = false): void {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = 90 + Math.random() * 260;
      this.ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life: 0, max: 0.6 + Math.random() * 0.5, c, s: 4 + Math.random() * 6, rot: 0, vr: 0, shape: reward && i < 2 ? 2 : 0 });
    }
  }
  confetti(W: number): void {
    const cols = ["#ff6b6b", "#ffd93d", "#4ecdc4", "#74b9ff", "#a29bfe", "#55efc4"];
    for (let i = 0; i < 90; i++)
      this.ps.push({ x: Math.random() * W, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 120, vy: 120 + Math.random() * 240, life: 0, max: 2.4 + Math.random(), c: cols[i % cols.length], s: 8 + Math.random() * 8, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10, shape: 1 });
  }
  popup(x: number, y: number, t: string, c = "#ffffff"): void {
    this.pops.push({ x, y, t, c, life: 0 });
  }
  update(dt: number): void {
    for (const p of this.ps) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.shape ? 60 : 420) * dt;
      p.rot += p.vr * dt;
    }
    this.ps = this.ps.filter((p) => p.life < p.max);
    for (const q of this.pops) q.life += dt;
    this.pops = this.pops.filter((q) => q.life < 1.1);
  }
  draw(g: CanvasRenderingContext2D): void {
    for (const p of this.ps) {
      g.save();
      g.globalAlpha = clamp(1 - p.life / p.max, 0, 1);
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.fillStyle = p.c;
      if (p.shape === 2) jewel(g, 14 + p.s, p.life);
      else if (p.shape) g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      else {
        g.beginPath();
        g.arc(0, 0, p.s * (1 - p.life / p.max * 0.5), 0, 6.283);
        g.fill();
      }
      g.restore();
    }
    for (const q of this.pops) {
      const k = q.life / 1.1, m = g.getTransform(), wide = Math.hypot(m.a, m.b) / Math.max(1e-4, Math.hypot(m.c, m.d)), y = q.y - easeOut(k) * 70;
      g.save(); g.translate(q.x, y); g.scale(1.15 / wide, 1.15); // the letters keep their shape on every glass
      txt(g, q.t, 0, 0, { size: 38, color: q.c, stroke: "rgba(20,30,70,.85)", sw: 8, alpha: 1 - k * k, shadow: true });
      g.restore();
    }
  }
}

// ------------------------------------------------------------------ scenery
export type Pal = { top: string; mid: string; bot: string; h1: string; h2: string; ground: string; sun?: string; stars?: boolean };
export const PAL: Record<string, Pal> = {
  meadow: { top: "#6ec6ff", mid: "#bfe8ff", bot: "#fff4d6", h1: "#a5e08f", h2: "#6fcf7f", ground: "#4fb866", sun: "#fff3a8" },
  sunset: { top: "#5b4fa8", mid: "#f58aa8", bot: "#ffd29c", h1: "#8a5fa0", h2: "#5e4a8c", ground: "#3f3470", sun: "#ffe2a8" },
  night: { top: "#0d1740", mid: "#233a7a", bot: "#4a63a8", h1: "#2a3f7a", h2: "#1d2f66", ground: "#16244f", stars: true, sun: "#e8f0ff" },
  water: { top: "#4cc3ff", mid: "#8fe0ff", bot: "#d5f6ff", h1: "#5ec7e8", h2: "#34a9d6", ground: "#1f86b8", sun: "#fffbd0" },
  desert: { top: "#ffb067", mid: "#ffd79a", bot: "#fff0cf", h1: "#f0c27a", h2: "#e3a85a", ground: "#cf9144", sun: "#fff6c8" },
  cave: { top: "#2a2142", mid: "#40335f", bot: "#5b4a80", h1: "#4a3d6e", h2: "#352b55", ground: "#251d3d", stars: true },
  castle: { top: "#7d93c9", mid: "#b8c6e8", bot: "#eef0fb", h1: "#98a8c8", h2: "#7d8db0", ground: "#5d6c8f", sun: "#fff" },
  snow: { top: "#9ad7ff", mid: "#d6f0ff", bot: "#ffffff", h1: "#e6f4ff", h2: "#cfe6f7", ground: "#b8d6ea", sun: "#fff" },
};
export function hills(g: CanvasRenderingContext2D, W: number, base: number, amp: number, color: string, seed: number, scroll = 0): void {
  const r = rng(seed);
  const a = r() * 6, b = r() * 6, f = 0.004 + r() * 0.004;
  g.beginPath();
  g.moveTo(0, base + 400);
  for (let x = 0; x <= W; x += 12) g.lineTo(x, base + Math.sin((x + scroll) * f + a) * amp + Math.sin((x + scroll) * f * 2.3 + b) * amp * 0.4);
  g.lineTo(W, base + 400);
  g.closePath();
  g.fillStyle = color;
  g.fill();
}
export function cloud(g: CanvasRenderingContext2D, x: number, y: number, s: number, a = 0.9): void {
  g.save();
  g.globalAlpha = a;
  g.fillStyle = "#fff";
  g.shadowColor = "rgba(90,120,180,.25)";
  g.shadowBlur = 14;
  g.beginPath();
  g.ellipse(x, y, 60 * s, 24 * s, 0, 0, 6.283);
  g.ellipse(x - 34 * s, y + 6 * s, 34 * s, 20 * s, 0, 0, 6.283);
  g.ellipse(x + 38 * s, y + 8 * s, 38 * s, 20 * s, 0, 0, 6.283);
  g.ellipse(x + 6 * s, y - 16 * s, 34 * s, 22 * s, 0, 0, 6.283);
  g.fill();
  g.restore();
}
/** Full-canvas themed backdrop. */
export function backdrop(g: CanvasRenderingContext2D, W: number, H: number, kind: keyof typeof PAL | string, t: number): void {
  if (drawBg(g, PAL[kind] ? kind : "meadow", 0, 0, W, H, Math.sin(t * 0.05) * 30)) return; // our own painting; the drawn land below is only seen while it loads
  const p = PAL[kind] ?? PAL.meadow;
  g.fillStyle = lin(g, 0, 0, 0, H, [[0, p.top], [0.55, p.mid], [1, p.bot]]);
  g.fillRect(0, 0, W, H);
  if (p.stars) {
    const r = rng(7);
    for (let i = 0; i < 60; i++) {
      const tw = 0.5 + 0.5 * Math.sin(t * 2 + i);
      g.fillStyle = `rgba(255,255,255,${0.25 + tw * 0.6})`;
      g.beginPath();
      g.arc(r() * W, r() * H * 0.6, 1 + r() * 2, 0, 6.283);
      g.fill();
    }
  }
  if (p.sun) {
    const gr = g.createRadialGradient(W * 0.8, 150, 10, W * 0.8, 150, 150);
    gr.addColorStop(0, p.sun);
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(W * 0.8 - 160, -10, 320, 320);
  }
  cloud(g, ((t * 14) % (W + 300)) - 120, 230, 1.0, 0.7);
  cloud(g, ((t * 9 + 400) % (W + 300)) - 120, 330, 0.7, 0.55);
  hills(g, W, H - 420, 40, p.h1, 11, t * 4);
  hills(g, W, H - 300, 50, p.h2, 23, t * 8);
  g.fillStyle = lin(g, 0, H - 200, 0, H, [[0, p.ground], [1, "rgba(0,0,0,.25)"]]);
  g.fillRect(0, H - 200, W, 200);
}

// ------------------------------------------------------------------ people
export const SKINS = ["#ffe2c6", "#f1c08f", "#cf9266", "#9a6440", "#6b4128"];
export type Look = {
  skin: string; hair: string; style: "short" | "long" | "bun" | "hood" | "bald";
  art?: { n: number; who: "boy" | "girl" }; robe: string; rags?: boolean; burden?: number; worn?: string[]; tiers?: Record<string, number>; hat?: string; faith?: boolean;
};
export function pilgrimLook(gender: "boy" | "girl" | null, skin: number, stage: number, tiers: Record<string, number>): Look {
  const girl = gender === "girl";
  return {
    skin: SKINS[skin] ?? SKINS[1],
    hair: girl ? "#7a4a2a" : "#4a3020",
    style: girl ? "long" : "short",
    robe: stage >= 1 ? "#ffffff" : "#8a6a4a",
    rags: stage < 1,
    burden: stage < 1 ? 1 : 0,
    worn: Object.keys(tiers).filter((k) => tiers[k] > 0),
    tiers,
    art: { n: heroStageOf(stage, tiers), who: gender === "girl" ? "girl" : "boy" },
  };
}
export function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => clamp(Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k), 0, 255);
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
/** Armor materials, tier 1 (wood) … 8 (glorious gold): base, shadow, highlight, trim. */
const MAT: Array<{ b: string; d: string; l: string; t: string }> = [
  { b: "#a8733f", d: "#6e4a26", l: "#c99a62", t: "#6e4a26" }, // wood
  { b: "#c98a3b", d: "#8a5a1e", l: "#f0b765", t: "#f6d28a" }, // bronze
  { b: "#8f98a6", d: "#566070", l: "#c0c8d4", t: "#3f4652" }, // iron
  { b: "#c4cedd", d: "#7d8aa0", l: "#f4f7fb", t: "#5b6b86" }, // steel
  { b: "#e8edf5", d: "#98a5ba", l: "#ffffff", t: "#4f8cf0" }, // silver of the Word (royal blue trim)
  { b: "#f6f2e6", d: "#b9b09a", l: "#ffffff", t: "#e3b84a" }, // holy silver (white and gold)
  { b: "#ffcf3f", d: "#b8860b", l: "#fff1a8", t: "#ff9d00" }, // gold
  { b: "#ffe680", d: "#e0a000", l: "#ffffff", t: "#fff3b0" }, // celestial gold
];
const metal = (g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, m: { b: string; d: string; l: string }) => lin(g, x0, y0, x1, y1, [[0, m.l], [0.45, m.b], [1, m.d]]);
const gem = (g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) => {
  g.fillStyle = c; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.fill();
  g.fillStyle = "rgba(255,255,255,.7)"; g.beginPath(); g.moveTo(x - r * 0.1, y - r * 0.8); g.lineTo(x + r * 0.5, y - r * 0.1); g.lineTo(x - r * 0.1, y - r * 0.2); g.closePath(); g.fill();
};
/** Painted hero art (public/hero/body-N.webp, transparent cut-outs). Missing files simply fall back to the vector hero. */
const heroBase = (): string => (typeof window !== "undefined" && (window as unknown as { __HERO_BASE?: string }).__HERO_BASE) || "/hero/";
const sprites = new Map<string, HTMLImageElement | null>();
export function heroSprite(n: number, who: "boy" | "girl"): HTMLImageElement | null {
  if (typeof Image === "undefined") return null;
  const key = `${who}/${n}`;
  let v = sprites.get(key);
  if (v === undefined) {
    const im = new Image();
    im.onerror = () => sprites.set(key, null);
    im.src = `${heroBase()}${who === "girl" ? "girl/" : ""}body-${n}.webp`;
    sprites.set(key, im);
    v = im;
  }
  return v && v.complete && v.naturalWidth > 0 ? v : null;
}
/** A limb as a tapered capsule from (x0,y0) to (x1,y1). */
function limb(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, w0: number, w1: number, fill: string | CanvasGradient): void {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
  g.fillStyle = fill;
  g.beginPath();
  g.moveTo(x0 + (nx * w0) / 2, y0 + (ny * w0) / 2); g.lineTo(x1 + (nx * w1) / 2, y1 + (ny * w1) / 2);
  g.lineTo(x1 - (nx * w1) / 2, y1 - (ny * w1) / 2); g.lineTo(x0 - (nx * w0) / 2, y0 - (ny * w0) / 2);
  g.closePath(); g.fill();
  g.beginPath(); g.arc(x0, y0, w0 / 2, 0, 6.283); g.arc(x1, y1, w1 / 2, 0, 6.283); g.fill();
}

/** Head, face and hair: adult proportions (the head is ≈ 1/6 of the height). Centre (0,-130). */
function head(g: CanvasRenderingContext2D, L: Look, t: number): void {
  const blink = Math.sin(t * 1.7) > 0.985 ? 0.2 : 1;
  const hc = L.hair, hd = shade(L.hair, -0.35), hl = shade(L.hair, 0.28);
  // hair behind the head
  if (L.style === "long") {
    g.fillStyle = hc; g.beginPath(); g.moveTo(-12, -138); g.quadraticCurveTo(-17, -110, -13, -92); g.lineTo(-3, -96); g.lineTo(3, -96); g.lineTo(13, -92); g.quadraticCurveTo(17, -110, 12, -138); g.closePath(); g.fill();
    g.fillStyle = hd; g.beginPath(); g.moveTo(-13, -100); g.quadraticCurveTo(-8, -94, 0, -96); g.quadraticCurveTo(8, -94, 13, -100); g.lineTo(13, -92); g.lineTo(-13, -92); g.closePath(); g.fill();
  }
  if (L.style === "hood") { g.fillStyle = shade(L.robe, -0.12); g.beginPath(); g.ellipse(0, -128, 17, 19, 0, 0, 6.283); g.fill(); }
  // neck
  g.fillStyle = shade(L.skin, -0.16); rr(g, -4.6, -121, 9.2, 11, 3); g.fill();
  // ears
  g.fillStyle = shade(L.skin, -0.06); g.beginPath(); g.arc(-11.2, -129, 2.7, 0, 6.283); g.arc(11.2, -129, 2.7, 0, 6.283); g.fill();
  // face: a defined jaw
  g.fillStyle = lin(g, -10, -144, 10, -114, [[0, shade(L.skin, 0.08)], [0.6, L.skin], [1, shade(L.skin, -0.14)]]);
  g.beginPath(); g.moveTo(-11, -133); g.quadraticCurveTo(-11.4, -144, 0, -144.5); g.quadraticCurveTo(11.4, -144, 11, -133);
  g.quadraticCurveTo(10.8, -121, 4.2, -116.6); g.quadraticCurveTo(0, -115.2, -4.2, -116.6); g.quadraticCurveTo(-10.8, -121, -11, -133); g.closePath(); g.fill();
  // hair on top
  if (L.style !== "bald" && L.style !== "hood") {
    g.fillStyle = hc;
    g.beginPath(); g.moveTo(-12.4, -131); g.quadraticCurveTo(-14, -148, 0, -148.5); g.quadraticCurveTo(14, -148, 12.4, -131);
    g.quadraticCurveTo(11.2, -138, 6, -139.6); g.quadraticCurveTo(1.5, -134.5, -3, -139.4); g.quadraticCurveTo(-9, -137, -12.4, -131); g.closePath(); g.fill();
    g.fillStyle = hl; g.beginPath(); g.moveTo(-6, -146); g.quadraticCurveTo(0, -149, 7, -145); g.quadraticCurveTo(0, -146.5, -6, -146); g.fill();
    if (L.style === "long") { g.fillStyle = hc; g.beginPath(); g.moveTo(-12.4, -133); g.quadraticCurveTo(-14.6, -118, -12.5, -108); g.lineTo(-9.5, -110); g.quadraticCurveTo(-11, -122, -9.5, -133); g.closePath(); g.fill(); g.beginPath(); g.moveTo(12.4, -133); g.quadraticCurveTo(14.6, -118, 12.5, -108); g.lineTo(9.5, -110); g.quadraticCurveTo(11, -122, 9.5, -133); g.closePath(); g.fill(); }
    if (L.style === "bun") { g.beginPath(); g.arc(0, -153, 6.4, 0, 6.283); g.fill(); g.fillStyle = hl; g.beginPath(); g.arc(-1.8, -154.5, 2.2, 0, 6.283); g.fill(); }
    if (L.style === "short") { g.fillStyle = hc; g.beginPath(); g.moveTo(8, -146); g.quadraticCurveTo(15, -144, 14.5, -134); g.lineTo(11.5, -134); g.quadraticCurveTo(12, -140, 8, -144); g.closePath(); g.fill(); }
  }
  if (L.style === "hood") { g.strokeStyle = shade(L.robe, -0.3); g.lineWidth = 2; g.beginPath(); g.ellipse(0, -130, 12.4, 14.5, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke(); }
  // eyes, brows, nose, mouth: calm and determined
  g.fillStyle = "#2a1f2d";
  g.beginPath(); g.ellipse(-4.6, -130, 1.9, 2.5 * blink, 0, 0, 6.283); g.ellipse(4.6, -130, 1.9, 2.5 * blink, 0, 0, 6.283); g.fill();
  g.fillStyle = "rgba(255,255,255,.85)"; g.beginPath(); g.arc(-4, -131, 0.7, 0, 6.283); g.arc(5.2, -131, 0.7, 0, 6.283); g.fill();
  g.strokeStyle = hd; g.lineWidth = 1.5; g.lineCap = "round";
  g.beginPath(); g.moveTo(-8, -134.2); g.quadraticCurveTo(-5, -136, -2.4, -134.8); g.moveTo(8, -134.2); g.quadraticCurveTo(5, -136, 2.4, -134.8); g.stroke();
  g.strokeStyle = shade(L.skin, -0.3); g.lineWidth = 1.1; g.beginPath(); g.moveTo(0.4, -129); g.lineTo(1.2, -124.6); g.lineTo(-0.4, -124); g.stroke();
  g.strokeStyle = "#8a4040"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-3, -120.6); g.quadraticCurveTo(0, -119.2, 3, -120.8); g.stroke();
  g.fillStyle = "rgba(255,120,120,.14)"; g.beginPath(); g.ellipse(-7.5, -123.5, 2.8, 1.8, 0, 0, 6.283); g.ellipse(7.5, -123.5, 2.8, 1.8, 0, 0, 6.283); g.fill();
}

/**
 * The hero (and every villager): adult proportions, ≈150 units tall, feet at (0,0). `walk` 0..1 animates the stride; `face` ±1;
 * `fall` 0..1 drops the burden. Armor tiers 1–8 (wood → glorious gold) show on boots, breastplate + pauldrons + bracers, belt,
 * helmet, shield and sword; a full set of tier 4+ adds a cape that grows from crimson to radiant gold.
 */
export function person(g: CanvasRenderingContext2D, x: number, y: number, s: number, L: Look, t: number, o: { walk?: number; face?: number; fall?: number; glow?: boolean; pose?: HeroPose } = {}): void {
  const walk = o.walk ?? 0;
  const w = new Set(L.worn ?? []);
  const T = (k: string): number => L.tiers?.[k] ?? (w.has(k) ? 1 : 0);
  const sw = Math.sin(t * 11) * walk;
  const ALL = ["belt", "shoes", "breastplate", "shield", "helmet", "sword"];
  const setMin = ALL.every((k) => T(k) > 0) ? Math.min(...ALL.map(T)) : 0;
  const armored = w.size > 0;
  const bob = -Math.abs(Math.sin(t * 11)) * 3 * walk + Math.sin(t * 2) * 0.9 * (1 - walk);
  const robe = L.robe, rd = shade(robe, -0.22), rl = shade(robe, 0.12);
  g.save();
  g.translate(x, y);
  g.scale(s * (o.face ?? 1), s);
  // ground shadow
  g.fillStyle = "rgba(10,20,40,.3)"; g.beginPath(); g.ellipse(0, 1, 26, 7, 0, 0, 6.283); g.fill();
  if (o.glow) { const gr = g.createRadialGradient(0, -80, 10, 0, -80, 110); gr.addColorStop(0, "rgba(255,244,170,.7)"); gr.addColorStop(1, "rgba(255,244,170,0)"); g.fillStyle = gr; g.fillRect(-120, -200, 240, 230); }
  if (setMin >= 3) { // a full set: the better the set, the brighter the hero
    const k = setMin / 8, gr = g.createRadialGradient(0, -80, 8, 0, -80, 90 + k * 70);
    gr.addColorStop(0, `rgba(255,${230 - k * 40 | 0},${150 - k * 90 | 0},${0.22 + k * 0.45})`); gr.addColorStop(1, "rgba(255,230,150,0)");
    g.fillStyle = gr; g.fillRect(-180, -260, 360, 320);
    if (setMin >= 8) for (let i = 0; i < 8; i++) { const a = t * 1.6 + i * 0.8, r = 40 + (i % 3) * 13; g.fillStyle = `rgba(255,248,190,${0.5 + 0.4 * Math.sin(t * 5 + i)})`; g.beginPath(); g.arc(Math.cos(a) * r, -80 + Math.sin(a * 1.3) * 70, 2.4 + (i % 2), 0, 6.283); g.fill(); }
  }
  if (L.art && paintHero(g, o.pose ?? (walk > 0.15 ? running(t) : POSES.idle), { who: L.art.who, skin: L.skin, stage: L.rags ? 0 : 1, gear: L.tiers ?? {} }, t)) { g.restore(); return; }
  if (L.art) { g.restore(); return; } // the player is the painted hero (hero.ts) or, for the blink until his picture is there, nobody. What follows draws villagers only.
  count("flat");
  g.translate(0, bob);
  // ---- cape (behind everything): appears with a full set from tier 4
  if (setMin >= 4) {
    const cols: Array<[string, string]> = [["#c8374c", "#7a1426"], ["#c8374c", "#7a1426"], ["#4d79e0", "#1a2f80"], ["#ffb02e", "#b36b00"], ["#fff0a0", "#ffb300"]];
    const [c1, c2] = cols[Math.min(4, setMin - 4)];
    const sway = Math.sin(t * 3) * 3 + walk * 7 + Math.sin(t * 11) * walk * 2;
    g.save();
    if (setMin >= 8) { g.shadowColor = "#fff3a0"; g.shadowBlur = 16; }
    g.fillStyle = lin(g, 0, -108, 0, -22, [[0, c1], [1, c2]]);
    g.beginPath(); g.moveTo(-16, -108); g.lineTo(16, -108); g.quadraticCurveTo(26 + sway, -70, 24 + sway * 1.6, -26); g.quadraticCurveTo(10 + sway, -20, 0 + sway, -24); g.quadraticCurveTo(-10 + sway, -18, -24 + sway * 1.6, -26); g.quadraticCurveTo(-26 + sway, -70, -16, -108); g.closePath(); g.fill();
    g.strokeStyle = setMin >= 6 ? "#ffe27a" : "rgba(255,255,255,.35)"; g.lineWidth = 2; g.stroke();
    g.restore();
  }
  // ---- burden (rags stage)
  const fall = o.fall ?? 0;
  if ((L.burden ?? 0) > 0 || fall > 0) {
    g.save();
    g.translate(-25 - fall * 60, -88 + fall * fall * 70); g.rotate(-fall * 1.6);
    g.globalAlpha = 1 - fall * 0.9;
    g.fillStyle = lin(g, -20, -30, 20, 30, [[0, "#a67c4e"], [1, "#6a4a2a"]]); rr(g, -21, -32, 42, 60, 18); g.fill();
    g.strokeStyle = "#e9d6a6"; g.lineWidth = 3; g.beginPath(); g.moveTo(-21, -12); g.quadraticCurveTo(0, -4, 21, -12); g.stroke();
    g.strokeStyle = "#5a3a1a"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-8, -32); g.lineTo(-14, -48); g.moveTo(8, -32); g.lineTo(14, -48); g.stroke();
    g.restore();
  }
  // ---- legs & boots
  const ts = T("shoes"), ms = MAT[Math.max(0, ts - 1)];
  const legCol = L.rags ? "#7b5a3b" : armored ? "#cdbb8e" : shade(L.skin, -0.04);
  for (const sgn of [-1, 1]) {
    const sv = sgn * sw, ax = sgn * 6.4 + sv * 9, ay = -3 - Math.max(0, sv) * 6, kx = sgn * 6.4 + sv * 4.5, ky = -38 - Math.max(0, sv) * 3;
    limb(g, sgn * 6, -68, kx, ky, 12.4, 9.6, legCol);
    limb(g, kx, ky, ax, ay - 16, 9.6, 8.2, legCol);
    // boot
    const bootCol = ts ? ms.b : L.rags ? "#4a3322" : "#6b4a2b";
    if (ts >= 2 || (!ts && armored)) { limb(g, ax, ay - 30, ax, ay - 9, 9.6, 9.2, ts ? metal(g, ax - 5, 0, ax + 5, 0, ms) : bootCol); } // tall boot shaft
    else if (ts === 1) { g.strokeStyle = ms.d; g.lineWidth = 1.6; for (const k of [-24, -17]) { g.beginPath(); g.moveTo(ax - 4.6, ay + k * 0.9); g.lineTo(ax + 4.6, ay + k * 0.9 - 2); g.stroke(); } }
    g.fillStyle = bootCol; g.beginPath(); g.ellipse(ax + 2.6, ay, 8.6 + ts * 0.15, 4.6, 0, 0, 6.283); g.fill();
    g.fillStyle = ts ? ms.d : "#3a2614"; g.fillRect(ax - 5, ay + 2.6, 15, 2);
    if (ts) {
      g.fillStyle = ms.t; if (ts >= 2) g.fillRect(ax - 5.4, ay - 31, 10.8, 3.4); // cuff
      if (ts >= 4) { g.fillStyle = ms.l; rr(g, ax - 4.4, ay - 27, 8.8, 13, 3); g.fill(); } // shin guard
      if (ts >= 3) { g.fillStyle = ms.t; g.fillRect(ax - 5, ay - 13, 10, 2.2); }
      if (ts >= 7) { g.fillStyle = ts >= 8 ? "#ffffff" : ms.l; for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(ax - sgn * (7 + k * 2.6), ay - 16 - k * 3.4, 7.5 - k, 2.5, sgn * -0.55, 0, 6.283); g.fill(); } }
      if (ts >= 8) { g.fillStyle = "rgba(255,240,170,.35)"; g.beginPath(); g.ellipse(ax + 2, ay + 1, 17, 5, 0, 0, 6.283); g.fill(); }
    }
  }
  // ---- tunic / robe / rags
  const hemY = L.rags ? -36 : armored ? -46 : -22;
  g.fillStyle = lin(g, -18, -108, 18, hemY, [[0, rl], [0.5, robe], [1, rd]]);
  g.beginPath(); g.moveTo(-17, -108); g.lineTo(17, -108); g.quadraticCurveTo(16, -92, 11.6, -76); g.lineTo(14.5, hemY + 4);
  if (L.rags) { for (let i = 0; i < 7; i++) g.lineTo(14.5 - (i + 1) * 4.1, hemY + (i % 2 ? -6 : 4)); }
  else { g.quadraticCurveTo(7, hemY + 8, 0, hemY + 5); g.quadraticCurveTo(-7, hemY + 8, -14.5, hemY + 4); }
  g.lineTo(-11.6, -76); g.quadraticCurveTo(-16, -92, -17, -108); g.closePath(); g.fill();
  if (!L.rags) { g.strokeStyle = shade(robe, -0.3); g.lineWidth = 0.9; g.stroke(); g.fillStyle = "rgba(255,220,120,.9)"; g.fillRect(-14, hemY + 2, 29, 2.4); g.strokeStyle = "rgba(0,0,0,.08)"; g.beginPath(); g.moveTo(-5, -76); g.lineTo(-7, hemY + 4); g.moveTo(5, -76); g.lineTo(7, hemY + 4); g.stroke(); }
  else { g.fillStyle = "#6a4f35"; g.fillRect(-6, -90, 7, 6); g.fillStyle = "#7d6a46"; g.fillRect(3, -66, 6, 6); g.strokeStyle = "#d8c28d"; g.lineWidth = 3; g.beginPath(); g.moveTo(-12, -74); g.lineTo(12, -74); g.stroke(); } // rope belt
  if (!armored && !L.rags) { g.fillStyle = "#e3b84a"; g.fillRect(-12, -76, 24, 4); } // a golden sash on the plain white robe
  // ---- breastplate (+ pauldrons, bracers) and belt: positioned on the chest
  const tb = T("breastplate"), mb = MAT[Math.max(0, tb - 1)];
  g.save(); g.translate(0, -28);
  if (tb) {
    if (tb >= 8) { g.save(); g.shadowColor = "#fff3a0"; g.shadowBlur = 16; }
    g.fillStyle = tb <= 2 ? mb.b : metal(g, -16, -80, 16, -48, mb);
    g.beginPath(); g.moveTo(-17, -80); g.lineTo(17, -80); g.quadraticCurveTo(19, -62, 12, -48); g.lineTo(-12, -48); g.quadraticCurveTo(-19, -62, -17, -80); g.fill();
    g.strokeStyle = tb >= 5 ? mb.t : mb.d; g.lineWidth = tb >= 5 ? 2.4 : 1.5; g.stroke();
    if (tb >= 8) g.restore();
    if (tb === 1) { g.strokeStyle = mb.d; g.lineWidth = 1.2; for (const px of [-8, 0, 8]) { g.beginPath(); g.moveTo(px, -79); g.lineTo(px, -50); g.stroke(); } }
    if (tb === 2) { g.strokeStyle = mb.t; g.lineWidth = 1; g.setLineDash([2.5, 2.5]); g.beginPath(); g.moveTo(-14, -77); g.lineTo(14, -77); g.moveTo(-11, -52); g.lineTo(11, -52); g.stroke(); g.setLineDash([]); }
    if (tb >= 3) { g.fillStyle = mb.l; for (const [rx, ry] of [[-12, -75], [12, -75], [-10, -55], [10, -55]]) { g.beginPath(); g.arc(rx, ry, 1.5, 0, 6.283); g.fill(); } }
    if (tb >= 4) { g.strokeStyle = mb.d; g.lineWidth = 1; g.beginPath(); g.moveTo(-13, -66); g.lineTo(13, -66); g.stroke(); }
    if (tb >= 6) { g.fillStyle = mb.t; g.fillRect(-2, -76, 4, 20); g.fillRect(-8, -70, 16, 4); }
    if (tb >= 7) gem(g, 0, -63, tb >= 8 ? 5 : 3.5, tb >= 8 ? "#ff4d6d" : "#e0245e");
    if (tb >= 3) { g.fillStyle = metal(g, 0, -86, 0, -74, mb); g.beginPath(); g.ellipse(-19.5, -79, 5 + tb * 0.45, 4 + tb * 0.3, -0.35, 0, 6.283); g.ellipse(19.5, -79, 5 + tb * 0.45, 4 + tb * 0.3, 0.35, 0, 6.283); g.fill(); if (tb >= 5) { g.strokeStyle = mb.t; g.lineWidth = 1.2; g.stroke(); } } // pauldrons grow with the tier
    if (tb >= 5) { g.fillStyle = metal(g, 0, -50, 0, -40, mb); for (const sg of [-1, 1]) { g.beginPath(); g.moveTo(sg * 4, -49); g.lineTo(sg * 15, -49); g.lineTo(sg * 16, -39); g.lineTo(sg * 5, -38); g.closePath(); g.fill(); } } // hip plates
  }
  const tl = T("belt"), ml = MAT[Math.max(0, tl - 1)];
  if (tl) {
    g.fillStyle = tl <= 2 ? ml.b : metal(g, -20, -52, 20, -45, ml); g.fillRect(-18, -52, 36, 7);
    if (tl >= 3) { g.fillStyle = ml.t; g.fillRect(-18, -52, 36, 1.6); g.fillRect(-18, -46.6, 36, 1.4); }
    g.fillStyle = tl <= 2 ? ml.d : ml.l; rr(g, -5, -54, 10, 11, tl >= 4 ? 5 : 2); g.fill();
    if (tl >= 6) gem(g, 0, -48.5, tl >= 8 ? 3.6 : 2.6, tl >= 8 ? "#4dd0ff" : "#5fa8ff");
    if (tl >= 5) { g.fillStyle = ml.b; for (const tx of [-14, 14]) { g.beginPath(); g.moveTo(tx - 2, -45); g.lineTo(tx + 2, -45); g.lineTo(tx, -33); g.closePath(); g.fill(); } }
    if (tl >= 8) { g.save(); g.shadowColor = "#fff3a0"; g.shadowBlur = 10; g.fillStyle = "#fff6c0"; g.fillRect(-18, -49.5, 36, 1.2); g.restore(); }
  }
  g.restore();
  // ---- arms: sleeves to the elbow, forearms (bracers with the breastplate), hands
  const sleeve = L.rags ? "#8a6a4a" : robe;
  const bracer = tb >= 3 ? metal(g, 0, 0, 6, 0, mb) : (L.rags ? "#8a6a4a" : shade(L.skin, -0.02));
  const armPose = (sgn: number) => {
    const a = sgn * sw;
    if (sgn < 0) return { sx: -17, sy: -105, ex: -25, ey: -87 + a * 2, hx: -15, hy: -81 + a * 2 }; // shield arm
    return { sx: 17, sy: -105, ex: 23 + a * 3, ey: -86, hx: 22 + a * 7, hy: -67 - Math.abs(a) * 2 }; // sword arm
  };
  for (const sgn of [-1, 1]) {
    const A = armPose(sgn);
    limb(g, A.sx, A.sy, A.ex, A.ey, 9.4, 8.4, sleeve);
    limb(g, A.ex, A.ey, A.hx, A.hy, 7.6, 6.4, bracer);
    if (tb >= 3) { g.strokeStyle = mb.t; g.lineWidth = 1; g.beginPath(); g.moveTo(A.ex - 3.6, A.ey + 6); g.lineTo(A.ex + 3.6, A.ey + 6.6); g.stroke(); }
    g.fillStyle = L.skin; g.beginPath(); g.arc(A.hx, A.hy, 4.1, 0, 6.283); g.fill();
  }
  head(g, L, t);
  // ---- helmet (the old dome art, scaled onto the adult head)
  const th = T("helmet"), mh = MAT[Math.max(0, th - 1)];
  if (th) {
    g.save(); g.translate(0, -71.6); g.scale(0.6, 0.6);
    if (th >= 8) { g.save(); g.shadowColor = "#fff3a0"; g.shadowBlur = 18; }
    if (th >= 7) { g.fillStyle = th >= 8 ? "#ffffff" : mh.l; for (const sg of [-1, 1]) for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(sg * (24 + k * 4), -103 - k * 5, 10 - k, 3.2, sg * -0.6 - k * 0.12, 0, 6.283); g.fill(); } }
    g.fillStyle = th <= 2 ? mh.b : metal(g, -20, -124, 20, -94, mh);
    g.beginPath(); g.arc(0, -101, 22.5, Math.PI, 0); g.lineTo(22, -97); g.lineTo(-22, -97); g.closePath(); g.fill();
    g.strokeStyle = mh.d; g.lineWidth = 1.8; g.stroke();
    if (th === 1) { g.lineWidth = 1.5; for (const px of [-12, -4, 4, 12]) { g.beginPath(); g.moveTo(px, -122); g.lineTo(px * 1.05, -98); g.stroke(); } }
    if (th === 2) { g.strokeStyle = mh.t; g.lineWidth = 1.6; g.setLineDash([2.5, 2.5]); g.beginPath(); g.moveTo(0, -123); g.lineTo(0, -98); g.stroke(); g.setLineDash([]); g.fillStyle = mh.d; rr(g, -24, -99, 7, 14, 3); g.fill(); rr(g, 17, -99, 7, 14, 3); g.fill(); }
    if (th >= 3) { g.fillStyle = mh.d; g.fillRect(-2.2, -100, 4.4, 15); }
    if (th >= 4) { g.fillStyle = mh.b; rr(g, -24, -99, 7, 15, 3); g.fill(); rr(g, 17, -99, 7, 15, 3); g.fill(); g.fillStyle = mh.d; g.fillRect(-22, -101, 44, 3); }
    if (th >= 5) { g.fillStyle = mh.l; g.beginPath(); g.moveTo(-3, -123); g.quadraticCurveTo(0, -131, 3, -123); g.lineTo(3, -100); g.lineTo(-3, -100); g.closePath(); g.fill(); }
    if (th >= 6) { g.fillStyle = th >= 7 ? "#e8334a" : mh.t; g.beginPath(); g.moveTo(0, -124); g.quadraticCurveTo(20, -140, 26, -112); g.quadraticCurveTo(12, -124, 0, -118); g.fill(); }
    if (th >= 8) {
      for (const [k, c] of [[0, "#ffb300"], [1, "#fff3a0"]] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(-6 + k * 2, -123); g.quadraticCurveTo(-8, -142 - k * 4, 0, -150 + k * 6 + Math.sin(t * 9) * 3); g.quadraticCurveTo(8, -140, 6 - k * 2, -123); g.fill(); }
      gem(g, 0, -110, 4, "#ff4d6d");
    }
    if (th >= 8) g.restore();
    g.restore();
  }
  // ---- shield: held in front on the left arm, big and readable
  const tf = T("shield"), mf = MAT[Math.max(0, tf - 1)];
  if (tf) {
    g.save();
    g.translate(-17, -80); g.rotate(-0.1);
    const k = 1.02 + tf * 0.05;
    g.scale(k, k);
    if (tf >= 8) { g.shadowColor = "#fff3a0"; g.shadowBlur = 18; }
    if (tf >= 7) { g.fillStyle = tf >= 8 ? "#fff" : mf.l; for (const sg of [-1, 1]) { g.beginPath(); g.ellipse(sg * 19, -8, 8, 3, sg * -0.7, 0, 6.283); g.fill(); g.beginPath(); g.ellipse(sg * 21, -2, 7, 2.6, sg * -0.4, 0, 6.283); g.fill(); } }
    g.fillStyle = tf <= 2 ? mf.b : metal(g, -14, -20, 14, 22, mf);
    g.beginPath();
    if (tf <= 2) g.arc(0, 2, 17, 0, 6.283);
    else { g.moveTo(-15, -20); g.lineTo(15, -20); g.lineTo(15, 4); g.quadraticCurveTo(15, 18, 0, 26); g.quadraticCurveTo(-15, 18, -15, 4); g.closePath(); }
    g.fill();
    g.lineWidth = tf >= 5 ? 3.4 : 2.4; g.strokeStyle = tf >= 4 ? mf.t : mf.d; g.stroke();
    if (tf === 1) { g.lineWidth = 1.2; g.strokeStyle = mf.d; for (const px of [-8, 0, 8]) { g.beginPath(); g.moveTo(px, -14); g.lineTo(px, 18); g.stroke(); } }
    if (tf === 2) { g.strokeStyle = mf.t; g.lineWidth = 1.2; g.setLineDash([3, 3]); g.beginPath(); g.arc(0, 2, 13, 0, 6.283); g.stroke(); g.setLineDash([]); }
    if (tf >= 4) { g.fillStyle = mf.l; for (const [rx, ry] of [[-11, -15], [11, -15], [-11, 2], [11, 2]]) { g.beginPath(); g.arc(rx, ry, 1.6, 0, 6.283); g.fill(); } }
    if (tf >= 5) { g.fillStyle = mf.l; g.beginPath(); g.arc(0, 0, 5.5, 0, 6.283); g.fill(); g.strokeStyle = mf.d; g.lineWidth = 1; g.stroke(); }
    if (tf >= 6) { g.fillStyle = mf.t; g.fillRect(-2, -14, 4, 28); g.fillRect(-9, -4, 18, 4); }
    if (tf >= 7) { gem(g, 0, -1, tf >= 8 ? 4 : 3, "#e0245e"); gem(g, -11, -15, 2.4, "#5fa8ff"); gem(g, 11, -15, 2.4, "#5fd18a"); }
    g.restore();
  }
  // ---- sword: held low in the right hand, blade angled down and out
  const tw = T("sword"), mw = MAT[Math.max(0, tw - 1)];
  if (tw) {
    const A = armPose(1);
    g.save();
    g.translate(A.hx, A.hy); g.rotate(Math.PI - 0.42 + sw * 0.05); g.scale(1.12, 1.12); g.translate(0, -9);
    const len = 40 + tw * 3.5;
    if (tw >= 6) { g.shadowColor = tw >= 8 ? "#fff6a8" : "#cfe3ff"; g.shadowBlur = tw >= 8 ? 22 : 10; }
    g.fillStyle = tw <= 2 ? mw.b : tw >= 8 ? lin(g, -3, -len, 3, 0, [[0, "#ffffff"], [1, "#ffe680"]]) : metal(g, -3, -len, 3, 0, mw);
    g.beginPath(); g.moveTo(-4, 0); g.lineTo(-3, -len + 6); g.lineTo(0, -len); g.lineTo(3, -len + 6); g.lineTo(4, 0); g.closePath(); g.fill();
    g.shadowBlur = 0; g.strokeStyle = mw.d; g.lineWidth = 0.8; g.stroke();
    g.fillStyle = tw <= 2 ? mw.d : mw.t; g.fillRect(-10 - (tw >= 5 ? 3 : 0), -2, 20 + (tw >= 5 ? 6 : 0), 5);
    g.fillStyle = tw <= 2 ? "#7a4a22" : mw.d; g.fillRect(-2.5, 3, 5, 13);
    if (tw === 2) { g.strokeStyle = "#e3cc96"; g.lineWidth = 1.2; for (let yy = 5; yy < 15; yy += 3) { g.beginPath(); g.moveTo(-2.5, yy); g.lineTo(2.5, yy + 1.5); g.stroke(); } }
    if (tw >= 7) gem(g, 0, 18, 3, tw >= 8 ? "#4dd0ff" : "#e0245e");
    if (tw >= 8) for (let k = 0; k < 4; k++) { g.fillStyle = `rgba(255,248,190,${0.4 + 0.5 * Math.sin(t * 6 + k)})`; g.beginPath(); g.arc(Math.sin(t * 3 + k * 1.7) * 9, -((t * 30 + k * 18) % len), 2, 0, 6.283); g.fill(); }
    g.restore();
    // the hand closes over the grip
    g.fillStyle = L.skin; g.beginPath(); g.arc(A.hx, A.hy, 4.4, 0, 6.283); g.fill();
  }
  g.restore();
}
export const NPC_LOOKS: Look[] = [
  { skin: SKINS[1], hair: "#d8d8d8", style: "bald", robe: "#3f6fd1" },
  { skin: SKINS[2], hair: "#2b1d14", style: "short", robe: "#c0463d" },
  { skin: SKINS[0], hair: "#c97a2b", style: "long", robe: "#2f9d6e" },
  { skin: SKINS[3], hair: "#1a1410", style: "bun", robe: "#b86bd0" },
  { skin: SKINS[1], hair: "#6b3d20", style: "hood", robe: "#d99a2b" },
  { skin: SKINS[4], hair: "#111", style: "short", robe: "#2b8fb8" },
  { skin: SKINS[2], hair: "#e6e6e6", style: "bald", robe: "#8a5a3a" },
  { skin: SKINS[0], hair: "#2d2d2d", style: "long", robe: "#d9566e" },
];
