/**
 * THE PAINTER OF THE 40 ROADS. The roads (branch path-doors, road-game/camino) know where a thing stands and what it does; here is how it looks: our own paintings for the things
 * (scripts/art/roads.txt), the land behind (public/hero/bg/r00..r39), the ground and the ledges. The roads ask through `painter` (camino/art.ts); every function returns false while its
 * picture is on the way, and then the road draws its old simple shape for that moment.
 */
import { checkedCell, prepareSheet } from "./pictos";
import { paintedWidth, artPic, drawBg, drawGround, dropSheets, groundIn, groundMean, groundReady, inkOf, layBox, layGround, layRows, SHEET } from "./art";
import artJson from "./data/art.json";
import { isLight } from "./speed";
import { drawCast } from "./cast";
import { chasm } from "./games/paint";
import castJson from "./data/cast.json";
import roadsJson from "./data/roads.json";
import thingsJson from "./data/road-things.json";
import signsJson from "./data/signs.json";
import moreJson from "./data/road-more.json";
type G = CanvasRenderingContext2D;
type Thing = [kind: "art" | "cast" | "road", name: string, x: number, y: number, w: number, h: number, flags: string];
const THINGS = roadsJson as unknown as Record<string, Thing>, CAST = castJson as unknown as Record<string, [number, number, number]>, USED = thingsJson as unknown as Record<string, string[]>;
const pic = (g: G, path: string, x: number, y: number, w: number, h: number, flip = false): boolean => {
  const im = artPic(path); if (!im) return false;
  if (flip) { g.save(); g.scale(-1, 1); g.drawImage(im, -x - w, y, w, h); g.restore(); } else g.drawImage(im, x, y, w, h);
  return true;
};
const place = (g: G, k: string): boolean => { const a = THINGS[k]; return !!a && a[0] !== "cast" && pic(g, `${a[0] === "road" ? "road" : "art"}/${a[1]}`, a[2], a[3], a[4], a[5], a[6].includes("f")); };
const arrow = (g: G, x: number, y: number, turn: number): void => {
  g.save(); g.translate(x, y); g.rotate(turn); g.lineJoin = "round"; g.beginPath(); g.moveTo(-19, -7); g.lineTo(2, -7); g.lineTo(2, -17); g.lineTo(21, 0); g.lineTo(2, 17); g.lineTo(2, 7); g.lineTo(-19, 7); g.closePath();
  g.strokeStyle = "#5b2f14"; g.lineWidth = 5; g.stroke(); g.fillStyle = "#fff3cf"; g.fill(); g.restore();
};
const TURN: Record<string, number> = { north: -Math.PI / 2, east: 0, south: Math.PI / 2, west: Math.PI, sign: 0 };
/** The light of a place on a picture (a green tree is blue at night); every picture is dyed once. */
const dyed = new Map<string, HTMLCanvasElement>();
function lit(path: string, light: string): CanvasImageSource | null {
  const im = artPic(path); if (!im || !light) return im;
  const key = path + light, have = dyed.get(key); if (have) return have;
  const c = document.createElement("canvas"), k = Math.min(1, 320 / im.naturalHeight); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); const q = c.getContext("2d")!;
  q.drawImage(im, 0, 0, c.width, c.height); q.globalCompositeOperation = "source-atop"; q.globalAlpha = 0.62; q.fillStyle = light; q.globalCompositeOperation = "multiply"; q.fillRect(0, 0, c.width, c.height);
  q.globalAlpha = 1; q.globalCompositeOperation = "destination-in"; q.drawImage(im, 0, 0, c.width, c.height); dyed.set(key, c); return c;
}
/** One thing of a road, its foot at (0, 0). `t` = the road's clock. */
function thing(g: G, k: string, t: number): boolean {
  if (k[0] === "~") { // in the light of its road: "~#8f97d6~art:oak:330"
    const [, light, own] = k.split("~"), [, name, wide] = own.split(":"), size = (artJson as unknown as Record<string, [number, number]>)[name], im = size && lit(`art/${name}`, light); if (!im) return false;
    const H = (+wide * size[1]) / size[0]; g.drawImage(im, -wide / 2, -H, +wide, H); return true;
  }
  if (k.startsWith("art:")) { const [, name, wide] = k.split(":"), size = (artJson as unknown as Record<string, [number, number]>)[name]; if (!size) return false; const H = (+wide * size[1]) / size[0]; return pic(g, `art/${name}`, -wide / 2, -H, +wide, H); }
  if (k === "bonusBrick") {
    const base = THINGS.brick, coin = THINGS.coin, size = base[5] * .74;
    if (!place(g, "brick")) return false;
    pic(g, `art/${coin[1]}`, base[2] + (base[4] - size) / 2, base[3] + (base[5] - size) / 2, size, size);
    return true;
  }
  const a = THINGS[k];
  if (k === "signal") return pic(g, `art/${t % 4 < 2.45 ? "r-signalgreen" : "r-signalred"}`, a[2], a[3], a[4], a[5]);
  if (!a) return false;
  if (a[0] === "cast") return drawCast(g, a[1], a[2] + a[4] / 2, 0, 1, t, { tall: (a[5] * 420) / (CAST[a[1]]?.[1] ?? 420), face: a[6].includes("f") ? -1 : 1, shadow: false });
  const cx = a[2] + a[4] / 2, cy = a[3] + a[5] / 2;
  if (k === "gear" || k === "fan") { g.save(); g.translate(cx, cy); g.rotate(t * (k === "fan" ? 5 : 1.2)); const ok = pic(g, `${a[0]}/${a[1]}`, -a[4] / 2, -a[5] / 2, a[4], a[5]); g.restore(); return ok; }
  if (k === "coin" || k === "chain") { const s = Math.abs(Math.cos(t * 2.2)) * 0.8 + 0.2; g.save(); g.translate(cx, 0); g.scale(s, 1); const ok = pic(g, `${a[0]}/${a[1]}`, -a[4] / 2, a[3], a[4], a[5]); g.restore(); return ok; }
  if (k === "fire" || k === "torch") { g.save(); g.transform(1, 0, 0.05 * Math.sin(t * 7), 1 + 0.05 * Math.sin(t * 11), 0, 0); const ok = place(g, k); g.restore(); return ok; }
  if (k in TURN) { if (!place(g, k)) return false; arrow(g, cx, a[3] + a[5] * 0.36, TURN[k]); return true; }
  if (a[6].includes("d")) { g.save(); g.filter = "none"; g.globalAlpha *= 0.62; const ok = place(g, k); g.restore(); return ok; }
  return place(g, k);
}
// ---- the land behind ------------------------------------------------------------------------------------------------------------------------------------------------------------
const two = (n: number): string => `r${String(n).padStart(2, "0")}`;
/** Rooms of a road that are another place than the road itself (0-based road: room: painting). */
const ROOMS: Record<number, Record<number, string>> = { 14: { 2: "cave" }, 26: { 98: "r11" } }; // 98 = out of the mine into the green land
/** Where the land of a painting begins, from its top (0..1): the roads that run away from us put their own ground there. */
const HORIZON: Record<number, number> = { 0: 0.42, 1: 0.56, 4: 0.58, 11: 0.39, 17: 0.6, 19: 0.62, 20: 0.66, 23: 0.66, 26: 0.6, 27: 0.54, 29: 0.6, 34: 0.58, 35: 0.6, 37: 0.52, 38: 0.62 };
export const landOf = (road: number, room = 0): string => room === 99 ? "cave" : ROOMS[road]?.[room] ?? two(road);
/** The painting behind a road, over the whole glass. `scroll` = how far it has moved to the left (points), `rise` 0..1 = how high the hero has climbed. */
function back(g: G, w: number, h: number, road: number, room: number, scroll: number, rise: number): boolean {
  const H = h * 1.14; return drawBg(g, landOf(road, room), 0, -(H - h) * (1 - rise), w, H, -scroll);
}
let here = -1; // the road that was painted last
/** The land at the end of a road that runs away from us: its horizon stands on the line `y`. */
function far(g: G, w: number, y: number, road: number, room: number, scroll: number): boolean {
  const name = landOf(road, room), im = artPic(`bg/${name}`); if (!im) return false; if (road !== here) { here = road; dropSheets(); } held = null; lots = new Map(); boxes = []; lotG = null; waits = true; // a new picture: from here to `mist` its ground is laid, and nothing but its ground
  const at = HORIZON[road] ?? 0.55, iw = paintedWidth(im), ih = im.naturalHeight, s = Math.max((y + 4) / (ih * at), (w * 1.1) / iw), W = iw * s, room2 = (W - w) / 2, x = -room2 - Math.max(-room2, Math.min(room2, scroll)), part = Math.min(ih, ih * at + 40 / s);
  g.drawImage(im, 0, 0, im.naturalWidth, part, x, y - ih * at * s, W, part * s); return true;
}
/** Roads that run away from us: [the land on both sides, the road itself, the light over them, the haze where they meet the sky]. */
const RUN: Record<number, [land: string, road: string, light: string, haze: string]> = {
  0: ["meadow", "brick", "", "#f6cf9d"], 1: ["river", "earth", "#b9cfa4", "#dce7cd"], 4: ["meadow", "earth", "", "#f2dda6"], 11: ["meadow", "earth", "", "#dcedf0"], 17: ["night", "brick", "#8f97d6", "#41538f"], 19: ["sunset", "earth", "#c08a80", "#d9785c"],
  20: ["cave", "earth", "#7d87bd", "#39466b"], 23: ["meadow", "earth", "#d59ac0", "#d98aa0"], 26: ["cave", "earth", "#a9a9c6", "#4b5366"], 27: ["snow", "marble", "#a7c5ee", "#c2ddf5"], 29: ["meadow", "earth", "#8a9f9a", "#9db0ae"], 34: ["sunset", "desert", "", "#e9b88c"],
  35: ["night", "earth", "#9d9dd2", "#6b86c4"], 37: ["meadow", "earth", "", "#f3dfa8"], 38: ["river", "wood", "#7379bd", "#6f6a9c"],
};
/** A band of the old drawing in one of these colours is another ground than the road's own. */
const SAME = (name: string, ...cols: string[]): [string, string][] => cols.map((c) => [c, name]);
const GROUND = new Map([...SAME("river", "#368795", "#368490", "#458ba4", "#579eb5", "#3a9292", "#287689", "#4daab3", "#529ba3", "#83b2c3", "#547076", "#27869d", "#308ea3"), ...SAME("snow", "#a6d5e9", "#a5e3ec", "#e8f6fa", "#d7edf8"), ...SAME("roof", "#ca5431", "#da6336", "#933e32", "#b96642", "#ce8050"),
  ...SAME("marble", "#d9b58d", "#e6bd99"), ...SAME("wood", "#864633", "#73493c", "#949e77", "#a7a671", "#918053", "#76553b", "#9ca985"), ...SAME("meadow", "#456639", "#809444", "#47685a", "#93ad49", "#77a861"), ...SAME("desert", "#8e5c4c"), ...SAME("marble", "#d99167", "#e6ad75", "#72aaa4"), ...SAME("earth", "#6e5646", "#74624d", "#dec581", "#d6c8a5", "#a0705c", "#8c5b49")]);
