/**
 * THE JOURNEY MAP: one winding road through all 41 stations (data/stations.json), bottom → top. Drag to scroll, tap a reached station to open its
 * card, tap the medal between two stations to run the road that opens the next one. The pilgrim stands at the furthest station reached.
 * It is read without a word (owner, 26 Dec): three lamps under a place = the three games to win there; the medal on every road = green boot (run it, or run it again) or lock (not yet);
 * a bouncing arrow over the one thing that is next; what is not reached is dim and fogged. The Palace Beautiful stands beside the place he has reached.
 */
import { drawArt, drawGround } from "./art";
import { drawCast } from "./cast";
import { clamp, lerp, lin, PAL, person, pilgrimLook, rng, rr, txt } from "./draw";
import { DW, type Pt, type Scene } from "./engine";
import { sound } from "./sound";
import { heading } from "./hero";
import { STATIONS, STATION_COUNT } from "./stations";
import { stage } from "./stage";
import { S, canTravelOn, stationProgress } from "./store";
import { nextStep, winsAt } from "./loop";
import { upgradable } from "./armor";

export const PALACE_STOP = STATIONS.findIndex(s => s.id === "palacio");
const smooth = (n: number) => { const a = clamp(n, 0, 1); return a * a * (3 - 2 * a); };
export const STEP = 412;
export const MAP_H = STATION_COUNT * STEP + 560;
export const nodeY = (i: number) => MAP_H - 340 - i * STEP;
export const pathX = (y: number) => 360 + Math.sin((MAP_H - y) / STEP * 1.15) * 170;
export const nodeX = (i: number) => pathX(nodeY(i));
export const gateY = (k: number) => (nodeY(k) + nodeY(k + 1)) / 2;

/** Sideways there is more room along the road than across it: the places stand further apart. */
const zoom = () => (stage.wide ? 1.36 : 1);
/** How much of the road the glass shows, along it: upright the road climbs the screen, sideways it runs from left to right. */
const reach = () => (stage.wide ? (stage.r - stage.l) / zoom() : stage.b);

export type MapHooks = { moving(on: boolean): void; station(i: number): void; road(k: number): void; locked(i: number): void; palace(): void };

/** What grows and stands beside the road in each land (paintings, art.ts), with its height. */
export const DECOR: Record<string, Array<[string, number]>> = {
  meadow: [["oak", 150], ["flowers", 62], ["bush", 84], ["rock", 70], ["oak", 128]], water: [["reeds", 104], ["lily", 62], ["bush", 84], ["rock", 70], ["reeds", 88]],
  desert: [["cactus", 116], ["redrock", 128], ["skull", 58], ["rock", 66]], castle: [["statue", 124], ["banner", 126], ["ruin", 98], ["bush", 80], ["lamp", 116]],
  cave: [["crystal", 96], ["stalagmite", 116], ["torch", 108], ["mushroom", 84]], night: [["pine", 158], ["deadtree", 132], ["mushroom", 82], ["pine", 134], ["lamp", 116]],
  snow: [["snowpine", 146], ["icerock", 92], ["snowman", 108], ["snowpine", 122]], sunset: [["burnthouse", 124], ["barrel", 80], ["ruin", 96], ["campfire", 74], ["deadtree", 128]],
};
/**
 * Who waits at each stop (cast.ts), after the book (docs/BOOK-CHECK.md). Some stand in for others: mujer = the damsel Innocent at the bath, maul = Giant Grim before the lions, guardia = Great-heart, panadera = Gaius's cook,
 * maestro = Mnason, the old disciple, mundano = Demas, pastor = the shepherd of the lambs at the river, ignorancia with his map = Vain-confidence, valiente and conocimiento = the shepherds, hombre with his hoe = the man with the muck-rake and the King's gardener.
 */
