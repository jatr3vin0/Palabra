import * as T from "three";
import { Batch, glow, pi } from "./valley";
import { tile } from "./vault";
import { retired } from "./trailEvents";
import type { City } from "./city";
import type { Frontier } from "./front";

const wood = 0x874323,
  gold = 0xe3a94e,
  iron = 0x324052,
  bone = 0xffdfa5,
  azure = 0x45dfed;
const stone = (r: number) => new T.DodecahedronGeometry(r);
function disk(
  b: Batch,
  x: number,
  y: number,
  z: number,
  r: number,
  color: number,
) {
  b.put(
    new T.CylinderGeometry(r, r, 0.09, 16),
    x,
    y,
    z,
    color,
    0,
    0,
    pi / 2,
    false,
  );
  b.put(
    new T.TorusGeometry(r, 0.06, 5, 16),
    x,
    y,
    z + 0.05,
    gold,
    0,
    0,
    0,
    false,
  );
}
function pillar(b: Batch, x: number, z: number, h: number, color: number) {
  b.post(x, h / 2, z, 0.22, 0.33, h, color, 8, false);
  for (const y of [0.2, h - 0.26, h])
    b.post(x, y, z, 0.42, 0.46, 0.22, gold, 8, false);
}
function arch(
  b: Batch,
  x: number,
  z: number,
  h: number,
  w: number,
  color: number,
) {
  for (const sign of [-1, 1]) pillar(b, x + sign * w, z, h, color);
  b.put(
    new T.TorusGeometry(w, 0.25, 5, 18, pi),
    x,
    h,
    z,
    color,
    0,
    0,
    0,
    false,
  );
  b.put(
    new T.TorusGeometry(w + 0.24, 0.07, 4, 18, pi),
    x,
    h,
    z,
    gold,
    0,
    0,
    0,
    false,
  );
}
function flame(b: Batch, x: number, y: number, z: number) {
  b.post(x, y, z, 0.51, 0.24, 0.44, iron);
  b.post(x, y + 0.19, z, 0.55, 0.55, 0.11, gold);
  for (let i = -1; i < 2; i++)
    b.put(
      new T.ConeGeometry(0.24, i ? 0.72 : 1.18, 5),
      x + i * 0.21,
      y + (i ? 0.47 : 0.74),
      z,
      i ? 0xff611a : 0xffdc60,
      -i * 0.27,
      0,
      0,
      false,
    );
}
function tree(b: Batch, x: number, z: number, size: number, color: number) {
  b.post(x, size * 0.43, z, 0.11, 0.42, size, wood, 7);
  for (let i = 0; i < 3; i++)
    b.put(
      stone(1).scale(0.36 * size, 0.28 * size, 0.29 * size),
      x + Math.cos(i * 2.1) * size * 0.23,
      size * (0.75 + i * 0.12),
      z + Math.sin(i * 2.1) * 0.6,
      color,
      i * 0.4,
      i * 0.9,
    );
}
function figure(b: Batch, coat: number) {
  b.post(0, 0.71, 0, 0.23, 0.47, 1.21, coat, 10, false);
  b.post(0, 1.09, 0, 0.34, 0.41, 0.33, coat, 10, false);
  b.post(0, 0.89, 0, 0.3, 0.31, 0.085, gold, 10, false);
  b.put(stone(0.318), 0, 1.49, -0.07, coat, 0, 0, 0, false);
  b.put(stone(0.24), 0, 1.46, 0.095, 0xd29461, 0, 0, 0, false);
  for (const side of [-1, 1]) {
    b.put(stone(0.033), side * 0.092, 1.48, 0.309, 0x372119);
    b.put(
      new T.CylinderGeometry(0.11, 0.145, 0.68, 7),
      side * 0.34,
      0.96,
      0,
      coat,
      side * 0.26,
      0,
      0,
      false,
    );
    b.put(stone(0.115), side * 0.42, 0.64, 0.03, 0xe3ac80);
  }
}
function lion() {
  const b = new Batch();
  b.put(stone(1).scale(1.35, 0.58, 0.65), -0.6, 1.01, 0, 0xe5a044);
  for (const x of [-1.29, 0.32])
    for (const z of [-0.31, 0.31]) {
      b.post(x, 0.48, z, 0.23, 0.16, 0.84, 0xd68b32);
      b.put(stone(0.25).scale(1.4, 0.72, 1), x + 0.1, 0.16, z, 0xf0b769);
    }
  for (let i = 0; i < 10; i++) {
    const a = i * 0.62832;
    b.put(
      stone(0.43),
      0.42,
      1.35 + 0.48 * Math.cos(a),
      0.49 * Math.sin(a),
      i % 2 ? 0x80321d : 0xad4c20,
    );
  }
  b.put(stone(0.62), 0.81, 1.49, 0, 0xf3ac45);
  for (const s of [-1, 1]) {
    b.put(stone(0.19), 0.78, 1.91, s * 0.38, 0xc55c29);
    b.put(stone(0.226), 1.32, 1.32, s * 0.15, bone);
    b.put(stone(0.089), 1.33, 1.65, s * 0.22, 0xffdd16, 0, 0, 0, false);
    b.put(stone(0.04), 1.41, 1.65, s * 0.22, 0x2f140b, 0, 0, 0, false);
  }
  b.put(stone(0.129), 1.49, 1.49, 0, 0x321d12);
  for (let j = 0; j < 8; j++)
    b.put(
      new T.TorusGeometry(0.145, 0.04, 4, 8),
      -1.45 - j * 0.23,
      0.74 - j * 0.07,
      0,
      gold,
      0,
      0,
      j % 2 ? 1.18 : 0,
      false,
    );
  return b.mesh();
}
export function trailView(v: City, group: T.Group, soft: T.Texture) {
  const items = v.trail.map((p) => {
    const b = new Batch();
    const kind = p.kind;
    const trap = kind === "fire" || kind === "drop" || kind === "lion";
    const tint = trap
      ? 0xff6824
      : kind === "heart"
        ? 0xff325d
        : kind === "ward"
          ? azure
          : 0xffcb39;
    if (trap) {
      for (let j = -3; j <= 3; j++) {
        b.block(
          j * 0.41,
          0.034,
          0,
          0.37,
          0.054,
          2.86,
          kind === "drop" ? wood : iron,
        );
        for (const z of [-1.23, 1.23])
          b.post(j * 0.41, 0.074, z, 0.05, 0.05, 0.035, gold, 6, false);
      }
      for (const z of [-0.74, 0, 0.74])
        b.block(0, 0.065, z, 1.85, 0.025, 0.08, tint, 0.0, 0.28, false);
    } else {
      b.post(0, 0.13, 0, 0.46, 0.56, 0.26, iron, 10);
      b.post(0, 0.29, 0, 0.49, 0.48, 0.066, gold, 10, false);
      if (kind === "heart") {
        for (const x of [-0.16, 0.16])
          b.put(stone(0.22), x, 0.85, 0, tint, 0, 0, 0, false);
        b.post(0, 0.61, 0, 0.355, 0.035, 0.47, tint, 8, false);
      } else if (kind === "purse") {
        b.put(stone(0.32), 0, 0.59, 0, 0xb76b2b);
        b.post(0, 0.91, 0, 0.19, 0.089, 0.2, gold, 8, false);
        disk(b, 0, 0.63, 0.3, 0.125, 0xffda41);
      } else {
        disk(b, 0, 0.81, 0, 0.41, 0x216fa5);
        b.block(0, 0.81, 0.08, 0.32, 0.32, 0.12, gold, pi / 4, 0, false);
      }
    }
    const obj = b.mesh(),
      lit = glow(soft, tint, trap ? 3 : 1.9);
    obj.position.set(p.x, 0, p.z);
    lit.position.set(p.x, 0.64, p.z);
    group.add(obj, lit);
    const beast = kind === "lion" ? lion() : null;
    if (beast) {
      beast.rotation.y = p.side === 1 ? pi : 0;
      group.add(beast);
    }
    return { p, obj, lit, beast, trap };
  });
  return (t: number, tier: number) => {
    for (const { p, obj, lit, beast, trap } of items) {
      const near =
        Math.hypot(p.x - v.x, p.z - v.z) < (tier > 1 ? 17 : 34) &&
        !v.below &&
        !v.above;
      obj.visible = near && !retired(v, p);
      lit.visible = obj.visible && (!trap || p.time > 0);
      if (!near) {
        if (beast) beast.visible = false;
        continue;
      }
      if (!trap) obj.rotation.y = Math.atan2(v.x - p.x, v.z - p.z);
      if (lit.visible)
        lit.material.opacity = 0.52 + 0.33 * Math.sin(t * (trap ? 15 : 3));
      if (beast) {
        beast.visible = !retired(v, p);
        beast.position.set(
          p.x + p.side! * (p.time ? 0.64 : 1.25 + 0.4 * Math.cos(t * 2)),
          0.055 * Math.sin(t * 4),
          p.z,
        );
      }
    }
  };
}

