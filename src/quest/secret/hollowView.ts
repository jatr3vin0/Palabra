import * as T from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { Actor, type Art } from "./load";
import { Night } from "./towerView";
import { painted, rng, glow, shade, pi, tau, clamp } from "./valley";
import { dawn } from "./hillView";
import { hollowPlan } from "./hollow";
import { tile } from "./vault";
import type { Game } from "./game";
const gold = 0xffbd55,
  cream = 0xfff3b8,
  lapis = 0x253769,
  teal = 0x177787,
  fire = 0xff8441,
  ice = 0x58f7ff,
  rose = 0xff70da;
const colours = [fire, ice, rose];
const signs = [-1, 1];
function beacon(
  b: Night,
  x: number,
  y: number,
  z: number,
  tint: number,
  h = 2,
) {
  b.post(x, y + h * 0.5, z, 0.05, 0.115, h, lapis, 6);
  b.post(x, y + h, z, 0.29, 0.14, 0.2, gold, 8);
  b.post(x, y + h + 0.37, z, 0.18, 0.22, 0.59, tint, 8, false);
  b.post(x, y + h + 0.72, z, 0.045, 0.31, 0.22, gold, 8);
  b.post(x, y + h + 0.37, z, 0.09, 0.11, 0.64, cream, 6, false);
}
function cap(b: Night, x: number, z: number, h: number, r: number, c: number) {
  b.post(x, h * 0.47 - 0.36, z, r * 0.146, r * 0.26, h + 0.6, 0x776da3, 7);
  b.post(x, h - 0.17 * r, z, r, r * 0.28, r * 0.28, 0xbd98ff, 10);
  b.post(x, h, z, r * 0.83, r, r * 0.18, 0xffc8ec, 10, false);
  b.post(x, h + r * 0.26, z, r * 0.48, r * 0.94, r * 0.48, c);
  b.post(x, h + 0.56 * r, z, r * 0.12, r * 0.48, r * 0.12, rose);
  for (let i = 0; i < 6; i++)
    b.post(
      x + r * 0.66 * Math.sin((i * tau) / 6),
      h + r * 0.34,
      z + r * 0.66 * Math.cos((i * tau) / 6),
      r * 0.085,
      r * 0.11,
      r * 0.153,
      0xffe3d9,
      6,
      false,
    );
}
function lily(b: Night, x: number, z: number, r: number) {
  b.post(x, -0.91, z, r * 1.2, r * 1.28, 0.08, 0x128882, 8);
  for (let i = 0; i < 6; i++)
    b.put(
      new T.OctahedronGeometry(1).scale(0.18 * r, 0.45 * r, r * 0.27),
      x + Math.sin((i * pi) / 3) * r * 0.4,
      -0.69,
      z + Math.cos((i * pi) / 3) * r * 0.4,
      rose,
      0,
      (i * pi) / 3,
      0.9,
    );
  b.post(x, -0.51, z, 0.1, 0.19, 0.29, 0xffed8b, 5, false);
}
function floorTile() {
  const r = rng(48);
  return painted(256, (c, w) => {
    c.fillStyle = "#2f394b";
    c.fillRect(0, 0, w, w);
    for (let y = 0; y < 4; y++)
      for (let x = 0; x < 4; x++) {
        const u = x * 64,
          v = y * 64;
        c.fillStyle = "#e9e0cb";
        c.fillRect(u + 1, v + 1, 62, 61);
        const n = 138 + Math.floor(r() * 28);
        c.fillStyle = "rgb(" + n + "," + (n + 12) + "," + (n + 27) + ")";
        c.fillRect(u + 2, v + 3, 61, 60);
        c.strokeStyle = "#fff6de49";
        c.strokeRect(u + 7, v + 8, 50, 48);
      }
    for (let i = 0; i < 3250; i++) {
      c.fillStyle = i % 2 ? "#1e1c3122" : "#fff9de23";
      c.fillRect(r() * w, r() * w, r() * 6, r() * 3);
    }
  });
}
function water() {
  return new T.Mesh(
    new T.PlaneGeometry(310, 310),
    new T.ShaderMaterial({
      uniforms: { t: { value: 0 } },
      vertexShader: `varying vec2 world;
 void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader: `varying vec2 world;uniform float t;
 void main(){vec2 q=world-cameraPosition.xz;float d=length(q);
 float a=sin(world.x*2.+world.y*.87+t)+sin(world.y*4.-t*1.27)+.45*sin(world.y*17.+t*2.+sin(world.x*7.));
 float gleam=pow(max(.0,1.-abs(q.x/max(1.,d)+.045*a)),12.);
 vec3 c=mix(vec3(.003,.027,.11),vec3(.006,.32,.53),.48+.19*a);
 c+=vec3(.63,.91,1.)*(.12+gleam)*smoothstep(1.28,2.35,a);
 gl_FragColor=vec4(mix(c,vec3(.025,.117,.255),smoothstep(32.,93.,d)),1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
}
export function hollowView(scene: T.Scene, soft: T.Texture, g: Game, art: Art) {
  const plan = hollowPlan(),
    r = rng(57),
    sky = dawn(art.night),
    town = new T.Group(),
    arena = new T.Group(),
    lake = water(),
    stone = floorTile();
  stone.wrapS = stone.wrapT = T.RepeatWrapping;
  sky.material.map!.offset.set(0, -0.647);
  const fog = new T.FogExp2(0x245792, 0.014);
  scene.fog = fog;
  lake.rotation.x = -pi / 2;
  scene.add(sky, town, arena, lake);
  const grid: { x: number; z: number; deck: T.Mesh; trim: T.Mesh }[] = [],
    gaps: { x: number; z: number; mesh: T.Mesh }[] = [];
  const stage = new Night(),
    frame = new Night();
  for (let i = -1; i <= 1; i++)
    for (let j = -5; j <= 5; j++)
      stage.block(i * tile, -0.35, j * tile, tile, 0.7, tile, 0xd7deff);
  for (const s of signs) {
    for (let j = -4; j <= 4; j++) {
      const x = s * 6.2,
        z = j * tile;
      beacon(frame, x, 0, z, j < 0 ? ice : gold, 2.4);
      if (j < 0) cap(frame, x * 2, z, 4 + r() * 7, 1 + r() * 2, 0x7d42d9);
      else lily(frame, x * 1.36, z, 1 + r());
    }
    frame.post(s * 4.8, 4.2, -13, 0.48, 0.74, 9, lapis);
    frame.post(s * 4.8, 8.66, -13, 0.18, 0.96, 1.8, gold);
  }
  for (const rad of [5.4, 5.58])
    frame.put(
      new T.RingGeometry(rad, rad + 0.058, 54),
      0,
      0.015,
      -3,
      0xffc071,
      0,
      0,
      -pi / 2,
      false,
    );
  arena.add(stage.mesh(stone), frame.mesh());
  for (let iz = 0; iz < 25; iz += 6)
    for (let ix = 0; ix < 21; ix += 6) {
      const a = new Night(),
        b = new Night();
      for (let j = iz; j < iz + 6; j++)
        for (let i = ix; i < ix + 6; i++) {
          const k = plan[j]?.[i],
            x = i * tile,
            z = j * tile;
          if (!k) continue;
          if (k === "#") {
            if (r() < 0.15) lily(b, x, z, 1 + r());
            if ((j < 12 || i === 0 || i === 20) && r() < 0.21)
              cap(b, x, z, 2 + r() * 6, 1.6 + r(), j > 11 ? fire : 0xad41df);
            else if (j >= 12 && r() < 0.13) {
              for (let l = 0; l < 3; l++)
                b.put(
                  new T.OctahedronGeometry(1).scale(0.82, 1 + r() * 3, 0.93),
                  x + r() * 1.4,
                  0.35,
                  z + r(),
                  i < 10 ? 0xe57860 : 0x56c3ef,
                  0.3 - r() * 0.69,
                );
            }
            continue;
          }
          if (k === "+") {
            const d = new Night();
            d.block(x, -0.29, z, tile, 0.55, tile, 0x208679);
            d.post(x, -0.064, z, tile * 0.49, tile * 0.46, 0.132, 0x52c3a7, 12);
            d.put(
              new T.RingGeometry(0.45, 0.53, 6),
              x,
              0.02,
              z,
              cream,
              0,
              0,
              -pi / 2,
              false,
            );
            for (const s of signs)
              d.put(
                new T.OctahedronGeometry(0.15),
                x + 1.7 * s,
                0.04,
                z + 1.7 * s,
                rose,
                0,
                0,
                0,
                false,
              );
            const mesh = d.mesh();
            town.add(mesh);
            gaps.push({ mesh, x, z });
            continue;
          }
          if (k === "~" || k === ":") {
            const d = new Night();
            for (let n = -3; n <= 3; n++)
              d.block(
                x,
                -0.16,
                z + (n * tile) / 7,
                tile,
                0.32,
                tile / 7 - 0.035,
                gold,
              );
            const mesh = d.mesh();
            town.add(mesh);
            gaps.push({ mesh, x, z });
            continue;
          }
          const shade =
            j < 12 ? 0xddbafa : i < 8 ? 0xffdea2 : i > 12 ? 0x96fffc : 0xcddeff;
          a.block(x, -0.67, z, tile, 1.34, tile, shade);
          for (const [sx, sz] of [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
          ]) {
            if (plan[j + sz]?.[i + sx] !== "#") continue;
            const u = x + sx * 2.15,
              w = z + sz * 2.15;
            b.block(
              u,
              0.07,
              w,
              sx ? 0.24 : tile,
              0.24,
              sz ? 0.24 : tile,
              lapis,
            );
            b.block(
              u,
              0.206,
              w,
              sx ? 0.21 : tile,
              0.053,
              sz ? 0.21 : tile,
              gold,
            );
            b.block(
              x + sx * 1.89,
              0.012,
              z + sz * 1.89,
              sx ? 0.058 : tile,
              0.024,
              sz ? 0.058 : tile,
              j < 12 ? rose : i < 8 ? gold : ice,
              0,
              0,
              false,
            );
            if ((i + j) % 3 === 0)
              beacon(b, u, 0, w, j < 12 ? rose : i < 8 ? gold : ice, 1.24);
          }
          if (k === "J") {
            for (const s of signs)
              b.post(x + s * 0.92, 0.61, z, 0.27, 0.47, 1.48, lapis, 6);
          }
          if (k === "S" || (k === "." && (i + j) % 5 === 1))
            b.put(
              new T.RingGeometry(0.56, 0.64, 4),
              x,
              0.018,
              z,
              gold,
              0,
              0,
              -pi / 2,
              false,
            );
        }
      if (!a.colors.length && !b.colors.length) continue;
      const deck = a.mesh(stone),
        trim = b.mesh();
      town.add(deck, trim);
      grid.push({ x: (ix + 2.5) * tile, z: (iz + 2.5) * tile, deck, trim });
    }

  // Inlaid compass rose at the fork. The pendants repeat the three colors
  // here and at the instruments, so discovery doesn't need a trail of arrows.
  const hall = new Night(),
    cx = 10 * tile,
    cz = 17 * tile;
  const annulus = (
    r: number,
    w: number,
    y: number,
    c: number,
    segments = 48,
  ) => {
    hall.put(
      new T.RingGeometry(r, r + w, segments),
      cx,
      y,
      cz,
      c,
      0,
      0,
      -pi / 2,
      false,
    );
  };
  annulus(0, 4.96, 0.014, 0x26335e);
  annulus(4.86, 0.18, 0.025, gold);
  annulus(4.37, 0.055, 0.026, cream);
  annulus(2.14, 0.39, 0.026, teal);
  annulus(1.7, 0.06, 0.03, ice);
  for (let i = 0; i < 16; i++) {
    const theta = (tau * i) / 16,
      short = i % 2;
    hall.put(
      new T.OctahedronGeometry(1).scale(
        short ? 0.27 : 0.48,
        0.022,
        short ? 1.1 : 2.05,
      ),
      cx + 2.16 * Math.sin(theta),
      0.056,
      cz + 2.16 * Math.cos(theta),
      short ? 0x8a70bf : gold,
      0,
      theta,
      0,
      false,
    );
    hall.put(
      new T.RingGeometry(0.08, 0.17, 4),
      cx + 4.65 * Math.sin(theta),
      0.03,
      cz + 4.65 * Math.cos(theta),
      cream,
      0,
      theta,
      -pi / 2,
      false,
    );
  }
  for (const side of signs) {
    hall.block(cx + side * 1.31, 0.021, cz + 10.46, 0.44, 0.032, 10.8, teal);
    hall.block(cx + side * 1.02, 0.019, cz + 10.46, 0.07, 0.03, 10.8, gold);
    for (let i = 0; i < 5; i++)
      hall.put(
        new T.RingGeometry(0.125, 0.23, 4),
        cx + side * 1.31,
        0.04,
        cz + 6.4 + 2.01 * i,
        cream,
        0,
        0,
        -pi / 2,
        false,
      );
  }
  for (const [n, q] of [
    [0, 1],
    [1, -1],
    [2, 0],
  ]) {
    const u = cx - q * 7.4,
      w = cz - (q ? 0 : 7.4);
    const sign = colours[n];
    for (const s of signs) {
      const x = u + (q ? 0 : s * 4.28),
        z = w + (q ? s * 4.28 : 0);
      hall.post(x, 2.67, z, 0.21, 0.45, 5.43, lapis);
      for (const y of [0.51, 3.61, 4.8, 5.4])
        hall.post(x, y, z, 0.49, 0.49, 0.14, gold, 8);
      hall.post(x, 5.88, z, 0.08, 0.51, 0.96, sign, 8, false);
      hall.post(x, 3.98, z, 0.23, 0.3, 0.43, cream, 8, false);
      for (let i = 0; i < 4; i++) {
        const delta = s * (0.52 + i * 1.06),
          y = 4.36 + delta * delta * 0.054;
        const a = u + (q ? 0 : delta),
          b = w + (q ? delta : 0);
        hall.block(
          a,
          y,
          b,
          q ? 0.05 : 1.18,
          0.058,
          q ? 1.18 : 0.05,
          gold,
          q ? 0 : delta * 0.109,
        );
        const h = 0.62 + (i % 2) * 0.4;
        hall.post(a, y - h * 0.5, b, 0.043, 0.043, h, gold, 5);
        hall.post(a, y - h, b, 0.21, 0.31, 0.46, sign, 8, false);
        hall.post(a, y - h - 0.35, b, 0.31, 0.09, 0.24, cream, 8, false);
        hall.post(a, y - h - 0.65, b, 0.053, 0.026, 0.52, sign, 5);
      }
    }
    if (q)
      for (const s of signs) {
        const x = cx + q * 5.82,
          z = cz + 5.78 * s;
        cap(hall, x, z, 3.68, 1.94, q < 0 ? 0xb8425a : 0x7454ef);
        cap(hall, x - q * 1.53, z - 0.81, 1.72, 0.82, 0xed5ab3);
      }
  }
  const crossing = hall.mesh();
  town.add(crossing);
  const altars = [
    [3, 17],
    [17, 17],
    [10, 9],
  ].map(([i, j], id) => {
    const x = i * tile,
      z = j * tile,
      color = colours[id];
    const shrine = new Night(),
      gear = new Night(),
      fireflies = new Night();
    const height = id === 0 ? 5.24 : id === 1 ? 3.9 : 4.6;
    // The arch feet sit off the walking line. Only light hangs over a path.
    for (const s of signs) {
      const u = 4.7 * s;
      shrine.post(u, 3.44, -3, 0.32, 0.62, 7.2, id === 0 ? 0xb14229 : teal, 8);
      for (const y of [0.3, 1, 5.7, 6.9])
        shrine.post(u, y, -3, 0.69, 0.69, 0.23, gold, 8);
      if (id === 2) {
        cap(shrine, u, -3, 7.7, 2.03, 0xb9258a);
        cap(shrine, u * 1.6, -4.5, 5, 1.8, 0x803ce3);
      } else beacon(shrine, u, 7, -3, color, 1);
      for (let l = 1; l <= 5; l++) {
        const a = l * s * 1.7,
          y = 8 + Math.sin(l * 0.87) * 1.4;
        shrine.post(a, y, -3, 0.036, 0.036, 3, gold, 5);
        shrine.post(a, y - 1.45, -3, 0.29, 0.39, 0.8, color, 8, false);
        for (const k of signs)
          shrine.post(a, y - 1.45 + k * 0.42, -3, 0.28, 0.34, 0.099, gold, 8);
      }
    }
    shrine.block(0, 7.15, -3, 10, 0.62, 1.35, lapis);
    shrine.block(0, 6.85, -3, 10.4, 0.094, 1.47, gold);
    if (id === 0) {
      for (let j = 0; j < 3; j++) {
        const h = 7.64 + j * 1.67,
          r = 6.56 - j * 1.25;
        shrine.post(0, h, -3, r * 0.51, r, 1.47, 0x18466c, 8);
        shrine.post(0, h - 0.72, -3, r, r + 0.2, 0.14, gold, 8);
        shrine.post(0, h + 1, -3, r * 0.39, r * 0.39, 1, color, 8, false);
      }
      shrine.post(0, 13.5, -3, 0, 2, 3.2, lapis, 8);
      gear.post(0, -0.97, 0, 1.18, 1.46, 2.08, 0xdc872f, 24);
      gear.post(0, 0.05, 0, 0.74, 1.21, 0.54, gold, 24);
      gear.post(0, -2.09, 0, 1.51, 1.75, 0.44, gold, 24);
      gear.put(new T.IcosahedronGeometry(0.4), 0, -2.45, 0, cream);
      for (const y of [-0.4, -0.65, -1.64])
        gear.post(0, y, 0, 1.32 - y * 0.13, 1.35 - y * 0.13, 0.09, cream, 24);
    } else if (id === 1) {
      for (const s of signs) {
        gear.put(
          new T.TorusGeometry(3.24, 0.25, 6, 36),
          0,
          0,
          s * 0.6,
          0xb65c30,
        );
        gear.put(
          new T.TorusGeometry(3.27, 0.069, 6, 36),
          0,
          0,
          s * 0.85,
          cream,
        );
      }
      for (let k = 0; k < 14; k++) {
        const a = (tau * k) / 14;
        gear.block(
          Math.cos(a) * 1.6,
          Math.sin(a) * 1.6,
          0,
          3.1,
          0.21,
          0.25,
          gold,
          a,
        );
        gear.block(
          Math.cos(a) * 3.2,
          Math.sin(a) * 3.2,
          0,
          0.63,
          0.19,
          1.7,
          teal,
          a,
        );
        gear.put(
          new T.OctahedronGeometry(0.17),
          Math.cos(a) * 3.2,
          Math.sin(a) * 3.2,
          0.93,
          ice,
          0,
          0,
          0,
          false,
        );
      }
      for (let k = 0; k < 2; k++)
        gear.put(
          new T.CylinderGeometry(0.79 - k * 0.36, 0.79 - k * 0.36, 0.43, 12),
          0,
          0,
          0.55 + k * 0.4,
          k ? ice : gold,
          0,
          0,
          pi / 2,
        );
    } else {
      for (let k = 0; k < 10; k++) {
        const a = (tau * k) / 10;
        gear.put(
          new T.OctahedronGeometry(1).scale(k % 2 ? 1.27 : 1.89, 0.63, 0.49),
          Math.cos(a) * 1.91,
          Math.sin(a) * 1.91,
          0,
          k % 2 ? 0x8736ef : rose,
          a,
        );
      }
      gear.put(new T.IcosahedronGeometry(0.96, 1), 0, 0, 0, cream);
    }
    for (let k = 0; k < 4; k++)
      fireflies.put(
        new T.OctahedronGeometry(0.24),
        0.54 * (k - 1.5),
        0,
        0,
        color,
        0,
        0,
        0,
        false,
      );
    const root = new T.Group(),
      rotor = gear.mesh(),
      lantern = glow(soft, color, 9, 9, 0.44);
    root.position.set(x, 0, z);
    town.add(root);
    root.add(shrine.mesh(), rotor, lantern);
    rotor.position.set(0, height, -2.96);
    lantern.position.set(0, 4.1, -1.86);
    const lights = Array.from({ length: 4 }, (_, k) => {
      const b = new Night();
      b.put(new T.OctahedronGeometry(0.28), 0, 0, 0, cream, 0, 0, 0, false);
      const m = b.mesh();
      m.position.set(0.8 * (k - 1.5), 2.45, 0);
      root.add(m);
      return m;
    });
    const base = fireflies.mesh();
    base.position.y = 2.45;
    root.add(base);
    return { x, z, root, rotor, lantern, lights };
  });
  const falls = painted(64, (c, w) => {
    c.fillStyle = "#2aaed9";
    c.fillRect(0, 0, w, w);
    for (let i = 0; i < 90; i++) {
      c.fillStyle = i % 2 ? "#e1feff4a" : "#76ffff92";
      c.fillRect(w * r(), w * r(), 1 + r() * 3, 2 + r() * 16);
    }
  });
  falls.wrapS = falls.wrapT = T.RepeatWrapping;
  const waterwall = new Night();
  for (const s of signs)
    waterwall.block(
      17 * tile + s * 3.7,
      3,
      17 * tile - 3.93,
      1.54,
      8,
      0.2,
      0xffffff,
      0,
      0,
      false,
    );
  const curtain = waterwall.mesh(falls);
  town.add(curtain);
  const charms: T.Mesh[] = [];
  for (let j = 0; j < plan.length; j++)
    for (let i = 0; i < plan[j].length; i++) {
      const k = plan[j][i];
      if (!"JZ".includes(k)) continue;
      const b = new Night();
      if (k === "J") {
        b.block(0, 0.87, 0, 1.82, 1.74, 0.34, 0x505e82);
        for (let n = 0; n < 4; n++)
          b.block(
            0,
            n * 0.42 + 0.27,
            0,
            0.115,
            0.57,
            0.41,
            gold,
            n % 2 ? 0.64 : -0.64,
            0,
            false,
          );
      } else {
        b.post(0, 0.63, 0, 0.19, 0.38, 1.27, lapis, 8);
        b.post(0, 1.19, 0, 0.4, 0.34, 0.26, gold, 8);
        b.put(
          new T.OctahedronGeometry(0.41).scale(0.77, 1.57, 0.77),
          0,
          1.93,
          0,
          0xffad44,
          0,
          0,
          0,
          false,
        );
      }
      const m = b.mesh();
      m.position.set(i * tile, 0, j * tile);
      charms.push(m);
      town.add(m);
    }
  const folk = [art.player, art.guest!].map((src) => {
    const actor = new Actor({ ...src, scene: clone(src.scene) as T.Group }),
      shadow = shade(1.7, 1);
    actor.body.traverse((o) => {
      if (o.userData.piece) o.visible = false;
    });
    const badge = glow(soft, cream, 1.6, 1.6, 0.58);
    scene.add(actor.body, shadow, badge);
    return { actor, shadow, badge };
  });
  const dots = new T.InstancedMesh(
    new T.OctahedronGeometry(0.047),
    new T.MeshBasicMaterial({ color: 0xffec91, fog: false }),
    86,
  );
  dots.frustumCulled = false;
  scene.add(dots);
  const loc = new T.Matrix4();
  let last = 0;
  return {
    dispose() {
      dots.dispose();
    },
    step(t: number, c: T.Camera, tier: number, _body: T.Group) {
      const v = g.hollow,
        dt = clamp(t - last, 0, 0.07);
      last = t;
      sky.position.copy(c.position);
      arena.visible = !v;
      town.visible = !!v;
      const rage = g.battle && g.dragon <= 50;
      fog.color.setHex(rage ? 0x623360 : 0x345994);
      fog.density = tier >= 3 ? 0.021 : 0.012;
      sky.material.color.setHex(
        rage ? 0xff7f9d : g.battle ? 0xa6c5ff : 0xffffff,
      );
      lake.position.set(c.position.x, -0.97, c.position.z);
      lake.material.uniforms.t.value = t;
      dots.count = [86, 62, 32, 14, 6][tier] ?? 6;
      for (let i = 0; i < dots.count; i++) {
        const a = i * 1.46 + t * 0.12;
        loc.makeTranslation(
          c.position.x + Math.cos(a) * (3 + (i % 12)),
          1.6 + 2.3 * Math.sin(t + i * 7) + (i % 5),
          c.position.z + Math.sin(a) * (3 + (i % 12)),
        );
        dots.setMatrixAt(i, loc);
      }
      dots.instanceMatrix.needsUpdate = true;
      for (const f of folk)
        f.actor.body.visible = f.shadow.visible = f.badge.visible = false;
      if (!v) return;
      town.scale.x = v.flip ? -1 : 1;
      town.position.x = v.flip ? 20 * tile : 0;
      const mirror = (x: number) => (v.flip ? 20 * tile - x : x);
      const x = mirror(v.x),
        z = v.z;
      crossing.visible = Math.hypot(x - cx, z - cz) < 46;
      const limit = [92, 74, 58, 45, 37][tier] ?? 37;
      for (const item of grid) {
        const d = Math.hypot(x - item.x, z - item.z);
        item.deck.visible = d < limit + 15;
        item.trim.visible = d < limit;
      }
      for (const gap of gaps) gap.mesh.visible = v.floor(mirror(gap.x), gap.z);
      for (const m of charms) {
        const at = m.position;
        m.visible =
          Math.hypot(at.x - x, at.z - z) < limit * 0.58 &&
          !v.marks.find((a) => a.index === v.index(mirror(at.x), at.z))?.done;
        m.rotation.y = Math.atan2(x - at.x, z - at.z);
      }
      falls.offset.y = t * 0.91;
      curtain.visible = v.lights[1] > 0;
      altars.forEach(({ root, rotor, lights, lantern }, i) => {
        const landmarkReach = Math.max(52, limit + 12);
        root.visible =
          Math.hypot(x - root.position.x, z - root.position.z) < landmarkReach;
        const n = v.lights[i];
        lantern.material.opacity = 0.26 + n * 0.123 + 0.08 * Math.sin(t * 3);
        if (i === 0)
          rotor.rotation.z = Math.sin(t * (n ? 4 : 1)) * (n ? 0.33 : 0.09);
        else if (i === 1) rotor.rotation.z -= dt * (0.068 + n * 0.25);
        else {
          rotor.scale.setScalar(0.58 + 0.118 * n);
          rotor.rotation.z = t * 0.18;
        }
        for (let j = 0; j < 4; j++) lights[j].visible = j < n;
      });
      if (v.device || v.foe || g.puzzle) return;
      const actors = v.marks
        .filter(
          (m) =>
            !m.done &&
            "Yefabc".includes(m.kind) &&
            Math.hypot(m.x - v.x, m.z - v.z) < (tier > 2 ? 10 : 17),
        )
        .sort(
          (a, b) =>
            Math.hypot(a.x - v.x, a.z - v.z) - Math.hypot(b.x - v.x, b.z - v.z),
        );
      const woman = (m: (typeof actors)[number]) => m.kind === "a" ||
        (m.kind === "Y" && (m.z / tile >= 19 || m.z / tile < 12));
      for (let i = 0; i < folk.length; i++) {
        const { actor, shadow, badge } = folk[i],
          body = actor.body;
        const female = (g.outfit.hero === "girl") === (i === 0);
        const m = actors.find(m => woman(m) === female),
          walk = !m && !female && v.companion && tier < 3;
        if (!walk && !m) continue;
        const u = walk
          ? v.x + Math.cos(v.yaw) * 1.62 + Math.sin(v.yaw) * 1.54
          : m!.x;
        const w = walk
          ? v.z - Math.sin(v.yaw) * 1.62 + Math.cos(v.yaw) * 1.54
          : m!.z;
        if (!v.floor(u, w) || Math.hypot(u - v.x, w - v.z) < 0.84) continue;
        body.visible = shadow.visible = badge.visible = true;
        body.position.set(u, 0, w);
        shadow.position.set(u, 0.025, w);
        body.rotation.y = walk ? v.yaw + pi : Math.atan2(v.x - u, v.z - w);
        badge.position.set(u, 2.26 + 0.14 * Math.sin(t * 3), w);
        actor.play(
          walk && g.walk ? "Walk" : v.close === m ? "Victory" : "Idle",
          walk ? 0.78 : 2.78,
        );
        actor.step(dt);
      }
    },
  };
}
