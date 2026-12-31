import { Builder, land } from "./bake";
const { PI, cos, sin, abs } = Math;
const gold = 0xffb31c,
  shine = 0xffef91,
  jade = 0x09c79a,
  ink = 0x14283a;

export function sceneryProp(k: string, n: number) {
  const b = new Builder();
  b.detail = false;
  const leaf = (x: number, y: number, z: number, a: number, length: number, w: number, c: number) => {
    const dx = length * cos(a),
      dz = length * sin(a),
      nx = -w * sin(a),
      nz = w * cos(a);
    const from = [x, y, z],
      to = [x + dx, y - 0.045, z + dz],
      m = [x + dx * 0.51, y + 0.17, z + dz * 0.51];
    for (const j of [-1, 1]) {
      const edge = [m[0] + j * nx, y, m[2] + j * nz];
      b.tri(c, from, edge, m);
      b.tri(c, m, to, edge);
    }
  };
  const fronds = (x: number, y: number, z: number, l: number) => {
    for (let i = 0; i < 9; i++)
      leaf(
        x,
        y + i * 0.028,
        z,
        i * 2.4,
        l * (1.1 - 0.04 * i),
        l * 0.21,
        [0x086242, 0x1b9f54, 0x59bd21, 0x99dc24][i % 4],
      );
  };
  if (k === "switchPad" || k === "plate" || k === "lift") {
    const c = k === "switchPad" ? 0xf88927 : k === "plate" ? 0x05ebbd : 0x70d4ff;
    b.tube(ink, 0, 0, 0, 0.68, 0.17);
    b.tube(c, 0, 0.1, 0, 0.56, 0.09);
    b.tube(ink, 0, 0.16, 0, 0.42, 0.06);
    b.box(c, 0, 0.21, 0, 0.37, 0.08, 0.37, 0, 0.79);
  } else if (k === "lily" || k === "cracked") {
    const rock = k === "cracked";
    b.tube(rock ? 0x522e32 : 0x006443, 0, 0, 0, 1.04, 0.21);
    b.tube(rock ? 0xf58f5e : 0x76dd47, 0, 0.13, 0, 1, 0.09);
    if (rock) {
      for (const i of [-1, 1]) {
        b.box(0x70172c, i * 0.24, 0.2, 0, 0.12, 0.04, 1.61, 0, i * 0.69);
        b.box(0xffdfb3, i * 0.32, 0.21, 0, 0.04, 0.04, 1.55, 0, i * 0.69);
      }
    } else {
      for (let i = 0; i < 6; i++) leaf(0, 0.2, 0, i * 1.03, 0.89, 0.22, 0x29aa6c);
      for (let i = 0; i < 7; i++) leaf(0.46, 0.25, -0.31, i * 0.88, 0.35, 0.13, 0xff6793);
      b.piece(gold, 0.46, 0.35, -0.31, 0.21, 0.18, 0.21);
    }
  } else if (k === "timber" || k === "raft" || k === "plank") {
    const n = k === "raft" ? 5 : 1;
    for (let i = 0; i < n; i++) {
      const z = (i - (n - 1) / 2) * 0.38;
      if (k === "plank") {
        b.box(0x784235, 0, 0.02, 0, 2.96, 0.3, 0.61);
        b.box(0xe3a359, 0, 0.19, 0, 2.98, 0.06, 0.62);
      } else {
        b.tube(i % 2 ? 0x814123 : 0xc06731, 0, 0, z, 0.23, 2.82, 1, 0, PI / 2);
        for (const a of [-1, 1]) b.tube(0xffd78b, 1.43 * a, 0, z, 0.19, 0.04, 1, 0, PI / 2);
      }
      for (const a of [-1, 1]) b.box(k === "plank" ? ink : gold, 0.98 * a, 0.22, z, 0.12, 0.09, 0.41);
    }
  } else if (k === "post") {
    b.tube(0xf7e6ca, 0, 0.33, 0, 0.077, 1.45);
    b.box(0xfa4a47, 0, 0.78, 0, 0.44, 0.41, 0.15);
    b.box(shine, 0, 0.75, 0, 0.47, 0.12, 0.17);
    b.piece(ink, 0, -0.05, 0, 0.27, 0.23, 0.27);
  } else if (k === "drop") {
    b.piece(0x167de7, 0, 0, 0, 0.62, 0.68, 0.62);
    b.tube(0x35cbff, 0, 0.42, 0, 0.54, 0.92, 0.04);
    b.piece(0xedfcff, -0.21, 0.25, 0.45, 0.15, 0.22, 0.16);
  } else if (k === "waterTank" || k === "freight") {
    b.box(k === "freight" ? 0xcc6326 : 0x109df4, 0, 0, 0, 1, 0.86, 1);
    for (const a of [-1, 1]) {
      b.box(ink, a * 0.33, 0, 0, 0.11, 0.91, 1.05);
      b.box(shine, 0, 0.35 * a, 0, 1.08, 0.1, 1.06);
    }
    b.box(gold, 0, 0, 0.53, 0.28, 0.26, 0.05);
  } else if (k === "flame") {
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.21;
      b.tube(0xf53815, x, 0, 0.16 * sin(i * 4), 0.37, 2 - 0.5 * abs(i - 2), 0.02, 0, -0.31 * sin(i));
      b.piece(gold, x, -0.22, 0.31, 0.21, 0.53, 0.22);
    }
  } else if (k === "parachute") {
    for (let i = -2; i <= 2; i++) {
      b.oval(i % 2 ? 0xff5c44 : 0xfff9d9, i * 0.35, 1.02 - 0.08 * i * i, 0, 0.29, 0.32, 0.44);
    }
    for (const a of [-1, 1]) b.tube(shine, 0.37 * a, 0.4, 0, 0.032, 1.02, 1, 0, -a * 0.89);
  } else if (k === "turret" || k === "sub") {
    if (k === "sub") {
      b.oval(0x20355b, 0, 0, 0, 0.58, 0.44, 1.37);
      b.box(0xfe7635, 0, 0.17, 0, 1.08, 0.13, 1.56);
      b.box(0x049bca, 0, 0.49, 0, 0.59, 0.67, 0.72);
      b.box(gold, 0, 0.78, 0, 0.52, 0.14, 0.61);
      b.box(0xff6453, 0, 0, -0.96, 1.55, 0.14, 0.36);
    } else {
      for (const a of [-1, 1]) b.box(ink, a * 0.56, -0.12, 0, 0.28, 0.41, 1.5);
      b.box(0xa22a45, 0, 0, 0, 1.19, 0.43, 1.35);
      b.tube(0xf2483b, 0, 0.37, 0, 0.52, 0.4, 0.81);
      b.tube(ink, 0, 0.46, 0.56, 0.15, 0.94, 1, 1.57);
      b.box(gold, 0, 0.59, 0, 0.36, 0.08, 0.33);
    }
  } else if (k === "lighthouse") {
    b.tube(ink, 0, 0, 0, 0.91, 0.3, 0.83);
    for (let i = 0; i < 4; i++)
      b.tube(i % 2 ? 0xe33833 : 0xf9e8ce, 0, 0.26 + i * 0.33, 0, 0.65 - i * 0.065, 0.35, 0.9);
    b.tube(ink, 0, 1.51, 0, 0.56, 0.18);
    b.tube(shine, 0, 1.81, 0, 0.39, 0.42);
    b.tube(0xec3522, 0, 2.16, 0, 0.58, 0.37, 0.12);
  } else if (k === "railCar") {
    b.box(0x133657, 0, 0, 0, 4.7, 0.71, 1.19);
    b.box(0xf44639, 0, 0.42, 0, 4.63, 0.47, 1.22);
    b.box(0xf8d9a5, 0, 0.73, 0, 4.68, 0.15, 1.16);
    for (let i = -3; i <= 3; i++) b.box(0x62cdeb, i * 0.59, 0.28, 0.03, 0.42, 0.31, 1.24);
    for (const a of [-1, 1]) b.box(shine, 2.34 * a, 0.21, 0, 0.13, 0.34, 0.88);
  } else if (k === "bunker" || k === "breakable") {
    const c = k === "bunker" ? 0x457997 : 0xff6334;
    b.box(ink, 0, 0, 0, 1.94, 0.66, 0.66);
    for (const a of [-1, 0, 1]) {
      b.box(c, 0.62 * a, 0.17, 0, 0.54, 0.69, 0.69);
      b.box(shine, 0.62 * a, 0.19, 0.37, 0.16, 0.44, 0.05, 0, 0, -0.53);
    }
  } else if (k === "spire") {
    b.tube(0x68365c, 0, 0.08, 0, 0.68, 1, 0.86);
    b.tube(0xffaf67, 0, 0.53, 0, 0.68, 0.26);
    for (let i = 0; i < 7; i++)
      b.box(0xb3564b, 0.57 * cos(i * 0.9), 0.78, 0.57 * sin(i * 0.9), 0.33, 0.37, 0.31);
  } else if (k === "stand") {
    // Stepped grandstand with a sun canopy and team pennants.
    b.box(ink, 0, 0, 0, 1.92, 0.38, 3.6);
    for (let i = 0; i < 4; i++) {
      b.box(0x657394, 0.24 - i * 0.31, 0.17 + i * 0.25, 0, 0.48, 0.36, 3.55);
      for (let j = -5; j <= 5; j++) {
        b.box(
          [0xf84731, 0xffbc2c, 0x2671bc, 0xe9e6de][(i + j + 7) % 4],
          0.24 - i * 0.31,
          0.43 + i * 0.25,
          j * 0.31,
          0.22,
          0.32,
          0.23,
        );
      }
    }
    for (const j of [-1, 1]) b.box(ink, -0.84, 1.03, 1.62 * j, 0.12, 2.25, 0.12);
    b.box(0x1c4781, -0.26, 2.11, 0, 1.5, 0.14, 3.67, 0, 0, 0.12);
    b.box(0xff5342, 0.51, 2.11, 0, 0.1, 0.26, 3.67);
  } else if (k === "cypress") {
    for (let j = 0; j < 3; j++) {
      const x = 1.25 * (j % 2),
        z = 1.24 * (j - 1);
      b.tube(0x603b29, x, 0.75, z, 0.12, 1.53, 0.78);
      for (let i = 0; i < 3; i++)
        b.piece(
          [0x09583b, 0x0a9245, 0x94cc25][i],
          x,
          1.03 + 0.59 * i + j * 0.13,
          z,
          0.71 - 0.12 * i,
          0.92,
          0.68 - 0.12 * i,
        );
    }
  } else if (k === "brazier") {
    b.box(0x523448, 0, 0.17, 0, 0.83, 0.71, 0.83);
    b.box(gold, 0, 0.49, 0, 0.83, 0.16, 0.86);
    b.piece(0xff4b11, 0, 0.81, 0, 0.38, 0.48, 0.38);
    b.piece(0xffde44, 0, 1.16, 0, 0.23, 0.33, 0.22);
  } else if (k === "stonework") {
    const rim = [0xd49a59, 0x36b0a2, 0x8b88df, 0xe66545, 0x409ab6][n % 5];
    b.box(0x192c40, 0, -0.17, 0.065, 1, 0.35, 1.12);
    b.box(0x5e493d, 0, 0, 0, 1, 0.57, 1);
    b.box(rim, 0, 0.27, 0, 1, 0.13, 1.08);
    for (let i = -1; i <= 1; i++) {
      b.box([0xd68c57, 0x71acab, 0xb98fdb, 0xd38758, 0x7d9dcc][n % 5], i * 0.333, 0.36, 0, 0.321, 0.15, 0.93);
      b.box(rim, i * 0.333, 0.435, 0.33, 0.317, 0.019, 0.12);
    }
  } else if (k === "arch") {
    for (const a of [-1, 1]) {
      b.box(ink, 0.42 * a, 0, 0, 0.2, 0.67, 0.9);
      b.box(gold, 0.42 * a, 0.3, 0, 0.25, 0.14, 1);
    }
    b.box(ink, 0, 0.1, 0, 0.74, 0.15, 1.07);
    for (let j = -1; j <= 1; j++) b.box(0xff4454, 0.22 * j, 0.23, 0, 0.08, 0.1, 0.69);
    b.box(gold, 0, 0.42, 0, 0.36, 0.17, 0.4);
    b.tube(ink, 0, 0.54, 0, 0.09, 0.08);
  } else if (k === "key") {
    for (let i = 0; i < 10; i++) {
      const a = (PI * i) / 5;
      b.box(gold, -0.25 + 0.26 * cos(a), 0, 0.26 * sin(a), 0.15, 0.15, 0.2, 0, -a);
    }
    b.box(shine, 0.31, 0, 0, 0.73, 0.16, 0.14);
    for (const x of [0.4, 0.63]) b.box(gold, x, 0, 0.12, 0.13, 0.14, 0.28);
  } else if (k === "blade") {
    b.tube(0x682244, 0, 0, 0, 0.38, 0.3);
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4;
      b.box(0xff3c2a, 0.34 * cos(a), 0.07, 0.34 * sin(a), 0.36, 0.22, 0.16, 0, -a + 0.32);
    }
    b.tube(0xff8b19, 0, 0.2, 0, 0.24, 0.1);
    b.tube(shine, 0, 0.28, 0, 0.15, 0.11);
  } else if (k === "perch" || k === "spring") {
    if (k === "perch") {
      b.box(0x54322a, 0, 0, 0.18, 4.9, 0.42, 0.52);
      b.box(0xb76932, 0, 0.08, 0, 4.92, 0.39, 0.31);
      for (let i = -4; i <= 4; i++) {
        b.box(0x98d31b, i * 0.54, 0.27, -0.15, 0.528, 0.22, 0.2);
        b.piece(0x188840, i * 0.54, 0.12, 0.11, 0.43, 0.3, 0.28);
      }
      fronds(-1.9, 0.35, 0.15, 0.78);
    } else {
      for (let i = 0; i < 6; i++)
        leaf(-1.84, 0.2, 0.27, -0.23 + i * 0.089, 3.78 - i * 0.12, 0.43, i % 2 ? jade : 0x62be25);
      b.box(0xd3ed40, 0, 0.5, 0.23, 3.59, 0.12, 0.15);
    }
  } else if (k === "thorns") {
    b.box(0x34502e, 0.03, -0.13, 3.88, 0.29, 0.26, 7.32, 0, -0.02);
    for (let a = 0; a < 3; a++) leaf(0.06, 0.12, 1.36 + a * 0.78, a % 2 ? 2.92 : 0.46, 0.77, 0.16, 0x57a526);
    b.piece(0x772143, 0, 0, 0.38, 0.56, 0.35, 0.66);
    for (let j = -2; j <= 2; j++) {
      b.piece(0xe72234, j * 0.21, 0.15, 0.13 + 0.12 * abs(j), 0.21, 0.27, 0.65, 0, -j * 0.29);
      b.piece(0xffb641, j * 0.28, 0.15, -0.32 + 0.12 * abs(j), 0.13, 0.14, 0.26, 0, -j * 0.29);
    }
    fronds(0, 0, 0.78, 0.86);
  } else if (k === "hornet") {
    b.piece(0xe25d12, 0, 0, 0, 0.54, 0.42, 0.4);
    b.piece(0x291335, 0.02, 0.08, 0, 0.19, 0.4, 0.39);
    for (const a of [-1, 1]) {
      b.piece(0xfff8b6, 0.18, 0, 0.38 * a, 0.3, 0.1, 0.36, 0, 0.72 * a);
      b.piece(0xce1431, -0.33, 0.28, 0.16 * a, 0.2, 0.23, 0.2);
    }
  } else if (k === "crownLeaf") {
    fronds(0, 0, 0, 1.35);
    for (let i = 0; i < 5; i++)
      b.piece(
        i % 2 ? 0xf44f22 : 0xffbf32,
        0.21 * cos(i * 2.51),
        0.56,
        0.21 * sin(i * 2.51),
        0.12,
        0.17,
        0.19,
      );
  } else if (k === "bough") {
    b.box(0x553122, 0, 0.05, 0, 4.6, 0.37, 0.39, 0, -0.08);
    b.box(0x9f5429, 0, 0.21, 0, 4.54, 0.26, 0.2, 0, -0.08);
    b.box(0x4a8924, 0, 0.21, -0.17, 4.56, 0.21, 0.16, 0, -0.08);
    for (let i = -1; i < 2; i++) fronds(i * 1.67, 0.37, -0.27, 1.03);
    for (let j = 0; j < 4; j++) b.box(0xf8be46, j * 0.09 - 0.14, 0.38, 0, 0.06, 0.15, 0.47);
  } else if (k === "trunk") {
    b.piece(0x174b3c, 0, 0, 0, 0.68, 0.2, 10, 0, 0.08);
    b.piece(0x257044, 0.21, 0.1, -0.32, 0.33, 0.16, 8, 0, 0.08);
    for (let j = 0; j < 3; j++) {
      const a = j % 2 ? 1 : -1;
      b.piece(0x135641, a * 0.8, 0, -4 + 4 * j, 0.27, 0.21, 2, 0, a * 2.1);
      fronds(a * 1.53, 0.09, -5 + 4 * j, 0.65 + 0.13 * j);
    }
  } else if (k === "flag") {
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 24; i++)
        b.box((i + j) % 2 ? ink : 0xfff6da, (i - 11.5) * 0.395, 0, (j - 0.5) * 0.36, 0.397, 0.05, 0.36);
  } else if (k === "apex") {
    for (const a of [-1, 1]) b.box(0xf8fada, a * 0.16, 0.19, 0, 0.42, 0.05, 0.14, 0, -a * 0.68);
    b.box(0xd61f27, 0, 0.1, 0, 0.95, 0.12, 0.58);
  } else if (k === "burst" || k === "iceburst" || k === "dust") {
    const ice = k === "iceburst",
      chip = k === "dust";
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4,
        l = 0.74 + 0.29 * sin(i * 3.12 + i * 0.6);
      b.piece(
        chip ? 0xe2af5d : ice ? 0x26dbff : 0xff5217,
        cos(a) * l * 0.6,
        0,
        sin(a) * l * 0.6,
        l * 0.76,
        0.15,
        0.105,
        0,
        -a,
      );
      if (!chip)
        b.piece(ice ? 0xe5ffff : 0xffcd38, cos(a) * 0.37, 0.15, sin(a) * 0.37, 0.58, 0.17, 0.17, 0, -a);
    }
    b.piece(chip ? shine : 0xfff6d0, 0, 0.32, 0, 0.53, 0.45, 0.54);
  } else if (k === "smoke") {
    for (let j = 0; j < 6; j++)
      b.piece(
        j % 2 ? 0x574459 : 0x382f44,
        0.65 * cos(j * 2.4),
        0,
        0.65 * sin(j * 2.4),
        0.31 + 0.08 * (j % 3),
        0.25,
        0.32,
      );
  } else return null;
  return b.mesh(land);
}