// One merged object per interactive landmark. Static decorations do not need
// their own draw calls. Keep the silhouettes readable with particles disabled.
export function districtView(v: Frontier, group: T.Group, soft: T.Texture) {
  const place = v.place!,
    n = v.n,
    s = v.memory;
  const parts: {
    mesh: T.Mesh;
    x: number;
    z: number;
    key: string;
    person: boolean;
  }[] = [];
  const lights: T.Sprite[] = [];
  const people: Record<number, string> = {
    5: "hpq",
    6: "g",
    7: "he",
    9: "ghqf",
    13: "hde",
    15: "ghq",
    17: "ghpq",
    18: "gpq",
  };
  const fixed = new Batch();
  const add = (b: Batch, k: string, x: number, z: number, person = false) => {
    const mesh = b.mesh();
    mesh.position.set(x, 0, z);
    group.add(mesh);
    parts.push({ mesh, x, z, key: k, person });
  };
  for (const [k, [col, row]] of Object.entries(place.points)) {
    if (k === "S" || k === "D") continue;
    const x = col * tile,
      z = row * tile,
      b = new Batch(),
      person = people[n].includes(k);
    const color = place.light;
    const l = glow(soft, color, 2.2, 2.2, 0.6);
    l.position.set(x, person ? 2.18 : 1.36, z);
    lights.push(l);
    group.add(l);
    if (person)
      figure(b, [0x387a83, 0x963748, 0x46508b, 0xbc6b32][k.charCodeAt(0) % 4]);
    else if (n === 5 && (k === "e" || k === "c")) {
      b.post(0, 0.5, 0, 0.67, 0.98, 1, 0x6a3e2e, 9);
      flame(b, 0, 1.23, 0);
      for (const i of [-1, 1]) pillar(fixed, x + i * 1.48, z, 3.9, 0xac6652);
      fixed.block(x, 4.3, z, 4.3, 1, 1.65, 0x6d3e33);
    } else if (n === 6 && (k === "c" || k === "f")) {
      b.post(0, 0.48, 0, 0.76, 0.92, 0.96, 0xdecba9, 12, false);
      b.post(0, 1.2, 0, 0.54, 0.38, 0.39, gold, 12, false);
      for (let i = 0; i < 8; i++)
        b.post(
          0.48 * Math.sin((i * pi) / 4),
          1.56,
          0.48 * Math.cos((i * pi) / 4),
          0.016,
          0.19,
          0.49,
          0xffcb51,
          5,
          false,
        );
    } else if (n === 7 && k === "c") {
      b.block(0, 3.9, 0, 0.54, 8, 0.5, wood);
      b.block(0, 5.9, 0, 4.45, 0.57, 0.52, wood);
      for (let j = 1; j < 4; j++)
        b.post(
          0,
          0.85 - j * 0.24,
          0,
          0.55 + j * 0.27,
          0.82 + j * 0.29,
          0.33,
          0xcaab83,
          8,
        );
      disk(b, 0, 5.86, 0.37, 0.21, gold);
    } else if (n === 13 && (k === "f" || k === "g")) {
      b.block(0, 0.82, 0, 2.84, 0.16, 1.2, wood);
      for (const u of [-1, 1])
        for (const t of [-1, 1]) {
          b.block(u, 0.4, t * 0.43, 0.12, 0.81, 0.13, wood);
          b.post(u * 0.86, 0.94, t * 0.29, 0.22, 0.15, 0.06, bone, 10, false);
        }
      b.block(0, 0.95, 0, 0.61, 0.052, 1.42, 0xa32c3c);
      b.put(stone(0.28).scale(1.3, 0.58, 0.9), 0, 1.08, 0, 0xd98224);
      b.block(0, 0.48, -1.02, 0.75, 0.12, 0.76, wood);
      b.block(0, 0.84, -1.36, 0.75, 1.5, 0.12, wood);
    } else if (n === 15 && k === "e") {
      for (const x1 of [-1, 1])
        for (const z1 of [-1, 1]) b.block(x1, 1.55, z1, 0.14, 3.1, 0.14, gold);
      for (const y of [0, 3.1]) b.block(0, y, 0, 2.45, 0.22, 2.48, iron);
      for (const x1 of [-0.72, 0.72]) b.block(x1, 5, 0, 0.05, 4, 0.05, gold);
    } else if (n === 17 && "abcde".includes(k)) {
      pillar(b, 0, 0, 1.66, 0xb5ac92);
      disk(b, 0, 2.58, 0, 0.74, 0x97ddfc);
      for (let i = 0; i < 8; i++)
        b.put(
          new T.OctahedronGeometry(0.18),
          Math.sin((i * pi) / 4) * 0.8,
          2.58 + Math.cos((i * pi) / 4) * 0.8,
          0,
          gold,
        );
    } else if (n === 18 && "abcd".includes(k)) {
      arch(fixed, x, z, 3.5, 2.22, 0xb297b5);
      b.post(0, 0.97, 0, 0.11, 0.16, 1.94, wood);
      b.block(0, 1.65, 0, 1.64, 0.48, 0.18, 0xc48851);
      b.block(0.8, 1.65, 0, 0.47, 0.47, 0.18, 0xe0a747, pi / 4);
      if (k === "a")
        for (let j = 0; j < 4; j++)
          b.post(
            0,
            2 + j * 0.08,
            0,
            0.22 + j * 0.067,
            0.2 + j * 0.07,
            0.1,
            wood,
            10,
          );
      if (k === "c") b.put(stone(0.48), 0, 2.29, 0, 0xfffcdd, 0, 0, 0, false);
      if (k === "d") tree(fixed, x + 1.9, z, 3.1, 0x744054);
    } else if (n === 18 && k === "e") {
      for (let i = 0; i < 15; i++)
        b.block(
          Math.sin(i * 0.419),
          0.56,
          Math.cos(i * 0.419),
          0.42,
          1.14,
          0.29,
          0xad9aab,
          0,
          i * 0.419,
        );
    } else if (n === 15 && "ap".includes(k)) {
      for (let i = -3; i <= 3; i++)
        b.put(
          new T.OctahedronGeometry(0.42).scale(1, 2.8, 1),
          i * 0.33,
          0.76,
          0.21 * Math.sin(i),
          i % 2 ? 0x549cd3 : 0xc1fbfe,
          -i * 0.21,
          0,
          0,
          false,
        );
    } else {
      b.post(0, 0.31, 0, 0.48, 0.62, 0.62, place.stone, 9, false);
      b.post(0, 0.65, 0, 0.59, 0.56, 0.13, gold, 9, false);
      if ("bdr".includes(k)) {
        b.put(new T.TorusGeometry(0.45, 0.077, 6, 12), 0, 1.22, 0, gold);
        for (let i = 0; i < 3; i++)
          b.block(0, 1.22, 0, 0.89, 0.061, 0.067, gold, (i * pi) / 3);
      } else {
        b.put(
          new T.OctahedronGeometry(0.43),
          0,
          1.14,
          0,
          color,
          0,
          0,
          0,
          false,
        );
        b.post(0, 0.75, 0, 0.29, 0.2, 0.14, iron);
      }
    }
    add(b, k, x, z, person);
  }
  const X = 12 * tile;
  const detail = new Batch();
  if (n === 5) {
    for (const z of [20, 15, 10, 6]) {
      arch(fixed, X, z * tile, 3.45, 2.12, 0xdf8e5f);
      for (const i of [-1, 1])
        flame(fixed, X + i * 1.96, 2.23, z * tile + 0.53);
    }
    for (let i = -5; i <= 5; i++)
      detail.block(i * 0.4, 1.65, 0, 0.18, 3.3, 0.21, wood);
    add(detail, "dust", X, 12 * tile);
  } else if (n === 6) {
    for (let i = 0; i < 14; i++) {
      const a = (i * pi) / 7,
        x = X + Math.sin(a) * 9,
        z = 13 * tile + Math.cos(a) * 9;
      pillar(fixed, x, z, 4.9, bone);
      fixed.block(x, 5.27, z, 4.18, 0.5, 0.67, bone, 0, a, false);
      tree(detail, x - X, z - 13 * tile, 3.8, i % 2 ? 0xef9174 : 0x61af64);
    }
    add(detail, "flowers", X, 13 * tile);
    const pool = new Batch();
    pool.post(0, 0.09, 0, 5.9, 5.9, 0.14, 0x41bcca, 36, false);
    for (let i = 0; i < 6; i++)
      pool.post(
        Math.sin((i * pi) / 3) * 2,
        1.1,
        Math.cos((i * pi) / 3) * 2,
        0.08,
        0.15,
        2.2,
        azure,
        6,
        false,
      );
    add(pool, "pool", X, 13 * tile);
  } else if (n === 7) {
    for (let i = 0; i < 7; i++)
      for (const sign of [-1, 1]) {
        const z = (18 - i * 2) * tile;
        pillar(fixed, (sign * 5 + 12) * tile + sign * 2, z, 6, 0xad6746);
        fixed.block(
          (sign * 5 + 12) * tile + sign * 2,
          4.6,
          z,
          1.31,
          2.32,
          0.1,
          0x9a222e,
        );
      }
    for (let i = 0; i < 8; i++)
      detail.block(0, 0.04, i * 0.55, 3.71, 0.12, 0.49, wood);
    add(detail, "span", 17 * tile, 10 * tile);
  } else if (n === 9) {
    for (let j = 0; j < 5; j++) {
      arch(fixed, X, (20 - 3 * j) * tile, 4.2, 2.18, 0xc08c58);
      for (const side of [-1, 1])
        flame(fixed, X + side * 1.88, 1.9, (20 - 3 * j) * tile + 0.41);
    }
    for (const side of [-1, 1])
      for (let j = 0; j < 4; j++)
        pillar(fixed, X + side * 6, (6 + j * 2) * tile, 6, bone);
    for (let i = -5; i <= 5; i++)
      detail.block(i * 0.4, 2, 0, 0.14, 4, 0.16, gold);
    add(detail, "bars", X, 9 * tile);
  } else if (n === 13) {
    for (let i = -1; i <= 1; i++)
      for (const s of [-1, 1]) {
        const x = X + s * 5.8,
          z = (16 + 3 * i) * tile;
        for (const a of [-1, 1]) pillar(fixed, x + a * 1.88, z, 4.86, wood);
        fixed.block(x, 4.86, z, 5, 0.39, 0.39, wood);
        fixed.block(x, 0.86, z, 2.52, 0.19, 1.18, wood);
        for (const u of [-1, 1])
          fixed.block(x + u, 0.43, z, 0.2, 0.86, 0.54, wood);
        flame(fixed, x, 1.13, z);
      }
    for (let i = 0; i < 21; i++)
      fixed.post(
        X - 1 - i * 1.35,
        0.025,
        19 * tile + Math.sin(i * 0.73) * 0.24,
        0.076,
        0.11,
        0.04,
        bone,
        6,
        false,
      );
    figure(detail, 0x387549);
    add(detail, "guest", X, 19 * tile - 1.1);
  } else if (n === 15) {
    for (const sign of [-1, 1])
      for (let i = 0; i < 6; i++) {
        const x = (12 + sign * 8) * tile,
          z = (6 + i * 2.7) * tile;
        for (const dx of [-1.83, 1.83]) pillar(fixed, x + dx, z, 4.24, wood);
        fixed.block(x, 4.42, z, 4.6, 0.42, 0.43, wood);
        for (const dx of [-0.78, 0.78])
          fixed.block(x + dx, 0.08, z, 0.085, 0.15, 12.3, iron);
      }
    for (let i = 0; i < 19; i++)
      detail.block(0, 0.16 + i * 0.34, 0, 5.34, 0.2, 0.3, wood, 0, i * 0.37);
    add(detail, "shaft", X, 15 * tile);
  } else if (n === 17) {
    for (const [key, from, to] of [
      ["east", "a", "b"],
      ["west", "b", "c"],
      ["high", "c", "e"],
      ["garden", "a", "d"],
    ]) {
      const [x, z] = place.points[from],
        [u, w] = place.points[to],
        beam = new Batch();
      beam.block(
        0,
        2.58,
        0,
        Math.hypot(u - x, w - z) * tile,
        0.075,
        0.075,
        0xffeb85,
        0,
        -Math.atan2(w - z, u - x),
        false,
      );
      add(beam, key, ((x + u) * tile) / 2, ((z + w) * tile) / 2);
    }
    for (let i = 0; i < 7; i++)
      if (Math.abs(i - 3) > 1)
        tree(
          fixed,
          X + (i - 3) * 3.7,
          21 * tile,
          3 + Math.abs(i - 3),
          0x326659,
        );
  } else {
    for (const x of [6, 18])
      for (const z of [6, 18]) {
        for (const i of [-1, 1])
          for (const j of [-1, 1])
            pillar(fixed, x * tile + i * 6, z * tile + j * 6, 5.9, 0x9c81b2);
        for (const i of [-1, 1])
          flame(fixed, x * tile + i * 2.04, 2, z * tile + 0.42);
      }
    for (let i = -5; i <= 5; i++)
      for (const a of [-1, 1])
        detail.block(i * 0.43, 1.8, 0, 0.04, 5.48, 0.04, bone, a * 0.67);
    add(detail, "net", X, 6 * tile);
  }
  const nearby = entrance(v, fixed, soft, group);
  if (fixed.p.length) group.add(fixed.mesh());
  return (time: number, tier: number) => {
    nearby(tier);
    for (const { mesh, x, z, key: k, person } of parts) {
      const distance = Math.hypot(v.x - x, v.z - z);
      mesh.visible = distance < (tier >= 2 ? 22 : 43);
      if (!mesh.visible) continue;
      if (person || (n === 17 && k.length === 1))
        mesh.rotation.y = Math.atan2(v.x - x, v.z - z);
      if (k === "guest") mesh.visible = !!s.done;
      if (k === "flowers") mesh.visible = !!s.garden;
      if (k === "pool")
        mesh.position.y = s.drain && s.still ? -3 : s.drain ? -0.085 : 0;
      if (k === "span") mesh.visible = !!s.span;
      if (k === "dust") mesh.position.y = s.damp ? 4 : 0;
      if (k === "bars") mesh.position.y = s.signal ? 5 : 0;
      if (k === "net") mesh.visible = !s.sign;
      if (n === 15 && k === "e")
        mesh.position.y = s.ore ? ((s.weight || 0) - 2) * 1.12 : 0;
      if (n === 13 && k === "e") mesh.visible = !s.rescue;
      if (n === 6 && k === "c" && (!s.still || !s.drain || s.crown))
        mesh.visible = false;
      if (n === 18 && "abcd".includes(k))
        mesh.rotation.y = s.sign
          ? pi
          : (Math.round(Math.sin(time * 0.77)) * pi) / 2;
      if (n === 17 && k.length > 1) mesh.visible = !!s[k];
    }
    for (const l of lights)
      l.visible =
        tier < 3 &&
        Math.hypot(l.position.x - v.x, l.position.z - v.z) <
          (tier > 0 ? 9 : 18);
  };
}

