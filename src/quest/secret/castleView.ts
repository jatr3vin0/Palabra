import * as T from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { Night, masonry } from "./towerView";
import { tile } from "./vault";
import { clamp, glow, painted, pi, rng, shade } from "./valley";
import { Actor, type Art } from "./load";
import { lantern, relic } from "./ravineProps";
import type { Game } from "./game";

// Three small batched finds, shared across all rooms. The two broken edges
// have opposite orientations, so the wheel can be recognized before assembly.
function treasure() {
  const wheel = new Night(),
    weight = new Night(),
    bell = new Night();
  wheel.put(new T.TorusGeometry(0.4, 0.065, 6, 20, pi), 0, 0, 0, 0xffca60);
  for (let i = 0; i <= 8; i++) {
    const a = (i * pi) / 8;
    wheel.block(0.48 * Math.cos(a), 0.48 * Math.sin(a), 0, 0.105, 0.12, 0.105, 0xffda79, a);
    if (i % 2 === 0) wheel.block(0.22 * Math.cos(a), 0.22 * Math.sin(a), 0, 0.4, 0.054, 0.06, 0xffbb52, a);
  }
  wheel.put(new T.TorusGeometry(0.092, 0.045, 6, 12), 0, 0, 0, 0xffc960);
  wheel.put(new T.OctahedronGeometry(0.092), 0, 0, 0.03, 0x60ffff);
  for (const b of [weight, bell]) {
    b.put(new T.TorusGeometry(0.106, 0.036, 6, 16), 0, 0.27, 0, 0xffe18b);
    b.post(0, -0.02, 0, 0.19, 0.32, 0.44, 0xd59142, 10);
    b.post(0, -0.23, 0, 0.34, 0.36, 0.085, 0xffd475, 12);
    b.post(0, 0.19, 0, 0.21, 0.22, 0.057, 0xffd475, 12);
    b.block(0, -0.02, 0.27, 0.152, 0.152, 0.054, 0x91ffff, pi / 4);
  }
  bell.post(0, -0.31, 0, 0.08, 0.065, 0.12, 0xffd475, 8);
  weight.block(0, -0.29, 0, 0.69, 0.11, 0.69, 0x825443);
  return [wheel.mesh(), weight.mesh(), bell.mesh()];
}

// Pointed arches and a tracery window, repeated from one small painted pane.
// Floor and walls share a camera lantern and a pulse of lightning. No shadow maps.
function tracery() {
  const map = painted(512, (c) => {
    const r = rng(260);
    c.beginPath();
    c.moveTo(34, 508);
    c.lineTo(34, 197);
    c.bezierCurveTo(34, 94, 164, 42, 256, 3);
    c.bezierCurveTo(348, 42, 478, 94, 478, 197);
    c.lineTo(478, 508);
    c.closePath();
    c.clip();
    c.fillStyle = "#0c111c";
    c.fillRect(0, 0, 512, 512);
    const colors = ["#1d617b", "#164359", "#2984a7", "#7ad1df", "#c2ffff", "#76aac4"];
    for (let y = 16; y < 552; y += 34)
      for (let x = y % 68 === 16 ? 0 : 43; x < 580; x += 86) {
        c.beginPath();
        c.moveTo(x, y - 33);
        c.lineTo(x + 40, y);
        c.lineTo(x, y + 33);
        c.lineTo(x - 40, y);
        c.fillStyle = colors[Math.floor(r() * 6)];
        c.fill();
      }
    c.fillStyle = "#111829";
    for (const x of [40, 180, 316, 456]) c.fillRect(x, 32, 16, 490);
    for (const y of [223, 405]) c.fillRect(24, y, 470, 9);
    c.translate(256, 158);
    c.scale(2, 1);
    const disc = (x: number, y: number, a: number, t: string) => {
      c.beginPath();
      c.arc(x, y, a, 0, 2 * pi);
      c.fillStyle = t;
      c.fill();
      c.strokeStyle = "#142039";
      c.lineWidth = 4;
      c.stroke();
    };
    disc(0, 0, 89, "#e3b667");
    disc(0, 0, 82, "#152434");
    for (let i = 0; i < 10; i++) {
      c.rotate(pi / 5);
      disc(0, -51, 17, i % 2 ? "#afffff" : "#31b4c5");
    }
    disc(0, 0, 34, "#fff6bb");
    disc(0, -8, 11, "#191828");
    c.fillStyle = "#191828";
    c.beginPath();
    c.moveTo(0, -8);
    c.lineTo(10, 20);
    c.lineTo(-10, 20);
    c.fill();
  });
  return new T.Mesh(new T.PlaneGeometry(1.86, 3.84), new T.MeshBasicMaterial({ map, alphaTest: 0.55 }));
}
const stone = 0x645a66,
  bronze = 0xc58643;
