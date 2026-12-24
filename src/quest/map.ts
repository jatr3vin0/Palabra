/**
 * THE JOURNEY MAP: one winding road through all 41 stations (data/stations.json), bottom → top. Drag to scroll, tap a reached station to open its
 * card, tap the gate between two stations to run the stretch that opens the next one. The pilgrim stands at the furthest station reached.
 * Stations ahead are fogged. Each station shows a progress ring (words learned) and its best stars.
 */
import { clamp, cloud, emoji, hills, lerp, lin, PAL, person, pilgrimLook, rng, rr, txt } from "./draw";
import { DW, type Pt, type Scene } from "./engine";
import { STATIONS, STATION_COUNT } from "./stations";
import { stage } from "./stage";
import { S, canTravelOn, stationProgress } from "./store";

export const STEP = 290;
export const MAP_H = STATION_COUNT * STEP + 560;
export const nodeY = (i: number) => MAP_H - 340 - i * STEP;
export const pathX = (y: number) => 360 + Math.sin((MAP_H - y) / STEP * 1.15) * 170;
export const nodeX = (i: number) => pathX(nodeY(i));
export const gateY = (k: number) => (nodeY(k) + nodeY(k + 1)) / 2;

/** How much of the road the glass shows, along it: upright the road climbs the screen, sideways it runs from left to right. */
const reach = () => (stage.wide ? stage.r - stage.l : stage.b);

export type MapHooks = { station(i: number): void; road(k: number): void; locked(i: number): void };

const mix = (a: string, b: string, t: number): string => {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const c = (s: number) => Math.round(lerp((pa >> s) & 255, (pb >> s) & 255, t));
  return `rgb(${c(16)},${c(8)},${c(0)})`;
};
const DECOR: Record<string, string[]> = {
  meadow: ["🌳", "🌼", "🌿", "🪨"], water: ["🪷", "🌿", "🐸", "🪨"], desert: ["🌵", "🪨", "🏜️"], castle: ["🏰", "🗡️", "🪨"],
  cave: ["🪨", "🕯️", "🦇"], night: ["🌲", "🌙", "🦉"], snow: ["❄️", "🌲", "⛄"], sunset: ["🔥", "🏚️", "🌇"],
};

