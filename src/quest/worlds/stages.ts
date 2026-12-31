import { strip } from "./rally";
import type { View } from "./view";
import { center, sentry } from "./labyrinth";
import { obstacle, perch, windowStart } from "./jungle";
const { max, abs, sin, cos, PI } = Math;

export function vault(v: View) {
  const s = v.run,
    r = s.room!;
  // Project both ends. An elevated, foreshortened stone must agree
  // with the wall at both corners even in a short landscape viewport.
  for (const a of s.walls) {
    const flat = a.w > a.d;
    const o = v.put("stonework", a.x, a.z, 1, 0.17, flat ? 0 : PI / 2);
    const dx = v.modelScale;
    v.project(a.x, a.z - a.d / 2);
    const near = v.sy;
    v.project(a.x, a.z + a.d / 2);
    const dz = abs(v.sy - near);
    if (!flat) o.rotation.order = "ZXY";
    o.scale.set(flat ? dx * a.w : dz * 1.015, dx * 0.77, flat ? dz : dx * a.w);
    if (!flat) {
      // Align vertical seams with the projected column instead of the camera axis.
      const z0 = v.sy,
        x0 = v.sx;
      v.project(a.x, a.z - a.d / 2);
      o.rotation.y = -PI / 2 + Math.atan2(x0 - v.sx, z0 - v.sy);
    }
  }
  for (const side of [-1, 1])
    for (const row of [0.53, 11.46]) {
      v.put("brazier", 4.78 * side, row, 0.59, 0.28, s.t * 1.9);
      v.put("glowff9f3f", 4.78 * side, row, 0.65 + 0.09 * sin(6 * s.t), 0.16);
    }
  for (const coin of r.coins) {
    v.put("goldBall", coin.x, coin.z, 0.39, 0.37, s.t * 3);
    v.shadow(coin.x, coin.z, 0.3);
  }
  r.traps.forEach((p, i) => {
    if (p.cool) return;
    const a = center(r, p.a),
      b = center(r, p.b),
      c = sentry(s, p, i);
    v.line(a.x, a.z, b.x, b.z, "7b3036", 0.08);
    v.put("blade", c.x, c.z, 0.82, 0.33, s.t * 4);
  });
  const end = center(r, r.exit);
  if (!s.hasKey) {
    v.put("arch", end.x, end.z, 0.83, 0.34);
    const location = center(r, r.key);
    for (const i of r.plates ?? []) {
      const p = center(r, i);
      v.put("switchPad", p.x, p.z, 0.79, 0.18);
    }
    if (r.plates?.length) v.put("arch", location.x, location.z, 0.65, 0.39);
    v.put("key", location.x, location.z, 0.94, 0.5 + 0.14 * sin(s.t * 3), -0.71 + 0.2 * sin(s.t * 3));
  } else {
    for (let j = 0; j < 3; j++) v.ring(end.x, end.z, 0.22 + (0.54 * ((j + s.t * 1.8) % 3)) / 3, "1ffada");
    v.put("gem", end.x, end.z, 0.53, 0.5, s.t * 2);
  }
  const q = s.target;
  v.ring(q.x, q.z, 0.62 + 0.06 * sin(s.t * 5), s.hasKey ? "26ffcd" : "ffc528");
  if (s.gentle && s.timeSincePoint > 2.7) {
    const h = s.hint();
    for (let j = 1; j < 4; j++) {
      const f = ((j + s.t * 2) % 3) / 3;
      v.put("sparkfff4a2", s.x + f * (h.x - s.x), s.z + f * (h.z - s.z), 0.086, 0.28);
    }
  }
}