function arch() {
  const b = new Night();
  for (const s of [-1, 1]) {
    b.post(s * 2, 1.61, 0, 0.225, 0.27, 3.32, stone, 8);
    for (const [y, w] of [
      [0.18, 0.35],
      [0.44, 0.32],
      [2.53, 0.25],
      [2.81, 0.34],
      [3, 0.39],
    ]) {
      b.post(s * 2, y, 0, w, w + 0.028, 0.22, y === 2.53 ? bronze : 0x827179, 8);
    }
    for (let i = 0; i < 7; i++) {
      const a = ((i + 0.5) * pi) / 14;
      b.block(
        s * 2 * Math.cos(a),
        3 + 2 * Math.sin(a),
        0,
        0.52,
        0.445,
        0.48,
        i === 6 ? bronze : i % 2 ? stone : 0x837381,
        s * a,
      );
    }
  }
  b.block(0, 5, 0, 0.54, 0.64, 0.59, 0x4f4858, pi / 4);
  b.block(0, 5, 0.32, 0.29, 0.29, 0.035, 0xe9b262, pi / 4, 0, false);
  return b.mesh();
}
function links() {
  const b = new Night();
  for (let i = 0; i < 11; i++)
    b.put(
      new T.TorusGeometry(0.095, 0.028, 4, 8).scale(1, 1.7, 1),
      0,
      5.65 - 0.235 * i,
      0,
      i % 2 ? 0x936945 : 0x50434a,
      0,
      (i * pi) / 2,
    );
  lantern(b, 0, 2.89, 0);
  return b.mesh();
}
function wallHanging() {
  const b = new Night();
  b.block(0, 3.19, 0, 1.46, 0.08, 0.12, bronze);
  for (let i = -4; i <= 4; i++) {
    const h = 2.51 - 0.16 * Math.abs(i);
    b.block(
      i * 0.134,
      3.14 - h / 2,
      0.05 * Math.cos(i * 1.7),
      0.14,
      h,
      0.04,
      Math.abs(i) === 4 ? 0xb8893e : i % 2 ? 0x5e0f25 : 0x87122e,
    );
  }
  b.put(new T.TorusGeometry(0.206, 0.042, 5, 17), 0, 2.51, 0.13, 0xf6ae59);
  b.block(0, 1.86, 0.13, 0.103, 0.94, 0.051, bronze);
  b.block(0.125, 1.55, 0.13, 0.27, 0.15, 0.06, bronze);
  return b.mesh();
}
function rubble() {
  const b = new Night(),
    r = rng(718);
  for (let j = 0; j < 9; j++) {
    b.put(
      new T.DodecahedronGeometry(0.041 + r() * 0.18).scale(1.33, 0.69, 1),
      r() * 3.8 - 1.9,
      0,
      r() * 0.55,
      0x615968,
      r(),
      r(),
    );
  }
  for (let i = 0; i < 4; i++) {
    const h = 0.11 + r() * 0.37,
      x = 0.246 * i - 0.34;
    b.post(x, h / 2, 0.29, 0.06, 0.087, h, 0xd6af8c, 6);
    b.put(new T.OctahedronGeometry(0.056).scale(1, 2.1, 1), x, h + 0.076, 0.29, 0xffbf61, 0, 0, 0, false);
  }
  return b.mesh();
}
function battlement() {
  const b = new Night();
  b.post(0, 5, 0, 2.2, 2.85, 12, 0x464659, 10);
  for (let i = 0; i < 5; i++) {
    const w = 2.87 - i * 0.12;
    b.post(0, 0.51 + i * 2.21, 0, w, w + 0.12, 0.23, 0x534556, 10);
  }
  b.post(0, 11, 0, 2.65, 2.15, 1.08, 0x70646a, 10);
  for (let j = 0; j < 10; j++) {
    const a = (pi * j) / 5;
    b.block(Math.sin(a) * 2.28, 11.95, Math.cos(a) * 2.28, 0.97, 1.4, 0.64, stone, 0, a);
    for (let i = 0; i < 3; i++) {
      const y = 2.3 + i * 3;
      b.block(
        Math.sin(a) * (2.69 - i * 0.16),
        y,
        Math.cos(a) * (2.69 - i * 0.16),
        0.2,
        1.24,
        0.15,
        j % 2 ? 0xffb755 : 0x24283c,
        0,
        a,
        false,
      );
    }
  }
  b.post(0, 15, 0, 0.03, 2.25, 7, 0x21213b, 10);
  b.post(0, 18.62, 0, 0.019, 0.14, 1, bronze, 5);
  return b.mesh();
}
function lampMaterial(o: ReturnType<Night["mesh"]>, u: { value: T.Vector3 }, flash: { value: number }) {
  o.material.onBeforeCompile = (s) => {
    s.uniforms.torch = u;
    s.uniforms.flash = flash;
    s.vertexShader =
      "varying vec3 hallEye;\n" +
      s.vertexShader.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nhallEye=mvPosition.xyz;",
      );
    s.fragmentShader =
      "varying vec3 hallEye;uniform vec3 torch;uniform float flash;\n" +
      s.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
    float d=length(hallEye);
    float a=exp(-d*.46)*(.19+1.1*smoothstep(.31,.985,-hallEye.z/max(.1,d)));
    a*=.9;
    vec3 moon=vec3(.025,.055,.115)+vec3(.27,.48,.63)*flash;
    outgoingLight=outgoingLight*(moon+torch*a*2.2)+torch*.018*a;
    #include <opaque_fragment>`,
      );
  };
  return o;
}
export function giantSize(actor: Actor) {
  actor.step(0.016);
  actor.body.updateMatrixWorld(true);
  const b = new T.Box3().setFromObject(actor.body, true);
  return 4.38 / Math.max(0.1, b.max.y - b.min.y);
}
export function castleWorld(
  scene: T.Scene,
  wild: T.Group,
  arena: T.Group,
  soft: T.Texture,
  g: Game,
  art: Art,
) {
  const wall = new Night(),
    floor = new Night(),
    m = masonry(),
    iron = new Night(),
    drop = new Night(),
    rug = new Night();
  const tint = { value: new T.Vector3() },
    flash = { value: 0 };
  wall.block(0, 2.84, 0, tile + 0.025, 5.92, 0.29, 0xfbfcff, 0, 0, false);
  wall.block(0, 0.22, 0.125, tile, 0.46, 0.22, 0x908ca5);
  wall.block(0, 4.56, 0.18, tile, 0.16, 0.27, 0xbab6c8);
  floor.block(0, -0.16, 0, tile + 0.01, 0.32, tile + 0.01, 0xeae9f2, 0, 0, false);
  for (const s of [-1, 1]) {
    rug.block(s * 0.87, 0.018, 0, 0.07, 0.016, tile, bronze);
    rug.block(s * 0.99, 0.018, 0, 0.024, 0.016, tile, bronze);
  }
  rug.block(0, 0.007, 0, 2.16, 0.012, tile, 0x692035);
  for (let i = -5; i <= 5; i++) iron.post(i * 0.405, 2.38, 0, 0.045, 0.089, 4.85, 0x5a5365, 5);
  for (let i = 0; i < 3; i++) iron.block(0, 0.42 + 1.89 * i, 0, 4.44, 0.14, 0.2, bronze);
  for (let i = 0; i < 13; i++)
    drop.block(0, -0.14, 1.91 - i * 0.32, 3.71, 0.24, 0.29, i % 2 ? 0x90634a : 0x714330);
  for (const s of [-1, 1]) drop.block(1.54 * s, 0, 0, 0.13, 0.09, 4.35, bronze);
  const all: T.InstancedMesh[] = [],
    obj = new T.Object3D();
  const pool = (o: T.Mesh, max: number) => {
    const a = new T.InstancedMesh(o.geometry, o.material, max);
    all.push(a);
    a.frustumCulled = false;
    a.count = 0;
    wild.add(a);
    return a;
  };
  const place = (a: T.InstancedMesh, x: number, y: number, z: number, angle = 0, scale = 1) => {
    if (a.count >= a.instanceMatrix.count) return;
    obj.position.set(x, y, z);
    obj.rotation.y = angle;
    obj.scale.setScalar(scale);
    obj.updateMatrix();
    a.setMatrixAt(a.count++, obj.matrix);
  };
  const halls = pool(lampMaterial(wall.mesh(m), tint, flash), 300),
    paving = pool(lampMaterial(floor.mesh(art.stones), tint, flash), 160),
    ceiling = pool(lampMaterial(floor.mesh(m), tint, flash), 160),
    ribs = pool(arch(), 32),
    panes = pool(tracery(), 54),
    chains = pool(links(), 14),
    carpet = pool(rug.mesh(), 38),
    grilles = pool(iron.mesh(), 30),
    bridge = pool(drop.mesh(), 4);
  const source = new Actor({ ...art.monster, scene: clone(art.monster.scene) as T.Group });
  const scale = giantSize(source);
  source.body.scale.setScalar(scale);
  const halo = glow(soft, 0xff4219, 9, 10, 0.82),
    shadow = shade(4.9, 3.81);
  const prizes = treasure(),
    prizeLight = glow(soft, 0xffb951, 2.45, 2.45, 0.39),
    rising = iron.mesh();
  wild.add(...prizes, prizeLight, rising);
  const emblem = relic("la llave");
  wild.add(source.body, halo, shadow, emblem);
  const sparks = Array.from({ length: 10 }, () => glow(soft, 0xff8f38, 3.5, 4.5, 0.85));
  wild.add(...sparks);
  const castle = battlement(),
    posts: T.Mesh[] = [],
    people: Actor[] = [];
  const ground = new Night();
  ground.block(0, -0.2, 0, 32, 0.39, 55, 0xbcb6b9, 0, 0, false);
  arena.add(ground.mesh(art.stones));
  const trim = new Night();
  for (const s of [-1, 1]) {
    trim.block(s * 6.83, 0.28, -3, 0.41, 0.56, 37, 0x66504c);
    for (let j = 0; j < 5; j++) {
      const x = s * 6.28,
        z = -17 + j * 8;
      trim.post(x, 0.92, z, 0.24, 0.49, 1.86, 0x483440, 6);
      trim.post(x, 1.97, z, 0.61, 0.27, 0.46, bronze, 7);
      trim.put(new T.OctahedronGeometry(0.47).scale(0.8, 1.67, 0.8), x, 2.49, z, 0xff9f49, 0, 0, 0, false);
    }
    for (let j = 0; j < 34; j++)
      trim.block(s * 4.88, 0.006, -15 + j * 0.91, 0.19, 0.013, 0.59, bronze, 0, pi / 4);
  }
  const ring = new T.Mesh(
    new T.RingGeometry(4.9, 5.01, 64),
    new T.MeshBasicMaterial({ color: 0xae7445, side: T.DoubleSide }),
  );
  ring.rotation.x = -pi / 2;
  ring.position.set(0, 0.012, -6.27);
  arena.add(trim.mesh(), ring);
  const courtyard = new Night();
  for (const s of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const a = castle.clone();
      a.position.set(9 * s, 0, -17 + j * 8);
      arena.add(a);
      posts.push(a);
      const lamp = glow(soft, 0xfc702e, 4.1, 5.6, 0.72);
      lamp.position.set(6.22 * s, 2, -17 + j * 8);
      arena.add(lamp);
    }
    courtyard.block(10 * s, 4, 0, 1, 9, 40, 0x5f5f76);
    const saved = new Actor({
      ...art.guest!,
      scene: clone((s === 1 ? art.guest! : art.player).scene) as T.Group,
      animations: (s === 1 ? art.guest! : art.player).animations,
    });
    saved.body.traverse((o) => {
      if (o.userData.piece) o.visible = false;
    });
    people.push(saved);
    arena.add(saved.body);
  }
  arena.add(courtyard.mesh(m));
  const gateway = arch();
  gateway.scale.setScalar(1.57);
  gateway.position.z = 11.9;
  arena.add(gateway);
  const banners = pool(wallHanging(), 36),
    pebbles = pool(rubble(), 16);
  const lamps: T.Vector3[] = [];
  let last = "";
  return {
    dispose() {
      for (const mesh of all) mesh.dispose();
    },
    step(t: number, dt: number, tier: number) {
      const v = g.castle,
        mist = scene.fog as T.FogExp2;
      if (!v) {
        scene.background = null;
        const victory =
          g.phase === "flee"
            ? clamp(g.age * 0.59, 0, 1)
            : ["door", "opening", "gate", "win"].includes(g.phase)
              ? 1
              : 0;
        mist.color.setHex(victory > 0.5 ? 0x75536a : 0x211831);
        mist.density = 0.036;
        for (const [i, a] of posts.entries()) {
          a.rotation.z = (i < 5 ? 1 : -1) * victory * (0.12 + (i % 3) * 0.22);
          a.position.y = -victory * (5 + (i % 4) * 1.8);
        }
        for (const [j, p] of people.entries()) {
          p.body.visible = victory > 0;
          if (!p.body.visible) continue;
          p.body.position.set((j ? 1 : -1) * (2.18 + victory * 1.67), 0, -12.5 + victory * 5.8);
          p.body.rotation.y = (j ? -1 : 1) * 0.44;
          p.play(victory === 1 ? "Idle" : "Run", 1.06);
          p.step(dt);
        }
        return;
      }
      for (const part of prizes) part.visible = false;
      if (v.showPart > 0 && v.foundPart >= 0 && v.bench) {
        const piece = prizes[v.bench.kind === "wheel" ? 0 : v.bench.kind === "scale" ? 1 : 2];
        const m = v.parts[v.foundPart],
          u = 1 - v.showPart / 1.35;
        const turn = Math.atan2(v.x - m.x, v.z - m.z);
        piece.visible = true;
        piece.rotation.set(0.13, turn + Math.sin(u * 2 * pi) * 0.59, v.foundPart === 0 ? 0.24 : -0.24);
        piece.position.set(m.x, 0.71 + 1.18 * Math.sin(u * pi * 0.87), m.z);
        piece.scale.setScalar(Math.min(1, u * 6, (1 - u) * 6));
        prizeLight.visible = true;
        prizeLight.position.copy(piece.position);
      } else prizeLight.visible = false;
      // The player sees the bars slide as the mechanism catches.
      rising.visible = v.span === 16 && v.sector === 0 && (v.sealed || (v.lift > 0 && v.count === 0));
      if (rising.visible) {
        rising.position.set(
          v.start.x,
          v.sealed ? 0 : 5.6 * (1 - v.lift * v.lift),
          v.row(0) * tile - 4.55 * tile,
        );
      }
      const row = Math.round(v.z / tile),
        col = Math.round(v.x / tile),
        code = [row, col, tier, v.count, v.openPass].join(",");
      const lit = v.ward || v.hintTime > 0;
      flash.value = Math.pow(Math.max(0, Math.sin(t * 0.76)), 85) * 0.73 + v.lift * 0.84;
      tint.value.set(
        v.onWatch ? 2.82 : lit ? 0.52 : 1.58,
        v.onWatch ? 0.14 : lit ? 1.64 : 0.69,
        v.onWatch ? 0.08 : lit ? 2.12 : 0.32,
      );
      scene.background = mist.color;
      mist.density = 0.076 + tier * 0.006;
      mist.color.setHex(
        v.onWatch ? 0x260a13 : v.sector >= 10 ? 0x171729 : v.sector >= 5 ? 0x112236 : 0x060712,
      );
      if (last !== code) {
        last = code;
        for (const a of all) a.count = 0;
        lamps.length = 0;
        const span = [8, 7, 6, 5, 4][tier];
        for (let y = row - span; y <= row + span; y++)
          for (let x = col - span; x <= col + span; x++) {
            const k = v.map[y]?.[x];
            if (!k || k === "#") continue;
            const X = x * tile,
              Z = y * tile;
            const area = v.area({ x: X, z: Z }),
              depth = v.row(area) - y;
            const court = area >= 5 && area <= 10;
            if (k === "+" && area !== 0 && !v.floor(X, Z)) place(grilles, X, 0, Z + tile * 0.45);
            if (k === ":") {
              if (v.floor(X, Z)) place(bridge, X, 0, Z);
              else {
                place(chains, X - tile * 0.45, 0, Z);
                place(chains, X + tile * 0.45, 0, Z);
              }
            } else if (k === "=" && area % 3 === 2) {
              if (v.count > area) place(bridge, X, 0, Z);
            } else place(paving, X, 0, Z);
            if (!court) place(ceiling, X, 5.89, Z);
            if (area >= 10 && x === 12 && depth < 19) place(carpet, X, 0, Z);
            const open = (a: number, b: number) => v.map[b]?.[a] && v.map[b][a] !== "#";
            for (const [dx, dz, angle] of [
              [1, 0, -pi / 2],
              [-1, 0, pi / 2],
              [0, 1, pi],
              [0, -1, 0],
            ]) {
              if (open(x + dx, y + dz)) continue;
              const solid = (y + x + dx + dz + area) % 4;
              place(halls, X + dx * tile * 0.52, 0, Z + dz * tile * 0.52, angle);
              if (court && tier < 3) place(halls, X + dx * tile * 0.52, 5.81, Z + dz * tile * 0.52, angle);
              if ((depth === v.span - 3 && dx) || (depth === 4 && dz === -1 && x === 12)) {
                place(chains, X + dx * tile * 0.353, 0, Z + dz * tile * 0.353);
                lamps.push(new T.Vector3(X + dx * tile * 0.353, 2.89, Z + dz * tile * 0.353));
              }
              if (solid === 2 && depth % 2 === 0 && tier < 4)
                place(pebbles, X + dx * tile * 0.439, 0, Z + dz * tile * 0.439, angle);
              if ((area > 3 && solid === 1 && depth !== 4) || (depth === v.span - 6 && dx))
                place(banners, X + dx * tile * 0.45, 0, Z + dz * tile * 0.45, angle);
              if ((solid === 0 && depth !== 4) || (depth === 4 && dz === -1 && x === 12) || k === "A") {
                place(panes, X + dx * tile * 0.47, 2.66, Z + dz * tile * 0.47, angle);
                if (area < 5 || area % 3 === 1)
                  place(grilles, X + dx * tile * 0.445, 0, Z + dz * tile * 0.445, angle, 0.92);
              }
            }
            if ((depth % 4 === 2 || depth === 0) && !open(x - 1, y) && !open(x + 1, y) && k !== "=") {
              place(ribs, X, 0, Z);
              if (depth % 8 === 2) {
                place(chains, X - 1.5, 0, Z);
                lamps.push(new T.Vector3(X - 1.5, 2.89, Z));
              }
            }
          }
        for (const a of all) if (a.count) a.instanceMatrix.needsUpdate = true;
      }
      for (const [i, a] of sparks.entries()) {
        a.visible = i < lamps.length && i < 10 - tier * 2;
        if (a.visible) {
          a.position.copy(lamps[i]);
          a.material.opacity = 0.71 + 0.09 * Math.sin(7 * t + i);
        }
      }
      const stalk = v.onWatch || (v.sector === 0 && v.depth < 4);
      source.body.visible = halo.visible = shadow.visible = stalk;
      if (stalk) {
        const pos = v.hunter;
        const z = v.onWatch ? pos.z : (v.row(0) - 6) * tile;
        source.body.position.set(pos.x, 0, z);
        source.body.rotation.y = Math.atan2(v.x - pos.x, v.z - z);
        source.play(
          !v.onWatch ? "Look Around" : v.advance > 0.59 ? "Ground Slam" : "Walk",
          !v.onWatch ? 3 : v.advance > 0.59 ? 1.67 : 1.22,
          v.advance < 0.59,
        );
        source.step(dt);
        shadow.position.set(pos.x, 0.037, z);
        halo.position.set(pos.x, 2.42, z - 1.5);
      }
      emblem.visible = v.listening;
      if (v.listening) {
        emblem.position.set(v.gate.x, 1.46 + 0.12 * Math.sin(3 * t), v.gate.z + 0.48);
        emblem.rotation.set(0, 0.48 * Math.sin(t * 1.12), -0.58);
        emblem.scale.setScalar(1.46);
      }
    },
  };
}

