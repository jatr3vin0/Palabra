import * as T from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { Actor, type Art } from "./load";
import { Batch, painted, glow, shade, pi, tau, clamp, rng } from "./valley";
import { towerPlan } from "./tower";
import { tile } from "./vault";
import type { Game } from "./game";
import { spans } from "./port";

const ink = 0x152440,
  slate = 0x3e6689,
  brass = 0xc17633,
  gold = 0xffc361,
  light = 0xffea99,
  aqua = 0x60ffe9;
const randTile = rng(831);
export class Night extends Batch {
  put(
    geo: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    tint: number,
    rz = 0,
    ry = 0,
    rx = 0,
    lit = true,
  ) {
    const start = this.colors.length;
    super.put(geo, x, y, z, tint, rz, ry, rx, false);
    if (!lit) return;
    const a = geo.attributes.normal,
      normal = new T.Vector3(),
      rot = new T.Euler(rx, ry, rz, "YXZ");
    for (let j = start; j < this.colors.length; j += 3) {
      normal.fromBufferAttribute(a, (j - start) / 3).applyEuler(rot);
      const v = 0.55 + 0.31 * normal.y - 0.24 * normal.x + 0.13 * normal.z;
      this.colors[j] *= v;
      this.colors[j + 1] *= v;
      this.colors[j + 2] *= v + 0.12;
    }
  }
}
// Relief and glow are painted into the window and stone surfaces once at load.
export function masonry() {
  const tex = painted(512, (c, n) => {
    c.fillStyle = "#1c2439";
    c.fillRect(0, 0, n, n);
    for (let j = 0; j < 12; j++)
      for (let i = -1; i < 6; i++) {
        const x = ((i + (j % 2) * 0.5) * n) / 6,
          y = (j * n) / 12,
          w = n / 6 - 1,
          h = n / 12 - 1;
        c.beginPath();
        c.moveTo(x + 5, y);
        c.lineTo(x + w - 5, y + 1);
        c.lineTo(x + w, y + 4);
        c.lineTo(x + w - 1, y + h - 4);
        c.lineTo(x + w - 7, y + h);
        c.lineTo(x + 4, y + h - 2);
        c.lineTo(x, y + h - 6);
        c.lineTo(x + 1, y + 4);
        c.closePath();
        const g = c.createLinearGradient(x, y, x, y + h);
        for (const [u, col] of [
          [0, "#f6f7ff"],
          [0.09, "#b5b4c9"],
          [0.86, "#8992b1"],
          [1, "#475574"],
        ] as const)
          g.addColorStop(u, col);
        c.globalAlpha = 0.66 + 0.33 * randTile();
        c.fillStyle = g;
        c.fill();
      }
    c.globalAlpha = 1;
    for (let i = 0; i < 31000; i++) {
      c.fillStyle = i % 3 ? "#25335429" : "#fff4cb33";
      c.fillRect(randTile() * n, randTile() * n, randTile() * 3, randTile() * 2);
    }
  });
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  return tex;
}
function facade() {
  return painted(512, (c, n) => {
    const rect = (color: string, x: number, y: number, w: number, h: number) => {
      c.fillStyle = color;
      c.fillRect(x, y, w, h);
    };
    rect("#64799a", 0, 0, n, n);
    for (let j = 0; j < 16; j++)
      for (let i = -1; i < 6; i++) {
        const x = (i + (j % 2) * 0.5) * 86;
        rect("#304265", x, 32 * j, 86, 32);
        rect("#94a5bc", x + 1, 32 * j + 1, 84, 29);
        rect(
          ["#626785", "#676e8e", "#706983", "#827186"][Math.floor(randTile() * 4)],
          x + 1,
          32 * j + 3,
          84,
          27,
        );
      }
    for (const x of [114, 398]) {
      const y = 195;
      const g = c.createRadialGradient(x, y, 35, x, y, 216);
      g.addColorStop(0, "#ffa246ee");
      g.addColorStop(0.55, "#ff773753");
      g.addColorStop(1, "#ee4b1700");
      c.fillStyle = g;
      c.fillRect(0, 0, n, n);
      for (const [r, col] of [
        [91, "#271d37"],
        [83, "#bb8661"],
        [77, "#452834"],
        [63, "#ff8637"],
        [55, "#ffcd72"],
      ] as const) {
        c.beginPath();
        c.arc(x, y - 30, r, pi, tau);
        c.lineTo(x + r, 300);
        c.lineTo(x - r, 300);
        c.closePath();
        c.fillStyle = col;
        c.fill();
      }
      rect("#ffe297", x - 54, 201, 108, 95);
      for (const i of [-1, 1]) rect("#503037", x + 18 * i - 4, 107, 8, 194);
      for (const i of [160, 222, 278]) rect("#4c2835", x - 65, i, 130, 7);
      rect("#2e243b", x - 90, 298, 180, 16);
      rect("#d59c77", x - 93, 298, 186, 4);
      for (let i = 0; i < 29; i++) {
        const u = x - 68 + randTile() * 136,
          v = 323 + randTile() * 86;
        rect("#1b413f", u, 311, 3, v - 311);
        for (let j = 0; j < 3; j++) {
          c.fillStyle = ["#156260", "#347a62", "#50a982"][j];
          c.beginPath();
          c.ellipse(u + (j % 2 ? -6 : 6), v - 8 * j, 11, 5, j % 2 ? -0.78 : 0.86, 0, tau);
          c.fill();
        }
        c.fillStyle = i % 3 ? "#f04478" : "#ffbab4";
        c.beginPath();
        c.arc(u, 321 + randTile() * 17, 4 + randTile() * 4, 0, tau);
        c.fill();
      }
    }
    for (const x of [0, 247, 490]) {
      rect("#22253d", x, 0, 22, n);
      rect("#9c5c4f", x + 2, 0, 5, n);
    }
    const g = c.createLinearGradient(0, 0, 0, n);
    g.addColorStop(0, "#080e22ea");
    g.addColorStop(0.23, "#14172900");
    g.addColorStop(0.64, "#050b2200");
    g.addColorStop(1, "#11132be3");
    c.fillStyle = g;
    c.fillRect(0, 0, n, n);
  });
}
function skyDome() {
  const rand = rng(203);
  const sky = painted(1536, (c, n) => {
    const g = c.createLinearGradient(0, n * 0.17, 0, n * 0.6);
    ["#050822", "#102558", "#224e91", "#9a75a8", "#ef9e88"].forEach((col, i) =>
      g.addColorStop([0, 0.46, 0.68, 0.8, 1][i], col),
    );
    c.fillStyle = g;
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 1750; i++) {
      c.fillStyle = i % 4 ? "#ffefcb9a" : "#99f6ffcb";
      c.beginPath();
      c.arc(rand() * n, rand() * n * 0.5, 0.23 + rand() * 1.05, 0, tau);
      c.fill();
    }
    for (let i = 0; i < 5; i++) {
      c.fillStyle = ["#33467e", "#283866", "#212e57", "#132944", "#112036"][i];
      for (let x = 0; x < n; x += 10) {
        const y = n * (0.44 + 0.017 * i) - rand() * 48;
        c.fillRect(x, y, 12, n - y);
        c.beginPath();
        c.moveTo(x - 2, y);
        c.lineTo(x + 5, y - 24);
        c.lineTo(x + 12, y);
        c.fill();
        for (let k = 0; k < 4; k++) {
          c.save();
          c.fillStyle = "#ffb068";
          c.fillRect(x + 2 + 4 * (k % 2), y + 4 + 12 * Math.floor(k / 2), 1, 3);
          c.restore();
        }
      }
    }
  });
  const skybox = new T.Mesh(
    new T.SphereGeometry(117, 48, 30),
    new T.MeshBasicMaterial({ map: sky, side: T.BackSide, fog: false, depthWrite: false }),
  );
  skybox.renderOrder = -5;
  const moon = painted(256, (c) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    for (const [u, col] of [
      [0, "#ffffec"],
      [0.34, "#fffed0"],
      [0.35, "#d7fffdbb"],
      [0.46, "#aee4ff5a"],
      [1, "#7acfff00"],
    ] as const)
      g.addColorStop(u, col);
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
    c.fillStyle = "#9680b630";
    for (let i = 0; i < 25; i++) {
      const a = rand() * tau,
        r = rand() * 38;
      c.beginPath();
      c.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, rand() * 7, 0, tau);
      c.fill();
    }
  });
  const orb = new T.Sprite(
    new T.SpriteMaterial({ map: moon, transparent: true, depthWrite: false, fog: false }),
  );
  orb.position.set(24, 31, -80);
  orb.scale.set(41, 41, 1);
  skybox.add(orb);
  return skybox;
}
function clockFace() {
  const tex = painted(512, (c) => {
    c.translate(256, 256);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 255);
    g.addColorStop(0, "#fffac6");
    g.addColorStop(0.78, "#ffc464");
    g.addColorStop(1, "#ab4e27");
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, 256, 0, tau);
    c.fill();
    c.strokeStyle = "#48223a";
    c.fillStyle = "#48223a";
    c.lineWidth = 6;
    for (const r of [225, 137, 42]) {
      c.beginPath();
      c.arc(0, 0, r, 0, tau);
      c.stroke();
    }
    for (let i = 0; i < 12; i++) {
      c.rotate(pi / 6);
      c.fillRect(-5, -247, 10, 20);
      c.save();
      c.translate(0, -182);
      c.rotate((-pi / 6) * (i + 1));
      c.font = "bold 55px Georgia";
      c.textAlign = "center";
      c.fillText(String(i + 1), 0, 17);
      c.restore();
    }
  });
  const dial = new T.Mesh(new T.CircleGeometry(1.88, 48), new T.MeshBasicMaterial({ map: tex }));
  const hand = (h: number, w: number, col: number, z: number) => {
    const pivot = new T.Group(),
      rod = new T.Mesh(new T.BoxGeometry(w, h, 0.06), new T.MeshBasicMaterial({ color: col }));
    rod.position.y = h * 0.38;
    pivot.position.z = z;
    pivot.add(rod);
    dial.add(pivot);
    return pivot;
  };
  const hour = hand(1.23, 0.16, 0x132047, 0.06),
    minute = hand(1.94, 0.093, 0xc32e28, 0.14);
  return { dial, hour, minute };
}
function tower(b: Night, wall: Night, x: number, z: number, base: number) {
  wall.block(x, base * 0.5, z, 5.4, base, 5.4, 0x99c2f8);
  for (const h of [base - 5.5, base - 0.45, base]) {
    b.block(x, h, z, 6.16, 0.4, 6.16, ink);
    b.block(x, h + 0.18, z, 6.23, 0.085, 6.23, brass);
  }
  for (const s of [-1, 1]) {
    b.post(x + s * 2.4, base - 2.6, z + 2.74, 0.24, 0.35, 5.4, slate, 8);
    b.post(x + s * 2.45, base + 0.77, z + 1.99, 0.21, 0.42, 1.76, brass, 6);
    b.put(new T.OctahedronGeometry(0.3), x + s * 2.45, base + 1.65, z + 1.99, light, 0, 0, 0, false);
  }
  b.post(x, base + 2.7, z, 0.15, 4.66, 5.5, 0x19538b, 8);
  b.post(x, base + 5.7, z, 0.04, 0.28, 1.7, gold, 6);
}
function bell(b: Night, x: number, z: number, bellBracket: number, s = 1) {
  b.post(x, 0.39 * s, z, 0.44 * s, 0.72 * s, 0.78 * s, ink, 8);
  b.post(x, 0.76 * s, z, 0.57 * s, 0.58 * s, 0.1 * s, gold, 12);
  // A single bracket tucked into the back corner is clear of both approaches.
  const dx = 0.55 * s * bellBracket, dz = -0.55 * s;
  b.post(x + dx, 1.2 * s, z + dz, 0.1 * s, 0.16 * s, 2.4 * s, brass, 8);
  b.block(x + dx / 2, 2.35 * s, z + dz / 2, 1.2 * s, 0.18 * s, 0.25 * s, brass, 0, bellBracket * pi / 4);
  b.post(x, 2.11 * s, z, 0.085 * s, 0.12 * s, 0.37 * s, light, 8);
  b.post(x, 1.71 * s, z, 0.23 * s, 0.39 * s, 0.58 * s, gold, 12);
  b.post(x, 1.37 * s, z, 0.36 * s, 0.51 * s, 0.16 * s, light, 12);
  b.put(new T.OctahedronGeometry(0.12 * s), x, 1.22 * s, z, light, 0, 0, 0, false);
}
function festival(b: Night, x: number, z: number, r: number, h: number) {
  for (let i = -4; i <= 4; i++) {
    const y = h + 0.85 * (i / 4) ** 2,
      px = x + (i * r) / 4;
    b.block(px, y, z, r / 4 + 0.04, 0.032, 0.032, ink, i * 0.106);
    if (i % 2 === 0) {
      b.post(px, y - 0.32, z, 0.21, 0.18, 0.57, 0xff7534, 8, false);
      b.post(px, y - 0.3, z, 0.219, 0.22, 0.32, light, 8, false);
      for (const d of [-0.61, -0.03]) b.post(px, y + d, z, 0.21, 0.21, 0.08, brass, 8);
      b.block(px, y - 0.75, z, 0.08, 0.22, 0.08, 0xc62232);
    } else b.put(new T.ConeGeometry(0.26, 0.6, 4), px, y - 0.34, z, i > 0 ? 0x2a9eaa : 0xd54174, pi);
  }
}

