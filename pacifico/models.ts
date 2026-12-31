import { airColors } from "./routes";
import * as T from "three";

// Bake static pieces into one vertex-coloured mesh per actor, including the markings.
const TAU = Math.PI * 2;
const rock = new T.IcosahedronGeometry(1, 1),
  ball = new T.SphereGeometry(1, 24, 14),
  cube = new T.BoxGeometry();
const distant = new T.IcosahedronGeometry(1, 0);
const tubes = new Map<number, T.CylinderGeometry>();
export const hull = new T.MeshPhongMaterial({
  vertexColors: true,
  shininess: 45,
  specular: 0x425366,
  side: T.DoubleSide,
});
const land = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
export class Builder {
  detail = true;
  indices: number[] = [];
  p: number[] = [];
  c: number[] = [];
  n: number[] = [];
  shape(
    g: T.BufferGeometry,
    col: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    const m = new T.Matrix4()
      .makeRotationFromEuler(new T.Euler(rx, ry, rz))
      .scale(new T.Vector3(w, h, d))
      .setPosition(x, y, z);
    const norm = new T.Matrix3().getNormalMatrix(m),
      v = new T.Vector3(),
      color = new T.Color(col);
    const pos = g.attributes.position as T.BufferAttribute,
      ns = g.attributes.normal as T.BufferAttribute;
    // Keep shared vertices within each part. Its original index order
    // preserves the triangles, normals and hard edges exactly.
    const base = this.p.length / 3;
    for (let j = 0; j < (g.index?.count ?? pos.count); j++) this.indices.push(base + (g.index ? g.index.getX(j) : j));
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m);
      this.p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(ns, i).applyNormalMatrix(norm);
      this.n.push(v.x, v.y, v.z);
      this.c.push(color.r, color.g, color.b);
    }
  }
  box(...a: Parameters<Builder["piece"]>) {
    this.shape(cube, ...a);
  }
  oval(...a: Parameters<Builder["piece"]>) {
    this.shape(ball, ...a);
  }
  piece(col: number, x: number, y: number, z: number, w: number, h: number, d: number, rx = 0, ry = 0, rz = 0) {
    this.shape(this.detail ? rock : distant, col, x, y, z, w, h, d, rx, ry, rz);
  }
  tube(col: number, x: number, y: number, z: number, r: number, h: number, taper = 1, rx = 0, rz = 0) {
    if (!tubes.has(taper)) tubes.set(taper, new T.CylinderGeometry(taper, 1, 1, 24));
    this.shape(tubes.get(taper)!, col, x, y, z, r, h, r, rx, 0, rz);
  }
  tri(col: number, a: number[], b: number[], c: number[]) {
    const u = new T.Vector3().fromArray(a),
      v = new T.Vector3().fromArray(b),
      w = new T.Vector3().fromArray(c);
    const n = v.sub(u).cross(w.sub(u)).normalize(),
      k = new T.Color(col);
    const base = this.p.length / 3;
    this.indices.push(base, base + 1, base + 2);
    this.p.push(...a, ...b, ...c);
    for (let i = 0; i < 3; i++) {
      this.n.push(n.x, n.y, n.z);
      this.c.push(k.r, k.g, k.b);
    }
  }
  mesh(mat: T.Material = hull) {
    const g = new T.BufferGeometry();
    for (const [key, arr] of [
      ["position", this.p],
      ["normal", this.n],
      ["color", this.c],
    ] as const)
      g.setAttribute(key, new T.Float32BufferAttribute(arr, 3));
    g.setIndex(this.indices);
    return new T.Mesh(g, mat);
  }
}
const ink = 0x102943,
  aqua = 0x18cbec,
  white = 0xfff8e5,
  orange = 0xff5621,
  gold = 0xffbf17;