// The giant falls with the prison. The other guardians still flee.
export function despair(g: Game, dragon: Actor) {
  const p = g.phase,
    boss = dragon.body;

  const attack = p === "fight" && g.attack !== "rest";
  const u = attack ? clamp(g.beat / g.warn, 0, 1.5) : 0;
  const rushing = attack && g.attack === "charge";
  const intro = p === "arrive" ? clamp(1 - g.age / 2.36, 0, 1) : 0;
  const clip =
    p === "flee"
      ? "Death"
      : intro
        ? "Walk"
        : p === "arrive"
          ? "Beat Chest"
          : g.recoil > 0 || p === "stagger"
            ? "Hit"
            : !attack
              ? "Idle"
              : rushing && u < 0.59
                ? "Run"
                : g.attack === "howl"
                  ? "Roar"
                  : g.attack === "tail"
                    ? "Stomp"
                    : g.attack === "bite"
                      ? "Sword Swing"
                      : "Ground Slam";
  const lunge = rushing
    ? clamp(u / 0.85, 0, 1) * (1 - clamp((u - 1) / 0.46, 0, 1))
    : Math.sin(pi * clamp((u - 0.43) / 1.06, 0, 1)) * 0.5;
  boss.position.z = g.z - 6.16 - intro * 6.64 + 1.34 * lunge - 1.44 * g.recoil;
  boss.position.x = g.bx + (rushing ? clamp(g.aimX - g.bx, -2, 2) * lunge : 0);
  boss.rotation.y = Math.atan2(g.x - boss.position.x, g.z - boss.position.z);
  dragon.play(
    clip,
    clip === "Hit"
      ? 0.48
      : clip === "Walk"
        ? 1.19
        : clip === "Run"
          ? 0.79
          : p === "flee"
            ? 2.45
            : clip === "Ground Slam"
              ? 1.42
              : attack
                ? g.warn * 1.46
                : 2.16,
    clip === "Idle" || clip === "Walk" || clip === "Run",
  );
}
