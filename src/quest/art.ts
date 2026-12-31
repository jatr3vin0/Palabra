/**
 * OUR OWN PAINTINGS for everything that is not a word, a hero or a person: things, scenery, landmarks, monsters (public/hero/art/<name>.webp) and wide
 * backgrounds (public/hero/bg/<name>.webp). Painted from scripts/art/things.txt, cut by scripts/art/cut.py. A picture is fetched the first time it is
 * asked for; until it is there, the caller decides what to do (functions return false).
 */
import artJson from "./data/art.json";
const ART = artJson as unknown as Record<string, [number, number]>;
const base = (): string => (typeof window !== "undefined" && (window as unknown as { __HERO_BASE?: string }).__HERO_BASE) || "/hero/";
let pics = new Map<string, HTMLImageElement | null>(), before = new Map<string, HTMLImageElement | null>(); const again = new Map<string, number>();
// A phone can return a narrower bitmap. Preserve the painted aspect at the
// destination while sampling only pixels present in the downloaded image.
const widths = new WeakMap<HTMLImageElement, number>();
export const paintedWidth = (im: HTMLImageElement) => widths.get(im) ?? im.naturalWidth;
const wide: Record<string, number> = { city: 1490, cross: 1490, palace: 1491, "palgate-l": 2124,
  "palgate-p": 1080, worldmap: 860, worldmapwide: 1700 };
export function artPic(path: string): HTMLImageElement | null {
  const got = pics.get(path); if (got !== undefined) { if (!got && !hush) quiet.delete(path); return got; }
  const kept = before.get(path); if (kept) { before.delete(path); pics.set(path, kept); return kept; }
  if (typeof Image === "undefined" || (again.get(path) ?? 0) > Date.now()) return null;
  pics.set(path, null); const im = new Image(); im.onload = () => { im.onload = im.onerror = null;
    const name = path.slice(path.indexOf("/") + 1);
    const width = path.startsWith("bg/") ? wide[name] ?? (im.naturalHeight === 1000 ? 1792 : 0)
      : path.startsWith("art/") ? ART[name]?.[0] : 0;
    if (width && width > im.naturalWidth) widths.set(im, width);
    pics.set(path, im);
  }; im.onerror = () => { pics.delete(path); again.set(path, Date.now() + 900); }; im.src = `${base()}${path}.webp`; return null;
}
/**
 * One long visit walks through many games and lands, and every painting of all of them stayed in the memory of the phone (240 MB more after 40 rounds). Called on the way back to the map: when it has become
 * too much, what was not looked at since the last time goes; it lies in the phone's store and is there again at once.
 */
