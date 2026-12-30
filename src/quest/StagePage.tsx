/** @jsxImportSource ~/quest/paint */
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { artPic, drawArt, drawBg } from "./art";
import { myLook } from "./Armory";
import { drawCast } from "./cast";
import { checkHeroSheets, paintHero, POSES, warmHero, type HeroPose } from "./hero";
import { drawPic } from "./pictos";
import { hasClip } from "~/lib/voice";
import { Art } from "./PicView";
import { sound } from "./sound";
import { sharp, watchSpeed } from "./speed";
import { Line } from "./Told";

/**
 * A MOMENT OF THE STORY IS A PLACE, NOT A PAPER CARD: a painted land over the whole page, his own hero in it as he is dressed now, and one dark glass below (sideways: at the right)
 * with the few words and the buttons. After every game and every road (ResultPage), at the Cross, at the Celestial City, the gift of the day, a chest, a guest, a letter, the rest.
 */
export type Look = ReturnType<typeof myLook>;
export type At = { g: CanvasRenderingContext2D; W: number; H: number; x: number; y: number; w: number; h: number; mid: number; foot: number; wide: boolean; t: number; d: number; /** units of the hero (150 high) in points */ k: number; L: Look; /** a point of the painting on the page */ spot: (fx: number, fy: number) => [number, number]; hero: (pose: HeroPose, o?: { x?: number; up?: number; face?: number; look?: Look; k?: number }) => void; /** once, at a moment */ once: (name: string, at: number, play: () => void) => void };
export type Act = (a: At) => void;
const PANEL = "relative flex shrink-0 flex-col gap-3 rounded-t-[36px] border-t-2 border-cyan-100/60 bg-[#0b1747]/88 px-4 pb-5 pt-4 text-white shadow-[0_-8px_40px_rgba(5,12,50,.6)] [[data-wide]_&]:min-w-0 [[data-wide]_&]:flex-1 [[data-wide]_&]:justify-center [[data-wide]_&]:gap-2.5 [[data-wide]_&]:rounded-l-[36px] [[data-wide]_&]:rounded-tr-none [[data-wide]_&]:border-l-2 [[data-wide]_&]:border-t-0 [[data-wide]_&]:py-3";

