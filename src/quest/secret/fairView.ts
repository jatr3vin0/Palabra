import * as T from "three";
import {court} from "./trialView";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { Actor, type Art } from "./load";
import { Night } from "./towerView";
import { painted, rng, glow, shade, pi, tau, clamp } from "./valley";
import { dawn } from "./hillView";
import { tile } from "./vault";
import { fairPlan, squares, stops, portraits, range, jobs } from "./fair";
import { drawPic, picReady } from "../pictos";
import type { Game } from "./game";

const brass = 0xffb535,
  milk = 0xffeba6,
  clay = 0xed8550,
  cedar = 0x883625,
  berry = 0xc61f49,
  lapis = 0x19436d,
  lagoon = 0x00bbba,
  leaf = 0x419758;
const signRadius = 0.71;
const paints = [berry, lapis, lagoon, 0xef6515],
  signs = [-1, 1];
function paving() {
  const sand = painted(384, (c, w) => {
    const r = rng(714);
    c.fillStyle = "#a0543d";
    c.fillRect(0, 0, w, w);
    for (let z = 0; z < 8; z++)
      for (let x = -1; x < 4; x++) {
        const u = x * 96 + (z % 2) * 48,
          v = z * 48;
        c.fillStyle = "#ffd994";
        c.fillRect(u, v, 95, 47);
        c.fillStyle = ["#ed985b", "#faaa65", "#f8b774", "#ffbe7c", "#eaa360"][
          Math.floor(r() * 5)
        ];
        c.fillRect(u + 2, v + 2, 93, 45);
      }
    for (let i = 0; i < 12000; i++) {
      c.fillStyle = r() > 0.4 ? "#82352313" : "#fffcbc22";
      c.fillRect(w * r(), w * r(), r() * 7, 1 + r() * 2);
    }
  });
  sand.wrapS = sand.wrapT = T.RepeatWrapping;
  return sand;
}
function palm(b: Night, x: number, z: number, h: number) {
  b.post(x, h * 0.5 - 1, z, 0.13, 0.42, h + 2, cedar, 7);
  for (let i = 0; i < 7; i++) {
    const a = (i * tau) / 7,
      dx = Math.sin(a),
      dz = Math.cos(a);
    b.put(
      new T.OctahedronGeometry(1).scale(0.45, 0.19, 1.34),
      x + dx,
      h + (i % 2) * 0.42,
      z + dz,
      i % 2 ? 0x9cd537 : leaf,
      0,
      a,
      -0.27,
    );
    b.put(
      new T.OctahedronGeometry(1).scale(0.31, 0.15, 0.92),
      x + dx * 2.6,
      h - 0.25 + (i % 2) * 0.42,
      z + dz * 2.6,
      i % 2 ? leaf : 0x148767,
      0,
      a,
      0.69,
    );
  }
  b.post(x, h - 0.24, z, 0.42, 0.25, 0.57, brass, 7);
}
function dome(
  b: Night,
  x: number,
  z: number,
  h: number,
  r: number,
  color: number,
) {
  b.post(x, h * 0.5 - 6, z, r, r * 1.22, h + 12, clay, 8);
  for (const y of [h - 2.4, h - 0.24, h]) {
    b.post(x, y, z, r * 1.14, r * 1.1, 0.23, y === h ? brass : milk, 8);
  }
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * tau) / 8;
    b.block(
      x + Math.sin(a) * r * 0.934,
      h - 1.33,
      z + Math.cos(a) * r * 0.934,
      0.44 * r,
      1.43,
      0.08,
      lapis,
      0,
      a,
    );
  }
  b.put(new T.SphereGeometry(r, 12, 5, 0, tau, 0, pi / 2), x, h, z, color);
  b.post(x, h + r, z, 0.025, 0.27, r * 0.98, brass, 6);
  b.put(new T.OctahedronGeometry(0.26), x, h + r * 1.47, z, milk);
}
function balloon(tint: number) {
  const b = new Night();
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12;
    b.put(
      new T.SphereGeometry(2.4, 3, 8, a, tau / 12, 0, 2.44).scale(1, 1.24, 1),
      0,
      5.7,
      0,
      i % 2 ? tint : milk,
    );
    b.put(
      new T.CylinderGeometry(
        2.4 * Math.sin(2.44),
        0.52,
        1.54,
        3,
        1,
        true,
        pi * 0.5 - a - tau / 12,
        tau / 12,
      ),
      0,
      2.66,
      0,
      i % 2 ? tint : milk,
    );
  }
  b.post(0, 1.91, 0, 0.67, 0.64, 0.24, brass);
  b.post(0, 0.29, 0, 0.81, 0.6, 0.72, cedar, 8);
  b.post(0, 0.58, 0, 0.87, 0.87, 0.16, brass, 8);
  for (const i of signs)
    for (const j of signs)
      b.post(i * 0.4, 1.12, j * 0.4, 0.038, 0.038, 1.61, cedar, 4);
  return b.mesh();
}
function banners(
  b: Night,
  x: number,
  z: number,
  h: number,
  r: number,
  turn = false,
) {
  for (const s of signs) {
    b.post(
      x + (turn ? 0 : r * s),
      h * 0.5 - 1,
      z + (turn ? r * s : 0),
      0.11,
      0.14,
      h + 2,
      cedar,
      6,
    );
    b.post(
      x + (turn ? 0 : r * s),
      h,
      z + (turn ? r * s : 0),
      0.21,
      0.21,
      0.32,
      brass,
      7,
    );
  }
  for (let i = 0; i < 13; i++) {
    const u = ((i - 6) * r) / 6.5,
      y = h - 0.95 * (1 - (u / r) ** 2),
      w = r / 6.45;
    const X = x + (turn ? 0 : u),
      Z = z + (turn ? u : 0);
    b.block(
      X,
      y,
      Z,
      w + 0.045,
      0.046,
      0.046,
      cedar,
      (1.9 * u) / (r * r),
      turn ? -pi * 0.5 : 0,
    );
    b.post(
      X,
      y - 0.38,
      Z,
      Math.min(0.51, w * 0.45),
      0.01,
      0.75,
      [berry, brass, lagoon, milk][i % 4],
      4,
      false,
    );
  }
}
// A single draw for a street's trim. Long sightlines through the souk
// are preserved by keeping towers and trees on the far side of the curb.
function rug(b: Night, x: number, z: number, r: number, tint: number) {
  b.block(x, 0.011, z, r, 0.024, r, brass, 0, pi / 4);
  b.block(x, 0.024, z, r * 0.92, 0.015, r * 0.92, tint, 0, pi / 4);
  b.block(x, 0.033, z, r * 0.7, 0.013, r * 0.7, milk);
  b.block(x, 0.043, z, r * 0.64, 0.012, r * 0.64, tint);
  for (let i = 0; i < 8; i++)
    b.block(
      x + Math.cos((i * pi) / 4) * r * 0.43,
      0.056,
      z + Math.sin((i * pi) / 4) * r * 0.43,
      0.39,
      0.018,
      0.39,
      brass,
      0,
      (i * pi) / 4,
    );
}
function marketStand(i: number) {
  const b = new Night();
  b.post(0, 0.4, 0, 0.81, 0.93, 0.84, cedar, 8);
  b.post(0, 0.75, 0, 0.93, 0.96, 0.12, brass, 8);
  b.block(0, 1.41, 0, 1.6, 1.45, 0.94, paints[i]);
  for (const s of signs)
    b.post(s * 0.88, 1.2, 0.14, 0.067, 0.085, 2.45, brass, 7);
  if (i === 0) {
    b.post(0, 2.39, 0, 0.65, 1.32, 0.45, berry);
    b.post(0, 2.69, 0, 0.12, 0.66, 0.26, brass);
  } else if (i === 1) {
    for (const s of signs)
      b.block(s * 0.92, 1.28, 0.09, 0.22, 1.74, 1.38, lapis);
    for (let j = 0; j < 4; j++)
      b.block(
        0,
        2.14,
        j * 0.32 - 0.48,
        2.06,
        0.14,
        0.29,
        j % 2 ? cedar : brass,
      );
  } else if (i === 2) {
    b.post(0, 2.4, 0, 0, 1.22, 0.76, lagoon, 8);
    b.post(0, 2.78, 0, 0.03, 0.08, 0.6, brass);
    b.block(0.21, 2.97, 0, 0.38, 0.24, 0.06, berry);
  } else {
    b.put(new T.SphereGeometry(1.22, 10, 5), 0, 1.39, -0.29, clay);
    b.post(0, 2.74, 0, 0.34, 0.45, 0.9, cedar);
    b.post(0, 3.17, 0, 0.39, 0.39, 0.15, milk);
  }
  return b.mesh();
}
export function fairView(scene: T.Scene, soft: T.Texture, g: Game, art: Art) {
  const sky = dawn(art.night),
    town = new T.Group(),
    arena = new T.Group(),
    sand = paving(),
    r = rng(821);
  art.night.colorSpace = T.SRGBColorSpace;
  sky.material.map!.offset.set(0, -0.617);
  const fog = new T.FogExp2(0xffc983, 0.014);
  scene.fog = fog;
  scene.add(town, sky, arena);
  const plan = fairPlan(),
    plots: { x: number; z: number; root: T.Group }[] = [],
    spans: { x: number; z: number; deck: T.Mesh }[] = [];
  for (let j = 0; j < 25; j += 6)
    for (let i = 0; i < 21; i += 6) {
      const p = new Night(),
        b = new Night(),
        root = new T.Group();
      for (let row = j; row < Math.min(25, j + 6); row++)
        for (let col = i; col < Math.min(21, i + 6); col++) {
          const k = plan[row][col],
            x = col * tile,
            z = row * tile;
          if (k === "#") continue;
          if ("+~:".includes(k)) {
            const beam = new Night();
            for (let n = -4; n <= 4; n++)
              beam.block(
                x + (n * tile) / 9,
                -0.155,
                z,
                tile / 9 - 0.024,
                0.31,
                tile,
                n % 2 ? 0xef954b : 0xca6f36,
              );
            for (const s of signs)
              beam.block(x, -0.18, z + 2.06 * s, tile, 0.4, 0.14, brass);
            const deck = beam.mesh();
            town.add(deck);
            spans.push({ x, z, deck });
            continue;
          }
          p.block(x, -0.37, z, tile + 0.008, 0.74, tile + 0.008, 0xfff1dc);
          for (const [dx, dz] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            if (plan[row + dz]?.[col + dx] !== "#") continue;
            const a = x + dx * tile * 0.48,
              c = z + dz * tile * 0.48;
            b.block(
              a,
              -5.1,
              c,
              dx ? 0.57 : tile,
              10,
              dz ? 0.57 : tile,
              0xb85638,
            );
            b.block(
              a,
              0.015,
              c,
              dx ? 0.33 : tile,
              0.19,
              dz ? 0.33 : tile,
              milk,
            );
            b.block(
              a,
              0.128,
              c,
              dx ? 0.14 : tile,
              0.05,
              dz ? 0.14 : tile,
              lagoon,
            );
            if (r() < 0.33) {
              for (const s of signs)
                b.post(
                  a + dz * s * 1.89,
                  0.34,
                  c + dx * s * 1.89,
                  0.13,
                  0.18,
                  0.77,
                  cedar,
                  6,
                );
              b.block(
                a,
                0.56,
                c,
                dx ? 0.081 : 3.84,
                0.09,
                dz ? 0.081 : 3.84,
                brass,
              );
            }
          }
          if (jobs.includes(k)) rug(b, x, z, 5.5, paints[jobs.indexOf(k)]);
          else if (portraits[k] || k === "S") rug(b, x, z, 3.1, lapis);
        }
      if (!p.p.length) continue;
      root.add(p.mesh(sand), b.mesh());
      town.add(root);
      plots.push({ x: (i + 2.5) * tile, z: (j + 2.5) * tile, root });
    }
  const city = new Night();
  // Stalls leave a permanent silhouette, even while another job is active.
  const roofs = new Night();
  for (const [i, [x, z]] of squares.entries()) {
    const row = (z - 2) * tile;
    for (const s of signs) {
      const inner = s > 0 === (x === 4);
      const u = (x + s * (z === 17 && inner ? 1 : 2)) * tile,
        back = row - tile;
      if (plan[z - 3][Math.round(u / tile)] !== "#") continue;
      roofs.block(u, -5.9, back, 3.5, 12, 2.9, clay);
      const h = 3.24 + i * 0.22;
      roofs.block(u, 0.52, back, 3.2, 1.03, 2.34, cedar);
      roofs.block(u, 1.02, back, 3.46, 0.16, 2.48, brass);
      for (const side of signs)
        for (const n of signs)
          roofs.post(
            u + side * 1.51,
            h * 0.5,
            back + n * 1.03,
            0.072,
            0.079,
            h,
            cedar,
            6,
          );
      for (let j = 0; j < 9; j++) {
        const tone = j % 2 ? milk : paints[i];
        roofs.put(
          new T.BoxGeometry(0.45, 0.19, 3.3),
          u + (j - 4) * 0.43,
          h,
          back,
          tone,
          0,
          0,
          0.18,
        );
        roofs.block(
          u + (j - 4) * 0.43,
          h - 0.42,
          back + 1.58,
          0.42,
          0.35,
          0.13,
          tone,
        );
      }
      for (let k = 0; k < 4; k++) {
        const a = u + (k - 1.5) * 0.72;
        roofs.post(a, 1.33, back, 0.43, 0.29, 0.42, brass, 6);
        roofs.post(
          a,
          1.67,
          back,
          0.05,
          0.41,
          0.34,
          [leaf, berry, milk, clay][k],
          7,
        );
      }
    }
    if (i === 1)
      for (const s of signs) {
        roofs.block(x * tile, 0.056, row + s * 0.61, 15, 0.094, 0.12, lapis);
        for (let k = -8; k <= 8; k++)
          roofs.block(
            x * tile + k * 0.86,
            0.023,
            row,
            0.22,
            0.044,
            1.77,
            cedar,
          );
      }
  }
  town.add(roofs.mesh());
  for (const [x, z, h] of [
    [18.5, 1.35, 5],
    [7, 20, 8],
    [13, 20, 6],
    [11, 10, 4],
    [5, 11, 7],
    [15, 13, 5],
    [7, 3, 7],
    [13, 3, 9],
    [0.18, 4, 6],
    [19.82, 4, 7],
    [0.2, 18, 8],
    [19.9, 16, 5],
    [0, 7, 7],
    [20, 9, 5],
    [8, 23, 6],
    [12, 23, 7],
  ])
    palm(city, x * tile, z * tile, h);
  for (const [i, [u, v, h, w]] of [
    [8, 19, 5, 1.6],
    [12, 19, 6, 1.63],
    [7, 11, 6, 1.7],
    [13, 14, 5, 1.6],
    [9, 14, 4, 1.5],
    [0, 11, 9, 2.1],
    [20, 20, 8, 2.2],
    [8, 2, 11, 2.3],
    [12, 2, 12, 2.1],
    [4, 24, 7, 2.3],
    [16, 24, 8, 2.2],
  ].entries()) {
    if (plan[v]?.[u] === "#")
      dome(city, u * tile, v * tile, h, w, paints[(i + 2) % 4]);
  }
  for (const [x, z] of [
    [10, 20],
    [10, 7],
    [4, 14],
    [16, 11],
    [4, 5],
    [16, 5],
    [10, 10],
  ])
    banners(city, x * tile, z * tile, 5.8, 7.4);
  for (const x of [4, 16]) banners(city, x * tile, 17 * tile, 5.7, 12.9, true);
  // Windmill on the west rim and a row of striped bakery tents.
  dome(city, -2, 7 * tile, 10, 3.22, berry);
  const sails = new Night();
  for (let i = 0; i < 4; i++) {
    const a = (i * pi) / 2;
    sails.block(
      2.6 * Math.cos(a),
      2.6 * Math.sin(a),
      0,
      5.48,
      0.22,
      0.29,
      cedar,
      a,
    );
    sails.block(
      3.6 * Math.cos(a),
      3.6 * Math.sin(a),
      0.15,
      3.6,
      0.94,
      0.12,
      i % 2 ? lagoon : milk,
      a,
    );
  }
  sails.put(new T.OctahedronGeometry(0.94), 0, 0, 0, brass);
  const wheel = sails.mesh();
  wheel.position.set(1.85, 7.2, 7 * tile);
  wheel.rotation.y = pi / 2;
  town.add(wheel);
  const fires: T.Sprite[] = [];
  for (let j = 0; j < 3; j++) {
    const x = (14.65 + j * 1.55) * tile,
      z = 4.26 * tile;
    city.block(x, 0.85, z, 5.6, 3.5, 3.7, clay);
    for (let i = 0; i < 9; i++)
      city.put(
        new T.BoxGeometry(0.7, 0.26, 2.1),
        x + (i - 4) * 0.7,
        3.19,
        z + 2.24,
        i % 2 ? berry : milk,
        0,
        0,
        0.35,
      );
    city.block(x, 1.16, z + 1.88, 2.46, 2.3, 0.12, cedar);
    city.block(x, 1.16, z + 1.96, 2.07, 1.84, 0.11, 0x4a1b27);
    city.post(x, 3.8, z, 0.49, 0.65, 2.88, cedar);
    city.post(x, 5.21, z, 0.65, 0.68, 0.42, brass);
    const fire = glow(soft, 0xff9226, 5, 5, 1);
    fire.position.set(x, 1.19, z + 2.17);
    town.add(fire);
    fires.push(fire);
  }
  for (const s of signs)
    city.block(10 * tile, -0.85, 24.3 * tile + s, 137, 0.57, 0.29, lapis);
  for (let i = -4; i <= 24; i++) {
    city.block(i * tile, -0.56, 24.3 * tile, 0.64, 0.39, 3.9, cedar);
    if (i % 2 === 0)
      city.post(i * tile, -8.04, 24.3 * tile, 0.87, 1.76, 14.8, clay, 6);
  }
  town.add(city.mesh());
  const steam = new Night();
  for (let j = 0; j < 5; j++) {
    const x = -j * 5.4;
    steam.block(x, 1.42, 0, 4.97, 1.62, 2.34, paints[j % 4]);
    for (const s of signs)
      for (const h of signs)
        steam.put(
          new T.CylinderGeometry(0.7, 0.7, 0.24, 9),
          x + 1.38 * h,
          0.42,
          1.15 * s,
          brass,
          pi / 2,
          0,
          pi / 2,
        );
    steam.block(x, 2.36, 0, 4.79, 0.32, 2.51, milk);
  }
  steam.post(1.3, 3.01, 0, 0.64, 0.34, 2, lapis);
  steam.block(-1.53, 3.15, 0, 1.85, 1.62, 2.1, lagoon);
  steam.block(-1.53, 4, 0, 2.28, 0.26, 2.6, brass);
  const engine = steam.mesh();
  town.add(engine);
  const ships = Array.from({ length: 8 }, (_, i) => {
    const mesh = balloon(paints[i % 4]);
    town.add(mesh);
    mesh.position.set(
      [0.4, 3, 5.9, 7, 13, 3.4, 16, 9][i] * tile,
      0,
      [17, 19.8, 15, 18, 9, 3, 18, 16][i] * tile,
    );
    mesh.scale.setScalar(i === 0 ? 1.55 : i === 7 ? 0.68 : 1);
    return mesh;
  });

  // An independent arena keeps the market culled during the sandstorm.
  const pit = new Night(),
    stage = new Night();
  pit.block(0, -0.36, 0, 18, 0.71, 60, 0xffe3b1);
  rug(stage, 0, -5, 9.8, 0xcc572d);
  for (const s of signs)
    for (let j = 0; j < 7; j++) {
      const z = j * 7 - 23;
      if (j % 2 === 0) dome(stage, s * 9, z, 5 + r() * 6, 2.23, paints[j % 3]);
      else palm(stage, s * 8, z, 5 + r() * 3);
      stage.block(s * 8, -1.4, z, 3, 2.94, 7, clay);
    }
  for (const z of [-17, 5, 14]) banners(stage, 0, z, 9, 8.4);
  arena.add(pit.mesh(sand), stage.mesh());
  const charms = new Map<number, T.Mesh>();
  for (const [j, row] of plan.entries())
    for (const [i, k] of [...row].entries())
      if (k === "J" || k === "Z") {
        const b = new Night();
        if (k === "J") {
          for (let n = 0; n < 4; n++)
            for (const s of signs)
              b.block(
                s * (0.48 + r() * 0.15),
                0.26 + 0.49 * n,
                0,
                0.89,
                0.48,
                0.94,
                n % 2 ? 0xd46941 : clay,
                r() * 0.14,
              );
          for (let n = 0; n < 4; n++)
            b.block(
              n % 2 ? 0.06 : -0.06,
              0.29 + 0.48 * n,
              0.5,
              0.12,
              0.61,
              0.15,
              0x92fffb,
              n % 2 ? 0.43 : -0.43,
              0,
              false,
            );
        } else {
          b.put(
            new T.OctahedronGeometry(0.68).scale(0.72, 1.36, 0.72),
            0,
            1.23,
            0,
            0x45ffef,
          );
          b.put(new T.TorusGeometry(0.86, 0.075, 5, 14), 0, 1.22, 0, brass);
        }
        const stone = b.mesh();
        stone.position.set(i * tile, 0, j * tile);
        town.add(stone);
        charms.set(j * 21 + i, stone);
      }
  const people = [art.player, art.guest!].map((src) => {
    const actor = new Actor({ ...src, scene: clone(src.scene) as T.Group }),
      shadow = shade(1.7, 1);
    actor.body.traverse((o) => {
      if (o.userData.piece) o.visible = false;
    });
    const insignia = new T.Mesh(
      new T.OctahedronGeometry(0.2),
      new T.MeshBasicMaterial({ color: brass }),
    );
    const hat = new T.Group();
    for (let i = 0; i < 4; i++) {
      const hatBand = new Night();
      hatBand.post(0, 0, 0, 0.35, 0.44, 0.16, paints[i], 8);
      if (i === 0)
        hatBand.put(
          new T.OctahedronGeometry(0.21).scale(0.42, 1.63, 0.42),
          0.23,
          0.25,
          -0.09,
          brass,
          -0.56,
        );
      if (i === 1) hatBand.block(0, -0.04, 0.36, 0.66, 0.056, 0.43, brass);
      if (i === 2) hatBand.post(0, 0.21, 0, 0.04, 0.37, 0.53, milk, 9);
      if (i === 3) hatBand.post(0, 0.17, 0, 0.53, 0.39, 0.33, milk);
      hat.add(hatBand.mesh());
    }
    scene.add(actor.body, shadow, insignia, hat);
    return { actor, shadow, insignia, hat };
  });
  const playTrial=court(scene,art,soft,sand,people,g.outfit.hero==="girl");
  const stands = [0, 1, 2].map((slot) => {
    const float = balloon(paints[slot]);
    float.scale.setScalar(0.36);
    float.position.y = 2.57;
    const vane = new Night();
    for (let k = 0; k < 4; k++) {
      const a = k * pi * 0.5;
      vane.block(
        0.68 * Math.cos(a),
        0.68 * Math.sin(a),
        0,
        1.5,
        0.16,
        0.11,
        k % 2 ? milk : lagoon,
        a,
      );
      vane.block(
        0.95 * Math.cos(a),
        0.95 * Math.sin(a),
        0.04,
        0.82,
        0.34,
        0.11,
        k % 2 ? lagoon : milk,
        a,
      );
    }
    vane.put(new T.OctahedronGeometry(0.27), 0, 0, 0.1, brass);
    const spinner = vane.mesh();
    spinner.position.set(0, 3.47, 0.4);
    const pan = new Night();
    pan.put(
      new T.SphereGeometry(0.64, 9, 7).scale(1.32, 0.7, 0.75),
      0,
      0,
      0,
      0xf99425,
    );
    for (const s of [-1, 0, 1])
      pan.block(0.34 * s, 0.4, 0, 0.11, 0.09, 0.46, milk, 0, -0.41);
    const loaf = pan.mesh(),
      heat = glow(soft, 0xff7426, 3.9, 3.9, 0.7);
    heat.position.set(0, 2.65, 1.03);
    const wheels = new Night();
    for (const s of signs)
      wheels.put(
        new T.CylinderGeometry(0.34, 0.34, 0.21, 9),
        s * 0.68,
        0.29,
        0.72,
        brass,
        0,
        0,
        pi / 2,
      );
    const cart = wheels.mesh();
    const root = new T.Group(),
      prop = paints.map((_, i) => marketStand(i));
    const map = painted(256, () => {}),
      face = new T.Mesh(
        new T.CircleGeometry(signRadius, 32),
        new T.MeshBasicMaterial({ map }),
      );
    face.position.set(0, 1.38, 0.65);
    const shadow = shade(3.3, 2.8);
    shadow.position.y = 0.026;
    const flash = glow(soft, brass, 4.2);
    flash.position.set(0, 1.65, 1.2);
    root.add(...prop, face, shadow, flash, float, spinner, loaf, heat, cart);
    scene.add(root);
    return {
      root,
      map,
      face,
      flash,
      prop,
      float,
      spinner,
      loaf,
      heat,
      cart,
      stamp: "",
    };
  });
  const mote = new T.InstancedMesh(
    new T.OctahedronGeometry(0.046),
    new T.MeshBasicMaterial({ color: 0xffdc6b, fog: false }),
    80,
  );
  mote.frustumCulled = false;
  scene.add(mote);
  const rim = new Night();
  for (const side of signs) {
    rim.put(
      new T.CylinderGeometry(0.023, 0.028, 4.4, 6),
      side * 0.73,
      1.19,
      -1,
      brass,
      -side * 0.067,
    );
    rim.post(side * 0.65, -0.56, -1, 0.047, 0.047, 0.21, brass, 6);
  }
  for (let i = 0; i < 4; i++)
    rim.block(
      0,
      -0.71 - i * 0.076,
      -1.02,
      3,
      0.094,
      0.15,
      i % 2 ? cedar : brass,
    );
  const gondola = rim.mesh();
  scene.add(gondola);
  const loc = new T.Matrix4();
  let last = 0;
  return {
    dispose() {
      mote.dispose();
    },
    step(t: number, c: T.Camera, tier: number, _body: T.Group) {
      const v = g.fair,
        dt = clamp(t - last, 0, 0.07);
      last = t;
      town.visible = !!v&&!v.trial;
      arena.visible = !v;
      gondola.visible = !!v?.flight;
      if (gondola.visible) {
        gondola.position.copy(c.position);
        gondola.quaternion.copy(c.quaternion);
      }
      sky.position.copy(c.position);
      const storm = g.battle && g.dragon <= 50;
      sky.material.color.setHex(storm ? 0xff957c : 0xffffff);
      fog.color.setHex(storm ? 0xff833a : 0xffd29b);
      fog.density = storm ? 0.038 : tier >= 3 ? 0.019 : 0.011;
      mote.count = [80, 56, 30, 13, 5][tier] ?? 5;
      for (let i = 0; i < mote.count; i++) {
        const a = i * 1.37 + t * (storm ? 0.86 : 0.2);
        loc.makeTranslation(
          c.position.x + Math.cos(a) * (3 + (i % 10)),
          1.65 + 1.89 * Math.sin(t + i) + (i % 4),
          c.position.z + Math.sin(a) * (3 + (i % 10)),
        );
        mote.setMatrixAt(i, loc);
      }
      mote.instanceMatrix.needsUpdate = true;
      for (const p of people)
        p.actor.body.visible =
          p.shadow.visible =
          p.insignia.visible =
          p.hat.visible =
            false;
      for (const s of stands) s.root.visible = false;
      playTrial(v?.trial,dt);
      if(v?.trial){
        const step=v.trial.step;
        if(step==="arrest"||step==="warning")sky.material.color.setHex(0xff9076);
        return;
      }
      if (!v) return;
      const local = v.flip ? 20 * tile - c.position.x : c.position.x;
      town.scale.x = v.flip ? -1 : 1;
      town.position.x = v.flip ? 20 * tile : 0;
      const sight = [96, 81, 66, 50, 40][tier] ?? 40;
      for (const { root, x, z } of plots)
        root.visible = Math.hypot(local - x, c.position.z - z) < sight;
      for (const { deck, x, z } of spans)
        deck.visible = v.floor(v.flip ? 20 * tile - x : x, z);
      wheel.rotation.z += dt * (0.21 + v.doneJobs[2] * 0.54);
      engine.position.set(
        ((t * (1.92 + v.doneJobs[1] * 1.38)) % 156) - 20,
        0,
        24.3 * tile,
      );
      ships.forEach((s, i) => {
        const airborne = i < 4 && i < v.doneJobs[0];
        const end =
          (i < 4 ? 3.5 : 7) +
          (i % 3) * 1.65 +
          (airborne ? 12 : 0) +
          0.51 * Math.sin(t * 0.92 + i);
        if (s.position.y === 0) s.position.y = end;
        else s.position.y += clamp(end - s.position.y, -dt * 4, dt * 4);
        s.rotation.z = Math.sin(t + i) * 0.059;
      });
      fires.forEach((fire, i) => {
        fire.visible = i < v.doneJobs[3];
        fire.material.opacity = 0.81 + 0.18 * Math.sin(t * 11 + i);
      });
      const near = v.marks
        .filter((m) => {
          if (m.kind === "J" || m.kind === "Z") {
            const idx = v.flip ? m.index + 20 - 2 * (m.index % 21) : m.index;
            const stone = charms.get(idx)!;
            stone.visible = !m.done && range(v, m) < sight * 0.7;
            if (m.kind === "Z") stone.rotation.y = t * 1.4;
          }
          return (
            portraits[m.kind] &&
            m.kind !== v.region &&
            !m.done &&
            range(v, m) < (tier >= 3 ? 13 : 24)
          );
        })
        .sort((a, b) => range(v, a) - range(v, b));
      const first = near[0];
      const female = first && "dehp".includes(first.kind);
      const offset = !!female === (g.outfit.hero === "girl") ? 0 : 1;
      for (let i = 0; i < 2; i++) {
        const { actor, shadow, insignia, hat } = people[(i + offset) % 2],
          m = near[i];
        if (v.flight || !m || range(v, m) < 0.83 || (i > 0 && tier >= 3))
          continue;
        const body = actor.body,
          j = jobs.indexOf(m.kind),
          close = range(v, m) < 4;
        body.visible = shadow.visible = insignia.visible = true;
        body.position.set(m.x, 0, m.z);
        body.rotation.y = Math.atan2(v.x - m.x, v.z - m.z);
        actor.play(
          close ? (j === 0 || j === 3 ? "Victory" : "Look Around") : "Idle",
          j === 0 ? 1.65 : 2.82,
        );
        actor.step(dt);
        shadow.position.set(m.x, 0.08, m.z);
        insignia.material.color.setHex(j < 0 ? brass : paints[j]);
        insignia.position.set(m.x, 2.66 + 0.12 * Math.sin(t * 3), m.z);
        insignia.rotation.y = t * 2;
        hat.visible = j >= 0 && j !== 1;
        hat.children.forEach((o, h) => (o.visible = h === j));
        hat.rotation.y = body.rotation.y;
        hat.scale.setScalar(.82);
        hat.position.set(m.x, 1.825, m.z);
      }
      if (v.flight || v.active < 0) return;
      const mode = v.mechanism,
        rails = v.active === 1,
        tracks = rails ? v.rails : v.wind;
      for (const m of v.tools) {
        const i = stops.indexOf(m.kind) % 3,
          s = stands[i];
        const distance = range(v, m);
        if (distance < 0.78) continue;
        const framing = clamp(distance / 3.08, 0.24, 1);
        s.root.scale.setScalar(framing);
        s.face.position.z = v.active === 3 ? 1.05 : 0.65;
        s.root.visible = true;
        s.root.position.set(m.x, 0, m.z);
        s.root.rotation.y = Math.atan2(v.x - m.x, v.z - m.z);
        s.prop.forEach((p, j) => (p.visible = j === v.active));
        const pulse =
          v.lastStop === m.kind
            ? clamp(1 - (v.clock - v.pulse) * 1.47, 0, 1)
            : 0;
        s.float.visible = v.active === 0;
        s.spinner.visible = v.active === 2;
        s.cart.visible = v.active === 1;
        s.heat.visible = s.loaf.visible = v.active === 3;
        const power = v.miss ? 0 : pulse;
        s.spinner.rotation.z = mode
          ? (-tau * v.wind[i]) / 3
          : t * (1.1 + i * 0.33) + power * 2;
        s.float.position.y = 2.8 + 0.13 * Math.sin(t * 2 + i) + 4 * power;
        s.heat.material.opacity = 0.43 + 0.1 * Math.cos(t * 12) + power * 0.61;
        s.loaf.position.y =
          3.53 + 0.12 * Math.sin(t * 2 + i) + Math.sin(power * pi);
        s.loaf.rotation.y = t + power * 3;
        const shift = v.active === 1 ? Math.sin(power * pi) : 0;
        s.root.position.x += shift;
        s.root.position.y = 0.26 * Math.sin(pulse * pi);
        s.root.scale.y = Math.max(0.7, framing);
        s.flash.visible = pulse > 0;
        s.flash.material.opacity = pulse;
        s.flash.material.color.setHex(v.miss ? 0xff3613 : 0xffc400);
        const key = mode
          ? "gear" + v.active + tracks.join("")
          : v.order.choices[i].emoji;
        if (s.stamp === key) continue;
        const ctx = (s.map.image as HTMLCanvasElement).getContext("2d")!;
        ctx.fillStyle = "#77372b";
        ctx.fillRect(0, 0, 256, 256);
        for (const [j, color] of ["#ffd867", "#bb612c", "#fff7d6"].entries()) {
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.arc(128, 128, 122 - j * 8, 0, tau);
          ctx.fill();
        }
        if (mode) {
          ctx.save();
          ctx.translate(128, 128);
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillStyle = tracks[i] === (rails ? i : 0) ? "#118566" : "#aa352a";
          ctx.font = "900 152px system-ui";
          if (!rails) ctx.rotate((tau * tracks[i]) / 3);
          ctx.fillText(rails ? String(tracks[i] + 1) : "↑", 0, -3);
          ctx.restore();
        } else if (picReady(key)) drawPic(ctx, key, 128, 128, 177);
        else continue;
        s.stamp = key;
        s.map.needsUpdate = true;
      }
    },
  };
}
