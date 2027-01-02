import * as T from "three";
import type { Game } from "./game";
import { Batch, glow, painted, clamp, pi, tau } from "./valley";
import { at } from "./path";

// A dusk bat. All accents follow the original bones, including the little
// ear tufts that sweep back just before the dive.
export function duskBat(body: T.Group) {
  const head = body.getObjectByName("head")!;
  const cheek = new Batch();
  for (const d of [-1, 1]) {
    for (let i = 0; i < 3; i++)
      cheek.put(
        new T.OctahedronGeometry(1).scale(0.031, 0.075 - 0.011 * i, 0.021),
        d * (0.133 + 0.013 * i),
        -0.054 + 0.038 * i,
        0.066,
        i === 0 ? 0x7335a3 : i === 1 ? 0xa859bd : 0xffaa67,
        -d * (0.96 + i * 0.23),
      );
    cheek.put(
      new T.OctahedronGeometry(1).scale(0.069, 0.017, 0.018),
      d * 0.083,
      0.033,
      0.137,
      0x4c2766,
      d * 0.33,
    );
    cheek.put(
      new T.SphereGeometry(1, 10, 7).scale(0.034, 0.02, 0.016),
      d * 0.076,
      0.001,
      0.142,
      0xff8624,
      d * 0.22,
      0,
      0,
      false,
    );
    cheek.put(
      new T.SphereGeometry(1, 9, 6).scale(0.008, 0.016, 0.005),
      d * 0.071,
      0.001,
      0.158,
      0x310f46,
    );
    cheek.put(
      new T.OctahedronGeometry(0.006),
      d * 0.063,
      0.009,
      0.163,
      0xfff7b3,
      0,
      0,
      0,
      false,
    );
  }
  for (const [z, col, s] of [
    [0.15, 0xffbb56, 0.036],
    [0.161, 0x44efff, 0.019],
  ])
    cheek.put(
      new T.OctahedronGeometry(s).scale(1, 1.45, 0.39),
      0,
      0.073,
      z,
      col,
    );
  const mask = cheek.mesh();
  head.add(mask);
  const crest = new Batch();
  for (const d of [-1, 1]) {
    crest.put(
      new T.OctahedronGeometry(1).scale(0.041, 0.173, 0.02),
      d * 0.122,
      0.267,
      0.012,
      0xef756f,
      -d * 0.41,
    );
    crest.put(
      new T.OctahedronGeometry(1).scale(0.025, 0.13, 0.013),
      d * 0.115,
      0.247,
      0.024,
      0xffc55b,
      -d * 0.41,
    );
  }
  const ears = crest.mesh();
  head.add(ears);
  return (time: number, charge: number, hit: number) => {
    ears.rotation.x = -charge * 0.31 - 0.09 * Math.sin(9 * time) - hit * 0.24;
    head.rotation.z += 0.1 * Math.sin(6 * time) * (1 - charge) + hit * 0.24;
  };
}