const MOST = 150e6;
export function trimArt(): void {
  let n = 0; for (const m of [pics, before]) for (const im of m.values()) if (im) n += im.naturalWidth * im.naturalHeight * 4;
  if (n < MOST) return;
  before = pics; pics = new Map(); dropSheets(); for (const [p, im] of before) if (!im) { before.delete(p); pics.set(p, im); }
}
/** How many paintings are on their way right now. */
export const artComing = (): number => { let n = 0; for (const [p, im] of pics) if (!im && !quiet.has(p)) n++; return n; };
/** Fetches paintings quietly, three at a time: what comes later in a game (its boss, the next world). */
const quiet = new Set<string>(), later: string[] = [];
let busy = 0, hush = false; // hush: warmArt is asking, not the game
export function warmArt(paths: string[]): void {
  if (typeof Image === "undefined") return;
  for (const p of paths) if (!pics.has(p) && !before.get(p) && !later.includes(p)) later.push(p);
  const pump = () => { while (busy < 3 && later.length) { const p = later.shift()!; if (pics.has(p)) continue; busy++; quiet.add(p); hush = true; artPic(p); hush = false; const look = () => { if (pics.get(p) || !pics.has(p)) { quiet.delete(p); busy--; pump(); } else window.setTimeout(look, 60); }; look(); } };
  pump();
}
/** Its address (ahead.ts). */
export const artAddress = (path: string): string => `${base()}${path}.webp`;
export const hasArt = (name: string): boolean => !!ART[name];
/** Width and height of a painting (only their ratio counts). */
export const artSize = (name: string): [number, number] => ART[name] ?? [1, 1];
/** For the pages (DOM): the address of a painting. */
export const artSrc = (name: string): string => `${base()}art/${name}.webp`;
type Lay = { /** 0 = (x, y) is the top, .5 the middle, 1 the foot */ at?: number; rot?: number; flip?: boolean; alpha?: number; /** measure by width instead of height */ wide?: boolean };
/** Draws a thing `size` units high (or wide) around (x, y). False while it is on its way. */
export function drawArt(g: CanvasRenderingContext2D, name: string, x: number, y: number, size: number, o: Lay = {}): boolean {
  const a = ART[name], im = a && artPic(`art/${name}`); if (!a || !im) return false;
  const h = o.wide ? (size * a[1]) / a[0] : size, w = (h * a[0]) / a[1];
  g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); if (o.flip) g.scale(-1, 1); if (o.alpha != null) g.globalAlpha *= o.alpha;
  g.drawImage(im, -w / 2, -h * (o.at ?? 0.5), w, h); g.restore(); return true;
}
/** A wide painting behind everything, as high as the glass and mirrored on both sides, so it never ends; `scroll` moves it. `foot` = where its ground begins to be cut (0..1). */
export function drawBg(g: CanvasRenderingContext2D, name: string, x: number, y: number, w: number, h: number, scroll = 0): boolean {
  const im = artPic(`bg/${name}`); if (!im) return false;
  const s = Math.max(h / im.naturalHeight, w / paintedWidth(im) / 2), iw = paintedWidth(im) * s, ih = im.naturalHeight * s, mid = x + w / 2 - iw / 2 + scroll;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let k = Math.floor((x - mid) / iw), X = mid + k * iw; X < x + w; k++, X += iw) { if (k & 1) { g.save(); g.translate(X + iw, y + h - ih); g.scale(-1, 1); g.drawImage(im, -0.5, 0, iw + 1, ih); g.restore(); } else g.drawImage(im, X - 0.5, y + h - ih, iw + 1, ih); }
  g.restore(); return true;
}
/**
 * PAINTED GROUND (public/hero/bg/ter-<name>.webp), endless: mirrored on all sides so that no seam shows, SHEET units a repeat. It is laid as plain cuts of one picture and NEVER with createPattern (B198, 30 Dec 2026): every
 * piece of a road has a pattern lying differently, and an iPhone 7 prepares the whole picture (1280 x 1280) anew for each of them, 400 to 700 times for one frame: "it would move one frame at a time".
 */
export const SHEET = 1280;
/**
 * The light of a place is mixed into its ground ONCE, not laid over the whole glass in every picture: the painting, a colour over it (`over`, `much` 0..1), the haze (0..1 = how far it has become its one colour) and the light that
 * falls on it (multiplied, as light does). Road 18 stood at 20 pictures a second on an iPhone 7, sharp or not, while road 1 ran at 47 (the owner's photo, 30 Dec 2026). Such a name goes wherever the name of a ground goes.
 */