/** Colours that say something (stop, go, the low lane): they lie over the painted road. */
const SAYS = new Set(["#f17154", "#68dcba", "#f2cd93", "#cd4841", "#d59b60"]);
/** A colour in the light of its road (what the light would make of it if it lay over everything). */
const litInks = new Map<string, string>(), say3 = (r: number, g: number, b: number, a = 1): string => (a < 1 ? `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${a})` : `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`);
function inLight(col: string, light: string): string {
  if (!light) return col; const key = col + light, have = litInks.get(key); if (have) return have; const c = inkOf(col), l = inkOf(light); if (!c || !l) return col;
  if (litInks.size > 400) litInks.clear(); const s = say3((c[0] * l[0]) / 255, (c[1] * l[1]) / 255, (c[2] * l[2]) / 255, c[3]); litInks.set(key, s); return s;
}
/** The one colour of a ground far away, in the light of its road, with `over` laid on it. */
const flats = new Map<string, string>();
function flat(name: string, light: string, over = "", much = 0): string {
  const key = name + light + over + much, have = flats.get(key); if (have) return have; const m = groundMean(name), o = over ? inkOf(over) : null, l = light ? inkOf(light) : null, c = m.map((v, i) => (o ? v * (1 - much) + o[i] * much : v) * (l ? l[i] / 255 : 1)) as [number, number, number], s = say3(...c);
  if (artPic(`bg/ter-${name}`)) flats.set(key, s); return s;
}
/**
 * WHAT HAS ONE COLOUR IS PAINTED TOGETHER. A road that runs away from us asks for hundreds of small flat pieces in one picture (glints on the water, planks, white lines, the edges, the ground far away). Painting each for itself is
 * what an old phone cannot do; so they wait, colour by colour, and go onto the glass in one stroke each: when something else would lie over or under them (`clear`), and at the latest when the road paints anything that is no ground.
 */
type Lot = { col: string; wide: number; p: number[] };
type Strip = { g: G; road: number; col: string; name: string; a: number; b: number; d: number; h: number; z: number; p: (x: number, d: number) => { x: number; y: number; l: number }; bottom: number; w: number };
/** The last painted strip waits one moment too: the planks of road 2 lie over a beam that nobody ever sees, row by row. */
let held: Strip | null = null;
const letGo = (): void => { const s = held; if (s) { held = null; strip(s); } };
let lots = new Map<string, Lot & { at: number }>(), lotG: G | null = null, lotM: DOMMatrix | null = null, boxes: number[] = [], waits = false;
export function flushMarks(): void { letGo(); paintLots(); }
function paintLots(): void {
  const g = lotG, all = lots; if (!g || !all.size) return; lots = new Map(); boxes = []; lotG = null; g.save(); g.setTransform(lotM!); g.globalAlpha = 1; g.lineCap = "butt"; g.lineJoin = "miter";
  for (const { col, wide, p } of all.values()) {
    g.beginPath();
    if (wide) { for (let i = 0; i < p.length; i += 4) { if (p[i] !== p[i - 2] || p[i + 1] !== p[i - 1]) g.moveTo(p[i], p[i + 1]); g.lineTo(p[i + 2], p[i + 3]); } g.strokeStyle = col; g.lineWidth = wide; g.stroke(); }
    else { for (let i = 0; i < p.length; i += 8) { g.moveTo(p[i], p[i + 1]); g.lineTo(p[i + 2], p[i + 3]); g.lineTo(p[i + 4], p[i + 5]); g.lineTo(p[i + 6], p[i + 7]); g.closePath(); } g.fillStyle = col; g.fill(); }
  }
  g.restore();
}
/** Would the box x0..x1, y0..y1 come to lie over something that still waits and belongs under it? (`mine` = where its own colour stands in the order; -1 = it is painted at once.) What waits is painted first, then. */
function clear(x0: number, x1: number, y0: number, y1: number, mine: number): void {
  for (let i = boxes.length - 5, n = 0; i >= 0 && n < 48; i -= 5, n++) if (boxes[i + 4] > mine && boxes[i + 3] - y0 > 1.7 && y1 - boxes[i + 2] > 1.7 && boxes[i + 1] - x0 > 0.5 && x1 - boxes[i] > 0.5) return paintLots();
}
function later(g: G, col: string, wide: number, ...p: number[]): void {
  if (lotG && g !== lotG) paintLots(); const key = `${col} ${wide}`; let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]); }
  if (lots.size) clear(x0, x1, y0, y1, lots.get(key)?.at ?? lots.size); if (!lots.size) { lotG = g; lotM = g.getTransform(); }
  let l = lots.get(key); if (!l) lots.set(key, (l = { col, wide, p: [], at: lots.size })); for (const v of p) l.p.push(v); boxes.push(x0, x1, y0, y1, l.at);
}
/** The height of one row of a road, in points of the canvas. */
const ROW = 2;
/** One strip of a road that runs away from us, from `a` to `b` across and from `d` to `d + h` ahead. False = a small coloured mark, the road draws it itself. */
function band(g: G, road: number, col: string, a: number, b: number, d: number, h: number, z: number, p: (x: number, d: number) => { x: number; y: number; l: number }, bottom: number, whole?: number): boolean {
  if (b < a) { [a, b] = [b, a]; whole = whole && -whole; } // (asked from right to left: the left bank of road 2 stayed a flat green stripe)
  const w = whole ?? b - a, [land, own, light] = RUN[road] ?? ["meadow", "earth", ""], says = SAYS.has(col), name = ((w > 0.5 || col === "#456639") && GROUND.get(col)) || (w > 40 ? land : w > 2.2 || says ? own : "");
  if (!name) { letGo(); const A = p(a, d), B = p(b, d), C = p(b, d + h), D = p(a, d + h); if (Math.min(A.y, B.y, C.y, D.y) < bottom) later(g, inLight(col, light), 0, A.x, A.y + 1, B.x, B.y + 1, C.x, C.y, D.x, D.y); return true; }
  if (!waits) flushMarks(); if (!groundReady(name)) { flushMarks(); return false; }
  if (held && held.g === g && held.d === d && held.h === h && a <= held.a && b >= held.b) held = null; letGo(); held = { g, road, col, name, a, b, d, h, z, p, bottom, w }; if (!waits) flushMarks(); return true;
}
function strip({ g, road, col, name, a, b, d, h, z, p, bottom, w }: Strip): void {
  const light = RUN[road]?.[2] ?? "", says = SAYS.has(col);
  const wide = w > 6.6 && w < 9 ? w : 6.6, T = ((w > 40 ? 9 : wide) / SHEET) * 2, y0 = p(a, d).y, y1 = p(a, d + h).y, tilt = p(b, d).y - y0; if (Math.min(y0, y1) + Math.min(0, tilt) > bottom || y0 === y1) return;
  // A colour over the painting: what says something (stop, go), and the snow at dusk (road 28).
  const dusk = road === 27 && w > 2, over = says ? col : dusk ? (w > 10 ? "#473070" : w > 3 ? "#29205c" : "#2786b4") : "", much = says ? 0.6 : dusk ? (w > 10 ? 0.27 : w > 3 ? 0.64 : 0.32) : 0;
  // The road itself is laid in thin strips and columns, each one slanted towards the horizon: in one tall upright piece every joint of the paving was a little staircase, not a straight line.
  const open = w > 40, n = open ? Math.max(1, Math.min(8, Math.ceil(Math.abs(y0 - y1) / 16))) : Math.max(1, Math.min(24, Math.ceil(Math.abs(y0 - y1) / 6))), sight = (bottom * g.canvas.width) / g.canvas.height;
  for (let i = 0; i < n; i++) { // a near strip is cut in thin ones, so that the painting really lies down
    const e = d + (h * i) / n, f = d + (h * (i + 1)) / n, A = p(a, e), B = p(b, e), C = p(b, f), D = p(a, f); if (Math.min(A.y, B.y, C.y, D.y) > bottom || A.y === D.y) continue;
    const away = Math.max(0, Math.min(0.92, (e - 9) / 20)), up = A.y > D.y ? 0.8 : -0.8, v = ((z + e) % (SHEET * T)) / T, dv = (f - e) / T;
    // The path reaches a hair under the strip behind it as well: the grass of its own strip showed through the seam as a thin green line across the whole road.
    const back = open ? 0 : up;
    if (away > 0.84 || (w < 2.2 && !says && isLight())) { later(g, flat(name, light, says ? col : "", 0.5), 0, A.x, A.y + up, B.x, B.y + up, C.x, C.y - back, D.x, D.y - back); continue; } // so far away it is one colour (and a narrow bank is, for a slow phone)
    if (lots.size) clear(Math.min(A.x, D.x), Math.max(B.x, C.x), Math.min(A.y, B.y, C.y, D.y), Math.max(A.y, B.y, C.y, D.y), -1);
    const paint = groundIn(name, light, over, much, Math.round(away * 10) / 10); // no flicker of tiny stones far away: they melt into their one colour
    const cols = open || b - a < 1.2 || e > 20 ? 1 : 4, ux = (B.x - A.x + C.x - D.x) / 2 / (b - a), uy = (B.y - A.y + C.y - D.y) / 2 / (b - a), at = open ? 0 : wide / 2;
    if (!open && !uy && A.y > D.y && (a + at) / T >= 0 && (b + at) / T <= SHEET) {
      layRows(g, paint, { x: D.x - (a + at) * ((C.x - D.x) / (b - a)), y: D.y, k: ((C.x - D.x) / (b - a)) * T }, { x: A.x - (a + at) * ((B.x - A.x) / (b - a)), y: A.y, k: ((B.x - A.x) / (b - a)) * T }, (a + at) / T, (b + at) / T, v + dv, v, (ROW * bottom) / g.canvas.height, i === n - 1, i === 0, bottom);
      // Rows end in tiny steps: one fine line along both edges, in the ground's own colour, and they are as smooth as cut with a knife.
      if (!isLight()) { const edge = flat(name, light, over, much), W = (1.6 * bottom) / g.canvas.height; later(g, edge, W, A.x, A.y, D.x, D.y); later(g, edge, W, B.x, B.y, C.x, C.y); }
    }
    // Where the ground leans to one side: in columns. The two outer ones lie on the edges of the road, the inner ones over their inner sides.
    else    for (const j of cols === 1 ? [0] : [0, 3, 1, 2]) {
      let l = a + ((b - a) * j) / cols, r = a + ((b - a) * (j + 1)) / cols; const c0 = open ? Math.max(a, Math.min(b, 0)) : cols === 1 ? (l + r) / 2 : j === 0 ? a : j === 3 ? b : (l + r) / 2, M = p(c0, e), K = p(c0, f), vx = (K.x - M.x) / dv, vy = (K.y - M.y) / dv; if (!vy) continue;
      if (open && ux > 0) { l = Math.max(l, c0 + (-8 - Math.max(M.x, K.x)) / ux); r = Math.min(r, c0 + (sight + 8 - Math.min(M.x, K.x)) / ux); } // only what the glass shows
      const u = (c0 + at) / T, more = cols > 1 && ux ? 0.5 / Math.abs(ux) / T : 0, near = 0.8 / Math.abs(vy); // the painting is nailed to the road: it comes nearer as he runs
      layGround(g, paint, ux * T, uy * T, open ? 0 : vx, vy, M.x - ux * T * u - (open ? 0 : vx * v), M.y - uy * T * u - vy * v, (l + at) / T - (j ? more : 0), v - near, (r + at) / T + (j < cols - 1 ? more : 0), v + dv + (open ? 0 : near));
    }
  }
}
/**
 * A HOLE in a road that runs away from us (owner, 26 Dec: "this hole does not look like a hole"). One painter for every road: the wall on the far side seen from the front (broken tiles, earth or stones,
 * scripts/art: strip-edges), both side walls, the dark below, and a broken rim. `a`..`b` across, `near`..`far` ahead; `z` = where he is, so that the breaks stay where they are.
 */