// The outer line marks the actual impact radius. No decision depends on
// particles, render rate, an animation completion callback or a second clock.
function seal() {
  return painted(256, (c) => {
    c.translate(128, 128);
    c.strokeStyle = c.fillStyle = c.shadowColor = "#fff";
    c.shadowBlur = 6;
    for (const r of [106, 116]) {
      c.beginPath();
      c.lineWidth = r === 106 ? 2 : 4;
      c.arc(0, 0, r, 0, tau);
      c.stroke();
    }
    for (let i = 0; i < 12; i++) {
      c.rotate(tau / 12);
      c.beginPath();
      c.moveTo(0, 78);
      c.lineTo(-5, 107);
      c.lineTo(0, 120);
      c.lineTo(5, 107);
      c.fill();
    }
  });
}
function slash() {
  return painted(512, (c) => {
    c.translate(256, 256);
    c.shadowColor = "#fff";
    c.shadowBlur = 10;
    c.fillStyle = "white";
    for (const [y, w, f] of [
      [0, 24, 1],
      [-30, 6, 0.77],
      [18, 4, 0.68],
    ]) {
      c.beginPath();
      c.moveTo(-248 * f, 44 + y);
      c.quadraticCurveTo(0, -74 - w + y, 248 * f, -4 + y);
      c.quadraticCurveTo(0, -74 + w + y, -248 * f, 44 + y);
      c.fill();
    }
    for (let i = 0; i < 17; i++) {
      const x = Math.sin(i * 449) * 174,
        y = Math.cos(i * 327) * 80,
        s = 4 + (i % 5);
      c.beginPath();
      c.moveTo(x - 2 * s, y);
      c.lineTo(x - 2, y - 2);
      c.lineTo(x, y - s);
      c.lineTo(x + 2, y - 2);
      c.lineTo(x + 2 * s, y);
      c.lineTo(x + 2, y + 2);
      c.lineTo(x, y + s);
      c.lineTo(x - 2, y + 2);
      c.fill();
    }
  });
}
export function cityDuel(scene: T.Scene, g: Game, soft: T.Texture) {
  const map = seal(),
    stroke = slash();
  const footprint = new T.Mesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
  );
  footprint.rotation.x = -pi / 2;
  const wave = footprint.clone();
  wave.material = footprint.material.clone();
  wave.material.blending = T.AdditiveBlending;
  const halo = glow(soft, 0xffffff, 1),
    ring = glow(map, 0xffffff, 1),
    arc = glow(stroke, 0xffffff, 1),
    glare = glow(soft, 0xffffff, 1);
  const shards = new T.InstancedMesh(
    new T.OctahedronGeometry(0.5),
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      fog: false,
    }),
    36,
  );
  shards.frustumCulled = false;
  const stamp = new T.Object3D(),
    dir = new T.Vector3();
  const up = new T.Vector3(0, 1, 0),
    center = new T.Vector3();
  const strike = [halo, ring, arc, wave, shards];
  scene.add(footprint, glare, ...strike);
  let birth = -9,
    id = -1,
    cold = false,
    strong = false,
    parry = false,
    repel = false,
    boss = false,
    side = 1;
  return (camera: T.Camera, tier: number) => {
    const v = g.vault,
      m = v?.foe,
      f = g.feedback;
    footprint.visible = glare.visible = false;
    if (v?.aimed && m && v.winding) {
      const progress = clamp((v.enemyTime - 1.12) / 1.06, 0, 1);
      const safe =
        v.clearOfBlow ||
        g.defending ||
        (g.move === "jump" && "MXB".includes(m.kind));
      const color = safe ? 0x45fff5 : 0xff4824;
      footprint.visible = glare.visible = true;
      footprint.position.set(v.aimed.x, 0.056, v.aimed.z);
      footprint.material.color.setHex(color);
      footprint.material.opacity = 0.55 + progress * 0.42;
      footprint.scale.setScalar(2.21 * v.evadeRadius);
      glare.position.set(m.x, m.kind === "F" ? 1.8 : 1.35, m.z);
      glare.material.color.setHex(color);
      glare.scale.setScalar(0.63 + 1.7 * progress);
      glare.material.opacity = 0.3 + 0.43 * progress;
    }
    if (
      f &&
      f.id !== id &&
      g.burst &&
      ["hit", "block", "armor", "ally"].includes(f.kind)
    ) {
      id = f.id;
      birth = g.time;
      boss = !v;
      const b = g.burst,
        p = v ? b : at(b.x, b.z, b.y);
      center.set(p.x, p.y + (m?.kind === "B" ? 0.33 : 0), p.z);
      dir.subVectors(camera.position, center);
      const lead = Math.min(dir.length() * 0.31, boss ? 0.82 : 0.47);
      center.addScaledVector(dir.normalize(), lead);
      repel = f.kind === "armor";
      parry = f.kind === "block";
      cold =
        parry ||
        f.kind === "armor" ||
        b.color === 0x78ffff ||
        (boss && f.amount > 4);
      strong = !repel && (cold || !!v?.victory || boss);
      side = -side;
      const tint = repel ? 0x8078ef : cold ? 0x28eaff : 0xff9c2e;
      for (const mesh of strike) mesh.material.color.setHex(tint);
      arc.material.color.setHex(cold ? 0xbdffff : 0xffeaa3);
    }
    const t = (g.time - birth) / (strong ? 0.72 : 0.47);
    const visible = t >= 0 && t < 1 && boss === !v;
    for (const mesh of strike) mesh.visible = visible;
    if (!visible) return;
    const ease = 1 - (1 - t) ** 3,
      s = (strong ? 1.38 : 1) * (boss ? 1.54 : 1);
    for (const a of [halo, arc, ring]) a.position.copy(center);
    halo.scale.setScalar((1.5 + 1.4 * ease) * s);
    halo.material.opacity = (repel ? 0.52 : boss ? 0.86 : 1.18) * (1 - t) ** 3;
    arc.visible = !parry && !repel && t < 0.7;
    arc.material.rotation = side * (0.23 + 0.47 * ease);
    arc.material.opacity = (boss ? 1.04 : 1.29) * (1 - t / 0.7);
    arc.scale.setScalar((1.58 + 0.85 * ease) * s);
    ring.visible = strong || repel;
    ring.material.rotation = side * ease * 0.72;
    ring.material.opacity = (parry ? 1 : 0.47) * (1 - t) ** 2;
    ring.scale.setScalar(s * (0.23 + 1.57 * ease));
    wave.visible = strong;
    wave.position.set(center.x, 0.058, center.z);
    wave.scale.setScalar((0.36 + 3.6 * ease) * s);
    wave.material.opacity = (1 - t) ** 2;
    shards.material.opacity = 1 - t * t;
    shards.count = (tier >= 2 ? 8 : 18) * (strong ? 2 : 1);
    for (let i = 0; i < shards.count; i++) {
      const a = i * 2.399,
        b = 0.3 + 0.7 * Math.abs(Math.cos(2.2 * i));
      dir
        .set(Math.cos(a), Math.sin(a), 0.41 * Math.sin(7 * i))
        .applyQuaternion(camera.quaternion);
      stamp.position
        .copy(center)
        .addScaledVector(dir, s * b * (0.16 + ease * 1.35));
      stamp.position.y -= 0.68 * t * t;
      stamp.scale
        .set(0.041, 0.09 + 0.23 * b * (1 - t), 0.033)
        .multiplyScalar(s * (1 - t));
      stamp.quaternion.setFromUnitVectors(up, dir.normalize());
      stamp.updateMatrix();
      shards.setMatrixAt(i, stamp.matrix);
    }
    shards.instanceMatrix.needsUpdate = true;
  };
}

