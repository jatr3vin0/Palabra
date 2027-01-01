import * as T from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import {
  deinterleaveGeometry,
  mergeGeometries,
} from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Actor, type Art } from "./load";
import { Night } from "./towerView";
import { shade, glow, pi, tau, clamp } from "./valley";
import type { Trial } from "./trial";

const brass = 0xffba41,
  honey = 0xffef96,
  imperial = 0x982040,
  blue = 0x15548d,
  iron = 0x263048,
  aqua = 0x17ebed,
  stone = 0xc86d4c;
const alley = -244;
const progress = (n: number) => clamp(n, 0, 1);
const ease = (n: number) => progress(n) ** 2 * (3 - 2 * progress(n));
const distance = (time: number) => Math.max(0, time - 1.01) * 5.45;

export function trialCamera(trial: Trial, aspect: number) {
  const { step, age } = trial;
  const narrow = clamp((1.48 - aspect) / 0.86, 0, 1);
  // The outside page corners at z=1.02 must stay in frame on tall phones.
  const standBack = Math.max(
    3.48 + narrow * 0.73,
    1.02 + 1.3 / (Math.tan((32 * pi) / 180) * aspect),
  );
  const retreat =
    step === "warning" ? ease((age - 0.35) / 2.68) : step === "run" ? 1 : 0;
  const turn = step === "run" ? ease(age / 0.99) : 0;
  const path = step === "run" ? distance(age) : 0;
  const bend = Math.sin(path * 0.54) * 0.43;
  const close = step === "gift" ? 1 - ease((age - 1.72) / 0.78) : 0;
  return {
    x: path,
    z:
      alley +
      (standBack - close * 0.48) * (1 - turn) -
      retreat * 1.93 +
      turn * 1.5 +
      bend,
    y: 1.31 + turn * 0.17 + Math.sin(path * 2.75) * 0.047,
    pitch: 0.062 + turn * 0.104,
    yaw: (-turn * pi) / 2 + Math.cos(path * 0.54) * turn * 0.117,
    fov: 47 + narrow * 17 + turn * 17,
  };
}

// Castle Knight has thirty meshes with the same joint order but individually
// quantized positions. Join compatible pieces once, by finish.
export function uniforms(knight: NonNullable<Art["knight"]>) {
  const body = clone(knight.scene) as T.Group;
  const pieces: T.SkinnedMesh[] = [];
  body.traverse((o) => {
    if (o instanceof T.SkinnedMesh) pieces.push(o);
  });
  const groups = new Map<number, T.SkinnedMesh[]>();
  for (const o of pieces) {
    if (o.name === "Sword") {
      o.removeFromParent();
      continue;
    }
    const finish = /Cape|Plume|Shield/.test(o.name)
      ? imperial
      : /Helmet|Belt|Pauldron|Knee|Elbow/.test(o.name)
        ? brass
        : /Head|Mouth/.test(o.name)
          ? 0xab6443
          : /Eye|Hair/.test(o.name)
            ? 0x190f1c
            : /Mail|Glove|Trouser|Boot|Coif/.test(o.name)
              ? 0x242039
              : iron;
    // Face, mouth and hair have their own animation tracks by mesh name.
    if (o.morphTargetInfluences?.length) {
      o.material = new T.MeshStandardMaterial({
        color: finish,
        roughness: 0.71,
      });
      continue;
    }
    if (!groups.has(finish)) groups.set(finish, []);
    groups.get(finish)!.push(o);
  }
  for (const [color, parts] of groups) {
    const head = parts[0];
    const geo = mergeGeometries(
      parts.map(({ geometry, skeleton }) => {
        // Meshopt packs normals in interleaved buffers. Build a separate
        // attribute table so unpacking it never mutates the hero's equipment.
        const piece = new T.BufferGeometry().setIndex(geometry.index);
        // Each skin stores its part's translation and uniform scale in every
        // inverse bind. Convert the vertices to the first skin's space.
        // Float positions allow values beyond the original [-1, 1] range.
        const toHead = head.skeleton.boneInverses[0]
          .clone()
          .invert()
          .multiply(skeleton.boneInverses[0]);
        const src = geometry.getAttribute("position");
        const dst = new T.BufferAttribute(new Float32Array(src.count * 3), 3);
        for (let i = 0; i < src.count; i++)
          dst.setXYZ(i, src.getX(i), src.getY(i), src.getZ(i));
        piece.setAttribute("position", dst.applyMatrix4(toHead));
        for (const key of ["normal", "skinIndex", "skinWeight"])
          piece.setAttribute(key, geometry.getAttribute(key));
        deinterleaveGeometry(piece);
        return piece;
      }),
    );
    const material = new T.MeshStandardMaterial({
      color,
      metalness: color === brass ? 0.51 : color === iron ? 0.25 : 0.04,
      roughness: color === brass ? 0.36 : 0.71,
      side: T.DoubleSide,
    });
    head.material = material;
    if (geo) {
      head.geometry = geo;
      for (const p of parts.slice(1)) p.removeFromParent();
    } else for (const p of parts) p.material = material;
  }
  return { ...knight, scene: body };
}