export function forest(v: View) {
  const s = v.run;
  for (let j = 0; j < 5; j++) {
    const x = ((((j * 4.6 - s.scroll * 0.32) % 23) + 23) % 23) - 11.5;
    v.put("trunk", x, 6 + sin(j) * 1.35, 0.64 + 0.31 * sin(j), -1.32, 0.08 * sin(j), 0, 0, 2.85);
  }
  for (let j = 0; j < 7; j++) {
    const x = ((((j * 3.28 - s.scroll * 0.57) % 23) + 23) % 23) - 11.5;
    v.put("canopy", x, -1.45 + 0.25 * sin(j), 1.11, -0.4, j * 0.71);
    v.put("crownLeaf", x, 13.23 + 0.67 * cos(j), 1.42 + 0.42 * cos(j), 0.5, j * 0.73);
  }
  if (s.duel.active) return;
  for (let j = max(0, s.grove - 2); j <= s.grove + 2; j++) {
    const p = perch(s, j),
      x = p.x - s.scroll;
    if (abs(x) > 12) continue;
    if (p.kind) {
      v.put(p.kind === 2 ? "spring" : "perch", x, p.low + 1.11, 1, 0.11, 0, 0, 0, 1.25);
      v.line(x - 1.4, p.low + 1.47, x - 1.9, 13, "573831", 0.61);
      v.line(x - 1.27, p.low + 1.52, x - 1.77, 13, "987347", 0.15);
      v.put("crownLeaf", x - 1.24, p.low + 2.42, 0.71, 0.32, s.t * 0.21);
    } else {
      v.put("bough", x, p.top, 1, 0.16);
      const a =
        j === s.grove && s.latched && !s.pan
          ? s.rope
          : j >= s.grove
            ? 1.02 * sin(-0.91)
            : 0.91 * cos(s.t * 3);
      const held = j === s.grove && s.latched;
      // Project the raised hand of the painted climbing pose, including
      // the swing rotation. Keep the strand in the same plane as the grip.
      const roll = held && !s.pan ? s.rope * 0.67 : 0;
      const pitch = (v.w * v.width) / (11 * v.h * v.step);
      const tx = held ? s.x + 0.42 * cos(roll) - 0.74 * sin(roll) : x + p.length * sin(a) + 0.42;
      const tz = held
        ? s.z - (0.74 * cos(roll) + 0.42 * sin(roll)) * pitch
        : p.top + p.length * cos(a) + 0.69;
      v.line(x, p.top, tx, tz, "58370c", 0.145);
      v.line(x + 0.032, p.top, tx + 0.032, tz, "c4d53b", 0.066);
      for (let i = 1; i <= 3; i++)
        v.put("crownLeaf", x + (tx - x) * i * 0.19, p.top + (tz - p.top) * i * 0.19, 0.14, 0.27, i * 1.9);
      v.ring(tx, tz, 0.16, "e0c578");
    }
  }
  if (s.latched && !s.pan) {
    const p = s.perch;
    const step = (d: number) => {
      const a = windowStart(s) + d;
      return p.kind
        ? [p.x - s.scroll + p.back * a, p.low + 1]
        : [p.x - s.scroll + p.length * sin(1.02 * a), p.top + p.length * cos(1.02 * a) + 2.57];
    };
    const [x, z] = step(0),
      [u, y] = step(0.37);
    v.line(x, z, u, y, "54ff96", 0.18);
    if (s.releaseWindow) {
      for (let j = 1; j <= 4; j++) {
        const f = j / 5,
          t = (p.kind === 2 ? 0.94 : 0.74) + 0.08 * sin(s.grove + s.map.level);
        v.put(
          "sparkffefad",
          s.x + (s.target.x - s.x) * f,
          s.z + (s.target.z - s.z) * f - (p.kind === 2 ? 12.5 : 15) * f * (1 - f) * t * t,
          0.103,
          0.48,
        );
      }
    }
  }
  if (!s.pan) {
    const a = obstacle(s);
    if (!s.fallTime)
      v.put(a.high ? "hornet" : "thorns", a.x, a.z, 0.88, 0.48, a.high ? 0.21 * sin(s.t * 10) : 0.04);
    const c = s.releaseWindow ? "36ffab" : "ffc443";
    v.ring(s.target.x, s.target.z, 0.51 + 0.036 * sin(s.t * 6), c);
    v.put("gem", s.target.x, s.target.z, 0.44, 0.72, s.t * 2);
  }
}

