import * as T from "three";
import { Night } from "./towerView";
import { pi, glow, shade, flameTexture } from "./valley";
import type { Game } from "./game";
import type { Tool } from "./fieldPuzzles";

const gold = 0xffb949,
  edge = 0xffe998,
  navy = 0x263852,
  teal = 0x24d6de,
  white = 0xfffbd9;
function vessel(box: boolean) {
  const b = new Night();
  if (box) {
    b.block(0, 0.65, 0, 1.22, 1.22, 1.22, 0x59261a);
    for (const d of [-1, 1]) {
      for (let i = -2; i <= 2; i++) {
        b.block(0.237 * i, 0.65, d * 0.617, 0.218, 1.13, 0.07, i % 2 ? 0xa55325 : 0xc77735);
        b.block(d * 0.617, 0.65, 0.237 * i, 0.07, 1.13, 0.218, i % 2 ? 0xc77735 : 0xa55325);
      }
      for (const j of [-1, 1]) {
        b.block(0.55 * j, 0.66, 0.62 * d, 0.12, 1.26, 0.1, gold);
        b.block(d * 0.62, 0.66, j * 0.55, 0.1, 1.26, 0.12, gold);
        b.block(0, 0.66, 0.67 * d, 0.13, 1.5, 0.05, 0xffba66, j * 0.77);
      }
      b.block(0, 0.65, d * 0.71, 0.47, 0.47, 0.05, navy, pi / 4);
      b.block(0, 0.65, d * 0.745, 0.28, 0.28, 0.04, edge, pi / 4, 0, false);
    }
    for (const y of [0.1, 1.22]) b.block(0, y, 0, 1.38, 0.138, 1.38, gold);
  } else {
    const curve = [
      [0.28, 0],
      [0.39, 0.12],
      [0.52, 0.42],
      [0.59, 0.68],
      [0.56, 0.86],
      [0.42, 1.04],
      [0.27, 1.13],
      [0.27, 1.28],
      [0.35, 1.33],
      [0.32, 1.39],
      [0.21, 1.39],
      [0.18, 1.24],
    ];
    b.put(
      new T.LatheGeometry(
        curve.map(([r, y]) => new T.Vector2(r, y)),
        24,
      ),
      0,
      0,
      0,
      0x258fa6,
    );
    for (const [r, y] of [
      [0.38, 0.1],
      [0.57, 0.54],
      [0.6, 0.68],
      [0.58, 0.81],
      [0.29, 1.16],
      [0.35, 1.34],
    ])
      b.post(0, y, 0, r, r, 0.064, gold, 24);
    for (let i = 0; i < 12; i++) {
      const t = (i * pi) / 6;
      b.put(
        new T.OctahedronGeometry(0.12).scale(1, 1.55, 0.65),
        Math.sin(t) * 0.59,
        0.675,
        Math.cos(t) * 0.59,
        i % 2 ? edge : teal,
        0,
        t,
        0,
        false,
      );
    }
    for (const d of [-1, 1]) b.put(new T.TorusGeometry(0.235, 0.047, 6, 16), 0.455 * d, 1.03, 0, gold);
    b.post(0, 1.318, 0, 0.22, 0.22, 0.01, edge, 18, false);
  }
  return b.mesh();
}
function obstacle(k: Tool) {
  const b = new Night();
  b.post(0, 0.12, 0, 1.06, 1.13, 0.24, navy, 8);
  b.post(0, 0.245, 0, 1.06, 1.06, 0.05, gold, 8);
  b.post(0, 0.29, 0, 0.91, 0.94, 0.09, 0x355475, 8);
  if (k === "water") {
    b.post(0, 0.48, 0, 0.89, 0.66, 0.32, 0xa94c23, 12);
    b.post(0, 0.69, 0, 0.926, 0.93, 0.115, gold, 12);
    b.post(0, 0.755, 0, 0.824, 0.824, 0.04, 0xff8229, 12, false);
    for (let i = 0; i < 12; i++) {
      const a = (i * pi) / 6;
      b.block(Math.sin(a) * 0.75, 0.5, Math.cos(a) * 0.75, 0.126, 0.51, 0.2, gold, 0, a);
    }
  } else if (k === "ice") {
    for (let i = -4; i <= 4; i++) {
      const x = 0.213 * i,
        h = 2.4 - Math.abs(i) * 0.29 - (i % 2 ? 0.44 : 0);
      b.put(
        new T.ConeGeometry(0.396, h, 6),
        x,
        h / 2 + 0.23,
        0.04 * Math.cos(i),
        0x70dbfe,
        -x * 0.18,
        i,
        0,
        true,
      );
      b.put(new T.ConeGeometry(0.245, h * 0.64, 5), x, h * 0.32 + 0.25, 0.27, 0xb9fdff, -x * 0.19, i, 0, false);
    }
  } else if (k === "stone") {
    b.block(0, 0.416, 0, 1.49, 0.15, 1.45, gold);
    b.block(0, 0.505, 0, 1.35, 0.07, 1.32, 0x37608b);
    for (let i = 0; i < 4; i++) b.block(0, 0.57, 0, 1.14, 0.05, 0.14, edge, 0, (i * pi) / 4, false);
  } else {
    b.post(0, 0.79, 0, 0.25, 0.45, 1, navy);
    b.post(0, 0.93, 0, 0.32, 0.39, 0.13, gold);
    const gear = k === "wheel";
    b.put(new T.TorusGeometry(0.65, 0.082, 7, 32), 0, 1.44, 0, gold);
    for (let i = 0; i < 12; i++) {
      const t = (i * pi) / 6;
      b.block(Math.sin(t) * 0.696, 1.44 + Math.cos(t) * 0.696, 0, 0.115, gear ? 0.29 : 0.15, 0.125, edge, -t);
      if (gear && i < 3) b.block(0, 1.44, 0, 0.092, 1.21, 0.119, 0xdb6d33, t * 2);
    }
    if (!gear) {
      b.put(new T.OctahedronGeometry(0.39).scale(0.7, 1.24, 0.7), 0, 1.44, 0, teal);
      b.put(new T.OctahedronGeometry(0.26), 0, 1.44, 0.146, white, 0, 0, 0, false);
    } else b.post(0, 1.44, 0, 0.22, 0.22, 0.27, navy);
  }
  return b.mesh();
}
function treasure(k: Tool) {
  const b = new Night();
  if (k === "stone") {
    b.block(0, 0, 0, 0.52, 0.52, 0.52, 0x69d9fa, 0.12, 0.41);
    for (const x of [-0.16, 0.16]) b.block(x, 0, 0, 0.062, 0.543, 0.543, gold, 0.12, 0.41);
  } else if (k === "wheel") {
    b.put(new T.TorusGeometry(0.32, 0.07, 7, 24), 0, 0, 0, gold);
    for (let i = 0; i < 4; i++) b.block(0, 0, 0, 0.062, 0.63, 0.08, edge, (i * pi) / 4);
    b.put(new T.OctahedronGeometry(0.13), 0, 0, 0.01, teal);
  } else if (k === "ice") {
    b.post(0, -0.11, 0, 0.08, 0.054, 0.64, 0xbb7034);
    b.post(0, 0.19, 0, 0.176, 0.13, 0.15, gold);
    b.put(new T.OctahedronGeometry(0.19).scale(0.91, 1.78, 0.91), 0, 0.415, 0, 0xff7722, 0.15, 0, 0, false);
    b.put(new T.OctahedronGeometry(0.14).scale(0.84, 1.32, 0.84), 0, 0.35, 0.105, white, 0, 0, 0, false);
  } else if (k === "water") {
    b.put(new T.SphereGeometry(0.254, 12, 9), 0, -0.083, 0, teal);
    b.post(0, 0.178, 0, 0, 0.228, 0.332, 0x95ffff, 12);
    b.put(new T.OctahedronGeometry(0.064), 0.112, 0, 0.206, white, 0, 0, 0, false);
  } else b.put(new T.OctahedronGeometry(0.32).scale(0.89, 1.4, 0.89), 0, 0, 0, 0x84fff4);
  return b.mesh();
}
// Reuse a single pair of batched props per active delivery, with no extra
// point lights, simulation, or distance checks across the whole dungeon.
export function fieldView(scene: T.Scene, soft: T.Texture) {
  const root = new T.Group(),
    loot = new T.Group(),
    lock = new T.Group();
  scene.add(root);
  root.add(loot, lock);
  const aura = glow(soft, gold, 2.5, 2.5, 0.7),
    halo = glow(soft, teal, 3, 3, 0.64);
  const gem = new Night();
  gem.put(new T.OctahedronGeometry(0.19).scale(0.84, 1.47, 0.84), 0, 0, 0, edge, 0, 0, 0, false);
  const chip = gem.mesh();
  const base = shade(2.5, 2.5),
    shadow = shade(3, 3);
  base.position.y = shadow.position.y = 0.032;
  loot.add(aura, chip, base);
  lock.add(halo, shadow);
  const drops = new Map<Tool, T.Mesh>();
  // Only a lit brazier needs sprites. They share the outdoor torch artwork.
  let flames: T.Sprite[] = [];
  const vessels = new Map<boolean, T.Mesh>(),
    locks = new Map<Tool, T.Mesh>();
  return (g: Game) => {
    const v = g.vault,
      r = v?.route;
    root.visible = false;
    if (!v || !r || (!g.field && !r.reveal)) return;
    root.visible = true;
    const release = r.reveal > 0,
      slot = r.done - Number(release),
      k = r.sites[slot][1];
    const a = r.point(false, slot),
      b = r.point(true, slot);
    const dist = (m: typeof a) => Math.hypot(m.x - v.x, m.z - v.z);
    const age = release ? 0 : Math.max(0, r.pickup / 0.85);
    loot.visible = !release && (!r.packed || age > 0) && dist(a) < 23;
    lock.visible = dist(b) < 23;
    if (loot.visible) {
      loot.position.set(a.x, 0, a.z);
      loot.rotation.y = Math.atan2(v.x - a.x, v.z - a.z);
      if (!vessels.has(r.box)) {
        const jar = vessel(r.box);
        vessels.set(r.box, jar);
        loot.add(jar);
      }
      for (const [box, m] of vessels) m.visible = box === r.box && !r.packed;
      base.visible = !r.packed;
      chip.rotation.y = 2 * g.time;
      aura.position.y = chip.position.y = r.packed
        ? 1.2 + 1.02 * (1 - age)
        : 1.87 + 0.086 * Math.sin(3 * g.time);
      chip.visible = !r.packed;
      if (r.packed && !drops.has(k)) {
        const m = treasure(k);
        drops.set(k, m);
        loot.add(m);
      }
      for (const [type, m] of drops) {
        m.visible = r.packed && type === k;
        if (!m.visible) continue;
        m.position.y = aura.position.y = 1.06 + 0.83 * Math.sin(pi * 0.81 * (1 - age));
        m.rotation.y = 0.5 * Math.sin(6 * age);
        m.scale.setScalar(Math.min(1, age * 3));
      }
      aura.material.opacity = r.packed ? age : 0.58 + 0.18 * Math.sin(g.time * 4);
    }
    if (lock.visible) {
      lock.position.set(b.x, 0, b.z);
      lock.rotation.y = Math.atan2(v.x - b.x, v.z - b.z);
      if (!locks.has(k)) {
        const mesh = obstacle(k);
        locks.set(k, mesh);
        lock.add(mesh);
      }
      for (const [key, m] of locks) m.visible = key === k;
      const mesh = locks.get(k)!;
      mesh.scale.y = release ? Math.min(1, r.reveal ** 2) : 1;
      if (k === "water" && !flames.length) {
        const tex = flameTexture();
        flames = Array.from({ length: 5 }, () => glow(tex, 0xffbd65, 1, 1, 0.95));
        lock.add(...flames);
      }
      flames.forEach((fire, i) => {
        fire.visible = k === "water";
        if (!fire.visible) return;
        const phase = g.time * (6 + i) + i * 4;
        const h = (1.88 - 0.39 * Math.abs(i - 2) + 0.21 * Math.sin(phase)) * mesh.scale.y;
        fire.position.set((i - 2) * 0.327 + 0.055 * Math.sin(phase * 0.45), mesh.scale.y * 0.7 + h * 0.5, 0);
        fire.scale.set(1.13, h, 1);
      });
      mesh.rotation.y = release ? (1.18 - r.reveal) * 2 : 0;
      halo.position.y = k === "stone" ? 0.57 : 1.43;
      halo.material.color.setHex(release ? 0x99ffb8 : k === "water" ? 0xff5923 : teal);
      halo.material.opacity = release ? r.reveal : 0.53 + 0.14 * Math.sin(g.time * 5);
    }
  };
}
