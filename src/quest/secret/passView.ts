import * as T from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { Actor, type Art } from "./load";
import { Night, masonry } from "./towerView";
import { clamp, glow, shade, painted, rng, pi, tau } from "./valley";
import { passPlan, region } from "./pass";
import { tile } from "./vault";
import { spans } from "./port";
import type { Game } from "./game";

const gold = 0xffbb62,
  fire = 0xffeb85,
  black = 0x37212e,
  slate = 0x625064,
  brick = 0xae5941,
  red = 0xdf3032;
function horizon() {
  const rand = rng(715);
  const map = painted(1024, (c, n) => {
    const g = c.createLinearGradient(0, 140, 0, 580);
    for (const [u, col] of [
      [0, "#120e32"],
      [0.37, "#392458"],
      [0.59, "#a34263"],
      [0.74, "#ff8654"],
      [0.82, "#ffdc8f"],
      [1, "#b53025"],
    ] as const)
      g.addColorStop(u, col);
    c.fillStyle = g;
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 620; i++) {
      const x = rand() * n,
        y = 260 + rand() * 220;
      c.fillStyle =
        rand() > 0.46 ? "rgba(255,199,159,.095)" : "rgba(73,30,57,.09)";
      c.beginPath();
      c.ellipse(x, y, 5 + rand() * 49, rand() * 4, 0, 0, tau);
      c.fill();
    }
    for (const [k, col] of ["#da6e56", "#a74748", "#6a3041"].entries()) {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(0, n);
      for (let x = 0; x <= n + 3; x += 3)
        c.lineTo(x, 495 + k * 14 - 18 * Math.sin(x / 21 + k * 8) - rand() * 17);
      c.lineTo(n, n);
      c.fill();
    }
  });
  const sky = new T.Mesh(
    new T.SphereGeometry(112, 48, 24),
    new T.MeshBasicMaterial({
      map,
      side: T.BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
  sky.renderOrder = -10;
  const sun = new T.Mesh(
    new T.CircleGeometry(7.5, 60),
    new T.MeshBasicMaterial({ color: 0xfff4c3, fog: false, depthWrite: false }),
  );
  sun.position.set(-15, 19, -80);
  sun.renderOrder = -8;
  sky.add(sun);
  return sky;
}
function molten() {
  const rand = rng(174);
  const tex = painted(256, (c, n) => {
    c.fillStyle = "#ffbd47";
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 500; i++) {
      const x = rand() * n,
        y = rand() * n,
        r = rand() * 21 + 3;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, i % 2 ? "#6c1221" : "#de270e");
      g.addColorStop(0.74, "#fb430bd5");
      g.addColorStop(1, "#ff860500");
      c.fillStyle = g;
      c.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
  });
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(17, 17);
  const pool = new T.Mesh(
    new T.PlaneGeometry(215, 215),
    new T.MeshBasicMaterial({ map: tex }),
  );
  pool.rotation.x = -pi / 2;
  pool.position.y = -1.28;
  return pool;
}
function keep(walls: Night, trim: Night, x: number, z: number, h: number) {
  walls.post(x, h / 2 - 1, z, 1.56, 2.24, h + 2, 0xffc4ad, 8);
  trim.post(x, h - 0.62, z, 1.82, 1.7, 0.21, brick, 8);
  trim.post(x, h - 0.22, z, 1.88, 1.68, 0.52, black, 8);
  trim.post(x, h + 2.24, z, 0.05, 1.89, 4.64, slate, 8);
  trim.post(x, h + 4.74, z, 0.048, 0.17, 0.86, gold, 8);
  for (let i = 0; i < 8; i++) {
    const angle = (i * pi) / 4;
    trim.block(
      x + Math.sin(angle) * 1.63,
      h - 1.64,
      z + Math.cos(angle) * 1.63,
      0.23,
      1.18,
      0.28,
      fire,
      0,
      angle,
      false,
    );
  }
}
function arch(b: Night, x: number, z: number, w: number, h: number) {
  for (const d of [-1, 1]) {
    b.post(x + d * w, h * 0.46, z, 0.31, 0.46, h * 1.08, brick, 8);
    for (const y of [0.29, h * 0.79, h])
      b.post(x + d * w, y, z, 0.49, 0.5, 0.16, gold, 8);
    b.block(x + d * (w - 0.36), h - 0.24, z, 1.62, 0.34, 0.64, slate, 0.74 * d);
    b.block(x + d * (w - 0.52), h - 0.59, z - 0.06, 0.61, 1.4, 0.066, red);
    b.block(x + d * (w - 0.52), h - 0.66, z, 0.29, 0.29, 0.066, gold, 0.785);
  }
  b.block(x, h, z, w * 2 + 0.95, 0.36, 0.83, black);
  b.block(x, h + 0.22, z, w * 2 + 1.12, 0.1, 0.89, gold);
  b.block(x, h, z, 0.68, 0.68, 0.99, brick, 0.785);
  b.block(x, h, z, 0.38, 0.38, 1.03, fire, 0.785, 0, false);
}
function guests(art: Art, g: Game, scene: T.Scene) {
  return [0, 1, 2, 3, 4, 5].map((i) => {
    const src =
      (i === 3 || i === 5) === (g.outfit.hero === "girl")
        ? art.player
        : art.guest!;
    const actor = new Actor({ ...src, scene: clone(src.scene) as T.Group });
    const ink = [0x44d2bc, 0xffb148, 0x66a1ff, 0x7fc44e, 0xd84926, 0xf2799e][i];
    actor.body.traverse((o) => {
      if (o.userData.piece) o.visible = false;
      if (o instanceof T.Mesh) {
        o.material = o.material.clone();
        o.material.color.lerp(new T.Color(ink), 0.24);
      }
    });
    const hood = new Night();
    hood.post(0, 0.225, 0, 0.175, 0.267, 0.18, ink);
    hood.post(0, 0.145, 0, 0.275, i === 2 ? 0.39 : 0.278, 0.061, gold);
    if (i === 1 || i === 2 || i === 4)
      hood.post(0, 0.38, 0, 0.063, 0.187, 0.18, i === 1 ? black : ink);
    const hoodMesh = hood.mesh();
    hoodMesh.position.y = 0.088;
    hoodMesh.scale.set(0.72, 0.85, 0.72);
    actor.body.getObjectByName("Head")?.add(hoodMesh);
    const shadow = shade(1.83, 1.34);
    scene.add(actor.body, shadow);
    return { actor, shadow };
  });
}
export function passView(scene: T.Scene, soft: T.Texture, g: Game, art: Art) {
  const sky = horizon(),
    lava = molten(),
    rand = rng(893),
    town = new T.Group(),
    arena = new T.Group();
  const sun = glow(soft, 0xffb33c, 55, 55, 1);
  sun.position.set(-15, 19, -79);
  sun.material.fog = false;
  sky.add(sun);
  const floor = masonry(),
    land = passPlan();
  scene.add(sky, lava, town, arena);
  const sections: {
    x: number;
    z: number;
    ground: T.Mesh;
    wall: T.Mesh;
    trim: T.Mesh;
  }[] = [];
  for (let j = 0; j < 26; j += 4)
    for (let i = 0; i < 21; i += 4) {
      const rock = new Night(),
        road = new Night(),
        trim = new Night();
      for (let z = j; z < j + 4; z++)
        for (let x = i; x < i + 4; x++) {
          const k = land[z]?.[x];
          if (!k) continue;
          const a = x * tile,
            b = z * tile;
          if (k === "#") {
            // Break the silhouette at each bend. Alternating open lava
            // overlooks and basalt faces keep the road visible at eye level.
            const rim = z === 0 || z === 25 || x === 0 || x === 20;
            const peak =
              rim || ((x * 3 + z * 5) % 7 < 2 && Math.abs(x - 10) > 1);
            if (!peak && rand() < 0.57) continue;
            const h = peak ? 3 + rand() * (rim ? 16 : 7) : rand() * 1.17;
            for (let s = -1; s <= 1; s++) {
              const y = h * (s ? 0.55 + rand() * 0.6 : 1);
              const u = a + s * 0.97,
                v = b + rand() * 1.4 - 0.7;
              rock.post(
                u,
                (y - 1.87) / 2,
                v,
                0.71 + rand() * 0.53,
                1.36,
                y + 1.87,
                peak ? 0xb97f7e : 0x84516b,
                6,
              );
              trim.post(u, -0.67, v, 1.37, 1.41, 0.12, 0xff6c24, 6, false);
            }
            continue;
          }
          if (k === ":" || spans[k]) continue;
          // Gold seams trace a safe edge over the red river.
          for (const side of [-1, 1]) {
            if (land[z]?.[x + side] === "#")
              trim.block(
                a + side * 2.2,
                -0.53,
                b,
                0.16,
                0.11,
                tile,
                0xff641a,
                0,
                0,
                false,
              );
          }
          const tint = [0xf4baa1, 0xffdd9f, 0xa9b7df][region(b)];
          road.block(a, -0.86, b, tile + 0.01, 1.72, tile + 0.01, tint);
          for (const [dx, dz] of [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
          ])
            if (land[z + dz]?.[x + dx] === "#") {
              const u = a + dx * 2.09,
                w = b + dz * 2.09;
              trim.block(
                u,
                0.102,
                w,
                dx ? 0.28 : tile,
                0.224,
                dz ? 0.28 : tile,
                slate,
              );
              trim.block(
                u,
                0.213,
                w,
                dx ? 0.08 : tile,
                0.028,
                dz ? 0.08 : tile,
                gold,
              );
              trim.block(
                u - dz * 1.55,
                0.35,
                w - dx * 1.55,
                0.52,
                0.81,
                0.52,
                brick,
              );
              trim.block(
                u - dz * 1.55,
                0.786,
                w - dx * 1.55,
                0.55,
                0.12,
                0.55,
                gold,
              );
              if (rand() < 0.35) {
                trim.post(u, 0.83, w, 0.119, 0.21, 1.74, black, 6);
                trim.post(u, 1.62, w, 0.32, 0.14, 0.26, gold, 6);
                trim.put(
                  new T.ConeGeometry(0.225, 0.68, 6),
                  u,
                  2.068,
                  w,
                  fire,
                  0.16,
                  0,
                  0,
                  false,
                );
              } else if (rand() < 0.47)
                for (let n = -1; n <= 1; n++) {
                  trim.put(
                    new T.ConeGeometry(0.17, 0.65 + rand() * 0.55, 4),
                    u + 0.25 * n,
                    0.52,
                    w,
                    0xe7853c,
                    -n * 0.37,
                  );
                }
            }
          if ("UNL".includes(k)) {
            arch(trim, a, b - 0.58, 1.9, 3.44);
            trim.put(
              new T.TorusGeometry(1.28, 0.036, 5, 26),
              a,
              0.044,
              b,
              gold,
              0,
              0,
              pi / 2,
              false,
            );
          }
          if ("AQI".includes(k)) {
            trim.post(a, 0.047, b, 1.06, 1.23, 0.088, gold, 12);
            trim.post(
              a,
              0.101,
              b,
              0.79,
              0.8,
              0.045,
              k === "Q" ? red : slate,
              12,
            );
            if (k === "I") {
              trim.post(a + 1.27, 1, b, 0.116, 0.21, 2, black);
              trim.put(
                new T.CylinderGeometry(0.68, 0.68, 0.08, 14),
                a + 1.27,
                1.83,
                b,
                0x75faff,
                0,
                0,
                pi / 2,
                false,
              );
              trim.put(
                new T.TorusGeometry(0.7, 0.081, 6, 24),
                a + 1.27,
                1.83,
                b,
                gold,
              );
            }
          }
        }
      if (!rock.p.length && !road.p.length) continue;
      const ground = road.mesh(floor),
        wall = rock.mesh(art.rock),
        detail = trim.mesh();
      town.add(ground, wall, detail);
      sections.push({
        ground,
        wall,
        trim: detail,
        x: (i + 1.5) * tile,
        z: (j + 1.5) * tile,
      });
    }
  const towers = new Night(),
    facade = new Night();
  for (const side of [-1, 1]) {
    keep(towers, facade, 45.5 + side * 4.72, 82.2, 8.7);
    keep(towers, facade, 45.5 + side * 5, -2, 13);
    keep(towers, facade, 45.5 + side * 11, 51, 10.6);
  }
  towers.block(45.5, 2.06, 83, 7, 7, 3, 0xf4c5be);
  facade.block(45.5, 5.48, 83, 7.72, 0.26, 3.14, brick);
  town.add(towers.mesh(floor), facade.mesh());
  const bridges = land.flatMap((row, j) =>
    [...row].flatMap((k, i) => {
      if (k !== ":" && !spans[k]) return [];
      const planks = new Night(),
        a = i * tile,
        z = j * tile,
        d = region(z + tile);
      for (let n = -3; n <= 3; n++) {
        planks.block(
          0,
          -0.162,
          n * 0.65,
          tile,
          0.32,
          0.64,
          n % 2 ? brick : 0xe39050,
        );
        for (const sign of [-1, 1])
          planks.block(sign * 1.87, 0.015, n * 0.65, 0.114, 0.04, 0.12, fire);
      }
      const deck = planks.mesh();
      deck.position.set(a, 0, z);
      town.add(deck);
      const archway = new Night();
      if (k !== ":") arch(archway, a, z - tile * 0.4, 2, 4.3);
      else {
        const px = row[i + 1] === "J" ? a + tile : a - tile;
        archway.post(px, 1, z, 0.98, 1.45, 2.18, slate, 7);
        for (let n = -2; n <= 2; n++)
          archway.block(
            px + 0.085 * (n % 2),
            1.05 + n * 0.39,
            z,
            0.12,
            0.49,
            2.29,
            fire,
            n % 2 ? 0.53 : -0.44,
            0,
            false,
          );
        for (let n = -2; n <= 2; n++)
          archway.block(
            px,
            1.05 + n * 0.39,
            z + 0.085 * (n % 2),
            2.29,
            0.49,
            0.12,
            fire,
            0,
            0,
            false,
          );
      }
      const gate = archway.mesh();
      town.add(gate);
      return [{ deck, gate, k, j, d }];
    }),
  );
  const stage = new Night(),
    palace = new Night(),
    trim = new Night();
  stage.block(0, -1, 2, 14, 2, 44, 0xffc09c);
  for (const side of [-1, 1]) {
    for (let n = 0; n < 10; n++) {
      const z = 20 - 4.3 * n;
      if (n % 3 === 0) keep(palace, trim, side * 9.5, z, 6 + rand() * 6);
      trim.post(side * 6.84, 1.93, z, 0.33, 0.61, 4.2, black, 8);
      trim.post(side * 6.84, 3.92, z, 0.61, 0.42, 0.33, gold, 8);
      trim.put(
        new T.OctahedronGeometry(0.49),
        side * 6.84,
        4.45,
        z,
        fire,
        0,
        0,
        0,
        false,
      );
    }
    keep(palace, trim, side * 4.8, -18, 10);
    for (let n = 0; n < 12; n++)
      palace.post(
        side * (16 + rand() * 23),
        1,
        28 - 6 * n,
        1.3,
        9,
        8 + rand() * 27,
        0xda837b,
        6,
      );
  }
  for (const r of [4.68, 4.95])
    trim.put(
      new T.TorusGeometry(r, 0.042, 5, 64),
      0,
      0.03,
      -6,
      gold,
      0,
      0,
      pi / 2,
      false,
    );
  for (let n = 0; n < 16; n++)
    trim.block(
      Math.sin((n * pi) / 8) * 4.18,
      0.024,
      -6 + Math.cos((n * pi) / 8) * 4.18,
      0.31,
      0.04,
      0.31,
      gold,
      0,
      (n * pi) / 8 + pi / 4,
      false,
    );
  // A different silhouette for the final approach. Pennants hang from
  // pairs of gilded arches across the volcanic moat.
  for (const d of [-1, 1])
    for (const z of [-13, -6, 1]) {
      trim.block(8.33 * d, 4.32, z, 3.6, 0.11, 0.13, gold);
      trim.block(8.47 * d, 2.67, z, 1.53, 3.31, 0.05, 0x901c38);
      trim.block(8.47 * d, 1.57, z, 1.08, 1.08, 0.06, 0x901c38, pi / 4);
      trim.block(8.47 * d, 3.21, z, 1.07, 1.07, 0.099, gold, pi / 4);
      trim.block(8.47 * d, 3.21, z, 0.85, 0.85, 0.13, black, pi / 4);
      trim.post(9.84 * d, 2.15, z, 0.19, 0.32, 4.4, black);
    }
  const pavement = stage.mesh(floor),
    fortress = palace.mesh(floor);
  arena.add(pavement, fortress, trim.mesh());
  const folk = guests(art, g, scene);
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(0.038),
    new T.MeshBasicMaterial({ color: 0xffbe54 }),
    112,
  );
  sparks.frustumCulled = false;
  const mat = new T.Matrix4();
  scene.add(sparks);
  let last = 0;
  return {
    dispose() {
      sparks.dispose();
    },
    step(t: number, c: T.Camera, tier: number, _body: T.Group) {
      const v = g.harbor,
        dt = clamp(t - last, 0, 0.07);
      last = t;
      sky.position.copy(c.position);
      lava.material.map!.offset.set(t * 0.021, t * 0.016);
      lava.position.set(38, -1.28, v ? 52 : 0);
      const fight = g.battle,
        fury = fight && g.dragon <= 50;
      sky.material.color.setHex(fury ? 0xca6463 : fight ? 0x705da9 : 0xffffff);
      const dusk = fight ? 0xff924f : 0xfff4c3;
      (
        sky.children[0] as T.Mesh<T.CircleGeometry, T.MeshBasicMaterial>
      ).material.color.setHex(dusk);
      fortress.material.color.setHex(fight ? 0x745679 : 0xffdaad);
      pavement.material.color.setHex(fight ? 0xb88f9e : 0xffe3cd);
      scene.fog!.color.setHex(fury ? 0x792838 : fight ? 0x4b324c : 0xd4674b);
      (scene.fog as T.FogExp2).density = tier >= 3 ? 0.037 : 0.022;
      arena.visible = !v;
      town.visible = !!v;
      sparks.count = [112, 72, 42, 21, 10][tier] ?? 10;
      for (let i = 0; i < sparks.count; i++) {
        const a = 31.452 * i + i * 17.3,
          r = 1 + (i % 12);
        sparks.setMatrixAt(
          i,
          mat.makeTranslation(
            c.position.x + Math.sin(a + t * 0.053) * r,
            ((11.9 * i + t * (0.68 + (i % 3) * 0.19)) % 8) - 1,
            c.position.z + Math.cos(a + t * 0.07) * r,
          ),
        );
      }
      sparks.instanceMatrix.needsUpdate = true;
      for (const f of folk) f.shadow.visible = f.actor.body.visible = false;
      if (!v) return;
      town.scale.x = v.flip ? -1 : 1;
      town.position.x = v.flip ? 20 * tile : 0;
      const x = v.flip ? 20 * tile - v.x : v.x,
        z = v.z;
      for (const s of sections) {
        const d = Math.hypot(s.x - x, s.z - z);
        s.ground.visible = s.wall.visible = d < (tier >= 3 ? 37 : 64);
        s.trim.visible = d < (tier >= 2 ? 26 : 45);
      }
      for (const { k, j, deck, gate, d } of bridges) {
        const secret = k === ":",
          open = secret ? v.opened(j) : v.stage >= spans[k];
        gate.visible = !secret || !open;
        deck.visible = open;
        deck.position.y =
          !secret && v.stage === (d + 1) * 3
            ? -1.38 * clamp((v.reveal - 0.49) / 1.97, 0, 1)
            : 0;
      }
      for (const m of v.marks) {
        if (!"UNLY".includes(m.kind)) continue;
        const i = m.kind === "Y" ? 3 + region(m.z) : "UNL".indexOf(m.kind);
        const dist = Math.hypot(m.x - v.x, m.z - v.z);
        if (
          dist > (tier >= 2 ? 12 : 19) ||
          dist < 0.68 ||
          v.reveal ||
          v.device ||
          (v.foe && tier > 1)
        )
          continue;
        const { actor, shadow } = folk[i],
          a = actor.body;
        a.visible = shadow.visible = true;
        a.position.set(m.x, 0, m.z);
        shadow.position.set(m.x, 0.031, m.z);
        a.rotation.y = Math.atan2(v.x - m.x, v.z - m.z);
        a.scale.setScalar([1, 1.12, 1.03, 0.95, 1.16, 1][i]);
        actor.play(
          m.done && v.clock - v.change < 1.42
            ? "Victory"
            : g.puzzle || m.done
              ? "Idle"
              : "Look Around",
          2.63,
        );
        actor.step(dt);
      }
    },
  };
}