export function StagePage({ bg, aim = 0.5, floor = 0.8, room, rays = false, party = false, light = "gold", act, roomy = false, children, over, name }: { /** a painting of public/hero/bg */ bg: string; /** what part of its width stands in the middle */ aim?: number; /** how far down in the painting he stands */ floor?: number; /** how high the hero may be, as a share of the free place */ room?: number; rays?: boolean; party?: boolean; light?: "gold" | "blue" | "none"; act: Act; /** sideways: more place for the picture, less for the words */ roomy?: boolean; children: ReactNode; /** something to touch in the picture itself */ over?: ReactNode; name: string }) {
  const cv = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), now = useRef(act); now.current = act;
  useEffect(() => {
    const L = myLook(), t0 = performance.now(), done = new Set<string>(); let raf = 0; checkHeroSheets(); warmHero(L); artPic(`bg/${bg}`);
    // Count presented frames, not timers. A long board teardown in WebKit
    // can drain pending timers before the compositor purges old surfaces.
    let frames = 0, previous = t0;
    const bits = Array.from({ length: party ? 46 : 0 }, (_, i) => ({ x: (i * 0.618) % 1, v: 0.16 + ((i * 7) % 10) / 60, p: (i * 0.37) % 1, c: ["#ffd54a", "#5ee0a0", "#6cc8ff", "#ff8fb1", "#c79bff"][i % 5], r: i }));
    const draw = (ms: number) => {
      raf = requestAnimationFrame(draw); const c = cv.current, b = box.current; if (!c || !b) return;
      if (ms - previous > 400) frames = 0;
      previous = ms;
      frames++;
      if (frames === 3 || frames === 15) { checkHeroSheets(); warmHero(L); }
      const W = c.clientWidth, H = c.clientHeight, q = c.getBoundingClientRect(), d = sharp() * (q.width / Math.max(1, W)), t = (ms - t0) / 1000;
      if (c.width !== Math.round(W * d)) c.width = Math.round(W * d); if (c.height !== Math.round(H * d)) c.height = Math.round(H * d);
      const g = c.getContext("2d")!; g.setTransform(d, 0, 0, d, 0, 0);
      const x = b.offsetLeft, y = b.offsetTop, w = b.offsetWidth, h = b.offsetHeight, mid = x + w / 2, wide = W > H, foot = y + h * (wide ? 0.93 : 0.95), low = wide ? H : foot / floor, im = artPic(`bg/${bg}`), s = im ? Math.max(low / im.naturalHeight, W / im.naturalWidth / 2) : 1, iw = (im?.naturalWidth ?? 1) * s, ih = (im?.naturalHeight ?? 1) * s;
      if (!drawBg(g, bg, 0, 0, W, low, mid - W / 2 + (0.5 - aim) * iw)) { g.fillStyle = "#2b4a7a"; g.fillRect(0, 0, W, H); }
      if (!wide) { g.fillStyle = "#0b1747"; g.fillRect(0, low - 2, W, H); }
      if (light !== "none") { const gold = light === "gold", veil = g.createRadialGradient(mid, y + h * 0.55, h * 0.1, mid, y + h * 0.55, h * 0.95); veil.addColorStop(0, gold ? "rgba(255,236,170,.6)" : "rgba(150,190,255,.34)"); veil.addColorStop(0.55, gold ? "rgba(255,205,90,.16)" : "rgba(40,60,120,.24)"); veil.addColorStop(1, "rgba(9,18,60,.62)"); g.fillStyle = veil; g.fillRect(0, 0, W, H); }
      if (rays) { g.save(); g.translate(mid, y + h * 0.6); g.rotate(t * 0.12); g.fillStyle = "rgba(255,240,190,.17)"; const R = Math.max(W, H); for (let i = 0; i < 12; i++) { g.rotate(Math.PI / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(R, -R * 0.09); g.lineTo(R, R * 0.09); g.fill(); } g.restore(); }
      const k = Math.min((h * (room ?? 0.68)) / 168, (w * 0.62) / 120);
      const hero: At["hero"] = (pose, o = {}) => { const X = o.x ?? mid, K = o.k ?? k; g.fillStyle = "rgba(12,30,40,.32)"; g.beginPath(); g.ellipse(X, foot + 2, 52 * K, 8 * K, 0, 0, 7); g.fill(); g.save(); g.translate(X, foot - (o.up ?? 0) * K); g.scale(K * (o.face ?? 1), K); paintHero(g, pose, o.look ?? L, t); g.restore(); };
      const once: At["once"] = (n, at, play) => { if (t >= at && !done.has(n)) { done.add(n); play(); } };
      now.current({ g, W, H, x, y, w, h, mid, foot, wide, t, d, k, L, hero, once, spot: (fx, fy) => [mid + (fx - aim) * iw, low - ih + fy * ih] });
      for (const p of bits) { const f = t * p.v + p.p; if (f > 2.2) continue; const v = f % 1; g.save(); g.translate(((p.x + Math.sin(t + p.r) * 0.02) % 1) * W, v * H * (wide ? 1 : 0.62)); g.rotate(t * 2 + p.r); g.globalAlpha = Math.min(1, (1 - v) * 3); g.fillStyle = p.c; g.fillRect(-6, -10, 12, 20 * Math.abs(Math.cos(t * 3 + p.r)) + 2); g.restore(); }
    };
    raf = requestAnimationFrame(draw); const rest = watchSpeed(() => {}); return () => { rest(); cancelAnimationFrame(raf); };
  }, [bg, aim, floor, room, rays, party, light]);
  return (
    <div data-page data-stage={name} className="pointer-events-auto absolute inset-0 z-30 flex flex-col overflow-hidden bg-[#0b1747] [[data-wide]_&]:flex-row">
      <canvas ref={cv} className="absolute inset-0 h-full w-full" />
      <div ref={box} className={`relative min-h-[210px] flex-1 [[data-wide]_&]:min-h-0 ${roomy ? "[[data-wide]_&]:max-w-[50%]" : "[[data-wide]_&]:max-w-[36%]"}`}>{over}</div>
      <div data-lid className={PANEL} style={{ "--line": roomy ? "610px" : "800px" } as CSSProperties}>{children}</div>
    </div>
  );
}

const cheer = (t: number): HeroPose => { const b = t % 5.4; return b < 1.4 ? POSES.cheer : b < 3.6 ? { ...POSES.wave, wave: b - 1.4 } : POSES.idle; }, hop = (t: number) => (t % 5.4 < 1.4 ? Math.abs(Math.sin((t % 5.4) * 4.6)) * 12 : 0);

