import type { Run } from "./run";
const { sin, abs, min, max, hypot } = Math;
// Only one independent encounter at a time. It uses the actual wing spread,
// trigger, projectiles and collision clock of the current sortie.
export function encounter(s: Run, dt: number) {
  if (s.boss || s.training || s.course) return;
  const wing = s.id === "escuadron",
    b = s.rescue;
  if (!wing && s.task === 0) return;
  if (b.kind < 0) {
    if (s.age < s.triggerTime || s.span - s.age < 4) return;
    s.triggerTime = s.age + 5.95;
    b.kind = s.task;
    b.z = 0.45;
    b.t = 0;
    b.vx = (s.wave + s.hits + s.map.level) % 2 ? 1 : -1;
    b.x = 2.84 * b.vx;
    b.vz = wing ? 2.74 : 2.36;
    s.fractures = 0;
  }
  b.t += dt;
  b.z += dt * b.vz;
  const stop = () => {
    b.kind = -1;
    b.z = -4;
  };
  const claim = () => {
    s.score(b.x, b.z);
    s.boost = max(s.boost, 2.5);
    s.event("power");
    s.impact(b.x, b.z);
    stop();
  };
  if (wing) {
    // Two corridors in the formation, or a fragile centre to escort.
    if (s.task === 2) b.x = 2.92 * b.vx * sin(0.85 * b.t);
    if (s.task === 3) b.x *= Math.exp(-0.95 * dt);
    if (b.z >= s.z - 0.26) {
      if (abs(s.x - b.x) < 1.42 && s.shift === spread(s)) {
        if (s.task === 3) s.shield = min(3, s.shield + 1);
        claim();
      } else {
        if (abs(s.x - b.x) < 2.44) s.strike(b.x, b.z);
        else s.boost = 0;
        stop();
      }
    }
  } else if (s.task === 1) {
    b.x += dt * 1.22 * sin(2.5 * b.t);
    if (hypot(b.x - s.x, b.z - s.z) < 1.48) {
      s.shield = min(3, s.shield + 1);
      claim();
    }
  } else {
    if (s.task === 3) {
      if (b.z < 5.8) b.x += dt * max(-2.8, min(2.8, (s.x - b.x) * 1.37));
      else b.vz = 5.4;
    }
    const shot = s.shots.findIndex((p) => hypot(p.x - b.x, p.z - b.z) < 1.1);
    if (shot >= 0) {
      s.shots.splice(shot, 1);
      s.fractures++;
      s.blast(b.x, b.z, "chip");
      if (s.fractures >= (s.task === 2 ? 3 : 2)) {
        s.blast(b.x, b.z, "blast");
        claim();
        return;
      }
    }
    if (s.contact(b.x, b.z, 0.72)) {
      s.strike(b.x, b.z);
      stop();
    }
  }
  if (b.z > 12.2) stop();
}
export function spread(s: Run) {
  return s.task === 0 || s.task === 3 || (s.task === 2 && s.rescue.vx > 0);
}
// Side strokes steer into the opposite return lane. Lights can complete
// a circuit, drop blocks clear a route and two locks open a second ball.
export function pinHit(s: Run, j: number, x: number, z: number) {
  const bit = 1 << j;
  if (s.pinLights & bit) return;
  s.pinLights |= bit;
  if (s.task === 1) s.blast(x, z, "chip");
  if (s.task === 3) s.event("flip");
  const count = s.pinLights.toString(2).split("1").length - 1;
  if (count >= min(s.pins, s.task === 1 ? 3 : 2)) {
    s.pinLights = 0;
    s.boost = 4;
    s.event("power");
    if (s.task === 0) s.shield = min(3, s.shield + 1);
    if (s.task === 3 && !s.bonusBall) s.bonusBall = { x: 3.85, z: 9, vx: -4.7, vz: 3.8, kind: 0, t: 0 };
    s.impact(x, z);
  }
}