// Nose points toward -Z. Tapered airfoils, twin turbines, swept stabilisers and glass canopy.
export function interceptor(frame = 0) {
  const blue = airColors[frame],
    wingSweep = [0, 0.34, -0.27, 0.16, 0.07][frame];
  const b = new Builder();
  b.oval(white, 0, 0, -0.14, 0.46, 0.42, 2.36);
  b.oval(blue, 0, 0.112, -0.15, 0.42, 0.4, 2.28);
  b.oval(gold, 0, 0.03, -2.13, 0.23, 0.2, 0.49);
  b.oval(ink, 0, 0.41, -0.61, 0.385, 0.38, 0.97);
  b.oval(0x1582af, 0, 0.48, -0.67, 0.35, 0.33, 0.86);
  b.oval(0x9dffff, -0.13, 0.68, -0.81, 0.13, 0.11, 0.44);
  for (const z of [-0.95, -0.15]) b.oval(ink, 0, 0.464, z, 0.365, 0.35, 0.055);
  b.oval(ink, 0, 0.23, 0.75, 0.32, 0.27, 0.71);
  for (let i = 0; i < 5; i++) b.box(0x79a7bc, 0, 0.5 - i * 0.02, 0.48 + i * 0.13, 0.43, 0.03, 0.053);
  for (const s of [-1, 1]) {
    function wing(a: number, c: number, col: number) {
      const front = (x: number) => [x * s, 0.025 * x, -1.37 + (0.55 + wingSweep) * x],
        back = (x: number) => [x * s, 0.025 * x, 0.65 + (0.16 + wingSweep) * x];
      const edge = (x: number) => [x * s, 0.165, -0.52 + (0.4 + wingSweep) * x];
      for (const [f, h] of [
        [front, edge],
        [edge, back],
        [back, front],
      ]) {
        b.tri(col, f(a), f(c), h(c));
        b.tri(col, f(a), h(c), h(a));
      }
    }
    wing(0.15, 1.34, blue);
    wing(1.34, 2.32, white);
    wing(2.32, 2.57, blue);
    wing(2.57, 2.96, gold);
    wing(2.96, 3.12, ink);
    b.box(blue, 1.87 * s, 0.123, 0.54 + wingSweep * 1.87, 1.0, 0.045, 0.08, 0, -(0.16 + wingSweep) * s);
    b.tube(blue, 1.92 * s, 0.147, 0.13 + wingSweep * 1.92, 0.31, 0.025);
    b.tube(white, 1.92 * s, 0.164, 0.13 + wingSweep * 1.92, 0.245, 0.02);
    b.tube(orange, 1.92 * s, 0.181, 0.13 + wingSweep * 1.92, 0.16, 0.02);
    b.oval(gold, 3.08 * s, 0.13, 0.69 + wingSweep * 3.08, 0.085, 0.1, 0.64);
    b.box(ink, s * 2.55, 0.05, -0.12 + wingSweep * 2.55, 0.105, 0.11, 0.87);
    if (frame === 1 || frame === 4) {
      b.tri(blue, [s * 0.22, 0.02, -1.88], [s * 1.48, 0.06, -0.63], [s * 0.22, 0.1, -0.9]);
      b.box(blue, s * 2.92, 0.33, 0.68 + wingSweep * 3, 0.12, 0.85, 0.63, 0.35, 0, -0.38 * s);
    }
    if (frame === 2 || frame === 4) {
      b.oval(ink, s * 2.36, 0.06, wingSweep * 2.3, 0.19, 0.2, 1.18);
      b.tube(aqua, s * 2.36, 0.06, 0.94 + wingSweep * 2.3, 0.18, 0.16, 1, Math.PI / 2);
      b.box(white, s * 2.36, 0.22, wingSweep * 2.3, 0.1, 0.1, 1.3);
    }
    if (frame === 3) {
      b.tube(ink, s * 2.36, 0.09, 0.71, 0.67, 0.21);
      b.tube(aqua, s * 2.36, 0.09, 0.71, 0.54, 0.23);
      b.tube(blue, s * 2.36, 0.09, 0.71, 0.43, 0.25);
      b.box(white, s * 2.36, 0.24, 0.71, 0.13, 0.04, 0.93);
    }
    b.oval(blue, s * 0.89, 0.04, 0.12, 0.395, 0.39, 1.79);
    b.oval(white, s * 0.89, 0.12, 0.04, 0.346, 0.351, 1.49);
    b.box(gold, s * 0.89, 0.45, 0.09, 0.135, 0.035, 1.04);
    for (const z of [-1.09, 1.16]) b.tube(ink, s * 0.89, 0.07, z, 0.347, 0.23, 1, Math.PI / 2);
    b.tube(0x557795, s * 0.89, 0.07, 1.49, 0.34, 0.49, 0.85, Math.PI / 2);
    b.tube(gold, s * 0.89, 0.07, 1.65, 0.31, 0.12, 1, Math.PI / 2);
    b.tube(ink, s * 0.89, 0.07, 1.76, 0.292, 0.17, 1, Math.PI / 2);
    b.tube(aqua, s * 0.89, 0.07, 1.85, 0.245, 0.04, 1, Math.PI / 2);
    b.tube(white, s * 0.89, 0.07, 1.88, 0.157, 0.05, 1, Math.PI / 2);
    b.box(white, s * 0.73, 0.09, 1.74, 1.38, 0.087, 0.47, 0, -s * 0.27);
    b.box(gold, s * 1.39, 0.09, 1.92, 0.24, 0.1, 0.49, 0, -s * 0.27);
    b.box(blue, s * 0.54, 0.56, 1.38, 0.12, 1.25, 0.61, 0.48, 0, -s * 0.29);
    b.box(gold, s * 0.68, 1.05, 1.63, 0.14, 0.205, 0.65, 0.48, 0, -s * 0.29);
    b.box(white, s * 0.615, 0.83, 1.52, 0.14, 0.1, 0.62, 0.48, 0, -s * 0.29);
    b.box(ink, s * 0.46, 0.23, 1.24, 0.14, 0.19, 1.1);
  }
  return b.mesh();
}
export function drone() {
  const b = new Builder();
  b.oval(0xd8173b, 0, 0, 0, 0.59, 0.51, 1.4);
  b.oval(ink, 0, 0.23, 0.65, 0.46, 0.47, 0.61);
  b.box(0xffad2a, 0, 0.3, 0.68, 0.5, 0.107, 0.18);
  for (const s of [-1, 1]) {
    b.oval(0xe92339, s * 0.88, 0, -0.05, 1.07, 0.213, 0.49, 0, 0.37 * s, -0.19 * s);
    b.tube(ink, s * 1.48, -0.16, -0.31, 0.287, 1.32, 1, Math.PI / 2);
    b.box(orange, s * 1.48, -0.16, 0.23, 0.32, 0.35, 0.35);
    b.box(white, s * 1.03, 0, -0.09, 0.18, 0.24, 0.79, 0, 0.37 * s, -0.19 * s);
    b.box(0xf33838, s * 0.35, 0.4, -0.54, 0.1, 0.77, 0.5, -0.51, 0, -s * 0.41);
  }
  return b.mesh();
}
export function leviathan() {
  const b = new Builder();
  b.piece(ink, 0, 0.3, 0, 3.1, 2.5, 3.6);
  b.oval(0x293560, 0, 0.32, 1, 3.02, 2.04, 2.31);
  b.oval(0xd52938, 0, 0.45, 1.31, 2.61, 1.83, 2.17);
  b.oval(ink, 0, 0.7, 1.9, 2.19, 1.23, 1.81);
  for (let j = 0; j < 4; j++)
    b.tube([0x333a50, 0xb6852d, 0x501343, 0xff4521][j], 0, 0.24, 3.6 + j * 0.08, 1.15 - j * 0.17, 0.38, 1, Math.PI / 2);
  b.box(ink, 0, 0.47, 2.22, 3.2, 1.64, 0.45);
  b.box(orange, 0, 0.7, 2.49, 2.64, 0.37, 0.15);
  b.box(gold, 0, 0.71, 2.56, 1, 0.29, 0.12);
  for (const s of [-1, 1]) {
    b.oval(0x911441, s * 4, 0.38, 0, 4.98, 1.08, 2.19, 0, -s * 0.23, s * 0.16);
    b.oval(0x273b62, s * 4.32, 0.72, 0, 4.61, 0.82, 1.72, 0, -s * 0.23, s * 0.16);
    for (let j = 0; j < 6; j++) b.box(0xffca42, s * (2.42 + j * 0.34), 1.03, 0.999, 0.147, 0.26, 0.92, -0.26, 0, 0.33);
    b.box(0xf5313c, s * 4.5, 0.27, 1.3, 4, 1.0, 0.67, 0, -s * 0.23, s * 0.16);
    b.box(ink, s * 3.74, -0.33, 1.26, 1.17, 1.03, 3.4);
    b.box(orange, s * 3.74, -0.33, 3.02, 0.72, 0.54, 0.22);
    b.box(0x433472, s * 2.11, 1.45, -1.2, 0.57, 3.2, 1.85, -0.38, 0, -s * 0.36);
    b.box(orange, s * 2.6, 2.76, -1.7, 0.62, 0.42, 1.87, -0.38, 0, -s * 0.36);
    for (const [r, z, col] of [
      [1.88, 0, ink],
      [1.63, 1, 0xac2442],
      [1.47, 1.66, ink],
      [1.27, 1.85, orange],
      [0.99, 2, 0xffcf35],
      [0.81, 2.07, ink],
    ])
      b.tube(col, s * 6.2, 0.8, z, r, z ? 0.42 : 3, 1, Math.PI / 2);
    for (let i = 0; i < 10; i++)
      b.box(
        0x415879,
        6.2 * s + Math.cos(i * 0.628) * 0.58,
        0.8 + Math.sin(i * 0.628) * 0.58,
        2.38,
        0.69,
        0.17,
        0.16,
        0,
        0,
        0.628 * i + 0.4,
      );
    b.oval(orange, 6.2 * s, 0.8, 2.55, 0.39, 0.39, 0.22);
  }
  return b.mesh();
}
export function deck() {
  const b = new Builder();
  b.box(ink, 0, -1.2, 0, 9, 2.4, 26);
  b.box(0x667f93, 0, 0, 0, 10, 0.38, 27);
  b.box(0x334761, 0, 0.2, 0, 6.4, 0.08, 26.9);
  for (let i = 0; i < 27; i++) b.box(0x2c3c55, 0, 0.256, i - 13, 9.8, 0.015, 0.048);
  for (let i = 0; i < 7; i++) b.box(white, 0, 0.28, -12 + i * 1.5, 0.12, 0.02, 0.82);
  for (let i = -5; i < 6; i++) b.box(white, i * 0.49, 0.28, 10, 0.234, 0.02, 1.72);
  for (const s of [-1, 1]) {
    b.box(white, s * 3, 0.28, 0, 0.12, 0.05, 26);
    for (let j = -12; j <= 12; j += 2) b.box(gold, s * 4.7, 0.27, j, 0.36, 0.16, 0.56);
    for (let j = 0; j < 3; j++) b.box(0x1effab, s * 0.71, 0.27, 6 - j * 3, 0.34, 0.12, 2, 0, s * 0.8);
  }
  b.box(ink, 3.76, 1.65, -5, 1.83, 3, 4);
  b.box(white, 3.76, 3, -5, 2.34, 1.3, 4.45);
  b.box(0x1586a0, 3.76, 3.06, -5, 2.39, 0.59, 4.51);
  b.tube(ink, 3.76, 4.53, -5, 0.13, 4);
  return b.mesh();
}
// Radius, shore and cliff details are computed once per island type.
export function island(seed: number, spire: boolean, far = false) {
  let rand = seed * 128 + 59;
  const r = () => ((rand = (Math.imul(rand, 1664525) + 1013904223) | 0) >>> 0) / 4294967296;
  const b = new Builder(),
    h = spire ? 0.84 : 0.19 + r() * 0.7;
  b.detail = !far;
  const n = 56,
    contour = Array.from(
      { length: n },
      (_, i) => 0.96 + 0.071 * Math.sin((i * TAU * 3) / n) + 0.048 * Math.cos((i * TAU * 7) / n) + 0.018 * r(),
    );
  let prev: number[][] = [];
  for (const [rad, y, c] of [
    [1.18, -0.019, 0x30b7b7],
    [1.11, 0.006, 0x6be7cf],
    [1.075, 0.01, 0xeeffef],
    [1.06, 0.013, 0xf5dba1],
    [0.93, 0.031, 0xffedbc],
    [0.88, 0.052, 0x81bd53],
    [0.8, 0.061, 0x297754],
    [0.7, 0.15, 0x576155],
    [0.53, h * 0.72, 0x786853],
    [0.37, h * 0.85, 0x20523c],
    [0.2, h, 0x386735],
    [0, h + 0.04, 0x7eb838],
  ]) {
    const row = contour.map((k, i) => [
      k * rad * Math.cos((i * TAU) / n),
      y * (y > 0.125 ? 0.88 + r() * 0.23 : 1),
      k * rad * Math.sin((i * TAU) / n),
    ]);
    if (prev.length)
      row.forEach((p, i) => {
        const j = (i + 1) % n;
        b.tri(c, prev[i], p, row[j]);
        b.tri(c, prev[i], row[j], prev[j]);
      });
    prev = row;
  }
  for (let i = 0; i < 47; i++) {
    const a = (i * TAU) / 47,
      x = Math.cos(a),
      z = Math.sin(a);
    b.detail = i % 3 === 0 && !far;
    const y = h * (0.72 + r() * 0.36),
      k = 0.425 + r() * 0.1;
    if (i % 2 === 0 && !far)
      b.piece(i % 4 ? 0x6b6353 : 0x506052, k * x, 0.11, k * z, 0.118, y * 0.75, 0.106, 0, -a, 0.2);
    const shadow = i % 3 ? 0x175837 : 0x227238;
    if (!far || i % 3 === 0) b.piece(shadow, 0.701 * x, 0.108, 0.701 * z, 0.13, 0.078 + r() * 0.12, 0.135, a);
    if (!far || i % 3 === 0)
      b.piece(i % 2 ? 0x39812a : 0x629921, k * x, y * 0.78 + 0.064, k * z, 0.16, 0.076 + r() * 0.11, 0.151, 0, a);
    if (!far) b.piece(shadow, k * x * 0.7, h * 0.851, k * z * 0.7, 0.173, 0.084 + r() * 0.144, 0.17, 0, a);
    if (i % 4) continue;
    const px = 0.84 * x,
      pz = 0.84 * z,
      top = 0.22 + r() * 0.17;
    if (!far) b.tube(0x643c1e, px, top / 2, pz, 0.011, top, 0.45, 0, -x * 0.28);
    for (let l = 0; l < 10; l++) {
      const t = a + (l * TAU) / 10,
        dx = Math.cos(t),
        dz = Math.sin(t),
        xx = px + x * 0.26 * top;
      let last = [xx, top, pz],
        ll = last,
        rr = last;
      const height = 0.04 + r() * 0.046,
        drop = 0.05 + r() * 0.052;
      for (let j = 1; !far && j <= 4; j++) {
        const f = j / 4,
          w = 0.023 * Math.sin(f * Math.PI);
        const mid = [xx + dx * 0.166 * f, top + height * Math.sin(f * 2.8) - drop * f * f, pz + dz * 0.166 * f];
        const left = [mid[0] + dz * w, mid[1] - w * 0.67, mid[2] - dx * w],
          right = [mid[0] - dz * w, mid[1] - w * 0.55, mid[2] + dx * w];
        b.tri(0x0c6234, last, mid, left);
        b.tri(0x186d34, last, left, ll);
        b.tri(0x64ab23, last, right, mid);
        b.tri(0x2c8b21, last, rr, right);
        last = mid;
        ll = left;
        rr = right;
      }
    }
  }
  if (spire) {
    for (let j = 0; j < 5; j++)
      b.tube(j % 2 ? 0xff4314 : white, 0, h + 0.05 + j * 0.092, 0, 0.09 - 0.006 * j, 0.093, 0.94);
    b.tube(ink, 0, h + 0.49, 0, 0.098, 0.035);
    b.tube(gold, 0, h + 0.56, 0, 0.052, 0.13);
    b.tube(orange, 0, h + 0.66, 0, 0.094, 0.081, 0.04);
    for (let j = 0; j < 12; j++)
      b.tube(ink, Math.sin((TAU * j) / 12) * 0.087, h + 0.536, Math.cos((TAU * j) / 12) * 0.087, 0.002, 0.086);
    b.tube(ink, 0, h + 0.57, 0, 0.09, 0.005);
  } else {
    for (let i = 0; i < 8; i++)
      b.piece(i % 2 ? 0x366635 : 0x498d22, i * 0.042 - 0.14, h + 0.02, 0, 0.148, 0.08 + r() * 0.19, 0.193);
  }
  // No geometry under the water plane should protrude through the shoreline.
  for (let i = 1; i < b.p.length; i += 3) b.p[i] = Math.max(0, b.p[i]);
  return b.mesh(land);
}

