import * as T from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { Actor, type Art } from "./load";
import { Night } from "./towerView";
import { painted, rng, glow, shade, pi, tau, clamp } from "./valley";
import { hillPlan } from "./hill";
import { tile } from "./vault";
import { spans } from "./port";
import type { Game } from "./game";

const shell = 0xffedcd,
  ochre = 0xe9a042,
  gold = 0xffd572,
  sun = 0xfff9cd,
  sea = 0x007e89,
  jade = 0x30d4c1,
  lapis = 0x163658,
  wine = 0xac2852;
const sides = [-1, 1];

// A single panoramic painting travels with the camera. Distant layers never
// consume extra draw calls, even from the highest arches.
export function dawn(sky: T.Texture) {
  sky.wrapS = T.MirroredRepeatWrapping;
  sky.wrapT = T.ClampToEdgeWrapping;
  sky.repeat.set(2, 2.02);
  sky.offset.set(0.14, -0.57);
  const dome = new T.Mesh(
    new T.SphereGeometry(133, 56, 28),
    new T.MeshBasicMaterial({
      map: sky,
      fog: false,
      side: T.BackSide,
      depthWrite: false,
    }),
  );
  dome.renderOrder = -8;
  return dome;
}

function porcelain() {
  const rand = rng(42);
  const m = painted(256, (c, n) => {
    c.fillStyle = "#987a69";
    c.fillRect(0, 0, n, n);
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 4; i++) {
        const x = i * 64,
          y = j * 64;
        c.fillStyle = "#ffeaca";
        c.fillRect(x + 1, y + 1, 63, 63);
        c.fillStyle = rand() > 0.5 ? "#f9ebd8" : "#fff6e7";
        c.fillRect(x + 3, y + 3, 60, 60);
        if (i % 2 === j % 2) {
          c.save();
          c.translate(x + 32, y + 32);
          c.rotate(pi / 4);
          for (const [s, color] of [
            [14, "#ecbb7f"],
            [11, "#fff5e4"],
            [7, "#87b8b6"],
          ] as const) {
            c.fillStyle = color;
            c.fillRect(-s, -s, s * 2, s * 2);
          }
          c.restore();
        }
      }
    for (let i = 0; i < 2800; i++) {
      c.fillStyle = "#8a634017";
      c.fillRect(rand() * n, rand() * n, 1 + rand() * 3, 2);
    }
  });
  m.wrapS = m.wrapT = T.RepeatWrapping;
  return m;
}
function spire(b: Night, x: number, z: number, h: number, r: number) {
  b.post(x, (h - 22) / 2, z, r, r * 1.23, h + 22, shell, 12);
  for (const y of [h - 4, h - 0.28]) {
    b.post(x, y, z, 1.14 * r, r, 0.48, sea, 12);
    b.post(x, y + 0.25, z, 1.16 * r, 1.16 * r, 0.14, gold, 12);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12;
    b.block(
      x + r * Math.sin(a),
      h - 2.1,
      z + r * Math.cos(a),
      r * 0.23,
      2.65,
      0.12,
      lapis,
      0,
      a,
    );
  }
  const profile = [
    [0.96, 0],
    [1.06, 0.28],
    [1.04, 0.57],
    [0.88, 0.9],
    [0.5, 1.22],
    [0.17, 1.54],
    [0.035, 1.99],
  ];
  b.put(
    new T.LatheGeometry(
      profile.map(([w, y]) => new T.Vector2(w * r, y * r)),
      16,
    ),
    x,
    h,
    z,
    ochre,
  );
  b.post(x, h + r * 1.85, z, 0.04, 0.1, 1.55, gold);
  b.put(new T.OctahedronGeometry(0.32), x, h + r * 1.85 + 0.63, z, sun);
}
function arch(b: Night, x: number, z: number, w: number, h: number) {
  for (const s of sides) {
    b.post(x + s * w, h / 2, z, 0.24, 0.33, h, shell);
    for (const y of [0.32, h - 0.21]) {
      b.post(x + s * w, y, z, 0.44, 0.45, 0.48, sea);
      b.post(x + s * w, y + 0.25, z, 0.46, 0.46, 0.1, gold);
    }
    b.block(x + s * (w + 0.5), h - 0.93, z, 0.72, 2.5, 0.066, wine);
    b.block(x + s * (w + 0.5), h - 1.36, z, 0.44, 0.44, 0.09, gold, pi / 4);
    b.block(x + s * (w + 0.5), h - 1.36, z, 0.29, 0.29, 0.11, sea, pi / 4);
  }
  for (let j = 0; j < 13; j++) {
    const a = ((j + 0.5) * pi) / 13;
    b.block(
      x + w * Math.cos(a),
      h + w * Math.sin(a),
      z,
      0.59,
      w * 0.258,
      0.68,
      j % 2 ? sea : shell,
      a,
    );
  }
  b.put(new T.TorusGeometry(w + 0.29, 0.064, 5, 24, pi), x, h, z, gold);
  b.block(x, h + w, z, 0.86, 0.86, 0.78, ochre, pi / 4);
  b.block(x, h + w, z, 0.5, 0.5, 0.91, jade, pi / 4, 0, false);
}
function palace(b: Night, x: number, z: number) {
  for (const s of sides) {
    spire(b, x + 6 * s, z + 1, 10, 1.84);
    spire(b, x + 12 * s, z - 2, 16, 2.28);
    spire(b, x + 19 * s, z - 4, 11, 3.4);
    arch(b, x + 9 * s, z, 2.55, 5);
  }
  arch(b, x, z + 2, 3.8, 5);
  spire(b, x, z - 12, 18, 6.5);
}

