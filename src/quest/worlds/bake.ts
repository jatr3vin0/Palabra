import * as T from "three";

// Bake static pieces into one vertex-coloured mesh per actor, including the markings.
const rock = new T.IcosahedronGeometry(1, 1),
  ball = new T.SphereGeometry(1, 14, 9),
  cube = new T.BoxGeometry();
const distant = new T.IcosahedronGeometry(1, 0);
const tubes = new Map<number, T.CylinderGeometry>();
export const hull = new T.MeshPhongMaterial({
  vertexColors: true,
  shininess: 45,
  specular: 0x425366,
  side: T.DoubleSide,
});
export const land = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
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
    if (!tubes.has(taper)) tubes.set(taper, new T.CylinderGeometry(taper, 1, 1, 14));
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