function pit(g: G, look: "roof" | "earth" | "stone", a: number, b: number, near: number, far: number, z: number, p: (x: number, y: number, d: number) => { x: number; y: number; l: number }, bottom: number): boolean {
  flushMarks(); const im = artPic(`art/edge-${look}`); if (!im) return false; if (far < -4 || near >= far) return true;
  const W = 7, iw = im.naturalWidth, ih = im.naturalHeight, deep = (W * ih) / paintedWidth(im), up = deep * 0.05, rnd = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5; return v - Math.floor(v); }, from = Math.max(near, -4.5), wide = b - a, small = wide < 2;
  const rim: { x: number; y: number; l: number }[] = [], nA = Math.max(2, Math.round(wide / 0.4)), jx = Math.min(0.16, wide * 0.1), bump = look === "roof" ? 0.2 : 0.08;
  for (let i = 0; i <= nA; i++) rim.push(p(a + (wide * i) / nA, 0, from - (i % nA ? (rnd(i * 3.1 + a) > 0.72 ? 0.42 : rnd(i * 5.3 + a) * 0.12) : 0)));
  const edge = (dy: number, start: boolean) => rim.forEach((q, i) => { if (!i) { if (start) g.moveTo(q.x, q.y + dy * q.l); return; } const o = rim[i - 1], c = p(a + (wide * (i - 0.5)) / nA, 0, from + bump); g.quadraticCurveTo(c.x, Math.min(o.y, q.y) - Math.abs(c.y - rim[0].y) * 1.3 + dy * q.l, q.x, q.y + dy * q.l); }); // round tile ends, some are gone
  const side = (x: number, s: number, back: boolean) => { const o: typeof rim = []; const v0 = Math.ceil((z + from) * 2), v1 = Math.min(Math.floor((z + far) * 2), v0 + 90); for (let v = v0; v <= v1; v++) o.push(p(x + s * rnd(v * 1.7 + s) * jx, 0, v / 2 - z)); return back ? o.reverse() : o; };
  const right = side(b, 1, false), left = side(a, -1, true), F = p(a, 0, far), G2 = p(b, 0, far);
  g.save(); g.beginPath(); edge(0, true);
  for (const q of right) g.lineTo(q.x, q.y); g.lineTo(G2.x, G2.y - up * G2.l); g.lineTo(F.x, F.y - up * F.l); for (const q of left) g.lineTo(q.x, q.y); g.closePath();
  g.save(); g.clip(); const top = F.y, low = Math.min(bottom, p(a, 0, from).y), deepest = g.createLinearGradient(0, top, 0, Math.max(top + 1, low)); deepest.addColorStop(0, "#1a1017"); deepest.addColorStop(0.5, "#0b070d"); deepest.addColorStop(1, "#050308"); g.fillStyle = deepest; g.fillRect(Math.min(F.x, rim[0].x) - 900, top - F.l, 4000, low - top + F.l * 2);
  const down = deep * 1.9, floor = small ? "" : look === "roof" ? "wood" : "earth"; // the ground far below, only just to be seen
  if (floor && F.l > 8) for (let i = 0; i < 5; i++) { const e = from + ((far - from) * i) / 5, f = from + ((far - from) * (i + 1)) / 5, A = p(a, -down, e), B = p(b, -down, e), C = p(b, -down, f), D = p(a, -down, f); if (D.y > bottom + 40) continue; const T = 5 / 1280, l = (A.l + D.l) / 2, sy = (A.y - D.y) / (f - e); layBox(g, floor, l * T, -sy * T, (A.x + B.x) / 2, A.y + sy * ((z + e) % (SHEET * T)), Math.min(A.x, D.x), D.y, Math.max(B.x, C.x) - Math.min(A.x, D.x), A.y + 0.8 - D.y); }
  if (floor) { const m = p((a + b) / 2, -down, (Math.max(from, -1) + far) / 2), r = Math.max(4, m.l * wide * 0.62), d = g.createRadialGradient(m.x, m.y, r * 0.1, m.x, m.y, r); d.addColorStop(0, "rgba(10,5,14,.5)"); d.addColorStop(0.6, "rgba(8,4,12,.8)"); d.addColorStop(1, "rgba(5,3,8,.95)"); g.fillStyle = d; g.fillRect(m.x - 4000, top - F.l, 8000, low - top + F.l * 2); }
  if (F.l * wide > 3) for (let x = Math.floor(a / W) * W; x < b; x += W) { const q = p(x, 0, far); g.drawImage(im, 0, 0, iw, ih, q.x, q.y - up * q.l, W * q.l + 0.6, deep * q.l); } // the far wall
  for (const [x, s] of [[a - jx * 0.6, 1], [b + jx * 0.6, -1]] as const) { const dark: number[] = []; for (let v = Math.floor(z + Math.min(far, from + 26)); v >= z + from - 1; v--) { // the two side walls, one step at a time
    const e = Math.max(from - 0.4, v - z), f = Math.min(far, v + 1 - z); if (f <= e) continue; const A = p(x, 0, e), B = p(x, 0, f), D = p(x, -deep, e), C = p(x, -deep, f); if (Math.abs(B.y - A.y) < 0.3) continue;
    const sw = iw / W, sx = (((v % W) + W) % W) * sw, q0 = e - (v - z), part = f - e, n = part > 0.5 && A.l > 60 ? 3 : 1;
    for (let k = n - 1; k >= 0; k--) { const t0 = k / n, t1 = (k + 1) / n, P0 = p(x, 0, e + part * t0), P1 = p(x, 0, e + part * t1), P3 = p(x, -deep, e + part * t0), P2 = p(x, -deep, e + part * t1), w0 = (sw * part) / n;
      g.save(); g.transform(/* from the far end to the near one: each covers the slanted edge of the one behind it, so none has to be cut out */ (P1.x - P0.x) / w0, (P1.y - P0.y) / w0, ((P3.x - P0.x) / ih + (P2.x - P1.x) / ih) / 2, ((P3.y - P0.y) / ih + (P2.y - P1.y) / ih) / 2, P0.x, P0.y - up * P0.l); g.drawImage(im, sx + sw * (q0 + part * t0), 0, w0, ih, -0.6, 0, w0 + 1.2, ih * 1.04); g.restore(); }
    dark.push(A.x, A.y - up * A.l, B.x, B.y - up * B.l, C.x, C.y, D.x, D.y);
  }
    g.beginPath(); for (let i = 0; i < dark.length; i += 8) { g.moveTo(dark[i], dark[i + 1]); g.lineTo(dark[i + 2], dark[i + 3]); g.lineTo(dark[i + 4], dark[i + 5]); g.lineTo(dark[i + 6], dark[i + 7]); g.closePath(); } g.fillStyle = s > 0 ? "rgba(8,4,16,.5)" : "rgba(8,4,16,.34)"; g.fill(); } // their shade in one stroke
  g.restore();
  g.lineJoin = "round"; const l = p(a, 0, from).l;
  for (const [col, w, dy] of [["rgba(44,14,14,.9)", 0.07, 0.0], ["rgba(255,196,140,.55)", 0.035, 0.06]] as const) { g.beginPath(); edge(dy, true); g.strokeStyle = col; g.lineWidth = Math.max(0.8, w * l); g.stroke(); } // the near edge: its own shadow, and a little light on the tiles
  // The side rims grow wider towards us: some eight widths instead of one stroke for each of 180 little pieces.
  g.strokeStyle = "rgba(30,12,16,.8)"; for (const q of [right, left]) for (let i = 1, k = 0; i < q.length; i = k) { const W = Math.max(0.6, 0.05 * q[i].l); g.beginPath(); g.moveTo(q[i - 1].x, q[i - 1].y); for (k = i; k < q.length; k++) { const v = Math.max(0.6, 0.05 * q[k].l) / W; if (v > 1.4 || v < 0.72) break; g.lineTo(q[k].x, q[k].y); } g.lineWidth = W * (q[Math.min(k, q.length - 1)].l > q[i].l ? 1.18 : 0.86); if (W === 0.6) g.lineWidth = 0.6; g.stroke(); }
  g.restore(); return true;
}
/** A cut through the ground, seen from the front: broken edge on top, earth, stones or lava rock going down into the dark. `ox` = how far the road has scrolled. */
function face(g: G, look: "roof" | "earth" | "stone" | "lava", x: number, y: number, w: number, h: number, ox = 0, part = 1): boolean {
  const im = artPic(`art/edge-${look}`); if (!im) return false; const all = h / part, W = (all * paintedWidth(im)) / im.naturalHeight; g.save(); g.beginPath(); g.rect(x, y - h * 0.04, w, h * 1.04); g.clip();
  for (let X = x - (((ox % W) + W) % W); X < x + w; X += W) g.drawImage(im, X, y - h * 0.04, W + 0.6, all * 1.06); g.restore(); return true;
}
/** A crack or pit across the way, seen a little from above: the far wall (`face`), and the broken rim of the near side in front of it. */
function rift(g: G, look: "roof" | "earth" | "stone" | "lava", x: number, y: number, w: number, h: number, ox = 0): boolean {
  if (!face(g, look, x, y, w, h, ox)) return false; const n = Math.max(4, Math.round(w / (h * 0.5))), rnd = (i: number) => { const v = Math.sin((i + Math.round(ox)) * 127.1) * 43758.5; return v - Math.floor(v); }, rim = h * 0.2;
  const d = g.createLinearGradient(0, y + h * 0.3, 0, y + h); d.addColorStop(0, "rgba(6,3,10,0)"); d.addColorStop(1, look === "lava" ? "rgba(120,20,0,.25)" : "rgba(6,3,10,.85)"); g.fillStyle = d; g.fillRect(x, y, w, h);
  g.save(); g.lineJoin = "round"; const path = (dy: number) => { g.beginPath(); for (let i = 0; i <= n; i++) { const X = x + (w * i) / n, Y = y + h - rim * rnd(i) + dy; if (i) g.lineTo(X, Y); else g.moveTo(X, Y); } };
  path(0); g.strokeStyle = "rgba(20,8,14,.9)"; g.lineWidth = Math.max(2, h * 0.09); g.stroke(); path(h * 0.05); g.strokeStyle = "rgba(255,226,180,.6)"; g.lineWidth = Math.max(1, h * 0.035); g.stroke(); g.restore(); return true;
}
/**
 * The ground of a chapter in which he runs towards us (roads 21 and 30): the land from the horizon `top.y` to the lower edge of the glass, and the road on it, wide near us and narrow far away. `foot` = the height of his feet on the
 * glass, `z` = where he is, `per` = points for one step of the road: the stones stay under the things that lie on them.
 */
