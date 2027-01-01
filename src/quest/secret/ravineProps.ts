import * as T from "three";
import { Night } from "./towerView";
import { pi, tau, rng } from "./valley";

export const iron = 0x34374b,
  wood = 0x915532,
  gold = 0xf8b748,
  ivory = 0xffedc8,
  ember = 0xff6023,
  ice = 0x66fff5;
function hoop(b: Night, r: number, y: number, c = gold, z = 0, t = 0.046) {
  b.put(new T.TorusGeometry(r, t, 6, 24), 0, y, z, c, 0, 0, 0, false);
}
function wheel(b: Night, y: number, z = 0) {
  hoop(b, 0.54, y, wood, z, 0.084);
  hoop(b, 0.604, y, iron, z, 0.037);
  for (let i = 0; i < 5; i++) b.block(0, y, z, 0.064, 1.09, 0.08, 0xc38b51, (i * pi) / 5);
  b.put(new T.CylinderGeometry(0.11, 0.11, 0.22, 8), 0, y, z, gold, 0, 0, pi / 2);
}
function crate(b: Night, y: number) {
  b.block(0, y, 0, 1.18, 1.16, 1.18, wood);
  for (const s of [-1, 1]) {
    for (let n = -2; n <= 2; n++)
      b.block(n * 0.22, y, s * 0.597, 0.21, 1.14, 0.038, n % 2 ? 0xad6d3d : 0x884724);
    for (const d of [-1, 1]) {
      b.block(0, y + 0.52 * d, 0.61 * s, 1.3, 0.13, 0.104, 0xdba16b);
      b.block(0.55 * d, y, 0.61 * s, 0.127, 1.13, 0.104, 0xcf8445);
      b.block(0.6 * s, y + 0.52 * d, 0, 0.128, 0.14, 1.2, 0xb67340);
      b.block(0.55 * s, y + 0.49 * d, 0, 0.15, 0.16, 1.39, iron);
    }
    b.block(0, y, 0.65 * s, 1.28, 0.147, 0.092, 0xffcb86, (s * pi) / 4);
  }
}
export function lantern(b: Night, x: number, y: number, z: number, on = true) {
  b.post(x, y, z, 0.193, 0.215, 0.51, on ? 0xffeb89 : iron, 6, false);
  for (const s of [-1, 1]) b.post(x, y + 0.31 * s, z, 0.11, 0.303, 0.15, 0xb88039, 6);
  for (let i = 0; i < 6; i++)
    b.post(
      x + 0.22 * Math.sin((i * pi) / 3),
      y,
      z + 0.22 * Math.cos((i * pi) / 3),
      0.018,
      0.021,
      0.52,
      iron,
      4,
    );
  b.put(new T.TorusGeometry(0.09, 0.019, 5, 10), x, y + 0.469, z, gold);
}
// A thing to pick up, strike or light. None of these use a picture tile.
export function relic(name: string) {
  const b = new Night(),
    red = 0xfa3241,
    green = 0x74cb4e,
    teal = 0x18b2c5;
  const jewel = (x: number, y: number, z: number, r: number, c: number) =>
    b.put(new T.OctahedronGeometry(r), x, y, z, c, 0, 0, 0, false);
  switch (name) {
    case "la llave":
      hoop(b, 0.23, 0.33, gold, 0, 0.075);
      b.block(0, -0.206, 0, 0.12, 0.74, 0.15, gold);
      for (const y of [-0.31, -0.52]) b.block(0.122, y, 0, 0.33, 0.101, 0.13, gold);
      break;
    case "la campana":
      b.post(0, 0.06, 0, 0.24, 0.41, 0.58, gold, 20);
      b.post(0, -0.26, 0, 0.41, 0.54, 0.159, gold, 20);
      b.post(0, -0.35, 0, 0.54, 0.54, 0.045, ivory, 20);
      b.put(new T.SphereGeometry(0.309, 14, 9), 0, 0.196, 0, gold);
      hoop(b, 0.096, 0.54);
      b.put(new T.SphereGeometry(0.125, 9, 6), 0, -0.367, 0, 0xb76422);
      break;
    case "el anillo":
      hoop(b, 0.35, -0.073, gold, 0, 0.09);
      jewel(0, 0.34, 0, 0.21, ice);
      break;
    case "espada":
      b.block(0, -0.45, 0, 0.12, 0.49, 0.14, wood);
      b.block(0, -0.24, 0, 0.69, 0.106, 0.14, gold);
      b.put(new T.OctahedronGeometry(1).scale(0.158, 0.58, 0.084), 0, 0.274, 0, 0xc5faff);
      jewel(0, -0.24, 0.09, 0.106, teal);
      jewel(0, -0.7, 0, 0.104, gold);
      break;
    case "escudo":
      for (const [r, z, c] of [
        [0.65, 0, gold],
        [0.58, 0.067, 0x20588a],
        [0.19, 0.15, gold],
      ]) {
        b.put(new T.CylinderGeometry(r, r, 0.119, 10), 0, 0, z, c, 0, 0, pi / 2);
      }
      for (let i = 0; i < 10; i++)
        jewel(0.49 * Math.sin((i * pi) / 5), 0.49 * Math.cos((i * pi) / 5), 0.177, 0.052, ivory);
      break;
    case "fuego":
      for (let j = 0; j < 8; j++) {
        const a = j * 2.4;
        b.put(
          new T.OctahedronGeometry(1).scale(0.224, 0.31 + 0.082 * j, 0.205),
          0.25 * Math.sin(a),
          -0.14 + 0.024 * j,
          0.24 * Math.cos(a),
          j % 3 ? ember : gold,
          -0.24 * Math.sin(a),
          0,
          0,
          false,
        );
      }
      jewel(0, 0.13, 0.03, 0.34, 0xfff09a);
      break;
    case "unlit":
    case "la lámpara":
      lantern(b, 0, -0.063, 0, name !== "unlit");
      break;
    case "la vela":
      b.post(0, -0.39, 0, 0.35, 0.29, 0.079, gold);
      b.post(0, -0.016, 0, 0.143, 0.165, 0.7, ivory);
      b.put(new T.OctahedronGeometry(0.15).scale(0.75, 1.54, 0.75), 0, 0.51, 0, gold, 0, 0, 0, false);
      break;
    case "la manzana":
      for (const s of [-1, 1])
        b.put(new T.SphereGeometry(0.353, 14, 10).scale(1, 1.15, 1.11), 0.142 * s, -0.055, 0, red);
      b.block(0, 0.39, 0, 0.049, 0.29, 0.069, wood, -0.18);
      b.put(new T.SphereGeometry(0.2, 8, 5).scale(1, 0.38, 0.73), 0.191, 0.424, 0, green, 0.41);
      break;
    case "pan":
      b.put(new T.SphereGeometry(0.48, 20, 10).scale(1.44, 0.741, 0.9), 0, 0, 0, 0xda8128);
      for (const s of [-1, 0, 1])
        b.put(
          new T.SphereGeometry(0.166, 9, 6).scale(0.34, 0.58, 2.35),
          0.26 * s,
          0.26 - 0.034 * Math.abs(s),
          0,
          0xffdc8b,
          0,
          0.43,
        );
      break;
    case "moneda":
    case "el reloj": {
      const watch = name === "el reloj";
      b.put(new T.CylinderGeometry(0.523, 0.523, 0.12, 30), 0, 0, 0, watch ? ivory : gold, 0, 0, pi / 2);
      hoop(b, 0.49, 0, watch ? wood : 0xffea76, 0.08);
      if (watch) {
        for (let i = 0; i < 12; i++)
          b.block(
            0.39 * Math.sin((i * pi) / 6),
            0.39 * Math.cos((i * pi) / 6),
            0.083,
            0.028,
            0.077,
            0.026,
            iron,
            (-i * pi) / 6,
          );
        b.block(0, 0.157, 0.12, 0.05, 0.32, 0.06, iron);
        b.block(0.104, -0.045, 0.12, 0.253, 0.05, 0.056, iron, -0.4);
      } else jewel(0, 0, 0.082, 0.23, 0xffed89);
      break;
    }
    case "corona":
      b.post(0, -0.24, 0, 0.55, 0.505, 0.21, gold, 12);
      for (let i = 0; i < 8; i++) {
        const a = (tau * i) / 8,
          x = 0.439 * Math.sin(a),
          z = 0.439 * Math.cos(a);
        b.post(x, 0.053, z, 0.023, 0.213, 0.53, gold, 5);
        jewel(x, 0.36, z, 0.074, ivory);
        jewel(x * 1.24, -0.218, z * 1.24, 0.085, i % 2 ? teal : red);
      }
      break;
    case "libro":
      b.block(0, 0, 0, 0.77, 1.04, 0.194, ivory);
      for (const s of [-1, 1]) b.block(0, 0, s * 0.11, 0.85, 1.1, 0.046, 0xad263b);
      b.block(-0.42, 0, 0, 0.127, 1.1, 0.251, wood);
      for (const s of [-1, 1]) b.block(0, s * 0.41, 0.148, 0.81, 0.046, 0.026, gold);
      b.block(0, 0, 0.162, 0.3, 0.3, 0.04, gold, pi / 4);
      break;
    case "flor":
      b.block(0, -0.31, 0, 0.06, 0.69, 0.08, green);
      for (let i = 0; i < 7; i++)
        b.put(
          new T.SphereGeometry(0.205, 8, 6),
          0.29 * Math.sin((i * tau) / 7),
          0.17 + 0.29 * Math.cos((i * tau) / 7),
          0,
          0xff759b,
        );
      jewel(0, 0.17, 0.13, 0.224, gold);
      break;
    case "botella":
      b.post(0, -0.124, 0, 0.28, 0.291, 0.7, teal);
      b.post(0, 0.28, 0, 0.11, 0.28, 0.135, teal);
      b.post(0, 0.458, 0, 0.109, 0.109, 0.23, teal);
      b.post(0, 0.64, 0, 0.14, 0.136, 0.109, wood);
      b.post(0, -0.11, 0, 0.293, 0.29, 0.25, ivory);
      break;
    case "martillo":
      b.block(0, -0.16, 0, 0.132, 1.14, 0.145, wood);
      b.block(0, 0.338, 0, 0.861, 0.369, 0.369, 0x879aaf);
      for (const s of [-1, 1]) b.block(0.409 * s, 0.338, 0, 0.088, 0.44, 0.44, ivory);
      break;
    case "olla":
    case "V": {
      const jar = name === "V";
      b.put(
        new T.SphereGeometry(0.515, 14, 10).scale(1, jar ? 1.35 : 0.75, 1),
        0,
        0,
        0,
        jar ? 0xcb583b : 0xb55f30,
      );
      for (const s of [-1, 1]) {
        if (!jar) b.put(new T.TorusGeometry(0.14, 0.04, 5, 12), s * 0.49, 0.12, 0, iron);
        b.post(0, s * 0.106, 0, 0.521, 0.521, 0.056, ivory, 16);
      }
      b.post(0, jar ? 0.59 : 0.29, 0, jar ? 0.31 : 0.44, 0.33, 0.158, gold);
      b.post(0, jar ? 0.68 : 0.38, 0, jar ? 0.25 : 0.39, 0.27, 0.02, 0x301a22);
      break;
    }
    case "taza":
      b.post(0, -0.06, 0, 0.435, 0.35, 0.62, ivory, 18);
      b.post(0, 0.26, 0, 0.39, 0.39, 0.02, wood, 18);
      b.put(new T.TorusGeometry(0.194, 0.053, 7, 14), 0.445, 0, 0, ivory);
      break;
    case "rueda":
      wheel(b, 0);
      break;
    case "caja":
    case "H":
      crate(b, 0);
      break;
    case "R":
      b.post(0, 0, 0, 0.53, 0.53, 1.41, wood, 12);
      for (const y of [-0.599, 0, 0.599]) b.post(0, y, 0, 0.56, 0.56, 0.104, iron, 12);
      for (let i = 0; i < 12; i++)
        b.post(
          0.53 * Math.sin((i * pi) / 6),
          0,
          0.53 * Math.cos((i * pi) / 6),
          0.017,
          0.017,
          1.335,
          0x442824,
          4,
        );
      break;
    case "J":
      b.block(0, 0.058, 0, 2.03, 0.25, 1.27, wood);
      for (const s of [-1, 1]) {
        wheel(b, 0, s * 0.72);
        for (let j = 0; j < 3; j++)
          b.block(0, 0.247 + j * 0.2, s * 0.59, 1.98, 0.16, 0.08, 0xac7146, j * 0.03 * s);
        b.block(1.54, -0.142, s * 0.38, 1.86, 0.105, 0.1, wood, -0.323);
      }
      break;
    case "L":
      b.post(-0.53, 0.66, 0, 0.075, 0.103, 2.85, wood);
      b.block(-0.154, 1.93, 0, 1.13, 0.108, 0.133, wood);
      b.post(0.24, 1.67, 0, 0.023, 0.023, 0.51, iron);
      lantern(b, 0.24, 1, 0);
      break;
    case "W":
    case "K": {
      const r = rng(68),
        large = name === "W";
      for (let i = 0; i < 16; i++) {
        const x = (r() - 0.5) * (large ? 3.24 : 1.54);
        b.put(
          new T.DodecahedronGeometry((large ? 0.69 : 0.48) * (0.7 + r() * 0.8)),
          x,
          r() * (large ? 1.55 : 0.46) - 0.52,
          r() - 0.53,
          0x756957,
          r(),
          r(),
        );
      }
      for (let i = 0; i < 6; i++)
        b.block(
          0.08 * Math.sin(i * 2),
          i * 0.21,
          0.93,
          0.068,
          0.275,
          0.064,
          gold,
          0.44 * Math.cos(i * 3),
          0,
          false,
        );
      break;
    }
    case "Z":
      hoop(b, 0.42, 0, 0xffdd72);
      jewel(0, 0, 0, 0.311, ice);
      break;
  }
  return b.mesh();
}