export const WHO = ("obstinado evangelista ayuda mundano evangelista buenavoluntad interprete servicial pasion interprete mujer hombre hipocresia resplandeciente descuidado temeroso resplandeciente maul vigilante discrecion " +
  "apolion guardia fiel panadera mercader pregonero maestro mundano esperanza pastor ignorancia gigante valiente vigilante conocimiento resplandeciente esperanza descuidado hombre esperanza rey").split(" ");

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
  private beat: { kind: "launch" | "light" | "unlock" | "game"; t: number; done: () => void; icon?: string } | null = null;
  get motion() { return this.beat?.kind ?? (this.travel ? "arrival" : undefined); }
  /** The map owns the animation clock. Replacing the scene cancels the handoff. */
  play(kind: NonNullable<MapScene["beat"]>["kind"], done: () => void, icon?: string): void {
    if (this.beat || this.travel) return;
    this.setFrozen(true);
    this.hooks.moving(true);
    this.beat = { kind, t: 0, done, icon };
    this.u = this.at;
    sound(kind === "game" ? "whoosh" : kind === "launch" ? "stepgrass" : "sparkle", { vol: 0.55 });
  }
  private shake: { i: number; t: number } | null = null;
  look = () => pilgrimLook(S().gender, S().skin, S().stage, (S().gear ?? {}) as Record<string, number>);
  constructor(public hooks: MapHooks, route: number, at?: number) {
    this.setRoute(route, at ?? route);
    this.u = this.at;
  }
  private seen = 0;
  private aim(wy: number): number { return clamp(wy - reach() * (stage.wide ? .60 : .55), 0, MAP_H - reach()); }
  /** A point of the road (wy) on the glass; `off` = that far beside the road. */
  private spot(wy: number, off = 0): Pt {
    const along = wy - this.cam, sway = pathX(wy) - 360 + off;
    return stage.wide ? { x: stage.r - along * zoom(), y: stage.b * 0.415 + sway * 0.28 } : { x: 360 + sway, y: along };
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
  private focus(i: number) {
    return this.aim(nodeY(i) - (i === this.route && nextStep().kind === "road" ? STEP * .28 : 0));
  }
  centerOn(i: number): void { this.cam = this.focus(i); }
  /** Walk the pilgrim along the road from station `from` to `to`, then call done. */
  travelTo(to: number, done: () => void): void { this.hooks.moving(true); this.walking = false; this.snapTo = -1; this.travel = { from: Math.round(this.u), to, t: 0, done }; }
  /** The Palace Beautiful, beside the furthest stop, on the side with more room. */
  castle(): Pt { const y = nodeY(this.route); if (!stage.wide) return this.spot(y + 30, pathX(y) < 360 ? 305 : -305); const p = this.spot(y); return { x: p.x - 150, y: Math.min(stage.b - 26, p.y + 268) }; }
  stationAt(p: Pt): number {
    for (let i = 0; i < STATION_COUNT; i++) { const q = this.spot(nodeY(i)); if (Math.hypot(q.x - p.x, q.y - p.y) < 78) return i; }
    return -1;
  }
  /** Where the medal of road k stands: upright beside the road, clear of the lamps under the place above it. */
  gateSpot(k: number): Pt {
    const q = this.spot(gateY(k));
    if (!stage.wide && k < this.route) {
      const above = nodeX(k + 1);
      q.x = above + (above < 360 ? 152 : -152);
    }
    return q;
  }
  gateAt(p: Pt): number {
    for (let k = 0; k < STATION_COUNT - 1; k++) { const q = this.gateSpot(k); if (Math.hypot(q.x - p.x, q.y - p.y) < 58) return k; }
    return -1;
  }
  down(p: Pt): void { if (!this.frozen) this.drag = { y: stage.wide ? -p.x : p.y, cam: this.cam, moved: false }; }
  move(p: Pt): void {
    const d = this.drag; if (!d || this.frozen) return;
    const by = ((stage.wide ? -p.x : p.y) - d.y) / zoom();
    if (Math.abs(by) > 9) d.moved = true;
    if (d.moved) this.cam = clamp(d.cam - by, 0, MAP_H - reach());
  }
  up(p: Pt): void {
    const d = this.drag; this.drag = null;
    if (!d || d.moved || this.frozen || this.travel) return;
    if (this.route >= PALACE_STOP) { const m = this.castle(); if (Math.hypot(m.x - p.x, m.y - 60 - p.y) < 105) { this.hooks.palace(); return; } }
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
    if (this.seen !== reach()) {
      this.seen = reach();
      const tr = this.travel;
      this.cam = tr ? this.aim(nodeY(lerp(tr.from, tr.to, tr.t))) : this.focus(this.u);
    } // first look, or the phone was turned
    if (this.t - this.progT > 1) this.refresh();
    const beat = this.beat;
    if (beat) {
      const before = beat.t;
      const t = (beat.t += dt);
      if (beat.kind === "unlock" && before < .72 && t >= .72) sound("gate", { vol: .7 });
      if (beat.kind === "launch" && before < .52 && t >= .52) sound("stepgrass", { vol: .55 });
      const length = { launch: 1.08, light: .88, unlock: 1.62, game: .48 }[beat.kind];
      if (beat.kind === "launch" || beat.kind === "unlock") {
        const offset = beat.kind === "launch" ? .28 + .18 * smooth(t / length) : .28 * smooth((t - .48) / .95);
        this.cam = this.aim(nodeY(this.at) - STEP * offset);
      }
      if (t >= length) {
        this.beat = null;
        this.setFrozen(false);
        this.hooks.moving(false);
        beat.done();
        return;
      }
    }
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
      this.cam = lerp(this.aim(nodeY(tr.from)), this.focus(tr.to), smooth(tr.t));
      if (tr.t >= 1) { this.at = tr.to; this.u = tr.to; this.travel = null; this.hooks.moving(false); tr.done(); }
    }
  }
  private pilgrimPos(): { x: number; y: number; walk: number } {
    const tr = this.travel; // beside the station, not on it
    if (this.beat?.kind === "launch") {
      const u = smooth((this.beat.t - .08) / 1.02), q = this.spot(nodeY(this.at) - STEP * .5 * u);
      return { x: q.x - 142 * (1 - u), y: q.y + 66 - 14 * u, walk: 1 };
    }
    if (tr) { const u = smooth(tr.t), p = this.spot(lerp(nodeY(tr.from), nodeY(tr.to), u)); return { x: p.x - 142 * Math.max(0, 1 - Math.min(u, 1 - u) * 6), y: p.y + 66, walk: 1 }; }
    if (this.walking) { const f = Math.floor(this.u), c = Math.min(STATION_COUNT - 1, f + 1), p = this.spot(lerp(nodeY(f), nodeY(c), this.u - f)); return { x: p.x - 142 * Math.min(1, Math.abs(this.u - Math.round(this.u)) < 0.15 ? 1 : 0.2), y: p.y + 66, walk: 1 }; }
    const p = this.spot(nodeY(this.at)); return { x: p.x - 142, y: p.y + 66, walk: 0 };
  }
  draw(g: CanvasRenderingContext2D): void {
    const H = stage.b, L = stage.l, R = stage.r, W = R - L, V = reach(), wide = stage.wide, Z = zoom();
    // the ground of every land the road runs through, painted, seen from above; two lands melt into each other at the gate between their stops
    const land = (n: string, lo: number, hi: number) => { // from `lo` to `hi` along the glass
      const [x, y, w, h] = wide ? [R - hi * Z, 0, (hi - lo) * Z, H] : [L, lo, W, hi - lo];
      if (!drawGround(g, n, x, y, w, h, wide ? { ox: this.cam * Z } : { oy: -this.cam })) { g.fillStyle = PAL[n].ground; g.fillRect(x, y, w, h); }
    };
    for (let i = STATION_COUNT - 1; i >= 0; i--) {
      const lo = (i === STATION_COUNT - 1 ? -9e3 : gateY(i)) - this.cam, hi = (i ? gateY(i - 1) : 9e6) - this.cam, a = Math.max(0, lo), b = Math.min(V, hi), n = STATIONS[i].pal;
      if (b > a) land(n, a, b);
      if (i < STATION_COUNT - 1 && lo > -160 && lo < V + 160 && STATIONS[i + 1].pal !== n) for (let k = 0; k < 10; k++) { g.globalAlpha = (k + 1) / 11; const y = lo - 160 + k * 16; land(n, y, y + 16); g.globalAlpha = 1; }
    }
    // road: solid up to the furthest station reached, faded and dashed beyond
    const y0 = this.cam - 80, y1 = this.cam + V + 80, ry = nodeY(this.route);
    const trace = (lo: number, hi: number) => { g.beginPath(); for (let y = lo; y <= hi; y += 14) { const p = this.spot(y); if (y === lo) g.moveTo(p.x, p.y); else g.lineTo(p.x, p.y); } g.stroke(); };
    const strokeRoad = (lo: number, hi: number, alpha: number, dashed: boolean) => {
      if (hi < lo) return;
      g.save(); g.globalAlpha = alpha; g.lineCap = "round"; g.lineJoin = "round";
      for (const [wd, col] of [[124, "rgba(40,30,10,.18)"], [108, "rgba(70,45,15,.4)"], [96, "#b98f55"], [84, "#dcb87c"], [58, "#e8c98f"]] as const) { g.strokeStyle = col; g.lineWidth = wd; trace(lo, hi); }
      if (dashed) { g.strokeStyle = "rgba(120,80,30,.5)"; g.lineWidth = 4; g.setLineDash([14, 16]); trace(lo, hi); }
      g.restore();
    };
    strokeRoad(Math.max(y0, ry), y1, 1, false);
    strokeRoad(y0, Math.min(y1, ry), 0.5, true);
    // scenery + gates + stations, back (top of screen) to front
    const keep = this.route >= PALACE_STOP ? this.castle() : null; this.findLids(g);
    for (let i = STATION_COUNT - 1; i >= 0; i--) {
      const ny = nodeY(i), sy = ny - this.cam;
      if (sy < -200 || sy > V + 260) continue;
      const st = STATIONS[i], r = rng(i * 77 + 5), dec = DECOR[st.pal] ?? DECOR.meadow, things: Array<{ y: number; f: () => void }> = [];
      for (let k = 0; k < 7; k++) {
        const side = k % 2 ? 1 : -1, dy = ((k + 0.5) / 7 - 0.5 + (r() - 0.5) * 0.1) * STEP, [e, h] = dec[Math.floor(r() * dec.length)], off = 205 + r() * 130, p = this.spot(ny + dy, side * off), z = h * (0.85 + r() * 0.3), f = r() < 0.5;
        if (Math.abs(dy) < 74 && off < 250) continue; // room for the landmark and for whoever stands there
        if ([i - 1, i, i + 1].some((j) => { if (j < 0 || j >= STATION_COUNT) return false; const q = this.spot(nodeY(j)); return Math.abs(p.x - q.x) < 190 && p.y > q.y + 20 && p.y < q.y + 300; })) continue; // never over a name or its lamps
        if (keep && i >= this.route - 1 && i <= this.route + 1 && Math.abs(p.x - keep.x) < 150 && p.y > keep.y - 60 && p.y < keep.y + 190) continue; // and for the palace
        things.push({ y: p.y, f: () => { g.fillStyle = "rgba(10,20,20,.22)"; g.beginPath(); g.ellipse(p.x, p.y, z * 0.36, z * 0.1, 0, 0, 6.283); g.fill(); drawArt(g, e, p.x, p.y + z * 0.04, z, { at: 1, flip: f }); } });
      }
      const q = this.spot(ny);
      things.push({ y: q.y + 40, f: () => this.drawStation(g, i) });
      if (WHO[i]) { const wx = q.x + 142, wy = q.y + 66; if (i <= this.route) things.push({ y: wy, f: () => drawCast(g, WHO[i], wx, wy, 0.78, this.t + i, { face: -1, glad: i === this.at && !this.travel ? 0.18 : 0 }) }); }
      if (keep && i === this.route) things.push({ y: keep.y, f: () => this.drawCastle(g, keep) });
      things.sort((a, b) => a.y - b.y).forEach((o) => o.f());
      if (i < STATION_COUNT - 1) this.drawGate(g, i);
    }
    // the pilgrim
    const p = this.pilgrimPos();
    person(g, p.x, p.y, 1.0, this.look(), this.t, { walk: p.walk, face: heading(g, p.x, p.y, "map").face, glow: !this.travel });
    if (this.beat?.kind === "game" && this.beat.icon) {
      const t = smooth(this.beat.t / .48);
      drawArt(g, this.beat.icon, lerp(p.x + 142, 360, t), lerp(p.y - 95, H / 2, t), 84 + 208 * t);
    }
    // fog over the stations not reached yet
    const fogY = Math.min(nodeY(this.route + 1) - this.cam + 150, V);
    if (fogY > 0) {
      const fog: Array<[number, string]> = [[0, "rgba(14,20,52,.82)"], [0.8, "rgba(20,28,70,.62)"], [1, wide ? "rgba(30,40,90,0)" : "rgba(30,40,90,.2)"]];
      if (wide) { g.fillStyle = lin(g, R, 0, R - fogY * Z, 0, fog); g.fillRect(R - fogY * Z, 0, fogY * Z, H); } else { g.fillStyle = lin(g, 0, 0, 0, fogY, fog); g.fillRect(L, 0, W, fogY); }
    }
    const big = Math.max(W, H), v = g.createRadialGradient(DW / 2, H / 2, big * 0.38, DW / 2, H / 2, big * 0.76); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(10,20,50,.25)");
    g.fillStyle = v; g.fillRect(L, 0, W, H);
  }
  private drawCastle(g: CanvasRenderingContext2D, p: Pt): void {
    const can = upgradable().length > 0, z = stage.wide ? 166 : 196;
    g.fillStyle = "rgba(10,20,20,.25)"; g.beginPath(); g.ellipse(p.x, p.y - 8, z * 0.55, z * 0.13, 0, 0, 6.283); g.fill();
    if (can) { const r = 120 + Math.sin(this.t * 4) * 8, q = g.createRadialGradient(p.x, p.y - 70, 20, p.x, p.y - 70, r); q.addColorStop(0, "rgba(255,215,90,.8)"); q.addColorStop(1, "rgba(255,215,90,0)"); g.fillStyle = q; g.fillRect(p.x - r, p.y - 70 - r, r * 2, r * 2); }
    drawArt(g, "pbcastle", p.x, p.y + 6, z, { at: 1 });
    if (can) drawArt(g, "mkhammer", p.x + (stage.wide ? -78 : 78), p.y - 34 - Math.abs(Math.sin(this.t * 3.4)) * 14, 70);
  }
  /** The golden arrow over the one thing that comes next. */
  private arrow(g: CanvasRenderingContext2D, x: number, y: number, turn = 0): void {
    g.save(); g.translate(x, y); g.rotate(turn); g.translate(0, -Math.abs(Math.sin(this.t * 3.6)) * 20); g.beginPath(); g.moveTo(0, 34); g.lineTo(-36, -6); g.lineTo(-15, -6); g.lineTo(-15, -38); g.lineTo(15, -38); g.lineTo(15, -6); g.lineTo(36, -6); g.closePath();
    g.lineJoin = "round"; g.lineWidth = 14; g.strokeStyle = "rgba(60,30,0,.45)"; g.stroke(); g.lineWidth = 9; g.strokeStyle = "#fff"; g.stroke(); g.fillStyle = lin(g, 0, -38, 0, 34, [[0, "#ffe27a"], [1, "#ff9f1c"]]); g.fill(); g.restore();
  }
  private lamps(g: CanvasRenderingContext2D, n: number, current: boolean): void {
    const active = current && (this.beat?.kind === "light" || this.beat?.kind === "unlock");
    const t = active ? this.beat!.t : 2;
    g.save(); g.translate(0, current ? 158 : 145);
    if (!current) g.scale(.58, .58);
    rr(g, -95, -34, 190, 68, 30); g.fillStyle = "rgba(10,20,51,.88)"; g.fill();
    g.lineWidth = 3; g.strokeStyle = "#ffdf9f"; g.stroke();
    for (let j = 0; j < 3; j++) {
      const x = (j - 1) * 57, newest = j === n - 1 && t < .85;
      const lit = j < n;
      const pulse = newest ? Math.sin(Math.PI * clamp((t - .23) / .62, 0, 1)) : 0;
      if (lit) {
        const r = 40 + 38 * pulse + 3 * Math.sin(this.t * 5 + j);
        const glow = g.createRadialGradient(x, 0, 0, x, 0, r);
        glow.addColorStop(0, "#fff5be"); glow.addColorStop(.45, "#ffb52899"); glow.addColorStop(1, "#f9a10700");
        g.fillStyle = glow; g.fillRect(x-r, -r, r*2, r*2);
      }
      if (!lit) {
        g.beginPath(); g.arc(x, 0, 23, 0, Math.PI*2);
        g.fillStyle = "#415479"; g.fill(); g.strokeStyle = "#8da1c9"; g.lineWidth = 2; g.stroke();
      }
      drawArt(g, "lamp", x, 0, 62 + 28 * pulse, { alpha: lit ? 1 : .6 });
      if (lit) {
        g.fillStyle = "#fff7ab"; g.beginPath(); g.ellipse(x, 4, 8 + 3 * pulse, 11 + 4 * pulse, 0, 0, Math.PI * 2); g.fill();
      }
      if (newest) {
        const u = smooth(t / .28);
        drawArt(g, "e-sparkles", lerp(-130, x, u), -160 * (1 - u) - 48 * Math.sin(Math.PI * u), 74, { alpha: 1 - smooth((t - .38) / .38) });
      }
    }
    g.restore();
  }
  /** The road between two places: its medal says what one can do with it. */
  private drawGate(g: CanvasRenderingContext2D, k: number): void {
    const gy = gateY(k), { x, y: sy } = this.gateSpot(k);
    if (gy - this.cam < -90 || gy - this.cam > reach() + 90) return;
    const done = k < this.route, open = k === this.route;
    const unlocking = open && this.beat?.kind === "unlock", age = unlocking ? this.beat!.t : 2;
    const ready = open && canTravelOn(k) && age >= .72, stars = S().stars[`camino-${k + 1}`] ?? 0;
    g.save(); g.translate(x, sy); // upright, clear of the name above it
    if (open) {
      const pop = Math.sin(Math.PI * clamp((age - .72) / .7, 0, 1));
      if (ready) {
        const r = 102 + Math.sin(this.t * 5) * 8 + 40 * pop;
        const q = g.createRadialGradient(0, 0, 10, 0, 0, r);
        q.addColorStop(0, "#fff4a5"); q.addColorStop(1, "#ffcd5300");
        g.fillStyle = q; g.fillRect(-r, -r, r * 2, r * 2);
      }
      drawArt(g, ready ? "gateopen" : "gate", 0, 0, 126 + pop * 25, { wide: true });
      if (ready && this.beat?.kind !== "launch") drawArt(g, "mdrun", 42, 30, 58 + pop * 16);
      if (pop > 0) drawArt(g, "e-sparkles", 0, -36 * pop, 124, { alpha: pop });
    } else drawArt(g, done ? "mdrun" : "mdlock", 0, 0, done ? 68 : 58, { alpha: done ? 1 : .8 });
    if (done && stars) txt(g, "★".repeat(stars), 0, 44, { size: 21, color: "#ffc41a", stroke: "#5b3a00", sw: 4 });
    if (ready && !this.beat && !this.travel) this.arrow(g, 96, -32, 1.05);
    g.restore();
  }
  private lids: number[][] = [];
  private lidsAt = -1;
  /** Would the name of a place at (x, y) lie under a button of the glass ([data-lid])? */
  private under(x: number, y: number): boolean { return this.lids.some(([l, t, r, b]) => x + 165 > l && x - 165 < r && y + 158 > t && y + 84 < b); }
  private findLids(g: CanvasRenderingContext2D): void {
    if (Math.abs(this.t - this.lidsAt) < 0.4) return;
    this.lidsAt = this.t; const c = g.canvas.getBoundingClientRect(), m = g.getTransform(), k = g.canvas.width / Math.max(1, c.width);
    this.lids = [...document.querySelectorAll("[data-lid],[data-next]")].map((e) => { const q = e.getBoundingClientRect(), X = (v: number) => ((v - c.left) * k - m.e) / m.a, Y = (v: number) => ((v - c.top) * k - m.f) / m.d; return [X(q.left) + 14, Y(q.top) + 14, X(q.right) - 14, Y(q.bottom) - 14]; });
  }
  private drawStation(g: CanvasRenderingContext2D, i: number): void {
    const { x, y: sy } = this.spot(nodeY(i));
    const st = STATIONS[i], reached = i <= this.route, cur = i === this.route;
    const sh = this.shake?.i === i ? Math.sin(this.shake.t * 50) * 8 * (1 - this.shake.t * 2) : 0;
    g.save(); g.translate(x + sh, sy);
    if (cur && (i === STATION_COUNT - 1 || !canTravelOn(i))) { const k = 1 + Math.sin(this.t * 3) * 0.06; const gr = g.createRadialGradient(0, 0, 40, 0, 0, 120 * k); gr.addColorStop(0, "rgba(255,230,120,.75)"); gr.addColorStop(1, "rgba(255,230,120,0)"); g.fillStyle = gr; g.fillRect(-140, -140, 280, 280); }
    // the ring on the ground under the landmark: words learned here
    const [l, tot] = this.prog[i] ?? [0, 1], RX = 100, RY = 46;
    g.fillStyle = "rgba(0,0,0,.28)"; g.beginPath(); g.ellipse(0, 44, RX + 8, RY + 6, 0, 0, 6.283); g.fill();
    g.fillStyle = cur ? "#ffd93d" : reached ? "#f4ecd6" : "#6f7490"; g.beginPath(); g.ellipse(0, 38, RX, RY, 0, 0, 6.283); g.fill();
    if (reached && tot > 0) { g.lineWidth = 9; g.strokeStyle = "rgba(60,40,10,.25)"; g.beginPath(); g.ellipse(0, 38, RX - 5, RY - 5, 0, 0, 6.283); g.stroke(); g.strokeStyle = l >= tot ? "#2fc27d" : "#ff9f1c"; g.beginPath(); g.ellipse(0, 38, RX - 5, RY - 5, 0, Math.PI / 2, Math.PI / 2 + (l / tot) * 6.283); g.stroke(); }
    drawArt(g, `st${i + 1}`, 0, -14, 176, { wide: true, alpha: reached ? 1 : 0.55 });
    // name plate: never half under the joystick or the yellow button
    if (!cur && (this.under(x, sy) || (!stage.wide && i === this.route + 1))) { g.restore(); return; }
    let fs = 21; g.font = `800 ${fs}px sans-serif`; const maxW = 330;
    const wd = g.measureText(st.es).width; if (wd > maxW - 30) { fs = Math.max(14, Math.floor(fs * (maxW - 30) / wd)); }
    g.font = `800 ${fs}px sans-serif`; const w = Math.min(maxW, g.measureText(st.es).width + 30);
    rr(g, -w / 2, 86, w, 34, 17); g.fillStyle = reached ? "rgba(255,255,255,.95)" : "rgba(210,215,235,.8)"; g.fill();
    txt(g, st.es, 0, 104, { size: fs, color: reached ? "#25305a" : "#5a6080" });
    if (reached) txt(g, `${i + 1}`, -88, -58, { size: 20, color: "#fff", stroke: "rgba(25,35,80,.9)", sw: 5 });
    if (reached && i > 0 && i < STATION_COUNT - 1) this.lamps(g, winsAt(i), cur);
    const n = nextStep(); if (n.kind === "game" && n.i === i && !this.travel && !this.beat) this.arrow(g, 92, -84, 0.8); // from the side: straight above him lies the next road
    g.restore();
  }
  solve(): (Pt & { to?: Pt }) | void {
    // QA: the station the pilgrim is on, as a screen point
    this.centerOn(this.route);
    return this.spot(nodeY(this.route));
  }
  dbg(): unknown { return { route: this.route, at: this.at, cam: Math.round(this.cam), travelling: !!this.travel, beat: this.beat?.kind, stations: STATION_COUNT }; }
}