export class MapScene implements Scene {
  cam = 0;
  t = 0;
  frozen = false;
  /** furthest station reached / station the pilgrim stands at */
  route = 0;
  at = 0;
  private drag: { y: number; cam: number; moved: boolean } | null = null;
  private stick = 0; // joystick: -1 walks the pilgrim up the road … 1 back down
  /** the pilgrim's free position along the road, in stations (float) while the joystick walks him */
  private u = 0;
  private walking = false;
  private snapTo = -1;
  private prog: Array<[number, number]> = [];
  private progT = -9;
  private travel: { from: number; to: number; t: number; done: () => void } | null = null;
  private shake: { i: number; t: number } | null = null;
  look = () => pilgrimLook(S().gender, S().skin, S().stage, (S().gear ?? {}) as Record<string, number>);
  constructor(public hooks: MapHooks, route: number, at?: number) {
    this.setRoute(route, at ?? route);
    this.u = this.at;
  }
  private seen = 0;
  private aim(wy: number): number { return clamp(wy - reach() * 0.62, 0, MAP_H - reach()); }
  /** A point of the road (wy) on the glass; `off` = that far beside the road. */
  private spot(wy: number, off = 0): Pt {
    const along = wy - this.cam, sway = pathX(wy) - 360 + off;
    return stage.wide ? { x: stage.r - along, y: stage.b * 0.5 + sway * 0.68 } : { x: 360 + sway, y: along };
  }
  setFrozen(f: boolean): void { this.frozen = f; this.drag = null; this.stick = 0; this.walking = false; this.snapTo = -1; }
  /** The on-screen joystick scrolls the road (vertical axis, analog). */
  setStick(vy: number): void { this.stick = Math.abs(vy) < 0.15 ? 0 : vy; }
  setRoute(r: number, at?: number): void {
    this.route = clamp(r, 0, STATION_COUNT - 1);
    this.at = clamp(at ?? this.route, 0, this.route);
    this.u = this.at;
    this.refresh();
  }
  refresh(): void { this.prog = STATIONS.map((_, i) => { const p = stationProgress(i); return [p.learned, p.total] as [number, number]; }); this.progT = this.t; }
  centerOn(i: number): void { this.cam = this.aim(nodeY(i)); }
  /** Walk the pilgrim along the road from station `from` to `to`, then call done. */
  travelTo(to: number, done: () => void): void { this.walking = false; this.snapTo = -1; this.travel = { from: Math.round(this.u), to, t: 0, done }; }
  stationAt(p: Pt): number {
    for (let i = 0; i < STATION_COUNT; i++) { const q = this.spot(nodeY(i)); if (Math.hypot(q.x - p.x, q.y - p.y) < 78) return i; }
    return -1;
  }
  gateAt(p: Pt): number {
    for (let k = 0; k < STATION_COUNT - 1; k++) { const q = this.spot(gateY(k)); if (Math.hypot(q.x - p.x, q.y - p.y) < 58) return k; }
    return -1;
  }
  down(p: Pt): void { if (!this.frozen) this.drag = { y: stage.wide ? -p.x : p.y, cam: this.cam, moved: false }; }
  move(p: Pt): void {
    const d = this.drag; if (!d || this.frozen) return;
    const by = (stage.wide ? -p.x : p.y) - d.y;
    if (Math.abs(by) > 12) d.moved = true;
    if (d.moved) this.cam = clamp(d.cam - by, 0, MAP_H - reach());
  }
  up(p: Pt): void {
    const d = this.drag; this.drag = null;
    if (!d || d.moved || this.frozen || this.travel) return;
    const g = this.gateAt(p); if (g >= 0) { if (g <= this.route) this.hooks.road(g); else this.hooks.locked(g + 1); return; }
    const i = this.stationAt(p);
    if (i < 0) return;
    if (i > this.route) { this.shake = { i, t: 0 }; this.hooks.locked(i); return; }
    // the pilgrim walks to the station you tapped, then it opens
    if (Math.abs(this.u - i) < 0.05) { this.at = i; this.hooks.station(i); }
    else this.travelTo(i, () => { this.at = i; this.u = i; this.hooks.station(i); });
  }
  update(dt: number): void {
    this.t += dt;
    if (this.seen !== reach()) { this.seen = reach(); this.cam = this.aim(nodeY(this.u)); } // first look, or the phone was turned
    if (this.t - this.progT > 1) this.refresh();
    if (!this.frozen && !this.travel) {
      if (this.stick) { // joystick: the pilgrim himself walks up / down the road, the camera follows
        this.u = clamp(this.u - this.stick * 1.5 * dt, 0, this.route); this.walking = true; this.snapTo = -1;
        this.cam += (this.aim(nodeY(this.u)) - this.cam) * Math.min(1, dt * 6);
      } else if (this.walking) { // let go: settle on the nearest station, then open it
        if (this.snapTo < 0) this.snapTo = clamp(Math.round(this.u), 0, this.route);
        const d = this.snapTo - this.u, st = Math.sign(d) * Math.min(Math.abs(d), 2.2 * dt);
        this.u += st; this.cam += (this.aim(nodeY(this.u)) - this.cam) * Math.min(1, dt * 6);
        if (Math.abs(this.snapTo - this.u) < 0.01) { const i = this.snapTo; this.u = i; this.at = i; this.walking = false; this.snapTo = -1; this.hooks.station(i); }
      }
    }
    if (this.shake) { this.shake.t += dt; if (this.shake.t > 0.5) this.shake = null; }
    const tr = this.travel;
    if (tr) {
      tr.t += dt / Math.min(3, 0.7 + 0.45 * Math.abs(tr.to - tr.from));
      this.cam += (this.aim(lerp(nodeY(tr.from), nodeY(tr.to), clamp(tr.t, 0, 1))) - this.cam) * Math.min(1, dt * 4);
      if (tr.t >= 1) { this.at = tr.to; this.u = tr.to; this.travel = null; tr.done(); }
    }
  }
  private pilgrimPos(): { x: number; y: number; walk: number } {
    const tr = this.travel; // beside the station, not on it
    if (tr) { const u = clamp(tr.t, 0, 1), p = this.spot(lerp(nodeY(tr.from), nodeY(tr.to), u)); return { x: p.x - 120 * Math.max(0, 1 - Math.min(u, 1 - u) * 6), y: p.y + 40, walk: 1 }; }
    if (this.walking) { const f = Math.floor(this.u), c = Math.min(STATION_COUNT - 1, f + 1), p = this.spot(lerp(nodeY(f), nodeY(c), this.u - f)); return { x: p.x - 120, y: p.y + 40, walk: 1 }; }
    const p = this.spot(nodeY(this.at)); return { x: p.x - 120, y: p.y + 40, walk: 0 };
  }
  draw(g: CanvasRenderingContext2D): void {
    const H = stage.b, L = stage.l, R = stage.r, W = R - L, V = reach(), wide = stage.wide;
    const cy = this.cam + V / 2;
    // sky / ground blended between the neighbouring stations' palettes
    const f = clamp((MAP_H - 340 - cy) / STEP, 0, STATION_COUNT - 1), i0 = Math.floor(f), i1 = Math.min(STATION_COUNT - 1, i0 + 1), w = f - i0;
    const A = PAL[STATIONS[i0].pal], B = PAL[STATIONS[i1].pal];
    g.fillStyle = lin(g, 0, 0, 0, H, [[0, mix(A.top, B.top, w)], [0.55, mix(A.mid, B.mid, w)], [1, mix(A.bot, B.bot, w)]]);
    g.fillRect(L, 0, W, H);
    g.save(); g.translate(L, 0);
    cloud(g, ((this.t * 9) % (W + 300)) - 100, 150, 1, 0.8);
    // sideways the hills pass by as you travel; upright they only sway a little
    hills(g, W, H * (wide ? 0.34 : 0.5) - (wide ? 0 : this.cam * 0.04 % 80), 36, mix(A.h1, B.h1, w), 3, -this.cam * 0.2);
    hills(g, W, H * (wide ? 0.44 : 0.63) - (wide ? 0 : this.cam * 0.07 % 80), 46, mix(A.h2, B.h2, w), 8, -this.cam * 0.35);
    g.restore();
    g.fillStyle = lin(g, 0, H * 0.38, 0, H, [[0, mix(A.h2, B.h2, w)], [1, mix(A.ground, B.ground, w)]]);
    g.fillRect(L, H * (wide ? 0.5 : 0.56), W, H * 0.5);
    // road: solid up to the furthest station reached, faded and dashed beyond
    const y0 = this.cam - 80, y1 = this.cam + V + 80, ry = nodeY(this.route);
    const trace = (lo: number, hi: number) => { g.beginPath(); for (let y = lo; y <= hi; y += 14) { const p = this.spot(y); if (y === lo) g.moveTo(p.x, p.y); else g.lineTo(p.x, p.y); } g.stroke(); };
    const strokeRoad = (lo: number, hi: number, alpha: number, dashed: boolean) => {
      if (hi < lo) return;
      g.save(); g.globalAlpha = alpha; g.lineCap = "round"; g.lineJoin = "round";
      for (const [wd, col] of [[112, "rgba(80,55,20,.35)"], [96, "#d9bd82"], [82, "#f1dfb0"]] as const) { g.strokeStyle = col; g.lineWidth = wd; trace(lo, hi); }
      if (dashed) { g.strokeStyle = "rgba(120,80,30,.5)"; g.lineWidth = 4; g.setLineDash([14, 16]); trace(lo, hi); }
      g.restore();
    };
    strokeRoad(Math.max(y0, ry), y1, 1, false);
    strokeRoad(y0, Math.min(y1, ry), 0.4, true);
    // scenery + gates + stations, back (top of screen) to front
    for (let i = STATION_COUNT - 1; i >= 0; i--) {
      const ny = nodeY(i), sy = ny - this.cam;
      if (sy < -200 || sy > V + 260) continue;
      const st = STATIONS[i], r = rng(i * 77 + 5), dec = DECOR[st.pal] ?? DECOR.meadow;
      for (let k = 0; k < 5; k++) { const side = k % 2 ? 1 : -1, dy = (r() - 0.5) * STEP * 0.9, e = dec[Math.floor(r() * dec.length)], p = this.spot(ny + dy, side * (150 + r() * 130)); emoji(g, e, p.x, p.y, 36 + r() * 24, false); }
      this.drawStation(g, i);
      if (i < STATION_COUNT - 1) this.drawGate(g, i);
    }
    // the pilgrim
    const p = this.pilgrimPos();
    person(g, p.x, p.y, 1.0, this.look(), this.t, { walk: p.walk, face: 1, glow: !this.travel });
    // fog over the stations not reached yet
    const fogY = Math.min(nodeY(this.route + 1) - this.cam + 150, V);
    if (fogY > 0) {
      const fog: Array<[number, string]> = [[0, "rgba(14,20,52,.82)"], [0.8, "rgba(20,28,70,.62)"], [1, wide ? "rgba(30,40,90,0)" : "rgba(30,40,90,.2)"]];
      if (wide) { g.fillStyle = lin(g, R, 0, R - fogY, 0, fog); g.fillRect(R - fogY, 0, fogY, H); } else { g.fillStyle = lin(g, 0, 0, 0, fogY, fog); g.fillRect(L, 0, W, fogY); }
    }
    const big = Math.max(W, H), v = g.createRadialGradient(DW / 2, H / 2, big * 0.38, DW / 2, H / 2, big * 0.76); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(10,20,50,.25)");
    g.fillStyle = v; g.fillRect(L, 0, W, H);
  }
  private drawGate(g: CanvasRenderingContext2D, k: number): void {
    const gy = gateY(k), { x, y: sy } = this.spot(gy);
    if (gy - this.cam < -60 || gy - this.cam > reach() + 60) return;
    const cleared = k < this.route, open = k === this.route, ready = open && canTravelOn(k);
    g.save(); g.translate(x, sy);
    if (cleared) { g.fillStyle = "rgba(255,255,255,.75)"; g.beginPath(); g.arc(0, 0, 20, 0, 6.283); g.fill(); txt(g, "✔", 0, 1, { size: 22, color: "#2fa04a" }); }
    else {
      const pulse = ready ? 1 + Math.sin(this.t * 5) * 0.08 : 1; g.scale(pulse, pulse);
      g.fillStyle = ready ? "#7ee2a8" : "rgba(60,60,80,.75)"; g.strokeStyle = "#fff"; g.lineWidth = 4;
      g.beginPath(); g.arc(0, 0, 36, 0, 6.283); g.fill(); g.stroke();
      emoji(g, ready ? "🏃" : "🔒", 0, 2, 34);
    }
    g.restore();
  }
  private drawStation(g: CanvasRenderingContext2D, i: number): void {
    const { x, y: sy } = this.spot(nodeY(i));
    const st = STATIONS[i], reached = i <= this.route, cur = i === this.route;
    const P = PAL[st.pal], sh = this.shake?.i === i ? Math.sin(this.shake.t * 50) * 8 * (1 - this.shake.t * 2) : 0;
    g.save(); g.translate(x + sh, sy);
    if (cur) { const k = 1 + Math.sin(this.t * 3) * 0.06; const gr = g.createRadialGradient(0, 0, 40, 0, 0, 120 * k); gr.addColorStop(0, "rgba(255,230,120,.75)"); gr.addColorStop(1, "rgba(255,230,120,0)"); g.fillStyle = gr; g.fillRect(-140, -140, 280, 280); }
    g.fillStyle = "rgba(0,0,0,.28)"; g.beginPath(); g.ellipse(0, 54, 62, 16, 0, 0, 6.283); g.fill();
    // plate in the station's own landscape colours
    g.fillStyle = reached ? lin(g, 0, -58, 0, 58, [[0, P.top], [0.55, P.mid], [1, P.ground]]) : "#6f7490"; g.beginPath(); g.arc(0, 0, 58, 0, 6.283); g.fill();
    g.lineWidth = 7; g.strokeStyle = cur ? "#ffd93d" : reached ? "#fff" : "#4a4f68"; g.stroke();
    // progress ring (words learned in this station)
    const [l, tot] = this.prog[i] ?? [0, 1];
    if (reached && tot > 0) { g.lineWidth = 8; g.strokeStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.arc(0, 0, 68, 0, 6.283); g.stroke(); g.strokeStyle = l >= tot ? "#5be3a0" : "#ffd93d"; g.beginPath(); g.arc(0, 0, 68, -Math.PI / 2, -Math.PI / 2 + (l / tot) * 6.283); g.stroke(); }
    emoji(g, reached ? st.icon : "❔", 0, 2, 64, !reached);
    if (!reached) { g.fillStyle = "rgba(20,24,50,.55)"; g.beginPath(); g.arc(0, 0, 58, 0, 6.283); g.fill(); emoji(g, "🔒", 0, 0, 38); }
    // name plate
    let fs = 21; g.font = `800 ${fs}px sans-serif`; const maxW = 330;
    const wd = g.measureText(st.es).width; if (wd > maxW - 30) { fs = Math.max(14, Math.floor(fs * (maxW - 30) / wd)); }
    g.font = `800 ${fs}px sans-serif`; const w = Math.min(maxW, g.measureText(st.es).width + 30);
    rr(g, -w / 2, 76, w, 34, 17); g.fillStyle = reached ? "rgba(255,255,255,.95)" : "rgba(210,215,235,.8)"; g.fill();
    txt(g, st.es, 0, 94, { size: fs, color: reached ? "#25305a" : "#5a6080" });
    const stars = S().cleared?.[st.id] ?? 0;
    if (reached) txt(g, `${i + 1}`, -52, -52, { size: 20, color: "#fff", stroke: "rgba(25,35,80,.9)", sw: 5 });
    if (stars > 0) txt(g, "★".repeat(stars), 0, 126, { size: 20, color: "#ffc41a", stroke: "#fff", sw: 4 });
    g.restore();
  }
  solve(): (Pt & { to?: Pt }) | void {
    // QA: the station the pilgrim is on, as a screen point
    this.centerOn(this.route);
    return this.spot(nodeY(this.route));
  }
  dbg(): unknown { return { route: this.route, at: this.at, cam: Math.round(this.cam), travelling: !!this.travel, stations: STATION_COUNT }; }
}
