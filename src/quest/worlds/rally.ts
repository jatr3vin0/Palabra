import type { Run, Input } from "./run";
const { abs, min, max, sign } = Math;
const line = [-3.18, 0, 3.18];
export function grid(s: Run) {
  s.foes = [];
  s.distance = 0;
  s.split = 0;
  s.speed = 6;
  s.skid = 0;
  s.place = 6;
  s.x = 0;
  s.vx = 0;
  s.z = 9.44;
  s.wallHit = false;
  for (let i = 0; i < 5; i++) {
    const row = Math.floor(i / 2);
    const lane = (s.map.level + s.stage + i + row) % 3;
    const ahead = 6 + row * 10 + (i % 2) * 3;
    s.foes.push({ x: line[lane], z: s.z - ahead * 0.33, vx: ahead, vz: 6, t: 0, kind: i });
  }
}
// Strips and loose gravel are fixed in road metres. Their location cannot
// jump at a change of wave or when the camera follows a skid.
export function strip(s: Run, distance = s.distance) {
  const interval = 78 + 4 * (s.map.level % 4);
  const i = Math.floor(distance / interval) + 1;
  const at = i * interval;
  if (at >= s.finish - 24 || at - distance > 33) return null;
  const route = (s.map.level + s.stage * 2) % 3;
  const lane = (route + i * (1 + (s.map.level % 2)) + Math.floor(i / 3) + 1) % 3;
  const gravel = s.map.level >= 3 && i % 3 === 0;
  return { at, x: line[lane], gravel, z: s.z - (at - distance) * 0.33 };
}
export function passingLane(s: Run) {
  // Pick space that will still be open when we draw level.
  let best = -Infinity,
    lane = 0;
  const zone = strip(s);
  for (const x of line) {
    let safety = -0.24 * abs(x - s.x);
    if (zone && zone.x === x) safety += zone.gravel ? -4 : 3;
    for (const b of s.foes)
      if (abs(b.x - x) < 1.64 && b.z < s.z + 1.45) {
        safety -= max(0, 13 - (s.z - b.z));
      }
    if (safety > best) {
      best = safety;
      lane = x;
    }
  }
  return lane;
}
export function race(s: Run, dt: number, u: Input, tap: boolean, dx: number) {
  if (u.fire && s.marks > 0) s.inputTime = Math.max(0.2, s.inputTime);
  const draft = s.foes.some((b) => abs(b.x - s.x) < 1.12 && b.z < s.z - 1.5 && b.z > s.z - 4.6);
  if (draft) s.charge = min(2, s.charge + dt);
  if (tap && s.charge > 0.18) {
    s.boost = 2 + s.charge * 2;
    s.charge = 0;
    s.event("power");
  }
  s.skid = max(0, s.skid - dt);
  const top = u.fire ? (s.boost ? 17.65 : draft ? 17.42 : 16.8) : s.boost ? 13.2 : 10.1;
  s.speed += min(dt * 7, max(-dt * 9, top - s.speed));
  s.vx = max(
    -7.3,
    min(7.3, s.vx + (dx * 34 - s.vx * 4.7 + 3.4 * s.bend + 1.8 * s.chicane + 2 * s.current) * dt),
  );
  s.x += s.vx * dt;
  if (abs(s.x) > 4.18) {
    const side = sign(s.x);
    if (!s.wallHit) {
      s.speed *= 0.78;
      s.blast(side * 4.62, s.z, "chip");
      s.event("ouch");
      s.wallHit = true;
    }
    s.x = side * 4.14;
    s.vx = -side * 2.2;
  } else if (abs(s.x) < 3.87) s.wallHit = false;
  s.angle = -s.vx * 0.042 + s.skid * s.spin;
  const previous = s.distance;
  s.distance += s.speed * dt;
  s.travel += s.speed * dt;
  s.z = 10.68 - s.speed * 0.118;
  const zone = strip(s, previous);
  if (zone && zone.at <= s.distance && abs(s.x - zone.x) < 1.28) {
    if (zone.gravel) {
      s.speed *= 0.79;
      s.boost = 0;
      s.skid = 0.42;
      s.spin = sign(s.x - zone.x) || 1;
      s.blast(s.x, s.z, "chip");
      s.event("ouch");
    } else {
      s.boostPads++;
      s.boost = max(s.boost, 2.15);
      s.event("power");
      s.impact(s.x, s.z, 5);
    }
  }
  let rank = 1;
  for (const b of s.foes) {
    const k = b.kind;
    // vx is distance along the same road as the player, vz is road speed.
    // Each rival holds its line, brakes for traffic and tries the free lane.
    const ahead = b.vx - previous;
    const rivals = s.foes.filter((c) => c !== b && c.vx > b.vx && c.vx < b.vx + 7);
    const traffic = rivals.some((c) => abs(c.x - b.x) < 1.46);
    const speed = 12.25 + k * 0.86 + (s.gentle ? -0.57 : 0.03) + 0.032 * s.map.level;
    const surge =
      k >= 3 && s.age > 6
        ? 0.67 + 0.93 * Math.cos(0.28 * s.age + 1.15 * k) + 0.55 * Math.sin(0.62 * s.age + k)
        : 0;
    const pace = traffic ? min(speed, ...rivals.map((c) => c.vz - 0.75)) : speed + surge;
    b.vz += min(5 * dt, max(-10 * dt, pace - b.vz));
    const free = line.filter(
      (x) => !s.foes.some((c) => c !== b && abs(c.x - x) < 1.8 && abs(c.vx - b.vx) < 8),
    );
    if (traffic && free.length && abs(ahead) > 7) b.lane = free[0];
    if (b.lane !== undefined) {
      b.x += min(2.6 * dt, max(-2.6 * dt, b.lane - b.x));
      if (b.x === b.lane) delete b.lane;
    }
    b.vx += b.vz * dt;
    for (const other of rivals)
      if (abs(other.x - b.x) < 1.4 && other.vx - b.vx < 5.24) {
        b.vx = other.vx - 5.24;
        b.vz = min(other.vz, b.vz);
      }
    const gap = b.vx - s.distance;
    b.z = s.z - gap * 0.33;
    if (abs(gap) < 4.65 && abs(b.x - s.x) < 1.32) {
      const side = sign(s.x - b.x) || (s.x < 0 ? 1 : -1);
      if (!b.cool) {
        s.strike((s.x + b.x) * 0.5, (s.z + b.z) * 0.5);
        s.speed *= 0.53;
        s.boost = 0;
        s.charge = 0;
        s.skid = 0.67;
        s.spin = side;
        s.vx = side * 5;
        b.cool = 1;
      }
      // Separate at the bumper. A rival cannot disappear or count as a pass on contact.
      b.vx = s.distance + (gap < 0 ? -4.66 : 4.66);
      b.z = s.z - (b.vx - s.distance) * 0.33;
    } else if (abs(gap) > 6 || abs(b.x - s.x) > 1.72) b.cool = 0;
    if (b.vx > s.distance) rank++;
    if (ahead >= 0 && b.vx < s.distance && !b.cool) {
      s.score(b.x, b.z);
      s.event("power");
      s.passes++;
      s.overtake = 0.82;
    }
  }
  s.place = rank;
  // Timed splits reward driving at racing speed. Bumping along a rail
  // does not earn a split. The chequered line still requires a podium.
  if (s.distance >= (s.split + 1) * 34) {
    s.split++;
    if (s.speed > 13 && !s.skid && !s.wallHit && u.fire) s.score(s.x, s.z - 1);
  }
}