function jewel() {
  const b = new Night();
  b.put(new T.TorusGeometry(0.238, 0.032, 7, 16), 0, 0, 0, brass);
  b.put(new T.TorusGeometry(0.052, 0.02, 6, 12), 0, 0.29, 0, honey);
  b.put(
    new T.OctahedronGeometry(0.18).scale(0.8, 1.22, 0.66),
    0,
    0,
    0,
    aqua,
    0,
    pi / 4,
  );
  for (const s of [-1, 1]) {
    b.block(0.11 * s, 0.56, 0, 0.018, 0.59, 0.02, brass, -s * 0.4);
    b.put(new T.OctahedronGeometry(0.048), 0.216 * s, 0, 0, honey);
  }
  return b.mesh();
}
function prize() {
  const b = new Night();
  b.post(0, 0, 0, 0.53, 0.48, 0.1, brass, 12);
  b.post(0, 0.071, 0, 0.53, 0.51, 0.095, imperial, 12);
  b.post(0, 0.162, 0, 0.46, 0.46, 0.08, honey, 12);
  for (let i = 0; i < 10; i++) {
    const a = (tau * i) / 10,
      x = 0.397 * Math.sin(a),
      z = 0.397 * Math.cos(a);
    b.post(x, 0.36, z, 0.025, 0.163, 0.48, brass, 5);
    b.put(new T.OctahedronGeometry(0.068), x, 0.595, z, honey);
    b.put(
      new T.OctahedronGeometry(0.065),
      x * 1.31,
      0.093,
      z * 1.31,
      i % 2 ? aqua : 0xff4466,
    );
  }
  return b.mesh();
}
const standX = 0.62,
  standZ = 0.65;
export function trialItem(ray: T.Ray) {
  for (const side of [-1, 1]) {
    if (
      ray.distanceToPoint(new T.Vector3(side * standX, 0.94, alley + standZ)) <
      0.58
    )
      return side > 0 ? "book" : "crown";
  }
}
function truthBook() {
  const b = new Night();
  for (const side of [-1, 1]) {
    const x = 0.34 * side,
      r = 0.17 * side;
    b.block(x, -0.05, 0, 0.72, 0.08, 0.98, blue, r);
    b.block(x, 0.02, 0, 0.655, 0.098, 0.91, 0xffeda2, r);
    b.block(x, 0.09, 0, 0.63, 0.05, 0.88, 0xfff7db, r, 0, false);
    for (let i = 0; i < 6; i++)
      b.block(
        x,
        0.121,
        -0.235 + i * 0.104,
        i === 5 ? 0.27 : 0.45,
        0.015,
        0.034,
        i ? 0x955437 : imperial,
        r,
      );
  }
  b.block(0.026, 0.115, 0.05, 0.058, 0.023, 1.024, imperial);
  return b.mesh();
}
function snare() {
  const b = new Night();
  for (let i = 0; i < 10; i++) {
    const a = (tau * i) / 10;
    b.post(
      0.61 * Math.sin(a),
      0.48,
      0.61 * Math.cos(a),
      0.026,
      0.033,
      1,
      iron,
      6,
    );
  }
  b.post(0, 1, 0, 0.41, 0.68, 0.17, iron);
  b.post(0, 1.1, 0, 0.22, 0.38, 0.07, imperial);
  return b.mesh();
}
function prisonGate() {
  const b = new Night();
  for (let i = -7; i <= 7; i++) {
    b.block(i * 0.31, 2.43, 0, 0.082, 4.9, 0.14, iron);
    b.post(i * 0.31, 0.09, 0, 0.075, 0.026, 0.23, brass, 5);
  }
  for (const y of [0.46, 2.73, 4.45]) {
    b.block(0, y, 0, 4.64, 0.13, 0.18, iron);
    for (let i = -3; i <= 3; i++)
      b.put(new T.OctahedronGeometry(0.073), i * 0.61, y, 0.09, brass);
  }
  return b.mesh();
}

