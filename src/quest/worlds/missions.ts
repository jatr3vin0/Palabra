import type { Run, Input } from "./run";
import { bank, bay, cover, nextRelay, pass } from "./courses";
const { sin, cos, min, max, hypot, abs } = Math;
const clamp = (x: number) => min(4, max(-4, x));
export function fireSite(s: Run) {
  return { x: (((s.hits * 5 + s.stage) % 7) - 3) * 1.17, z: 2.22 + (s.hits % 3) * 1.16 };
}
export function helicopter(s: Run, dt: number, u: Input) {
  const q = s.target;
  if (s.task === 3 && !s.carrying) q.x = clamp(q.x + dt * (1.5 * cos(s.t * 1.45) + s.current * 1.1));
  if (s.task === 1 && !s.carrying) {
    q.x = s.approach * 3.15;
    q.z = 9.25;
    const a = fireSite(s);
    if (hypot(s.x - a.x, s.z - a.z) < 0.91 && !s.recoil) {
      s.strike(a.x, a.z);
      s.z = a.z + 1.1;
    }
  }
  if (s.task === 2 && s.carrying && s.cargo === 1) q.z = 6 + 2.35 * sin(s.t * 0.75);
  if (s.task === 3 && s.carrying) q.x = 2.67 * sin(s.t * 0.74);
  const close = hypot(q.x - s.x, q.z - s.z) < 1.23;
  s.lock = close ? s.lock + dt * (u.fire ? 1.65 : 1) : 0;
  if (s.lock < 0.77) return;
  if (s.carrying) {
    if (s.task === 2 && s.cargo < 2) {
      s.cargo++;
      s.event("flip");
      q.x = -q.x;
      q.z = 10.4;
      s.lock = 0;
    } else {
      if (s.task === 1) s.blast(q.x, q.z, "splash");
      s.cargo = 0;
      s.success();
    }
  } else {
    s.carrying = true;
    s.lock = 0;
    s.cargo = 1;
    if (s.task === 1) {
      Object.assign(q, fireSite(s));
    } else {
      q.x = q.x >= 0 ? -3.4 : 3.4;
      q.z = 10.1;
    }
    s.event("flip");
  }
}
// An unpowered shock wave reaches only close pursuers. The other three
// circuits need charge from the arena itself, or a pursuer caught in a trap.
export function circuit(s: Run, dt: number, u: Input, tap: boolean) {
  const p = nextRelay(s);
  const near = hypot(s.x - p.x, s.z - p.z) < 1.18;
  if ((s.task === 1 || s.task === 3) && near && s.inputTime > 0) {
    if (!s.carrying) {
      s.carrying = true;
      s.event("power");
      s.impact(p.x, p.z);
    } else if (s.task === 3 && s.score(p.x, p.z)) {
      s.carrying = false;
      s.active = 0.52;
    }
  }
  if ((tap || u.fire) && !s.cool) {
    if (s.task === 0 && tap) {
      s.active = 0.43;
      s.cool = 0.8;
      s.event("jump");
    }
    if (s.task === 1 && s.carrying && s.score(s.x, s.z)) {
      s.active = 0.6;
      s.cool = 0.75;
      s.carrying = false;
    }
    if (s.task === 2 && near) s.lock = 1.4;
  }
  s.lock = max(0, s.lock - dt);
  for (let i = s.foes.length - 1; i >= 0; i--) {
    const f = s.foes[i];
    const trap = s.task === 2 && s.lock > 0;
    const a = Math.atan2((trap ? p.z : s.z) - f.z, (trap ? p.x : s.x) - f.x);
    const speed = (trap ? 6.8 : 2.08) * s.difficulty;
    f.x += dt * cos(a) * speed;
    f.z += dt * sin(a) * speed;
    const d = hypot(s.x - f.x, s.z - f.z);
    const caught = trap && hypot(p.x - f.x, p.z - f.z) < 1.72;
    if (caught || (s.active && d < 3.12)) {
      if (caught || s.task === 0) s.score(f.x, f.z);
      else s.blast(f.x, f.z, "blast");
    } else if (d < 0.75) s.strike(f.x, f.z);
    else continue;
    s.foes.splice(i, 1);
  }
}
export function salvage(s: Run, dt: number, u: Input) {
  const q = s.target;
  if (!s.carrying) {
    q.x = clamp(q.x + dt * (0.65 + s.part * 0.44) * sin(s.t));
    q.z = min(10.1, max(1.25, q.z + dt * 1.15 * cos(s.t * 0.9)));
  }
  if (s.task === 3) {
    const a = Math.atan2(s.z - 6, s.x);
    s.vx -= sin(a) * dt * 2.29;
    s.vz += cos(a) * dt * 2.29;
  }
  if (hypot(s.x - q.x, s.z - q.z) < 1.12) {
    const slow = hypot(s.vx, s.vz) < 2.55;
    if (s.task === 1 && !s.carrying) {
      s.carrying = true;
      s.event("flip");
      Object.assign(q, bank(s));
    } else if (s.task === 2 && !s.cargo) {
      s.cargo = 1;
      s.blast(q.x, q.z, "blast");
      for (const side of [-1, 1])
        s.foes.push({ x: q.x + side * 1.1, z: q.z, vx: side * 2.8, vz: -1, t: 0, kind: 4 });
      q.x = clamp(q.x > 0 ? q.x - 2.35 : q.x + 2.35);
    } else if ((s.task !== 3 && !s.carrying) || slow || u.fire) {
      if (s.score(q.x, q.z)) {
        s.carrying = false;
        s.cargo = 0;
        s.next();
      }
    }
  }
  for (let i = s.foes.length - 1; i >= 0; i--) {
    const b = s.foes[i];
    if (b.kind === 4 && b.t > 2.5) {
      s.foes.splice(i, 1);
      continue;
    }
    b.x = ((b.x + (b.vx + s.current * 1.45) * dt + 15) % 10) - 5;
    b.z = (b.z + b.vz * dt + 12) % 12;
    if (s.contact(b.x, b.z, b.kind === 4 ? 0.32 : 0.56)) {
      s.strike(b.x, b.z);
      s.vx *= -0.38;
      s.vz *= -0.38;
      b.x = ((b.x + 10) % 10) - 5;
      b.vx *= -1;
      b.vz *= -1;
    }
  }
}
export function pods(s: Run, dt: number) {
  if (s.carrying && abs(s.z - bay(s)) < 1 && s.x < -2.37 && s.score(s.x, s.z)) {
    s.carrying = false;
    s.event("power");
  }
  for (const b of s.foes) {
    b.x += b.vx * s.difficulty * dt * (1 + 0.22 * s.current);
    if (s.task === 3 || s.task === 1) b.z += dt * 1.32 * sin(b.t * 3);
    if (abs(s.z - b.z) > 1 || abs(s.x - b.x) > 1) continue;
    if (s.carrying) {
      s.impact(b.x, b.z);
      b.x = -7;
      continue;
    }
    if (b.kind === 0 && !s.active) s.strike(b.x, b.z);
    else if (s.task === 1 && b.kind === 1) {
      s.carrying = true;
      s.event("flip");
      s.impact(b.x, b.z);
    } else if (s.task === 3 && b.kind === 1 && !s.cargo) {
      s.cargo = 1;
      s.event("power");
      s.impact(b.x, b.z);
    } else if (s.task !== 2 || b.kind === 0) {
      if (s.score(b.x, b.z)) s.cargo = 0;
    } else {
      s.boost = 3;
      s.impact(b.x, b.z);
    }
    b.x = -7;
  }
}
export function base(s: Run, dt: number, u: Input, tap: boolean) {
  const q = s.target;
  if (s.task === 3) {
    const behind = s.z > 8.6 && abs(s.x - cover(s)) < 1.65;
    if (behind && !s.lock) {
      s.lock = 4;
      s.event("guard");
    }
    if (s.lock) s.lock = max(0, s.lock - dt);
    s.block = behind ? 0.2 : 0;
  } else if (s.task === 2) {
    const a = pass(s);
    if (!s.carrying && hypot(s.x - a.x, s.z - a.z) < 1.12) {
      s.carrying = true;
      s.event("power");
      s.impact(a.x, a.z);
    }
  } else if (s.task === 0) q.x = clamp(q.x + dt * (1.5 * sin(s.t * 1.35) + s.current * 1.21));
  if (!s.block && (tap || u.fire) && !s.fireAt) {
    s.fire(s.x, s.z, 0, -12, 1);
    s.fireAt = s.boost ? 0.19 : 0.31;
  }
  for (let j = s.shots.length - 1; j >= 0; j--) {
    const b = s.shots[j];
    if (hypot(b.x - q.x, b.z - q.z) > 1.09) continue;
    if ((s.task === 1 && s.fractures < 2) || (s.task === 2 && !s.carrying) || (s.task === 3 && !s.lock)) {
      s.shots.splice(j, 1);
      s.blast(b.x, b.z, "chip");
      if (s.task === 1) s.fractures++;
    } else if (s.score(q.x, q.z)) {
      s.carrying = false;
      s.shots = [];
      s.fractures = 0;
      s.next();
      break;
    }
  }
}
export function bombard(s: Run, dt: number, u: Input, tap: boolean) {
  const q = s.target;
  q.z += dt * (s.task === 3 ? 3.1 : 1.95) * s.difficulty;
  if (s.task === 1 || s.task === 3) q.x = clamp(q.x + dt * 1.59 * sin(q.z));
  if ((u.fire || tap) && !s.fireAt) {
    s.fire(s.x, s.z, 0, -4, 6);
    s.fireAt = 0.68;
    if (s.task === 2) s.watch = 1.5;
  }
  for (let j = s.shots.length - 1; j >= 0; j--) {
    const b = s.shots[j];
    if (b.t < 0.55 || b.t > 0.95 || hypot(b.x - q.x, b.z - q.z) > 1.35) continue;
    if (s.task === 1 && s.fractures === 0) {
      s.fractures = 1;
      s.blast(q.x, q.z, "chip");
      s.shots.splice(j, 1);
      q.z = max(0.4, q.z - 1.75);
      q.x = clamp(-q.x * 0.86);
    } else if (s.score(q.x, q.z)) {
      s.shots = [];
      s.fractures = 0;
      s.next();
      break;
    }
  }
  if (s.contact(q.x, q.z, 0.59) || q.z > 11.6) {
    s.strike(q.x, min(q.z, 11.42));
    s.fractures = 0;
    s.next();
  }
}
