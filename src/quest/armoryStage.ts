/**
 * THE HERO ON HIS STAND (the armory, owner 26 Dec: "have the figure of the player cover the whole page and just insert the armor ... animations around the armor").
 * Only the painting: the hall, the light, the hero as big as the page (the big standing doll, stand.ts: the running frames of the games are too small for this), a piece tried on, and the smith's show when a piece gets better. The buttons around him are Armory.tsx.
 */
import { paintedWidth, artPic, drawArt } from "./art";
import { tierOf, PIECES } from "./armor";
import { clamp, FX } from "./draw";
import { sfx } from "./engine";
import { item, paintHero, type HeroLook } from "./hero";
import { paintShine, paintStanding, standing } from "./stand";
import type { Gear } from "./store";

type G = CanvasRenderingContext2D;
/** Where a piece sits on him, in his own units (feet at 0, 150 tall), seen from the front. */
const SPOT: Record<Gear, [number, number]> = { helmet: [0, -128], breastplate: [0, -90], belt: [0, -74], shoes: [0, -14], shield: [30, -66], sword: [-32, -40] };
export type Show = { piece: Gear; tier: number; chest?: boolean };
const STRIKES = [0.35, 0.8, 1.25], FLY = 1.55, ON = 2.0, CHEER = 3.1, END = 4.5;

