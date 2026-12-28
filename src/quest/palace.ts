/**
 * THE PALACE BEAUTIFUL (owner, 26 Dec: "make the marketplace look like an awesome castle ... in the pilgrims progress he gets the armor at a place like a church after he passes the lions").
 * As John Bunyan tells it: the way leads between two lions, "the lions were chained, but he saw not the chains"; Watchful keeps the gate with his bell; Discretion, Prudence, Piety and
 * Charity take him in: supper, the study with the old records, the armory, the wonders (Moses' rod, David's sling, Gideon's pitcher and torch, the trumpet, Jael's hammer), and from the
 * top of the house the Delectable Mountains. Two parts: the way up to the gate (seen from behind, a tap jumps over it), then the great hall, seen from the front: the hero walks along it with the
 * stick or with a tap, whoever keeps a place offers it in a picture, and it opens when he walks up to it. The open gate on the left leads back to the road.
 */
import { paintedWidth, artPic, artSize, drawArt, warmArt } from "./art";
import { tierOf, upgradable } from "./armor";
import { FOODS, inBag } from "./bag";
import { drawCast } from "./cast";
import { clamp, FX, person, pilgrimLook, txt } from "./draw";
import { sfx, type Dir, type Pt, type Scene } from "./engine";
import { heading, item, running } from "./hero";
import { walkSound } from "./sound";
import { T } from "./spoken";
import { stage } from "./stage";
import { S } from "./store";

type G = CanvasRenderingContext2D;
export type Place = "exit" | "forge" | "view" | "food" | "cards" | "wonders";
/** x along the hall, height of the painting, half its width for the finger; who keeps it and how far beside it. */
const PLACES: Array<{ id: Place; art: string; x: number; h: number; hw: number; keeper?: string; kx?: number }> = [
  { id: "exit", art: "pbgate", x: 200, h: 372, hw: 170, keeper: "vigilante", kx: 208 },
  { id: "forge", art: "pbarmory", x: 820, h: 372, hw: 170, keeper: "piedad", kx: 202 },
  { id: "view", art: "pbwindow", x: 1360, h: 300, hw: 175, keeper: "discrecion", kx: 218 },
  { id: "food", art: "pbtable", x: 1910, h: 232, hw: 215, keeper: "caridad", kx: 262 },
  { id: "cards", art: "pbstudy", x: 2480, h: 350, hw: 165, keeper: "prudencia", kx: 196 },
  { id: "wonders", art: "pbwonders", x: 2985, h: 268, hw: 180 },
];
/** What stands between the places. A finger on it: it hops, and one hears its word. */
const THINGS: Array<{ art: string; x: number; y: number; h: number; say?: string }> = [
  { art: "pbbell", x: 520, y: 46, h: 138, say: T.bellG }, { art: "pbcandle", x: 1132, y: 46, h: 196, say: T.candleP }, { art: "pbvase", x: 1690, y: 46, h: 128, say: T.vaseP },
  { art: "pbharp", x: 2278, y: 48, h: 168, say: T.harpP }, { art: "pbcandle", x: 2772, y: 46, h: 196, say: T.candleP }, { art: "pbknight", x: 3230, y: 48, h: 190, say: T.knightP },
];
const WONDERS = [T.rodP, T.slingP, T.jugP, T.trumpetP, T.hammerG];
const LEN = 3350, NEAR = 78, FAR = 236; // the floor he may walk on, measured down from the wall
/** Other pilgrims who rest in this house. */
const GUESTS = [{ n: "abuela", x: 1560, v: 26, y: 205 }, { n: "chico", x: 2150, v: -44, y: 168 }, { n: "fiel", x: 2650, v: 34, y: 226 }];
const LONG = 5.4, SHORT = 2.3; // the way up to the gate: the first time, and later