// Lamp pools and the shadows beside walls are vertex colors. The phone
// samples one texture per surface, irrespective of the number of windows.
function street(b: Night, x: number, z: number, grid: string[], lamps: [number, number][], divisions=4) {
  const plane = new T.PlaneGeometry(tile + 0.006, tile + 0.006, divisions, divisions);
  const begin = b.p.length;
  b.put(plane, x, 0, z, 0x96bdff, 0, 0, -pi / 2, false);
  for (let j = begin; j < b.p.length; j += 3) {
    const a = b.p[j],
      d = b.p[j + 2];
    let glow = 0;
    for (const [u, w] of lamps) glow += Math.max(0, 1 - ((u - a) ** 2 + (w - d) ** 2) / 35) ** 3;
    let shadow = 1;
    for (const s of [-0.09, 0.09])
      for (const t of [-0.09, 0.09])
        if (grid[Math.round(d / tile + t)]?.[Math.round(a / tile + s)] === "#") shadow = 0.36;
    b.colors[j] = (0.22 + 2.48 * glow) * shadow;
    b.colors[j + 1] = (0.48 + 0.77 * glow) * shadow;
    b.colors[j + 2] = (0.94 + 0.035 * glow) * shadow;
    b.uv[(j / 3) * 2] = a / 4.25;
    b.uv[(j / 3) * 2 + 1] = d / 4.25;
  }
}
function blockFace(
  walls: Night,
  decor: Night,
  windows: Night,
  x: number,
  z: number,
  angle: number,
  h: number,
  rand: () => number,
  clearMarket: boolean,
) {
  const s = Math.sin(angle),
    c = Math.cos(angle);
  const panel = (
    along: number,
    depth: number,
    y: number,
    w: number,
    height: number,
    deep: number,
    tint: number,
    lit = true,
  ) =>
    decor.block(
      x + along * c + s * depth,
      y,
      z - along * s + c * depth,
      w,
      height,
      deep,
      tint,
      0,
      angle,
      lit,
    );
  const pos = windows.uv.length;
  windows.put(new T.PlaneGeometry(tile + 0.04, 3.9), x, 2.46, z, 0xffffff, 0, angle, 0, false);
  windows.uv.splice(pos, 8, 0, 1, 1, 1, 0, 0, 1, 0);
  walls.block(x - s * 0.22, 0.31, z - c * 0.22, tile, 0.62, 0.61, slate, 0, angle);
  panel(0, 0.05, 0.53, tile, 0.21, 0.27, ink);
  panel(0, 0.05, 4.38, tile, 0.29, 0.42, ink);
  panel(0, 0.14, 4.52, tile, 0.07, 0.5, brass);
  if (h > 5)
    walls.block(x - s * 0.3, 4.45 + (h - 4.45) * 0.5, z - c * 0.3, tile, h - 4.45, 0.55, 0xb196bb, 0, angle);
  if (rand() < 0.36 && !clearMarket) {
    const col = rand() < 0.5 ? 0xba3853 : 0x158791;
    for (let i = -3; i <= 3; i++) {
      const u = i * 0.525;
      panel(u, 0.39, 2.92, 0.53, 0.12, 1.06, i % 2 ? col : 0xffc88c);
      panel(u, 0.91, 2.75, 0.52, 0.34, 0.08, i % 2 ? col : 0xffc88c);
    }
  }
  if (rand() < 0.36) {
    panel(0, 0.2, 1.28, 1.43, 1.63, 0.36, brass);
    for (let i = -1; i <= 1; i++) {
      panel(i * 0.42, 0.4, 1.3, 0.36, 1.46, 0.18, 0x1d5a53);
      panel(0, 0.57, 0.48 + i * 0.21, 1.53, 0.13, 0.33, ink);
    }
    for (let i = -3; i <= 3; i++)
      decor.put(
        new T.OctahedronGeometry(0.2),
        x + i * 0.19 * c + s * 0.59,
        0.7 + rand() * 0.16,
        z - i * 0.19 * s + c * 0.59,
        i % 2 ? 0xff485b : 0xffbe48,
        0,
        0,
        0,
        false,
      );
  }
}
function houses(grid: string[], stone: T.Texture, facades: T.Texture, town: T.Group) {
  const clearMarket=(i:number,j:number)=>grid.some((row,y)=>Math.abs(j-y)<=2 &&
    [...row].some((cell,x)=>"UNL".includes(cell)&&Math.abs(i-x)<=2));
  const rand = rng(117),
    groups: { x: number; z: number; meshes: T.Mesh[] }[] = [];
  for (let row = 0; row < 21; row += 5)
    for (let col = 0; col < 21; col += 5) {
      const walls = new Night(),
        trim = new Night(),
        windows = new Night();
      for (let j = row; j < Math.min(21, row + 5); j++)
        for (let i = col; i < Math.min(21, col + 5); i++) {
          if (grid[j][i] !== "#") continue;
          const faces = [0, 1, 2, 3].filter((n) => {
            const k = grid[j + Math.round(Math.cos((n * pi) / 2))]?.[i + Math.round(Math.sin((n * pi) / 2))];
            return k && k !== "#";
          });
          if (!faces.length) continue;
          if (i === 10 && j === 16) continue;
          const x = i * tile,
            z = j * tile,
            h = 4.56 + rand() * 2.32;
          for (const n of faces) {
            const a = (n * pi) / 2;
            const sx = Math.sin(a),
              sz = Math.cos(a);
            if (rand() < 0.48 && !clearMarket(i,j)) {
              walls.block(
                x + sx * 2,
                h * 0.5,
                z + sz * 2,
                tile,
                h,
                0.54,
                rand() < 0.5 ? 0x9cbacc : 0xb4857b,
                0,
                a,
              );
              for (const d of [-1, 1]) {
                trim.block(
                  x + sx * 2.3 + sz * d * 1.85,
                  h / 2,
                  z + sz * 2.3 - sx * d * 1.85,
                  0.34,
                  h,
                  0.26,
                  ink,
                  0,
                  a,
                );
                trim.block(
                  x + sx * 2.35 + sz * d * 1.85,
                  1.86,
                  z + sz * 2.35 - sx * d * 1.85,
                  0.52,
                  0.16,
                  0.49,
                  brass,
                  0,
                  a,
                );
              }
              trim.block(x + sx * 2.3, 1.51, z + sz * 2.3, 2, 3, 0.19, 0x372739, 0, a);
              trim.block(x + sx * 2.48, 1.38, z + sz * 2.48, 1.69, 2.76, 0.15, 0x9a5046, 0, a);
              for (const h of [0.34, 2.17, 2.69])
                trim.block(x + sx * 2.59, h, z + sz * 2.59, 1.74, 0.14, 0.12, ink, 0, a);
              trim.block(x + sx * 2.58, 1.48, z + sz * 2.58, 0.06, 2.67, 0.12, ink, 0, a);
              trim.block(x + sx * 2.52, 2.45, z + sz * 2.52, 1.5, 0.34, 0.08, light, 0, a, false);
              trim.block(x + sx * 2.46, 3.07, z + sz * 2.46, 2.5, 0.19, 0.95, brass, 0, a);
            } else blockFace(walls, trim, windows, x + (sx * tile) / 2, z + (sz * tile) / 2, a, h, rand,clearMarket(i,j));
          }
          trim.block(x, h, z, tile + 0.21, 0.18, tile + 0.21, ink);
          trim.post(x, h + 1.14, z, 0.27, 3.48, 2.36, rand() > 0.37 ? 0x295285 : 0x703750, 4);
          if (rand() > 0.65) {
            walls.block(x + 0.46, h + 1.8, z, 0.58, 2.23, 0.64, 0xb08bad);
            trim.block(x + 0.46, h + 2.96, z, 0.84, 0.17, 0.92, ink);
          }
        }
      if (!windows.p.length) continue;
      const meshes = [walls.mesh(stone), trim.mesh(), windows.mesh(facades)];
      groups.push({ x: (col + 2) * tile, z: (row + 2) * tile, meshes });
      town.add(...meshes);
    }
  return groups;
}
function entryArch(b: Night, x: number, z: number, r: number, h: number) {
  for (const side of [-1, 1]) {
    const px = x + side * r;
    b.post(px, h * 0.5, z, 0.31, 0.4, h, slate, 10);
    for (const y of [0.24, 0.56, h - 0.31, h]) {
      b.post(px, y, z, 0.54, 0.56, 0.18, ink, 10);
      b.post(px, y + 0.1, z, 0.55, 0.55, 0.06, gold, 10);
    }
  }
  for (let j = 0; j < 17; j++) {
    const a = ((j + 0.5) * pi) / 17;
    b.block(x + Math.cos(a) * r, h + Math.sin(a) * r, z, 0.77, r * 0.185, 0.67, j % 2 ? ink : slate, a);
    b.block(x + Math.cos(a) * (r - 0.36), h + Math.sin(a) * (r - 0.36), z, 0.08, r * 0.16, 0.76, brass, a);
  }
}
function frontPlaza(b: Night, base: Night, group: T.Group, soft: T.Texture) {
  const x = 10 * tile,
    z = 16 * tile;
  base.block(x, 3.96, z, 4.56, 7.92, 4.55, 0xc9bfc7);
  b.post(x, 9.8, z, 0.07, 3.6, 4.65, 0x288097, 4);
  for (const h of [2.93, 7.62, 7.88]) {
    b.block(x, h, z, 5, 0.21, 4.89, ink);
    b.block(x, h + 0.12, z, 5.11, 0.05, 5, gold);
  }
  for (const s of [-1, 1]) {
    b.block(x + s * 0.61, 1.42, z + 2.34, 1.16, 2.77, 0.28, 0x803725);
    b.post(x + s * 1.9, 3.91, z + 2.3, 0.21, 0.32, 7.8, ink, 8);
    for (const y of [0.45, 1.39, 2.18]) b.block(x + s * 0.63, y, z + 2.51, 1.16, 0.14, 0.12, brass);
    for (let i = 0; i < 2; i++) {
      const u = x + s * (i ? 3.18 : 1.55),
        w = z + (i ? 6.54 : 2.73);
      b.post(u, 0.63, w, 0.16, 0.31, 1.26, ink, 8);
      b.post(u, 1.13, w, 0.37, 0.21, 0.37, gold, 8);
      b.post(u, 1.6, w, 0.17, 0.26, 0.64, light, 8, false);
      b.post(u, 1.99, w, 0.04, 0.36, 0.27, brass, 8);
      const flame = glow(soft, 0xff913c, 3.64, 3.74, 0.9);
      flame.position.set(u, 1.64, w + 0.18);
      group.add(flame);
    }
  }
  entryArch(b, x, z + 6.41, 4.25, 2.46);
}
export function towerView(scene: T.Scene, soft: T.Texture, g: Game, art: Art) {
  const town = new T.Group(),
    arena = new T.Group(),
    sky = skyDome();
  scene.add(town, arena, sky);
  const grid = towerPlan(),
    stone = masonry(),
    faces = facade();
  const blocks = houses(grid, stone, faces, town);
  const plain=new Night(), ground = new Night(),
    fest = new Night(),
    base = new Night();
  const pools: [number, number][] = [];
  for (const [i, j] of [
    [7.4, 17.1],
    [12.6, 17.1],
    [10, 18],
    [5, 15],
    [14, 15],
    [14, 11],
    [3, 10],
    [7, 9],
    [3, 6],
    [10, 7],
    [16, 5],
    [10, 2],
  ]) {
    if (Number.isInteger(i)) festival(fest, i * tile, j * tile, 3.85, 4.08);
    pools.push([i * tile, j * tile]);
  }
  const locks: { obj: T.Group; k: string; row: number }[] = [],
    lamps: { light: T.Sprite; n: number }[] = [];
  const tasks = "UWANRQLPIO";
  for (let j = 0; j < 21; j++)
    for (let i = 0; i < 21; i++) {
      const k = grid[j][i],
        x = i * tile,
        z = j * tile;
      if (k === "#") continue;
      street(ground, x, z, grid, pools);
      street(plain,x,z,grid,pools,2);
      if (k === ":" || k in spans) {
        const secret = k === ":",
          side = secret && j !== 16,
          bars = new Night();
        for (let n = -3; n <= 3; n++) {
          bars.block(n * 0.67, 1.99, 0, 0.28, 4.08, 0.24, secret ? 0x935028 : ink);
          bars.post(n * 0.67, 3.98, 0, 0.024, 0.24, 0.46, gold, 5);
        }
        for (const h of [0.62, 2.46, 3.51]) bars.block(0, h, 0, 4.6, 0.21, 0.36, brass);
        bars.put(new T.TorusGeometry(0.46, 0.073, 6, 24), 0, 1.72, 0.21, gold, 0, 0, 0, false);
        bars.put(new T.OctahedronGeometry(0.32), 0, 1.72, 0.2, secret ? aqua : light, 0, 0, 0, false);
        const obj = new T.Group();
        obj.add(bars.mesh());
        obj.position.set(x, 0, z);
        if (side) obj.rotation.y = pi / 2;
        locks.push({ obj, k, row: j });
        town.add(obj);
      }
      if (k === "J") {
        bell(fest, x, z, i > 10 ? 1 : -1);
        const spark = glow(soft, aqua, 2.5);
        spark.position.set(x, 1.65, z);
        town.add(spark);
      }
      const n = tasks.indexOf(k);
      if (n !== -1) {
        const light = glow(soft, aqua, 4.05, 4.3, 0.78);
        light.position.set(x, 1.09, z);
        lamps.push({ light, n });
        town.add(light);
        for (const r of [0.98, 1.11])
          fest.put(new T.TorusGeometry(r, 0.025, 4, 28), x, 0.037, z, gold, 0, 0, pi / 2, false);
      }
    }
  const clock = clockFace(),
    high = clockFace(),
    big = clockFace();
  // The dial above the town is visible from the street. The second face
  // is at hand height at the controls and the third overlooks the arena.
  frontPlaza(fest, base, town, soft);
  high.dial.position.set(10 * tile, 5.13, 16 * tile + 2.41);
  const plazaX = 3 * tile,
    plazaZ = 9 * tile;
  clock.dial.scale.setScalar(0.76);
  clock.dial.position.set(plazaX, 1.84, plazaZ);
  const clockPlinth=1.84-1.88*.76;
  fest.post(plazaX,clockPlinth/2,plazaZ,.48,.76,clockPlinth,brass,12);
  const waterX = 14 * tile,
    waterZ = 14 * tile;
  for (const [y, r, h, col] of [
    [0.17, 1.19, 0.34, slate],
    [0.35, 1.24, 0.1, gold],
    [0.54, 0.37, 0.88, slate],
    [1, 0.82, 0.24, slate],
    [1.14, 0.88, 0.07, gold],
  ]) {
    fest.post(waterX, y, waterZ, r, r, h, col, 16);
  }
  const water = new Night();
  for (let i = 0; i < 10; i++) {
    const a = (i * pi) / 5;
    water.post(
      waterX + Math.cos(a) * 0.82,
      0.73,
      waterZ + Math.sin(a) * 0.82,
      0.044,
      0.058,
      0.7,
      aqua,
      6,
      false,
    );
  }
  water.post(waterX, 0.418, waterZ, 1.12, 1.12, 0.05, 0x38d3fc, 20, false);
  const spray = water.mesh();
  town.add(spray);
  const star = new Night();
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5;
    star.put(
      new T.ConeGeometry(0.34, 0.94, 5),
      Math.sin(a) * 0.5,
      Math.cos(a) * 0.5,
      0,
      light,
      -a,
      0,
      0,
      false,
    );
  }
  const beacon = star.mesh();
  beacon.position.set(16 * tile, 1.72, 5 * tile);
  town.add(beacon);
  fest.post(16 * tile, 0.46, 5 * tile, 0.36, 0.78, 0.92, brass);
  const groundMesh = ground.mesh(stone),leanPaving=plain.mesh(stone);
  town.add(leanPaving);
  town.add(fest.mesh(), base.mesh(stone), groundMesh);
  scene.add(clock.dial, high.dial);
  const arenaStone = new Night(),
    parapet = new Night(),
    stage = new Night();
  tower(parapet, arenaStone, 0, -21, 11);
  big.dial.position.set(0, 7.98, -18.21);
  for (let j = -4; j <= 5; j++)
    for (let i = -1; i <= 1; i++)
      street(
        stage,
        i * tile,
        j * tile,
        [],
        [
          [-6, -6],
          [6, -6],
          [0, 15],
          [0, -14],
        ],
      );
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const z = 18 - i * 4.4;
      arenaStone.block(8 * s, 1.81, z, 2, 3.61, 4.53, 0x9caccb);
      arenaStone.post(7 * s, 2.8, z, 0.57, 0.78, 5.6, 0x8498ad, 10);
      parapet.post(7 * s, 5.69, z, 0.9, 0.9, 0.29, brass, 10);
      parapet.post(7 * s, 6.6, z, 0.01, 1.14, 1.72, slate, 8);
      parapet.put(new T.OctahedronGeometry(0.36), 6.47 * s, 2.42, z, light, 0, 0, 0, false);
      parapet.block(6.42 * s, 2, z, 0.47, 0.22, 0.69, brass);
    }
    tower(parapet, arenaStone, s * 6, -18, 8);
  }
  for (const z of [-12, 4, 15]) festival(parapet, 0, z, 6.25, 5.36);
  for (const r of [4.72, 4.95, 5.33])
    parapet.put(new T.TorusGeometry(r, 0.044, 4, 64), 0, 0.025, -6, gold, 0, 0, pi / 2, false);
  arena.add(stage.mesh(stone), arenaStone.mesh(stone), parapet.mesh(), big.dial);
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(0.031),
    new T.MeshBasicMaterial({ color: light }),
    104,
  );
  sparks.frustumCulled = false;
  scene.add(sparks);
  const mat = new T.Matrix4();
  const sister=g.outfit.hero==="boy"?art.guest!:art.player;
  const folk = [sister,sister,sister].map((src, i) => {
    const actor = new Actor({ ...src, scene: clone(src.scene) as T.Group });
    actor.body.traverse((o) => {
      if(o.userData.piece)o.visible=false;
      if (o instanceof T.Mesh && i !== 1) {
        o.material = o.material.clone();
        o.material.color.multiply(new T.Color(i === 0 ? 0xffca97 : 0xfff4ef));
      }
    });
    const shadow = shade(1.85, 1.24);
    const hat = new Night();
    if (i === 0) {
      hat.post(0, 0.16, 0, 0.27, 0.28, 0.11, 0xcd424c, 12);
      hat.post(0, 0.12, 0, 0.34, 0.32, 0.054, brass, 12);
    } else if (i === 2) {
      hat.post(0, 0.16, 0, 0.28, 0.26, 0.12, brass, 10);
      for (let k = 0; k < 6; k++)
        hat.post(
          0.23 * Math.cos((k * pi) / 3),
          0.29,
          0.23 * Math.sin((k * pi) / 3),
          0.016,
          0.068,
          0.18,
          gold,
          5,
        );
    }
    if (i !== 1) {
      const cap = hat.mesh(),
        hatHeight = 0.097;
      cap.position.y = hatHeight;
      cap.scale.set(0.63, .8, 0.63);
      actor.body.getObjectByName("Head")?.add(cap);
    }
    scene.add(actor.body, shadow);
    return { actor, shadow };
  });
  const sprite = new Actor({ ...art.wing, scene: clone(art.wing.scene) as T.Group });
  sprite.body.traverse((o) => {
    if (o instanceof T.Mesh) {
      o.material = o.material.clone();
      o.material.emissive.setHex(0x108fc2);
    }
  });
  sprite.body.scale.setScalar(0.26);
  sprite.play("Fly_Loop", 0.61);
  const flicker = glow(soft, aqua, 0.98);
  scene.add(sprite.body, flicker);
  const ember = glow(soft, 0xff8037, 2.1),
    fire = new T.Mesh(new T.IcosahedronGeometry(0.32, 1), new T.MeshBasicMaterial({ color: light }));
  scene.add(fire, ember);
  let last = 0;
  return {
    dispose() {
      sparks.dispose();
    },
    step(t: number, c: T.Camera, tier: number, body: T.Group) {
      const v = g.harbor,
        dt = clamp(t - last, 0, 0.067);
      last = t;
      sky.position.copy(c.position);
      scene.fog!.color.setHex(0x495b99);
      (scene.fog as T.FogExp2).density = tier >= 3 ? 0.032 : 0.021;
      arena.visible = !v;
      town.visible = high.dial.visible = !!v;
      // A side-on dial extends past the camera during the gate cutaway.
      clock.dial.visible = !!v && !v.reveal;
      big.hour.rotation.z = (-pi * (v?.targetHour ?? 0)) / 6;
      big.minute.rotation.z = 0;
      sparks.count = [104, 76, 46, 26, 12][tier];
      for (let n = 0; n < sparks.count; n++) {
        const a = n * 28.85,
          d = 1.3 + randSeq(n) * 10;
        sparks.setMatrixAt(
          n,
          mat.makeTranslation(
            c.position.x + d * Math.sin(a + t * 0.12),
            1.35 + 1.31 * Math.sin(t * 0.76 + n * 56.5) + (n % 3),
            c.position.z + d * Math.cos(a + t * 0.14),
          ),
        );
      }
      sparks.instanceMatrix.needsUpdate = true;
      for (const f of folk) f.actor.body.visible = f.shadow.visible = false;
      const pet = !!g.chimes && !!v && !v.foe && !v.device && !g.puzzle && !v.reveal;
      sprite.body.visible = flicker.visible = pet;
      if (v) {
        town.scale.x = v.flip ? -1 : 1;
        town.position.x = v.flip ? 20 * tile : 0;
        const x = v.flip ? 20 * tile - v.x : v.x,
          z = v.z;
        const compactTown=tier>=3;
        leanPaving.visible=compactTown;
        groundMesh.visible=!compactTown;
        for (const b of blocks) {
          const dist = Math.hypot(x - b.x, z - b.z);
          b.meshes.forEach(
            (o, i) => (o.visible = dist < (i === 1 ? [43, 36, 28, 22, 19] : [64, 56, 44, 33, 27])[tier]),
          );
        }
        clock.dial.position.x = (v.flip ? 17 : 3) * tile;
        clock.dial.rotation.y =
          v.device === "clock"
            ? ((v.flip ? -1 : 1) * pi) / 2
            : Math.atan2(v.x - clock.dial.position.x, z - plazaZ);
        for (const d of [clock, high]) {
          d.hour.rotation.z = (-pi * (v.hour + v.quarter * 0.25)) / 6;
          d.minute.rotation.z = v.device === "clock" || v.stage >= 6 ? (-v.quarter * pi) / 2 : -t * 0.44;
        }
        const u = clamp((v.clock - v.change) / 1.25, 0, 1);
        spray.visible = v.stage >= 3;
        spray.position.y = 0.017 * Math.sin(t * 6);
        beacon.rotation.y = t * 1.65;
        for (const gate of locks) {
          const threshold = spans[gate.k];
          const unlocked = threshold ? v.stage >= threshold : v.opened(gate.row);
          gate.obj.position.y = unlocked
            ? -4.65 * (threshold && threshold === v.stage && v.reveal ? 1 - v.reveal / 2.48 : 1)
            : 0;
          gate.obj.visible = !unlocked || gate.obj.position.y > -4.4;
        }
        for (const { light, n } of lamps)
          light.visible =
            n < v.stage && Math.hypot(x - light.position.x, z - light.position.z) < (tier > 1 ? 12 : 28);
        for (const [i, key] of ["U", "N", "L"].entries()) {
          const m = v.marks.find((m) => m.kind === key)!,
            { actor, shadow } = folk[i],
            d = Math.hypot(v.x - m.x, z - m.z);
          if (d > (tier >= 2 ? 10.5 : 18) || d < 0.74 || v.reveal || v.device || (v.foe && tier > 1))
            continue;
          const joy = m.done && v.stage === i * 3 + 1 && u < 1;
          actor.body.visible = shadow.visible = true;
          actor.body.position.set(m.x, 0, m.z);
          shadow.position.set(m.x, 0.029, m.z);
          actor.body.rotation.y = Math.atan2(v.x - m.x, v.z - m.z);
          actor.body.scale.setScalar(i === 2 ? 1.1 : 1);
          actor.play(joy ? "Victory" : m.done || v.talking&&g.puzzle ? "Idle" : "Look Around", joy ? 1.28 : 3.21);
          actor.step(dt);
        }
        if (pet) {
          const a = v.yaw + 0.52 + 0.068 * Math.sin(t * 2),
            d = 1.82;
          sprite.body.position.set(
            v.x - d * Math.sin(a),
            1.37 + 0.13 * Math.sin(t * 3),
            v.z - d * Math.cos(a),
          );
          sprite.body.rotation.y = v.yaw + pi;
          sprite.step(dt);
          flicker.position.copy(sprite.body.position);
          flicker.position.y += 0.39;
        }
      }
      fire.visible = ember.visible =
        g.phase === "fight" &&
        g.attack === "fire" &&
        (g.beat < g.warn || (g.duration > g.warn + 1.4 && g.beat < g.warn + 0.36));
      if (fire.visible) {
        const a =
          g.beat <= g.warn ? clamp((g.beat / g.warn - 0.31) / 0.69, 0, 1) : 1 - (g.beat - g.warn) / 0.36;
        fire.position.set(
          T.MathUtils.lerp(body.position.x, g.aimX, a),
          T.MathUtils.lerp(2.15, 1.14, a),
          T.MathUtils.lerp(body.position.z + 1.2, g.aimZ - 0.68, a),
        );
        ember.position.copy(fire.position);
      }
    },
  };
}
function randSeq(n: number) {
  return ((n * 931) % 701) / 701;
}