export class ArmoryStage {
  W = 720; H = 1374; cx = 360; feet = 950; k = 4.7;
  t = 0; fx = new FX(); private joy = 9; // seconds since he was last made happy
  pick: Gear | null = null; since = 0; // the piece tried on, and since when
  show: (Show & { t: number; done: () => void }) | null = null;
  private motes = Array.from({ length: 34 }, (_, i) => ({ a: i * 2.4, r: 0.5 + ((i * 37) % 50) / 60, h: ((i * 53) % 100) / 100, v: 0.25 + ((i * 29) % 40) / 90 }));
  private flash = 0;
  constructor(public look: HeroLook) {}
  /** The size of the page in its own units, and where he stands on it. */
  place(W: number, H: number, cx: number, feet: number, tall: number): void { this.W = W; this.H = H; this.cx = cx; this.feet = feet; this.k = tall / 150; }
  /** Touched: he hops, his armor flashes. */
  hop(): void { if (this.joy < 0.7 || this.show) return; this.joy = 0; sfx("jump"); }
  start(s: Show, done: () => void): void { this.pick = null; this.joy = 9; this.show = { ...s, t: 0, done }; }
  /** A tap jumps to the end of the show. */
  skip(): void { const s = this.show; if (s && s.t > ON) s.t = Math.max(s.t, END); }
  private at(g: Gear): [number, number] { const [x, y] = SPOT[g]; return [this.cx + x * this.k, this.feet + y * this.k]; }
  update(dt: number): void {
    this.t += dt; this.joy += dt; this.fx.update(dt); this.flash = Math.max(0, this.flash - dt * 2.2);
    const s = this.show; if (!s) return;
    const was = s.t; s.t += dt; const hit = (x: number) => was < x && s.t >= x;
    if (!s.chest) for (const x of STRIKES) if (hit(x)) { sfx("forge"); this.flash = 0.25; const y = this.feet - 30 * this.k * 0.6; this.fx.burst(this.cx, y, "#ffd257", 26); this.fx.burst(this.cx, y, "#ff8a2a", 18); }
    if (s.chest && hit(0.6)) { sfx("good"); this.fx.burst(this.cx, this.feet - 60, "#ffd93d", 40); }
    if (hit(FLY)) sfx("warp");
    if (hit(ON)) { this.look = { ...this.look, stage: Math.max(2, this.look.stage), gear: { ...this.look.gear, [s.piece]: s.tier } }; this.flash = 1; sfx("shatter"); const [x, y] = this.at(s.piece); this.fx.burst(x, y, "#fff3b0", 46); this.fx.burst(x, y, GLOW[s.tier - 1], 30); }
    if (hit(CHEER)) { this.fx.burst(this.cx - 20 * this.k, this.feet, "#ffe9b0", 22); this.fx.burst(this.cx + 20 * this.k, this.feet, "#ffe9b0", 22); sfx("celebrate"); this.fx.confetti(this.W); }
    if (s.t >= END) { this.show = null; s.done(); }
  }
  draw(g: G): void {
    const { W, H, cx, feet, k, t } = this, total = PIECES.reduce((a, p) => a + (this.look.gear[p.id] ?? 0), 0), power = clamp(total / 48, 0, 1), s = this.show;
    g.fillStyle = "#0c1330"; g.fillRect(0, 0, W, H);
    const im = artPic("bg/armory"); // the window's light falls exactly on the spot where he stands
    if (im) { const h = Math.max(feet / 0.815, H * 0.8), w = (h * paintedWidth(im)) / im.naturalHeight, y = feet - h * 0.815; for (let i = -1; i <= 1; i++) { const x = cx - w / 2 + i * w; if (x > W || x + w < 0) continue; if (i) { g.save(); g.translate(x + w, y); g.scale(-1, 1); g.drawImage(im, 0, 0, w, h); g.restore(); } else g.drawImage(im, x, y, w, h); } const f = g.createLinearGradient(0, y + h - 220, 0, y + h); f.addColorStop(0, "rgba(12,19,48,0)"); f.addColorStop(1, "#0c1330"); g.fillStyle = f; g.fillRect(0, y + h - 220, W, 221); }
    g.save(); g.globalCompositeOperation = "lighter";
    const tall = 150 * k, mid = feet - tall * 0.52;
    const ray = g.createRadialGradient(cx, mid, tall * 0.1, cx, mid, tall * 0.84); ray.addColorStop(0, `rgba(255,214,120,${0.05 + 0.12 * power})`); ray.addColorStop(1, "rgba(255,214,120,0)"); // fades out before it ends
    for (let i = 0; i < 12; i++) { const a = t * 0.12 + i * 0.5236, r = tall * 0.84; g.fillStyle = ray; g.beginPath(); g.moveTo(cx, mid); g.lineTo(cx + Math.cos(a) * r, mid + Math.sin(a) * r); g.lineTo(cx + Math.cos(a + 0.2) * r, mid + Math.sin(a + 0.2) * r); g.fill(); }
    const au = g.createRadialGradient(cx, mid, 10, cx, mid, tall * 0.62), warm = 0.2 + 0.4 * power + 0.04 * Math.sin(t * 2.2); au.addColorStop(0, `rgba(255,232,170,${warm})`); au.addColorStop(0.55, `rgba(255,200,90,${warm * 0.35})`); au.addColorStop(1, "rgba(255,190,80,0)"); g.fillStyle = au; g.fillRect(cx - tall, mid - tall, tall * 2, tall * 2);
    g.restore();
    const sw = 96 * k; drawArt(g, "mkstand", cx + sw * 0.03, feet + sw * 0.1, sw, { wide: true });
    // light that circles him: the more armor, the more of it
    const ring = (front: boolean) => { g.save(); g.globalCompositeOperation = "lighter"; const n = 6 + Math.round(power * 28); for (let i = 0; i < n; i++) { const m = this.motes[i], a = m.a + t * m.v * 1.6, z = Math.sin(a); if (z > 0 !== front) continue; const x = cx + Math.cos(a) * 58 * k * m.r, y = feet - ((m.h + t * 0.05 * m.v) % 1) * tall * 1.05 + z * 8 * k, r = (2.6 + 2.2 * Math.sin(t * 3 + i)) * (0.7 + 0.35 * z) + 2; const q = g.createRadialGradient(x, y, 0, x, y, r * 3); q.addColorStop(0, "rgba(255,246,200,.95)"); q.addColorStop(0.35, "rgba(255,210,100,.5)"); q.addColorStop(1, "rgba(255,190,70,0)"); g.fillStyle = q; g.fillRect(x - r * 3, y - r * 3, r * 6, r * 6); } g.restore(); };
    ring(false);
    // the light lifts him while the new piece settles, he lands, and hops for joy; squashed a little where he lands, stretched on the way up
    const lift = s && s.t > ON && s.t < CHEER ? Math.sin(((s.t - ON) / (CHEER - ON)) * Math.PI) ** 0.7 * 11 : 0, h = s && s.t >= CHEER ? Math.sin((s.t - CHEER) * 6.7) : this.joy < 0.47 ? Math.sin(this.joy * 6.7) : 0, hop = Math.abs(h) * (s ? 11 : 8);
    const soft = s && s.t >= CHEER ? 0.05 * (0.5 - Math.abs(h)) : this.joy < 0.47 ? 0.04 * (Math.abs(h) - 0.5) : 0, br = 1 + Math.sin(t * 1.9) * 0.006;
    const put = (L: HeroLook, a: number) => { g.save(); g.translate(cx, feet - (hop + lift) * k); g.globalAlpha = a; g.rotate(lift ? Math.sin(t * 3) * 0.02 : 0); g.scale(k * (1 + soft), k * (br - soft)); if (!paintStanding(g, L)) paintHero(g, { view: "front", f: 1 }, L, t); g.restore(); };
    put(this.look, 1);
    if (total > 0) { g.save(); g.translate(cx, feet - (hop + lift) * k); g.scale(k, k); paintShine(g, this.look, s ? (s.t - ON - 0.25) / 0.8 : this.joy < 0.9 ? this.joy / 0.9 : ((t + 3.4) % 5) / 1.1); g.restore(); }
    if (this.pick && !s) { // tried on: the better piece comes and goes on him like a dream, he really wears it only when it is made
      const next = Math.min(8, tierOf(this.pick) + 1), a = clamp(0.5 - Math.cos((t - this.since) * 2.4) * 0.75, 0, 1), tried = { ...this.look, stage: Math.max(1, this.look.stage), gear: { ...this.look.gear, [this.pick]: next } };
      if (next > (this.look.gear[this.pick] ?? 0) && a > 0.01 && standing(tried)) put(tried, a);
      { const [x, y] = this.at(this.pick), r = (13 + Math.sin(t * 4) * 1.6) * k; g.save(); g.globalCompositeOperation = "lighter"; const q = g.createRadialGradient(x, y, r * 0.2, x, y, r); q.addColorStop(0, "rgba(140,220,255,.32)"); q.addColorStop(0.8, "rgba(140,220,255,.12)"); q.addColorStop(1, "rgba(140,220,255,0)"); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); g.strokeStyle = "rgba(170,232,255,.75)"; g.lineWidth = 3; g.setLineDash([10, 9]); g.lineDashOffset = -t * 30; g.beginPath(); g.arc(x, y, r * 0.96, 0, 6.283); g.stroke(); g.restore(); }
    }
    ring(true);
    if (s) this.smith(g, s);
    this.fx.draw(g);
    if (this.flash > 0) { g.fillStyle = `rgba(255,248,220,${Math.min(0.85, this.flash * 0.8)})`; g.fillRect(0, 0, W, H); }
  }
  private smith(g: G, s: Show & { t: number }): void {
    const { cx, feet, k } = this, big = 74 * k, im = item(`${s.piece}-${s.tier}`), out = clamp((s.t - ON) * 2.4, 0, 1), y0 = feet - big * 0.02;
    if (s.t < ON + 0.5) {
      g.save(); g.globalAlpha = 1 - out;
      const sh = g.createRadialGradient(cx, y0 - big * 0.4, 20, cx, y0 - big * 0.4, big * 1.2); sh.addColorStop(0, "rgba(8,12,34,.72)"); sh.addColorStop(1, "rgba(8,12,34,0)"); g.fillStyle = sh; g.fillRect(cx - big * 1.3, y0 - big * 1.7, big * 2.6, big * 2.6);
      if (s.chest) drawArt(g, "chest", cx, y0 - big * 0.32, big * 0.7); else drawArt(g, "mkanvil", cx, y0 - big * 0.2, big * 0.92);
      g.restore();
    }
    if (im && s.t < ON) { // the piece glows on the anvil, then flies to its place
      const f = clamp((s.t - FLY) / (ON - FLY), 0, 1), e = f * f * (3 - 2 * f), [tx, ty] = this.at(s.piece), sx = cx, sy = y0 - big * 0.62, x = sx + (tx - sx) * e, y = sy + (ty - sy) * e - Math.sin(e * 3.14) * 40 * k * 0.5, z = big * (0.72 - 0.2 * e) * (1 + 0.08 * Math.sin(s.t * 9));
      const gl = g.createRadialGradient(x, y, 6, x, y, z * 0.95); gl.addColorStop(0, "rgba(255,224,140,.95)"); gl.addColorStop(1, "rgba(255,150,40,0)"); g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = gl; g.fillRect(x - z, y - z, z * 2, z * 2); g.restore();
      g.save(); g.translate(x, y); g.rotate(e * 6.283); g.drawImage(im, -z / 2, -z / 2, z, z); g.restore();
      if (f > 0) this.fx.burst(x, y, "#ffe08a", 3);
    }
    if (!s.chest && s.t < FLY) { // three strikes
      const n = STRIKES.find((v) => s.t < v + 0.12) ?? 9, a = clamp((n - s.t) / 0.4, 0, 1); g.save(); g.translate(cx + big * 0.62, y0 - big * 0.55); g.rotate(a * 1.15); drawArt(g, "mkhammer", -big * 0.34, -big * 0.2, big * 0.72, { flip: true }); g.restore();
    }
    if (s.t > ON && s.t < CHEER + 0.5) { const q = clamp((s.t - ON) / 0.9, 0, 1); g.save(); g.globalCompositeOperation = "lighter"; for (let i = 0; i < 3; i++) { const u = clamp(q * 1.5 - i * 0.22, 0, 1); if (u <= 0 || u >= 1) continue; g.strokeStyle = `rgba(255,226,140,${0.9 * (1 - u)})`; g.lineWidth = 10 * (1 - u) + 2; g.beginPath(); g.ellipse(cx, feet - u * 150 * k, 46 * k * (1 + u * 0.25), 13 * k, 0, 0, 6.283); g.stroke(); } g.restore(); }
  }
}
/** The light of each material, wood to celestial gold. */
export const GLOW = ["#c08a52", "#e0954d", "#9aa4b2", "#a9c3dc", "#d9e6f5", "#cfe6ff", "#ffcf4a", "#fff0a6"];
