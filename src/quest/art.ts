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
  before = pics; pics = new Map(); grounds.clear(); for (const [p, im] of before) if (!im) { before.delete(p); pics.set(p, im); }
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
const grounds = new Map<string, CanvasPattern>();
/** The endless pattern of a painted ground (public/hero/bg/ter-<name>.webp), mirrored on all sides so that no seam shows; 1280 units a repeat. */
export function groundPattern(g: CanvasRenderingContext2D, name: string): CanvasPattern | null {
  const have = grounds.get(name); if (have) return have;
  const im = artPic(`bg/ter-${name}`); if (!im) return null;
  const n = im.naturalWidth, c = document.createElement("canvas"); c.width = c.height = n * 2; const q = c.getContext("2d")!;
  for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { q.setTransform(sx, 0, 0, sy, sx < 0 ? n * 2 : 0, sy < 0 ? n * 2 : 0); q.drawImage(im, 0, 0); }
  const p = g.createPattern(c, "repeat")!; grounds.set(name, p); return p;
}
/** The same ground in a box. (ox, oy) moves it with the camera; `squash` < 1 lays it flat towards the back. */
export function drawGround(g: CanvasRenderingContext2D, name: string, x: number, y: number, w: number, h: number, o: { size?: number; ox?: number; oy?: number; squash?: number } = {}): boolean {
  const p = groundPattern(g, name); if (!p) return false;
  const k = (o.size ?? 520) / 640; p.setTransform(new DOMMatrix([k, 0, 0, k * (o.squash ?? 1), o.ox ?? 0, o.oy ?? 0]));
  g.fillStyle = p; g.fillRect(x, y, w, h); return true;
}