export const groundIn = (name: string, light = "", over = "", much = 0, haze = 0): string => (light || (over && much) || haze ? [name, light, over && much ? over : "", over ? much : 0, haze].join("~") : name);
type Ink = [r: number, g: number, b: number];
/** "#rrggbb", "#rrggbbaa" or "rgb(r,g,b)" as numbers (null = something else). */
export function inkOf(col: string): [...Ink, a: number] | null {
  const h = /^#([\da-f]{6})([\da-f]{2})?$/i.exec(col); if (h) { const v = parseInt(h[1], 16); return [v >> 16, (v >> 8) & 255, v & 255, h[2] ? parseInt(h[2], 16) / 255 : 1]; }
  const q = /^rgb\(([\d.]+), ?([\d.]+), ?([\d.]+)\)$/.exec(col); return q ? [+q[1], +q[2], +q[3], 1] : null;
}
const means = new Map<string, Ink>();
/** The one colour a ground has when it is far away, in its own light. */
export function groundMean(name: string, light = ""): Ink {
  let m = means.get(name);
  if (!m) { const im = artPic(`bg/ter-${name}`); if (!im) return [136, 136, 136]; const c = document.createElement("canvas"); c.width = c.height = 1; const q = c.getContext("2d", { willReadFrequently: true })!; q.drawImage(im, 0, 0, 1, 1); const d = q.getImageData(0, 0, 1, 1).data; means.set(name, (m = [d[0], d[1], d[2]])); }
  const l = light && inkOf(light); return l ? [(m[0] * l[0]) / 255, (m[1] * l[1]) / 255, (m[2] * l[2]) / 255] : m;
}
function mix(q: CanvasRenderingContext2D, name: string, light: string, over: string, much: number, haze: number): void {
  const { width: w, height: h } = q.canvas, wash = (col: string, a: number, how: GlobalCompositeOperation = "source-over") => { q.globalCompositeOperation = how; q.globalAlpha = a; q.fillStyle = col; q.fillRect(0, 0, w, h); };
  q.setTransform(1, 0, 0, 1, 0, 0); if (over && much) wash(over, much); if (haze) wash(`rgb(${groundMean(name).join()})`, haze); if (light) wash(light, 1, "multiply"); q.globalAlpha = 1; q.globalCompositeOperation = "source-over";
}
/** Sheets are big (6.5 MB): when a new one is made, those that nobody has looked at for a while go. */
const grounds = new Map<string, { c: HTMLCanvasElement; at: number }>(), farther = new Map<string, { c: HTMLCanvasElement; at: number }>(), REST = 6000;
function keepSheet(all: typeof grounds, key: string, c: HTMLCanvasElement): HTMLCanvasElement {
  const now = performance.now(); for (const m of [grounds, farther]) for (const [k, v] of m) if (now - v.at > REST) { v.c.width = v.c.height = 0; m.delete(k); }
  all.set(key, { c, at: now }); return c;
}
/** Another road begins: the sheets of the last one go at once (an iPhone 7 has 2 GB for everything). */
export function dropSheets(): void { for (const m of [grounds, farther]) { for (const v of m.values()) v.c.width = v.c.height = 0; m.clear(); } }
const sheet = (all: typeof grounds, key: string): HTMLCanvasElement | undefined => { const v = all.get(key); if (v) v.at = performance.now(); return v?.c; };
function groundSheet(name: string): HTMLCanvasElement | null {
  const have = sheet(grounds, name); if (have) return have;
  const [own, light, over, much] = name.split("~"), im = artPic(`bg/ter-${own}`); if (!im) return null;
  const n = SHEET / 2, c = document.createElement("canvas"); c.width = c.height = SHEET; const q = c.getContext("2d")!;
  for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { q.setTransform(sx, 0, 0, sy, sx < 0 ? SHEET : 0, sy < 0 ? SHEET : 0); q.drawImage(im, 0, 0, n, n); }
  if (light || over) mix(q, own, light, over, +much, 0); return keepSheet(grounds, name, c);
}
/** Is this ground here already? (Asking fetches it.) */
export const groundReady = (name: string): boolean => !!artPic(`bg/ter-${name.split("~")[0]}`);
/** The same ground for far away: `far` times smaller (2, 4, 8 ..), so that one small picture holds many repeats: few pieces, and no flicker of tiny stones. In the haze only strips of it are needed: one repeat high. */
function farSheet(name: string, far: number): HTMLCanvasElement | null {
  const key = `${name} ${far}`, have = sheet(farther, key); if (have) return have; const [own, light, over, much, haze] = name.split("~"), n = SHEET / 2;
  if (+haze) {
    const im = artPic(`bg/ter-${own}`); if (!im) return null; let s: CanvasImageSource = im, w = n; const one = n / far; // halved again and again: in one jump the stones would be torn
    while (w > one) { w /= 2; const d = document.createElement("canvas"); d.width = d.height = w; d.getContext("2d")!.drawImage(s, 0, 0, w, w); s = d; }
    const c = document.createElement("canvas"); c.width = n; c.height = 2 * one; const q = c.getContext("2d")!;
    for (let x = 0; x < far; x++) for (const y of [0, 1]) { q.setTransform(x & 1 ? -1 : 1, 0, 0, y ? -1 : 1, (x + (x & 1)) * one, y * 2 * one); q.drawImage(s, 0, 0, one, one); }
    mix(q, own, light, over, +much, +haze); return keepSheet(farther, key, c);
  }
  const s = far === 2 ? groundSheet(name) : farSheet(name, far / 2); if (!s) return null;
  const c = document.createElement("canvas"); c.width = c.height = n; const q = c.getContext("2d")!, w = far === 2 ? n : n / 2; for (let x = 0; x < n; x += w) for (let y = 0; y < n; y += w) q.drawImage(s, x, y, w, w); return keepSheet(farther, key, c);
}
/** In the haze the painting is soft: from its near end on half of its dots are enough, later a quarter. */
const hazy = (name: string): number => { const h = +(name.split("~")[4] ?? 0); return !h ? 1 : h < 0.25 ? 2 : 4; };
/** Lays the part u0..u1, v0..v1 of the endless ground through the matrix (a b c d e f): a piece with straight, parallel sides. */
export function layGround(g: CanvasRenderingContext2D, name: string, a: number, b: number, c: number, d: number, e: number, f: number, u0: number, v0: number, u1: number, v1: number): boolean {
  if (!groundReady(name)) return false; if (!(u1 > u0 && v1 > v0)) return true;
  let far = hazy(name); const veiled = far > 1; if (u1 - u0 > SHEET) { const m = g.getTransform(), small = Math.hypot(m.a * a + m.c * b, m.b * a + m.d * b); while (far < 32 && small * far < 0.5) far *= 2; } // points of the canvas for one unit of the ground
  if (far > 1) { a *= far; b *= far; c *= far; d *= far; u0 /= far; u1 /= far; v0 /= far; v1 /= far; }
  const s = (far > 1 ? farSheet(name, far) : groundSheet(name))!, P = far > 1 ? SHEET / 2 : SHEET, Q = veiled ? SHEET / far : P, hx = 0.7 / Math.max(1e-6, Math.hypot(a, b)), hy = 0.7 / Math.max(1e-6, Math.hypot(c, d)); // where two repeats meet, the first reaches a hair under the second
  g.save(); g.transform(a, b, c, d, e, f);
  for (let j = Math.floor(v0 / Q); j * Q < v1; j++) for (let i = Math.floor(u0 / P); i * P < u1; i++) {
    const x0 = Math.max(u0, i * P), y0 = Math.max(v0, j * Q), x1 = Math.min(u1, (i + 1) * P), y1 = Math.min(v1, (j + 1) * Q); if (x1 - x0 < 1e-3 || y1 - y0 < 1e-3) continue;
    g.drawImage(s, x0 - i * P, y0 - j * Q, x1 - x0, y1 - y0, x0, y0, x1 - x0 + Math.min(hx, u1 - x1), y1 - y0 + Math.min(hy, v1 - y1)); // (never beyond the piece itself: it was a hair of grass across the road)
  }
  g.restore(); return true;
}
/**
 * A strip of ground that lies on a road running away from us, from `far` (x, y, how long one unit of the painting is there) to `near`, row by row: every row of the glass has its own width, so the edges and the joints of the
 * paving run straight to the horizon. `u0`..`u1` across, `v0` at the far side to `v1` at the near one (v falls towards us, and rises where he runs towards us: roads 21 and 30); `row` = how high a row is; `first` and `last` (the ends of the whole piece) reach over
 * the seam, to a line of `unit`: the same for every layer of a road, or one looks out from under the other as a dark hair (road 28 had stone in rows of 2 under snow in rows of 3); no row below `bottom`.
 */