/** After a game or a road: the stars land one after the other over his head; an empty place for the ones still to win. */
const STAR_AT = (i: number) => 0.35 + i * 0.42;
export const starsAct = (stars: number, win: boolean): Act => ({ g, w, h, y, mid, foot, t, d, hero, once }) => {
  const sz = Math.min(w * 0.25, h * 0.25), sy = y + sz * 0.72;
  for (let i = 0; i < 3; i++) {
    const big = i === 1 ? 1.22 : 1, X = mid + (i - 1) * sz * 1.12, Y = sy + (i === 1 ? 0 : sz * 0.2), rot = (i - 1) * 0.18, a = t - STAR_AT(i);
    g.save(); g.translate(X, Y); g.rotate(rot); g.beginPath(); for (let k = 0; k < 10; k++) { const r = sz * big * (k % 2 ? 0.21 : 0.45), v = -Math.PI / 2 + (k * Math.PI) / 5; g.lineTo(Math.cos(v) * r, Math.sin(v) * r); } g.closePath(); g.lineJoin = "round"; g.lineWidth = sz * 0.09; g.strokeStyle = "rgba(11,23,71,.55)"; g.stroke(); g.fillStyle = "rgba(11,23,71,.5)"; g.fill(); g.restore();
    if (i < stars && a > 0) { once(`star${i}`, 0, () => sound("sparkle", { vol: 0.8 })); const k = a < 0.34 ? 2.4 - 1.4 * (a / 0.34) : 1 + Math.max(0, 0.16 - (a - 0.34)) * Math.sin((a - 0.34) * 40); g.save(); g.shadowColor = "#ffe27a"; g.shadowBlur = 26 * d; drawArt(g, "star", X, Y, sz * big * k, { rot, alpha: Math.min(1, a / 0.16) }); g.restore(); }
  }
  const k = Math.min((foot - (sy + sz * 0.72)) / 168, (w * 0.62) / 120);
  hero(win ? cheer(t) : t % 5.4 < 1.8 ? POSES.kneel : POSES.idle, { k, up: win ? hop(t) : 0 });
};

/** AT THE CROSS (the heart of the book): he comes with the burden, kneels, it falls from his back in a flash of light, rolls down and into the open tomb, "and I saw it no more"; he stands up in the white robe. */
export const crossAct = (sack: string): Act => ({ g, W, H, w, mid, foot, t, k, L, hero, once, spot, wide }) => {
  const X = mid - w * (wide ? 0.2 : 0.17) /* beside the cross: his raised sword never lies on it */, rags: Look = { ...L, stage: 0, gear: {} }; if (t < 0.3) warmHero(rags, ["side", "act"]);
  const FALL = 2.1, a = t - FALL, [tx, ty] = spot(0.135, 0.815);
  if (a > 0.15) { // the burden: off his back, down the slope, into the tomb
    const f = Math.min(1, (a - 0.15) / 1.9), e = f * f * (3 - 2 * f), bx = X - 26 * k + (tx - X + 26 * k) * e, by = foot - 92 * k + (ty - foot + 92 * k) * Math.min(1, f * 2.2) - Math.abs(Math.sin(f * 9)) * 12 * k * (1 - f), sz = 62 * k * (1 - 0.45 * e);
    if (f < 1) { g.save(); g.translate(bx, by); g.rotate(-f * 11); g.globalAlpha = f > 0.9 ? (1 - f) * 10 : 1; drawPic(g, sack, 0, 0, sz); g.restore(); } once("gone", FALL + 2.05, () => sound("thud", { vol: 0.8 }));
  }
  once("light", FALL, () => sound("magic", { vol: 0.9 })); once("glad", FALL + 2.5, () => sound("harp", { vol: 0.8 }));
  hero(a < -1 ? POSES.idle : a < 1.5 ? POSES.kneel : cheer(Math.max(0, a - 2.3)), { x: X, look: a < 0 ? rags : L, up: a > 2.3 ? hop(a - 2.3) : 0 });
  if (a > -0.25 && a < 1.3) { const q = a < 0 ? (a + 0.25) * 4 : 1 - a / 1.3, f = g.createRadialGradient(X, foot - 80 * k, 0, X, foot - 80 * k, 260 * k); f.addColorStop(0, `rgba(255,252,230,${0.95 * q})`); f.addColorStop(0.4, `rgba(255,236,170,${0.6 * q})`); f.addColorStop(1, "rgba(255,236,170,0)"); g.fillStyle = f; g.fillRect(0, 0, W, H); }
};
/** At the gate of the City. */
export const cityAct: Act = ({ g, W, H, w, mid, foot, t, k, hero, once, spot }) => {
  const [gx, gy] = spot(0.503, 0.5), p = 0.5 + 0.5 * Math.sin(t * 1.6), f = g.createRadialGradient(gx, gy, 0, gx, gy, 300 * k); f.addColorStop(0, `rgba(255,250,215,${0.55 + 0.35 * p})`); f.addColorStop(1, "rgba(255,240,180,0)"); g.fillStyle = f; g.fillRect(0, 0, W, H);
  once("bells", 0.4, () => sound("harp", { vol: 0.9 })); once("cheer", 1.4, () => sound("levelup", { vol: 0.8 }));
  const q = Math.min(k, w / 270); drawCast(g, "resplandeciente", mid + 74 * q, foot, q, t, { face: -1 }); hero(cheer(t), { x: mid - 74 * q, up: hop(t), k: q });
};
/** He and a guest, a gift, a chest: side by side. */
export const withAct = (who: { cast?: string; pic?: string; art?: string }, pose?: HeroPose): Act => ({ g, w, mid, foot, t, k: k0, hero, once }) => {
  const k = Math.min(k0, w / 280); once("come", 0.15, () => sound(who.cast ? "stepgrass" : "land", { vol: 0.7 }));
  const drop = who.cast ? 0 : Math.max(0, 1 - t / 0.35), up = who.cast ? 0 : 420 * drop * drop, X = mid + 78 * k;
  if (who.cast) drawCast(g, who.cast, X, foot, k, t, { face: -1 }); else { g.fillStyle = "rgba(12,30,40,.3)"; g.beginPath(); g.ellipse(X, foot + 2, 54 * k, 8 * k, 0, 0, 7); g.fill(); const b = 1 + 0.03 * Math.sin(t * 5); if (who.pic) drawPic(g, who.pic, X, foot - 60 * k * b - up * k, 128 * k * b); else drawArt(g, who.art ?? "chest", X, foot + 4 - up * k, 104 * k * b, { at: 1 }); }
  hero(pose ?? cheer(t), { x: mid - 74 * k, up: pose ? 0 : hop(t), k });
};
/** By the fire. */
export const restAct: Act = ({ g, w, mid, foot, t, k: k0, hero }) => { const k = Math.min(k0, w / 260); drawArt(g, "campfire", mid + 72 * k, foot + 4, (86 + 3 * Math.sin(t * 9)) * k, { at: 1 }); const f = g.createRadialGradient(mid + 72 * k, foot - 40 * k, 0, mid + 72 * k, foot - 40 * k, 210 * k); f.addColorStop(0, `rgba(255,190,90,${0.42 + 0.08 * Math.sin(t * 7)})`); f.addColorStop(1, "rgba(255,170,60,0)"); g.fillStyle = f; g.fillRect(mid - 200 * k, foot - 260 * k, 480 * k, 290 * k); hero(POSES.sit, { x: mid - 46 * k, k }); };