function sails() {
  const b = new Night();
  for (let i = 0; i < 4; i++) {
    const a = (i * pi) / 2;
    function plank(
      r: number,
      offset: number,
      z: number,
      w: number,
      h: number,
      tint: number,
    ) {
      b.block(
        r * Math.cos(a) - offset * Math.sin(a),
        r * Math.sin(a) + offset * Math.cos(a),
        z,
        w,
        h,
        0.1,
        tint,
        a,
      );
    }
    plank(1.15, 0, 0, 2.3, 0.15, ochre);
    plank(1.45, 0.38, -0.045, 1.56, 0.65, shell);
    for (const d of [0.81, 1, 2.08, 2.23])
      plank(d, 0.38, 0.04, 0.085, 0.66, d === 1 || d === 2.08 ? gold : sea);
  }
  b.put(
    new T.CylinderGeometry(0.36, 0.39, 0.28, 10),
    0,
    0,
    0.16,
    gold,
    0,
    0,
    pi / 2,
  );
  b.put(new T.OctahedronGeometry(0.27), 0, 0, 0.35, jade);
  return b.mesh();
}

function plume() {
  const b = new Night();
  b.block(0, 0, 0, 0.052, 1.62, 0.045, sun);
  for (let i = 0; i < 10; i++)
    for (const s of sides) {
      const w = (0.12 + 0.22 * Math.sin((pi * i) / 10)) * (s === 1 ? 1 : 0.72);
      b.block(
        s * w * 0.43,
        -0.5 + i * 0.137,
        0.001 * i,
        w,
        0.127,
        0.062,
        s === 1 ? gold : ochre,
        s * 0.51,
        0,
        false,
      );
    }
  return b.mesh();
}
function planter(b: Night, x: number, z: number) {
  b.post(x, -5.9, z, 2.34, 1.24, 11.63, sea, 8);
  b.post(x, -0.28, z, 2.34, 2.34, 0.44, 0x60b464, 8);
  b.post(x, -0.46, z, 2.39, 2.38, 0.15, gold, 8);
}
function grove(b: Night, x: number, z: number, r: () => number) {
  const h = 2.75 + r() * 2.17;
  for (const s of sides)
    b.block(x + s * 0.39, h - 0.5, z, 0.26, 1.68, 0.23, 0x75412d, -s * 0.61);
  b.post(x, h / 2, z, 0.18, 0.42, h, 0x75412d, 7);
  for (let j = 0; j < 9; j++) {
    const a = j * 2.4,
      d = j * 0.255;
    b.put(
      new T.DodecahedronGeometry(0.82 + r() * 0.91).scale(1, 0.73, 1),
      x + d * Math.sin(a),
      h + 2 - d * 0.85,
      z + d * Math.cos(a),
      [0xff7186, 0xffb4a0, 0xe94279, 0xff9cae][j % 4],
    );
  }
}