const half = (light: string): string => { const c = inkOf(light); return c ? say3(102 + c[0] * 0.6, 102 + c[1] * 0.6, 102 + c[2] * 0.6) : light; }; // a light that falls with six tenths of its strength
const LANE: Record<number, [land: string, road: string, light: string, haze: string]> = { 3: ["sunset", "desert", "", "#6d4a4c"], 20: ["cave", "brick", "#9aa3d2", "#39466b"] };
function lane(g: G, road: number, w: number, h: number, top: { l: number; r: number; y: number }, low: { l: number; r: number; y: number }, z: number, foot: number, per: number, wide: number): boolean {
  const [land, own, light, haze] = LANE[road] ?? RUN[road] ?? ["meadow", "earth", "", "#fff"], ready = groundReady(land); if (!groundReady(own) || !ready) return false; const T = 15 / SHEET, step = 4, y0 = Math.round(top.y), glow = light ? half(light) : "", grass = groundIn(land, glow), way = groundIn(own, glow), shade: number[] = [];
  g.save();
  for (let y = y0; y < h; y += step) {
    const k = (y - top.y) / (low.y - top.y), l = top.l + (low.l - top.l) * k, r = top.r + (low.r - top.r) * k, mid = (l + r) / 2, u = (r - l) / wide, sy = Math.abs(per) * T, turn = (z + (y - foot) / per) / T;
    for (const [name, a, b, big] of [[grass, 0, w, 1.6], [way, l, r, 1]] as const) layBox(g, name, u * T * big, sy * big, mid, y - ((turn * Math.sign(per)) % (SHEET * big)) * sy, a, y, b - a, step + 0.4);
    shade.push(l - u * 0.16, y, u * 0.2, r - u * 0.04, y, u * 0.2);
  }
  g.beginPath(); for (let i = 0; i < shade.length; i += 3) g.rect(shade[i], shade[i + 1], shade[i + 2], step); g.fillStyle = "rgba(20,12,24,.35)"; g.fill(); // the edge of the path lies in the shade of the grass
  const f = g.createLinearGradient(0, y0 - h * 0.12, 0, y0 + h * 0.2); f.addColorStop(0, `${haze}00`); f.addColorStop(0.38, `${haze}cc`); f.addColorStop(1, `${haze}00`); g.fillStyle = f; g.fillRect(0, y0 - h * 0.12, w, h * 0.32); g.restore(); return true;
}
/** A flood that rolls towards us, from one side of the glass to the other: its foot on `y`, `high` points tall. Two rows of the painted wave, the front one a little lower and faster. */
function wave(g: G, w: number, y: number, high: number, t: number): boolean {
  const im = artPic("art/wave-front"); if (!im) return false; const W = (high * paintedWidth(im)) / im.naturalHeight; g.save();
  for (const [k, dy, v] of [[1, -high * 0.16, -0.07], [0.86, 0, 0.11]] as const) { const D = W * k, H = high * k, o = (((t * v * W) % (2 * D)) + 2 * D) % (2 * D), up = Math.sin(t * 3 + k * 9) * high * 0.03; for (let i = -1; i * D - o < w + D; i++) { const X = i * D - o; if (X + D < 0) continue; if (((i % 2) + 2) % 2) { g.save(); g.translate(X + D, 0); g.scale(-1, 1); g.drawImage(im, -0.5, y - H + dy + up, D + 1, H); g.restore(); } else g.drawImage(im, X - 0.5, y - H + dy + up, D + 1, H); } }
  const d = g.createLinearGradient(0, y - high * 0.16, 0, y + high * 0.1); d.addColorStop(0, "rgba(255,255,255,0)"); d.addColorStop(0.6, "rgba(235,250,255,.75)"); d.addColorStop(1, "rgba(235,250,255,0)"); g.fillStyle = d; g.fillRect(0, y - high * 0.16, w, high * 0.26); g.restore(); return true; // the foam it pushes before it
}
/** The ground is complete: the haze where it meets the painted land. (The light of the place is in the paint already: groundIn.) */
function mist(g: G, road: number, w: number, h: number, y: number): void {
  flushMarks(); waits = false; const haze = RUN[road]?.[3] ?? "#ffffff"; g.save();
  const f = g.createLinearGradient(0, y - h * 0.05, 0, y + h * 0.13); f.addColorStop(0, `${haze}00`); f.addColorStop(0.3, `${haze}d8`); f.addColorStop(1, `${haze}00`); g.fillStyle = f; g.fillRect(0, y - h * 0.05, w, h * 0.18); g.restore();
}
/** Roads between two walls: [stones, how high, the cap's colour]. */
const WALLS: Record<number, [stones: string, high: number, cap: string]> = { 11: ["brick", 1.32, "#f5d295"], 17: ["dungeon", 0.85, "#5f6fa6"] };
const walled = (road: number): boolean => !!WALLS[road];
/** A piece of the wall beside the road, 3 steps long, from `v` on; `z` = where he is. */
function wall(g: G, road: number, side: number, v: number, z: number, p: (x: number, y: number, d: number) => { x: number; y: number; l: number }): void {
  const W = WALLS[road]; if (!W) return; const T = 5 / SHEET, X = side * 3.72, X2 = side * 4.2, from = Math.max(-4, v - z), to = v + 3 - z; if (!groundReady(W[0]) || to <= from) return;
  const n = to < 6 ? 4 : to < 14 ? 2 : 1, high = W[1], stones = groundIn(W[0], "", "#141028", 0.2), cap: number[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const e = from + ((to - from) * i) / n, f = from + ((to - from) * (i + 1)) / n, A = p(X, 0, e), B = p(X, 0, f), C = p(X, high, f), D = p(X, high, e), H = p(X2, high, f), K = p(X2, high, e), dx = (B.x - A.x) / (f - e), dy = (B.y - A.y) / (f - e), ux = (D.x - A.x) / high, uy = (D.y - A.y) / high, s = (z + e) % (SHEET * T), m = Math.max(1, Math.min(24, Math.ceil(Math.abs(B.x - A.x) / (isLight() ? 10 : 5))));
    // upright slices, each as high as the wall is in its middle
    for (let k = m - 1; k >= 0; k--) {
      const t = (k + 0.5) / m, o = t * (f - e), hx = ux * (1 - t) + ((C.x - B.x) / high) * t, hy = uy * (1 - t) + ((C.y - B.y) / high) * t, slope = (dy + (C.y - D.y) / (f - e)) / 2, half = (f - e) / m / 2 + 0.5 / Math.max(1e-3, Math.abs(dx)), foot = 0.02 * Math.hypot(hx, hy); // (the painting ends exactly at the foot: a hair below it would be a second piece for every slice)
      layGround(g, stones, dx * T, slope * T, -hx * T * (1 + 0.02 / high), -hy * T * (1 + 0.02 / high), A.x + dx * o - dx * (s + o), A.y + dy * o - slope * (s + o) + foot, (s + o - half) / T, -high / T, (s + o + half) / T, 0);
    }
    cap.push(D.x, D.y, K.x, K.y, C.x, C.y, H.x, H.y);
  }
  // the top of the wall: one shape for the whole piece, its bright side and its edge
  const N = cap.length / 8, l = p(X, 0, from).l; g.beginPath(); g.moveTo(cap[cap.length - 8], cap[cap.length - 7] + 1); for (let i = N - 1; i >= 0; i--) g.lineTo(cap[i * 8 + 4], cap[i * 8 + 5]); for (let i = 0; i < N; i++) g.lineTo(cap[i * 8 + 6], cap[i * 8 + 7]); g.lineTo(cap[cap.length - 6], cap[cap.length - 5] + 1); g.closePath(); g.fillStyle = W[2]; g.fill();
  g.strokeStyle = "rgba(30,20,40,.35)"; g.lineWidth = Math.max(0.6, l * 0.012); g.beginPath(); g.moveTo(cap[cap.length - 6], cap[cap.length - 5]); g.lineTo(cap[cap.length - 8], cap[cap.length - 7]); for (let i = N - 1; i >= 0; i--) g.lineTo(cap[i * 8 + 4], cap[i * 8 + 5]); g.stroke();
}
/** A big flat shape of a chapter (a wall, a slope): the path is set, it gets the stones or planks of its road under its own colour. */
function solid(g: G, road: number, col: string, u: number, x: number, y: number): boolean {
  const name = GROUND.get(col) ?? (EARTH[road] ?? ["", "earth"])[1]; if (!groundReady(name)) return false;
  g.save(); g.clip(); const m = g.getTransform().inverse(), W = g.canvas.width, H = g.canvas.height, [X, Y] = [m.a, m.b].map((q, i) => { const c = i ? m.d : m.c, o = i ? m.f : m.e, s = [o, o + q * W, o + c * H, o + q * W + c * H]; return [Math.min(...s), Math.max(...s)]; }); // what of it the glass can show
  layBox(g, name, (u * 7) / 640, (u * 7) / 640, x, y, X[0], Y[0], X[1] - X[0], Y[1] - Y[0]); g.restore(); g.save(); g.globalAlpha *= 0.45; g.fillStyle = col; g.fill(); g.restore(); g.save(); g.lineWidth = Math.max(1.5, u * 0.05); g.strokeStyle = "rgba(20,12,34,.5)"; g.lineJoin = "round"; g.stroke(); g.restore(); return true;
}
/** Water that shoots up from `y0` to `y1`: a bright round column with foam at both ends. */
function jet(g: G, x: number, y0: number, y1: number, w: number, t: number): boolean {
  const h = y0 - y1; if (h < 2) return true; const a = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
  a.addColorStop(0, "rgba(44,150,196,.75)"); a.addColorStop(0.3, "rgba(150,232,250,.9)"); a.addColorStop(0.55, "rgba(236,253,255,.95)"); a.addColorStop(1, "rgba(38,132,186,.75)"); g.save(); g.fillStyle = a;
  g.beginPath(); g.moveTo(x - w * 0.42, y0); for (let i = 0; i <= 12; i++) g.lineTo(x - w * (0.36 + 0.06 * Math.sin(i * 1.3 + t * 9)), y0 - (h * i) / 12); for (let i = 12; i >= 0; i--) g.lineTo(x + w * (0.36 + 0.06 * Math.sin(i * 1.7 + t * 8)), y0 - (h * i) / 12); g.closePath(); g.fill();
  g.lineCap = "round"; g.strokeStyle = "rgba(255,255,255,.75)"; for (let i = 0; i < 7; i++) { const k = (t * 1.6 + i * 0.37) % 1, y = y0 - h * k; g.lineWidth = w * 0.07; g.beginPath(); g.moveTo(x + w * 0.27 * Math.sin(i * 2.4), y); g.lineTo(x + w * 0.27 * Math.sin(i * 2.4), Math.max(y1, y - h * 0.12)); g.stroke(); }
  for (const [y, n] of [[y1, 9], [y0, 7]] as const) for (let i = 0; i < n; i++) { const b = i / n * 6.28 + t * 3, r = w * (0.17 + 0.07 * Math.sin(b * 2 + t * 5)); g.fillStyle = i % 3 ? "rgba(255,255,255,.92)" : "rgba(196,240,252,.92)"; g.beginPath(); g.arc(x + Math.cos(b) * w * 0.5, y + Math.sin(b) * w * 0.14, r, 0, 7); g.fill(); }
  g.restore(); return true;
}
/** A ladder from `y1` (top) to `y0` (foot): the painted one again and again. */
function ladder(g: G, x: number, y0: number, y1: number, w: number): boolean {
  const im = artPic("art/r-ladder"); if (!im) return false; const iw = im.naturalWidth, ih = im.naturalHeight, a = ih * 0.12, b = ih * 0.88, h = ((b - a) * w) / iw;
  for (let y = y0; y > y1; y -= h) { const H = Math.min(h, y - y1); g.drawImage(im, 0, b - (H * iw) / w, iw, (H * iw) / w, x - w / 2, y - H, w, H + 0.6); } return true;
}
/** What stands beside a road (every 3 steps, left and right): [thing, how far from the middle, how big]; null = nothing here; false = the road has its own. */
type Edge = [thing: string, x: number, size: number] | null | false;
const every = (i: number, n: number, at = 0): boolean => (i + 3000) % n === at;
const EDGE: Record<number, (i: number, side: number) => Edge> = {
  0: (i, s) => i < 124 || (i > 421 && i < 467) ? (every(i, 12, s < 0 ? 0 : 6) ? ["art:r-house:219", 5.6, 1.75] : every(i, 12, s < 0 ? 6 : 0) ? ["art:oak:330", 5.4, 1.05] : every(i, 18, 3) ? ["lamp", 3.8, 1.1] : every(i, 18, 9) ? ["art:flowers:90", 3.9, 1] : null) : false,
  1: (i, s) => every(i, 12, s < 0 ? 0 : 6) ? ["art:r-swamptree:360", 5.6, 1.05] : every(i, 6, 3) ? ["art:r-reedpond:120", 3.9, 1.1] : every(i, 9) ? ["art:lilypad:90", 3.4, 1] : ["art:reeds:80", 4.2, 1.1],
  4: (i, side) => {
    // The five gardens change as the pilgrim moves into the evening.
    const tall = every(i, 12, side < 0 ? 0 : 6);
    if (i < 140) return tall ? ["art:oak:320", 5.65, 1.1] : every(i, 6, 3) ? ["art:flowers:128", 4, 1.1] : ["art:hedge:300", 4.6, 1];
    if (i < 280) return tall ? ["art:r-willow:340", 5.7, 1.06] : every(i, 9) ? ["lamp", 3.85, 1] : ["art:bush:165", 4.35, 1];
    if (i < 420) return every(i, 15) ? ["art:statue:118", 4.52, 1.1] : ["art:hedge:300", 4.6, 1.12];
    if (i < 560) return tall ? ["art:r-goldtree:300", 5.7, 1.2] : ["art:sunflower:105", 4.25, .93];
    return tall ? ["art:r-nighttree:350", 5.9, 1.03] : every(i, 9) ? ["art:r-torchpost:72", 3.9, 1.3] : ["art:hedge:300", 4.6, 1];
  },
  11: (i, side) => {
    const tower = every(i, 24, side < 0 ? 0 : 12);
    if (tower) return ["art:r-castle:384", 5.8, 1.32];
    if (i < 140) return every(i, 9) ? ["art:oak:310", 6.2, 1.2] : null;
    if (i < 280) return every(i, 9) ? ["art:r-hillflag:260", 5.4, 1.3] : null;
    if (i < 420) return every(i, 6) ? ["art:boulder:170", 5.1, 1.26] : null;
    if (i < 560) return every(i, 6) ? ["art:r-crackwall:165", 4.9, 1.22] : null;
    return every(i, 9) ? ["art:r-torchpost:90", 4.55, 1.4] : null;
  },
  17: (i, s) => every(i, 12) ? ["art:r-torchpost:70", 3.75, 1.35] : every(i, 12, s < 0 ? 3 : 9) ? ["art:r-willow:340", 5.9, 1.05] : null,
  19: (i, s) => every(i, 9) ? ["fire", 3.9, 1.5] : every(i, 9, s < 0 ? 3 : 6) ? ["art:deadtree:260", 5.2, 1.1] : ["art:redrock:260", 5.2, 1.1],
  20: (i, s) => every(i, 9) ? ["lamp", 3.9, 1.25] : every(i, 9, s < 0 ? 3 : 6) ? ["art:deadtree:260", 5.2, 1.15] : ["art:boulder:200", 5, 1.2],
  23: (i, s) => every(i, 12, s < 0 ? 0 : 6) ? ["art:r-booth:250", 5.2, 1.15] : every(i, 12, s < 0 ? 6 : 0) ? ["art:e-tent:270", 5.6, 1.2] : every(i, 12, 3) ? ["balloon", 3.9, 1.1] : ["lamp", 3.8, 1.1],
  26: (i, s) => i > 585 ? ["art:oak:330", 5.4, 1.1] : every(i, 9) ? ["art:r-torchpost:70", 3.75, 1.35] : every(i, 9, s < 0 ? 3 : 6) ? ["crystal", 3.9, 1.5] : ["art:boulder:220", 4.9, 1.3],
  27: (i, s) => every(i, 15, s < 0 ? 0 : 6) ? ["art:r-salt:150", 4.9, 1.1] : every(i, 12, 3) ? ["art:r-snowheap:150", 4.6, 0.8] : null,
  29: (i, s) => every(i, 12, s < 0 ? 0 : 6) ? ["art:oak:330", 5.8, 1] : ["art:r-fence:260", 4.5, 1.05],
  34: (i, s) => every(i, 9, s < 0 ? 0 : 3) ? ["art:redrock:320", 5.6, 1.3] : every(i, 9, 6) ? ["art:cactus:90", 4.2, 1.4] : ["art:r-sandheap:120", 4.2, 1],
  35: (i, s) => every(i, 6, s < 0 ? 0 : 3) ? ["art:r-nighttree:380", 5.5, 1.15] : every(i, 9, 3) ? ["art:mushroom:110", 3.9, 1] : ["art:bush:140", 4.1, 1],
  37: (i, s) => every(i, 6, s < 0 ? 0 : 3) ? ["art:tulips:150", 4.2, 1.2] : every(i, 12, s < 0 ? 3 : 0) ? ["art:r-goldtree:260", 5.6, 1.2] : ["art:flowers:140", 4.1, 1.2],
  38: (i, s) => every(i, 12, s < 0 ? 0 : 6) ? ["art:r-torchpost:70", 3.8, 1.4] : every(i, 12, 3) ? ["art:lilypad:120", 4.6, 1.1] : every(i, 12, 9) ? ["art:rock:150", 5, 1.1] : null,
};
const GLOWS = /torch|mushroom|crystal/;
const edge = (road: number, i: number, side: number): Edge => {
  if (!EDGE[road]) return false; const e = EDGE[road](i, side), light = RUN[road]?.[2]; if (!e) return e;
  return light && e[0].startsWith("art:") && !GLOWS.test(e[0]) ? [`~${light}~${e[0]}`, e[1], e[2]] : e;
};
// ---- ledges and ground, seen from the side --------------------------------------------------------------------------------------------------------------------------------------
/** road: [ledge, ground under it, light of the ground] */
const EARTH: Record<number, [ledge: string, ground: string, shade?: string]> = {
  2: ["platgrass", "earth"], 3: ["platstone", "sunset"], 5: ["platwood", "earth"], 6: ["platwood", "earth"], 7: ["platwood", "earth"], 8: ["platsteel", "metal"], 9: ["platstone", "marble", "#cfe3dc"], 10: ["platwood", "earth"],
  12: ["platgrass", "earth"], 13: ["platgrass", "earth", "#8f93b8"], 14: ["platgrass", "earth"], 15: ["platgrass", "earth"], 16: ["platstone", "dungeon"], 18: ["platstone", "marble"], 21: ["platstone", "cave"], 22: ["platwood", "earth"],
  24: ["platwood", "earth"], 25: ["platwood", "roof"], 28: ["platgrass", "earth"], 30: ["platstone", "dungeon"], 31: ["platgrass", "earth"],
  0: ["platstone", "brick"], 1: ["platwood", "earth"], 4: ["platgrass", "earth"], 11: ["platgrass", "earth"], 17: ["platstone", "dungeon"], 19: ["platstone", "sunset"], 20: ["platstone", "cave"], 23: ["platwood", "earth"], 26: ["platstone", "cave"], 27: ["platsnow", "snow", "#efe2cc"], 29: ["platgrass", "earth", "#b9c4c4"],
  34: ["platstone", "desert"], 35: ["platgrass", "earth", "#9d9dd2"], 37: ["platgrass", "earth"], 38: ["platwood", "earth", "#8f93c8"],
  32: ["platstone", "sunset", "#c9a9d6"], 33: ["platstone", "dungeon", "#a9b7d6"], 36: ["platwood", "earth"], 39: ["platbrass", "marble", "#ffeec0"],
};
const CAPS: Record<string, [side: number, top: number]> = { platbrass: [0.27, 1], platgrass: [0.22, 0.42], platstone: [0.27, 0.36], platwood: [0.16, 1], platsteel: [0.19, 1], platsnow: [0.24, 0.5] };
/** A painted bar `w` long and `h` high from (x, y): its ends keep their shape, the middle goes on. `part` = how much of the painting's height is used. */
function bar(g: G, name: string, x: number, y: number, w: number, h: number, part = 1): boolean {
  const o = h * 0.014; // the pieces lie a hair over each other
  const im = artPic(`art/${name}`); if (!im) return false;
  const iw = im.naturalWidth, ih = im.naturalHeight * part, k = h / ih, c = Math.min((CAPS[name]?.[0] ?? 0.2) * iw, w / k / 2), m = iw - 2 * (CAPS[name]?.[0] ?? 0.2) * iw, L = (CAPS[name]?.[0] ?? 0.2) * iw, M = w - 2 * c * k;
  if (M > 0.5) { const n = Math.max(1, Math.round(M / (m * k))), d = M / n; for (let i = 0; i < n; i++) { const X = x + c * k + i * d; if (X + d < -20 || X > 2400) continue; if (i & 1) { g.save(); g.translate(X + d, 0); g.scale(-1, 1); g.drawImage(im, L, 0, m, ih, -o, y, d + 2 * o, h); g.restore(); } else g.drawImage(im, L, 0, m, ih, X - o, y, d + 2 * o, h); } }
  g.drawImage(im, 0, 0, c, ih, x, y, c * k, h); g.drawImage(im, iw - c, 0, c, ih, x + w - c * k, y, c * k, h); return true;
}
/** A floor or a ledge: its top edge on `y`, `u` = one step of the road (points), `ox` = how far the road has scrolled. */
function slab(g: G, x: number, y: number, w: number, h: number, u: number, road: number, ox: number, room = 0): boolean {
  const [ledge, ground, shade] = (room === 99 ? (["platstone", "cave"] as [string, string, string?]) : EARTH[road]) ?? ["platgrass", "earth"], [, top] = CAPS[ledge] ?? [0.2, 0.5];
  if (h > u * 1.6) { // the ground: earth down to the bottom, with the head of the ledge on it
    const T = u * 0.62;
    if (!drawGround(g, groundIn(ground, shade), x, y + T * 0.4, w, h - T * 0.4, { size: u * 7, ox: -ox, oy: y })) return false;
    g.save(); g.beginPath(); g.rect(x, y + T * 0.4, w, h); g.clip();
    const d = g.createLinearGradient(0, y, 0, y + u * 5); d.addColorStop(0, "rgba(12,10,30,.42)"); d.addColorStop(0.16, "rgba(12,10,30,.08)"); d.addColorStop(1, "rgba(12,10,30,.5)"); g.fillStyle = d; g.fillRect(x, y, w, h); g.restore();
    return bar(g, ledge, x - u * 0.06, y - T * 0.08, w + u * 0.12, T, top);
  }
  // Brown planks melted into a brown room (roads 11 and 26): what one can stand on throws a shadow and has a light edge.
  const T = top === 1 ? u * 0.62 : Math.min(u * 1.05, Math.max(u * 0.7, h * 1.15)), under = g.createLinearGradient(0, y + T * 0.45, 0, y + T + u * 0.42);
  under.addColorStop(0, "rgba(10,8,28,.5)"); under.addColorStop(1, "rgba(10,8,28,0)"); g.fillStyle = under;
  const slope = Math.min(w * 0.2, u * 0.7), foot = y + T + u * 0.42; g.beginPath(); g.moveTo(x + u * 0.04, y + T * 0.45); g.lineTo(x + w - u * 0.04, y + T * 0.45); g.quadraticCurveTo(x + w - u * 0.1, foot, x + w - slope, foot); g.lineTo(x + slope, foot); g.quadraticCurveTo(x + u * 0.1, foot, x + u * 0.04, y + T * 0.45); g.fill(); // it tapers like the ledge itself, no square corners
  if (!bar(g, ledge, x - u * 0.05, y - u * 0.06, w + u * 0.1, T)) return false;
  if (ledge !== "platgrass") { g.fillStyle = "rgba(255,246,214,.82)"; g.fillRect(x, y - u * 0.05, w, Math.max(2, u * 0.075)); }
  return true;
}
/** Water, mud or lava between two shores, with a moving edge of light. */
function pool(g: G, x: number, y: number, w: number, h: number, u: number, ox: number, t: number, kind: "water" | "mud" | "lava", road?: number): boolean {
  if (x > 3000 || x + w < 0) return true;
  const l = Math.max(x, -u), r = Math.min(x + w, 3000);
  g.save(); g.beginPath(); g.moveTo(l, y + h); for (let a = l; a < r + 6; a += 6) g.lineTo(Math.min(a, r), y + Math.sin((a + ox) / (u * 0.45) + t * 2.4) * u * 0.05); g.lineTo(r, y + h); g.closePath(); g.clip();
  const ok = drawGround(g, kind === "mud" ? "earth" : kind === "lava" ? "lava" : "river", l, y - u * 0.1, r - l, h, { size: u * 6, ox: -ox + Math.sin(t * 0.5) * u * 0.6, oy: y + t * u * 0.12, squash: 0.6 });
  if (ok) { if (kind === "mud") { g.fillStyle = "rgba(52,74,30,.45)"; g.fillRect(l, y - u, r - l, h + u); } const d = g.createLinearGradient(0, y, 0, y + u * 4); d.addColorStop(0, "rgba(255,255,255,.4)"); d.addColorStop(0.05, "rgba(255,255,255,0)"); d.addColorStop(1, "rgba(6,20,50,.55)"); g.fillStyle = d; g.fillRect(l, y - u * 0.1, r - l, h);
    if (h < u * 1.6 && kind !== "lava") { const e = g.createLinearGradient(0, y, 0, y + h); e.addColorStop(0.25, "rgba(4,24,52,0)"); e.addColorStop(1, "rgba(4,24,52,.72)"); g.fillStyle = e; g.fillRect(l, y, r - l, h); for (const [a, b] of [[x, x + u * 0.3], [x + w, x + w - u * 0.3]]) { const q = g.createLinearGradient(a, 0, b, 0); q.addColorStop(0, "rgba(4,20,44,.6)"); q.addColorStop(1, "rgba(4,20,44,0)"); g.fillStyle = q; g.fillRect(Math.min(a, b), y - u * 0.1, u * 0.3, h + u * 0.1); } } } // a small basin: dark at the bottom and along its walls
  g.restore();
  if (ok && road !== undefined && h > u * 1.6) for (const [a, out] of [[x, -1], [x + w, 1]]) { // a deep basin has walls of stone, it is not a block of water standing in the air
    const b = u * 0.42, q = out < 0 ? a - b : a, top = y - u * 0.22, name = (EARTH[road] ?? ["", "earth"])[1]; if (q > 3000 || q + b < 0 || !groundReady(name)) continue;
    const k = (u * 5) / 640, stone = () => { g.beginPath(); g.roundRect(q, top, b, h + u * 3, [u * 0.1, u * 0.1, 0, 0]); }; g.save(); g.save(); stone(); g.clip(); layBox(g, name, k, k, q, y, q, top, b, h + u * 3); g.restore(); stone();
    const s = g.createLinearGradient(q, 0, q + b, 0); s.addColorStop(0, out < 0 ? "rgba(255,255,255,.28)" : "rgba(8,16,40,.5)"); s.addColorStop(0.5, "rgba(0,0,0,0)"); s.addColorStop(1, out < 0 ? "rgba(8,16,40,.5)" : "rgba(255,255,255,.2)"); g.fillStyle = s; g.fill(); g.lineWidth = Math.max(1.5, u * 0.04); g.strokeStyle = "rgba(20,12,34,.55)"; g.stroke();
    g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(q - u * 0.05, top, b + u * 0.1, u * 0.09); g.restore();
  }
  return ok;
}
/** A hole in the ground of a chapter seen from the side: the same one as in the games (games/paint.ts, chasm). */
function shaft(g: G, road: number, x: number, y: number, w: number, h: number, u: number, ox: number): boolean {
  const name = (EARTH[road] ?? ["", "earth"])[1]; if (!groundReady(name)) return false;
  chasm(g, name, x, x + w, y, { bottom: y + Math.max(h, u * 7), ox, size: u * 6, seed: Math.round((x + ox) / u) }); return true;
}
/** A pointed rock that stands on the ground (or hangs from above). */
function spike(g: G, x: number, y: number, w: number, h: number, down: boolean, icy: boolean): boolean {
  const im = artPic(icy ? "art/crystal" : "art/stalagmite"); if (!im) return false;
  g.save(); g.translate(x, y); if (down) g.scale(1, -1); g.drawImage(im, -w * 0.6, -h * 1.03, w * 1.2, h * 1.06); g.restore(); return true;
}
// ---- signs ------------------------------------------------------------------------------------------------------------------------------------------------------------------------
/**
 * A SIGN CARRIES THE PICTURE OF ITS OWN WORD (owner, 26 Dec: "rápido looks like a path"): what stands under a sign is a lever, a gate, a flag; what the word means is shown by our painting of that word.
 * What the sign says -> the word whose painting it gets (1 = the same word). Left out on purpose: names of things that stand right there (mapa, cofre) and words that mean something else on the roads (control, prueba, alto = stop).
 */
