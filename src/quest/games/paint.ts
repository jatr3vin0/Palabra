/**
 * OUR PAINTINGS INSIDE A GAME (public/hero/art, bg, cast). The board of a game is stretched a little to fill the phone; everything here keeps its true proportions.
 * Every function returns false while its picture is still on the way: then the game draws its old simple shape for that moment, and nothing is missing.
 */
import { artPic, drawArt, drawBg, drawGround } from "../art";
import { drawCast, type Mood } from "../cast";
import artJson from "../data/art.json";
import { stage } from "../stage";
import { actor, type G } from "./field";
export { hasArt } from "../art";
/** The five moods of the ten levels (two levels each): day, sunset, storm, dusk, night. The painting is multiplied with this light. */
const LIGHT = ["", "#ffd9ae", "#b4c2cf", "#cfa3d2", "#6f7dbb"];
export type ArtOpt = Parameters<typeof drawArt>[5];
/** One thing, `size` units high (or wide with `wide`), around (x, y); `at: 1` = standing on y. */
export function art(g: G, name: string, x: number, y: number, size: number, o?: ArtOpt): boolean {
  actor(g, x);
  const ok = drawArt(g, name, x, y, size, o);
  g.restore();
  return ok;
}
/** A thing that must fill exactly this box (a wall stone, a tile), stretched with the board. */
export const stones = (g: G, name: string, x: number, y: number, w: number, h: number, o: { rot?: number; alpha?: number } = {}): boolean => {
  if (!stage.wide) return fill(g, name, x, y, w, h, o); // sideways a unit is wide: two stones in the place of one, so they stay stones and do not turn into planks
  return fill(g, name, x, y, w / 2, h, o) && fill(g, name, x + w / 2, y, w / 2, h, o);
};
export const fill = (g: G, name: string, x: number, y: number, w: number, h: number, o: { rot?: number; alpha?: number } = {}): boolean => {
  g.save(); g.translate(x + w / 2, y + h / 2); if (o.rot) g.rotate(o.rot); g.scale(w / 1000, h / 1000);
  const ok = drawBoxed(g, name, o.alpha); g.restore(); return ok;
};
function drawBoxed(g: G, name: string, alpha = 1): boolean {
  const im = name in artJson ? artPic(`art/${name}`) : null; if (!im) return false;
  if (alpha !== 1) g.globalAlpha *= alpha; g.drawImage(im, -500, -500, 1000, 1000); return true; // (over 410 wide: screen.ts keeps smaller pictures in proportion, but a wall stone must fill its place)
}
/** A thing that lies along the board (car, log): exactly `w` long because the game counts with that length, and as high as its shape asks for, at most `h`. */
export const along = (g: G, name: string, x: number, y: number, w: number, h: number, flip = false): boolean => {
  const a = (artJson as unknown as Record<string, [number, number]>)[name]; if (!a) return false;
  const H = Math.min(h, ((w * a[1]) / a[0]) * Math.max(0.6, squeeze(g)));
  g.save(); g.translate(x, y); if (flip) g.scale(-1, 1); const ok = fill(g, name, -w / 2, -H / 2, w, H); g.restore(); return ok;
};
/** Somebody of the cast, or a boss in one of his poses ("goliat-4"), feet at (x, y); `tall` = height in units of the pose sheet's first picture. */
export function who(g: G, name: string, x: number, y: number, tall: number, t: number, o: Mood = {}): boolean {
  actor(g, x);
  const ok = drawCast(g, name, x, y, 1, t, { ...o, tall });
  g.restore();
  return ok;
}
/** How much narrower than high a unit is on this glass. */
const squeeze = (g: G): number => { const m = g.getTransform(); return Math.hypot(m.a, m.b) / Math.max(1e-4, Math.hypot(m.c, m.d)); };
export const light = (g: G, mood: number, strength = 1): void => {
  if (!LIGHT[mood]) return;
  g.save(); g.globalCompositeOperation = "multiply"; g.globalAlpha = strength; g.fillStyle = LIGHT[mood]; g.fillRect(stage.l - 30, stage.t - 30, stage.r - stage.l + 60, stage.b - stage.t + 60); g.restore();
};
/** The painted land behind a game, over the whole glass, in the light of `mood` (0..4). */
export function scene(g: G, name: string, mood = 0, o: { scroll?: number; top?: number; bottom?: number; /** 0..1: how far up the player has climbed (the painting is higher than the glass) */ rise?: number } = {}): boolean {
  const q = squeeze(g), H = (o.bottom ?? stage.b) - (o.top ?? stage.t), h = o.rise == null ? H : H * 1.4, y = (o.top ?? stage.t) - (h - H) * (1 - (o.rise ?? 1)), w = stage.r - stage.l, cx = stage.l + w / 2;
  g.save(); g.translate(cx, 0); g.scale(1 / q, 1);
  const ok = drawBg(g, name, (-w * q) / 2 - 24, y - 24, w * q + 48, h + 48, (o.scroll ?? 0) * q);
  g.restore();
  if (ok) light(g, mood);
  return ok;
}
/** Painted ground seen from above (a floor, water, asphalt) in a box of the board; `ox`, `oy` let it flow. */
export function floor(g: G, name: string, x: number, y: number, w: number, h: number, o: { size?: number; ox?: number; oy?: number; mood?: number; dim?: number } = {}): boolean {
  const q = squeeze(g);
  g.save(); g.scale(1 / q, 1);
  const ok = drawGround(g, name, x * q, y, w * q, h, { size: o.size ?? 300, ox: (o.ox ?? 0) * q, oy: o.oy ?? 0 });
  g.restore();
  if (ok && o.mood && LIGHT[o.mood]) { g.save(); g.globalCompositeOperation = "multiply"; g.fillStyle = LIGHT[o.mood]; g.fillRect(x, y, w, h); g.restore(); }
  if (ok && o.dim) { g.fillStyle = `rgba(8,14,34,${o.dim})`; g.fillRect(x, y, w, h); }
  return ok;
}
/** Painted ground that runs to the horizon (a runner's road): `at(y)` tells for a line of the glass how big things are there (k), where the middle is (x) and how far away it is (z). */
export function plain(g: G, name: string, top: number, bottom: number, at: (y: number) => { k: number; x: number; z: number }, o: { size?: number; mood?: number } = {}): boolean {
  let ok = true;
  for (let y = top, n = 0; y < bottom && ok; n++) {
    const h = Math.min(bottom - y, 3 + (y - top) * 0.014), a = at(y), b = at(y + h), sy = h / Math.max(1e-3, a.z - b.z);
    g.save(); g.transform(a.k, 0, 0, sy, a.x, y);
    ok = drawGround(g, name, (stage.l - 40 - a.x) / a.k, 0, (stage.r - stage.l + 80) / a.k, (h + 0.8) / sy, { size: o.size ?? 420, oy: a.z });
    g.restore(); y += h;
  }
  if (ok && o.mood && LIGHT[o.mood]) { g.save(); g.globalCompositeOperation = "multiply"; g.fillStyle = LIGHT[o.mood]; g.fillRect(stage.l - 40, top, stage.r - stage.l + 80, bottom - top); g.restore(); }
  return ok;
}
/** A post of any height (pipe, column): its head keeps its shape (the upper `cap` of the painting) and only the shaft gets longer. (x, y) = middle of the head's edge; `down` hangs it from above. */
export function post(g: G, name: string, x: number, y: number, w: number, h: number, o: { cap?: number; down?: boolean } = {}): boolean {
  const a = (artJson as unknown as Record<string, [number, number]>)[name], im = a ? artPic(`art/${name}`) : null; if (!a || !im) return false;
  const cap = o.cap ?? 0.52, sw = im.naturalWidth, sh = im.naturalHeight, ch = Math.min(h, ((w * a[1]) / a[0]) * cap * squeeze(g)), k = w / 1000;
  g.save(); g.translate(x, y); if (o.down) g.scale(1, -1); g.scale(k, k); // (drawn 1000 wide: see drawBoxed)
  if (h > ch) g.drawImage(im, 0, sh * (cap + 0.02), sw, sh * Math.min(0.5, 0.93 - cap), -500, ch / k - 1, 1000, (h - ch) / k + 1);
  g.drawImage(im, 0, 0, sw, sh * cap, -500, 0, 1000, ch / k); g.restore(); return true;
}
/** A prisoner: the cage, then the person in it, then a few bars in front, so that the face is seen. */
export function caged(g: G, x: number, y: number, w: number, h: number, person: () => void): boolean {
  const ok = fill(g, "cage", x, y, w, h); person();
  for (let i = 0; i < 5; i++) { const u = x + w * (0.12 + i * 0.19); g.fillStyle = "#1d2230"; g.fillRect(u - 3, y + h * 0.16, 6, h * 0.7); g.fillStyle = "#8b95ab"; g.fillRect(u - 1.5, y + h * 0.16, 1.5, h * 0.7); }
  return ok;
}