export class PalaceScene implements Scene {
  px = 400; py = 170; tx = 744; ty = 170; face = 1; walk = 0; t = 0;
  fx = new FX();
  held: (d: Dir) => boolean = () => false;
  frozen = false;
  private way: number; private first: boolean; private at = 0; private lit = 1; private roared = false;
  private cam = NaN; private aim: Place | null = null; private used: Place | null = "exit"; private strike = 0; private guests = GUESTS.map((p) => ({ ...p })); private wonder = 0; private hop: { i: number; t: number } | null = null;
  constructor(private hooks: { open(id: Place): void; say(line: string): void; inside(): void }, to?: Place, first = false) {
    this.first = first; this.way = to ? 0 : first ? LONG : SHORT;
    warmArt(["bg/palgate-p", "bg/palgate-l", "art/pblion", "art/pblionr", "art/pbpost", "bg/palace", ...PLACES.map((p) => `art/${p.art}`), ...THINGS.map((p) => `art/${p.art}`), "art/pbdove"]);
    if (to) { this.lit = 0; this.goTo(to); }
  }
  /** QA: straight into the hall. */
  skip(): void { this.at = this.way; this.lit = 0; this.hooks.inside(); }
  /** Still on the way up to the gate? */
  get arriving(): boolean { return this.at < this.way; }
  goTo(id: Place): void { const s = PLACES.find((q) => q.id === id)!; this.aim = id; this.used = null; this.tx = s.x + (id === "exit" ? 0 : -20); this.ty = NEAR + 8; }
  setFrozen(f: boolean): void { this.frozen = f; }
  /** Glass → hall: how big it is drawn, how wide and high the glass is in units of the hall, and where wall and floor meet. */
  view() { const W0 = stage.r - stage.l, H0 = stage.b - stage.t, k = stage.wide ? 1 : 1.58; return { k, W: W0 / k, H: H0 / k, kerb: (H0 / k) * (stage.wide ? 0.6 : 0.56) }; }
  down(p: Pt): void {
    if (this.arriving) { if (this.first && this.at < 3.1) return; this.at = Math.max(this.at, this.way - 0.55); return; }
    if (this.frozen) return;
    const v = this.view(), x = (p.x - stage.l) / v.k + this.cam, y = (p.y - stage.t) / v.k - v.kerb;
    const i = THINGS.findIndex((q) => Math.abs(q.x - x) < 62 && y > 20 - q.h && y < 62);
    if (i >= 0) { const q = THINGS[i]; this.hop = { i, t: 0 }; sfx(q.art === "pbbell" || q.art === "pbharp" ? "win" : "good"); this.fx.burst(q.x, q.y - q.h * 0.6, "#ffe27a", 14); if (q.say) this.hooks.say(q.say); return; }
    const s = PLACES.find((q) => (Math.abs(q.x - x) < q.hw || (q.kx && Math.abs(q.x + q.kx - x) < 52)) && y > 10 - q.h - 60 && y < 66);
    if (s) { this.goTo(s.id); sfx("pop"); return; }
    this.aim = null; this.tx = clamp(x, 60, LEN - 60); this.ty = clamp(y, NEAR, FAR);
  }
  dir(): void {}
  update(dt: number): void {
    this.t += dt; this.fx.update(dt);
    if (this.arriving) { if (!artPic(stage.wide ? "bg/palgate-l" : "bg/palgate-p") && this.t < 4) return; this.at += dt; walkSound(dt, !this.first || this.at < 1.55 || this.at > 3.1, "stepstone"); if (this.first && !this.roared && this.at > 1.75) { this.roared = true; sfx("roar"); this.hooks.say(T.lionP); } if (!this.arriving) this.hooks.inside(); return; }
    this.lit = Math.max(0, this.lit - dt * 1.5); if (this.hop && (this.hop.t += dt) > 0.6) this.hop = null;
    for (const p of this.guests) { p.x += p.v * dt; if (p.x < 640 || p.x > LEN - 120) p.v = -p.v; }
    if ((this.strike += dt) > 1.3) { this.strike = 0; if (!this.frozen) this.fx.burst(820 - 84, 4, "#ffc14d", 9); }
    if (this.frozen) { this.walk = Math.max(0, this.walk - dt * 6); return; }
    const vx = (this.held("right") ? 1 : 0) - (this.held("left") ? 1 : 0), vy = (this.held("down") ? 1 : 0) - (this.held("up") ? 1 : 0);
    if (vx || vy) { this.aim = null; this.tx = clamp(this.px + vx * 90, 60, LEN - 60); this.ty = clamp(this.py + vy * 90, NEAR, FAR); }
    const dx = this.tx - this.px, dy = this.ty - this.py, d = Math.hypot(dx, dy * 1.4);
    if (d > 5) { const v = Math.min(1, (360 * dt) / d); this.px += dx * v; this.py += dy * v; if (Math.abs(dx) > 4) this.face = dx > 0 ? 1 : -1; this.walk = 1; } else this.walk = Math.max(0, this.walk - dt * 6);
    walkSound(dt, this.walk > 0.9, "stepstone");
    // a place opens when he walks up to it, once; it opens again after he has stepped away
    const at = PLACES.find((q) => Math.abs(q.x - this.px) < 100 && this.py < NEAR + 34);
    if (!at || (this.used && at.id !== this.used)) this.used = null;
    if (at && at.id !== this.used && (this.aim ? this.aim === at.id && d < 14 : !!vy && vy < 0)) { this.used = at.id; this.aim = null; this.tx = this.px; this.ty = this.py; this.touch(at.id); }
  }
  private touch(id: Place): void {
    if (id === "view") { sfx("win"); this.fx.burst(1360, -120, "#ffe9a0", 40); this.fx.burst(1360, -60, "#fff", 22); }
    else if (id === "wonders") { sfx("good"); this.fx.burst(2985, -80, "#ffe27a", 26); this.hooks.say(WONDERS[this.wonder++ % WONDERS.length]); return; }
    else sfx("good");
    this.hooks.open(id);
  }
  draw(g: G): void {
    if (this.arriving) { this.drawWay(g); return; }
    this.drawHall(g);
    if (this.lit > 0) { g.fillStyle = `rgba(255,244,205,${this.lit})`; g.fillRect(stage.l, stage.t, stage.r - stage.l, stage.b - stage.t); }
  }
  private look() { return pilgrimLook(S().gender, S().skin, S().stage, (S().gear ?? {}) as Record<string, number>); }

