import { Builder, leviathan } from "./models";
import type { Route } from "./routes";

const ink = 0x14203f,
  steel = 0x405474,
  glass = 0x0da7cd,
  ice = 0xe1fcff,
  ember = 0xffb526;
const turn = Math.PI / 2;
// Shared engine centres are hit-tested in screen space. Everything from the
// hull to the turbine vanes is baked into one draw for the selected enemy.
export function flagship(r: Route) {
  if (r.boss === "leviathan") return leviathan();
  const b = new Builder(),
    c = r.trim;
  const winged = ["ray", "kite", "falcon", "dragon"].includes(r.boss);
  const citadel = ["fort", "ironclad", "hammer"].includes(r.boss);
  const halo = r.boss === "halo" || r.boss === "eclipse";
  if (halo) {
    for (let j = 0; j < 36; j++) {
      const a = (j * Math.PI) / 18,
        outer = r.boss === "eclipse" && j % 3 === 0;
      b.box(j % 3 === 0 ? c : steel, Math.cos(a) * 4.28, Math.sin(a) * 3.9 + 0.4, -1, 0.52, 0.87, 0.77, 0, 0, a);
      if (outer) b.tube(ember, Math.cos(a) * 5.12, Math.sin(a) * 4.73 + 0.4, -1, 0.32, 1.74, 0.02, 0, a - turn);
    }
  }
  if (citadel) {
    b.box(ink, 0, 0.1, -0.2, 12, 1.4, 4.1);
    b.box(steel, 0, 1, -0.3, 11, 0.62, 3.91);
    b.box(c, 0, 1.18, 1.66, 10, 0.13, 0.17);
    for (let i = 0; i < 3; i++) b.box(i === 1 ? glass : ink, 0, 1.75 + i * 0.47, -0.83, 4 - i * 0.65, 0.48, 1.9);
  } else {
    b.oval(ink, 0, 0.32, 0, 6.1, 0.93, 1.66);
    b.oval(c, 0, 0.51, 0.35, 5.8, 0.72, 1.51);
  }
  for (const s of [-1, 1]) {
    if (winged) {
      const tip = r.boss === "kite" ? 4.68 : r.boss === "falcon" ? 3.42 : r.boss === "dragon" ? 3.84 : 1.75;
      for (let n = 0; n < 4; n++) {
        const a = [s * 1.25, 1.4 - n * 0.43, 0.5],
          d = [s * 5.87, 0.57 - n * 0.24, -1.2];
        const v = [s * (8 - n * 0.6), tip - n * 0.83, -3 - n * 0.49];
        b.tri(n % 2 ? steel : c, a, d, v);
        b.tri(n % 2 ? ink : steel, a, [s * 4.5, 0.6 - n * 0.39, 0.55], v);
        b.box(
          n === 0 ? ice : c,
          s * (6.95 - n * 0.61),
          tip - 0.43 - n * 0.83,
          -2.21,
          0.12,
          1.74,
          0.4,
          -0.49,
          0,
          -s * 0.88,
        );
      }
    }
    switch (r.boss) {
      case "hammer":
        b.box(c, 5.6 * s, 1.66, -0.4, 3.35, 2.2, 3.6);
        b.box(ink, 5.6 * s, 1.98, 1.43, 3.54, 0.51, 0.16);
        break;
      case "scorpion":
      case "crab":
        for (let j = 0; j < 3; j++) {
          b.box(ink, (2.5 + j) * s, -0.68, 0.4, 0.49, 2.9, 1, 0, 0, 0.73 * s);
          b.tube(c, (3.36 + j) * s, -1.97, 0.45, 0.34, 1.38, 0.05, 0, s * 0.35 + Math.PI);
        }
        for (const t of [-1, 1]) b.oval(c, s * 7.21, 0.83 + t * 1.31, 1.65, 0.86, 0.69, 2.1, -t * 0.38, -s * 0.18);
        if (r.boss === "scorpion") {
          for (let j = 0; j < 5; j++)
            b.oval(j % 2 ? steel : c, s * (3.12 - j * 0.59), 1.4 + j * 0.67, j * 0.33, 0.54, 0.69, 0.68);
          b.tube(ember, s * 0.62, 4, 2.38, 0.54, 2, 0, 2.22);
        }
        break;
      case "twin":
        // Two stacked pulse guns, with a shared central command canopy.
        for (const sign of [-1, 1]) {
          const y = 0.47 + sign * 1.82;
          b.oval(ink, s * 3.17, y, 0, 1.62, 1.5, 2.2);
          for (const [i, col] of [c, steel, ink, glass, ice].entries())
            b.tube(col, s * 3.17, y, 1.15 + i * 0.26, 1.42 - 0.258 * i, 0.42, 1, turn);
          b.box(c, s * 4.55, y, 0.21, 0.26, 2.84, 1, 0.02, 0, -s * sign * 0.71);
        }
        break;
      case "orca":
        b.oval(ink, 3.64 * s, 1.02, 0, 1.88, 1.73, 3.4);
        b.oval(ice, 3.64 * s, 0.48, 0.29, 1.64, 1.56, 3.32);
        b.oval(c, 3.64 * s, 1.5, 1.71, 1.53, 0.93, 1.89);
        b.tri(ink, [s * 1.9, 1, -1.6], [s * 4.9, -3.2, -2.8], [s * 4.7, -0.7, 0.45]);
        b.oval(ink, s * 3.8, 1.53, 3.52, 0.32, 0.44, 0.14);
        b.oval(ice, s * 3.67, 1.73, 3.62, 0.11, 0.115, 0.09);
        b.tri(ink, [s * 3.64, 2, -1], [s * 4.66, 4.73, -2], [s * 3.64, 1, 1.5]);
        break;
      case "fort":
        for (let j = 0; j < 3; j++) {
          const x = s * (1.82 + j * 1.44),
            h = 4.4 - j * 0.64;
          b.box(steel, x, h / 2, 0.56, 1.36, h, 2.41);
          b.box(ink, x, h - 0.76, 1.84, 0.86, 0.62, 0.22);
          b.box(c, x, h - 0.74, 1.99, 0.54, 0.32, 0.17);
          b.tube(c, x, h + 0.52, 0.55, 0.94, 1.34, 0.04);
        }
        break;
      case "ironclad":
        for (let j = 0; j < 3; j++) {
          const h = 1.4;
          b.tube(steel, s * (1.78 + j * 1.24), h * 0.5 + 0.77, -0.4, 0.6, h);
          b.tube(c, s * (1.78 + j * 1.24), h + 0.76, -0.4, 0.64, 0.28);
          b.tube(ink, s * (1.78 + j * 1.24), h + 0.84, 0.47, 0.18, 2, 1, turn);
        }
        break;
      case "serpent":
        // A pair of arched necks carrying forward-facing fangs.
        for (let j = 0; j < 5; j++) {
          const x = s * (4.85 - j * 0.53),
            y = 0.8 + Math.sin(j * 0.48) * 2.97;
          b.oval(j % 2 ? 0x14835c : c, x, y, j * 0.33, 0.86, 0.85, 0.96);
        }
        b.oval(0x137553, 2.36 * s, 3.72, 2.05, 1.27, 1, 1.52);
        b.box(ember, 2.36 * s, 3.95, 3.47, 1.36, 0.19, 0.22, 0, 0, 0.18 * s);
        b.tube(ice, 2.26 * s, 2.78, 3.23, 0.26, 1.47, 0, 0.35, Math.PI);
        break;
      case "dragon":
        b.tri(c, [s * 2.24, 0.5, -1.4], [s * 6.4, 5.28, -2], [s * 5.11, 0.5, 0]);
        b.tri(0xa64233, [s * 4, 0.28, -1], [s * 7.27, 3.26, -3], [s * 3.75, 3, -1]);
        b.oval(ember, s * 1.28, 1.95, 2, 0.45, 1.88, 0.46, -0.36, 0, -s * 0.39);
        for (let j = 0; j < 5; j++) {
          b.oval(j % 2 ? ink : c, s * (2 + j * 0.92), 1 + Math.sin(j * 0.72), -0.54, 0.92, 0.95, 1.12);
          b.tube(ember, s * (2 + j * 0.92), 2 + Math.sin(j * 0.72), -0.54, 0.42, 1.62, 0.02, 0, -s * 0.42);
        }
        break;
      case "kite":
        b.tri(c, [s * 1.4, -0.16, 0.68], [s * 3.6, -3.1, -2], [s * 4.1, 0.6, 0]);
        b.box(ice, s * 3.5, 2.3, -1.1, 0.27, 5.5, 0.41, -0.33, 0, -s * 0.48);
        b.box(c, s * 1.68, 2.5, 0.45, 0.88, 4.03, 0.7, 0.11, 0, -s * 0.12);
        break;
      case "ray":
        b.tri(ice, [s * 1.94, 0.8, 1.24], [s * 3.13, 2.18, 1.24], [s * 5.55, 0.8, 1.22]);
        b.tri(c, [s * 1.9, 0.1, 0], [s * 4.71, -2.78, -2], [s * 5.54, 0.1, 0.55]);
        break;
      case "eclipse":
      case "halo":
        if (r.boss === "eclipse") {
          b.oval(c, s * 2.43, 0.8, 1.35, 0.5, 2.25, 0.44, 0, 0, -s * 0.34);
          b.tube(ice, s * 2.57, 2.46, 1.62, 0.47, 1.62, 0.03, 0, -s * 0.42);
        }
        break;
      case "falcon":
        for (let n = 0; n < 4; n++)
          b.oval(n % 2 ? ember : c, s * (3.1 + n * 0.98), 1.94 + n * 0.37, -0.87, 1.4, 0.37, 0.9, 0, 0, s * 0.56);
        b.box(c, s * 2.7, 1.3, 0.3, 0.41, 3.36, 1.36, -0.36, 0, -s * 0.48);
        break;
    }
    // Independent hot rotors and running lights.
    for (const [z, d, col] of [
      [0.1, 1.77, ink],
      [1.25, 1.58, steel],
      [1.8, 1.32, c],
      [2.1, 1.1, ink],
      [2.23, 0.63, ember],
      [2.32, 0.38, ice],
    ])
      b.tube(col, s * 6.2, 0.78, z, d, z === 0.1 ? 3 : 0.51, 1, turn);
    for (let j = 0; j < 9; j++) {
      const a = (j * 2 * Math.PI) / 9;
      b.box(c, s * 6.2 + 0.85 * Math.cos(a), 0.78 + 0.85 * Math.sin(a), 2.46, 0.44, 0.1, 0.09, 0, 0, a + 0.46);
    }
  }
  b.oval(steel, 0, 0.46, 1.19, 2.22, 1.96, 2.16);
  b.oval(ink, 0, 0.63, 1.96, 2.11, 1.76, 1.73);
  for (const s of [-1, 1]) {
    b.box(c, s * 1.11, 1.31, 3.24, 1.68, 0.29, 0.28, 0, s * 0.4, s * 0.3);
    b.tube(ember, s * 0.93, -0.54, 2.7, 0.35, 1.21, 0.07, 0.37, s * 0.24 + Math.PI);
  }
  for (const [i, col] of [steel, c, ink, ember, ice].entries())
    b.tube(col, 0, 0.26, 3.4 + 0.1 * i, 1.06 - i * 0.204, 0.26, 1, turn);
  if (r.boss === "falcon") b.tube(ember, 0, -0.65, 3.55, 0.96, 2.56, 0.05, 2.71);
  if (r.boss === "ray") b.tube(ice, 0, -1.58, 1, 0.36, 3.55, 0.02, Math.PI);
  return b.mesh();
}

