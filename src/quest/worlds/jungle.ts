import type { Run } from "./run";
const { sin, cos, abs } = Math;

// Each perch is fixed in the forest. Only a successful crossing advances
// the camera. The next vine waits at the back of its arc for the catch.
export function perch(s: Run, i: number) {
  const n = i + s.map.level * 7 + s.stage * 3;
  const kind = i === 0 ? 0 : [0, 1, 0, 2, 0, 0, 1, 2, 0, 1, 0][n % 11]; // vine, log, spring leaf
  const length = 3.3 + 0.48 * sin(n * 2.38) + 0.32 * cos(n);
  const top = 1.28 + 0.58 * cos(n * 1.36);
  const radius = kind === 1 ? 2.26 : kind === 2 ? 1.6 : length;
  const x = 6.45 * i + 0.46 * sin(n * 1.57);
  const low = kind ? 6.6 + 1.18 * cos(n * 1.35) : top + length + 1.43;
  const back = kind ? radius : length * sin(1.02 * sin(0.91));
  return {
    x,
    top,
    kind,
    length,
    low,
    back,
    catchZ: kind ? low : top + length * cos(1.02 * sin(0.91)) + 1.43,
  };
}
export function windowStart(s: Run) {
  return s.branch + (s.perch.kind === 2 ? 0.12 : s.perch.kind === 1 ? -0.16 : 0);
}
export function fruit(s: Run) {
  const next = perch(s, s.grove + 1);
  return { x: next.x - next.back - s.scroll, z: next.catchZ };
}
export function enter(s: Run) {
  s.perch = perch(s, s.grove);
  s.latched = true;
  s.swing = -0.91;
  s.scroll = s.perch.x + 1.45;
  s.vx = s.vz = s.fallTime = s.air = s.pan = 0;
  s.x = -1.45 - s.perch.back;
  s.z = s.perch.catchZ;
  Object.assign(s.target, fruit(s));
}
// Red pods block the low route. A high hornet patrols the upper route.
// The lit release arc clears either hazard. A late jump catches the thorns.
export function obstacle(s: Run) {
  const p = s.perch,
    q = fruit(s),
    high = (s.grove + s.map.level) % 3 === 2;
  const f = high ? 0.6 : 0.54;
  return {
    x: (p.x - s.scroll + 0.8) * (1 - f) + q.x * f,
    z: p.low * (1 - f) + q.z * f + (high ? -(p.kind === 2 ? 5.04 : 4.54) + 0.16 * sin(s.t * 3) : 0.68),
    high,
  };
}
function drop(s: Run, x: number, z: number) {
  s.strike(x, z);
  s.falls++;
  s.relay = false;
  s.fallTime = 0.01;
  s.vx = -0.46;
  s.vz = -1.55;
  s.latched = false;
}
export function swing(s: Run, dt: number, tap: boolean) {
  const p = s.perch;
  if (s.fallTime) {
    s.fallTime += dt;
    s.vz += 21 * dt;
    s.z = Math.min(11.84, s.z + s.vz * dt);
    s.x += s.vx * dt;
    if (s.z > 10.8 && s.vz > 0) {
      s.blast(s.x, 10.85, "splash");
      s.event("splash");
      s.vz = 0;
      enter(s);
    }
    return;
  }
  if (s.pan > 0) {
    // Ease on to the new bough, keeping its landing and the child's feet together.
    s.pan = Math.max(0, s.pan - dt / 0.54);
    const f = s.pan * s.pan * (3 - 2 * s.pan);
    s.scroll = p.x + 1.45 - (p.x + 1.45 - s.from) * f;
    s.x = p.x - p.back - s.scroll;
    Object.assign(s.target, fruit(s));
    return;
  }
  if (s.latched) {
    const start = windowStart(s);
    const rate = s.releaseWindow
      ? s.gentle
        ? 0.57
        : 0.72
      : 2.17 + 0.22 * s.part + 0.3 * s.current + 0.28 * s.approach;
    s.swing += dt * rate;
    const a = sin(s.swing);
    const oldX = s.x,
      oldZ = s.z;
    s.rope = 1.02 * a;
    if (!p.kind) {
      s.x = p.x - s.scroll + p.length * sin(s.rope);
      s.z = p.top + p.length * cos(s.rope) + 1.43;
    } else {
      s.x = p.x - s.scroll + p.back * a;
      s.z = p.low - (p.kind === 2 ? 0.73 : 0.08) * cos(s.swing);
    }
    s.vx = (s.x - oldX) / dt;
    s.vz = (s.z - oldZ) / dt;
    if (!tap) return;
    s.latched = false;
    s.air = 0;
    const gap = a - start;
    const good = cos(s.swing) > 0 && gap >= -0.055 && gap <= 0.446;
    const duration = (s.flightTime = (p.kind === 2 ? 0.94 : 0.74) + 0.08 * sin(s.grove + s.map.level));
    const range = s.target.x - s.x;
    s.vx = good
      ? range / duration
      : cos(s.swing) > 0 && gap > -0.55 && gap < 0
        ? Math.max(0.3, range * 0.95)
        : 0.35;
    const gravity = p.kind === 2 ? 25 : 30;
    s.vz = good ? (s.target.z - s.z) / duration - 0.5 * gravity * duration + (gap - 0.17) * 1.12 : -1.1;
    s.event("jump");
    return;
  }
  const g = p.kind === 2 ? 25 : 30;
  if (s.air < s.flightTime) dt = Math.min(dt, s.flightTime - s.air);
  s.air += dt;
  s.x += s.vx * dt;
  s.z += s.vz * dt + 0.5 * g * dt * dt;
  s.vz += g * dt;
  const trap = obstacle(s);
  if (Math.hypot(s.x - trap.x, s.z - trap.z) < 0.65) {
    drop(s, trap.x, trap.z);
    return;
  }
  if (s.air >= s.flightTime && abs(s.x - s.target.x) < 0.56 && abs(s.z - s.target.z) < 0.87 && s.vx > 0.5) {
    if (s.springboard) {
      s.relay = true;
      s.impact(s.x, s.z);
      s.event("sparkle");
    } else {
      s.score(s.x, s.z);
      s.relay = false;
    }
    s.from = s.scroll;
    s.grove++;
    s.perch = perch(s, s.grove);
    s.pan = 1;
    s.z = s.target.z;
    s.x = s.target.x;
    s.latched = true;
    s.swing = -0.91;
    s.air = s.vx = s.vz = 0;
    Object.assign(s.target, fruit(s));
  } else if (s.z > 9.6 || s.air > s.flightTime + 0.13 || s.x > 4.76) drop(s, s.x, s.z);
}