  // ---------------------------------------------------------------- the way between the lions
  private drawWay(g: G): void {
    const wide = stage.wide, W = stage.r - stage.l, H = stage.b - stage.t, im = artPic(wide ? "bg/palgate-l" : "bg/palgate-p"), a = this.at, left = this.way - a;
    const gy = wide ? 0.7 : 0.574, near = this.first ? 1.55 : 0, stop = this.first ? 3.1 : 0; // he sees them, stands still, and goes on
    g.save(); g.translate(stage.l, stage.t); g.fillStyle = "#3a2352"; g.fillRect(0, 0, W, H); if (!im) { g.restore(); return; }
    const s = Math.max(W / paintedWidth(im), H / im.naturalHeight), iw = paintedWidth(im) * s, ih = im.naturalHeight * s, top = wide ? (H - ih) * 0.6 : (H - ih) / 2, GX = W / 2, GY = top + ih * gy, G0 = GY - ih * 0.045;
    const e = clamp(1 - left / 0.95, 0, 1), z = 1 + a * 0.012 + e * e * 3.4;
    g.save(); g.translate(GX, G0); g.scale(z, z); g.translate(-GX, -G0);
    g.drawImage(im, GX - iw / 2, top, iw, ih);
    // the light in the gate breathes
    { const r = ih * (0.13 + 0.012 * Math.sin(this.t * 3)), q = g.createRadialGradient(GX, G0, 4, GX, G0, r); q.addColorStop(0, "rgba(255,240,180,.85)"); q.addColorStop(1, "rgba(255,210,110,0)"); g.save(); g.globalCompositeOperation = "lighter"; g.fillStyle = q; g.fillRect(GX - r, G0 - r, r * 2, r * 2); g.restore(); }
    // Watchful holds up his lantern beside the gate
    drawCast(g, "vigilante", GX + ih * (wide ? 0.085 : 0.052), GY + ih * 0.012, wide ? 0.5 : 0.52, this.t, { face: -1 });
    const roar = this.first && a > near && a < stop ? Math.sin(((a - near) / (stop - near)) * Math.PI) : 0, LX = wide ? 0.185 * W : 0.315 * W, LY = wide ? H * 0.985 : H * 0.835, LH = wide ? 236 : 268;
    const u = !this.first ? clamp(0.25 + a * 0.42, 0, 1) : a < near ? a * 0.22 : a < stop ? 0.34 : clamp(0.34 + (a - stop) * 0.42, 0, 1);
    const y = LY + (wide ? 4 : H * 0.075) + (GY + 6 - LY - (wide ? 4 : H * 0.075)) * Math.pow(u, 0.78), hs = (wide ? 1.12 : 1.62) + ((wide ? 0.34 : 0.4) - (wide ? 1.12 : 1.62)) * Math.pow(u, 0.7);
    const lion = (dir: 1 | -1) => {
      const x = GX - dir * LX, shake = roar > 0.3 ? Math.sin(this.t * 46) * 2.4 : 0, px = x - dir * LH * (wide ? 0.52 : 0.3), lx = x + dir * roar * 30 + shake, up = roar > 0.12;
      drawArt(g, "pbpost", px, LY - LH * (wide ? 0.03 : 0.2), LH * 0.4, { at: 1, flip: dir < 0 });
      g.fillStyle = "rgba(20,30,20,.3)"; g.beginPath(); g.ellipse(lx, LY - 6, LH * 0.42, LH * 0.05, 0, 0, 6.283); g.fill();
      const h = up ? LH * 0.86 * (1 + 0.03 * roar) : LH * (1 + 0.008 * Math.sin(this.t * 1.9)); drawArt(g, up ? "pblionr" : "pblion", lx, LY, h, { at: 1, flip: dir < 0 });
      // the chain he does not see at once: from the post to the ring of the collar; it goes tight when the lion leaps
      const [aw, ah] = artSize(up ? "pblionr" : "pblion"), w = (h * aw) / ah, X1 = lx + dir * w * (up ? 0.4 : 0.34), Y1 = LY - h * (up ? 0.36 : 0.43), X0 = px, Y0 = LY - LH * (wide ? 0.2 : 0.36), sag = up ? 14 : 62;
      const n = 13; for (let i = 0; i <= n; i++) { const q = i / n, cx = X0 + (X1 - X0) * q, cy = Y0 + (Y1 - Y0) * q + Math.sin(q * Math.PI) * sag; g.beginPath(); g.ellipse(cx, cy, 8.5, i % 2 ? 3.6 : 6.4, Math.atan2(Y1 - Y0, X1 - X0), 0, 6.283); g.lineWidth = 4.6; g.strokeStyle = "#20242e"; g.stroke(); g.lineWidth = 2.2; g.strokeStyle = "#aab2c0"; g.stroke(); }
    };
    lion(1); lion(-1);
    const still = this.first && a > near && a < stop;
    person(g, GX + (still ? Math.sin(this.t * 40) * 1.6 * roar : 0), y, hs, this.look(), this.t, { walk: still ? 0 : 1, face: 1, pose: still ? { view: "rear", f: 8 } : running(this.t * 0.8, "rear") });
    g.restore();
    if (e > 0) { g.fillStyle = `rgba(255,244,205,${e * e})`; g.fillRect(0, 0, W, H); }
    if (a < 0.4) { g.fillStyle = `rgba(30,18,60,${1 - a / 0.4})`; g.fillRect(0, 0, W, H); }
    g.restore();
  }