export function layRows(g: CanvasRenderingContext2D, name: string, far: { x: number; y: number; k: number }, near: { x: number; y: number; k: number }, u0: number, u1: number, v0: number, v1: number, row: number, first: boolean, last: boolean, bottom: number, unit = row): boolean {
  const q = 1 / hazy(name), s = q < 1 ? farSheet(name, 1 / q) : groundSheet(name); if (!s) return false; const P = SHEET, a = first ? Math.floor(far.y / unit + 1e-6) * unit : Math.round(far.y / row) * row, b = Math.min(Math.ceil(bottom / unit) * unit, last ? Math.ceil(near.y / unit - 1e-6) * unit : Math.round(near.y / row) * row), H = near.y - far.y, hair = unit * 1e-3; if (b - a < hair || !(u1 > u0)) return true;
  const part: number[] = []; for (let i = Math.floor(u0 / P); i * P < u1; i++) { const l = Math.max(u0, i * P), r = Math.min(u1, (i + 1) * P); if (r - l > 1e-3) part.push(l, r, i * P); } // a lane may lie over the end of the sheet: two cuts then, the first reaches a hair under the second
  const m = g.getTransform(), left = -m.e / m.a, right = left + g.canvas.width / m.a, up = v0 > v1 ? -1 : 1, one = Math.abs(v0 - v1) / H;
  for (let j = Math.floor(a / row + 1e-6); j * row < b - hair; j++) {
    const y0 = Math.max(a, j * row), h = Math.min(b, (j + 1) * row) - y0; if (h < hair) continue; const dv = one * h, t = Math.max(0, Math.min(1, (y0 + h / 2 - far.y) / H)), k = far.k + (near.k - far.k) * t, x = far.x + (near.x - far.x) * t; if (x + u1 * k < left || x + u0 * k > right) continue; let v = up * (v0 + (v1 - v0) * t) - dv / 2; v = ((v % P) + P) % P; if (v + dv > P) v = P - dv; // (the sheet is its own mirror: read from the other side it runs down the glass like the road)
    for (let i = 0; i < part.length; i += 3) { const l = part[i], r = part[i + 1]; if (x + r * k < left || x + l * k > right) continue; g.drawImage(s, (l - part[i + 2]) * q, v * q, (r - l) * q, dv * q, x + l * k, y0, (r - l) * k + (r < u1 ? unit * 0.35 : 0), h); }
  }
  return true;
}
/** One side of an upright wall on the glass: its foot, its top, how long one step is there, and where in the painting it is. */
export type Side = { x: number; y: number; top: number; l: number; u: number };
/**
 * A WALL THAT RUNS AWAY FROM US, from `a` to `b`, column by column of the glass: each column has its own height, so the wall leans without one leaning piece (a cut laid slanted costs an iPhone 7 twenty times a straight one).
 * `s` = the painting, a canvas; `P` = after how many of its dots it begins anew; `v0`..`v1` = the part of it from the top of the wall to its foot; `wide` = dots of the glass for one column (a wall that climbs 45 degrees looks sawn with 2).
 */