export function hillView(scene: T.Scene, soft: T.Texture, g: Game, art: Art) {
  const plan = hillPlan(),
    random = rng(138),
    stone = porcelain();
  const sky = dawn(art.night),
    town = new T.Group(),
    arena = new T.Group();
  const fog = new T.FogExp2(0xffedda, 0.013);
  scene.fog = fog;
  scene.add(sky, town, arena);
  const sections: {
    x: number;
    z: number;
    deck: T.Mesh;
    trim: T.Mesh;
    garden: T.Mesh;
  }[] = [];
  const gaps: { k: string; j: number; deck: T.Mesh }[] = [];
  const rotors: { rotor: T.Mesh; x: number; z: number }[] = [];
  const feathers: T.Mesh[] = [];
  const springs: T.Mesh[] = [];
  const island = new Night(),
    stage = new Night(),
    edge = new Night();
  palace(island, 10 * tile, -11);
  const haze = glow(soft, 0xffdca1, 17, 17, 0.31);
  haze.position.set(10 * tile, 22, -8);
  town.add(haze);
  palace(edge, 0, -19);
  stage.block(0, -0.52, 3, 14, 1, 44, shell);
  for (const s of sides) {
    for (let i = 0; i < 8; i++) {
      const z = 20 - i * 4.61;
      edge.post(s * 6.85, 1.83, z, 0.17, 0.34, 3.8, shell);
      edge.post(s * 6.85, 3.64, z, 0.34, 0.45, 0.36, sea);
      edge.put(new T.OctahedronGeometry(0.4), s * 6.85, 4.14, z, gold);
      if (i % 3 === 0) spire(edge, s * 12, z, 4 + random() * 9, 2.5);
      if (i % 3 === 2) {
        planter(edge, s * 8.4, z);
        grove(edge, s * 8.4, z, random);
      }
    }
    for (const x of [5, 5.16, 6.68])
      edge.block(
        s * x,
        0.001,
        3,
        x === 5 ? 0.2 : 0.09,
        0.02,
        43,
        x === 5 ? sea : ochre,
      );
    for (let j = 0; j < 5; j++)
      spire(
        island,
        (10 + s * (13 + random() * 2)) * tile,
        j * 29,
        6 + random() * 11,
        3,
      );
  }
  for (const radius of [2.8, 3.04, 4.4, 4.54]) {
    edge.put(
      new T.RingGeometry(radius - 0.108, radius, 56),
      0,
      0.011,
      -5,
      Math.round(radius * 10) % 2 ? ochre : sea,
      0,
      0,
      -pi / 2,
      false,
    );
  }
  for (let j = 0; j < 16; j++) {
    const a = (j * tau) / 16;
    edge.block(
      3.7 * Math.cos(a),
      0.01,
      3.7 * Math.sin(a) - 5,
      0.52,
      0.01,
      0.52,
      j % 2 ? sea : ochre,
      0,
      pi / 4 - a,
    );
  }
  arena.add(stage.mesh(stone), edge.mesh());
  const cloudPalace = island.mesh();
  town.add(cloudPalace);
  // Luminous water sliding over a lip, with lengthwise individual streaks.
  const water = painted(128, (c, n) => {
    c.fillStyle = "#26bccb";
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 125; i++) {
      c.fillStyle = i % 2 ? "#b3ffff88" : "#3985b544";
      c.fillRect(random() * n, random() * n, random() * 6, 5 + random() * 65);
    }
  });
  water.wrapS = water.wrapT = T.RepeatWrapping;
  water.repeat.set(1, 2.75);
  const falls = new T.MeshBasicMaterial({ map: water, side: T.DoubleSide });
  for (let row = 0; row < 26; row += 5)
    for (let col = 0; col < 21; col += 5) {
      const b = new Night(),
        d = new Night(),
        garden = new Night();
      for (let j = row; j < Math.min(26, row + 5); j++)
        for (let i = col; i < Math.min(21, col + 5); i++) {
          const x = i * tile,
            z = j * tile,
            k = plan[j][i];
          if (k === "#") {
            if ([18, 11, 4].includes(j) || !i || i === 20) continue;
            if ((i * 9 + j * 13) % 23 === 1)
              spire(b, x, z, 4 + random() * 6, 1.47);
            else if ((i * 3 + j * 5) % 7 === 2) {
              planter(b, x, z);
              grove(garden, x, z, random);
            }
            continue;
          }
          if (k in spans || k === ":") {
            const board = new Night();
            for (let u = -2; u <= 2; u++) {
              board.block(
                x,
                -0.24,
                z + (u * tile) / 5,
                tile,
                0.47,
                tile / 5 - 0.025,
                k === "~" ? 0x80faeb : shell,
              );
              for (const s of sides)
                board.block(
                  x + s * 1.8,
                  0.004,
                  z + (u * tile) / 5,
                  0.3,
                  0.02,
                  tile / 5,
                  u % 2 ? sea : gold,
                );
            }
            const deck = board.mesh();
            town.add(deck);
            gaps.push({ k, j, deck });
            if (k !== ":") arch(b, x, z - 1.8, 2, 3.48);
            continue;
          }
          b.block(x, -0.33, z, tile, 0.66, tile, 0xfff7ef);
          b.post(x, -7.04, z, 2.18, 1.23, 13.12, 0x96a1b0, 6);
          // Edge inlay, open railings, pockets of flowers. Fewer triangles at distance.
          for (const [dx, dz] of [
            [0, -1],
            [0, 1],
            [1, 0],
            [-1, 0],
          ]) {
            if (plan[j + dz]?.[i + dx] !== "#") continue;
            const u = x + dx * 2.17,
              w = z + dz * 2.17;
            d.block(u, 0.14, w, dx ? 0.25 : tile, 0.32, dz ? 0.25 : tile, sea);
            d.block(
              u,
              0.322,
              w,
              dx ? 0.27 : tile,
              0.055,
              dz ? 0.27 : tile,
              gold,
            );
            d.block(
              x + dx * 1.77,
              0.007,
              z + dz * 1.77,
              dx ? 0.094 : tile,
              0.014,
              dz ? 0.094 : tile,
              ochre,
            );
            if ((j + i) % 2 === 0) {
              d.post(u, 0.53, w, 0.13, 0.25, 1.12, shell, 6);
              d.put(new T.OctahedronGeometry(0.22), u, 1.14, w, gold);
            }
            if ((i + j) % 3 === 0 || k === "Z") {
              const palette = [0xe94262, 0xffd443, 0xff8ea2];
              for (let n = 0; n < 8; n++) {
                const offset = random() * 3.8 - 1.9;
                garden.put(
                  new T.OctahedronGeometry(0.3).scale(1, 1.57, 1),
                  u + dz * offset,
                  0.38,
                  w + dx * offset,
                  0x42a15b,
                  n * 0.39,
                );
                garden.put(
                  new T.IcosahedronGeometry(0.17),
                  u + dz * offset,
                  0.63 + random() * 0.2,
                  w + dx * offset,
                  palette[n % 3],
                );
              }
            }
            if ((i * 3 + j) % 13 === 0) {
              const cascade = new T.Mesh(new T.PlaneGeometry(3.9, 20), falls);
              cascade.position.set(u + dx * 0.2, -10, w + dz * 0.2);
              cascade.rotation.y = (dx * pi) / 2;
              town.add(cascade);
            }
          }
          if (k === "A") {
            d.post(x, 0.27, z, 1.16, 1, 0.54, sea, 16);
            d.post(x, 0.54, z, 1.23, 1.23, 0.1, gold, 16);
            d.post(x, 0.62, z, 1.11, 1.11, 0.06, 0x52e9ff, 16, false);
            d.post(x, 1, z, 0.12, 0.33, 0.82, shell);
            d.post(x, 1.38, z, 0.61, 0.26, 0.29, ochre);
            for (let a = 0; a < 8; a++) {
              const jet = new T.Mesh(
                new T.TubeGeometry(
                  new T.QuadraticBezierCurve3(
                    new T.Vector3(0, 1.49, 0),
                    new T.Vector3(0.6, 2.34, 0),
                    new T.Vector3(1, 0.62, 0),
                  ),
                  9,
                  0.043,
                  5,
                  false,
                ),
                falls,
              );
              jet.rotation.y = (a * pi) / 4;
              jet.position.set(x, 0, z);
              town.add(jet);
              springs.push(jet);
            }
          }
          if (k === "Q" || k === "J") {
            const large = k === "Q",
              size = large ? 0.78 : 0.48;
            const rotor = sails(),
              h = large ? 3.14 : 1.89;
            d.post(x, h / 2, z, 0.35 * size, 1.04 * size, h, shell, 10);
            d.post(x, h, z, 0.04, 1.04 * size, 1.47 * size, sea);
            d.post(x, h * 0.3, z, 0.89 * size, 0.96 * size, 0.22, gold);
            rotor.scale.setScalar(size);
            rotor.position.set(x, h, z + size);
            town.add(rotor);
            rotors.push({ rotor, x, z });
          }
          if (k === "I") arch(d, x, z + 0.4, 2, 3);
          if (k === "Z") {
            const feather = plume();
            feather.position.set(x, 1.32, z);
            feather.add(glow(soft, 0xffbb45, 2.3));
            town.add(feather);
            feathers.push(feather);
          }
        }
      if (!b.p.length) continue;
      const deck = b.mesh(stone),
        trim = d.mesh(),
        leaves = garden.mesh();
      town.add(deck, trim, leaves);
      sections.push({
        x: (col + 2) * tile,
        z: (row + 2) * tile,
        deck,
        trim,
        garden: leaves,
      });
    }

  // Reuse one animated body per outfit, including for all three visitors.
  const folk = [art.player, art.guest!].map((src) => {
    const actor = new Actor({ ...src, scene: clone(src.scene) as T.Group }),
      shadow = shade(2, 1.35);
    actor.body.traverse((o) => {
      if (o.userData.piece) o.visible = false;
    });
    const pin = new Night();
    pin.put(new T.OctahedronGeometry(0.095), 0, 0, 0.03, gold);
    pin.put(new T.OctahedronGeometry(0.067), 0, 0, 0.095, shell);
    const badge = pin.mesh();
    badge.position.set(0.15, 1.26, 0.245);
    actor.body.add(badge);
    scene.add(actor.body, shadow);
    return { actor, shadow, badge };
  });
  const bloom = new T.InstancedMesh(
    new T.OctahedronGeometry(0.047),
    new T.MeshBasicMaterial({ color: 0xffb37d }),
    72,
  );
  bloom.frustumCulled = false;
  scene.add(bloom);
  const matrix = new T.Matrix4(),
    petal = new T.Vector3(1, 0.5, 1.55);
  let last = 0;
  return {
    dispose() {
      bloom.dispose();
    },
    step(t: number, c: T.Camera, tier: number, _body: T.Group) {
      const v = g.harbor,
        dt = clamp(t - last, 0, 0.07);
      last = t;
      sky.position.copy(c.position);
      const rage = g.battle && g.dragon <= 50;
      sky.material.color.setHex(
        rage ? 0xff9f99 : g.battle ? 0xaebdff : 0xffffff,
      );
      fog.color.setHex(rage ? 0xf6ac92 : g.battle ? 0xa4bcde : 0xffe7d1);
      fog.density = tier >= 3 ? 0.017 : 0.009;
      water.offset.y = t * 1.24;
      arena.visible = !v;
      town.visible = !!v;
      bloom.count = [72, 46, 24, 10, 4][tier] ?? 4;
      for (let i = 0; i < bloom.count; i++) {
        const a = i * 14.6 + t * 0.28;
        matrix.makeRotationZ(i + t).scale(petal);
        matrix.setPosition(
          c.position.x + Math.cos(a) * (3 + (i % 11)),
          7 - ((i * 3.47 + t * 0.88) % 8),
          c.position.z + Math.sin(a) * (3 + (i % 11)),
        );
        bloom.setMatrixAt(i, matrix);
      }
      bloom.instanceMatrix.needsUpdate = true;
      for (const f of folk) f.actor.body.visible = f.shadow.visible = false;
      if (!v) return;
      town.scale.x = v.flip ? -1 : 1;
      town.position.x = v.flip ? 20 * tile : 0;
      const x = v.flip ? 20 * tile - v.x : v.x,
        z = v.z;
      for (const s of sections) {
        const d = Math.hypot(s.x - x, s.z - z);
        s.deck.visible = d < (tier >= 3 ? 43 : 72);
        s.trim.visible = d < (tier >= 2 ? 27 : 50);
        s.garden.visible = d < (tier >= 2 ? 23 : 38);
      }
      for (const { k, j, deck } of gaps) {
        const short = k === ":";
        deck.visible = short ? v.opened(j) : v.stage >= spans[k];
        const lift =
          !short && v.stage === spans[k]
            ? clamp((v.reveal - 0.45) / 1.9, 0, 1)
            : 0;
        deck.position.y = -lift * lift * 6;
        deck.scale.x = k === "~" ? Math.max(0.01, 1 - lift) : 1;
        deck.position.x = k === "~" ? 6 * tile * (1 - deck.scale.x) : 0;
      }
      for (const s of springs)
        s.visible =
          Math.hypot(x - s.position.x, z - s.position.z) <
          (tier >= 2 ? 14 : 28);
      for (const { rotor, x: cx, z: cz } of rotors) {
        const m = v.marks.find((m) => m.kind === "J" && m.z === cz);
        const a = Math.atan2(x - cx, z - cz),
          radius = rotor.scale.x;
        rotor.position.x = cx + radius * Math.sin(a);
        rotor.position.z = cz + radius * Math.cos(a);
        rotor.rotation.y = a;
        rotor.rotation.z =
          0.61 + t * (radius > 0.7 ? 0.66 : m?.done ? 2.43 : 0.27);
      }
      for (const f of feathers) {
        f.visible = !v.marks.some(
          (m) => m.kind === "Z" && m.z === f.position.z && m.done,
        );
        f.position.y = 1.42 + Math.sin(t * 3) * 0.16;
        f.rotation.set(0, t * 1.42, -0.4);
      }
      if (v.device || (tier >= 2 && v.foe)) return;
      // The pilgrim you just helped is the first to cross. The crossing is
      // visual only. There is no escort collision or timing requirement.
      if (v.stage === 3 || v.stage === 6 || v.stage === 9) {
        const n = v.stage / 3 - 1,
          mark = v.marks.find((m) => m.kind === "AQI"[n])!;
        const elapsed = v.clock - v.change + 2.48 - v.reveal;
        if (elapsed > 2.01 && elapsed < 6.5) {
          const { actor, shadow } =
              folk[Number((n === 2) === (g.outfit.hero === "boy"))],
            body = actor.body;
          const progress = clamp((elapsed - 2.01) / 2.46, 0, 1);
          if (
            Math.hypot(v.x - mark.x, v.z - (mark.z - 2.1 - progress * 6.3)) >
            1.34
          ) {
            body.visible = shadow.visible = true;
            body.position.set(
              mark.x + progress * 1.23,
              0,
              mark.z - 2.1 - progress * 6.3,
            );
            shadow.position.set(body.position.x, 0.032, body.position.z);
            body.rotation.y = pi * (1 - clamp((elapsed - 4.47) * 2, 0, 1));
            body.scale.setScalar(1);
            actor.play(
              progress < 1 ? "Walk" : "Victory",
              progress < 1 ? 0.87 : 2.1,
            );
            actor.step(dt);
          }
        }
      }
      if (v.reveal) return;
      const distance = (p: { x: number; z: number }) =>
        Math.hypot(p.x - v.x, p.z - v.z);
      const seen = folk.map((f) => f.actor.body.visible);
      for (const m of v.marks
        .filter(
          (m) =>
            "UNLKY".includes(m.kind) &&
            distance(m) > 0.64 &&
            distance(m) < (tier >= 2 ? 12 : 19),
        )
        .sort((a, b) => distance(a) - distance(b))) {
        const id =
          m.kind === "Y"
            ? 4 + (m.z / tile > 18 ? 0 : m.z / tile > 11 ? 1 : 2)
            : "UNLK".indexOf(m.kind);
        const index = Number(
          (id === 2 || id === 4 || id === 6) === (g.outfit.hero === "boy"),
        );
        if (seen[index]) continue;
        seen[index] = true;
        const { actor, shadow, badge } = folk[index],
          a = actor.body;
        badge.material.color.setHex(
          [sea, ochre, wine, lapis, 0x7ebcff, 0xbc583e, 0xee6ca1][id],
        );
        a.visible = shadow.visible = true;
        a.position.set(m.x, 0, m.z);
        shadow.position.set(m.x, 0.024, m.z);
        a.rotation.y = Math.atan2(v.x - m.x, v.z - m.z);
        a.scale.setScalar([1.05, 1.08, 0.99, 1.12, 0.98, 1.13, 1][id]);
        actor.play(
          m.done && v.clock - v.change < 1.6
            ? "Victory"
            : g.puzzle || m.done
              ? "Idle"
              : "Look Around",
          2.71,
        );
        actor.step(dt);
      }
    },
  };
}