export function skiff() {
  const b = new Builder();
  b.oval(ink, 0, 0, 0, 1.65, 0.33, 3.18);
  b.oval(orange, 0, 0.24, 0, 1.58, 0.34, 3.05);
  b.oval(white, 0, 0.49, 0, 1.43, 0.17, 2.78);
  b.oval(0x155ea3, 0, 0.64, 0, 1.26, 0.17, 1.85);
  b.box(white, 0, 1, 0, 1.63, 1.2, 1.84);
  b.box(ink, 0, 1.35, 0, 1.71, 0.48, 1.93);
  b.box(orange, 0, 1.68, 0, 1.98, 0.12, 2.12);
  b.tube(ink, 0, 2.12, 0, 0.03, 0.96);
  b.oval(gold, 0, 2.62, 0, 0.18, 0.14, 0.18);
  for (const s of [-1, 1]) b.box(white, 1.43 * s, 0.15, 0.25, 0.21, 0.39, 0.63);
  return b.mesh();
}
export function fortress() {
  const b = new Builder();
  b.oval(0x273953, 0, -0.38, 0, 7, 1.28, 3.8);
  // Armour belt, deck stripes and conning tower above the gun emplacements.
  b.oval(0x842333, 0, -0.29, 0, 7.1, 0.61, 3.89);
  b.oval(0x1d263d, 0, 0.1, 0, 7.08, 0.355, 3.9);
  for (let j = -10; j <= 10; j++) {
    const z = Math.sqrt(1 - (j / 11) ** 2);
    b.box(j % 3 === 0 ? gold : 0xa6c3d0, j * 0.64, 0.06, z * 3.86, 0.22, 0.144, 0.12, 0, Math.asin(j / 11) * 0.7);
  }
  for (const s of [-1, 1]) {
    b.box(ink, s * 2.5, 1.2, -0.9, 0.95, 1.72, 1.61);
    b.box(white, s * 2.5, 1.91, -0.9, 1.06, 0.31, 1.63);
    b.tube(ink, s * 2.5, 2.62, -0.92, 0.061, 1.55);
    b.oval(orange, s * 2.5, 3.36, -0.92, 0.164, 0.164, 0.164);
  }
  b.oval(0x3d5676, 0, 0.32, 0, 6.7, 0.8, 3.42);
  b.oval(0x152c46, 0, 0.86, 0, 5.66, 0.38, 2.82);
  for (const s of [-1, 0, 1]) {
    const x = s * 4.27;
    b.tube(0x902846, x, 1.17, 0, 1.48, 1.06, 0.86);
    b.tube(0x263852, x, 1.69, 0, 1.3, 0.45);
    b.oval(0xbd2340, x, 2, 0, 1.16, 0.77, 1.16);
    for (const a of [-1, 1]) {
      b.tube(ink, x + a * 0.4, 2, 1.25, 0.236, 2.52, 1, 1.7);
      b.tube(orange, x + a * 0.4, 2.16, 2.49, 0.251, 0.12, 1, 1.7);
    }
  }
  return b.mesh();
}
