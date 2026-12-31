import type { Run, Input } from "./run";
import { sideStone, signal, ford, ferry } from "./courses";
const { min, max, abs, sign, sin, PI } = Math;
const clamp = (x: number) => max(-4.2, min(4.2, x));

// The ridge advances under the feet. Both lip positions and the height of
// a hurdle are shared by the scenery and the crossing test.
export function ridge(s: Run) {
  const dz = s.z - s.target.z;
  return {
    dz,
    jump: s.task === 0 || s.task === 3,
    width: s.task === 1 ? 1.48 : 1.82,
    speed: s.platformSpeed * (s.gentle ? 1.14 : 1),
  };
}
export function deck(s: Run, z: number) {
  const u = min(1, max(0, (z - s.target.z - 0.25) / 5.15));
  return s.target.x * (1 - u) + s.ledge * u;
}
export function cliff(s: Run, dt: number, tap: boolean, dx: number) {
  if (s.fallTime > 0) {
    s.fallTime = max(0, s.fallTime - dt);
    s.y = -1.44 * (1 - s.fallTime / 0.9);
    if (!s.fallTime) {
      s.y = s.vy = 0;
      s.x = s.ledge;
      s.target.z = 0.4;
      s.inv = max(1.2, s.inv);
    }
    return;
  }
  const q = s.target,
    p = ridge(s);
  s.vx = dx * 6;
  s.x = clamp(s.x + dt * s.vx);
  if (tap && s.y <= 0) {
    s.vy = 6.15;
    s.event("jump");
  }
  s.y = max(0, s.y + s.vy * dt);
  s.vy = s.y > 0 ? s.vy - 11 * dt : 0;
  if (s.course) return;
  q.z += dt * p.speed;
  if (q.z < s.z) {
    const center = deck(s, s.z);
    // Railings guard the approach. They stop a shortcut across the void,
    // but end before the lip, where a bad line still costs a fall.
    if (s.z - q.z > 1.45 && !s.y) {
      const rail = s.task === 1 && s.z - q.z < 2.86 ? 1.24 : 1.62;
      s.x = max(center - rail, min(center + rail, s.x));
    }
    return;
  }
  const clear = abs(s.x - q.x) < p.width && (p.jump ? s.y > (s.task === 3 ? 0.65 : 0.36) : s.y < 0.36);
  if (clear) {
    s.score(q.x, s.z);
    s.ledge = q.x;
    s.trail++;
    s.next();
    // Alternate the cliffs. Make the two ledges distinct even at a bend.
    if (abs(s.ledge - s.target.x) < 1.8) s.target.x = s.ledge > 0 ? -1.82 : 1.82;
    s.target.z = 0.65;
  } else {
    s.falls++;
    s.fallTime = 0.9;
    s.strike(s.x, s.z);
    s.blast(s.x, s.z, "splash");
  }
}

