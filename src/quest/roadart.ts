/**
 * THE PAINTER OF THE 40 ROADS. The roads (branch path-doors, road-game/camino) know where a thing stands and what it does; here is how it looks: our own paintings for the things
 * (scripts/art/roads.txt), the land behind (public/hero/bg/r00..r39), the ground and the ledges. The roads ask through `painter` (camino/art.ts); every function returns false while its
 * picture is on the way, and then the road draws its old simple shape for that moment.
 */
import { artPic, drawBg, drawGround } from "./art";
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
/** One thing of a road, its foot at (0, 0). `t` = the road's clock. */
function thing(g: G, k: string, t: number): boolean {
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
const ROOMS: Record<number, Record<number, string>> = {};
/** Where the land of a painting begins, from its top (0..1): the roads seen from behind the hero put their own ground there. */
const HORIZON: Record<number, number> = {};
export const landOf = (road: number, room = 0): string => ROOMS[road]?.[room] ?? two(road);
/** The painting behind a road, over the whole glass. `scroll` = how far it has moved to the left (points), `rise` 0..1 = how high the hero has climbed. */
function back(g: G, w: number, h: number, road: number, room: number, scroll: number, rise: number): boolean {
  const H = h * 1.16; return drawBg(g, landOf(road, room), 0, -(H - h) * (1 - Math.max(0, Math.min(1, rise))), w, H, -scroll);
}
/** The land at the end of a road that runs away from us: its horizon stands on the line `y`. */
function far(g: G, w: number, y: number, road: number, scroll: number): boolean {
  const name = landOf(road), im = artPic(`bg/${name}`); if (!im) return false;
  const at = HORIZON[road] ?? 0.5, iw = im.naturalWidth, ih = im.naturalHeight, s = Math.max((y + 4) / (ih * at), (w * 1.12) / iw), W = iw * s, x = w / 2 - W / 2 - Math.max(-(W - w) / 2, Math.min((W - w) / 2, scroll));
  g.drawImage(im, 0, 0, iw, Math.min(ih, ih * at + 30 / s), x, y - ih * at * s, W, Math.min(ih, ih * at + 30 / s) * s); return true;
}
// ---- ledges and ground, seen from the side --------------------------------------------------------------------------------------------------------------------------------------
/** road: [ledge, ground under it, light of the ground] */
const EARTH: Record<number, [ledge: string, ground: string, shade?: string]> = {
  2: ["platgrass", "earth"], 3: ["platstone", "sunset"], 5: ["platwood", "earth"], 6: ["platwood", "earth"], 7: ["platwood", "earth"], 8: ["platsteel", "metal"], 9: ["platstone", "marble", "#cfe3dc"], 10: ["platwood", "earth"],
  12: ["platgrass", "earth"], 13: ["platgrass", "earth", "#8f93b8"], 14: ["platgrass", "earth"], 15: ["platgrass", "earth"], 16: ["platstone", "dungeon"], 18: ["platstone", "marble"], 21: ["platstone", "cave"], 22: ["platwood", "earth"],
  24: ["platwood", "earth"], 25: ["platwood", "roof"], 28: ["platgrass", "earth"], 30: ["platstone", "dungeon"], 31: ["platgrass", "earth"], 32: ["platstone", "sunset", "#c9a9d6"], 33: ["platstone", "dungeon", "#a9b7d6"], 36: ["platwood", "earth"], 39: ["platbrass", "marble", "#ffeec0"],
};
const CAPS: Record<string, [side: number, top: number]> = { platbrass: [0.27, 1], platgrass: [0.22, 0.42], platstone: [0.27, 0.36], platwood: [0.16, 1], platsteel: [0.19, 1], platsnow: [0.24, 0.5] };
/** A painted bar `w` long and `h` high from (x, y): its ends keep their shape, the middle goes on. `part` = how much of the painting's height is used. */
function bar(g: G, name: string, x: number, y: number, w: number, h: number, part = 1): boolean {
  const im = artPic(`art/${name}`); if (!im) return false;
  const iw = im.naturalWidth, ih = im.naturalHeight * part, k = h / ih, c = Math.min((CAPS[name]?.[0] ?? 0.2) * iw, w / k / 2), m = iw - 2 * (CAPS[name]?.[0] ?? 0.2) * iw, L = (CAPS[name]?.[0] ?? 0.2) * iw, M = w - 2 * c * k;
  if (M > 0.5) { const n = Math.max(1, Math.round(M / (m * k))), d = M / n; for (let i = 0; i < n; i++) { const X = x + c * k + i * d; if (X + d < -20 || X > 2400) continue; if (i & 1) { g.save(); g.translate(X + d, 0); g.scale(-1, 1); g.drawImage(im, L, 0, m, ih, -0.4, y, d + 0.8, h); g.restore(); } else g.drawImage(im, L, 0, m, ih, X - 0.4, y, d + 0.8, h); } }
  g.drawImage(im, 0, 0, c, ih, x, y, c * k, h); g.drawImage(im, iw - c, 0, c, ih, x + w - c * k, y, c * k, h); return true;
}
/** A floor or a ledge: its top edge on `y`, `u` = one step of the road (points), `ox` = how far the road has scrolled. */
function slab(g: G, x: number, y: number, w: number, h: number, u: number, road: number, ox: number): boolean {
  const [ledge, ground, shade] = EARTH[road] ?? ["platgrass", "earth"], [, top] = CAPS[ledge] ?? [0.2, 0.5];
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
/** Water, lava, a floor: a painted ground in a box, laid flat with `squash`. */
const fill = (g: G, name: string, x: number, y: number, w: number, h: number, size: number, ox = 0, oy = 0, squash = 1): boolean => drawGround(g, name, x, y, w, h, { size, ox, oy, squash });
// ---- before a road opens ----------------------------------------------------------------------------------------------------------------------------------------------------------
/** Fetches what a road shows (its land, ground, ledges and things); done when all is there, or after `most` ms: a slow line never locks the door. */
export function warmRoad(road: number, most = 6000): Promise<void> {
  const [ledge, ground] = EARTH[road] ?? ["platgrass", "earth"], first = [`bg/${landOf(road)}`, `bg/ter-${ground}`, `art/${ledge}`, ...Object.values(ROOMS[road] ?? {}).map((n) => `bg/${n}`)];
  const all = [...first, ...(USED[road] ?? []).flatMap((k) => { const a = THINGS[k]; return a ? [`${a[0]}/${a[1]}`] : k === "signal" ? ["art/r-signalred", "art/r-signalgreen"] : []; })], end = Date.now() + most;
  return new Promise((done) => { const look = () => { const left = all.filter((p) => !artPic(p)).length; if (!left || Date.now() > end) done(); else setTimeout(look, 80); }; look(); });
}
export const roadPainter = { thing, back, far, slab, bar, fill };
export type RoadPainter = typeof roadPainter;