  // ---------------------------------------------------------------- the great hall
  private drawHall(g: G): void {
    const { k, W, H, kerb } = this.view(), t = this.t, want = clamp(this.px - W / 2 + (stage.wide ? 0 : 55), 0, LEN - W);
    this.cam = Number.isNaN(this.cam) ? want : this.cam + (want - this.cam) * 0.1;
    const cam = this.cam, band = H - kerb;
    g.save(); g.translate(stage.l, stage.t); g.scale(k, k);
    // the arches behind move slower than the floor in front
    g.fillStyle = "#e8d2a4"; g.fillRect(0, 0, W, H);
    const im = artPic("bg/palace");
    if (im) {
      const iw = im.naturalWidth, ih = im.naturalHeight, cut = ih * 0.728, bh = Math.max(kerb * 1.04, 470), s = bh / cut, w = paintedWidth(im) * s, off = -(cam * 0.42) % (w * 2), gw = band * 3.1;
      const lay = (x: number, wd: number, sy: number, sh: number, y: number, h: number, odd: boolean) => { if (x > W || x + wd < 0) return; if (odd) { g.save(); g.translate(x + wd, 0); g.scale(-1, 1); g.drawImage(im, 0, sy, iw, sh, 0, y, wd + 0.5, h); g.restore(); } else g.drawImage(im, 0, sy, iw, sh, x, y, wd + 0.5, h); };
      for (let i = -1; i < 6; i++) lay(off + i * w - w * 0.16, w, 0, cut, kerb - bh, bh, !!(i & 1));
      for (let i = Math.floor(cam / gw); i * gw - cam < W; i++) lay(i * gw - cam, gw, cut, ih - cut, kerb, band, !!(i & 1));
      const f = g.createLinearGradient(0, H - band * 0.6, 0, H); f.addColorStop(0, "rgba(60,30,50,0)"); f.addColorStop(1, "rgba(60,30,50,.2)"); g.fillStyle = f; g.fillRect(0, H - band * 0.6, W, band * 0.6);
    }
    // a blue carpet with a golden hem and woven stars runs along the hall
    { const y0 = kerb + 96, y1 = kerb + 222, m = (y0 + y1) / 2, q = g.createLinearGradient(0, y0, 0, y1); q.addColorStop(0, "#1b2f78"); q.addColorStop(0.5, "#27419c"); q.addColorStop(1, "#1a2c70"); g.fillStyle = q; g.fillRect(0, y0, W, y1 - y0);
      g.fillStyle = "rgba(240,200,96,.5)"; for (let x = -(cam % 150); x < W + 40; x += 150) { g.beginPath(); for (let a = 0; a < 8; a++) { const r = a & 1 ? 6 : 24, w = (a * Math.PI) / 4; g.lineTo(x + Math.cos(w) * r, m + Math.sin(w) * r * 0.55); } g.fill(); g.beginPath(); g.ellipse(x + 75, m, 5, 3, 0, 0, 6.283); g.fill(); }
      g.fillStyle = "#e2b54a"; g.fillRect(0, y0, W, 6); g.fillRect(0, y1 - 7, W, 7); g.fillStyle = "#f4d98a"; g.fillRect(0, y0 + 12, W, 2); g.fillRect(0, y1 - 15, W, 2); g.fillStyle = "rgba(255,240,200,.12)"; g.fillRect(0, y0, W, 26); }
    // slanting light from the windows
    g.save(); g.globalCompositeOperation = "lighter"; for (let i = 0; i < 6; i++) { const x = ((i * 430 - cam * 0.42) % (6 * 430) + 6 * 430) % (6 * 430) - 260, al = 0.1 + 0.05 * Math.sin(t * 0.7 + i * 1.9), q = g.createLinearGradient(x, 0, x + 260, kerb + 60); q.addColorStop(0, `rgba(255,236,180,${al * 1.7})`); q.addColorStop(1, "rgba(255,220,150,0)"); g.fillStyle = q; g.beginPath(); g.moveTo(x, -10); g.lineTo(x + 86, -10); g.lineTo(x + 400, kerb + 90); g.lineTo(x + 190, kerb + 90); g.fill(); } g.restore();
    g.translate(-cam, kerb);
    const can = upgradable(), list: Array<{ y: number; f: () => void }> = [], shade = (x: number, y: number, r: number) => { g.fillStyle = "rgba(50,28,40,.26)"; g.beginPath(); g.ellipse(x, y, r, r * 0.13, 0, 0, 6.283); g.fill(); };
    const mirror = (name: string, x: number, y: number, h: number) => { g.save(); g.beginPath(); g.rect(x - 300, y, 600, 52); g.clip(); g.globalAlpha = 0.2; g.translate(x, y); g.scale(1, -0.62); drawArt(g, name, 0, 0, h, { at: 1 }); g.restore(); }; // polished marble
    const inView = (x: number, r: number) => x + r > cam && x - r < cam + W;
    for (const s of PLACES) {
      const near = Math.abs(s.x - this.px) < 130, y = 40; if (!inView(s.x, 330)) continue;
      list.push({ y, f: () => { mirror(s.art, s.x, y - 3, s.h); shade(s.x, y - 5, s.hw * 1.02); if (near && this.used !== s.id) { const q = g.createRadialGradient(s.x, y, 10, s.x, y, 190); q.addColorStop(0, "rgba(255,240,170,.8)"); q.addColorStop(1, "rgba(255,240,170,0)"); g.save(); g.translate(0, y * 0.75); g.scale(1, 0.25); g.fillStyle = q; g.fillRect(s.x - 200, y - 200, 400, 400); g.restore(); } drawArt(g, s.art, s.x, y, s.h, { at: 1 }); } });
      if (s.keeper) list.push({ y: 60, f: () => drawCast(g, s.keeper!, s.x + s.kx!, 60, 1.04, t + s.x, { face: -1, glad: near ? 0.5 : 0 }) });
    }
    THINGS.forEach((q, i) => { if (!inView(q.x, 130)) return; const j = this.hop?.i === i ? Math.sin((this.hop.t / 0.6) * Math.PI) : 0; list.push({ y: q.y, f: () => { mirror(q.art, q.x, q.y - 3, q.h); shade(q.x, q.y - 4, q.h * 0.3); drawArt(g, q.art, q.x, q.y - j * 22, q.h * (1 + j * 0.06), { at: 1 }); } }); });
    for (const p of this.guests) if (inView(p.x, 90)) list.push({ y: p.y, f: () => drawCast(g, p.n, p.x, p.y, 0.98, t + p.y, { face: p.v > 0 ? 1 : -1, walk: 1 } as never) });
    list.push({ y: this.py, f: () => person(g, this.px, this.py, 1.2, this.look(), t, { walk: this.walk, face: heading(g, this.px, this.py, "palace").face }) });
    list.sort((a, b) => a.y - b.y).forEach((o) => o.f());
    // candle light, glowing coals, dust in the light, a dove under the arches
    g.save(); g.globalCompositeOperation = "lighter";
    const glow = (x: number, y: number, r: number, c: string) => { if (!inView(x, r)) return; const q = g.createRadialGradient(x, y, 3, x, y, r); q.addColorStop(0, c); q.addColorStop(1, "rgba(255,170,60,0)"); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
    for (const q of THINGS) if (q.art === "pbcandle") glow(q.x, q.y - q.h * 0.9, 92 + Math.sin(t * 6 + q.x) * 5, "rgba(255,206,110,.55)");
    glow(820 - 84, 18, 84 + Math.sin(t * 7) * 8, "rgba(255,130,40,.6)"); glow(1360, -130, 190, "rgba(255,230,140,.3)");
    g.fillStyle = "rgba(255,244,200,.75)"; for (let i = 0; i < 26; i++) { const x = cam + ((i * 137.5 + Math.sin(t * 0.4 + i) * 30) % W), y = -((i * 71 + t * 9) % (kerb * 0.8)), r = 1.1 + (i % 3) * 0.7; g.globalAlpha = 0.35 + 0.35 * Math.sin(t * 1.4 + i * 2); g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); } g.restore();
    { const q = (t * 95) % (LEN + 1400) - 300, y = -Math.min(kerb - 60, 330) + Math.sin(t * 1.3) * 26; if (inView(q, 60)) { g.save(); g.translate(q, y); g.scale(1, 0.86 + 0.14 * Math.sin(t * 13)); drawArt(g, "pbdove", 0, 0, 58, { at: 0.5 }); g.restore(); } }
    this.fx.draw(g);
    const bubble = (x: number, y: number, draw: () => void, hot = false) => {
      if (!inView(x, 80)) return; const yy = y + Math.sin(t * 2.4 + x) * 5, r = 45; g.save(); g.translate(x, yy);
      if (hot) { g.fillStyle = `rgba(255,205,60,${0.35 + 0.25 * Math.sin(t * 6)})`; g.beginPath(); g.arc(0, 0, r + 14, 0, 6.283); g.fill(); }
      g.fillStyle = "rgba(20,24,50,.25)"; g.beginPath(); g.arc(0, 5, r + 2, 0, 6.283); g.fill();
      g.fillStyle = "#fffdf5"; g.beginPath(); g.moveTo(-15, r - 8); g.lineTo(0, r + 20); g.lineTo(15, r - 8); g.fill(); g.beginPath(); g.arc(0, 0, r, 0, 6.283); g.fill(); g.lineWidth = 5; g.strokeStyle = hot ? "#ffb703" : "#e3c48a"; g.stroke(); draw();
      if (hot) { g.fillStyle = "#ef4444"; g.beginPath(); g.arc(36, -34, 18, 0, 6.283); g.fill(); txt(g, "!", 36, -33, { size: 27, color: "#fff" }); }
      g.restore();
    };
    // whoever keeps a place offers it: the bubble hangs over the head
    const over = (id: Place): number => { const s = PLACES.find((q) => q.id === id)!; return s.x + (s.kx ?? 0); }, y = -184;
    bubble(over("exit"), y, () => txt(g, "🗺️", 0, 2, { size: 48 }));
    bubble(over("forge"), y, () => { const p = can[Math.floor(t / 1.6) % Math.max(1, can.length)], pic = p && item(`${p}-${tierOf(p) + 1}`); if (pic) g.drawImage(pic, -35, -35, 70, 70); else drawArt(g, "mkhammer", 0, 0, 60); }, can.length > 0);
    bubble(over("view"), y, () => txt(g, "🏔️", 0, 2, { size: 48 }));
    bubble(over("food"), y, () => { const f = FOODS.filter((q) => !inBag(q.id)), o = (f.length ? f : FOODS)[Math.floor(t / 1.6) % (f.length || 3)]; txt(g, o.icon, 0, 2, { size: 48 }); });
    bubble(over("cards"), y, () => txt(g, "🃏", 0, 2, { size: 48 }));
    g.restore();
  }
  /** QA: a tap on the armory, on the glass. */
  solve(): Pt { return this.arriving ? { x: 360, y: 500 } : this.pointOf("forge"); }
  pointOf(id: Place): Pt { const v = this.view(), s = PLACES.find((q) => q.id === id)!; return { x: stage.l + (s.x - this.cam) * v.k, y: stage.t + (v.kerb - 60) * v.k }; }
  thingAt(i: number): Pt { const v = this.view(), q = THINGS[i]; return { x: stage.l + (q.x - this.cam) * v.k, y: stage.t + (v.kerb + q.y - q.h / 2) * v.k }; }
  dbg() { return { x: Math.round(this.px), y: Math.round(this.py), used: this.used, frozen: this.frozen, arriving: this.arriving, at: +this.at.toFixed(2) }; }
}
