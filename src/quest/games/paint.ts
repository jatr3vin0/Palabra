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
  actor(g, x, y);
  const ok = drawArt(g, name, x, y, size, o);
  g.restore();
  return ok;
}
/**
 * NOTHING IS EVER STRETCHED (owner, 25 Dec: sideways). The board of a game is pulled wide to fill the glass, so a box of the board has another shape than the painting in it.
 * How a painting fills such a box: a BAR keeps its two ends and only its middle goes on (platform, log, paddle, bun, tile, block) · a ROW is laid again beside itself, each one in its
 * true shape (hedges, stones, crates) · a LADDER gets more or fewer rungs · everything else keeps its shape and stands in the middle of the box (doors and chests on its floor).
 * scripts/inspect/stretch.cjs measures every picture of every game against this rule.
 */
const BAR: Record<string, [left: number, right: number, repeat?: 1]> = {
  platbrass: [0.27, 0.27, 1], platcloud: [0.3, 0.3, 1], platgrass: [0.22, 0.22, 1], platlava: [0.24, 0.24, 1], platsnow: [0.24, 0.24, 1], platsteel: [0.19, 0.19, 1], platstone: [0.27, 0.27, 1], platwood: [0.16, 0.16, 1],
  ram: [0.27, 0.27, 1], log: [0.2, 0.36, 1], logcrack: [0.3, 0.3, 1], awning: [0.27, 0.27, 1], lettuce: [0.4, 0.4, 1], patty: [0.32, 0.32, 1], flipperbar: [0.42, 0.24], bunbottom: [0.4, 0.4], buntop: [0.42, 0.42], cheeseslice: [0.32, 0.6],
  bigplate: [0.4, 0.4], tray: [0.3, 0.3], wagon: [0.36, 0.36], tile: [0.4, 0.4], brick: [0.4, 0.4], brickcrack: [0.4, 0.4], usedblock: [0.3, 0.3], slab1: [0.4, 0.4], slab2: [0.4, 0.4], slab3: [0.42, 0.42],
  ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((n) => [`blk${n}`, [0.42, 0.42]])), halfred: [0.42, 0.3], halfblue: [0.42, 0.3], halfyellow: [0.42, 0.3],
};
const ROW = new Set(["hedge", "stoneblock", "crate", "starblock", "trestle"]), FEET = new Set(["doorgold", "exitdoor", "lockdoor", "chest", "keep", "column", "cage", "bridge"]);
type Box = { rot?: number; alpha?: number; /** one thing that moves as one: never a row of two */ one?: boolean; /** 0..1: turned away (a spinning coin) */ thin?: number };
function shaped(g: G, name: string, im: HTMLImageElement, W: number, H: number, o: Box): void {
  const iw = im.naturalWidth, ih = im.naturalHeight, r = (W * ih) / (H * iw), bar = BAR[name], cut = (sx: number, sy: number, sw: number, sh: number, x: number, y: number, w: number, h: number) => g.drawImage(im, sx, sy, sw, sh, x, y, w, h);
  if (r > 0.94 && r < 1.07 && !o.thin) return cut(0, 0, iw, ih, -W / 2, -H / 2, W, H);
  if (r > 1.9 && name.startsWith("brick")) { // a long wall stone is two bricks side by side
    for (const j of [-1, 1]) { g.save(); g.translate((j * W) / 4, 0); shaped(g, name, im, W / 2, H, o); g.restore(); } return;
  }
  if (bar && r > 1) {
    const k = H / ih, L = bar[0] * iw, R = bar[1] * iw, m = iw - L - R, M = W - (L + R) * k, n = bar[2] ? Math.max(1, Math.round(M / (m * k))) : 1;
    for (let i = 0; i < n; i++) {
      const w = M / n, x = -W / 2 + L * k + i * w;
      if (i & 1) { g.save(); g.translate(x + w, 0); g.scale(-1, 1); cut(L, 0, m, ih, -0.5, -H / 2, w + 1, H); g.restore(); } else cut(L, 0, m, ih, x - 0.5, -H / 2, w + 1, H);
    }
    cut(0, 0, L, ih, -W / 2, -H / 2, L * k, H); cut(iw - R, 0, R, ih, W / 2 - R * k, -H / 2, R * k, H); return;
  }
  if (bar && iw < ih * 1.6) { // a block in a tall box: its head and its foot keep their shape
    const k = W / iw, T = 0.4 * ih, m = ih - 2 * T;
    cut(0, T, iw, m, -W / 2, -H / 2 + T * k - 0.5, W, H - 2 * T * k + 1); cut(0, 0, iw, T, -W / 2, -H / 2, W, T * k); cut(0, ih - T, iw, T, -W / 2, H / 2 - T * k, W, T * k); return;
  }
  if (bar) return cut(0, 0, iw, ih, -W / 2, -H / 2, W, (W * ih) / iw); // a long thing in a tall box: thinner, its top stays where the feet stand
  if (name === "ladder") {
    if (r > 1) return cut(0, (ih - ih / r) / 2, iw, ih / r, -W / 2, -H / 2, W, H);
    for (let y = -H / 2, h = (W * ih) / iw; y < H / 2 - 0.5; y += h) { const v = Math.min(h, H / 2 - y); cut(0, 0, iw, (ih * v) / h, -W / 2, y, W, v + 0.5); } return;
  }
  if (ROW.has(name) && !o.one) {
    const w = r > 1 ? (H * iw) / ih : W, h = r > 1 ? H : (W * ih) / iw, n = Math.max(2, Math.ceil((r > 1 ? r : 1 / r) - 0.12));
    for (let i = 0; i < n; i++) cut(0, 0, iw, ih, -W / 2 + ((W - w) * i) / (n - 1), -H / 2 + ((H - h) * i) / (n - 1), w, h); return;
  }
  const k = r > 1 ? (H / ih) * Math.min(1.12, r) : (W / iw) * Math.min(1.08, 1 / r), w = iw * k * (o.thin ?? 1), h = ih * k;
  cut(0, 0, iw, ih, -w / 2, FEET.has(name) ? H / 2 - h : -h / 2, w, h);
}
/** Goes to (cx, cy) and into a frame where width and height count the same on the glass, also when the game has turned the board (a flipper). Returns how many of those units one unit of the board's width is. */
function level(g: G, cx: number, cy: number): number {
  const m = g.getTransform(), X = m.a * cx + m.c * cy + m.e, Y = m.b * cx + m.d * cy + m.f, wide = Math.hypot(m.a, m.b), sx = g.canvas.width / (stage.r - stage.l), sy = g.canvas.height / (stage.b - stage.t);
  const turned = Math.abs(m.b) + Math.abs(m.c) > 0.002 * wide, k = turned ? sy * Math.hypot(m.a / sx, m.b / sy) : Math.hypot(m.c, m.d), f = m.a * m.d - m.b * m.c < 0 ? -1 : 1, co = (m.a / wide) * k, si = (m.b / wide) * k;
  g.setTransform(co, si, -si * f, co * f, X, Y); return wide / k;
}
/** A thing that belongs exactly to this box of the board (a tile, a wall stone, a platform): never stretched, see above. */
export function fill(g: G, name: string, x: number, y: number, w: number, h: number, o: Box = {}): boolean {
  return boxed(g, name, x + w / 2, y + h / 2, w, h, o, true);
}
export const stones = fill;
/** The same with the box in true units around its middle: `W` and `H` are both measured like heights. */
export function boxed(g: G, name: string, cx: number, cy: number, W: number, H: number, o: Box = {}, board = false): boolean {
  const im = name in artJson ? artPic(`art/${name}`) : null; if (!im) return false;
  g.save(); const q = level(g, cx, cy); if (o.rot) g.rotate(o.rot); if (o.alpha != null) g.globalAlpha *= o.alpha;
  shaped(g, name, im, board ? W * q : W, H, o); g.restore(); return true;
}
/** A thing that lies along the board (car, log): exactly `w` long because the game counts with that length. A log grows in its middle; of cars and turtles there are as many, one behind the other, as fit in their true shape. */
export function along(g: G, name: string, x: number, y: number, w: number, h: number, flip = false): boolean {
  const a = (artJson as unknown as Record<string, [number, number]>)[name], im = a ? artPic(`art/${name}`) : null; if (!a || !im) return false;
  const W = w * squeeze(g), one = (h * a[0]) / a[1], n = BAR[name] ? 1 : Math.max(1, Math.round(W / one / 1.12)), H = BAR[name] ? Math.min(h, (W * a[1]) / a[0]) : Math.min(h * 1.3, ((W / n) * a[1]) / a[0]);
  g.save(); g.translate(x, y); g.scale((flip ? -1 : 1) / squeeze(g), 1);
  if (BAR[name]) shaped(g, name, im, W, H, {}); else for (let i = 0; i < n; i++) { const L = (H * a[0]) / a[1]; g.drawImage(im, 0, 0, im.naturalWidth, im.naturalHeight, -W / 2 + ((i + 0.5) * W) / n - L / 2, -H / 2, L, H); }
  g.restore(); return true;
}
/** Somebody of the cast, or a boss in one of his poses ("goliat-4"), feet at (x, y); `tall` = height in units of the pose sheet's first picture. */
export function who(g: G, name: string, x: number, y: number, tall: number, t: number, o: Mood = {}): boolean {
  actor(g, x, y);
  const ok = drawCast(g, name, x, y, 1, t, { ...o, tall });
  g.restore();
  return ok;
}
/** How much narrower than high a unit is on this glass. */
export const squeeze = (g: G): number => { const m = g.getTransform(); return Math.hypot(m.a, m.b) / Math.max(1e-4, Math.hypot(m.c, m.d)); };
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
/**
 * A hole in the ground seen from the side (owner, 26 Dec: "this hole does not look like a hole. It just looks like a blank piece is missing a drawing"): the cut earth goes down on both sides with a crumbling edge,
 * and between them it gets darker and darker. Never the scenery behind. `glow` = something burns at the bottom; `ox` = how far the ground has scrolled.
 */
