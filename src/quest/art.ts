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
  before = pics; pics = new Map(); grounds.clear(); farther.clear(); for (const [p, im] of before) if (!im) { before.delete(p); pics.set(p, im); }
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
const grounds = new Map<string, HTMLCanvasElement>();
function groundSheet(name: string): HTMLCanvasElement | null {
  const have = grounds.get(name); if (have) return have;
  const im = artPic(`bg/ter-${name}`); if (!im) return null;
  const n = SHEET / 2, c = document.createElement("canvas"); c.width = c.height = SHEET; const q = c.getContext("2d")!;
  for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { q.setTransform(sx, 0, 0, sy, sx < 0 ? SHEET : 0, sy < 0 ? SHEET : 0); q.drawImage(im, 0, 0, n, n); }
  grounds.set(name, c); return c;
}
/** Is this ground here already? (Asking fetches it.) */
export const groundReady = (name: string): boolean => !!groundSheet(name);
/** The same ground for far away: `far` times smaller (2, 4, 8 ..), so that one small picture holds many repeats: few pieces, and no flicker of tiny stones. */
const farther = new Map<string, HTMLCanvasElement>();
function farSheet(name: string, far: number): HTMLCanvasElement | null {
  const key = `${name} ${far}`, have = farther.get(key); if (have) return have; const s = far === 2 ? groundSheet(name) : farSheet(name, far / 2); if (!s) return null;
  const n = SHEET / 2, c = document.createElement("canvas"); c.width = c.height = n; const q = c.getContext("2d")!, w = far === 2 ? n : n / 2; for (let x = 0; x < n; x += w) for (let y = 0; y < n; y += w) q.drawImage(s, x, y, w, w); farther.set(key, c); return c;
}
/** Lays the part u0..u1, v0..v1 of the endless ground through the matrix (a b c d e f): a piece with straight, parallel sides. */
export function layGround(g: CanvasRenderingContext2D, name: string, a: number, b: number, c: number, d: number, e: number, f: number, u0: number, v0: number, u1: number, v1: number): boolean {
  const near = groundSheet(name); if (!near) return false; if (!(u1 > u0 && v1 > v0)) return true;
  let far = 1; if (u1 - u0 > SHEET) { const m = g.getTransform(), small = Math.hypot(m.a * a + m.c * b, m.b * a + m.d * b); while (far < 32 && small * far < 0.5) far *= 2; } // points of the canvas for one unit of the ground
  if (far > 1) { a *= far; b *= far; c *= far; d *= far; u0 /= far; u1 /= far; v0 /= far; v1 /= far; }
  const s = far > 1 ? farSheet(name, far)! : near, P = far > 1 ? SHEET / 2 : SHEET, hx = 0.7 / Math.max(1e-6, Math.hypot(a, b)), hy = 0.7 / Math.max(1e-6, Math.hypot(c, d)); // where two repeats meet, the first reaches a hair under the second
  g.save(); g.transform(a, b, c, d, e, f);
  for (let j = Math.floor(v0 / P); j * P < v1; j++) for (let i = Math.floor(u0 / P); i * P < u1; i++) {
    const x0 = Math.max(u0, i * P), y0 = Math.max(v0, j * P), x1 = Math.min(u1, (i + 1) * P), y1 = Math.min(v1, (j + 1) * P); if (x1 - x0 < 1e-3 || y1 - y0 < 1e-3) continue;
    g.drawImage(s, x0 - i * P, y0 - j * P, x1 - x0, y1 - y0, x0, y0, x1 - x0 + Math.min(hx, u1 - x1), y1 - y0 + Math.min(hy, v1 - y1)); // (never beyond the piece itself: it was a hair of grass across the road)
  }
  g.restore(); return true;
}
/**
 * A strip of ground that lies on a road running away from us, from `far` (x, y, how long one unit of the painting is there) to `near`, row by row: every row of the glass has its own width, so the edges and the joints of the
 * paving run straight to the horizon. `u0`..`u1` across, `v0` at the far side to `v1` at the near one (v falls towards us); `row` = how high a row is; `first` and `last` (the ends of the whole piece) reach over
 * the seam, no row below `bottom`.
 */
export function layRows(g: CanvasRenderingContext2D, name: string, far: { x: number; y: number; k: number }, near: { x: number; y: number; k: number }, u0: number, u1: number, v0: number, v1: number, row: number, first: boolean, last: boolean, bottom: number): boolean {
  const s = groundSheet(name); if (!s) return false; const P = SHEET, a = first ? Math.floor(far.y / row + 1e-6) : Math.round(far.y / row), b = Math.min(Math.ceil(bottom / row), last ? Math.ceil(near.y / row - 1e-6) : Math.round(near.y / row)), H = near.y - far.y; if (b <= a || !(u1 > u0)) return true; const turn = Math.floor(u0 / P) * P;
  for (let j = a; j < b; j++) {
    const t = Math.max(0, Math.min(1, ((j + 0.5) * row - far.y) / H)), k = far.k + (near.k - far.k) * t, x = far.x + (near.x - far.x) * t, dv = ((v0 - v1) * row) / H; let v = -(v0 + (v1 - v0) * t) - dv / 2; v = ((v % P) + P) % P; if (v + dv > P) v = P - dv; // (the sheet is its own mirror: read from the other side it runs down the glass like the road)
    g.drawImage(s, u0 - turn, v, u1 - u0, dv, x + u0 * k, j * row, (u1 - u0) * k, row);
  }
  return true;
}
/** The same in an upright box: `a`, `d` = the size of one unit, (e, f) = where the painting begins. */
export const layBox = (g: CanvasRenderingContext2D, name: string, a: number, d: number, e: number, f: number, x: number, y: number, w: number, h: number): boolean =>
  layGround(g, name, a, 0, 0, d, e, f, Math.min((x - e) / a, (x + w - e) / a), Math.min((y - f) / d, (y + h - f) / d), Math.max((x - e) / a, (x + w - e) / a), Math.max((y - f) / d, (y + h - f) / d));
/** The same ground in a box. (ox, oy) moves it with the camera; `squash` < 1 lays it flat towards the back. */
export function drawGround(g: CanvasRenderingContext2D, name: string, x: number, y: number, w: number, h: number, o: { size?: number; ox?: number; oy?: number; squash?: number } = {}): boolean {
  const k = (o.size ?? 520) / 640; return layBox(g, name, k, k * (o.squash ?? 1), o.ox ?? 0, o.oy ?? 0, x, y, w, h);
}