// One repeated silhouette per coast. No textures streamed during play.
export function landmark(r: Route) {
  const b = new Builder(),
    c = r.trim;
  const t = r.terrain;
  if (t === "ice" || t === "spireIce" || t === "stacks" || t === "mesa" || t === "spire") {
    for (let i = 0; i < 5; i++) {
      const h = 5 + ((i * 7) % 9),
        snow = t === "ice" || t === "spireIce";
      b.tube(
        snow ? 0x5dbfe5 : t === "mesa" ? 0xb25c43 : 0x385379,
        (i - 2) * 2.32,
        h * 0.5 - 1,
        -i,
        2.18,
        h,
        t === "mesa" ? 0.87 : 0.27,
        0.08,
        0.13 * (i - 2),
      );
      b.tube(
        snow ? ice : t === "mesa" ? 0xffba75 : c,
        (i - 2) * 1.65,
        h - 1,
        -i,
        0.95,
        t === "spireIce" ? 6 : 2,
        0.05,
        0.08,
        0.13 * (i - 2),
      );
    }
  } else if (t === "lava" || t === "forge") {
    b.tube(0x4a324b, 0, 3, 0, 9, 10, 0.28);
    b.tube(0xff4c29, 0, 8, 0, 2.65, 0.68, 0.88);
    for (let j = 0; j < 7; j++)
      b.oval(j % 2 ? ember : 0xff5a13, Math.sin(j) * 2.2, 8 + j * 0.64, Math.cos(j), 0.34, 0.76, 0.37);
  } else if (t === "port" || t === "city" || t === "citadel") {
    for (let i = 0; i < 5; i++) {
      const h = 4 + ((7 * i) % 11);
      b.box(ink, (i - 2) * 2, h * 0.5, -i, 2, h, 4);
      for (let j = 2; j < h; j += 2) b.box(j % 4 ? c : ice, (i - 2) * 2, j, -i + 2.04, 1.55, 0.41, 0.12);
      if (t === "citadel") b.tube(steel, (i - 2) * 2, h + 1, -i, 1.64, 3, 0.05);
    }
    if (t === "port") {
      b.box(c, 0, 7, 1, 1, 15, 1);
      b.box(c, 2, 14, 1, 12, 0.6, 0.7);
      b.box(ink, 7, 11, 1, 0.16, 6, 0.15);
    }
  } else if (t === "arch" || t === "reef") {
    for (let i = 0; i <= 14; i++) {
      const a = (i * Math.PI) / 14;
      b.box(t === "reef" ? c : 0xd0aa7a, Math.cos(a) * 6, Math.sin(a) * 10, 0, 2.55, 2.86, 3, 0, 0, a);
    }
  } else if (t === "grove") {
    for (let i = 0; i < 6; i++) {
      b.tube(0x663636, i - 3, 1.8, -i, 1, 7, 0.4);
      b.oval(i % 2 ? 0x246351 : 0x77c345, i - 3, 6 + (i % 3), -i, 2, 3, 2);
    }
  } else {
    b.tube(ice, 0, 3, 0, 2, 9, 0.57);
    b.tube(c, 0, 6, 0, 1.67, 1);
    b.tube(ink, 0, 8, 0, 1.72, 1.3);
    b.tube(ember, 0, 9.1, 0, 1.24, 1.1);
    b.tube(c, 0, 10.4, 0, 1.82, 1.56, 0.05);
  }
  return b.mesh();
}