export function speedway(v: View) {
  const s = v.run;
  for (let i = 0; i < 16; i++) {
    const z = ((i + s.travel * 0.38) % 16) - 2;
    for (const a of [-1, 1]) {
      v.line(4.69 * a, z, 4.69 * a, z + 1.02, i % 2 ? "fff5ed" : "ef2b23", 0.32);
      if (i % 2 === 0) {
        const f = v.roadScale(z);
        const stand = (i + s.stage + s.map.land) % 8 === 0 || i === 6 || i === 8;
        const k = stand ? "stand" : "cypress";
        v.put(k, (stand ? 6.34 : 6.39) * a, z, f * (stand ? 0.97 : 0.91), 0.05, a > 0 ? PI : 0);
      }
      if (i % 4 === 1) v.put("apex", 5.48 * a, z, 0.93 * v.roadScale(z), 0.17, (a * PI) / 2);
    }
  }
  const zone = strip(s);
  if (zone) {
    const { x, z, gravel } = zone;
    if (gravel) {
      for (let i = 0; i < 5; i++) {
        const dz = z + (i - 2) * 0.39;
        v.line(x - 1.14, dz, x + 1.14, dz, i % 2 ? "ac5634" : "d68c3f", 0.48);
      }
      for (let i = 0; i < 9; i++)
        v.put("rock", x + ((i % 3) - 1) * 0.76 + 0.14 * sin(i), z + 0.65 * cos(i * 4), 0.16, 0.16);
    }
    for (let i = 0; i < 3; i++)
      for (const d of [-1, 1]) {
        const dz = z + (i - 1) * 0.62;
        v.line(x + d * 1.07, dz + 0.4, x, dz - 0.14, gravel ? "ffe192" : "24ffcd", 0.24);
      }
  }
  const left = (s.finish - s.distance) * 0.33;
  if (left < 11) v.put("flag", 0, s.z - left, v.roadScale(s.z - left), 0.08);
  if (s.speed > 13) {
    for (const side of [-1, 1])
      v.line(
        s.x + 0.45 * side,
        s.z + 0.8,
        s.x + 0.45 * side - s.angle,
        s.z + (s.boost ? 3.15 : 1.62),
        s.boost ? "23ffff" : "fb9e21",
        0.082,
      );
  }
  for (const b of s.foes) {
    if (b.z < -1 || b.z > 14) continue;
    const scale = v.roadScale(b.z) * 0.88;
    v.shadow(b.x, b.z, scale * 0.82);
    v.put(
      "rival" + b.kind,
      b.x,
      b.z,
      scale,
      0.36,
      b.cool ? 0.3 * s.spin : b.lane !== undefined ? 0.14 * Math.sign(b.lane - b.x) : 0,
    );
  }
}

export function effects(v: View) {
  for (const hit of v.run.impacts) {
    const { x, z, kind, t } = hit,
      f = t / 0.68;
    const shield = kind === "guard",
      water = kind === "splash",
      cold = shield || water,
      chip = kind === "chip";
    const radius = (chip ? 0.56 : shield ? 0.93 : 1.31) * v.roadScale(z);
    const col = cold ? "62ffff" : chip ? "ffe1ae" : "ff8324";
    if (f < 0.54) {
      const o = v.put(
        chip ? "dust" : cold ? "iceburst" : "burst",
        x,
        z,
        radius * (0.54 + 0.61 * sin((PI * f) / 0.54)) * (1 - f),
        1.29,
        3 * f,
      );
      o.quaternion.copy(v.eye.quaternion);
      o.rotateX(PI / 2);
      o.rotateY(3 * f);
    }
    if (f < 0.47 && !chip) v.ring(x, z, radius * (0.27 + 2.95 * f), col);
    if (!chip && !cold && f > 0.21 && f < 0.82)
      v.put("smoke", x, z - 0.71 * f, radius * (0.33 + 0.55 * sin((f - 0.21) * 5)), 0.79, f * 2);
    for (let i = 0; i < (v.legacy ? 7 : 11); i++) {
      const a = i * 2.4 + z,
        d = radius * (0.46 + (0.78 + 0.16 * (i % 4)) * (1 - (1 - f) ** 3));
      v.put(
        "spark" + (i % 2 ? col : "fff8bc"),
        x + cos(a) * d,
        z + sin(a) * d + 1.36 * f * f - 0.7 * f,
        (1 - f) * 0.14,
        1.04 + sin(PI * f) * 0.69,
        a - PI / 2,
        0,
        0,
        1 + 2 * (1 - f),
      );
    }
  }
}
