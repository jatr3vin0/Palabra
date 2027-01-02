import {duskBat} from "./cityDuel"
import {trailView} from "./landmarks"
import {Frontier} from "./front"
import {culvert} from "./culvert"
import {frontierView} from "./frontView"
import {cityView} from "./cityView"
import {sites} from "./city"
import { relief } from "./relief";
import { windows } from "./glass";
import { grotto } from "./grotto";
import {enemyMotion,riverBeasts} from "./beasts";
import * as T from "three";
import { type Art, Actor } from "./load";
import type { Game } from "./game";
import { crate } from "./props";
import { breakable, tile, type Vault, type Mark } from "./vault";
import { Batch, clamp, glow, painted, pi, rng, shade, tau } from "./valley";

// Select one patrol before updating a skeleton. A nearer candidate
// replaces the previous one without doing extra animation work.
export function scoutAhead(g:Game,v:Vault,tier:number){
  if(g.phase!=="vault"||v.foe||g.company.open||g.harbor?.reveal||g.fair?.trial||g.fair?.flight||g.field?.open)return;
  // Keep the long sightline on the lava bridges. On compact early
  // maps there is little value in a skeleton farther than three tiles.
  const horizon=g.harbor?.pass||g.level>=4?18:14;
  let nearest=tier>=2?12:horizon, choice:Mark|undefined;
  for(const m of v.marks){
    if(m.done||!"XBMG".includes(m.kind))continue;
    const d=Math.hypot(m.x-v.x,m.z-v.z);
    if(d>=nearest||!v.visible(m))continue;
    nearest=d;
    choice=m;
  }
  return choice;
}
const brass = 0xd9933a,
  gold = 0xffcf66;
// A solid enamel heart on each breakable, distinct from the vocabulary seals.
function supply(root: T.Group, trim: Batch, pot: boolean, harvest:boolean) {
  const ground = shade(2.14, 1.85);
  ground.position.y = 0.032;
  root.add(ground);
  if (pot) {
    const shape = [
      [0.31, 0],
      [0.34, 0.09],
      [0.3, 0.14],
      [0.46, 0.39],
      [0.53, 0.62],
      [0.51, 0.78],
      [0.45, 0.91],
      [0.27, 1.05],
      [0.26, 1.16],
      [0.34, 1.21],
      [0.34, 1.29],
      [0.25, 1.29],
      [0.22, 1.14],
      [0.2, 1.05],
    ];
    const glaze = new T.Mesh(
      new T.LatheGeometry(
        shape.map(([x, y]) => new T.Vector2(x, y)),
        24,
      ),
      new T.MeshPhongMaterial({ color: 0x14b8b8, emissive: 0x032e39, specular: 0xc6ffff, shininess: 32 }),
    );
    root.add(glaze);
    trim.post(0, 1.08, 0, 0.23, 0.23, 0.03, 0x1b1320, 20, false);
    for (const [y, r, width] of [
      [0.08, 0.33, 0.046],
      [0.34, 0.442, 0.019],
      [0.91, 0.451, 0.028],
      [0.97, 0.383, 0.018],
      [1.15, 0.27, 0.03],
      [1.26, 0.337, 0.045],
    ]) {
      trim.put(new T.TorusGeometry(r, width, 5, 24), 0, y, 0, gold, 0, 0, pi / 2);
    }
    for (const s of [-1, 1])
      trim.put(new T.TorusGeometry(0.18, 0.043, 6, 16), s * 0.43, 1, 0, brass, s * 0.21);
  } else {
    root.add(crate("",harvest));
  }
  const heart = new T.Shape();
  heart.moveTo(0, -0.235);
  heart.bezierCurveTo(-0.46, 0.06, -0.17, 0.34, 0, 0.153);
  heart.bezierCurveTo(0.17, 0.34, 0.46, 0.06, 0, -0.235);
  const z = pot ? 0.536 : 0.676;
  for (const [size, offset, color] of [
    [1.24, -0.048, 0x692332],
    [1.15, 0, 0xffdf86],
    [0.91, 0.04, 0xfe2443],
  ]) {
    const plate = new T.ExtrudeGeometry(heart, {
      depth: 0.044,
      bevelThickness: 0.011,
      bevelSize: 0.011,
      bevelSegments: 1,
      curveSegments: 7,
    });
    trim.put(plate.scale(size, size, 1), 0, 0.64, z + offset, color, 0, 0, 0, false);
  }
  trim.put(new T.SphereGeometry(0.042, 7, 5), -0.112, 0.764, z + 0.095, 0xffeee1, 0, 0, 0, false);
}
// Light alone washes out over falling water. The lamp has a curved,
// opaque amber flame in the bowl, with a pale center and a warm halo.
function lampFire() {
  const body = new Batch();
  for (const [size, z, tint, lean] of [
    [1, 0, 0xed5214, 1],
    [0.76, 0.095, 0xffb51c, -1],
    [0.49, 0.168, 0xfff7a2, 1],
  ]) {
    const profile = [[0.10, 0], [0.245, 0.10], [0.278, 0.23], [0.22, 0.36],
      [0.14, 0.47], [0.088, 0.58], [0.038, 0.68], [0, 0.76]];
    const shape = new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 10);
    const vertices = shape.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const y = vertices.getY(i);
      const bend = lean * y * Math.sin(y * 9) * 0.17;
      vertices.setX(i, vertices.getX(i) + bend);
    }
    shape.scale(size, size, size * 0.78);
    body.put(shape, 0, 0, z, tint, 0, 0, 0, false);
  }
  const fire = body.mesh();
  fire.position.y = 1.73;
  return fire;
}

