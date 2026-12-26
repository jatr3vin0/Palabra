/**
 * THE BIG STANDING HERO (armory page, story moments): a paper doll painted much larger than the running hero (hero.ts), seen from the front, with every piece in every tier as a layer that fits every other
 * (scripts/hero-art/stand.py). Before the Cross he stands there in rags with his burden. Feet at (0,0), 150 units tall.
 */
import DATA from "./data/stand.json";
import type { HeroLook } from "./hero";

type Box = [number, number, number, number, number, number]; // where it lies in its file, and where it belongs on the doll
const J = DATA as unknown as { size: [number, number]; arms: Record<string, [number, number, number, number]>; boy: Record<string, Record<string, Box>>; girl: Record<string, Record<string, Box>> };
const [W, H] = J.size, U = 150 / (0.945 * H), FOOT = 0.977 * H, FIST: [number, number] = [209, 750], GRIP: [number, number] = [662, 706];
const base = (): string => (typeof window !== "undefined" && (window as unknown as { __HERO_BASE?: string }).__HERO_BASE) || "/hero/";
const pics = new Map<string, Promise<HTMLImageElement | null>>();
const pic = (f: string): Promise<HTMLImageElement | null> => {
  let p = pics.get(f);
  if (!p) { p = new Promise((ok) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => { window.setTimeout(() => pics.delete(f), 700); ok(null); }; im.src = `${base()}stand/${f}.webp`; }); pics.set(f, p); while (pics.size > 9) pics.delete(pics.keys().next().value!); }
  return p;
};
const hex = (h: string): number[] => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
/** His skin takes the player's colour (the doll was painted in one). */
function tint(g: CanvasRenderingContext2D, skin: string): void {
  const s = hex(skin), k = [s[0] / 241, s[1] / 192, s[2] / 143]; if (Math.abs(k[0] - 1) + Math.abs(k[1] - 1) <= 0.02) return;
  const im = g.getImageData(0, 0, W, H), d = im.data;
  for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 8) continue; const r = d[i], q = d[i + 1], b = d[i + 2], m = Math.max(r, q, b), sat = (m - Math.min(r, q, b)) / (m || 1); if (r > 165 && sat > 0.27 && r - q > 22) { d[i] = Math.min(255, r * k[0]); d[i + 1] = Math.min(255, q * k[1]); d[i + 2] = Math.min(255, b * k[2]); } }
  g.putImageData(im, 0, 0);
}
const keyOf = (L: HeroLook): string => `${L.who}|${L.skin}|${L.stage < 1 ? 0 : 1}|${["helmet", "breastplate", "belt", "shoes", "shield", "sword"].map((p) => L.gear[p] ?? 0).join()}`;
const dressed = new Map<string, HTMLCanvasElement | null>(); let last: HTMLCanvasElement | null = null;
/** The dressed doll; null while its paintings are still coming. The last six looks stay ready. */
export function standing(L: HeroLook): HTMLCanvasElement | null {
  const key = keyOf(L), have = dressed.get(key);
  if (have !== undefined) { if (have) { dressed.delete(key); dressed.set(key, have); } return have; }
  dressed.set(key, null); void dress(L).then((cv) => { if (!cv) { dressed.delete(key); return; } dressed.set(key, cv); last = cv; for (const k of [...dressed.keys()].slice(0, -6)) if (dressed.get(k)) dressed.delete(k); });
  return null;
}
async function dress(L: HeroLook): Promise<HTMLCanvasElement | null> {
  const t = (p: string) => (L.stage < 1 ? 0 : (L.gear[p] ?? 0)), tiers = [...new Set(["helmet", "breastplate", "belt", "shoes"].map(t).filter(Boolean))], armed = t("sword") || t("shield");
  const [doll, arms, ...sets] = await Promise.all([pic(`${L.who}-${L.stage < 1 ? "r" : "0"}`), armed ? pic("arms") : null, ...tiers.map((n) => pic(`${L.who}-${n}`))]);
  if (!doll || (armed && !arms) || sets.some((s) => !s)) return null;
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const g = cv.getContext("2d", { willReadFrequently: true })!; g.drawImage(doll, 0, 0); tint(g, L.skin);
  const hand = document.createElement("canvas"); hand.width = 120; hand.height = 100; const hg = hand.getContext("2d")!; hg.beginPath(); hg.ellipse(60, 50, 52, 44, 0, 0, 6.283); hg.clip(); hg.drawImage(cv, 60 - FIST[0], 50 - FIST[1]);
  const lay = (tier: number, name: string, off = false) => { const b = tier && J[L.who][tier]?.[name]; if (!b) return; g.globalCompositeOperation = off ? "destination-out" : "source-over"; g.drawImage(sets[tiers.indexOf(tier)]!, b[0], b[1], b[2], b[3], b[4], b[5], b[2], b[3]); g.globalCompositeOperation = "source-over"; };
  const [helm, chest, belt, shoes] = ["helmet", "breastplate", "belt", "shoes"].map(t);
  lay(helm, "helmetX", true); lay(shoes, "shoesX", true); lay(shoes, "shoes"); lay(chest, "breastplateX", true); lay(chest, "breastplate"); if (helm) lay(chest, "neck"); lay(belt, chest === belt ? "beltA" : "belt"); lay(helm, "helmet");
  const arm = (name: string, [x, y]: [number, number], h: number, rot: number, hold: number) => { const b = J.arms[name], w = (b[2] * h) / b[3]; g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(arms!, b[0], b[1], b[2], b[3], -w / 2, -h * hold, w, h); g.restore(); };
  if (t("sword")) { arm(`sword-${t("sword")}`, FIST, 480, 0.157, 0.055); g.drawImage(hand, FIST[0] - 60, FIST[1] - 50); }
  if (t("shield")) arm(`shield-${t("shield")}`, GRIP, 366, 0, 0.5);
  return cv;
}
/** Paints him; while a new outfit is on its way he keeps the last one. False = nothing to show yet. */
export function paintStanding(g: CanvasRenderingContext2D, L: HeroLook): boolean {
  const cv = standing(L) ?? last; if (!cv) return false;
  g.drawImage(cv, -W * U * 0.5, -FOOT * U, W * U, H * U); return true;
}
/** Light runs over the metal: a slanted white band, only where he is. `p` 0..1. */
let shine: HTMLCanvasElement | null = null;
export function paintShine(g: CanvasRenderingContext2D, L: HeroLook, p: number): void {
  const cv = standing(L); if (!cv || p <= 0 || p >= 1) return;
  shine ??= Object.assign(document.createElement("canvas"), { width: W / 2, height: H / 2 }); const q = shine.getContext("2d")!, w = shine.width, h = shine.height;
  q.globalCompositeOperation = "source-over"; q.clearRect(0, 0, w, h); q.drawImage(cv, 0, 0, w, h); q.globalCompositeOperation = "source-in"; const x = -w * 0.6 + p * w * 2.4, f = q.createLinearGradient(x, 0, x + w * 0.42, h * 0.16); f.addColorStop(0, "rgba(255,255,255,0)"); f.addColorStop(0.5, "rgba(255,250,225,.62)"); f.addColorStop(1, "rgba(255,255,255,0)"); q.fillStyle = f; q.fillRect(0, 0, w, h);
  g.save(); g.globalCompositeOperation = "lighter"; g.drawImage(shine, -W * U * 0.5, -FOOT * U, W * U, H * U); g.restore();
}
