/**
 * THE PAINTER OF THE 40 ROADS. The roads (branch path-doors, road-game/camino) know where a thing stands and what it does; here is how it looks: our own paintings for the things
 * (scripts/art/roads.txt), the land behind (public/hero/bg/r00..r39), the ground and the ledges. The roads ask through `painter` (camino/art.ts); every function returns false while its
 * picture is on the way, and then the road draws its old simple shape for that moment.
 */
import { artPic, drawBg, drawGround, groundPattern } from "./art";
import artJson from "./data/art.json";
import { drawCast } from "./cast";
import castJson from "./data/cast.json";
import roadsJson from "./data/roads.json";
import thingsJson from "./data/road-things.json";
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
/** The land at the end of a road that runs away from us: its horizon stands on the line `y`. */
function far(g: G, w: number, y: number, road: number, room: number, scroll: number): boolean {
  const name = landOf(road, room), im = artPic(`bg/${name}`); if (!im) return false;
  const at = HORIZON[road] ?? 0.55, iw = im.naturalWidth, ih = im.naturalHeight, s = Math.max((y + 4) / (ih * at), (w * 1.1) / iw), W = iw * s, room2 = (W - w) / 2, x = -room2 - Math.max(-room2, Math.min(room2, scroll)), part = Math.min(ih, ih * at + 40 / s);
  g.drawImage(im, 0, 0, iw, part, x, y - ih * at * s, W, part * s); return true;
}
/** Roads that run away from us: [the land on both sides, the road itself, the light over them, the haze where they meet the sky]. */
const RUN: Record<number, [land: string, road: string, light: string, haze: string]> = {
  0: ["meadow", "brick", "", "#f6cf9d"], 1: ["river", "earth", "#b9cfa4", "#dce7cd"], 4: ["meadow", "earth", "", "#f2dda6"], 11: ["meadow", "earth", "", "#dcedf0"], 17: ["night", "brick", "#8f97d6", "#41538f"], 19: ["sunset", "earth", "#c08a80", "#d9785c"],
  20: ["cave", "earth", "#7d87bd", "#39466b"], 23: ["meadow", "earth", "#d59ac0", "#d98aa0"], 26: ["cave", "earth", "#a9a9c6", "#4b5366"], 27: ["snow", "marble", "#eadfce", "#f7f2e6"], 29: ["meadow", "earth", "#8a9f9a", "#9db0ae"], 34: ["sunset", "desert", "", "#e9b88c"],
  35: ["night", "earth", "#9d9dd2", "#6b86c4"], 37: ["meadow", "earth", "", "#f3dfa8"], 38: ["river", "wood", "#7379bd", "#6f6a9c"],
};
/** A band of the old drawing in one of these colours is another ground than the road's own. */
const SAME = (name: string, ...cols: string[]): [string, string][] => cols.map((c) => [c, name]);
const GROUND = new Map([...SAME("river", "#368795", "#368490", "#458ba4", "#579eb5", "#3a9292", "#287689", "#4daab3", "#529ba3", "#83b2c3", "#547076", "#27869d", "#308ea3"), ...SAME("snow", "#a6d5e9", "#a5e3ec", "#e8f6fa", "#d7edf8"), ...SAME("roof", "#ca5431", "#da6336", "#933e32", "#b96642", "#ce8050"),
  ...SAME("marble", "#d9b58d", "#e6bd99"), ...SAME("wood", "#864633", "#73493c", "#949e77", "#a7a671", "#918053", "#76553b", "#9ca985"), ...SAME("meadow", "#456639", "#809444", "#47685a", "#93ad49", "#77a861"), ...SAME("desert", "#8e5c4c"), ...SAME("marble", "#d99167", "#e6ad75", "#72aaa4"), ...SAME("earth", "#6e5646", "#74624d", "#dec581", "#d6c8a5", "#a0705c", "#8c5b49")]);