export function token(m: Mark, soft: T.Texture, harvest=false) {
  const root = new T.Group(),
    wood = new Batch(),
    metal = new Batch();
  const k = m.kind,
    red = k === "R";
  if (breakable(m)) {
    supply(root, metal, k === "V",harvest);
    root.rotation.y = Math.atan2(Math.round(m.x / tile) * tile - m.x, Math.round(m.z / tile) * tile - m.z);
    // Aim the entrance seals down the approach, away from the wall.
    if (Math.abs(m.z / tile - Math.round(m.z / tile)) > 0.34)
      root.rotation.y = -Math.sign(m.x / tile - Math.round(m.x / tile)) * 0.23;
    if (Math.abs(m.x / tile - Math.round(m.x / tile)) > 0.34)
      root.rotation.y = Math.sign(m.x / tile - Math.round(m.x / tile)) * (pi / 2 + 0.23);
  } else if (k === "K" || red) {
    metal.put(new T.TorusGeometry(0.27, 0.077, 7, 28), 0, 0.46, 0, gold, 0, 0, 0, false);
    metal.post(0, -0.16, 0, 0.072, 0.068, 0.82, brass, 8, false);
    for (const y of [-0.24, -0.51]) metal.block(0.113, y, 0, 0.32, 0.115, 0.13, gold, 0, 0, false);
    const color = red ? 0xff3447 : 0x37ecff;
    metal.put(new T.OctahedronGeometry(0.154), 0, 0.46, 0, color, 0, 0, 0, false);
    root.add(glow(soft, color, 2.38, 2.8, 0.91));
  } else if (k === "C" || k === "U") {
    wood.block(0, 0.4, 0, 1.42, 0.8, 0.89, 0x673018);
    for (let i = 0; i < 6; i++)
      wood.block(0, 0.1 + i * 0.128, 0.461, 1.39, 0.108, 0.064, i % 2 ? 0x995123 : 0x86411d);
    for (let i = 0; i < 11; i++) {
      const a = ((i + 0.5) * pi) / 11;
      wood.put(
        new T.BoxGeometry(1.44, 0.115, 0.154),
        0,
        0.76 + Math.sin(a) * 0.439,
        Math.cos(a) * 0.439,
        0x96421c,
        0,
        0,
        pi / 2 - a,
      );
      for (const side of [-1, 1])
        metal.put(
          new T.BoxGeometry(0.133, 0.141, 0.161),
          side * 0.48,
          0.76 + Math.sin(a) * 0.46,
          Math.cos(a) * 0.46,
          gold,
          0,
          0,
          pi / 2 - a,
          false,
        );
    }
    for (const side of [-1, 1]) metal.block(0.48 * side, 0.45, 0.49, 0.136, 0.86, 0.06, brass, 0, 0, false);
    for (const y of [0.12, 0.74]) metal.block(0, y, 0.511, 1.45, 0.081, 0.035, gold, 0, 0, false);
    metal.block(0, 0.69, 0.566, 0.26, 0.26, 0.085, gold, pi / 4, 0, false);
    metal.block(0, 0.68, 0.626, 0.097, 0.097, 0.039, 0x112139, pi / 4, 0, false);
    if (k === "U") {
      metal.block(0, 0.69, 0.649, 0.22, 0.22, 0.06, 0x43fff7, pi / 4, 0, false);
      for (const side of [-1, 1])
        for (const y of [0.26, 0.56, 0.9])
          metal.put(new T.OctahedronGeometry(0.054), side * 0.48, y, 0.536, gold, 0, 0, 0, false);
      const jewel = glow(soft, 0x30eaff, 1.35);
      jewel.position.set(0, 0.68, 0.7);
      root.add(jewel);
    }
    const flare = glow(soft, gold, 1.47, 0.9);
    flare.position.y = 0.93;
    root.add(flare);
  } else if (k === "T" || k === "F") {
    const trap = k === "F";
    const tint = trap ? 0xff3817 : 0x41f4ff;
    if (trap) {
      // A black iron grate and a jagged rim separate the hazard from the brass lamps.
      metal.post(0, 0.18, 0, 0.57, 0.7, 0.36, 0x302636, 8);
      metal.post(0, 0.93, 0, 0.44, 0.44, 1.16, 0xff4b12, 8, false);
      for (const y of [0.39, 1.36, 1.57]) {
        metal.post(0, y, 0, 0.62, 0.6, 0.17, 0x352635, 8);
        metal.post(0, y, 0, 0.63, 0.63, 0.042, tint, 8, false);
      }
      for (let i = 0; i < 8; i++) {
        const a = (tau * i) / 8;
        const x = Math.sin(a), z = Math.cos(a);
        metal.post(0.47 * x, 0.86, 0.47 * z, 0.145, 0.15, 0.94, 0x452c35, 5);
        metal.post(0.52 * x, 1.88, 0.52 * z, 0, 0.16, 0.6, 0x2f2031, 5);
      }
    } else {
      for (let i = 0; i < 7; i++)
        wood.post(0, 0.11 + i * 0.207, 0, 0.5 - i * 0.045, 0.54 - i * 0.045, 0.213, 0x9a785e, 8);
      for (const y of [0.25, 0.9, 1.39])
        metal.post(0, y, 0, 0.49 - y * 0.142, 0.53 - y * 0.142, 0.09, brass, 8, false);
      metal.post(0, 1.57, 0, 0.5, 0.26, 0.26, brass, 8, false);
      metal.post(0, 1.71, 0, 0.54, 0.51, 0.075, gold, 8, false);
      for (let i = 0; i < 6; i++) {
        const a = (tau * i) / 6;
        metal.put(
          new T.OctahedronGeometry(0.093),
          0.33 * Math.sin(a),
          1.36,
          0.33 * Math.cos(a),
          tint,
          0,
          0,
          0,
          false,
        );
      }
    }
    const flame = trap ? glow(soft, tint, 1.94, 3.35) : glow(soft, 0xff9a2a, 2.1, 2.25, 0.68);
    flame.position.y = 2;
    flame.name = "flame";
    root.add(flame);
    const core = trap ? glow(soft, 0xfff4ab, 0.82, 1.72) : lampFire();
    if (trap) core.position.y = 1.92;
    core.name = "flameCore";
    root.add(core);
  } else if (k === "D") {
    for (let i = -6; i <= 6; i++) {
      const h = 2.88 + Math.sqrt(2.03 ** 2 - (i * 0.306) ** 2);
      wood.block(i * 0.306, h * 0.5, 0, 0.302, h, 0.22, 0x472a22);
      if (i % 3 === 0) metal.block(i * 0.306, h * 0.5, 0.14, 0.062, h, 0.12, 0x593a23, 0, 0, false);
    }
    for (const y of [0.3, 1.41, 3.1]) metal.block(0, y, 0.17, 4, 0.152, 0.05, brass, 0, 0, false);
    for (const r of [0.65, 0.78])
      metal.put(new T.TorusGeometry(r, 0.059, 5, 28), 0, 2.23, 0.2, gold, 0, 0, 0, false);
    metal.block(0, 2.25, 0.24, 0.68, 0.68, 0.12, 0x16364e, pi / 4, 0, false);
    metal.block(0, 2.25, 0.31, 0.35, 0.35, 0.08, 0x73ecff, pi / 4, 0, false);
  } else {
    wood.post(0, 0.5, 0, 0.44, 0.65, 1, 0x7a6364, 8);
    for (const y of [0.22, 0.91]) metal.post(0, y, 0, 0.58, 0.6, 0.08, brass, 8, false);
    const mat = new T.MeshBasicMaterial({
      map: painted(256, (c) => {
        c.fillStyle = "#082341";
        c.fillRect(0, 0, 256, 256);
        c.strokeStyle = "#ffd676";
        c.lineWidth = 13;
        c.strokeRect(8, 8, 240, 240);
        c.strokeStyle = "#d67d2a";
        c.lineWidth = 3;
        c.strokeRect(21, 21, 214, 214);
        c.fillStyle = "#ffda80";
        c.font = "bold 186px Georgia";
        c.textAlign = "center";
        c.fillText(k, 128, 192);
      }),
    });
    const sign = new T.Mesh(new T.BoxGeometry(1.13, 1.13, 0.15), mat);
    sign.position.y = 1.59;
    root.add(sign);
  }
  if (wood.p.length) root.add(wood.mesh());
  if (metal.p.length) root.add(metal.mesh());
  root.position.set(m.x, 0, m.z);
  return root;
}
function stoneHall(v: Vault, art: Art, soft: T.Texture, group: T.Group, sconces: T.Sprite[]) {
  const w = tile * 0.5,
    stone = new Batch(),
    ornament = new Batch(),
    rand = rng(v.level * 6467);
  const glass = v.level === 3 ? windows() : undefined;
  const walls = [0xb19486, 0xb49e81, 0xb39a87, 0xab9b95, 0xa98a78];
  const ceilingY = 5.58;
  const color = [0x18469f, 0x115d70, 0x612683][v.level - 1];
  const enamel = [0x246ec7, 0x139380, 0x923169][v.level - 1];
  const inlay = [0x8ddcff, 0x80ffe8, 0xffc0d2][v.level - 1];
  const ambient = [
    new T.Vector3(0.11, 0.25, 0.42),
    new T.Vector3(0.075, 0.34, 0.28),
    new T.Vector3(0.32, 0.14, 0.36),
  ][v.level - 1];
  // A single set of floor tiles with the baked light of the wall sconces.
  const floor = new Batch();
  const sections: { x: number; z: number; first: number; last: number }[] = [];

  for (let j = 0; j < v.map.length; j++)
    for (let i = 0; i < v.width; i++) {
      const x = i * tile,
        z = j * tile;
      if (!v.floor(x, z)) continue;
      floor.put(new T.PlaneGeometry(tile + 0.01, tile + 0.01, 4, 4), x, 0, z, 0xffffff, 0, 0, -pi / 2, false);
      // The mosaic is fixed in the floor, so a solved station remains an
      // identifiable landmark on the way back through a fork.
      if ("KRT123CDU".includes(v.map[j][i])) {
        for (const [r, tint] of [
          [1.63, brass],
          [1.56, 0x112547],
          [1.4, enamel],
          [1.33, 0x0e1935],
          [0.87, brass],
          [0.82, color],
        ]) {
          ornament.put(
            new T.CircleGeometry(r, 24),
            x,
            0.021 + (1.7 - r) * 0.009,
            z,
            tint,
            0,
            0,
            -pi / 2,
            false,
          );
        }
        for (let spoke = 0; spoke < 16; spoke++) {
          const a = (spoke * tau) / 16;
          ornament.put(
            new T.PlaneGeometry(0.19, 0.19),
            x + Math.sin(a) * 1.11,
            0.04,
            z + Math.cos(a) * 1.11,
            spoke % 2 ? brass : inlay,
            pi / 4,
            a,
            -pi / 2,
            false,
          );
        }
      }
      const first = stone.idx.length;
      const open = v.map[j][i] !== "." || (j + i * 3) % 7 === 1;
      if (!open) stone.block(x, ceilingY, z, tile + 0.02, 0.27, tile + 0.02, 0x4b4347);
      else {
        stone.block(x, ceilingY + 0.36, z, tile + 0.01, 0.19, tile + 0.01, color);
        for (let t = -2; t <= 2; t++)
          ornament.block(x + t * 0.83, ceilingY, z, 0.081, 0.16, tile, 0x231c26, 0, 0, false);
        const halo = glow(soft, color, 5.9, 6.6, 0.56);
        halo.position.set(x, 4.3, z);
        sconces.push(halo);
        group.add(halo);
      }
      let lamp = false;
      for (let d = 0; d < 4; d++) {
        const a = (d * pi) / 2,
          c = Math.cos(a),
          s = Math.sin(a),
          dx = x - w * s,
          dz = z - w * c;
        const blocked = !v.floor(x - tile * s, z - tile * c);
        if (blocked) {
          // Relief comes from the rock texture, the recessed joints and alternating courses.
          for (let n = 0; n < 8; n++) {
            const count = n % 2 ? 3 : 4;
            for (let k = 0; k < count; k++) {
              const q = ((k + 0.5) / count - 0.5) * tile;
              stone.block(
                dx + c * q,
                0.349 + n * 0.7,
                dz - s * q,
                tile / count - 0.022,
                0.688,
                0.23 + rand() * 0.13,
                walls[Math.floor(rand() * 5)],
                0,
                a,
              );
            }
          }
          for (const y of [0.17, 3.89, 4.29]) {
            stone.block(dx, y, dz, tile, 0.26, 0.49, 0xd3bb9e, 0, a);
          }
          if (glass && ((i + j + d) % 3 !== 0 || open)) {
            glass.place(dx + s * 0.207, dz + c * 0.207, a);
            const pool = glow(soft, 0xff7735, 3.75, 4.2);
            pool.position.set(dx + s * 0.28, 1.93, dz + c * 0.28);
            sconces.push(pool);
            group.add(pool);
            continue;
          }
          if (!lamp && (open || (j + i) % 2 === 0)) {
            const px = dx + s * 0.45,
              pz = dz + c * 0.45;
            ornament.post(px, 1.87, pz, 0.076, 0.122, 1.03, 0x402115, 7, false);
            ornament.post(px, 2.35, pz, 0.229, 0.113, 0.24, brass, 8, false);
            ornament.post(px, 2.63, pz, 0.143, 0.218, 0.35, 0xffda74, 7, false);
            for (const [scale, tint] of [
              [3.75, 0xff6416],
              [1.27, 0xffad36],
              [0.48, 0xffe888],
            ]) {
              const sprite = glow(soft, tint, scale, scale * 1.51, 0.9);
              sprite.position.set(px + s * 0.097, 2.83, pz + c * 0.097);
              sconces.push(sprite);
              group.add(sprite);
            }
            lamp = true;
          }
          if (open && d % 2 === 1) {
            const px = dx + 0.23 * s + 1.22 * c,
              pz = dz + 0.23 * c - 1.22 * s;
            ornament.block(px, 2.57, pz, 0.68, 2.25, 0.045, color, 0, a, false);
            ornament.block(px, 2.36, pz, 0.332, 0.332, 0.075, gold, pi / 4, a, false);
            ornament.block(px, 2.36, pz, 0.21, 0.21, 0.081, enamel, pi / 4, a, false);
            ornament.block(px, 2.36, pz, 0.084, 0.084, 0.086, inlay, pi / 4, a, false);
            for (const q of [-0.31, 0.31])
              ornament.block(px + c * q, 2.57, pz - s * q, 0.035, 2.26, 0.075, brass, 0, a, false);
          }
        } else if (d < 2) {
          for (const side of [-1, 1]) {
            const px = dx + side * c * (w - 0.24),
              pz = dz - side * s * (w - 0.24);
            stone.post(px, 1.68, pz, 0.235, 0.295, 3.41, 0xb49887, 7);
            for (const y of [0.22, 3.15]) stone.post(px, y, pz, 0.38, 0.4, 0.27, 0xd8bb9b, 7);
          }
          for (let k = 0; k < 11; k++) {
            const b = ((k + 0.5) * pi) / 11,
              r = 2.04 * Math.cos(b);
            stone.block(
              dx + r * c,
              3.25 + 1.81 * Math.sin(b),
              dz - r * s,
              0.565,
              0.47,
              0.52,
              0xe2c79e,
              b - pi / 2,
              a,
            );
          }
        }
      }
      sections.push({ x, z, first, last: stone.idx.length });
    }
  const tiles = floor.mesh(art.stones),
    masonry = stone.mesh(art.rock);
  const mod = (m: T.MeshBasicMaterial, isWall: boolean) => {
    m.onBeforeCompile = (shader) => {
      shader.vertexShader =
        "varying vec3 masonryPos;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\n masonryPos=position;",
        );
      shader.uniforms.hallLight = { value: ambient };
      shader.fragmentShader =
        "uniform vec3 hallLight;varying vec3 masonryPos;\n" +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
      vec2 lane=abs(mod(masonryPos.xz+2.275,4.55)-2.275);
      float x=max(lane.x,lane.y),d=min(lane.x,lane.y);
      float pool=exp(-d*d*.88)*exp(-.59*(x-1.82)*(x-1.82));
      float f=length(masonryPos-cameraPosition);
      vec3 ambient=hallLight+hallLight*1.45/(1.+f*.34);
      vec3 ember=vec3(2.6,.81,.15)*pool;
      ${
        isWall
          ? `outgoingLight=outgoingLight*(ambient*1.1+ember*1.42*exp(-.56*pow(abs(masonryPos.y-2.72),2.)));outgoingLight*=.52+.48*smoothstep(0.,.63,masonryPos.y);`
          : `
      outgoingLight=pow(max(outgoingLight,vec3(.001)),vec3(1.85))*(ambient+ember)+.016;
      outgoingLight+=.19*pool*vec3(1.,.37,.07);
      if(hallLight.r>.26) {
        float hem=abs(d-.91);
        vec3 weave=vec3(.237,.013,.054)*(.87+.14*sin(masonryPos.x*66.)*sin(masonryPos.z*38.));
        if (hem<.082)weave=hem<.044?vec3(.81,.37,.105):vec3(.105,.009,.024);
        if(d<1.)outgoingLight=weave*(.62+.69*pool)+outgoingLight*.15;
        outgoingLight+=pool*vec3(.32,.05,.113);
      }`
      }
      #include <opaque_fragment>`,
        );
    };
    m.customProgramCacheKey = () => (isWall ? "vault-stones" : "vault-floor");
  };
  mod(tiles.material, false);
  mod(masonry.material, true);
  const ix = masonry.geometry.getIndex()!,
    all = ix.array.slice();
  ix.setUsage(T.DynamicDrawUsage);
  let lastCell = -1,
    lastTier = -1;
  // A single draw. Only update the visible masonry when entering a new tile.
  function cull(tier: number) {
    const cell = v.index(v.x, v.z);
    if (cell === lastCell && lastTier === tier) return;
    lastCell = cell;
    lastTier = tier;
    let count = 0;
    for (const s of sections) {
      if (Math.hypot(s.x - v.x, s.z - v.z) > (tier >= 2 ? 15.8 : 20)) continue;
      ix.array.set(all.subarray(s.first, s.last), count);
      count += s.last - s.first;
    }
    masonry.geometry.setDrawRange(0, count);
    ix.needsUpdate = true;
  }
  if (glass) group.add(glass.mesh());
  group.add(tiles, masonry, ornament.mesh());
  return (_time: number, tier: number) => cull(tier);
}
function hall(v: Vault, art: Art, soft: T.Texture, g: Game) {
  const group = new T.Group(),
    rand = rng(v.level * 6467);
  const sconces: T.Sprite[] = [],
    steps: T.Sprite[] = [];
  let canal: ReturnType<typeof culvert> | undefined
  const trail=g.city?trailView(g.city,group,soft):undefined;
  const surroundings = v instanceof Frontier?frontierView(v,art,soft,group):g.city?cityView(g.city,art,soft,group):(v.level === 2 ? grotto : stoneHall)(v, art, soft, group, sconces);
  const lock = v.seal
    ? relief(
        v.seal,
        v.seal.kind === "glass" ? g.pack.glass.map((w) => w.emoji) : [g.task.word.emoji],
        soft,
        v.exit.x,
      )
    : undefined;
  if (lock) group.add(lock.group);
  const things = v.marks
    .filter((m) => !"BSGM".includes(m.kind)&&(!g.city||!sites[m.kind]||m.kind==="D"))
    .map((m) => {
      const b = token(m, soft,g.trip?.chapter===1);
      group.add(b);
      return { b, m };
    });
  const mist = new T.BufferGeometry(),
    points = [];
  for (let i = 0; i < 4800; i++)
    points.push(rand() * v.width * tile, rand() * 5, rand() * v.map.length * tile);
  mist.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  const specks = new T.Points(
    mist,
    new T.PointsMaterial({
      map: soft,
      size: 0.106,
      transparent: true,
      depthWrite: false,
      color: 0xffd45e,
      blending: T.AdditiveBlending,
    }),
  );
  group.add(specks);
  for (let i = 0; i < 6; i++) {
    const a = glow(soft, 0x47eaff, 0.36);
    group.add(a);
    steps.push(a);
  }
  return {
    group,
    step(t: number, tier: number) {
      if(g.city?.below && !canal)canal=culvert(g.city,g,soft,group)
      canal?.(t,tier)
      surroundings(t, tier);trail?.(t,tier)
      specks.visible = tier < 3;
      if(g.city)mist.setDrawRange(0,tier>=2?350:2400)
      specks.position.y = 0.31 * Math.cos(t);
      for (const l of sconces) {
        l.visible = Math.hypot(l.position.x - v.x, l.position.z - v.z) < (tier < 3 ? 11 : 7);
        l.material.opacity =
          v.level === 2
            ? 0.52 + 0.12 * Math.sin(l.position.z + t * 1.5)
            : 0.76 + 0.15 * Math.sin(l.position.x + t * 8);
      }
      steps.forEach((p, i) => {
        const pt = v.target[i];
        p.visible = !!pt && !v.foe;
        if (pt) p.position.set(pt.x, 0.23, pt.z);
      });
      const lift = v.seal
        ? clamp((v.seal.opening - 0.72) * 4.9, 0, 5.5)
        : v.unlocked
          ? clamp(5.8 - v.cooldown * 3.3, 0, 5.5)
          : 0;
      if (lock) {
        lock.group.visible = Math.hypot(v.x - v.exit.x, v.z - v.exit.z) < 12;
        if (lock.group.visible) lock.step(t, lift);
      }
      for (const { b, m } of things) {
        b.visible = (!m.done || m.kind === "T") && Math.hypot(v.x - m.x, v.z - m.z) < 18;
        if (!b.visible) continue;
        if (m.kind === "D") {
          b.position.z = m.z - 1.52;
          b.position.y = lift;
        } else {
          if (!breakable(m)) b.rotation.y = Math.atan2(v.x - m.x, v.z - m.z);
          if ("RK".includes(m.kind)) {
            b.position.y = 1.43 + 0.105 * Math.sin(t * 3);
            b.rotation.y += Math.sin(t * 2) * 0.35;
          }
          if ("TF".includes(m.kind)) {
            for (const id of ["flame", "flameCore"]) {
              const flame = b.getObjectByName(id)!;
              flame.visible = m.done || m.kind === "F";
              const pulse = Math.sin(t * 11 + m.index);
              if (flame instanceof T.Mesh) flame.scale.y = 1 + 0.08 * pulse;
              else flame.position.y = 2.06 + 0.08 * pulse;
            }
          }
        }
      }
    },
    release() {
      group.removeFromParent();
      group.traverse((o) => {
        if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Sprite) {
          if (o.material.map instanceof T.CanvasTexture && o.material.map !== soft) o.material.map.dispose();
          if (o instanceof T.InstancedMesh) o.dispose();
          if (!(o instanceof T.Sprite)) o.geometry.dispose();
          o.material.dispose();
        }
      });
    },
  };
}
export function crypt(scene: T.Scene, art: Art, soft: T.Texture, g: Game) {
  const enemies = { X:art.web?new Actor(art.web):null, G: new Actor(art.scout), B: new Actor(art.wing), M: new Actor(art.blob) };
  const shadow = shade(1.93, 1.2),
    fire = glow(soft, 0xff4a0c, 1.91),
    hot = glow(soft, 0xffe887, 0.94);
  scene.add(shadow, fire, hot);
  const bounds = new T.Box3(),
    scales = { X:1,G: 1, B: 1, M: 1 };
  for (const k of ["X","G", "B", "M"] as const) {
    const actor = enemies[k];
    if(!actor)continue;
    actor.step(0.15);
    actor.body.updateMatrixWorld(true);
    const box = bounds.setFromObject(actor.body, true);
    const height = box.max.y - box.min.y,
      width = box.max.x - box.min.x;
    scales[k] = riverBeasts(g.level)&&k==="X"?2.36/height:riverBeasts(g.level)&&k==="B"?1.52/height:k==="X"?2.56/width:k === "B" ? 1.78 / width : (k === "G" ? 1.92 : 1.37) / height;
    actor.body.visible = false;
    scene.add(actor.body);
  }
  const harvest=g.trip?.chapter===1;
  const bat=harvest?duskBat(enemies.B.body):null;
  let current: Vault | undefined, room: ReturnType<typeof hall> | undefined;
  return {
    dispose() {
      room?.release();
    },
    step(dt: number, tier: number) {
      const v = g.vault;
      if (v !== current) {
        room?.release();
        room = undefined;
        current = v;
        if (v && !g.harbor && !g.ravine) {
          room = hall(v, art, soft, g);
          scene.add(room.group);
        }
      }
      shadow.visible = fire.visible = hot.visible = false;
      if(harvest)shadow.scale.setScalar(1);
      for (const actor of Object.values(enemies)) if(actor)actor.body.visible = false;
      if (!v) return;
      room?.step(g.time, tier);
      const f = v.foe;
      // Show a real idle patrol ahead of its aggro radius. It uses the
      // same actor that fights, so no duplicate armature or pop at contact.
      if(!f){
        const m=scoutAhead(g,v,tier);
        if(!m)return;
        const k=m.kind as keyof typeof enemies, actor=enemies[k]!;
        actor.body.visible=shadow.visible=true;
        actor.body.scale.setScalar(scales[k]);
        const dx=Math.sin(g.time*1.4+m.index)*.68;
        actor.body.position.set(m.x+dx,k==="B"?.3:0,m.z);
        actor.body.rotation.set(0,Math.atan2(v.x-m.x,v.z-m.z)+Math.sin(g.time)*.38,0);
        actor.play(enemyMotion(g.level,k,"patrol"),1.5);
        actor.step(dt);
        shadow.position.set(m.x+dx,.038,m.z);
        return;
      }
      const attack = v.enemyTime > 1.12 && v.enemyTime < 2.63;
      if (f.kind === "F") {
        const progress = Math.min(1, (v.enemyTime - 1.12) / 1.12);
        fire.visible = hot.visible = attack && !v.hit;
        const target=v.aimed??v
        fire.position.set(f.x + (target.x - f.x) * progress, 1.89 - 0.67 * progress, f.z + (target.z - f.z) * progress);
        hot.position.copy(fire.position);
        return;
      }
      const k = f.kind as keyof typeof enemies,
        actor = enemies[k]!,
        body = actor.body;
      body.visible = shadow.visible = true;
      body.scale.setScalar(scales[k]);
      const closeness = Math.hypot(v.x - f.x, v.z - f.z);
      const pull = attack ? 0.62 * Math.max(0, Math.sin((v.enemyTime - 1.61) * 3.1)) : 0;
      const step = (pull - v.foeHit * 2) / Math.max(0.1, closeness);
      body.position.set(
        f.x + (v.x - f.x) * step,
        k === "B" ? 0.28 + 0.16 * Math.sin(g.time * 5) : 0,
        f.z + (v.z - f.z) * step,
      );
      body.rotation.y = Math.atan2(v.x - f.x, v.z - f.z);
      const run = closeness > 2.62;
      if (v.foeHit > 0) actor.play("Hit", 0.37, false);
      else if (harvest && k==="B") {
        const dive=v.enemyTime>=1.77&&v.enemyTime<2.54;
        actor.play(dive?"Bite":v.winding?"Screech":run?"Fly_Loop":"Hover_Loop",dive?.77:v.winding?.7:.98,!dive)
      }
      else if (g.ravine) actor.play(enemyMotion(g.level,k,attack?g.ravine.feint?"throw":"strike":run?"run":"idle"),attack?1.45:1.22);
      else if (attack) actor.play(k==="X"?"Leap":k === "B" ? "Bite" : k === "G" ? "Stab" : "Jump and Splat", 1.52, false);
      else
        actor.play(
          k==="X"?(run?"Scuttle":"Rear Up"):k === "B" ? "Fly_Loop" : k === "G" ? (run ? "Run" : "Tease") : run ? "Hop" : "Wobble",
          run ? 0.69 : 1.36,
        );
      actor.step(dt);
      if(harvest){
        const t=v.enemyTime,aim=v.aimed??v
        const wind=clamp((t-1.12)/.68,0,1)*(1-clamp((t-1.8)/.36,0,1))
        const leap=Math.sin(pi*clamp((t-1.8)/.76,0,1))
        const arch=Math.sin(pi*clamp((t-1.63)/.57,0,1))
        const sting=Math.sin(pi*v.foeHit/.28)
        const angle=Math.atan2(aim.x-f.x,aim.z-f.z)
        const fly=k==="B",jelly=k==="M",crawl=k==="X"
        const bank=fly?.46*Math.sin(g.time*3.5)*(1-leap):k==="G"?.17*Math.cos(g.time*4)*(1-leap):0
        const forward=Math.min(Math.max(0,closeness-1.27),leap*(fly?.83:.7))-.23*wind-.45*sting
        const squash=(jelly?.25:crawl?.19:.06)*wind-(jelly?.2:.04)*leap+.1*sting
        const altitude=fly?.34+Math.sin(g.time*6)*.1+.38*wind-.25*leap:arch*(crawl?.72:jelly?.55:.064)
        body.position.set(f.x+forward*Math.sin(angle)+bank*Math.cos(angle),altitude,f.z+forward*Math.cos(angle)-bank*Math.sin(angle))
        body.scale.set(1+squash*.6,1-squash,1+squash*.6).multiplyScalar(scales[k]*(fly?1.2:1))
        body.rotation.set(.12*leap-.14*sting-.085*wind,angle-.33*bank,bank*.27+sting*.11,"YXZ")
        if(fly)bat?.(g.time,wind,sting)
        shadow.scale.set(1.22-altitude*.32,1.25-altitude*.35,1)
      }
      shadow.position.set(body.position.x, 0.038, body.position.z);
    },
  };
}
