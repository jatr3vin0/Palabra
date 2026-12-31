import type { View } from "./view";
import { ridge, deck } from "./trails";
import { fireSite } from "./missions";
import { spread } from "./escorts";
import { bank, bay, cover, pass, sideStone, ford, ferry, signal, nextRelay, wallOpen } from "./courses";
const { abs, sin, cos, PI, max } = Math;

function cliffPath(v: View) {
  const s = v.run,
    p = ridge(s),
    q = s.target;
  const gap = s.task === 0 ? 1.25 : 0;
  for (let j = 0; j <= 23; j++) {
    const z = ((j * 0.64 + q.z + 15.36) % 15.36) - 1;
    if (z < -0.25 || z > 13.4 || (!s.course && abs(z - q.z) < gap)) continue;

    const landing = s.course && abs(z - s.z) < 1.9;
    const x = landing ? 0 : deck(s, z);
    const bridge = s.task === 1 && abs(z - q.z) < 2.86;
    const a = v.put("plank", x, z, landing ? 3.55 : bridge ? 0.98 : 1.25, 0.02);
    // Measure plank depth on the projected trail, including in landscape.
    v.project(x, z - 0.32);
    const far = v.sy;
    v.project(x, z + 0.32);
    a.scale.z = abs(v.sy - far) / 0.6;
    if (landing) {
      a.scale.y *= 0.34;
      continue;
    }
    if (z > q.z + 1.45 && z < 12.6) {
      for (const side of [-1, 1]) {
        const edge = x + side * (bridge ? 1.36 : 1.74);
        const post = v.put("post", edge, z, 0.38, 0.39);
        post.scale.y *= 1.8;
      }
    } else if (bridge || j % 2 === 0) {
      for (const side of [-1, 1]) v.put("sparkffed91", x + (bridge ? 1.31 : 1.72) * side, z, 0.11, 0.24);
    }
  }
  if (s.task === 2) {
    for (const side of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const x = q.x + (2.44 + i * 1.4) * side;
        if (abs(x) < 5.2) v.put("rock", x, q.z, 0.88, 0.66, s.t + side);
      }
  }
  if (s.task === 3) v.put("timber", q.x, q.z, 1.04, 0.47);
  v.line(q.x - 1.4, q.z, q.x + 1.4, q.z, p.jump ? "ffae21" : "40ffbd", 0.18);
  for (const a of [-1, 1]) v.put("post", q.x + 1.51 * a, q.z, 0.66, 0.49);
}
export function features(v: View) {
  const s = v.run,
    { id, task: k, target: q, t, x, z } = s;
  if (s.dogfight && s.rescue.kind >= 0 && !s.boss && !s.course) {
    const b = s.rescue;
    if (id === "aviones") {
      if (k === 1) {
        v.put("person", b.x, b.z, 0.67, 0.69);
        v.put("parachute", b.x, b.z - 0.58, 0.78, 1.2);
        v.ring(b.x, b.z, 1.07, "31ffc8");
      } else {
        v.put(k === 2 ? "carrier" : "foe", b.x, b.z, k === 2 ? 1.2 : 1.35, 0.59, PI);
        for (let j = s.fractures; j < (k === 2 ? 3 : 2); j++)
          v.put("sparkff5522", b.x - 0.42 + j * 0.39, b.z - 0.94, 0.18, 0.47);
        if (k === 3 && b.z > 3 && b.z < 6) v.line(b.x, b.z, b.x, 11, "ff694a", 0.13);
      }
    } else {
      const wide = spread(s),
        good = s.shift === wide,
        col = good ? "3affba" : "ffb632";
      for (const i of [-1, 1]) {
        const xx = b.x + i * (wide ? 1.45 : 0.52);
        v.ring(xx, b.z, 0.56, col);
        v.line(xx, b.z - 0.86, xx, b.z + 0.6, col, 0.12);
      }
      if (k === 3) v.put("carrier", b.x, b.z, 0.63, 0.49);
      if (!good) v.put("beacon", b.x, b.z - 0.93, 0.45, 0.76);
    }
  }
  if (id === "aventura") cliffPath(v);
  if (id === "piedras") {
    if (!s.pan) {
      const side = sideStone(s);
      if (s.cargo !== 3 || !s.active) {
        v.put(k === 3 ? "cracked" : "stone", side.x, side.z, 0.91, 0.12);
        if (k !== 3) v.put("guard", side.x, side.z, 0.42, 0.6, t);
      }
      if (k === 2) for (const i of [-1, 1]) v.line(q.x + 0.75 * i, q.z, q.x + 1.32 * i, q.z, "30f6ff", 0.16);
    }
    if (s.trail > 0 && s.z < 10) v.put("stone", s.from, s.takeoff + max(0, s.z - q.z), 0.94, 0.02);
  }
  if (id === "calle") {
    if (k === 3) {
      const b = ford(s);
      v.line(-5.1, b, 5.1, b, "0076b1", 1.47);
      for (let i = 0; i < 8; i++) {
        const xx = ((i * 2.7 + t * 2.5) % 10) - 5;
        v.line(xx, b + 0.47 * sin(i), xx + 0.52, b + 0.47 * sin(i), "64eae3", 0.062);
      }
      v.put("raft", ferry(s), b, 0.94, 0.31);
    }
    if (k === 1) {
      for (const a of [-1, 1]) {
        v.put("post", a * 4.6, 2, 0.97, 0.57);
        v.put(signal(s) ? "spark43ff80" : "sparkff3529", a * 4.6, 1.68, 0.42, 1.19);
      }
    }
    if (k === 2)
      for (const a of [-1, 1]) v.line(-5, s.refuge + 0.4 * a, 5, s.refuge + 0.4 * a, "454355", 0.11);
  }
  if (id === "defensor") {
    if (k === 3 && !s.carrying) v.put("raft", q.x, q.z, 0.86, 0.15);
    if (s.carrying && k === 0) v.put("carrier", q.x, q.z, 0.92, 0.41);
    if (k === 3 && s.carrying) v.put("lighthouse", q.x, q.z - 0.42, 0.82, 0.38);
    if (k === 1) {
      const a = fireSite(s);
      v.put("glowff951c", a.x, a.z, 1.35 + 0.18 * sin(5 * t), 0.1);
      if (!s.carrying) {
        v.put("flame", a.x, a.z, 0.92, 0.57);
        v.put("glow16cceb", q.x, q.z, 1.7, 0.16);
        v.ring(a.x, a.z, 0.94, "ff4823");
      } else if (s.lock > 0) {
        for (let i = 0; i < 5; i++)
          v.put(
            "drop",
            x + 0.4 * sin(4 * i + t),
            z + 0.29 * cos(2.1 * i + t),
            0.24,
            1.5 - ((i * 0.3 + t * 3) % 1.45),
          );
      }
    }
    if (k === 2 && s.cargo === 2) v.put("freight", x + 0.38, z + 0.74, 0.49, 0.56);
    if (k === 0 && !s.carrying) v.put("lift", q.x, q.z, 1.2, 0.11);
    if (s.carrying) v.line(x, z, x, z + 0.99, "fbffdc", 0.07);
  }
  if (id === "tunel") {
    if (k === 2) for (let i = s.fractures; i < 2; i++) v.ring(q.x, q.z, 1.17 + i * 0.33, "ff6332");
    if (k === 1 || (k === 3 && !s.lock)) {
      const r = s.rail(q.vx);
      v.line(q.x, q.z, r * cos(q.vx), 6 + r * sin(q.vx), "82fff4", 0.16);
      v.ring(r * cos(q.vx), 6 + r * sin(q.vx), 0.86, "51fdda");
    }
  }
  if (id === "honda") {
    const a = k === 2 ? q.x + (q.x > 0 ? -1.35 : 1.35) : q.x,
      b = q.z + (k === 1 ? 1.26 : 0);
    v.put("spire", q.x, q.z, 0.89, 0.47);
    if (k === 0 && !s.fractures) v.put("spire", q.x, q.z - 0.64, 0.83, 1.36);
    if (k === 1 || k === 2) {
      v.line(a, b, q.x, q.z, "ffda63", 0.14);
      v.put(k === 1 ? "breakable" : "flame", a, b, 0.61, 0.37);
    }
    if (k === 3 && !wallOpen(s)) v.put("bunker", q.x, q.z + 0.26, 1.32, 1.2);
    v.ring(a, b, 1.03, k !== 3 || wallOpen(s) ? "ffdb49" : "ea374a");
  }
  if (id === "neon") {
    const a = nextRelay(s);
    if (k) {
      v.put(s.carrying ? "switchPad" : "plate", a.x, a.z, 1.16, 0.21);
      if (k === 2 && s.lock) v.ring(a.x, a.z, 1.7, "50ffca");
      if (k === 3) {
        v.put(s.carrying ? "plate" : "switchPad", -a.x, 12 - a.z, 0.98, 0.16);
        if (s.carrying) v.line(-a.x, 12 - a.z, x, z, "38ffff", 0.21);
      }
    }
    if (s.carrying) v.ring(x, z, 1.34, "ffbe34");
  }
  if (id === "meteoros") {
    if (k === 1) {
      const a = bank(s);
      v.put("plate", a.x, a.z, 1.14, 0.25);
      if (s.carrying) {
        v.put("gem", x, z + 0.94, 0.47, 0.51, t);
        v.line(x, z, x, z + 0.96, "ffc347", 0.12);
      }
    }
    if (k === 3)
      for (let i = 0; i < 10; i++)
        v.put("spark80e8ff", 1.52 * cos(t + i * 0.628), 6 + 1.52 * sin(t + i * 0.628), 0.16, 0.22);
  }
  if (id === "capsulas" && k === 1) {
    v.put("plate", -3.12, bay(s), 0.9, 0.12);
    if (s.carrying) v.put("freight", x - 0.66, z, 0.56, 0.65);
  }
  if (id === "capsulas" && k === 3 && s.cargo) v.put("gem", x - 0.91, z, 0.54, 0.48, t);
  if (id === "comando") {
    if (k === 1)
      for (let i = s.fractures; i < 2; i++) v.put("breakable", q.x, q.z + 0.76 + 0.71 * i, 1.12, 0.53);
    if (k === 2 && !s.carrying) {
      const a = pass(s);
      v.put("switchPad", a.x, a.z, 1, 0.27);
      v.line(a.x, a.z, q.x, q.z, "ffc416", 0.086);
    }
    if (k === 3) v.put("bunker", cover(s), 8.69, 1.53, 0.51);
  }
  if (id === "zona") {
    if (k === 1 && !s.fractures)
      for (const i of [-1, 1]) v.put("sub", q.x + 0.95 * i, q.z - 0.65, 0.55, 0.43);
    if (k === 2 && s.watch) v.ring(x, z, 1 + (1.5 - s.watch) * 4, "43fff8");
  }
}
export function targetMesh(v: View) {
  const s = v.run,
    k = s.task;
  switch (s.id) {
    case "defensor":
      return k === 1
        ? s.carrying
          ? "flame"
          : "drop"
        : k === 2 && s.cargo < 2
          ? "freight"
          : s.carrying
            ? "plate"
            : "person";
    case "piedras":
      return k === 1 && (!s.active || s.cargo !== 3) ? "lily" : "stone";
    case "meteoros":
      return k === 2 && !s.cargo ? "rock" : "gem";
    case "comando":
      return "turret";
    case "zona":
      return "sub";
    case "tunel":
      return k === 1 ? "freight" : k === 3 && !s.lock ? "rock" : "core";
    default:
      return "gem";
  }
}
export function lane(v: View, b: View["run"]["foes"][number]) {
  const { x, z, kind: k } = b;
  if (k === 1) {
    v.put("gem", x, z, 0.69, 0.64, b.t * 1.6);
    return;
  }
  if (k === 2) v.put("timber", x, z, 0.97, 0.26);
  if (k === 3) {
    for (const a of [-1, 1]) v.put("post", x + a * 1.22, z, 0.99, 0.52);
    v.put("breakable", x, z - 0.14, 1.4, 1.65);
  }
  if (k === 4) v.put("ramp", x, z, 1.41, 0.28, 0, 0, 0.4, 1.93);
  if (k === 0) for (const a of [-1, 1]) v.put("post", x + 1.24 * a, z, 0.97, 0.48);
  for (const j of [-1, 1]) {
    const xx = x + 3 * j;
    if (abs(xx) > 4) continue;
    v.put("breakable", xx, z, 1.35, 0.46);
  }
}