/** Colours that say something (stop, go, the low lane): they lie over the painted road. */
const SAYS = new Set(["#f17154", "#68dcba", "#f2cd93", "#cd4841", "#d59b60"]);
const mean = new Map<string, string>();
/** The one colour a ground has when it is far away. */
function meanOf(name: string): string {
  const have = mean.get(name); if (have) return have;
  const im = artPic(`bg/ter-${name}`); if (!im) return "#888";
  const c = document.createElement("canvas"); c.width = c.height = 1; const q = c.getContext("2d", { willReadFrequently: true })!; q.drawImage(im, 0, 0, 1, 1); const [r, g, b] = q.getImageData(0, 0, 1, 1).data, s = `rgb(${r},${g},${b})`; mean.set(name, s); return s;
}
/** One strip of a road that runs away from us, from `a` to `b` across and from `d` to `d + h` ahead. False = a small coloured mark, the road draws it itself. */
function band(g: G, road: number, col: string, a: number, b: number, d: number, h: number, z: number, p: (x: number, d: number) => { x: number; y: number; l: number }, bottom: number, whole?: number): boolean {
  const w = whole ?? b - a, [land, own] = RUN[road] ?? ["meadow", "earth"], says = SAYS.has(col), name = ((w > 0.5 || col === "#456639") && GROUND.get(col)) || (w > 40 ? land : w > 2.2 || says ? own : ""); if (!name) return false;
  const pat = groundPattern(g, name); if (!pat) return false;
  const T = (w > 40 ? 9 : 6.6) / 1280 * 2, y0 = p(a, d).y, y1 = p(a, d + h).y, tilt = p(b, d).y - y0; if (Math.min(y0, y1) + Math.min(0, tilt) > bottom || y0 === y1) return true;
  const n = Math.max(1, Math.min(8, Math.ceil(Math.abs(y0 - y1) / 16)));
  for (let i = 0; i < n; i++) { // a near strip is cut in thin ones, so that the painting really lies down
    const e = d + (h * i) / n, f = d + (h * (i + 1)) / n, A = p(a, e), B = p(b, e), C = p(b, f), D = p(a, f), o = p(0, e), q = p(0, f); if (Math.min(A.y, B.y, C.y, D.y) > bottom) continue;
    const l = (A.l + D.l) / 2, sy = (A.y - D.y) / (f - e), x = (o.x + q.x) / 2, up = sy > 0 ? 0.8 : -0.8; if (!sy) continue;
    pat.setTransform(new DOMMatrix([l * T, 0, 0, -sy * T, x, A.y + sy * (((z + e) % (1280 * T)))])); // the painting is nailed to the road: it comes nearer as he runs
    g.beginPath(); g.moveTo(A.x, A.y + up); g.lineTo(B.x, B.y + up); g.lineTo(C.x, C.y); g.lineTo(D.x, D.y); g.closePath(); g.fillStyle = pat; g.fill();
    if (says) { g.globalAlpha = 0.6; g.fillStyle = col; g.fill(); g.globalAlpha = 1; }
    const away = Math.max(0, Math.min(0.92, (e - 9) / 20)); if (away) { g.globalAlpha = away; g.fillStyle = meanOf(name); g.fill(); g.globalAlpha = 1; } // no flicker of tiny stones far away
  }
  return true;
}
/**
 * A HOLE in a road that runs away from us (owner, 26 Dec: "this hole does not look like a hole"). One painter for every road: the wall on the far side seen from the front (broken tiles, earth or stones,
 * scripts/art: strip-edges), both side walls, the dark below, and a broken rim. `a`..`b` across, `near`..`far` ahead; `z` = where he is, so that the breaks stay where they are.
 */