const signKey = (said: string): string => said.toLowerCase().replace(/·.*|[¡!¿?.\d↑↓→←✓:]/g, "").trim(), SIGNS = signsJson as Record<string, number>;
const knows = (said: string): boolean => !!checkedCell("signs", SIGNS[signKey(said)]);
function word(g: G, said: string, x: number, y: number, size: number): void {
  const tile = checkedCell("signs", SIGNS[signKey(said)]);
  if (tile) g.drawImage(tile, x - size / 2, y - size / 2, size, size);
}
// ---- before a road opens ----------------------------------------------------------------------------------------------------------------------------------------------------------
/** Everything a road shows: `all` is waited for, `soon` comes later on the road. */
export function roadPictures(road: number): { all: string[]; soon: string[] } {
  const soon: string[] = [];
  const [ledge, ground] = EARTH[road] ?? ["platgrass", "earth"], run = RUN[road], first = [`bg/${landOf(road)}`, ...(run ? [`bg/ter-${run[0]}`, `bg/ter-${run[1]}`] : [`bg/ter-${ground}`]), `art/${ledge}`, ...Object.values(ROOMS[road] ?? {}).map((n) => `bg/${n}`)];
  const all = [...first, ...[...(USED[road] ?? []), "sackMob", "bug", "brick", "crate"].flatMap((k) => { const a = THINGS[k]; return a ? [`${a[0]}/${a[1]}`] : k === "signal" ? ["art/r-signalred", "art/r-signalgreen"] : []; })], beside = run ? new Set(Array.from({ length: 236 }, (_, i) => [-1, 1].map((d) => (EDGE[road]?.(i * 3, d) || [""])[0])).flat().filter((n) => n.startsWith("art:"))) : [];
  // The key can be opened on a runner as well as on a platform road.
  const prize = treasure(road);
  for (const k of ["chest", "star", "bigKey", "crown", "coin", prize]) {
    const a = THINGS[k];
    if (a) soon.push(`${a[0]}/${a[1]}`);
  }
  if (prize.startsWith("art:")) soon.push("art/" + prize.slice(4));
  soon.push(`bg/ter-${ground}`);
  if (!run) all.push("art/r-ladder"); if (road === 36 || road === 21) all.push("art/stalagmite"); if (road === 27) all.push("art/crystal"); for (const n of LANE[road] ?? []) if (/^[a-z]+$/.test(n)) all.push(`bg/ter-${n}`); if (LANE[road] || road === 29) all.push("art/edge-lava", "art/edge-earth", "art/wave-front");
  if ([4,17,19,20,23,27,29,34,35,38].includes(road)) all.push("road/venda", "art/r-jug");
  if ([16,18,21,22,24,25,30,32,33,36].includes(road)) all.push("road/venda");
  if (road === 28 || road === 30) all.push("art/r-signboard");
  if (road === 39) all.push("art/crystal");
  if ([12,14,15,16,18,21,22,24,30,31,32,33,36,39].includes(road)) all.push("cast/vecino", "art/star", "road/globo");
  if (road === 39) all.push("cast/rey", "cast/esperanza", "cast/fiel", "cast/resplandeciente", "art/flowers", "art/r-goldtree", "art/r-city", "art/doorgold", "art/gateopen", "art/star", "road/corona");
  if (road === 38) all.push("cast/esperanza", "art/r-dock", "art/r-bigwave", "art/wave-front", "art/r-ropeblue", "art/r-buoy", "art/raft", "art/lamp", "art/r-city");
  if (road === 37) all.push("cast/vecino", "art/lilypad", "art/r-lily", "art/r-jug", "art/r-drop", "art/sunflower", "art/tulips", "art/jungleflower", "art/butterfly1", "art/butterfly2", "art/r-goldtree", "road/flor");
  if (road === 36) all.push("cast/descuidado", "art/r-vine", "art/r-vinebasket", "art/treetop", "art/w-hoja", "road/uva", "road/flor");
  if (road === 35) all.push("art/r-nighttree", "art/r-goldtree", "art/mushroom", "art/owlred1", "art/owlred2", "art/bell", "road/luna", "cast/esperanza", "art/r-firefly", "road/abeja", `bg/${landOf(36, 0)}`);
  if (road === 34) all.push("art/web", "art/redrock", "art/boulder", "cast/esperanza", "cast/resplandeciente", "road/red", "road/paloma", "art/r-ropered", "art/star");
  if (road === 33) all.push("cast/conocimiento", "art/lamp", "art/r-grave", "art/pine", "road/luna", "art/r-firefly", `bg/${landOf(31, 0)}`);
  if (road === 32) all.push("art/redrock", "art/rock", "art/r-crest", "art/r-ropeblue", "cast/vigilante", "road/bandera", "road/paloma", "art/boulder");
  if (road === 31) all.push("art/e-telescope", "art/snowball", "art/r-snowheap", "art/r-city", "art/pine", "art/star", "cast/pastor", "road/nube", "road/oveja");
  if (road === 30) all.push("cast/gigante", "art/celldoor", "art/r-lockgate", "road/llave", "road/cadena", "art/torch", "art/rock", "art/ui-ajustes", `bg/${landOf(29, 0)}`);
  if (road === 29) all.push("cast/chico", "art/r-fence", "road/mapa", "art/r-holeground", "art/r-castle", "road/tormenta", "art/r-boards");
  if (road === 28) all.push("cast/pastor", "road/oveja", "art/raft", "art/r-dock", "art/r-lily", "art/oak", "road/manzana");
  if (road === 27) all.push("art/r-salt", "cast/esperanza", "road/bandera", "road/nube", "art/r-snowheap");
  if (road === 26) all.push(`bg/${landOf(26, 98)}`, "cast/mundano", "art/minecart", "art/crystal", "art/pine", "road/viento", "road/nube");
  if (road === 25) all.push("art/r-windowbig", "art/r-balcony", "road/flor", "road/libro", "art/r-house", "cast/maestro", "cast/vecino", "cast/chica", "cast/chico", "cast/mama");
  if (road === 24) all.push("cast/pregonero", "art/mkhammer", "art/w-balanza", "road/medicina", "cast/herido", "cast/fiel", "art/e-scroll", "art/r-stamp", "road/paloma", "art/star");
  if (road === 23) all.push("cast/mercader", "road/perro", "road/gato", "road/oveja", "road/cesta", "road/globo", "road/nube", "art/r-shop", "art/w-conejo", "art/w-pato", "art/w-raton");
  if (road === 22) all.push("cast/fiel", "cast/chico", "cast/panadera", "cast/hombre", "cast/mujer", "road/plato", "road/pan", "road/sopa", "road/queso", "road/mesa", "road/manzana", "road/naranja");
  if (road === 21) all.push(`bg/${landOf(26, 98)}`, "cast/gigante", "cast/fiel", "art/crystal", "art/gemblue");
  if (road === 20) all.push(`bg/${landOf(14, 4)}`, "cast/guardia", "art/r-nighttree", "art/pine", "art/lamp", "road/nube");
  if (road === 19) all.push("bg/r11", "cast/mercader", "cast/apolion", "art/r-shop", "art/r-crest", "art/redrock", "art/star", "road/flor", "road/escudo", "road/fuego");
  if (road === 18) all.push(`bg/${landOf(14, 4)}`, "cast/discrecion", "cast/prudencia", "cast/piedad", "cast/caridad", "art/lift", "art/r-windowbig", "art/r-arch", "road/casco", "road/escudo", "road/bota", "art/chest");
  if (road === 17) all.push("cast/vigilante", "art/r-castle", "art/lamp", "road/leon", "road/cadena");
  if (road === 16) all.push("cast/maul", "cast/guardia", "road/fuego", "art/boulder", "road/escudo");
  if (road === 15) all.push("art/r-nighttree", "art/pine", "art/r-arch", "road/paloma", "cast/resplandeciente", "art/e-scroll");
  if (road === 14) all.push("art/r-windowbig", "art/hangglider", "art/r-hillflag", "cast/temeroso", "road/fuente", "road/nube", "art/r-house");
  if (road === 13) all.push("art/lamp", "art/r-moongate", "art/r-firefly", "cast/chico", "cast/descuidado", "art/r-hollowlog", "road/cadena");
  if (road === 12) all.push("art/r-tombdoor", "cast/resplandeciente", "road/cruz", "road/saco", "road/tunica", "art/e-scroll", "road/paloma", "art/star", "road/flor");
  if (road === 11) all.push("art/r-castle", "art/r-arch", "art/r-crackwall", "art/minecart", "art/bell", "cast/hipocresia");
  if (road === 10) all.push("cast/hombre", "art/r-hayrack", "art/r-haystack", "art/platwood", "art/dustpile", "art/coin", "road/corona", "road/cesta");
  if (road === 9) all.push("cast/mujer", "art/r-lily", "road/fuente");
  if (road === 8) for (const n of ["cast/interprete", "art/campfire", "art/grate", "art/r-oil", "art/brick", "art/r-drop", "road/cubeta", "road/fuego", "road/paloma"]) soon.push(n);
  if (road === 7) for (const n of ["cast/pasion", "cast/paciencia", "road/coche", "road/regalo", "road/silla", "road/reloj"]) soon.push(n);
  if (road === 6) for (const n of ["cast/servicial", "road/escoba", "art/r-drop", "art/dustpile", "road/arcoiris"]) soon.push(n);
  if (road === 5) for (const n of ["cast/interprete", "road/avion", "road/cuadro", "bg/r04"]) soon.push(n);
  if (road === 4) for (const n of ["cast/buenavoluntad", "art/r-firefly", "road/escudo", "art/r-lockgate"]) soon.push(n);
  if (road === 3) for (const n of ["cast/evangelista", "art/lamp", "art/boulder"]) soon.push(n);
  for (const n of beside) all.push(`art/${n.split(":")[1]}`);
  for (const n of run ? ["river", "roof", "marble", "wood", "earth", "meadow", "snow", "cave"] : ["river", "cave"]) soon.push(`bg/ter-${n}`); for (const n of ["bg/cave", "art/platstone", "art/r-arch", ...(run ? ["art/edge-roof", "art/edge-earth", "art/edge-stone"] : []), ...([3, 29, 34, 35].includes(road) ? ["art/edge-lava", "art/edge-earth", "art/edge-stone", "art/wave-front"] : [])]) soon.push(n); // for later on the road: not waited for
  soon.push(...((moreJson as Record<string, string[]>)[road] ?? [])); // measured by walking the road (scripts/inspect/road-pictures.ts)
  return { all, soon };
}
/** Fetches what a road shows (its land, ground, ledges and things); done when all is there, or after `most` ms: a slow line never locks the door. */
export function warmRoad(road: number, most = 6000): Promise<void> {
  let signsReady = false; const { all, soon } = roadPictures(road), end = Date.now() + most;
  void prepareSheet("signs").then(() => { signsReady = true; });
  for (const n of soon) artPic(n);
  return new Promise((done) => { const look = () => { const left = all.filter((p) => !artPic(p)).length; if ((!left && signsReady) || Date.now() > end) done(); else setTimeout(look, 80); }; look(); });
}
/** What he walks on: from behind the road itself, from the side the ledge. The sounds use it (paths/roadsound.ts). */
export const groundOf = (road: number, side: boolean): string => (side ? EARTH[road]?.[0] ?? "platgrass" : RUN[road]?.[1] ?? EARTH[road]?.[1] ?? "earth");
/** A thing (or somebody) by itself, its foot at (0, 0), as big as fits into w x h: the chapter cards. */
function prop(g: G, k: string, w: number, h: number, t: number): boolean {
  const a = THINGS[k], [kind, name] = k.split(":"), who = kind === "cast" ? CAST[name] : undefined, size = who ? who : name ? (artJson as unknown as Record<string, [number, number]>)[name] : a && [a[4], a[5]]; if (!size) return false;
  const s = Math.min(w / size[0], h / size[1]); g.save(); g.fillStyle = "rgba(5,10,36,.4)"; g.beginPath(); g.ellipse(0, 0, size[0] * s * 0.42, size[0] * s * 0.09, 0, 0, 6.283); g.fill(); g.scale(s, s);
  if (!name) g.translate(-(a[2] + a[4] / 2), -(a[3] + a[5])); const ok = who ? drawCast(g, name, 0, 0, 1, t, { tall: 420, face: 1, shadow: false }) : thing(g, name ? `${k}:${size[0]}` : k, t); g.restore(); return ok;
}
export function roadWord(k: string): string {
  const thing = THINGS[k];
  return thing?.[0] === "road" ? thing[1].replaceAll("_", " ") : "";
}
/** Fit the actual prop inside the turning card without distorting tall figures. */
export function revealProp(g: G, k: string, size: number): boolean {
  const a = THINGS[k];
  if (!a) return false;
  g.save();
  const scale = size / Math.max(a[4], a[5]);
  g.scale(scale, scale);
  g.translate(-a[2] - a[4] / 2, -a[3] - a[5] / 2);
  const ok = thing(g, k, 0);
  g.restore();
  return ok;
}
const treasure = (road: number, _wave?: number) => "apple fish coin crystal firefly bread feather star shield art:r-drop gem balloon star carrot key grape shield lamp crown dragon fish crystal bread balloon key apple gem moon grape sheep shield feather dove lamp bell butterfly flower heart dove crown".split(" ")[road];
/** Whatever is no ground comes after everything that still waits (flushMarks): it stands on the ground. */
const over = <A extends unknown[], R>(f: (...a: A) => R) => (...a: A): R => { if (held || lots.size) flushMarks(); return f(...a); };
export const roadPainter = { treasure, far, band, mist, edge, walled, knows, flush: flushMarks, prop: over(prop), thing: over(thing), back: over(back), slab: over(slab), pool: over(pool), wall: over(wall), solid: over(solid), ladder: over(ladder), jet: over(jet), pit: over(pit), face: over(face), rift: over(rift), shaft: over(shaft), spike: over(spike), lane: over(lane), wave: over(wave), word: over(word) };
export type RoadPainter = typeof roadPainter;