export function layColumns(g: CanvasRenderingContext2D, s: HTMLCanvasElement, P: number, a: Side, b: Side, v0: number, v1: number, wide = 1): void {
  // Both ends are rounded to one dot of the glass, however wide the columns are: two pieces of a wall with columns of 2 and of 3 dots each rounded their common end in their own way, and the grass shone through (31 Dec 2026, F-80).
  if (a.x > b.x) [a, b] = [b, a]; const m = g.getTransform(), W = b.x - a.x, from = Math.max(0, Math.round(a.x * m.a + m.e)), to = Math.min(g.canvas.width, Math.round(b.x * m.a + m.e)); if (!(W > 0)) return;
  const at = (x: number) => { const t = Math.max(0, Math.min(1, (x - a.x) / W)), p = a.l * (1 - t), q = b.l * t; return (a.u * p + b.u * q) / (p + q); }; // (what is near takes more room on the glass)
  for (let j = from, u = at((from - m.e) / m.a); j < to; j += wide) {
    const x = (j - m.e) / m.a, col = Math.min(wide, to - j) / m.a, t = Math.max(0, Math.min(1, (x + col / 2 - a.x) / W)), n = at(x + col), du = Math.max(0.5, Math.abs(n - u)), top = a.top + (b.top - a.top) * t, y = a.y + (b.y - a.y) * t; let c = Math.min(u, n); c -= Math.floor(c / P) * P; if (c + du > P) c = P - du; u = n;
    g.drawImage(s, c, v0, du, v1 - v0, x, top, col, y - top);
  }
}
/** The sheet of a ground for `layColumns` (null = not here yet), and any other painting as a canvas: a cut out of a photo costs five times a cut out of a canvas. */
export const groundCanvas = (name: string): HTMLCanvasElement | null => (groundReady(name) ? groundSheet(name) : null);
export function picCanvas(name: string): HTMLCanvasElement | null {
  const have = sheet(grounds, "pic " + name); if (have) return have; const im = artPic(name); if (!im) return null;
  const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext("2d")!.drawImage(im, 0, 0); return keepSheet(grounds, "pic " + name, c);
}
/** The same in an upright box: `a`, `d` = the size of one unit, (e, f) = where the painting begins. */
export const layBox = (g: CanvasRenderingContext2D, name: string, a: number, d: number, e: number, f: number, x: number, y: number, w: number, h: number): boolean =>
  layGround(g, name, a, 0, 0, d, e, f, Math.min((x - e) / a, (x + w - e) / a), Math.min((y - f) / d, (y + h - f) / d), Math.max((x - e) / a, (x + w - e) / a), Math.max((y - f) / d, (y + h - f) / d));
/** The same ground in a box. (ox, oy) moves it with the camera; `squash` < 1 lays it flat towards the back. */
export function drawGround(g: CanvasRenderingContext2D, name: string, x: number, y: number, w: number, h: number, o: { size?: number; ox?: number; oy?: number; squash?: number } = {}): boolean {
  const k = (o.size ?? 520) / 640; return layBox(g, name, k, k * (o.squash ?? 1), o.ox ?? 0, o.oy ?? 0, x, y, w, h);
}
