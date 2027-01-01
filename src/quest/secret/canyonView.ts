import * as T from "three";
import { Batch, clamp, glow, painted, pi, rng, tau } from "./valley";
import { canyonPlan } from "./canyon";
import { spans } from "./port";
import { tile } from "./vault";
import type { Game } from "./game";

const gold = 0xffc259,
  sandstone = 0xe68b59,
  ink = 0x33213e,
  turquoise = 0x23eedb;
const sunlight = new T.Vector3(-0.46, 0.59, -0.66).normalize();
// Side lighting and cool occlusion are baked once into the vertex colors.
class Mesa extends Batch {
  put(geo: T.BufferGeometry, x: number, y: number, z: number, color: number, rz = 0, ry = 0, rx = 0) {
    const start = this.p.length;
    super.put(geo, x, y, z, color, rz, ry, rx, false);
    const rot = new T.Euler(rx, ry, rz, "YXZ"),
      normal = new T.Vector3();
    for (let j = start; j < this.p.length; j += 3) {
      normal.fromBufferAttribute(geo.attributes.normal, (j - start) / 3).applyEuler(rot);
      const light = Math.max(0, normal.dot(sunlight)),
        top = Math.max(0, normal.y);
      const depth = clamp(1 + this.p[j + 1] * 0.05, 0.22, 1);
      this.colors[j] *= (0.37 + light * 1.21 + top * 0.18) * depth;
      this.colors[j + 1] *= (0.31 + light * 0.92 + top * 0.29) * depth;
      this.colors[j + 2] *= (0.7 + light * 0.52 + top * 0.15) * depth;
    }
  }
}
function horizon(scene: T.Scene) {
  const rand = rng(3512);
  const panorama = painted(1536, (c, n) => {
    const g = c.createLinearGradient(0, n * 0.13, 0, n * 0.61);
    for (const [i, k] of [
      "#0a1539",
      "#352779",
      "#985294",
      "#ef767a",
      "#ffb969",
      "#ffe4aa",
      "#fd9a6e",
      "#733c67",
    ].entries())
      g.addColorStop([0, 0.29, 0.51, 0.65, 0.742, 0.783, 0.82, 1][i], k);
    c.fillStyle = g;
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 640; i++) {
      const r = rand() * 1.65,
        x = rand() * n,
        y = rand() * n * 0.425;
      c.fillStyle = "rgba(255,245,221," + (0.25 + rand() * 0.58) + ")";
      c.beginPath();
      c.arc(x, y, r, 0, tau);
      c.fill();
    }
    for (let i = 0; i < 75; i++) {
      const x = rand() * n,
        y = n * (0.318 + 0.18 * rand()),
        w = rand() * 58 + 8;
      for (let j = 0; j < 11; j++) {
        const t = rand() - 0.5,
          r = rand() * w * 0.24;
        c.fillStyle = j < 7 ? "#97478532" : "#ffd59e40";
        c.beginPath();
        c.ellipse(x + t * w, y + (j < 7 ? -1 : 4) + rand() * 3, w * 0.39, r * 0.48, 0.04, 0, tau);
        c.fill();
      }
    }
    for (let l = 0; l < 4; l++) {
      c.fillStyle = ["#f98a60", "#c96064", "#87385a", "#44244c"][l];
      c.beginPath();
      c.moveTo(0, n);
      for (let x = 0; x < n; x += 15) {
        const top = n * (0.493 + l * 0.018) - rand() * 41;
        c.lineTo(x, top + 18);
        c.lineTo(x + 4, top);
        c.lineTo(x + 11, top + 1);
      }
      c.lineTo(n, n);
      c.fill();
    }
  });
  const sky = new T.Mesh(
    new T.SphereGeometry(128, 56, 24),
    new T.MeshBasicMaterial({
      map: panorama,
      side: T.BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
  sky.renderOrder = -5;
  scene.add(sky);
  const disk = painted(256, (c) => {
    const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "#fffde1");
    g.addColorStop(0.305, "#fff8ae");
    g.addColorStop(0.312, "#ffdf8cee");
    g.addColorStop(0.35, "#ffc477a8");
    g.addColorStop(0.62, "#fa885648");
    g.addColorStop(1, "#f8a35700");
    c.fillStyle = g;
    c.fillRect(0, 0, 256, 256);
  });
  const sun = new T.Sprite(
    new T.SpriteMaterial({
      map: disk,
      transparent: true,
      depthWrite: false,
      fog: false,
    }),
  );
  sun.scale.set(66, 66, 1);
  sun.position.set(0, 21, -100);
  sky.add(sun);
  return sky;
}
function paving() {
  const r = rng(725);
  const stone = painted(512, (c, n) => {
    c.fillStyle = "#683c48";
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 5; i++)
      for (let j = -1; j < 4; j++) {
        const w = n / 4,
          h = n / 5,
          x = w * (j + (i % 2) * 0.5),
          y = i * h;
        c.fillStyle = "#e5b48a";
        c.fillRect(x + 1, y + 1, w - 2, h - 3);
        const g = c.createLinearGradient(x, y, x + 22, y + h);
        g.addColorStop(0, "hsl(28,54%," + (70 + r() * 18) + "%)");
        g.addColorStop(1, "hsl(16,50%," + (51 + r() * 16) + "%)");
        c.fillStyle = g;
        c.fillRect(x + 3, y + 4, w - 6, h - 7);
        for (let k = 0; k < 50; k++) {
          c.fillStyle = k % 2 ? "#ffefcb15" : "#60264012";
          c.fillRect(x + r() * w, y + r() * h, 1 + r() * 23, 1 + r() * 2);
        }
      }
    for (let i = 0; i < 26000; i++) {
      c.fillStyle = i % 2 ? "#33112b19" : "#fff4c524";
      c.fillRect(r() * n, r() * n, 1.5, 1.5);
    }
  });
  stone.wrapS = stone.wrapT = T.RepeatWrapping;
  stone.anisotropy = 4;
  return stone;
}
// Occlusion and the long shadows of the rim are painted on the walkable
// faces only. The baked map needs neither a second pass nor a shadow camera.
function sunsetFloor(b: Mesa, stone: T.Texture, grid: string[]) {
  const mesh = b.mesh(stone);
  const uv = [];
  for (let i = 0; i < b.p.length; i += 3)
    uv.push((b.p[i] / tile + 0.5) / 21, 1 - (b.p[i + 2] / tile + 0.5) / 21);
  mesh.geometry.setAttribute("uv1", new T.Float32BufferAttribute(uv, 2));
  const shadows = painted(1024, (c, n) => {
    c.fillStyle = "#fff";
    c.fillRect(0, 0, n, n);
    const s = n / 21;
    c.scale(s, s);
    const cast = (x: number, y: number, w: number, len: number, dark: number) => {
      c.save();
      c.translate(x + 0.5, y + 0.5);
      c.transform(1, 0, 0.53, 1, 0, 0);
      const g = c.createLinearGradient(0, 0, 0, len);
      g.addColorStop(0, "rgba(0,0,0," + dark + ")");
      g.addColorStop(0.82, "rgba(0,0,0," + dark * 0.73 + ")");
      g.addColorStop(1, "#0000");
      c.fillStyle = g;
      c.fillRect(-w / 2, 0, w, len);
      c.restore();
    };
    grid.forEach((row, j) =>
      [...row].forEach((k, i) => {
        if (k === "#") return;
        if ("AQI".includes(k)) cast(i, j, 0.41, 0.72, 0.67);
        for (const [a, b] of [
          [0, -1],
          [-1, 0],
          [1, 0],
          [0, 1],
        ]) {
          if (grid[j + b]?.[i + a] === "#") cast(i + 0.466 * a, j + 0.466 * b, 0.095, 0.46, 0.49);
        }
      }),
    );
    for (const [i, j] of [
      [7, 15],
      [13, 14],
      [2, 11],
      [10, 9],
      [17, 8],
      [13, 5],
      [6, 3],
      [11, 1],
    ])
      cast(i, j, 0.78, 3.35, 0.57);
    for (const dir of [1, -1]) {
      cast(10 + dir * 1.19, 15, 0.82, 2.9, 0.64);
      cast(5 + dir * 0.58, 10, 0.45, 1.85, 0.57);
      cast(15 + dir * 0.65, 4, 0.45, 1.85, 0.57);
    }
    cast(10, 17.22, 2.88, 0.42, 0.48);
    cast(5.55, 11.23, 1.35, 0.24, 0.45);
  });
  shadows.colorSpace = T.NoColorSpace;
  shadows.channel = 1;
  mesh.material.aoMap = shadows;
  return mesh;
}
function cliff(b: Mesa, x: number, z: number, y: number, r: number, rand: () => number) {
  let height = y;
  for (let i = 0; i < 6; i++) {
    const h = i === 5 ? height + 28 : (0.5 + rand() * 2.4) * (i === 0 ? 0.4 : 1);
    if (h < 0.01) break;
    const radius = r * (1 + rand() * 0.11);
    b.put(
      new T.CylinderGeometry(radius, radius * (i === 0 ? 0.9 : 1.08), h, 7),
      x,
      height - h / 2,
      z,
      [0xffbe7b, 0xd1724a, 0xc95c42, 0xff9256, 0x943e43, 0x6e3c56][i],
      0,
      0.14 * i,
    );
    height -= h - 0.016;
  }
}
function crystal(b: Mesa, x: number, z: number, scale: number) {
  for (let i = -1; i <= 1; i++) {
    const h = scale * (i === 0 ? 1 : 0.62),
      a = -0.29 * i;
    b.put(new T.CylinderGeometry(h * 0.11, h * 0.148, h, 5), x + i * h * 0.41, h * 0.45, z, 0x22cfe6, a);
    b.put(new T.ConeGeometry(h * 0.11, h * 0.29, 5), x + i * h * 0.6, h * 1.04, z, 0x92fff1, a);
  }
}
function tower(b: Mesa, x: number, z: number, h: number) {
  const r = h * 0.125;
  b.post(x, h / 2 - 7, z, r * 0.76, r * 1.38, h + 14, 0xdc7751, 8);
  for (const k of [0.32, 0.77, 1]) {
    b.post(x, k * h, z, r, r * 1.06, 0.6, ink, 8);
    b.post(x, k * h + 0.4, z, r * 1.02, r, 0.22, gold, 8);
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4;
    b.block(
      x + Math.sin(a) * r * 0.76,
      h * 0.89,
      z + Math.cos(a) * r * 0.76,
      r * 0.32,
      h * 0.14,
      0.18,
      0xffbe42,
      0,
      a,
    );
  }
  b.post(x, h + r * 0.94, z, 0, r * 1.32, r * 1.74, 0x115677, 8);
  b.post(x, h + 2 * r, z, 0.02, 0.19, 0.72 * r, gold, 6);
}
function gate(b: Mesa, x: number, z: number, r: number) {
  for (const d of [-1, 1]) {
    const u = x + r * d;
    b.post(u, r * 0.53 - 6, z, r * 0.26, r * 0.36, 12 + r * 1.08, sandstone, 8);
    for (const f of [0.1, 0.82, 1.01]) {
      b.post(u, f * r, z, r * 0.28, r * 0.31, 0.14 * r, ink, 8);
      b.post(u, f * r + 0.08 * r, z, r * 0.29, r * 0.29, 0.045 * r, gold, 8);
    }
    b.block(u, r * 0.51, z + r * 0.265, 0.085 * r, 0.62 * r, 0.15, turquoise);
  }
  for (let i = 0; i < 15; i++) {
    const a = ((i + 0.5) * pi) / 15;
    b.block(
      x + r * Math.cos(a),
      r * (1 + Math.sin(a)),
      z,
      r * (i === 7 ? 0.62 : 0.47),
      r * 0.264,
      r * 0.52,
      i === 7 ? gold : i % 2 ? sandstone : 0xffb866,
      a,
    );
  }
  b.put(new T.TorusGeometry(r * 0.84, r * 0.035, 5, 28, pi), x, r, z + r * 0.29, gold);
}
function solarWheel() {
  const b = new Mesa();
  for (const r of [1.52, 2.19]) b.put(new T.TorusGeometry(r, 0.094, 6, 48), 0, 0, 0, gold);
  for (let j = 0; j < 10; j++) {
    const a = (j * tau) / 10;
    b.block(1.88 * Math.sin(a), 1.88 * Math.cos(a), 0, 0.24, 0.82, 0.19, 0xffbf57, -a);
    b.put(new T.ConeGeometry(0.27, 0.78, 4), 2.53 * Math.sin(a), 2.53 * Math.cos(a), 0, 0xffbf57, -a);
  }
  const wheel = b.mesh();
  const gems = Array.from({ length: 10 }, (_, i) => {
    const mesh = new T.Mesh(new T.OctahedronGeometry(0.225), new T.MeshBasicMaterial({ color: turquoise }));
    const a = (i * tau) / 10;
    mesh.position.set(Math.sin(a) * 1.88, Math.cos(a) * 1.88, 0.16);
    wheel.add(mesh);
    return mesh;
  });
  return { wheel, gems };
}
export function canyonView(scene: T.Scene, soft: T.Texture, g: Game, rock: T.Texture) {
  const rand = rng(64152),
    sky = horizon(scene),
    stone = paving();
  const town = new T.Group(),
    arena = new T.Group();
  scene.add(town, arena);
  const grid = canyonPlan(),
    cliffs = new Mesa(),
    details = new Mesa(),
    floor = new Mesa(),
    distant = new Mesa();
  const slabs: { obj: T.Mesh; k: string; n: number }[] = [];
  for (let j = 0; j < 21; j++)
    for (let i = 0; i < 21; i++) {
      const x = i * tile,
        z = j * tile,
        k = grid[j][i];
      if (k === "#") {
        if (
          rand() < 0.215 &&
          Math.abs(10 - i) > 1 &&
          ![grid[j - 1]?.[i], grid[j + 1]?.[i], grid[j][i - 1], grid[j][i + 1]].includes("~")
        )
          cliff(cliffs, x, z, rand() * 12 - 6, 1.72, rand);
        continue;
      }
      if ("=+~:".includes(k)) {
        const b = new Mesa(),
          horizontal = k === "+" || k === ":";
        b.block(0, -0.6, 0, tile - 0.045, 0.52, tile - 0.045, 0x996456);
        b.block(0, -0.175, 0, tile - 0.08, 0.35, tile - 0.08, 0xf9b262);
        for (const sign of [-1, 1]) {
          b.block(
            horizontal ? 0 : sign * 1.95,
            0.04,
            horizontal ? sign * 1.95 : 0,
            horizontal ? tile : 0.23,
            0.09,
            horizontal ? 0.23 : tile,
            turquoise,
          );
        }
        b.put(new T.TorusGeometry(0.73, 0.055, 4, 20), 0, 0.04, 0, gold, 0, 0, pi / 2);
        const obj = b.mesh();
        obj.position.set(x, 0, z);
        town.add(obj);
        slabs.push({
          obj,
          k,
          n: k === "+" ? i - 9 : k === ":" ? 6 - i : k === "=" ? 12 - j : 5 - j,
        });
        continue;
      }
      floor.block(x, -0.18, z, tile, 0.36, tile, 0xffe9bb);
      cliffs.block(x, -10.33, z, tile - 0.01, 20, tile - 0.01, 0xff9259);
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        if (grid[j + b]?.[i + a] !== "#") continue;
        const u = x + a * 2.14,
          w = z + b * 2.14;
        details.block(u, 0.04, w, a ? 0.23 : tile, 0.15, b ? 0.23 : tile, 0xbc623d);
        details.block(u, -0.43, w, a ? 0.42 : tile, 0.21, b ? 0.42 : tile, gold);
        if (rand() < 0.37) {
          details.post(u, 0.42, w, 0.19, 0.28, 0.86, ink, 6);
          details.post(u, 0.84, w, 0.24, 0.24, 0.16, gold, 6);
          details.put(new T.OctahedronGeometry(0.24), u, 1.1, w, turquoise);
        } else if (rand() < 0.25) crystal(details, u, w, 0.42 + rand() * 0.65);
      }
    }
  for (let i = 0; i < 42; i++) {
    const a = (tau * i) / 42,
      r = 57 + rand() * 22;
    cliff(
      distant,
      10 * tile + r * Math.sin(a),
      10 * tile + r * Math.cos(a),
      rand() * 21 + 3,
      4 + rand() * 4,
      rand,
    );
  }
  for (const [i, j, h] of [
    [7, 15, 12],
    [13, 14, 14],
    [2, 11, 17],
    [10, 9, 12],
    [17, 8, 14],
    [13, 5, 17],
    [6, 3, 16],
    [11, 1, 12],
  ])
    tower(details, i * tile, j * tile, h);
  gate(details, 10 * tile, 15 * tile, 5.4);
  gate(details, 5 * tile, 10 * tile, 2.64);
  gate(details, 15 * tile, 4 * tile, 2.94);
  gate(details, 8 * tile, 0 * tile, 3.05);
  const { wheel, gems } = solarWheel();
  wheel.position.set(10 * tile, 5.34, 15 * tile + 1.46);
  const landmarkLights = [] as T.Sprite[];
  for (const [i, j] of [
    [5, 13],
    [8, 7],
    [15, 6],
  ]) {
    const x = i * tile,
      z = j * tile;
    details.post(x, 0.18, z, 1.07, 1.2, 0.36, ink, 10);
    details.post(x, 0.39, z, 1.12, 1.05, 0.12, gold, 10);
    details.post(x, 0.72, z, 0.29, 0.57, 0.68, sandstone, 8);
    details.post(x, 1.09, z, 0.59, 0.48, 0.18, gold, 8);
    const fire = glow(soft, 0x48fffc, 3.5, 4);
    fire.position.set(x, 1.54, z);
    town.add(fire);
    landmarkLights.push(fire);
  }
  town.add(wheel, cliffs.mesh(rock), sunsetFloor(floor, stone, grid), details.mesh(), distant.mesh(rock));
  const ring = new Mesa(),
    rim = new Mesa(),
    walls = new Mesa();
  ring.block(0, -0.34, 2, 14, 0.68, 41, 0xffdb99);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++) cliff(walls, s * (11 + rand() * 4), i * 6 - 21, rand() * 13 + 1, 3.2, rand);
    tower(rim, s * 6, -15, 11);
    tower(rim, s * 8, 8, 10);
    for (const z of [-10, -4, 2, 8, 14, 20]) {
      rim.post(6.8 * s, 0.23, z, 0.68, 0.86, 0.46, ink, 8);
      crystal(rim, 6.8 * s, z, 2.3);
    }
    rim.block(s * 6.8, 0.07, 2, 0.38, 0.18, 41, gold);
  }
  gate(rim, 0, -15, 4.6);
  for (const r of [4.8, 5.06, 5.6])
    rim.put(new T.TorusGeometry(r, 0.045, 4, 60), 0, 0.02, -6, gold, 0, 0, pi / 2);
  arena.add(walls.mesh(rock), ring.mesh(stone), rim.mesh());
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(0.032),
    new T.MeshBasicMaterial({ color: 0xffd67b }),
    88,
  );
  sparks.frustumCulled = false;
  scene.add(sparks);
  const rockShot = new T.Mesh(
    new T.DodecahedronGeometry(0.49, 0),
    new T.MeshStandardMaterial({
      map: rock,
      color: 0xf49551,
      flatShading: true,
    }),
  );
  const trail = glow(soft, 0xff8a28, 1.94);
  rockShot.add(trail);
  scene.add(rockShot);
  const quake = new T.Mesh(
    new T.RingGeometry(0.92, 1, 60),
    new T.MeshBasicMaterial({
      side: T.DoubleSide,
      color: 0xffcd41,
      transparent: true,
    }),
  );
  quake.rotation.x = -pi / 2;
  scene.add(quake);
  const mat = new T.Matrix4(),
    hand = new T.Vector3();
  let fist: T.Object3D | undefined;
  return {
    dispose() {
      sparks.dispose();
    },
    step(t: number, c: T.Camera, tier: number, body: T.Group) {
      const v = g.harbor;
      sky.position.copy(c.position);
      scene.fog!.color.setHex(0xcf7679);
      (scene.fog as T.FogExp2).density = tier > 2 ? 0.024 : 0.019;
      town.visible = !!v;
      arena.visible = !v;
      if (v) {
        town.scale.x = v.flip ? -1 : 1;
        town.position.x = v.flip ? 20 * tile : 0;
        wheel.rotation.z = t * 0.12 + (v.stage * pi) / 5;
        gems.forEach((s, i) => (s.visible = i < v.stage));
        landmarkLights.forEach((l, i) => (l.visible = v.stage >= (i + 1) * 3));
        for (const { obj, k, n } of slabs) {
          const target = spans[k];
          const ready = k === ":" ? v.shortcut : v.stage >= target;
          const part = k === "~" && v.device === "steps" && n < v.notes;
          obj.visible = ready || part;
          if (!obj.visible) continue;
          const earnedSlab = k === "~" && n < 2;
          const u =
            !earnedSlab && ready && v.stage === target && v.reveal
              ? clamp((2.48 - v.reveal - (k === "~" ? 0 : n * 0.46)) / 0.8, 0, 1)
              : 1;
          obj.position.y = -8 * (1 - u) ** 3 + 0.26 * Math.sin(pi * u);
          obj.rotation.x = (1 - u) * 0.58;
        }
      }
      sparks.count = tier > 2 ? 32 : 88;
      for (let i = 0; i < sparks.count; i++)
        sparks.setMatrixAt(
          i,
          mat.makeTranslation(
            c.position.x + ((i * 6.71 + t * 0.74) % 26) - 13,
            ((i * 1.89 + t * 0.42) % 9) - 0.4,
            c.position.z + ((i * 8.23 + t * 0.12) % 26) - 13,
          ),
        );
      sparks.instanceMatrix.needsUpdate = true;
      const strike = g.phase === "fight",
        dt = g.beat - g.warn;
      const bounce = g.duration > g.warn + 1.4 && dt >= 0 && dt <= 0.36;
      rockShot.visible =
        strike && ((g.attack === "fire" && (dt <= 0 || bounce)) || (g.attack === "bomb" && dt <= 0));
      if (rockShot.visible) {
        fist ??= body.getObjectByName("RightHand");
        (fist ?? body).getWorldPosition(hand);
        const u = clamp(1 + dt / 0.73, 0, 1);
        if (g.attack === "bomb") rockShot.position.set(g.aimX, 9 - 8.6 * u * u, g.aimZ);
        else if (bounce) rockShot.position.set(g.x, 1.25, g.z).lerp(hand.set(g.bx, 2.3, g.bz), dt / 0.36);
        else {
          rockShot.position.copy(hand).lerp(hand.set(g.aimX, 1, g.aimZ), u);
          rockShot.position.y += 0.82 * Math.sin(pi * u);
        }
        rockShot.rotation.set(t * 6, t * 4, 0);
        trail.material.color.setHex(bounce ? turquoise : 0xff8822);
      }
      quake.visible = strike && g.attack === "tail" && dt > -0.56 && dt < 0.34;
      if (quake.visible) {
        quake.position.set(g.bx, 0.09, g.bz);
        quake.scale.setScalar((dt + 0.56) * 7.3);
        quake.material.opacity = clamp(1 - dt * 3, 0, 1);
      }
    },
  };
}
