/**
 * A walkable village: the pilgrim wanders a small top-down place and TOUCHES things. Each touch makes the
 * object react (mud swallows your boots, the castle shakes, the candle flares), speaks its Spanish name and
 * sentence, and shows both languages. Words found here also feed the word bank the games drill.
 */
import { wordEn } from "./english";
import { DW, sfx, type Dir, type Pt, type Scene } from "./engine";
import { FX, backdrop, card, clamp, emoji, lin, person, pilgrimLook, rng, txt } from "./draw";
import { stage } from "./stage";
import { drawArt, drawBg, drawGround } from "./art";
import { drawCast } from "./cast";
import { DECOR } from "./map";
import { S, commit } from "./store";
import { pictureOf } from "./words";
import type { Fx, VObj, Village } from "./villageData";

export type VHooks = { touch(o: VObj, first: boolean, found: number, total: number): void; complete(): void };

const FX_COL: Record<Fx, string> = {
  sink: "#7a5a3a", splash: "#74c0fc", shake: "#ffd93d", glow: "#fff3a0", pop: "#ff8fa3", spin: "#a29bfe", burst: "#d9c9a8", fire: "#ff922b",
};
const TOP = 330; // the ground begins here (HUD owns the sky above)

export class VillageScene implements Scene {
  px = 218; py = 892; tx = 218; ty = 892; face = 1; walk = 0; t = 0; sink = 0;
  fx = new FX();
  anim: number[];
  touched: Set<string>;
  pending = -1;
  private inPool = false;
  held: (d: Dir) => boolean = () => false;

  // Match the order in the recorded introductions. Object order also
  // determines placement, so moving the objects would change the scene.
  private nextObject() {
    const named: Record<string,string[]> = {
      pantano: ["el barro"], puerta: ["la puerta"], castillo: ["la llave"],
      palacio: ["el escudo","el piano","la biblioteca"], montes: ["el girasol","el cordero","el telescopio"]
    };
    for (const word of named[this.v.id] ?? []) {
      const o = this.v.objs.find(o => o.es === word && !this.touched.has(word));
      if (o) return o;
    }
    return this.v.objs.find(o => !this.touched.has(o.es));
  }
  constructor(public v: Village, private hooks: VHooks) {
    this.touched = new Set(S().villages?.[v.id] ?? []);
    this.anim = v.objs.map(() => -1);
  }
  get total(): number { return this.v.objs.length; }
  get found(): number { return this.v.objs.filter((o) => this.touched.has(o.es)).length; }

  private inMud(): VObj | null {
    for (const o of this.v.objs) {
      if (o.kind !== "mud") continue;
      const dx = (this.px - o.x) / (o.size * 0.85), dy = (this.py - 8 - o.y) / (o.size * 0.42);
      if (dx * dx + dy * dy < 1) return o;
    }
    return null;
  }
  private trigger(i: number): void {
    const o = this.v.objs[i];
    this.anim[i] = 0;
    const first = !this.touched.has(o.es);
    if (first) {
      this.touched.add(o.es);
      const s = S();
      (s.villages ??= {})[this.v.id] = [...this.touched];
      commit();
    }
    this.fx.burst(o.x, o.y - o.size * 0.2, FX_COL[o.fx], 22);
    if (o.fx === "sink") this.sink = 1;
    if (o.fx === "splash") this.fx.burst(o.x, o.y, "#bfe6ff", 14);
    sfx(o.fx === "sink" ? "bad" : o.fx === "glow" || o.fx === "fire" ? "good" : "pop");
    this.hooks.touch(o, first, this.found, this.total);
    if (first && this.found === this.total) this.hooks.complete();
  }
  down(p: Pt): void {
    let best = -1, bd = 1e9;
    this.v.objs.forEach((o, i) => {
      const d = Math.hypot(p.x - o.x, p.y - o.y);
      if (d < o.size * 0.62 && d < bd) { best = i; bd = d; }
    });
    this.pending = best;
    if (best >= 0) {
      const o = this.v.objs[best];
      this.tx = o.kind === "mud" ? o.x : o.x + (o.x > 460 ? -100 : 100);
      this.ty = o.kind === "mud" ? o.y + 58 : Math.min(890, o.y + o.size * 0.5 + 8);
      this.trigger(best);
    } else { this.tx = clamp(p.x, 40, 680); this.ty = clamp(p.y, TOP, 960); }
  }
  dir(): void {}
  update(dt: number): void {
    this.t += dt;
    this.fx.update(dt);
    let vx = 0, vy = 0;
    if (this.held("left")) vx -= 1;
    if (this.held("right")) vx += 1;
    if (this.held("up")) vy -= 1;
    if (this.held("down")) vy += 1;
    if (vx || vy) { this.tx = clamp(this.px + vx * 80, 40, 680); this.ty = clamp(this.py + vy * 80, TOP, 960); this.pending = -1; }
    const mud = this.inMud();
    const speed = mud ? 120 : 280;
    const dx = this.tx - this.px, dy = this.ty - this.py, d = Math.hypot(dx, dy);
    if (d > 4) {
      const v = Math.min(d, speed * dt);
      this.px += (dx / d) * v; this.py += (dy / d) * v;
      if (Math.abs(dx) > 3) this.face = dx > 0 ? 1 : -1;
      this.walk = 1;
    } else this.walk = Math.max(0, this.walk - dt * 6);
    this.sink += ((mud ? 0.75 : 0) - this.sink) * Math.min(1, dt * 5);
    if (mud && !this.inPool && this.pending < 0) this.trigger(this.v.objs.indexOf(mud));
    this.inPool = !!mud;
    if (this.pending >= 0 && d < 14) this.pending = -1;
    this.anim = this.anim.map((a) => (a >= 0 ? (a > 1.4 ? -1 : a + dt) : -1));
  }