function pit(g: G, look: "roof" | "earth" | "stone", a: number, b: number, near: number, far: number, z: number, p: (x: number, y: number, d: number) => { x: number; y: number; l: number }, bottom: number): boolean {
  const im = artPic(`art/edge-${look}`); if (!im) return false; if (far < -4 || near >= far) return true;
  const W = 7, iw = im.naturalWidth, ih = im.naturalHeight, deep = (W * ih) / iw, up = deep * 0.05, rnd = (n: number) => { const v = Math.sin(n * 127.1) * 43758.5; return v - Math.floor(v); }, from = Math.max(near, -4.5), wide = b - a, small = wide < 2;
  const rim: { x: number; y: number; l: number }[] = [], nA = small ? 3 : 16, jx = Math.min(0.16, wide * 0.1);
  for (let i = 0; i <= nA; i++) rim.push(p(a + (wide * i) / nA, 0, from - (i % nA ? rnd(i * 3.1 + a) * 0.34 : 0)));
  const side = (x: number, s: number, back: boolean) => { const o: typeof rim = []; const v0 = Math.ceil((z + from) * 2), v1 = Math.min(Math.floor((z + far) * 2), v0 + 90); for (let v = v0; v <= v1; v++) o.push(p(x + s * rnd(v * 1.7 + s) * jx, 0, v / 2 - z)); return back ? o.reverse() : o; };
  const right = side(b, 1, false), left = side(a, -1, true), F = p(a, 0, far), G2 = p(b, 0, far);
  g.save(); g.beginPath(); for (const [i, q] of rim.entries()) if (i) g.lineTo(q.x, q.y); else g.moveTo(q.x, q.y);
  for (const q of right) g.lineTo(q.x, q.y); g.lineTo(G2.x, G2.y - up * G2.l); g.lineTo(F.x, F.y - up * F.l); for (const q of left) g.lineTo(q.x, q.y); g.closePath();
  g.save(); g.clip(); const top = F.y, low = Math.min(bottom, p(a, 0, from).y), deepest = g.createLinearGradient(0, top, 0, Math.max(top + 1, low)); deepest.addColorStop(0, "#1a1017"); deepest.addColorStop(0.5, "#0b070d"); deepest.addColorStop(1, "#050308"); g.fillStyle = deepest; g.fillRect(Math.min(F.x, rim[0].x) - 900, top - F.l, 4000, low - top + F.l * 2);
  if (F.l * wide > 3) for (let x = Math.floor(a / W) * W; x < b; x += W) { const q = p(x, 0, far); g.drawImage(im, 0, 0, iw, ih, q.x, q.y - up * q.l, W * q.l + 0.6, deep * q.l); } // the far wall
  for (const [x, s] of [[a - jx * 0.6, 1], [b + jx * 0.6, -1]] as const) for (let v = Math.floor(z + Math.min(far, from + 26)); v >= z + from - 1; v--) { // the two side walls, one step at a time
    const e = Math.max(from - 0.4, v - z), f = Math.min(far, v + 1 - z); if (f <= e) continue; const A = p(x, 0, e), B = p(x, 0, f), D = p(x, -deep, e), C = p(x, -deep, f); if (Math.abs(B.y - A.y) < 0.3) continue;
    const sw = iw / W, sx = (((v % W) + W) % W) * sw, q0 = e - (v - z), part = f - e, n = part > 0.5 && A.l > 60 ? 3 : 1;
    for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, P0 = p(x, 0, e + part * t0), P1 = p(x, 0, e + part * t1), P3 = p(x, -deep, e + part * t0), P2 = p(x, -deep, e + part * t1), w0 = (sw * part) / n;
      g.save(); g.beginPath(); g.moveTo(P0.x, P0.y - up * P0.l); g.lineTo(P1.x, P1.y - up * P1.l); g.lineTo(P2.x, P2.y); g.lineTo(P3.x, P3.y); g.closePath(); g.clip();
      g.transform((P1.x - P0.x) / w0, (P1.y - P0.y) / w0, ((P3.x - P0.x) / ih + (P2.x - P1.x) / ih) / 2, ((P3.y - P0.y) / ih + (P2.y - P1.y) / ih) / 2, P0.x, P0.y - up * P0.l); g.drawImage(im, sx + sw * (q0 + part * t0), 0, w0, ih, -0.6, 0, w0 + 1.2, ih * 1.04); g.restore(); }
    g.beginPath(); g.moveTo(A.x, A.y - up * A.l); g.lineTo(B.x, B.y - up * B.l); g.lineTo(C.x, C.y); g.lineTo(D.x, D.y); g.closePath(); g.fillStyle = s > 0 ? "rgba(8,4,16,.5)" : "rgba(8,4,16,.34)"; g.fill();
  }
  g.restore();
  g.lineJoin = "round"; const l = p(a, 0, from).l; const line = (q: typeof rim, col: string, w: number, dy: number) => { if (q.length < 2) return; g.beginPath(); q.forEach((o, i) => (i ? g.lineTo(o.x, o.y + dy * o.l) : g.moveTo(o.x, o.y + dy * o.l))); g.strokeStyle = col; g.lineWidth = Math.max(0.8, w * l); g.stroke(); };
  line(rim, "rgba(30,12,16,.85)", 0.055, 0); line(rim, "rgba(255,226,180,.75)", 0.03, 0.045); // the broken near edge catches the light
  g.lineWidth = 1; for (const q of [right, left]) for (let i = 1; i < q.length; i++) { g.beginPath(); g.moveTo(q[i - 1].x, q[i - 1].y); g.lineTo(q[i].x, q[i].y); g.strokeStyle = "rgba(30,12,16,.8)"; g.lineWidth = Math.max(0.6, 0.05 * q[i].l); g.stroke(); }
  g.restore(); return true;
}
/** The light of the place over the ground, and the haze where it meets the painted land. */
function mist(g: G, road: number, w: number, h: number, y: number): void {
  const [, , light, haze] = RUN[road] ?? ["", "", "", "#fff"]; g.save();
  if (light) { g.globalCompositeOperation = "multiply"; g.fillStyle = light; g.fillRect(0, y, w, h - y); g.globalCompositeOperation = "source-over"; }
  const f = g.createLinearGradient(0, y - h * 0.05, 0, y + h * 0.13); f.addColorStop(0, `${haze}00`); f.addColorStop(0.3, `${haze}d8`); f.addColorStop(1, `${haze}00`); g.fillStyle = f; g.fillRect(0, y - h * 0.05, w, h * 0.18); g.restore();
}
/** Roads between two walls: [stones, how high, the cap's colour]. */
const WALLS: Record<number, [stones: string, high: number, cap: string]> = { 11: ["brick", 0.95, "#cfc4ad"], 17: ["dungeon", 0.85, "#5f6fa6"] };
const walled = (road: number): boolean => !!WALLS[road];
/** A piece of the wall beside the road, 3 steps long, from `v` on; `z` = where he is. */
function wall(g: G, road: number, side: number, v: number, z: number, p: (x: number, y: number, d: number) => { x: number; y: number; l: number }): void {
  const W = WALLS[road]; if (!W) return; const pat = groundPattern(g, W[0]), T = 5 / 1280, X = side * 3.72, X2 = side * 4.2, from = Math.max(-4, v - z), to = v + 3 - z; if (!pat || to <= from) return;
  const n = to < 6 ? 4 : to < 14 ? 2 : 1, high = W[1];
  for (let i = n - 1; i >= 0; i--) {
    const e = from + ((to - from) * i) / n, f = from + ((to - from) * (i + 1)) / n, A = p(X, 0, e), B = p(X, 0, f), C = p(X, high, f), D = p(X, high, e), H = p(X2, high, f), K = p(X2, high, e), dx = (B.x - A.x) / (f - e), dy = (B.y - A.y) / (f - e), ux = (D.x - A.x) / high, uy = (D.y - A.y) / high, s = (z + e) % (1280 * T);
    pat.setTransform(new DOMMatrix([dx * T, dy * T, -ux * T, -uy * T, A.x - dx * s, A.y - dy * s]));
    g.beginPath(); g.moveTo(A.x, A.y + 1); g.lineTo(B.x + (B.x - A.x) * 0.02, B.y); g.lineTo(C.x + (C.x - D.x) * 0.02, C.y); g.lineTo(D.x, D.y); g.closePath(); g.fillStyle = pat; g.fill(); g.fillStyle = "rgba(20,16,40,.2)"; g.fill();
    g.beginPath(); g.moveTo(D.x, D.y + 1); g.lineTo(C.x, C.y); g.lineTo(H.x, H.y); g.lineTo(K.x, K.y + 1); g.closePath(); g.fillStyle = W[2]; g.fill(); g.strokeStyle = "rgba(30,20,40,.35)"; g.lineWidth = Math.max(0.6, D.l * 0.012); g.beginPath(); g.moveTo(D.x, D.y); g.lineTo(K.x, K.y); g.moveTo(D.x, D.y); g.lineTo(C.x, C.y); g.stroke();
  }
}
/** A big flat shape of a chapter (a wall, a slope): the path is set, it gets the stones or planks of its road under its own colour. */
function solid(g: G, road: number, col: string, u: number, x: number, y: number): boolean {
  const pat = groundPattern(g, GROUND.get(col) ?? (EARTH[road] ?? ["", "earth"])[1]); if (!pat) return false;
  const k = (u * 7) / 640; pat.setTransform(new DOMMatrix([k, 0, 0, k, x, y])); g.fillStyle = pat; g.fill(); g.save(); g.globalAlpha *= 0.45; g.fillStyle = col; g.fill(); g.restore(); g.save(); g.lineWidth = Math.max(1.5, u * 0.05); g.strokeStyle = "rgba(20,12,34,.5)"; g.lineJoin = "round"; g.stroke(); g.restore(); return true;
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
  4: (i) => every(i, 15) ? ["lamp", 3.7, 1.1] : ["art:hedge:300", 4.6, 1.05],
  11: (i, s) => every(i, 18, s < 0 ? 0 : 9) ? ["art:oak:330", 6.2, 1.1] : every(i, 18, s < 0 ? 9 : 0) ? ["art:r-haystack:200", 5.7, 1] : null,
  17: (i, s) => every(i, 12) ? ["art:r-torchpost:70", 3.75, 1.35] : every(i, 12, s < 0 ? 3 : 9) ? ["art:r-willow:340", 5.9, 1.05] : null,
  19: (i, s) => every(i, 9) ? ["fire", 3.9, 1.5] : every(i, 9, s < 0 ? 3 : 6) ? ["art:deadtree:260", 5.2, 1.1] : ["art:redrock:260", 5.2, 1.1],
  20: (i, s) => every(i, 9) ? ["lamp", 3.9, 1.25] : every(i, 9, s < 0 ? 3 : 6) ? ["art:deadtree:260", 5.2, 1.15] : ["art:boulder:200", 5, 1.2],
  23: (i, s) => every(i, 12, s < 0 ? 0 : 6) ? ["art:r-booth:250", 5.2, 1.15] : every(i, 12, s < 0 ? 6 : 0) ? ["art:e-tent:270", 5.6, 1.2] : every(i, 12, 3) ? ["balloon", 3.9, 1.1] : ["lamp", 3.8, 1.1],
  26: (i, s) => i > 585 ? ["art:oak:330", 5.4, 1.1] : every(i, 9) ? ["art:r-torchpost:70", 3.75, 1.35] : every(i, 9, s < 0 ? 3 : 6) ? ["crystal", 3.9, 1.5] : ["art:boulder:220", 4.9, 1.3],
  27: (i, s) => every(i, 9, s < 0 ? 0 : 3) ? ["art:r-salt:150", 4.8, 1.5] : every(i, 9, 6) ? ["art:r-snowheap:150", 4.4, 1.2] : null,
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
    if (!drawGround(g, ground, x, y + T * 0.4, w, h - T * 0.4, { size: u * 7, ox: -ox, oy: y })) return false;
    g.save(); g.beginPath(); g.rect(x, y + T * 0.4, w, h); g.clip();
    if (shade) { g.globalCompositeOperation = "multiply"; g.fillStyle = shade; g.fillRect(x, y, w, h); g.globalCompositeOperation = "source-over"; }
    const d = g.createLinearGradient(0, y, 0, y + u * 5); d.addColorStop(0, "rgba(12,10,30,.42)"); d.addColorStop(0.16, "rgba(12,10,30,.08)"); d.addColorStop(1, "rgba(12,10,30,.5)"); g.fillStyle = d; g.fillRect(x, y, w, h); g.restore();
    return bar(g, ledge, x - u * 0.06, y - T * 0.08, w + u * 0.12, T, top);
  }
  return bar(g, ledge, x - u * 0.05, y - u * 0.06, w + u * 0.1, top === 1 ? u * 0.62 : Math.min(u * 1.05, Math.max(u * 0.7, h * 1.15)));
}
/** Water, mud or lava between two shores, with a moving edge of light. */
function pool(g: G, x: number, y: number, w: number, h: number, u: number, ox: number, t: number, kind: "water" | "mud" | "lava"): boolean {
  if (x > 3000 || x + w < 0) return true;
  const l = Math.max(x, -u), r = Math.min(x + w, 3000);
  g.save(); g.beginPath(); g.moveTo(l, y + h); for (let a = l; a < r + 6; a += 6) g.lineTo(Math.min(a, r), y + Math.sin((a + ox) / (u * 0.45) + t * 2.4) * u * 0.05); g.lineTo(r, y + h); g.closePath(); g.clip();
  const ok = drawGround(g, kind === "mud" ? "earth" : kind === "lava" ? "sunset" : "river", l, y - u * 0.1, r - l, h, { size: u * 6, ox: -ox + Math.sin(t * 0.5) * u * 0.6, oy: y + t * u * 0.12, squash: 0.6 });
  if (ok) { if (kind !== "water") { g.fillStyle = kind === "mud" ? "rgba(52,74,30,.45)" : "rgba(255,70,10,.45)"; g.fillRect(l, y - u, r - l, h + u); } const d = g.createLinearGradient(0, y, 0, y + u * 4); d.addColorStop(0, "rgba(255,255,255,.4)"); d.addColorStop(0.05, "rgba(255,255,255,0)"); d.addColorStop(1, "rgba(6,20,50,.55)"); g.fillStyle = d; g.fillRect(l, y - u * 0.1, r - l, h); }
  g.restore(); return ok;
}
// ---- before a road opens ----------------------------------------------------------------------------------------------------------------------------------------------------------
/** Fetches what a road shows (its land, ground, ledges and things); done when all is there, or after `most` ms: a slow line never locks the door. */
export function warmRoad(road: number, most = 6000): Promise<void> {
  const [ledge, ground] = EARTH[road] ?? ["platgrass", "earth"], run = RUN[road], first = [`bg/${landOf(road)}`, ...(run ? [`bg/ter-${run[0]}`, `bg/ter-${run[1]}`] : [`bg/ter-${ground}`]), `art/${ledge}`, ...Object.values(ROOMS[road] ?? {}).map((n) => `bg/${n}`)];
  const all = [...first, ...(USED[road] ?? []).flatMap((k) => { const a = THINGS[k]; return a ? [`${a[0]}/${a[1]}`] : k === "signal" ? ["art/r-signalred", "art/r-signalgreen"] : []; })], beside = run ? new Set(Array.from({ length: 236 }, (_, i) => [-1, 1].map((d) => (EDGE[road]?.(i * 3, d) || [""])[0])).flat().filter((n) => n.startsWith("art:"))) : [], end = Date.now() + most;
  if (!run) all.push("art/r-ladder");
  for (const n of beside) all.push(`art/${n.split(":")[1]}`);
  for (const n of run ? ["river", "roof", "marble", "wood", "earth", "meadow", "snow", "cave"] : ["river", "cave"]) artPic(`bg/ter-${n}`); for (const n of ["bg/cave", "art/platstone", "art/r-arch", ...(run ? ["art/edge-roof", "art/edge-earth", "art/edge-stone"] : [])]) artPic(n); // for later on the road: not waited for
  return new Promise((done) => { const look = () => { const left = all.filter((p) => !artPic(p)).length; if (!left || Date.now() > end) done(); else setTimeout(look, 80); }; look(); });
}
export const roadPainter = { thing, back, far, slab, pool, band, mist, edge, walled, wall, solid, ladder, jet, pit };
export type RoadPainter = typeof roadPainter;