/** The one big button of such a page. */
export function Go({ es, art, e, pic, go, amber }: { es: string; art?: string; e?: string; pic?: ReactNode; go: () => void; amber?: boolean }) {
  return <button className={`pal-next pointer-events-auto flex min-h-[92px] items-center gap-3 rounded-[30px] px-6 py-2 text-[30px] font-extrabold leading-tight shadow-[0_5px_0_rgba(0,0,0,.35)] ring-4 ring-white transition active:translate-y-[3px] ${amber ? "bg-amber-400 text-amber-950" : "bg-emerald-500 text-white"}`} onClick={go}>{pic ?? (art && <Art n={art} px={72} e={e} />)}<span>{es}</span><span className="text-[34px]">▶</span></button>;
}
/** The quiet one beside it. */
export function Aside({ es, art, e, label, go }: { es?: string; art?: string; e?: string; label?: string; go: () => void }) {
  return <button aria-label={label} className="pointer-events-auto flex min-h-[92px] min-w-[92px] flex-col items-center justify-center rounded-[24px] bg-white px-4 py-1.5 text-[22px] font-extrabold leading-[1.05] text-slate-800 shadow-[0_5px_0_rgba(0,0,0,.35)] active:translate-y-[3px]" onClick={go}>{(art || e) && <Art n={art ?? ""} px={52} e={e} />}{es && <span>{es}</span>}</button>;
}
/** What is said on the page: in pieces with pictures when there is a recording, plain words otherwise. */
export const Says = ({ t, wide = innerWidth > innerHeight }: { t: string; wide?: boolean }) => (hasClip(t) ? <Line key={t} t={t} wide={wide} /> : <div className="text-center text-[30px] font-extrabold leading-tight">{t}</div>);
export const Tag = ({ children }: { children: ReactNode }) => <div className="flex shrink-0 items-center gap-2 rounded-full border-2 border-cyan-100/50 bg-[#10204f] py-1 pl-3 pr-4 text-[30px] font-extrabold tabular-nums">{children}</div>;
export const Row = ({ children }: { children: ReactNode }) => <div className="flex flex-wrap items-center justify-center gap-3">{children}</div>;