  private drawObj(g: CanvasRenderingContext2D, o: VObj, i: number): void {
    const a = this.anim[i], k = a >= 0 ? clamp(a / 1.2, 0, 1) : 1, live = a >= 0 && a < 1.2;
    const seen = this.touched.has(o.es);
    const bob = Math.sin(this.t * 2 + i) * 3;
    if (o.kind === "mud") return this.drawMud(g, o, live ? a : -1);
    if (o.kind === "fog") return this.drawFog(g, o, live ? a : -1, seen);
    g.save();
    // soft shadow
    g.fillStyle = "rgba(0,0,0,.22)"; g.beginPath(); g.ellipse(o.x, o.y + o.size * 0.42, o.size * 0.42, o.size * 0.1, 0, 0, 6.283); g.fill();
    if (!seen) {
      const pulse = 0.5 + 0.5 * Math.sin(this.t * 4 + i);
      g.strokeStyle = `rgba(255,224,102,${0.25 + 0.18 * pulse})`; g.lineWidth = 6; g.beginPath(); g.arc(o.x, o.y, o.size * (0.62 + 0.04 * pulse), 0, 6.283); g.stroke();
    }
    if (live && (o.fx === "glow" || o.fx === "fire")) {
      const gr = g.createRadialGradient(o.x, o.y, 4, o.x, o.y, o.size * (0.9 + 0.2 * Math.sin(a * 14)));
      gr.addColorStop(0, o.fx === "fire" ? "rgba(255,170,60,.65)" : "rgba(255,244,170,.7)"); gr.addColorStop(1, "rgba(255,244,170,0)");
      g.fillStyle = gr; g.beginPath(); g.arc(o.x, o.y, o.size * 1.1, 0, 6.283); g.fill();
    }
    g.translate(o.x, o.y + bob);
    if (live) {
      const f = 1 - k;
      if (o.fx === "shake" || o.fx === "sink") g.rotate(Math.sin(a * 40) * 0.14 * f);
      if (o.fx === "pop" || o.fx === "splash") g.translate(0, -Math.abs(Math.sin(a * 7)) * 46 * f);
      if (o.fx === "spin") g.scale(Math.cos(a * 11), 1);
      if (o.fx === "fire") g.scale(1 + Math.sin(a * 30) * 0.06 * f, 1 + Math.sin(a * 24) * 0.1 * f);
      if (o.fx === "burst") g.scale(1 + 0.18 * Math.sin(k * Math.PI), 1 + 0.18 * Math.sin(k * Math.PI));
    }
    if (o.kind === "dust") { if (!drawArt(g, "dustpile", 0, 0, o.size)) this.drawDust(g, o); }
    else if (o.kind === "cell") { if (!drawArt(g, "celldoor", 0, 0, o.size)) this.drawCell(g, o); }
    else if (o.kind === "giant") drawCast(g, "gigante", 0, o.size * 0.5, 1, this.t, { tall: o.size * 1.25, face: -1, shadow: false });
    else emoji(g, pictureOf(o.es, o.emoji), 0, 0, o.size * 0.98);
    g.restore();
    if (seen) this.label(g, o);
  }
  private label(g: CanvasRenderingContext2D, o: VObj): void {
    const en = wordEn();
    g.font = "800 22px sans-serif";
    const w = Math.max(g.measureText(o.es).width, en ? g.measureText(o.en).width * 0.8 : 0) + 28;
    const y = o.y + o.size * 0.62;
    card(g, o.x - w / 2, y - 18, w, en ? 52 : 34, { fill: "rgba(255,255,255,.95)", fill2: "rgba(235,242,255,.95)", r: 16, shadow: 4 });
    txt(g, o.es, o.x, y, { size: 22, color: "#25305a" });
    if (en) txt(g, o.en, o.x, y + 24, { size: 16, color: "#6b7596", weight: 600 });
  }
  private drawMud(g: CanvasRenderingContext2D, o: VObj, a: number): void {
    const rx = o.size * 0.85, ry = o.size * 0.42;
    g.save(); g.translate(o.x, o.y);
    g.fillStyle = "rgba(30,18,8,.35)"; g.beginPath(); g.ellipse(0, 10, rx * 1.06, ry * 1.12, 0, 0, 6.283); g.fill();
    g.fillStyle = lin(g, 0, -ry, 0, ry, [[0, "#7a5632"], [1, "#4a3018"]]); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 6.283); g.fill();
    drawArt(g, "mudpool", 0, 0, rx * 2.16, { wide: true });
    g.fillStyle = "rgba(255,255,255,.06)"; g.beginPath(); g.ellipse(-rx * 0.25, -ry * 0.35, rx * 0.4, ry * 0.18, -0.2, 0, 6.283); g.fill();
    for (let i = 0; i < 6; i++) { // bubbles plop up
      const ph = (this.t * 0.8 + i * 0.37) % 1, bx = Math.sin(i * 2.3) * rx * 0.6, by = Math.cos(i * 1.7) * ry * 0.55;
      g.strokeStyle = `rgba(210,170,120,${0.7 * (1 - ph)})`; g.lineWidth = 3; g.beginPath(); g.arc(bx, by, 4 + ph * 12, 0, 6.283); g.stroke();
    }
    if (a >= 0) for (let r = 0; r < 3; r++) { const q = clamp(a * 1.3 - r * 0.25, 0, 1); g.strokeStyle = `rgba(230,200,150,${0.8 * (1 - q)})`; g.lineWidth = 5; g.beginPath(); g.ellipse(0, 0, rx * (0.3 + q * 0.7), ry * (0.3 + q * 0.7), 0, 0, 6.283); g.stroke(); }
    g.restore();
    if (this.touched.has(o.es)) this.label(g, { ...o, y: o.y + ry * 0.9 - o.size * 0.62 + 8 });
    else { g.strokeStyle = `rgba(255,224,102,${0.4 + 0.3 * Math.sin(this.t * 4)})`; g.lineWidth = 6; g.setLineDash([14, 12]); g.beginPath(); g.ellipse(o.x, o.y, rx * 1.08, ry * 1.12, 0, 0, 6.283); g.stroke(); g.setLineDash([]); }
  }
  private drawFog(g: CanvasRenderingContext2D, o: VObj, a: number, seen: boolean): void {
    g.save();
    for (let i = 0; i < 6; i++) {
      const dx = Math.sin(this.t * 0.5 + i * 1.7) * 40 + (i - 2.5) * 36, dy = Math.cos(this.t * 0.4 + i) * 12 + (i % 2) * 22 - 10;
      g.fillStyle = `rgba(225,232,240,${a >= 0 ? 0.8 : 0.55})`; g.beginPath(); g.ellipse(o.x + dx, o.y + dy, 62, 34, 0, 0, 6.283); g.fill();
    }
    if (!seen) { g.strokeStyle = `rgba(255,224,102,${0.4 + 0.3 * Math.sin(this.t * 4)})`; g.lineWidth = 6; g.beginPath(); g.ellipse(o.x, o.y, 140, 62, 0, 0, 6.283); g.stroke(); }
    g.restore();
    if (seen) this.label(g, { ...o, y: o.y + 24 - o.size * 0.62 + 36 });
  }
  private drawDust(g: CanvasRenderingContext2D, o: VObj): void {
    const r = rng(7);
    for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(150,130,105,${0.35 + r() * 0.35})`; g.beginPath(); g.arc((r() - 0.5) * o.size * 0.9, (r() - 0.3) * o.size * 0.4, 8 + r() * 18, 0, 6.283); g.fill(); }
  }
  private drawCell(g: CanvasRenderingContext2D, o: VObj): void {
    const w = o.size * 0.8, h = o.size * 0.95;
    g.fillStyle = "#2c2c3a"; g.fillRect(-w / 2, -h / 2, w, h);
    g.fillStyle = "#14141e"; g.fillRect(-w / 2 + 8, -h / 2 + 8, w - 16, h - 16);
    g.strokeStyle = "#9aa0b4"; g.lineWidth = 7;
    for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * w * 0.18, -h / 2 + 4); g.lineTo(i * w * 0.18, h / 2 - 4); g.stroke(); }
    g.beginPath(); g.moveTo(-w / 2, -h * 0.1); g.lineTo(w / 2, -h * 0.1); g.stroke();
  }

  aside = 205; // the word card stands on the right
  /** Keep all three rows in reach, including the one named by the introduction. */
  top(h: number): number {
    if (h >= 1000) return (1000 - h) * 0.8;
    return Math.max(this.py + 24 - h, Math.min(278, 918 - h));
  }
  draw(g: CanvasRenderingContext2D): void {
    const v = this.v;
    const L = stage.l, W = stage.r - L, H = stage.b - stage.t;
    g.save(); g.translate(L, stage.t); backdrop(g, W, Math.max(H, 1000), v.pal, this.t); g.restore();
    const far = TOP - 60; // the painted land stands behind, the painted ground lies in front, seen a little from above
    const painted = drawBg(g, v.pal, L, stage.t, W, far - stage.t + 70) && drawGround(g, v.pal, L, far, W, stage.b - far, { squash: 0.62, oy: far });
    if (painted) { g.globalAlpha = 0.3; g.fillStyle = v.ground[0]; g.fillRect(L, far, W, stage.b - far); g.globalAlpha = 1; g.fillStyle = lin(g, 0, far, 0, far + 90, [[0, "rgba(255,255,255,.28)"], [1, "rgba(255,255,255,0)"]]); g.fillRect(L, far, W, 90); }
    else { g.fillStyle = lin(g, 0, TOP - 20, 0, stage.b, [[0, v.ground[0]], [1, v.ground[1]]]); g.fillRect(L, TOP - 20, W, stage.b); g.fillStyle = "rgba(0,0,0,.18)"; g.fillRect(L, TOP - 22, W, 4); }
    // trees, banners, crystals... stand in a row at the back, where nothing is touched
    const dec = DECOR[v.pal] ?? DECOR.meadow, r = rng(v.id.length * 31 + 7), row: Array<{ x: number; y: number; e: string; h: number; f: boolean }> = [];
    for (let k = 0, x = L - 20; x < L + W + 60; k++, x += 86 + r() * 46) { const [e, h] = dec[Math.floor(r() * dec.length)]; row.push({ x, y: far + 16 + r() * 30, e, h: h * 0.82, f: r() < 0.5 }); }
    row.sort((a, b) => a.y - b.y).forEach((d) => { g.fillStyle = "rgba(10,20,20,.2)"; g.beginPath(); g.ellipse(d.x, d.y - 2, d.h * 0.34, d.h * 0.08, 0, 0, 6.283); g.fill(); drawArt(g, d.e, d.x, d.y, d.h, { at: 1, flip: d.f }); });
    // mud first (it lies on the ground), then everything depth-sorted
    for (const [i, o] of v.objs.entries()) if (o.kind === "mud" || o.kind === "fog") this.drawObj(g, o, i);
    type Th = { y: number; f: () => void };
    const th: Th[] = [];
    v.objs.forEach((o, i) => { if (o.kind !== "mud" && o.kind !== "fog") th.push({ y: o.y, f: () => this.drawObj(g, o, i) }); });
    const me = pilgrimLook(S().gender, S().skin, S().stage, (S().gear ?? {}) as Record<string, number>);
    th.push({
      y: this.py,
      f: () => {
        g.save();
        if (this.sink > 0.02) { g.beginPath(); g.rect(0, this.py - 400, DW, 400 + 6 - this.sink * 44); g.clip(); }
        person(g, this.px, this.py, 0.78, me, this.t, { walk: this.walk, face: this.face });
        g.restore();
        if (this.sink > 0.05) { g.fillStyle = "rgba(90,60,30,.85)"; g.beginPath(); g.ellipse(this.px, this.py + 4 - this.sink * 36, 36, 12, 0, 0, 6.283); g.fill(); }
      },
    });
    th.sort((a, b) => a.y - b.y).forEach((o) => o.f());
    const hint = this.nextObject();
    if (hint) {
      const pulse = Math.sin(this.t * 4), r = Math.min(69, hint.size * 0.57) + pulse * 5;
      g.save();
      g.translate(hint.x, hint.y);
      g.shadowColor = "#ffb000"; g.shadowBlur = 14;
      g.strokeStyle = "#ffef83"; g.lineWidth = 8;
      g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
      drawArt(g, "star", r * 0.74, -r * 0.7, 48 + 6 * pulse);
      g.restore();
    }
    this.fx.draw(g);
    const vg = g.createRadialGradient(L + W / 2, stage.t + H / 2, Math.max(W, H) * 0.38, L + W / 2, stage.t + H / 2, Math.max(W, H) * 0.78);
    vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(10,10,30,.3)");
    g.fillStyle = vg; g.fillRect(L, stage.t, W, H);
  }
  /** QA: the next untouched thing (a click point). */
  solve(): Pt | void {
    const next = this.nextObject(), i = next ? this.v.objs.indexOf(next) : -1;
    if (i >= 0 && this.pending < 0 && Math.hypot(this.tx - this.px, this.ty - this.py) < 14) return { x: this.v.objs[i].x, y: this.v.objs[i].y };
  }
  dbg() { return { found: this.found, total: this.total, sink: +this.sink.toFixed(2) }; }
}