// Distinct sightlines on arrival. The middle of each entrance stays walkable.
function entrance(v: Frontier, fixed: Batch, soft: T.Texture, group: T.Group) {
  const n = v.n,
    X = 12 * tile,
    Z = 22 * tile;
  const sparks: T.Sprite[] = [];
  const glowAt = (x: number, y: number, z: number, c: number, size = 3) => {
    const s = glow(soft, c, size, size, 0.64);
    s.position.set(x, y, z);
    group.add(s);
    sparks.push(s);
  };
  const rug = (z: number, w: number, d: number, c: number) => {
    fixed.block(X, 0.032, z, w, 0.03, d, c, 0, 0, false);
    for (const i of [-1, 1]) {
      fixed.block(
        X + i * (w * 0.5 - 0.17),
        0.055,
        z,
        0.07,
        0.012,
        d,
        gold,
        0,
        0,
        false,
      );
      for (let j = -2; j <= 2; j++)
        fixed.block(
          X + i * (w * 0.5 - 0.32),
          0.06,
          z + j * d * 0.19,
          0.23,
          0.02,
          0.23,
          bone,
          0,
          pi / 4,
          false,
        );
    }
  };
  const canopy = (x: number, z: number, y: number, c: number) => {
    for (let i = -1; i <= 1; i += 2)
      fixed.block(x + i * 1.8, y, z, 4.35, 0.24, 4.6, c, -i * 0.53, 0, false);
  };
  const flag = (x: number, z: number, c: number) => {
    fixed.block(x, 3.98, z, 1.76, 0.11, 0.11, gold, 0, 0, false);
    fixed.block(x, 2.75, z, 1.49, 2.52, 0.083, c, 0, 0, false);
    fixed.block(x, 1.56, z, 1.06, 1.06, 0.09, c, 0, pi / 4, false);
    fixed.block(x, 2.82, z + 0.07, 0.77, 0.77, 0.065, gold, pi / 4, 0, false);
    fixed.block(x, 2.82, z + 0.12, 0.5, 0.5, 0.067, c, pi / 4, 0, false);
  };
  if (n === 5 || n === 13) {
    if (n === 5) rug(18.6 * tile, 3.16, 30, 0x8a2b28);
    for (let i = 0; i < 4; i++) {
      const z = Z - i * tile;
      fixed.block(X, 5.84, z, 15.4, 0.35, 0.43, wood);
      for (const side of [-1, 1]) {
        const x = X + side * (i === 0 ? 2.23 : 4.9);
        pillar(fixed, x, z, 5.71, wood);
        for (let j = 0; j < 5; j++)
          fixed.block(x, 1.11 + j * 0.57, z, 0.88, 0.14, 0.77, 0x402028);
        if (n === 5)
          for (let row = 0; row < 4; row++)
            for (let j = -2; j <= 2; j++)
              fixed.block(
                x + j * 0.134,
                1.38 + row * 0.57,
                z + 0.33,
                0.12,
                0.38 + ((j + row + 4) % 3) * 0.04,
                0.22,
                [0xa74232, 0x337270, 0xc99246][(row + j + 2) % 3],
                0,
                0,
                false,
              );
        else if (i === 1 || i === 2) {
          fixed.post(x, 1.12, z, 1.01, 0.94, 0.29, wood);
          for (let j = 0; j < 9; j++)
            fixed.put(
              stone(0.199),
              x + Math.cos(j * 0.72) * 0.71,
              1.39,
              z + Math.sin(j * 0.72) * 0.71,
              j % 2 ? 0xe0a147 : 0xba3f35,
            );
        }
        flame(fixed, x - side * 0.26, 1.64, z + 0.59);
        glowAt(x - side * 0.28, 2.23, z + 0.65, 0xff933b);
      }
      if (n === 13) {
        fixed.post(X, 4.6, z, 0.042, 0.04, 2.41, iron);
        fixed.put(
          new T.TorusGeometry(1.41, 0.091, 4, 12),
          X,
          3.4,
          z,
          gold,
          0,
          0,
          pi / 2,
          false,
        );
        for (let j = 0; j < 6; j++) {
          const x = X + Math.cos((j * pi) / 3) * 1.41,
            w = z + Math.sin((j * pi) / 3) * 1.41;
          fixed.post(x, 3.59, w, 0.083, 0.086, 0.4, bone, 6, false);
          fixed.put(
            stone(0.136).scale(0.64, 1.7, 0.64),
            x,
            3.91,
            w,
            0xffcb61,
            0,
            0,
            0,
            false,
          );
        }
        glowAt(X, 3.77, z, 0xffb555, 5);
      }
    }
  }
  if (n === 6) {
    for (const i of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        const x = X + i * (3.77 + Math.sin(j * 0.67) * 0.9),
          z = Z - 1 - j * 4.44;
        fixed.post(x, 0.25, z, 1.46, 1.76, 0.5, bone, 12, false);
        fixed.post(x, 0.54, z, 1.34, 1.31, 0.13, 0x44b3c4, 12, false);
        if (j % 2) {
          for (let p = 0; p < 3; p++)
            fixed.post(
              x,
              0.9 + p * 0.61,
              z,
              1.07 - p * 0.22,
              0.37,
              0.26,
              0xe6ba7c,
              12,
              false,
            );
          for (let p = -1; p <= 1; p++)
            fixed.post(
              x + p * 0.52,
              1.34,
              z + 0.33,
              0.11,
              0.06,
              1.77,
              0x7fe6f4,
              5,
              false,
            );
        } else {
          tree(fixed, x, z, 4.15, 0xc3446e);
          for (let k = 0; k < 12; k++) {
            const a = 0.524 * k;
            fixed.put(
              stone(0.22),
              x + Math.cos(a),
              0.78,
              z + Math.sin(a),
              k % 2 ? 0xf4c955 : 0xfe89af,
              0,
              0,
              0,
              false,
            );
          }
        }
      }
    }
    for (const z of [Z - 0.31, Z - 9]) arch(fixed, X, z, 3.85, 2.31, 0xfff1cb);
  }
  if (n === 7) {
    const rope = new T.CylinderGeometry(0.07, 0.07, 11, 5);
    for (const i of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const z = Z + 2 - j * 3.51;
        fixed.post(X + 1.83 * i, 0.61, z, 0.141, 0.21, 1.24, wood);
        fixed.post(X + 1.83 * i, 1.2, z, 0.18, 0.17, 0.14, gold, 7, false);
      }
      fixed.put(rope.clone(), X + i * 1.83, 1.03, Z - 3.2, bone, 0, 0, pi / 2);
      pillar(fixed, X + i * 2.8, Z - 5.36, 4.12, wood);
      flag(X + i * 2.8, Z - 5, 0x871d24);
    }
    rope.dispose();
    for (let j = 0; j < 18; j++)
      fixed.block(
        X,
        0.043,
        Z + 2 - j * 0.61,
        3.51,
        0.09,
        0.56,
        0x834423 + (j % 3) * 0x110c07,
      );
    glowAt(X, 6.42, 5 * tile, 0xffca52, 13);
  }
  if (n === 9) {
    rug(Z - 8, 2.77, 20, 0x292d67);
    for (const side of [-1, 1]) {
      flag(X + side * 2.22, Z - 0.2, 0x35258f);
      pillar(fixed, X + side * 2.22, Z - 0.48, 4.61, 0x926553);
      for (let i = 0; i < 4; i++) {
        const z = Z - 4 - i * 6;
        fixed.post(X + side * 2.4, 0.5, z, 0.21, 0.42, 1, iron, 8);
        flame(fixed, X + side * 2.4, 1.07, z);
        glowAt(X + side * 2.4, 1.64, z, 0xffb134);
      }
    }
  }
  if (n === 15) {
    for (let i = 0; i < 4; i++) {
      const z = Z - i * 3.86;
      for (const side of [-1, 1]) {
        const x = X + side * 2.43;
        pillar(fixed, x, z, 4.52, wood);
        fixed.block(
          x - side * 0.48,
          4.01,
          z,
          0.22,
          2,
          0.28,
          wood,
          -side * 0.69,
        );
        for (let j = 0; j < 5; j++)
          fixed.put(
            new T.OctahedronGeometry(0.43).scale(0.75, 2.24 + j * 0.66, 0.91),
            x + side * (0.38 + j * 0.26),
            0.82,
            z + 1.03,
            j % 2 ? 0x2186cb : 0x74deff,
            -side * 0.17 * j,
            0,
            0,
            false,
          );
        glowAt(x, 1, z + 0.78, 0x47abff);
      }
      fixed.block(X, 4.58, z, 6.43, 0.45, 0.63, wood);
      for (const side of [-1, 1])
        fixed.block(X + side * 0.76, 0.077, z, 0.107, 0.114, 3.87, 0x665248);
      for (let k = 0; k < 4; k++)
        fixed.block(X, 0.05, z - 1.45 + k * 0.96, 2.45, 0.065, 0.24, wood);
    }
  }
  if (n === 17) {
    for (const side of [-1, 1]) {
      const x = X + side * 4.75;
      canopy(x, Z - 4, 3.15, 0x4b547b);
      for (const s of [-1, 1])
        pillar(fixed, x + s * 1.83, Z - 3.37, 3.28, wood);
      for (let j = 0; j < 5; j++) {
        const tx = X + side * (2.51 + j * 1.35),
          z = Z - 1 - j * 3.74;
        for (let b = 0; b < 4; b++) {
          const r = 1.37 - b * 0.19;
          fixed.post(tx, b + 1.55, z, 0, r, 2.48, 0x17494d, 8, false);
          fixed.post(tx, b + 1.95, z, 0, r * 0.86, 2.06, 0xd8f6ff, 8, false);
        }
        fixed.post(tx, 0.5, z, 0.18, 0.24, 1.1, wood);
        fixed.put(
          stone(0.52).scale(1.64, 0.82, 1.01),
          tx,
          0.21,
          z + 0.71,
          0xd7edfb,
          0,
          0,
          0,
          false,
        );
      }
    }
  }
  if (n === 18) {
    for (let i = 0; i < 4; i++) {
      const z = Z - 1.5 - i * 4.26;
      for (const sign of [-1, 1]) {
        const x = X + sign * 2.41;
        pillar(fixed, x, z, 4.9, 0x503665);
        fixed.put(
          new T.OctahedronGeometry(0.48).scale(1, 2.12, 1),
          x,
          2.31,
          z + 0.36,
          0x6efbdd,
          0,
          0,
          0,
          false,
        );
        glowAt(x, 2.36, z + 0.57, 0x1ffbdd);
      }
      fixed.block(X, 0.024, z, 1.32, 0.024, 1.32, 0x3aface, 0, pi / 4, false);
      fixed.block(X, 0.047, z, 1.09, 0.024, 1.09, 0x462561, 0, pi / 4, false);
      fixed.block(X, 4.91, z, 5.6, 0.41, 0.6, 0x4e2868);
      for (const sign of [-1, 1])
        fixed.block(
          X + sign * 1.3,
          4.48,
          z,
          3.18,
          0.12,
          0.12,
          0xe9bb6a,
          -sign * 0.41,
          0,
          false,
        );
    }
  }
  return (tier: number) => {
    for (const l of sparks)
      l.visible =
        tier < 3 &&
        Math.hypot(l.position.x - v.x, l.position.z - v.z) < (tier ? 10 : 19);
  };
}