export function chasm(g: G, name: string, x0: number, x1: number, top: number, o: { bottom?: number; ox?: number; size?: number; glow?: boolean; seed?: number } = {}): void {
  const bottom = o.bottom ?? stage.b + 12, w = x1 - x0, q = squeeze(g), n = Math.max(4, Math.round((bottom - top) / 26)), seed = o.seed ?? 0;
  const rock = (k: number) => Math.abs(Math.sin(seed * 12.9 + k * 78.2) * 43758.5) % 1, deep = (bottom - top) / n, bite = Math.min(13, w * 0.07), rim = Math.min(3, w * 0.02);
  const shape = () => {
    g.beginPath(); g.moveTo(x0 + rim / q, top - 2);
    for (let i = 1; i <= n; i++) g.lineTo(x0 + (rim + rock(i) * bite) / q, top + deep * i);
    for (let i = n; i >= 1; i--) g.lineTo(x1 - (rim + rock(i + 50) * bite) / q, top + deep * i);
    g.lineTo(x1 - rim / q, top - 2); g.closePath();
  };
  g.save(); g.beginPath(); g.rect(x0 - 1, top, w + 2, bottom - top); g.clip();
  if (!floor(g, name, x0 - 1, top, w + 2, bottom - top, { ox: o.ox, size: o.size ?? 330 })) { g.fillStyle = "#6b4524"; g.fillRect(x0 - 1, top, w + 2, bottom - top); }
  shape(); g.clip();
  floor(g, name, x0, top, w, bottom - top, { ox: (o.ox ?? 0) * 0.82, size: (o.size ?? 330) * 0.72 }); // the back wall, further away
  const d = g.createLinearGradient(0, top, 0, bottom); d.addColorStop(0, "rgba(12,7,16,.52)"); d.addColorStop(0.3, "rgba(9,5,13,.82)"); d.addColorStop(0.62, "rgba(6,3,10,.97)"); d.addColorStop(1, "#050308"); g.fillStyle = d; g.fillRect(x0, top - 2, w, bottom - top + 4);
  if (o.glow) { const f = g.createLinearGradient(0, bottom - (bottom - top) * 0.62, 0, bottom); f.addColorStop(0, "rgba(255,90,20,0)"); f.addColorStop(1, "rgba(255,110,24,.62)"); g.fillStyle = f; g.fillRect(x0, top, w, bottom - top); }
  const side = Math.min(46 / q, w * 0.3);
  for (const [a, b] of [[x0, x0 + side], [x1, x1 - side]]) { const s = g.createLinearGradient(a, 0, b, 0); s.addColorStop(0, "rgba(4,2,8,.75)"); s.addColorStop(1, "rgba(4,2,8,0)"); g.fillStyle = s; g.fillRect(Math.min(a, b), top - 2, side, bottom - top + 4); }
  shape(); g.strokeStyle = "rgba(20,10,14,.85)"; g.lineWidth = rim * 2; g.stroke(); // the broken edge
  g.restore();
}
/** Painted ground that runs to the horizon (a runner's road): `at(y)` tells for a line of the glass how big things are there (k), where the middle is (x) and how far away it is (z). */
export function plain(g: G, name: string, top: number, bottom: number, at: (y: number) => { k: number; x: number; z: number }, o: { size?: number; mood?: number; /** <1: the pattern repeats more often along the road */ squash?: number } = {}): boolean {
  // In landscape each of the two perspective layers used to stamp ~110
  // overlapping strips onto just 217 rows. Match their edges to actual pixels.
  const m = g.getTransform();
  const wide = stage.wide && m.d > 0;
  const snap = (y: number) => wide ? (Math.round(m.d * y + m.f) - m.f) / m.d : y;
  let y = snap(top), ok = true;
  const end = snap(bottom);
  while (y < end && ok) {
    const step = wide ? Math.max(4 / m.d, 6 + (y - top) * 0.038) : 3 + (y - top) * 0.014;
    const next = Math.min(end, snap(y + step));
    const h = next - y, a = at(y), b = at(next), sy = h / Math.max(1e-3, a.z - b.z);
    g.save(); g.transform(a.k, 0, 0, sy, a.x, y);
    ok = drawGround(g, name, (stage.l - 40 - a.x) / a.k, 0, (stage.r - stage.l + 80) / a.k, (wide ? h : h + 0.8) / sy, { size: o.size ?? 420, oy: a.z, squash: o.squash });
    g.restore(); y = next;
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
  const ok = fill(g, "cage", x, y, w, h), a = (artJson as unknown as Record<string, [number, number]>).cage, W = Math.min(w, ((h * 1.12 * a[0]) / a[1]) / squeeze(g)), X = x + (w - W) / 2; person();
  for (let i = 0; i < 5; i++) { const u = X + W * (0.12 + i * 0.19), b = W / 45; g.fillStyle = "#1d2230"; g.fillRect(u - b, y + h * 0.16, b * 2, h * 0.7); g.fillStyle = "#8b95ab"; g.fillRect(u - b / 2, y + h * 0.16, b / 2, h * 0.7); }
  return ok;
}