// The wyvern draws a spiral of hot fragments into its breath. Follow the
// actual projectile until contact, with a short, cool wake for a deflection.
export function furnace(scene: T.Scene, g: Game, soft: T.Texture) {
  const mat = new T.MeshBasicMaterial({
    color: 0xff8d32,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  });
  const embers = new T.InstancedMesh(new T.OctahedronGeometry(1), mat, 44);
  const coal = glow(soft, 0xff3208, 3.4),
    flare = glow(slash(), 0xffd46e, 2.6);
  embers.frustumCulled = false;
  const stamp = new T.Object3D(),
    old = new T.Vector3(),
    delta = new T.Vector3();
  let last = -1;
  scene.add(embers, coal, flare);
  return (tier: number, orb: T.Object3D) => {
    const launch = g.phase === "arrive" && g.age > 1.01 && g.age < 1.96;
    const active = orb.visible || launch;
    const casting =
      g.phase === "fight" && g.attack !== "rest" && g.beat < g.warn;
    embers.visible = active;
    coal.visible = active || casting;
    flare.visible = casting;
    if (!coal.visible) {
      last = -1;
      return;
    }
    const p = clamp(g.beat / Math.max(0.1, g.warn), 0, 1);
    if (orb.visible) coal.position.copy(orb.position);
    else coal.position.set(g.bx, launch ? 0.15 : 1.98, g.bz + 0.9);
    coal.material.opacity = launch
      ? 0.82 * (1 - (g.age - 1.01) / 0.95)
      : 0.37 + 0.48 * p;
    flare.position.copy(coal.position);
    flare.material.opacity = 0.24 + 0.49 * p;
    flare.material.rotation = g.time * 3;
    if (!active) return;
    if (last < 0 || g.time - last > 0.13) old.copy(coal.position);
    delta
      .subVectors(old, coal.position)
      .multiplyScalar(0.105 / Math.max(0.014, g.time - last))
      .clampLength(0, 1.6);
    last = g.time;
    old.copy(coal.position);
    mat.opacity = launch ? Math.max(0, 1 - (g.age - 1.01) / 0.95) : 0.89;
    embers.count = tier >= 2 ? 14 : 44;
    for (let i = 0; i < embers.count; i++) {
      const a = g.time * 8 + i * 2.4,
        r = launch
          ? (g.age - 1.01) * 4.7
          : Math.sin(i * 31 + g.time * 5) * 0.21 + 0.37;
      const trail = (i / embers.count + g.time * 2) % 1;
      stamp.position.copy(coal.position).addScaledVector(delta, trail);
      stamp.position.x += Math.cos(a) * r;
      stamp.position.y += launch
        ? 0.22 + 0.3 * Math.sin(a * 7)
        : Math.sin(a) * r;
      stamp.position.z += launch ? Math.sin(a) * r : 0.17 * Math.sin(a * 3.7);
      stamp.rotation.set(a, 0, a);
      stamp.scale.set(0.044, 0.18, 0.05).multiplyScalar(1 - 0.77 * trail);
      stamp.updateMatrix();
      embers.setMatrixAt(i, stamp.matrix);
    }
    embers.instanceMatrix.needsUpdate = true;
  };
}
