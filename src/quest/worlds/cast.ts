import { Builder as B } from "./bake";
import type { Id } from "./chart";
const dark = 0x132345,
  rubber = 0x091530,
  steel = 0x4d6790,
  pale = 0xfaf8ea,
  cyan = 0x16efff,
  sun = 0xffbd24,
  red = 0xff3844,
  visor = 0x08678f;
const { cos, sin, PI } = Math,
  T = PI * 2,
  h = PI / 2;
export const colors = [
  0x126feb, 0xe74734, 0x00a8b8, 0xe99414, 0x8853fc, 0xedad10, 0x07c190, 0xd33456, 0x80afff, 0x0273cf, 0x41ac3b,
  0xff6831, 0xf5ebc4, 0x32c3dc, 0xb057ff,
];
const signs = [-1, 1];
function jet(b: B, x: number, y: number, z: number, r: number, c: number) {
  b.tube(dark, x, y, z, r, 1.22, 0.88, h);
  b.tube(c, x, y, z - 0.14, r * 1.07, 0.76, 1, h);
  b.tube(steel, x, y, z + 0.49, r * 0.98, 0.14, 1, h);
  b.tube(cyan, x, y, z + 0.61, r * 0.81, 0.09, 1, h);
  b.oval(pale, x, y, z + 0.63, r * 0.48, r * 0.48, 0.084);
}
function glass(b: B, x: number, y: number, z: number, w: number, d: number) {
  b.oval(dark, x, y, z, w, 0.22, d);
  b.oval(visor, x, y + 0.054, z, w * 0.89, 0.217, d * 0.88);
  b.oval(0x9efbff, x - w * 0.29, y + 0.19, z - d * 0.14, w * 0.41, 0.062, d * 0.55);
}
function air(b: B, i: number, c: number) {
  const wb = [1.45, 1.58, 1.22, 1.5, 1.75, 1.68, 0.96, 1.37, 1.55, 1.6, 1.41, 1.08, 1.32, 1.46, 1.66][i];
  const sweep = [0.15, 0.1, 0.83, 0.06, -0.34, 0.45, 0.82, 0.05, 0.63, 0.22, 0.2, 0.85, -0.46, 0.19, 0.43][i];
  const blunt = [0, 1, 3, 7, 9, 10].includes(i);
  const depth = i === 11 ? 1.48 : i === 6 ? 1.62 : 1.14;
  b.oval(pale, 0, 0, 0, 0.248, 0.247, depth);
  b.oval(c, 0, 0.08, 0, 0.245, 0.215, depth);
  glass(b, 0, 0.218, -0.23, 0.184, 0.453);
  for (const s of signs) {
    const wing = (y: number, a: number, f: number) => {
      const tip = wb * f,
        base = wb * a;
      const v = (r: number, m: number) => [s * r, y + r * 0.063, m * (1 - (r / wb) * 0.57) + sweep * r];
      const z = i === 2 || i === 8 || i === 11 ? 0.86 : 0.36;
      const front = (x: number) => v(x, -z),
        back = (x: number) => v(x, 0.31),
        ridge = (x: number) => [s * x, y + x * 0.063 + 0.089, sweep * x - 0.15];
      for (const [p, q] of [
        [front, ridge],
        [ridge, back],
        [back, front],
      ]) {
        const col = a === 0.8 ? pale : a === 0.91 ? sun : c;
        b.tri(col, p(base), p(tip), q(tip));
        b.tri(col, p(base), q(tip), q(base));
      }
    };
    for (const y of i === 7 ? [0, 0.44] : [0]) {
      wing(y, 0.06, 0.8);
      wing(y, 0.8, 0.91);
      wing(y, 0.91, 1);
      if (i === 7) b.box(dark, s * 0.9, 0.27, 0, 0.045, 0.49, 0.055);
    }
    if (i !== 8) {
      const x = i === 1 ? 0.82 : i === 11 ? 0.48 : 0.11;
      b.box(c, s * x, 0.22, 0.91, 0.07, 0.54, 0.49, 0.45, 0, -s * 0.22);
      b.box(pale, s * x, 0.4, 0.99, 0.08, 0.08, 0.46, 0.45, 0, -s * 0.22);
      b.oval(c, s * 0.33, 0.09, 0.88, 0.37, 0.046, 0.16, 0, -s * 0.4);
    }
    if (i === 1) b.oval(pale, 0.82 * s, 0, 0.05, 0.11, 0.116, 1.22);
    if (i === 3 || i === 10) {
      b.tube(dark, s * 1.15, 0.08, -0.06, 0.44, 0.17);
      b.tube(cyan, s * 1.15, 0.18, -0.06, 0.39, 0.04);
      b.tube(steel, s * 1.15, 0.21, -0.06, 0.33, 0.045);
      for (let j = 0; j < 4; j++) b.box(pale, s * 1.15, 0.25, -0.06, 0.61, 0.02, 0.046, 0, (j * PI) / 4);
    }
    if (i === 9) b.oval(pale, s * 0.54, -0.31, 0, 0.13, 0.12, 1.2);
    if (i === 5 || i === 13 || i === 11 || i === 14)
      jet(b, s * (i === 11 ? 0.38 : 0.79), 0.06, 0.31, i === 11 ? 0.22 : 0.158, pale);
    if (i === 5 || i === 13) jet(b, s * 1.28, 0.05, 0.36, 0.135, c);
    if ([4, 6, 8, 12, 14].includes(i))
      b.tri(sun, [wb * s, 0.1, sweep * wb], [s * 0.9, 0.11, 0.36], [wb * s, 0.59, 0.68 + sweep]);
    if (i === 10 || i === 14) b.oval(c, s * 0.95, 0.07, 0.7, 0.69, 0.054, 0.24, 0, -s * 0.36);
    if (i === 11) b.box(dark, s * 0.44, 0.208, 0.27, 0.17, 0.19, 0.97);
    if (i === 0 || i === 7 || i === 9) {
      b.tube(sun, s * 0.74, 0.128, 0.1, 0.106, 0.028);
      b.tube(red, s * 0.74, 0.148, 0.1, 0.07, 0.024);
    }
  }
  if (blunt) {
    b.tube(dark, 0, 0.04, -0.99, 0.16, 0.28, 1, h);
    b.box(steel, 0, 0.04, -1.139, 1.3, 0.048, 0.042);
    b.oval(sun, 0, 0.04, -1.16, 0.119, 0.12, 0.17);
  } else jet(b, 0, 0, 0.59, 0.17, dark);
}
function person(b: B, c: number, n: number) {
  const skin = [0xffbf85, 0xc57543, 0x96522c, 0xffce8f, 0xd9985e][n % 5];
  b.oval(c, 0, 0.15, 0, 0.34, 0.42, 0.22);
  b.oval(skin, 0, 0.68, -0.03, 0.33, 0.34, 0.32);
  b.oval(dark, 0, 0.76, 0.095, 0.36, 0.34, 0.32);
  b.oval(c, 0, 0.92, 0, 0.39, 0.24, 0.39);
  b.tube(sun, 0, 0.87, 0, 0.395, 0.07);
  if (n % 3 === 1) b.oval(pale, 0.2, 1.2, 0.1, 0.1, 0.27, 0.075, 0, 0, -0.4);
  if (n % 3 === 2) for (const side of signs) b.tube(pale, 0.28 * side, 1.08, 0, 0.111, 0.32, 0.03, 0, -side * 0.5);
  b.box(0x7c3a24, 0, 0.2, 0.238, 0.48, 0.5, 0.25);
  b.box(sun, 0, 0.32, 0.368, 0.38, 0.075, 0.04);
  for (const side of signs) {
    b.oval(dark, side * 0.17, -0.25, 0, 0.13, 0.29, 0.14);
    b.oval(0x552331, 0.17 * side, -0.47, -0.071, 0.14, 0.12, 0.21);
    b.oval(pale, side * 0.37, 0.18, 0, 0.103, 0.293, 0.135, 0, 0, side * 0.52);
    b.oval(skin, side * 0.49, -0.016, 0, 0.128, 0.122, 0.142);
    b.oval(dark, side * 0.115, 0.68, -0.32, 0.04, 0.065, 0.035);
  }
}
function car(b: B, c: number, i: number) {
  const roof = 0.22 + (i % 4) * 0.054;
  b.box(dark, 0, -0.15, 0, 1.25, 0.22, 2.25);
  b.oval(c, 0, 0.025, 0, 0.728, 0.32, 1.34);
  b.box(c, 0, 0.025, 0, 1.32, 0.32, 2.21);
  glass(b, 0, roof, 0.1, 0.59, 0.73);
  b.box(pale, 0, 0.21, -0.73, 0.22, 0.041, 0.64);
  for (const s of signs) {
    for (const z of [-0.68, 0.68]) {
      b.tube(rubber, s * 0.653, -0.09, z, 0.282, 0.23, 1, 0, h);
      b.tube(steel, s * 0.78, -0.09, z, 0.173, 0.02, 1, 0, h);
      b.oval(c, s * 0.49, 0.12, z, 0.23, 0.16, 0.41);
    }
    b.box(red, s * 0.44, 0.09, 1.115, 0.345, 0.116, 0.042);
    b.box(cyan, s * 0.48, 0.05, -1.129, 0.294, 0.121, 0.036);
    if (i % 3 !== 0) b.box(dark, s * 0.47, 0.282, 1.01, 0.045, 0.32, 0.072);
  }
  if (i % 3 !== 0) b.box(c, 0, 0.435, 1.01, 1.46, 0.065, 0.28);
  if (i % 3 === 2) jet(b, 0, 0, 0.74, 0.144, steel);
}
export function player(id: Id, n: number) {
  const b = new B(),
    c = colors[n],
    i = n % 15;
  switch (id) {
    case "carrera":
      car(b, c, i);
      break;
    case "aviones":
      air(b, i, c);
      break;
    case "escuadron":
      air(b, (i + 4) % 15, c);
      for (const s of signs) {
        b.tri(cyan, [s * 0.18, 0.32, 0.63], [s * 1.32, 0.51, 1.12], [s * 1.19, 0.23, 0.27]);
        b.box(steel, s * 0.26, 0.14, -0.86, 0.16, 0.18, 1.23);
      }
      break;
    case "zona":
      air(b, (i + 7) % 15, c);
      for (const s of signs) {
        b.oval(dark, s * 0.72, -0.17, -0.11, 0.18, 0.18, 0.83);
        b.tube(sun, s * 0.72, -0.17, -0.45, 0.194, 0.16, 1, h);
      }
      b.oval(steel, 0, -0.32, 0.27, 0.51, 0.33, 0.64);
      break;
    case "capsulas":
      b.oval(c, 0, 0, 0, 0.68, 0.62, 1.05);
      glass(b, 0, 0.4, -0.03, 0.44, 0.59);
      for (let j = 0; j < 5; j++) b.tube(j % 2 ? sun : steel, 0, 0, -0.67 - j * 0.21, 0.53 - 0.095 * j, 0.26, 0.62, -h);
      for (const s of signs) {
        jet(b, 0.39 * s, -0.08, 0.72, 0.236, steel);
        for (let f = 0; f <= i % 4; f++) b.tube(pale, s * 0.65, 0, 0.41 - f * 0.31, 0.11, 0.64, 0.18, 0, s * 0.66);
      }
      break;
    case "defensor":
      b.oval(c, 0, 0.12, 0, 0.59, 0.49, 0.87);
      glass(b, 0, 0.369, -0.4, 0.456, 0.566);
      b.tube(c, 0, 0.185, 1.02, 0.18, 1.62, 0.49, h);
      b.box(dark, 0, 0.12, 1.8, 0.103, 0.73, 0.31, 0.48);
      for (const s of signs) b.box(dark, s * 0.43, -0.32, 0, 0.074, 0.059, 1.45);
      b.tube(steel, 0, 0.68, 0, 0.071, 0.34);
      if (i % 3 === 0) b.box(pale, 0, 0.29, 1.53, 1.32, 0.08, 0.27);
      for (const s of signs) {
        if (i % 3 === 1) jet(b, s * 0.64, 0.1, 0, 0.175, steel);
        if (i % 3 === 2) b.oval(sun, s * 0.61, -0.36, 0.09, 0.23, 0.17, 1.07);
      }
      break;
    case "meteoros":
      b.oval(pale, 0, 0, 0, 0.65, 0.61, 0.65);
      glass(b, 0, 0.4, -0.32, 0.46, 0.51);
      for (const s of signs) jet(b, s * 0.65, 0.066, 0, 0.215, c);
      break;
    case "tunel":
    case "neon":
      b.tube(dark, 0, 0, 0, 0.74, 0.29, 0.68);
      b.tube(cyan, 0, 0.151, 0, 0.46, 0.035);
      for (let j = 0; j < (i % 4) + 3; j++) {
        const a = (T * j) / ((i % 4) + 3);
        b.oval(c, sin(a) * 0.69, 0.05, cos(a) * 0.69, 0.23, 0.21, 0.44, 0, a + 0.35);
      }
      b.oval(pale, 0, 0.28, 0, 0.36, 0.3, 0.36);
      break;
    case "flipper":
      b.oval(pale, 0, 0, 0, 0.62, 0.62, 0.62);
      b.tube(c, 0, 0, 0, 0.635, 0.2);
      for (let j = 0; j < 3 + (i % 5); j++) {
        const a = (T * j) / (3 + (i % 5));
        b.oval(i < 5 ? dark : i < 10 ? c : sun, 0.41 * sin(a), 0.467, 0.41 * cos(a), 0.086, 0.072, 0.086);
      }
      break;
    default:
      person(b, c, i);
      if (id === "selva") {
        for (const s of signs) b.oval(0x2c8048, 0.33 * s, 1.11, 0.05, 0.16, 0.39, 0.08, 0, 0, -0.65 * s);
        b.tube(0x269961, 0, 0.45, 0, 0.37, 0.13);
      }
      if (id === "calle") {
        b.tube(0xf8c633, 0, 0.88, 0, 0.54, 0.083);
        b.box(sun, 0, 0.23, -0.21, 0.21, 0.35, 0.11);
      }
      if (id === "piedras") {
        for (const s of signs) b.oval(0x218c64, 0.19 * s, 1.1, -0.13, 0.125, 0.176, 0.12);
        b.tube(0x248258, 0, 0.88, 0, 0.47, 0.12);
      }
      if (id === "aventura") {
        b.tube(0x9e3c28, 0, 0.48, 0, 0.33, 0.135);
        b.tri(0xed3a27, [0.26, 0.48, 0.24], [-0.19, 0.37, 0.19], [0.35, 0.28, 1.17]);
      }
      if (id === "laberinto") {
        b.box(steel, 0, 0.19, 0.31, 0.85, 0.57, 0.41);
        b.oval(sun, 0, 0.88, -0.37, 0.14, 0.14, 0.11);
        b.box(steel, -0.42, 0.38, 0.21, 0.05, 0.73, 0.04);
        b.oval(cyan, -0.42, 0.81, 0.21, 0.061, 0.061, 0.061);
      }
      if (id === "carriles") {
        b.oval(cyan, 0, -0.592, 0, 0.53, 0.135, 1.42);
        b.oval(pale, 0, -0.607, -0.23, 0.4, 0.118, 1.24);
      }
      if (id === "comando") b.box(dark, 0.42, 0.086, -0.33, 0.21, 0.17, 0.92);
      if (id === "honda") for (const s of signs) b.box(0x865027, s * 0.35, 0.3, -0.7, 0.13, 1.4, 0.1, 0, 0, -s * 0.4);
  }
  return b.mesh();
}
export function guardian(i: number, team: number) {
  const b = new B(),
    c = colors[(i + team) % 15],
    trim = team % 3 === 0 ? sun : team % 3 === 1 ? cyan : pale;
  const eye = (x: number, y: number, z: number, r = 0.24) => {
    b.oval(dark, x, y, z, r * 1.28, r * 1.34, r);
    b.oval(red, x, y, z + r * 0.52, r, r * 0.88, r);
    b.oval(0xffed80, x, y + r * 0.22, z + r * 1.39, r * 0.5, r * 0.46, r * 0.19);
  };
  const shell = (x: number, y: number, z: number, r: number) => {
    b.oval(dark, x, y, z, r, r * 0.75, r * 0.9);
    b.oval(c, x, y + 0.16 * r, z, r * 1.05, r * 0.72, r * 0.83);
    b.tube(trim, x, y + 0.23 * r, z, r * 1.05, 0.09);
  };
  const fin = (x: number, y: number, z: number, r: number, side: number) => {
    for (let j = 0; j < 5; j++) {
      b.oval(
        j === 4 ? trim : c,
        x + side * (j * 0.19 + 0.24) * r,
        y + 0.06 * j,
        z + 0.21 * j * r,
        0.93 * r,
        0.141 * r,
        0.22 * r,
        0.02,
        -side * (0.28 - 0.13 * j),
        side * 0.42,
      );
    }
  };
  // Each rig has its own body plan. Both sides are baked in one draw.
  if (i === 0) {
    shell(0, 0, 0, 1.08);
    for (const s of signs) {
      fin(s * 0.43, 0, -0.8, 1.38, s);
      eye(s * 0.45, 0.5, 0.72);
    }
    b.tube(steel, 0, 0, -1, 0.22, 3, 0.02, -h);
  }
  if (i === 1) {
    b.oval(c, 0, 0, 0, 0.75, 0.65, 2);
    b.box(c, 0, 0.13, 0.9, 4.07, 0.68, 0.94);
    for (const s of signs) {
      eye(s * 1.65, 0.25, 1.38);
      b.oval(steel, s * 1.45, 0.05, -0.31, 1, 0.12, 0.52, 0, -s * 0.5);
    }
  }
  if (i === 2) {
    shell(0, 0.28, 0, 1.25);
    for (const s of signs) {
      fin(s * 0.82, -0.08, 0, 0.84, s);
      eye(s * 0.51, 0.82, 0.76, 0.43);
      b.tube(trim, s * 0.79, 1.4, 0, 0.33, 0.85, 0, 0, -s * 0.33);
    }
    b.tube(sun, 0, 0.46, 1.3, 0.28, 0.67, 0, h);
  }
  if (i === 3) {
    b.box(steel, 0, 0.26, 0, 3.94, 0.46, 0.56);
    b.box(c, 0, 0.76, 0, 1.1, 0.94, 1);
    eye(0, 0.76, 0.55, 0.36);
    for (const s of signs) {
      b.box(trim, s * 1.78, -0.04, 0.31, 0.23, 1.75, 0.25);
      b.oval(dark, s * 1.8, -0.86, 0.3, 0.37, 0.46, 0.31);
    }
  }
  if (i === 4) {
    b.box(trim, 0, 0, 0, 2.8, 0.13, 0.24);
    for (const s of signs) {
      shell(s * 1.19, 0.12, 0, 0.85);
      eye(s * 1.19, 0.25, 0.66, 0.34);
      jet(b, s * 1.25, 0, -0.8, 0.33, steel);
    }
  }
  if (i === 5 || i === 9) {
    shell(0, 0, 0, 1.06);
    for (const s of signs) {
      for (let j = 0; j < 4; j++)
        b.box(steel, s * 1.12, -0.21, j * 0.41 - 0.83, 1.31, 0.23, 0.19, 0, -s * 0.34, -s * 0.42);
      b.oval(c, s * 1.73, 0.25, 0.79, 0.59, 0.47, 0.81);
      b.box(trim, s * 1.77, 0.32, 1.34, 0.144, 0.36, 0.88);
      eye(0.4 * s, 0.53, 0.76);
    }
    if (i === 5)
      for (let j = 0; j <= 8; j++)
        b.oval(j === 8 ? red : c, 0, 1.14 + sin(j * 0.52 - 1.6), -cos(j * 0.52 - 1.6) - 0.62, 0.32, 0.34, 0.32);
  }
  if (i === 6 || i === 14) {
    shell(0, 0, 0, 1);
    eye(0, 0.27, 0.9, 0.39);
    for (let j = 0; j < 18; j++) {
      const a = (T * j) / 18,
        x = cos(a) * 1.83,
        z = sin(a) * 1.42;
      b.box(j % 3 === 1 ? trim : c, x, -z * 0.69, z, 0.33, 0.43, 0.65, 0.61, -a);
      if (i === 14 && j % 2 === 0) b.tube(trim, x, 0.42 - z * 0.69, z, 0.24, 1.12, 0.03, 0, -x * 0.38);
    }
  }
  if (i === 7) {
    for (let j = 0; j < 6; j++) b.oval(j % 2 ? dark : trim, 0, 0, j * 0.4 - 1.35, 0.61, 0.53, 0.34);
    for (const s of signs) {
      for (const z of [-0.53, 0.27]) b.oval(cyan, s * 1.19, 0.36, z, 1.25, 0.145, 0.488, 0, -s * 0.42, s * 0.23);
      eye(s * 0.35, 0.31, 0.79, 0.33);
    }
  }
  if (i === 8) {
    b.oval(dark, 0, 0, 0, 1.15, 0.94, 2.13);
    b.oval(pale, 0, -0.16, 0.36, 1.09, 0.81, 1.95);
    b.tube(c, 0, 1, 0, 0.39, 0.93, 0.01);
    for (const s of signs) {
      b.oval(dark, s * 1.19, 0, -0.26, 1.14, 0.19, 0.57, 0, -s * 0.48);
      eye(s * 0.56, 0.5, 1.31);
    }
  }
  if (i === 10) {
    for (let j = 0; j < 13; j++) shell(-2 + j * 0.315, 0.64 * sin(j * 0.79), 0.58 * cos(j * 0.74), 0.47);
    shell(1.95, 0.15, 0.65, 0.7);
    eye(1.96, 0.38, 1.24);
  }
  if (i === 11) {
    shell(0, 0.39, 0, 1.04);
    b.oval(c, 0, 0.14, 1.14, 0.72, 0.48, 1.04);
    for (const s of signs) {
      b.tube(trim, 0.46 * s, 1.39, -0.35, 0.23, 1.56, 0, -0.67, -s * 0.31);
      eye(s * 0.55, 0.72, 0.74);
      for (let j = 0; j < 3; j++) {
        b.tri(
          j === 1 ? red : c,
          [0.74 * s, 0.14, -0.41],
          [s * (2.56 - j * 0.23), 1.85 - j * 0.48, -1.19 + j * 0.58],
          [0.65 * s, 0.48, 1.27],
        );
        b.tube(pale, s * (j * 0.3 - 0.3), 0.01, 1.86, 0.109, 0.51, 0, PI);
      }
    }
  }
  if (i === 12) {
    b.oval(steel, 0, 0, 0, 0.58, 0.46, 1.67);
    for (const s of signs) {
      fin(s * 0.56, 0.16, -0.61, 1.18, s);
      eye(0.28 * s, 0.36, 1.15, 0.17);
    }
    b.tube(sun, 0, 0.11, 1.69, 0.33, 0.94, 0.02, h);
  }
  if (i === 13) {
    b.box(steel, 0, 0, 0, 4.1, 0.81, 1.55);
    for (let j = -2; j < 3; j++) {
      b.tube(c, j * 0.92, 0.51, 0, 0.467, 1.45);
      b.tube(trim, j * 0.92, 1.44, 0, 0.55, 0.65, 0.02);
      eye(j * 0.92, 0.62, 0.42, 0.2);
    }
  }
  return b.mesh();
}
export function prop(k: string, n: number) {
  const b = new B(),
    c = colors[n];
  if (k.startsWith("hazard")) {
    const type = Number(k.slice(6));
    const m = [
      0xff471c, 0xe32375, 0x9325cf, 0xff6700, 0xff2461, 0xf72745, 0xff8326, 0xe53225, 0xbe2390, 0xc12a48, 0xc03cd1,
      0xff2900, 0xff5e15, 0xa82543,
    ][type];
    b.piece(m, 0, 0, 0, 0.27, 0.22, 0.26);
    b.piece(0xffec98, 0, 0.15, 0.062, 0.16, 0.15, 0.15);
    if (type === 0 || type === 9) b.tube(red, 0, 0.04, -0.22, 0.16, 0.5, 0.035, -h);
    if (type === 1 || type === 7 || type === 12)
      for (const s of signs) b.box(m, 0.15 * s, 0, -0.13, 0.12, 0.13, 0.57, 0, s * 0.78);
    if (type === 3 || type === 8 || type === 13) b.box(m, 0, 0, -0.07, 0.62, 0.11, 0.121);
    if (type === 2 || type === 4 || type === 10) b.tube(m, 0, 0, -0.12, 0.179, 1.04, 0.86, h);
    if (type === 5 || type === 6) for (let j = 0; j < 4; j++) b.box(m, 0, 0, 0, 0.81, 0.14, 0.115, 0, j * PI * 0.25);
    if (type === 11) {
      b.tube(m, 0, 0, -0.12, 0.36, 0.92, 0.09, -h);
      b.oval(sun, 0, 0.195, 0, 0.177, 0.162, 0.262);
    }
    return b.mesh();
  }
  switch (k) {
    case "driver":
      car(b, red, n);
      break;
    case "person":
      person(b, sun, n);
      break;
    case "core":
      b.tube(steel, 0, 0, 0, 0.89, 0.33);
      b.tube(sun, 0, 0.19, 0, 0.75, 0.11);
      b.tube(red, 0, 0.28, 0, 0.51, 0.14);
      b.tube(pale, 0, 0.38, 0, 0.29, 0.16);
      break;
    case "stone":
      b.piece(steel, 0, 0, 0, 0.91, 0.41, 0.82);
      b.tube(0x3ab298, 0, 0.21, 0, 0.84, 0.21, 0.89);
      break;
    case "mine":
      b.piece(dark, 0, 0, 0, 0.69, 0.69, 0.69);
      for (let j = 0; j < 6; j++)
        b.tube(red, 0.64 * cos((j * T) / 6), 0, 0.64 * sin((j * T) / 6), 0.154, 0.57, 0.82, h, (-j * T) / 6);
      b.oval(red, 0, 0.49, 0, 0.45, 0.29, 0.45);
      break;
    case "gem":
      b.tube(sun, 0, 0.25, 0, 0.67, 0.64, 0.04);
      b.tube(0xf77808, 0, -0.35, 0, 0.67, 0.68, 0.04, PI);
      b.tube(pale, 0, 0, 0, 0.73, 0.129);
      break;
    case "guard":
      b.tube(dark, 0, -0.1, 0, 1, 0.54);
      b.tube(c, 0, 0.21, 0, 1, 0.13);
      b.tube(pale, 0, 0.35, 0, 0.71, 0.15);
      b.tube(sun, 0, 0.53, 0, 0.43, 0.21);
      break;
    case "rotor":
      b.box(steel, 0, 0, 0, 3, 0.042, 0.103);
      b.box(pale, 0, 0, 0, 0.084, 0.054, 3);
      break;
    case "foe": {
      const wing = 0.35 + 0.12 * (n % 6);
      b.piece(red, 0, 0, 0, 0.51, 0.43, 0.74);
      glass(b, 0, 0.223, 0.18, 0.28, 0.43);
      for (const s of signs) {
        if (n % 3 === 0) b.box(red, s * 0.66, 0.055, -0.17, 1.1, 0.17, 0.51, 0, s * wing);
        else if (n % 3 === 1) b.oval(c, s * 0.64, 0, -0.22, 0.54, 0.21, 0.43, 0, -s * 0.85);
        else b.tri(red, [0, 0.23, 0.57], [s * 1.36, wing - 0.29, -0.68], [0, 0, -0.37]);
        b.box(dark, s * 0.45, 0.02, 0.19, 0.18, 0.165, 0.79);
        b.oval(sun, s * 0.47, 0.077, 0.64, 0.12, 0.14, 0.094);
      }
      break;
    }
    case "rock":
      b.piece(steel, 0, 0, 0, 0.94, 0.82, 0.86);
      b.piece(0x96654f, 0.32, 0.29, 0, 0.64, 0.5, 0.76);
      break;
    case "bar":
      b.box(c, 0, 0, 0, 1, 0.65, 1);
      b.box(pale, 0, 0.35, 0, 1.03, 0.097, 1.03);
      break;
  }
  return b.mesh();
}