export function stoneHop(s: Run, dt: number, u: Input, tap: boolean, dx: number) {
  const q = s.target;
  if (s.pan) {
    const d = min(s.pan, dt * 5.7);
    s.pan -= d;
    s.z += d;
    if (!s.pan) s.next();
    return;
  }
  if (s.fallTime) {
    s.fallTime = max(0, s.fallTime - dt);
    if (!s.fallTime) {
      s.x = s.from;
      s.z = s.takeoff;
      s.y = 0;
    }
    return;
  }
  if (!s.active && s.task === 2) q.x = clamp(q.x + dt * (1.37 * sin(s.t * 2.5) + s.current * 0.46));
  if (!s.active && tap) {
    s.from = s.x;
    s.takeoff = s.z;
    const alt = sideStone(s);
    const target = u.aim ? u.x : clamp(s.x + (dx || sign(q.x - s.x)) * 2.45);
    const fork = abs(alt.x - target) < abs(q.x - target);
    s.dest = target;
    s.cargo = fork ? 1 : 0;
    s.aimed = !u.aim || abs(u.z - (fork ? alt.z : q.z)) < (s.gentle ? 1.49 : 1.16);
    s.active = 0.64;
    s.event("jump");
  }
  if (!s.active) return;
  const fork = s.cargo === 1,
    aim = fork ? sideStone(s) : q;
  const f = 1 - s.active / 0.64;
  s.x = s.from + (s.dest - s.from) * f;
  s.z = s.takeoff + (aim.z - s.takeoff) * f;
  s.y = (s.task === 1 ? 2.06 : 1.38) * sin(f * PI);
  if (s.active > dt) return;
  s.active = s.y = 0;
  if (!s.aimed || abs(s.dest - aim.x) > (s.gentle ? 1.35 : 1.14) || (fork && s.task === 3)) {
    s.strike(s.x, s.z);
    s.blast(s.x, s.z, "splash");
    s.fallTime = 0.58;
    s.falls++;
    return;
  }
  if (!s.score(aim.x, aim.z)) {
    s.x = s.from;
    s.z = s.takeoff;
    return;
  }
  s.x = aim.x;
  s.z = aim.z;
  s.trail++;
  if (fork) {
    s.shield = min(s.shield + 1, 3);
    s.event("guard");
  }
  // A spring leaf launches a second arc across the current.
  if (s.task === 1 && !fork && s.cargo !== 3) {
    s.from = s.x;
    s.takeoff = s.z;
    s.dest = s.x > 0 ? s.x - 2.15 : s.x + 2.15;
    s.active = 0.64;
    s.aimed = true;
    q.x = s.dest;
    q.z = max(1.15, s.z - 2.42);
    s.event("jump");
    // The landing rock is inert.
    s.cargo = 3;
    return;
  }
  s.pan = max(0, 9.8 - s.z);
  if (!s.pan) s.next();
}

export function crossing(s: Run, dt: number, u: Input, tap: boolean, dx: number, dz: number) {
  const fordZ = ford(s),
    raft = s.task === 3,
    atRaft = raft && abs(s.z - fordZ) < 0.35;
  for (const b of s.foes) {
    if (raft && abs(b.z - fordZ) < 0.45) continue;
    const train = s.task === 2 && abs(b.z - s.refuge) < 0.4;
    const len = train ? 18 : 13;
    if (s.task === 1 && signal(s)) {
      b.x = sign(b.vx) * min(6.4, abs(b.x + sign(b.vx) * 6.5) * 0.04 + 6.1);
    } else
      b.x =
        ((b.x +
          b.vx * dt * s.difficulty * (train ? 1.85 : 1) * (1 + 0.21 * s.current * sign(b.vx)) +
          len * 1.5) %
          len) -
        len * 0.5;
  }
  if (atRaft) s.x = clamp(ferry(s));
  if (!s.clock && (tap || u.aim || abs(dx) + abs(dz) > 0.1)) {
    const side = u.aim ? abs(u.x - s.x) > 1 : !!dx;
    const step = u.aim ? sign(u.z - s.z) : dz || -1;
    if (side && !atRaft) s.x = clamp(s.x + 1.45 * sign(dx));
    else if (!u.aim || abs(u.z - s.z) > 0.32 || tap) {
      const stop = (s.island ? s.z < s.refuge + 1.8 : s.z < 3.1) && abs(s.x - s.crossing) > 1;
      if (!stop || step > 0 || atRaft) {
        const next = max(1.25, min(10.85, s.z + sign(step) * 1.6));
        if (raft && abs(next - fordZ) < 0.35 && abs(s.x - ferry(s)) > 1.45) {
          s.blast(s.x, next, "splash");
          s.strike(s.x, next);
          s.z = 10.85;
        } else s.z = next;
      }
    }
    s.clock = 0.24;
  }
  s.y = 0.47 * sin((PI * s.clock) / 0.24);
  const car = s.foes.find(
    (b) => abs(b.x - s.x) < (s.task === 2 && abs(b.z - s.refuge) < 0.4 ? 2.42 : 1.2) && abs(b.z - s.z) < 0.57,
  );
  if (car && !atRaft && !(s.task === 1 && signal(s))) {
    if (!s.inv) {
      s.strike();
      s.inv = max(s.inv, s.gentle ? 4.8 : 2.65);
      s.z = 10.85;
    } else if (!s.recoil) {
      s.blast(car.x, car.z, "guard");
      s.recoil = 0.17;
      car.x += sign(car.vx) * 1.46;
    }
  }
  if (s.z <= 1.4 && abs(s.x - s.crossing) < 1 && s.score(s.x, s.z)) {
    s.z = 10.85;
    s.trail++;
  }
}
