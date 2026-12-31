import * as T from "three";
import { drawPic } from "../pictos";
import { crate } from "./props";
import { cell, mirrors, sun, trace, windows, type Seal } from "./seal";
import { Batch, clamp, glow, painted, pi, rng, tau } from "./valley";

// Both mechanisms live at the exit in the hall's coordinate system.
// Local +Z is out of the glass, or up out of the water.
const honey = 0xf5bd61,
  light = 0xffecaa,
  copper = 0x9b4826,
  ink = 0x181532;
const unit = 0.54;
const arc = (r: number, d: number, n = 32) => new T.TorusGeometry(r, d, 6, n);
const cylinder = (r: number, h: number, n = 28) => new T.CylinderGeometry(r, r, h, n).rotateX(pi / 2);
const ease = (p: number) => p * p * (3 - 2 * p);
export function focusSeal(glass: boolean, x: number, h: number, pixels: number, opening: number) {
  const reveal = ease(clamp((opening - 0.55) / 0.85, 0, 1));
  const pitch = (glass ? 0 : 1.29) * (1 - reveal);
  const distance = 3.85;
  const fov = (360 / pi) * Math.atan((h * unit) / (2 * pixels * distance));
  return {
    x,
    pitch,
    y: glass ? 2.06 : 1.03 + Math.sin(pitch) * distance + reveal * 0.58,
    z: (glass ? -0.89 : 0.33) + Math.cos(pitch) * distance - reveal * (glass ? 0.75 : 1.35),
    fov: fov + (61 - fov) * reveal,
  };
}
function surface(map: T.Texture, size: number) {
  return new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshBasicMaterial({ map, fog: false }));
}
// A hand-leaded rose window or a tiled sluice. These static details take
// one draw call, leaving the moving brass and glass in real relief.
function enamel(glass: boolean) {
  return painted(512, (c, n) => {
    const r = rng(7123);
    if (glass) {
      c.translate(256, 256);
      c.strokeStyle = "#160f2c";
      const tiles = ["#41285f", "#644181", "#814268", "#503682", "#392b69", "#174775", "#12517c", "#263b70"];
      for (let row = 0; row < 7; row++) {
        const radius = row * 51;
        const pieces = row < 2 ? 12 : 28;
        for (let k = 0; k < pieces; k++) {
          const a = (tau * (k + (row % 2) * 0.5)) / pieces;
          c.beginPath();
          c.arc(0, 0, radius, a, a + tau / pieces);
          c.arc(0, 0, radius + 52, a + tau / pieces, a, true);
          c.closePath();
          c.fillStyle = tiles[Math.floor(r() * tiles.length)];
          c.fill();
          c.lineWidth = 3;
          c.stroke();
        }
      }
      for (let j = 0; j < 12; j++) {
        c.rotate(pi / 6);
        c.beginPath();
        c.moveTo(0, 0);
        c.quadraticCurveTo(82, 110, 0, 220);
        c.quadraticCurveTo(-82, 110, 0, 0);
        c.fillStyle = j % 2 ? "#7f438788" : "#264a898d";
        c.fill();
        c.lineWidth = 6;
        c.strokeStyle = "#211532";
        c.stroke();
        c.lineWidth = 1.3;
        c.strokeStyle = "#ca845b";
        c.stroke();
      }
      c.resetTransform();
    } else {
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 5; i++) {
          const x = (i * n) / 5,
            y = (j * n) / 5;
          const g = c.createLinearGradient(x, y, x + 30, y + 100);
          g.addColorStop(0, "#258fa0");
          g.addColorStop(1, (i + j) % 2 ? "#146078" : "#10536b");
          c.fillStyle = g;
          c.fillRect(x, y, 103, 103);
          c.strokeStyle = "#7dffff75";
          c.lineWidth = 2;
          c.strokeRect(x + 3, y + 3, 96, 96);
          c.fillStyle = "#bcfff75a";
          for (let k = 0; k < 9; k++) {
            c.beginPath();
            c.ellipse(x + r() * 100, y + r() * 100, 1 + r() * 8, 0.5 + r(), -0.19, 0, tau);
            c.fill();
          }
        }
    }
    const shade = c.createRadialGradient(256, 256, 20, 256, 256, 355);
    shade.addColorStop(0, "#06163100");
    shade.addColorStop(1, "#000419ae");
    c.fillStyle = shade;
    c.fillRect(0, 0, n, n);
  });
}
function rim(glass: boolean) {
  const b = new Batch();
  b.block(0, 0, -0.22, 5.52, 5.52, 0.4, ink, 0, 0, false);
  for (const side of [-1, 1])
    for (const vertical of [false, true]) {
      for (const [r, width, z, color] of [
        [2.52, 0.054, 0.05, honey],
        [2.59, 0.12, 0.077, glass ? 0x872951 : 0x156076],
        [2.68, 0.073, 0.109, light],
        [2.74, 0.08, 0.024, copper],
      ]) {
        b.block(
          vertical ? side * r : 0,
          vertical ? 0 : side * r,
          z,
          vertical ? width : 5.42,
          vertical ? 5.42 : width,
          0.13,
          color,
          0,
          0,
          false,
        );
      }
      for (let t = -4; t <= 4; t++) {
        const a = t * 0.52;
        b.block(
          vertical ? side * 2.59 : a,
          vertical ? a : side * 2.59,
          0.16,
          0.071,
          0.071,
          0.04,
          honey,
          pi / 4,
          0,
          false,
        );
      }
    }
  for (const x of [-2.59, 2.59])
    for (const y of [-2.59, 2.59]) {
      b.put(cylinder(0.228, 0.14, 8), x, y, 0.14, copper, 0, 0, 0, false);
      b.put(arc(0.167, 0.037, 8), x, y, 0.235, honey, 0, 0, 0, false);
      b.put(new T.OctahedronGeometry(0.146), x, y, 0.25, glass ? 0xff5384 : 0x23fdee, 0);
    }
  return b;
}
function medallion(group: T.Group, b: Batch, emoji: string, x: number, y: number, z: number, size: number) {
  b.put(cylinder(size * 0.53, 0.11), x, y, z - 0.075, copper, 0, 0, 0, false);
  b.put(arc(size * 0.49, 0.045), x, y, z, honey, 0, 0, 0, false);
  const sign = surface(
    painted(160, (c) => {
      c.beginPath();
      c.arc(80, 80, 78, 0, tau);
      c.fillStyle = "#fff1c3";
      c.fill();
      drawPic(c, emoji, 80, 80, 116);
    }),
    size,
  );
  sign.material.alphaTest = 0.5;
  sign.position.set(x, y, z + 0.006);
  group.add(sign);
}
function canal(s: Seal, root: T.Group, b: Batch, soft: T.Texture, picture: string) {
  for (const i of s.rocks) {
    const [x, y] = cell(i);
    for (const [r, z, tint] of [
      [0.495, 0.014, 0x0b344a],
      [0.46, 0.093, 0x402934],
      [0.407, 0.207, 0x915031],
      [0.41, 0.3, 0xe5a75b],
      [0.33, 0.35, 0x1b3851],
    ]) {
      b.put(cylinder(r, 0.108, 8), x - 2, 2 - y, z, tint, pi / 8, 0, 0, false);
    }
    b.put(arc(0.236, 0.033, 8), x - 2, 2 - y, 0.411, honey, pi / 8, 0, 0, false);
    b.block(x - 2, 2 - y, 0.42, 0.14, 0.14, 0.05, light, pi / 4, 0, false);
  }
  b.put(arc(0.56, 0.035), 0, 0, 0.066, 0xffdf54, 0, 0, 0, false);
  medallion(root, b, picture, 0, 0, 0.09, 0.89);
  const pool = glow(soft, 0xffd143, 2.45);
  pool.position.z = 0.04;
  root.add(pool);
  const cargo = crate("");
  cargo.scale.setScalar(0.68);
  const raft = new T.Group();
  cargo.position.y = -0.39;
  const trim = new Batch();
  medallion(raft, trim, picture, 0, 0, 0.47, 0.56);
  raft.add(cargo, trim.mesh());
  const foam = new T.Mesh(arc(0.57, 0.023), new T.MeshBasicMaterial({ color: 0x81ffff, transparent: true }));
  const trail = new T.Group();
  for (let i = 0; i < 9; i++) {
    const drop = glow(soft, 0xe4ffff, 0.245);
    trail.add(drop);
  }
  root.add(raft, foam, trail);
  return (t: number, p: number) => {
    const [ax, ay] = cell(s.from),
      [x, y] = cell(s.state);
    const q = ease(p);
    raft.position.set(
      ax - 2 + (x - ax) * q,
      2 - ay + (ay - y) * q,
      0.12 + Math.sin(t * 3) * 0.018 - Math.min(0.2, s.opening) * 0.51,
    );
    raft.rotation.x = 0.017 * Math.sin(t * 3.1) + 0.028 * (ay - y) * Math.sin(tau * p);
    raft.rotation.y = 0.032 * (x - ax) * Math.sin(tau * p);
    foam.position.set(raft.position.x, raft.position.y, 0.064);
    foam.scale.setScalar(0.9 + ((t * 1.24) % 1) * 0.62);
    foam.material.opacity = 0.65 * (1 - ((t * 1.24) % 1));
    pool.material.opacity = 0.74 + 0.18 * Math.cos(t * 4);
    trail.visible = s.hinted >= 0;
    if (trail.visible) {
      const [tx, ty] = cell(s.next(s.state, s.hinted));
      trail.children.forEach((drop, i) => {
        const u = (i / 9 + t * 0.62) % 1;
        drop.position.set(x - 2 + (tx - x) * u, 2 - y + (y - ty) * u, 0.42);
      });
    }
  };
}
function glasswork(s: Seal, root: T.Group, b: Batch, soft: T.Texture, pictures: string[]) {
  const sx = sun[0] - 2,
    sy = 2 - sun[1];
  for (let k = 0; k < 12; k++) {
    const a = (k * pi) / 6;
    b.block(sx + 0.38 * Math.sin(a), sy + 0.38 * Math.cos(a), 0.16, 0.064, 0.18, 0.084, honey, -a, 0, false);
  }
  b.put(cylinder(0.265, 0.15), sx, sy, 0.16, 0xffffb8, 0, 0, 0, false);
  const flare = glow(soft, 0xffad29, 2.2);
  flare.position.set(sx, sy, 0.27);
  root.add(flare);
  windows.forEach(([x, y], i) =>
    medallion(root, b, pictures[(i - s.goal + windows.length) % windows.length], x - 2, 2 - y, 0.21, 0.97),
  );
  const knobs = mirrors.map(([x, y]) => {
    b.put(cylinder(0.49, 0.154), x - 2, 2 - y, 0.091, ink, 0, 0, 0, false);
    b.put(arc(0.447, 0.038), x - 2, 2 - y, 0.184, honey, 0, 0, 0, false);
    const dial = new Batch();
    for (const turn of [0, pi]) {
      const edge = new T.TorusGeometry(0.337, 0.026, 5, 20, pi * 0.73);
      dial.put(edge, 0, 0, 0.025, 0x67faff, turn + 0.42, 0, 0, false);
      dial.put(
        new T.ConeGeometry(0.068, 0.145, 3),
        0.296 * Math.cos(turn + 0.44),
        0.142 * Math.cos(turn),
        0.03,
        0xa8faff,
        turn - 2.64,
        0,
        0,
        false,
      );
    }
    dial.block(0, 0, 0.085, 0.96, 0.185, 0.118, 0x1b8ca6, 0, 0, false);
    dial.block(0, 0.025, 0.15, 0.9, 0.105, 0.036, 0xe5ffff, 0, 0, false);
    for (const side of [-1, 1]) dial.block(0.45 * side, 0, 0.15, 0.082, 0.25, 0.09, light, 0, 0, false);
    const knob = dial.mesh();
    knob.position.set(x - 2, 2 - y, 0.2);
    root.add(knob);
    return knob;
  });
  // Trace only when a wheel turns. A bright core and a wider translucent
  // halo share one instanced strip per layer, independent of the route.
  const line = (width: number, color: number, opacity: number) => {
    const mesh = new T.InstancedMesh(
      new T.PlaneGeometry(1, width),
      new T.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        blending: T.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
      mirrors.length * 2,
    );
    mesh.frustumCulled = false;
    root.add(mesh);
    return mesh;
  };
  const core = line(0.074, 0xfff4ac, 1),
    bloom = line(0.27, 0xff8a13, 0.54);
  const tip = glow(soft, 0xffad30, 1.63);
  root.add(tip);
  const dummy = new T.Object3D();
  let previous = -1;
  return (t: number, p: number) => {
    knobs.forEach((knob, i) => {
      const start = (s.from >> i) & 1,
        end = (s.state >> i) & 1;
      knob.rotation.z = pi / 4 - ((start + (end - start) * ease(p)) * pi) / 2;
    });
    const mask = p < 0.5 ? s.from : s.state;
    if (mask !== previous) {
      previous = mask;
      const { points, window } = trace(mask);
      for (const layer of [core, bloom]) {
        layer.count = points.length - 1;
        for (let i = 1; i < points.length; i++) {
          const [ax, ay] = points[i - 1],
            [x, y] = points[i];
          dummy.position.set((x + ax) * 0.5 - 2, 2 - (y + ay) * 0.5, 0.267);
          dummy.rotation.z = Math.atan2(ay - y, x - ax);
          dummy.scale.x = Math.hypot(x - ax, y - ay);
          dummy.updateMatrix();
          layer.setMatrixAt(i - 1, dummy.matrix);
        }
        layer.instanceMatrix.needsUpdate = true;
      }
      const [x, y] = points[points.length - 1];
      tip.position.set(x - 2, 2 - y, 0.32);
      tip.material.color.setHex(window === s.goal ? 0x62ffcd : window >= 0 ? 0xff7751 : 0xffb51b);
    }
    tip.material.opacity = 0.69 + 0.19 * Math.sin(7 * t);
    bloom.material.opacity = 0.48 + 0.14 * Math.sin(5 * t);
  };
}
export function relief(s: Seal, pictures: string[], soft: T.Texture, x: number) {
  const root = new T.Group();
  const glass = s.kind === "glass";
  const b = rim(glass);
  const update = glass ? glasswork(s, root, b, soft, pictures) : canal(s, root, b, soft, pictures[0]);
  root.add(surface(enamel(glass), 5.04), b.mesh());
  root.scale.setScalar(unit);
  root.rotation.x = glass ? 0 : -pi / 2;
  root.position.set(x, glass ? 2.06 : 0.92, glass ? -1.05 : 0.33);
  const group = new T.Group();
  group.add(root);
  if (!glass) {
    const stand = new Batch();
    stand.post(0, -0.54, 0, 0.97, 0.73, 0.88, 0x28757a, 8);
    const base = stand.mesh();
    base.rotation.x = pi / 2;
    base.scale.setScalar(1 / unit);
    root.add(base);
  }
  return {
    group,
    step(t: number, lift: number) {
      const rise = ease(clamp((s.opening - 0.39) / 0.78, 0, 1));
      root.position.y = glass ? 2.06 + lift : 0.92 - rise * 1.71;
      root.visible = glass ? lift < 4 : rise < 0.72;
      if (root.visible) update(t, s.motion ? 1 - s.motion / s.duration : 1);
    },
  };
}