// Isolated courtyard behind the freight stalls. Its coordinates never
// replace the walkable checkpoint. Only the completed escape changes it.
export function court(
  scene: T.Scene,
  art: Art,
  soft: T.Texture,
  sand: T.Texture,
  people: { actor: Actor; shadow: T.Mesh; hat: T.Group }[],
  girl: boolean,
) {
  const root = new T.Group();
  root.position.z = alley;
  scene.add(root);
  const ground = new Night(),
    arch = new Night(),
    flags = new Night(),
    trail = new Night();
  ground.block(0, -0.4, -1.5, 16, 0.8, 19, 0xffd9aa);
  ground.block(19, -0.4, -0.45, 22, 0.8, 4.5, 0xffe0ad);
  for (const s of [-1, 1]) {
    const x = s * 3.43;
    arch.block(x, 3, -4.28, 2.53, 7, 2.33, stone);
    arch.post(s * 2.56, 2.56, -3.04, 0.29, 0.41, 5.44, 0xffd49a, 9);
    for (const y of [0.24, 0.51, 3.76, 4.25])
      arch.post(s * 2.56, y, -3.04, 0.52, 0.56, 0.21, brass, 8);
    arch.block(x, 3.15, -3, 1.14, 3, 0.16, blue);
    arch.block(x, 2.98, -2.89, 0.63, 0.63, 0.09, brass, pi / 4);
    flags.block(x, 3.15, -2.79, 1.19, 3.2, 0.16, imperial);
    flags.block(x, 2.98, -2.67, 0.71, 0.71, 0.11, brass, pi / 4);
    flags.block(x, 2.98, -2.61, 0.46, 0.46, 0.12, iron, pi / 4);
    arch.block(s * 1.52, 0.031, -2, 0.068, 0.025, 13, brass);
    for (let i = 0; i < 16; i++) {
      arch.block(
        s * 1.4,
        0.029,
        3.2 - i * 0.81,
        0.12,
        0.012,
        0.12,
        brass,
        0,
        pi / 4,
      );
    }
    for (let i = 0; i < 7; i++) {
      const a = (i * pi) / 14;
      arch.block(
        s * 2.41 * Math.cos(a),
        2.4 + 2.41 * Math.sin(a),
        -3.98,
        0.66,
        0.54,
        2.12,
        i % 2 ? stone : 0xe6955e,
        s * a,
      );
    }
    for (let i = 0; i < 9; i++) {
      const u = 5 + 3 * i,
        z = -0.45 + s * 2.04;
      arch.post(u, 1.66, z, 0.115, 0.153, 3.54, 0x843729, 7);
      arch.post(u, 3.1, z, 0.19, 0.2, 0.21, brass);
      arch.block(u, 3.34, z, 3.05, 0.14, 0.16, brass);
      arch.block(u - 1.5, 0.46, z, 3, 0.08, 0.12, 0x9d4c35);
      arch.block(u, 0.08, z, 3, 0.15, 0.23, 0x9d4c35);
      arch.block(u - 1.5, 0.031, z - 0.38 * s, 3, 0.03, 0.12, blue);
      if (i % 2 === 1) {
        arch.post(u, 2.78, z - 0.21 * s, 0.2, 0.25, 0.54, 0xffb432, 7, false);
        arch.post(u, 3.11, z - 0.21 * s, 0.11, 0.34, 0.16, imperial, 7);
      }
    }
  }
  arch.block(0, 0.013, -2, 3.13, 0.023, 13, 0x8b2347);
  arch.block(0, 5.18, -4.17, 9.4, 1.6, 2.16, stone);
  arch.block(0, 5.17, -2.96, 9.44, 0.2, 0.29, brass);
  for (let i = 0; i < 9; i++) arch.block(i - 4, 6.16, -4, 0.65, 0.65, 2, stone);
  for (let i = 0; i < 6; i++) {
    const x = 6.62 + 3 * i;
    arch.block(x, 3.54, -0.45, 2.9, 0.096, 4.48, i % 2 ? 0xffe39b : imperial);
  }
  // Bright footprints curve toward the far arch. They point the same way as Hope.
  for (let i = 0; i < 38; i++) {
    const x = 1.3 + 0.73 * i,
      z = -0.45 + 0.43 * Math.sin(x * 0.54) + (i % 2 ? 0.11 : -0.11);
    trail.post(x, 0.043, z, 0.082, 0.074, 0.016, honey, 7, false);
    trail.block(x + 0.122, 0.045, z, 0.175, 0.02, 0.117, 0x73fff2, 0, 0, false);
  }
  const curtain = flags.mesh(),
    tracks = trail.mesh(),
    gate = prisonGate(),
    pendant = jewel(),
    crown = prize();
  const shine = glow(soft, 0x4afffa, 1.47, 1.47, 0.72),
    glint = glow(soft, 0xffb84b, 2.36, 2.36, 0.64);
  const counter = new Night();
  counter.post(0, 0.34, 0, 0.31, 0.44, 0.69, iron, 8);
  counter.post(0, 0.74, 0, 0.69, 0.65, 0.15, brass);
  counter.post(0, 0.825, 0, 0.61, 0.62, 0.12, imperial);
  const plinth = counter.mesh();
  const lectern = plinth.clone(false),
    book = truthBook(),
    cage = snare();
  const guide = new Night();
  guide.post(0, 0, 0, 0.145, 0, 0.185, honey, 4, false);
  const arrow = guide.mesh(),
    light = glow(soft, 0x3bffff, 2.4, 2.3, 0.7);
  plinth.scale.set(0.72, 0.84, 0.72);
  lectern.scale.copy(plinth.scale);
  plinth.add(crown, glint, cage);
  crown.position.y = cage.position.y = 0.87;
  glint.position.y = 1.25;
  lectern.add(book, light, arrow);
  book.position.y = 1.15;
  book.rotation.x = 0.81;
  light.position.y = 1.29;
  root.add(lectern);
  const exit = glow(soft, 0xffcf58, 9, 8, 0.86);
  exit.position.set(29, 1.51, -0.45);
  root.add(
    ground.mesh(sand),
    arch.mesh(),
    tracks,
    curtain,
    gate,
    pendant,
    shine,
    plinth,
    exit,
  );
  const soldier = uniforms(art.knight!);
  const guards = [
    soldier,
    { ...soldier, scene: clone(soldier.scene) as T.Group },
  ].map((src) => {
    const actor = new Actor(src),
      shadow = shade(2, 1.26);
    actor.body.scale.setScalar(1.22);
    root.add(actor.body, shadow);
    return { actor, shadow };
  });
  const faithful = people[girl ? 1 : 0],
    hope = people[girl ? 0 : 1];
  function pose(
    p: { actor: Actor; shadow: T.Mesh },
    x: number,
    z: number,
    yaw: number,
    clip: string,
    dt: number,
    period: number,
  ) {
    const { actor, shadow } = p;
    actor.body.visible = shadow.visible = true;
    actor.body.position.set(x, 0.032, z);
    actor.body.rotation.y = yaw;
    shadow.position.set(x, 0.058, z);
    actor.play(clip, period);
    actor.step(dt);
  }
  return (v: Trial | undefined, dt: number) => {
    root.visible = !!v;
    if (!v) return;
    const { age: a, step: s } = v;
    const walking = s === "warning",
      running = s === "run";
    const seized = s === "arrest" || walking || running;
    const approach = s === "gift" ? 0 : s === "offer" ? ease(a / 1.59) : 1;
    const close = s === "arrest" ? ease(a / 1.34) : walking || running ? 1 : 0;
    const turn = walking ? ease((a - 0.36) / 0.55) : 0;
    const back = walking ? -5.55 * progress((a - 0.66) / 2.23) : 0;
    const headshake =
      s === "truth" ? Math.sin(a * 11) * 0.24 * (1 - ease(a / 1.72)) : 0;
    if (!running) {
      pose(
        faithful,
        0,
        alley + back,
        turn * pi + headshake,
        walking && turn > 0.2 && a < 3
          ? "Walk"
          : s === "truth"
            ? "Look Around"
            : "Idle",
        dt,
        walking ? 0.64 : 2.2,
      );
    }
    for (const [i, p] of guards.entries()) {
      const side = i ? 1 : -1;
      p.actor.body.visible = p.shadow.visible = !running;
      if (running) continue;
      const x = side * (1.56 - 0.61 * close);
      const z = -5.92 + 4.98 * approach + 0.93 * close + back;
      const walk =
        (s === "offer" && a < 1.61) ||
        (s === "arrest" && a < 1.33) ||
        (walking && turn > 0.2 && a < 3);
      pose(
        p,
        x,
        z,
        turn * pi - side * 0.25 * (1 - turn),
        walk ? "Walk" : s === "truth" ? "Talk" : "Idle",
        dt,
        walk ? 0.63 : 2.5,
      );
    }
    curtain.visible = seized;
    curtain.position.y = s === "arrest" ? 3.1 * (1 - ease(a / 0.45)) : 0;
    gate.position.set(
      0,
      4.75 * (running ? 0 : walking ? 1 - ease((a - 2.75) / 0.42) : 1),
      -3.23,
    );
    pendant.visible = shine.visible = s === "gift";
    if (pendant.visible) {
      const rise = ease(a / 0.48),
        give = ease((a - 1.15) / 1.15);
      pendant.position.set(
        -0.47 + 0.47 * give,
        0.68 + rise * 0.44 - 0.3 * give,
        0.57 + give * 2.08,
      );
      pendant.rotation.y = 0.47 * Math.cos(a * 4);
      pendant.scale.setScalar(0.81 - 0.38 * give);
      shine.position.copy(pendant.position);
    }
    lectern.visible = s === "choice" || s === "trap" || s === "truth";
    plinth.visible = s === "offer" || lectern.visible;
    if (plinth.visible) {
      const leave = s === "truth" ? ease((a - 0.53) / 0.91) : 0;
      const slide = s === "offer" ? 1 - ease(a / 0.79) : leave;
      plinth.position.set(-standX - 2.61 * slide, 0, standZ);
      crown.rotation.y = a * 1.33;
      cage.visible = s === "trap";
      cage.position.y = 0.87 + 3 * (1 - ease(a / 0.37));
      glint.material.color.setHex(cage.visible ? 0xff2121 : 0xffb84b);
      lectern.position.set(
        standX + 2.61 * leave,
        s === "choice" ? 1.5 * (ease(a / 0.42) - 1) : 0,
        standZ,
      );
      arrow.visible = s === "choice" && a > 2.82;
      arrow.position.y = 1.825 + 0.04 * Math.cos(a * 11);
      arrow.rotation.y = a * 3;
    }
    tracks.visible = running;
    if (running) {
      const x = distance(a) + 3.53;
      pose(
        hope,
        x,
        alley - 0.45 + 0.43 * Math.sin(x * 0.54),
        -pi / 2 - pi * ease((a - 0.57) / 0.45),
        a > 0.8 ? "Run" : "Idle",
        dt,
        a > 0.8 ? 0.62 : 2,
      );
    }
  };
}
