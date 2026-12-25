/**
 * THE CAST: every person and creature who is not the player, painted once (scripts/art) and used everywhere: map, villages, the 55 games, the 40 roads.
 * One standing painting each; here it comes alive: it breathes, sways from the feet up, hops when it is glad, shakes when it is hit.
 */
import castJson from "./data/cast.json";
import { artPic, artSrc } from "./art";
import { count } from "./hero";
const CAST = castJson as unknown as Record<string, [number, number, number]>;
/** How tall somebody is next to the hero (hero = 150 units). */
const TALL: Record<string, number> = { gigante: 300, goliat: 300, apolion: 250, paciencia: 142, pasion: 138, temeroso: 150, abuela: 152 };
export const castPic = (name: string): HTMLImageElement | null => (CAST[name] ? artPic(`cast/${name}`) : null);
/** For the pages (DOM): the address of a portrait. */
export const castSrc = (name: string): string => artSrc(name).replace("/art/", "/cast/");
export const inCast = (name: string): boolean => !!CAST[name];
export type Mood = { /** 1 = as painted (looks right), -1 = looks left */ face?: number; /** height in units; the hero is 150 */ tall?: number; /** 0..1 hopping for joy */ glad?: number; /** 0..1 just hit: shakes and lights up */ hit?: number; /** walks: leans and bobs */ walk?: number; shadow?: boolean; /** falling over */ rot?: number };
/** Draws somebody with the feet at (x, y). False while the picture is on its way (nothing is drawn: never an old figure). */
export function drawCast(g: CanvasRenderingContext2D, name: string, x: number, y: number, s: number, t: number, o: Mood = {}): boolean {
  const c = CAST[name], im = castPic(name); if (!c || !im) return false;
  count("cast");
  const h = (((o.tall ?? TALL[name.split("-")[0]] ?? 168) * c[1]) / 420) * s, w = h * c[0] / c[1], hop = Math.abs(Math.sin(t * 7)) * 16 * (o.glad ?? 0) * s + Math.abs(Math.sin(t * 9)) * 5 * (o.walk ?? 0) * s, breath = 1 + 0.011 * Math.sin(t * 2.1), sway = (0.012 * Math.sin(t * 1.3) + 0.03 * Math.sin(t * 9) * (o.walk ?? 0)) * h, shake = o.hit ? Math.sin(t * 70) * 7 * o.hit * s : 0;
  g.save(); g.translate(x + shake, y);
  if (o.shadow !== false) { g.fillStyle = "rgba(10,20,40,.3)"; g.beginPath(); g.ellipse(0, 1, w * 0.3, h * 0.038, 0, 0, 6.283); g.fill(); }
  if (o.rot) g.rotate(o.rot); g.scale(o.face ?? 1, 1);
  g.transform(1, 0, -sway / h, 1, 0, -hop); g.drawImage(im, -w * c[2], -h * breath, w, h * breath); // one piece: strips left hair-thin lines across the body
  g.restore(); return true;
}
