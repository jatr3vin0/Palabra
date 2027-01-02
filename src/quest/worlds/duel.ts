// Guardian interceptions take over the field, never the lesson. Keep the
// sport's ball, traffic, attack timers and velocities intact until the cut back.
import type { Id } from "./chart";
import type { Run, Input } from "./run";
const { hypot, sin, cos, min, max } = Math;
const clamp = (n: number, a: number, b: number) => max(a, min(b, n));
export const techniques = ["🛟", "🐬", "☄️", "⚠️", "↔", "🪐", "⏳", "💨", "💣", "🚢", "🛡", "❄️", "↕", "⚡", "♛"];
// Offsets from the opening field tactic to the wingman's move and the
// guardian's reply. Keep the four-part combination for the final boss.
const counters: Record<Id, [number, number]> = {
  aviones: [3, 10],
  carrera: [6, 11],
  carriles: [1, 7],
  defensor: [4, 9],
  tunel: [5, 12],
  calle: [3, 8],
  aventura: [7, 3],
  laberinto: [13, 6],
  piedras: [4, 12],
  honda: [2, 4],
  escuadron: [9, 10],
  meteoros: [2, 5],
  neon: [12, 13],
  capsulas: [5, 4],
  comando: [10, 8],
  zona: [12, 2],
  flipper: [8, 10],
  selva: [1, 13],
};
export class Duel {
  x = 0;
  z = 9;
  t = 0;
  part = 0;
  charge = 0;
  elapsed = 0;
  recoil = 0;
  protectedFor = 0;
  stage = -1;
  active = false;
  private pressed = false;
  blockedAt = -10;
  private ringSelected = false;
  private shieldQueued = false;
  get blocking() {
    return this.active && this.mode === 10;
  }
  get armed() {
    return this.blocking && (this.ringSelected || this.shieldQueued);
  }
  // The hand points at the ring on the player's row. Capture even a tap
  // shorter than a frame, and commit it to this volley alone.
  tapRing(x: number, z: number) {
    if (!this.blocking) return false;
    const g = this.target;
    if (hypot(x - g.x, z - this.z) > g.radius + 0.42) return false;
    this.ringSelected = true;
    this.recoil = 0;
    return true;
  }
  private arm = 0;
  private freeze = 0;
  private coverX = 0;
  private coverZ = 0;
  constructor(private s: Run) {}
  get side() {
    return ((this.stage === 3 ? 1 : 0) + this.s.map.land + this.s.map.index) % 2 ? 1 : -1;
  }
  get style() {
    const { rule, final, index } = this.s.map;
    const first = final ? index % 14 : rule;
    if (this.stage === 1) return first;
    if (final && this.stage === 4) return 14;
    return (first + counters[this.s.id][this.stage === 3 ? 0 : 1]) % 14;
  }
  get count() {
    return this.style === 14 ? 4 : [1, 5, 6, 7, 9].includes(this.style) ? 1 : this.style === 0 ? 2 : 3;
  }
  get speed() {
    return (this.s.gentle ? 0.77 : 0.92) + this.s.map.level * 0.009 + this.stage * 0.025;
  }
  get limit() {
    return (this.s.gentle ? 24 : 20) + (this.count === 4 ? 4 : 0);
  }
  get mode() {
    return this.style === 14 ? [3, 8, 10, 2][this.part] : this.style;
  }
  get cycle() {
    return (this.t * this.speed) % 2.6;
  }
  get pulse() {
    return this.cycle > 1.36;
  }
  get target() {
    const i = this.part,
      d = this.side * (i % 2 ? -1 : 1),
      a = this.t * this.speed;
    let x = d * 2.6,
      z = 6.5,
      hold = 0.28,
      action = false,
      open = true;
    const ring = this.s.gentle ? 1.48 : 1.22;
    switch (this.mode) {
      case 0: // pick up a castaway and bring them back to the carrier
        z = i ? 8.6 : 3.8;
        action = !!i;
        break;
      case 1: // ride the wake, no button needed
        x = 2.95 * sin(0.7 * a);
        z = 6.2 + 1.7 * cos(a * 0.71);
        hold = 3.3;
        break;
      case 2: // lead a crossing comet and fire from its column
        x = d * 1.8 + 1.54 * cos(a * 1.13);
        z = 8.2;
        action = true;
        break;
      case 3: // leave a laser wall through the open gate as it crosses
        x = i === 1 ? 0 : i === 2 ? -d * 3 : d * 3;
        z = 7;
        open = this.pulse;
        hold = 0.22;
        break;
      case 4: // hit two switches, then discharge the link at its midpoint
        x = i === 2 ? 0 : d * 3;
        z = i === 2 ? 3.5 : 7.3;
        action = true;
        break;
      case 5: // stay in orbit while the satellites rotate in opposite phase
        x = d * 2.5 * cos(a * 0.79);
        z = 6.4 + 2.5 * sin(a * 0.79);
        hold = 4.8;
        break;
      case 6: // charge without drifting out of cover
        z = 5;
        hold = 2.6;
        open = this.freeze > 0.3;
        break;
      case 7: // draft behind the pilot, then slingshot at full charge
        x = d * 2.95 * sin(a * 0.8);
        z = 7.5;
        hold = 2.6;
        action = this.charge >= hold - 0.01;
        break;
      case 8: // clear timed mines, in field order
        x = [-2.84, 2.84, 0][i % 3] * this.side;
        z = i === 2 ? 3.6 : 7.4;
        action = true;
        open = this.pulse;
        break;
      case 9: // protect the path of the relief ship
        x = 2.45 * cos(0.68 * a);
        z = 6.35 + 1.86 * sin(0.57 * a);
        hold = 3.1;
        // Relight the button as the shield expires so a quick tap and a
        // sustained press both keep the ship safe for the whole crossing.
        action = this.protectedFor <= 0;
        break;
      case 10: // a timed block in the path of each incoming volley
        x = i === 1 ? 0 : d * 2.8;
        z = 8;
        action = true;
        open = this.pulse;
        break;
      case 11: // cool down by changing banks before the lava rises
        z = 5.5 + 2.22 * cos(i * 2.48);
        hold = 0.86;
        break;
      case 12: // take a lateral shot from each depth
        x = -2 * this.side;
        z = [3.2, 8.7, 5.8][i];
        action = true;
        break;
      case 13: // charge the relay on opposite diagonals, fire from the core
        x = [-3, 3, 0][i] * this.side;
        z = [8.4, 3.34, 6][i];
        hold = i === 2 ? 0.14 : 0.75;
        action = i === 2;
        break;
    }
    const dx = this.mode === 12 ? 0 : this.x - x,
      dz = [2, 3, 10].includes(this.mode) ? 0 : this.z - z;
    const inside = hypot(dx, dz) < ring;
    if (action && this.t < this.arm) open = false;
    return { x, z, hold, inside, open, action, radius: ring };
  }
  hint() {
    const g = this.target;
    return { x: g.x, z: g.z, action: g.action && g.inside && g.open };
  }
  step(dt: number, u: Input) {
    const s = this.s;
    if (!this.active) {
      if (s.stage === this.stage || s.stage === 0 || s.stage === 2 || s.age < 14) return false;
      this.active = true;
      this.stage = s.stage;
      this.t = this.charge = this.part = this.freeze = this.recoil = this.protectedFor = this.x = 0;
      this.z = 9;
      this.ringSelected = this.shieldQueued = false;
      this.arm = 0.42;
      s.event("gong");
    }
    const edge = s.lastTap > 0 || u.down || (u.fire && !this.pressed);
    this.pressed = u.fire;
    this.t += dt;
    this.elapsed += dt;
    this.recoil = max(0, this.recoil - dt);
    this.protectedFor = max(0, this.protectedFor - dt);
    const before = this.cycle < dt * this.speed;
    const move = (v: number, d: number) => (u.aim ? clamp(d - v, -dt * 8, dt * 8) : d * dt * 6);
    if (this.ringSelected) {
      this.x += clamp(this.target.x - this.x, -dt * 8, dt * 8);
    } else {
      this.x = clamp(this.x + move(this.x, u.x), -4.2, 4.2);
      this.z = clamp(this.z + move(this.z, u.z), 2, 10);
    }
    // A small finger wobble is fine. Walking out of cover loses the charge.
    if (hypot(this.x - this.coverX, this.z - this.coverZ) > 1.02) {
      this.coverX = this.x;
      this.coverZ = this.z;
      this.freeze = 0;
    } else this.freeze += dt;
    const g = this.target;
    if (this.t >= this.limit) {
      s.lost = true;
      return true;
    }
    if (before && !this.protectedFor && [3, 8, 10].includes(this.mode) && !g.inside) {
      this.recoil = 0.34;
      this.charge = 0;
      s.event("ouch");
    }
    // Unlike a projectile, a shield can be raised before the incoming hit.
    if (this.blocking) this.shieldQueued = g.inside && (edge || u.fire || this.shieldQueued);
    const strike = this.mode !== 9 && g.action;
    if (g.inside && g.open) {
      if (this.mode === 9 && edge) this.protectedFor = 1.35;
      if (this.mode !== 9 || u.fire || this.protectedFor > 0) this.charge = min(g.hold, this.charge + dt);
    } else this.charge = this.mode === 6 ? 0 : max(0, this.charge - dt * 0.55);
    if (!g.inside || !g.open || (strike ? !edge && !this.armed : this.charge < g.hold) || (this.mode === 7 && !g.action))
      return true;
    if (this.blocking) this.blockedAt = s.t;
    this.ringSelected = this.shieldQueued = false;
    this.part++;
    this.arm = this.t + 0.42;
    this.charge = 0;
    this.protectedFor = 0.48;
    s.event("sparkle");
    if (this.part === this.count) {
      this.active = false;
      s.inv = max(1.8, s.inv);
      s.boost = max(5, s.boost);
      s.impact(s.arenaX, s.arenaZ, 14);
    }
    return true;
  }
}
