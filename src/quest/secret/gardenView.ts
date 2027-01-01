import * as T from "three";
import { Night } from "./towerView";
import { pi, tau, clamp, painted, glow, rng } from "./valley";
import { tile } from "./vault";
import { shore, dusk } from "./gardenPlan";
import type { Game } from "./game";

const brass = 0xc99258,
  brim = 0xffdc94,
  pearl = 0xcdffff,
  blue = 0x254267,
  ink = 0x171934;
const ring = (b: Night, r: number, w: number, y: number, color: number, flat = false, z = 0) =>
  b.put(new T.TorusGeometry(r, w, 5, 44), 0, y, z, color, 0, 0, flat ? pi / 2 : 0, false);

function vaultOfStars() {
  const r = rng(178);
  const map = painted(1024, (c, n) => {
    const grad = c.createLinearGradient(0, n * 0.18, 0, n * 0.55);
    ["#0c0b2a", "#181544", "#32386f", "#4785ae", "#a5f0d7"].forEach((s, i) => grad.addColorStop(i / 4, s));
    c.fillStyle = grad;
    c.fillRect(0, 0, n, n);
    c.globalCompositeOperation = "screen";
    for (let k = 0; k < 3; k++)
      for (let x = 0; x < n; x++) {
        const a = (x / n) * tau,
          h = 410 + 23 * Math.cos(a * 3 + k * 0.28) + 11 * Math.sin(a * 7) + 8 * k;
        const g = c.createLinearGradient(0, h - 114, 0, h + 26);
        g.addColorStop(0, "#147e6f00");
        g.addColorStop(0.72, k === 2 ? "#845bb428" : "#32e7b438");
        g.addColorStop(1, "#327bed00");
        c.globalAlpha = 0.47 + r() * 0.29 + 0.2 * Math.sin(a * 16);
        c.fillStyle = g;
        c.fillRect(x, h - 114, 1, 141);
      }
    for (let i = 0; i < 1800; i++) {
      const x = r() * n,
        y = r() * 480;
      c.globalAlpha = r() * 0.74 + 0.23;
      c.fillStyle = "#fffacf";
      c.fillRect(x, y, 1.1, 1.1);
      if (i % 23 === 0) {
        c.fillRect(x - 2, y, 5, 0.7);
        c.fillRect(x, y - 2, 0.72, 5);
      }
    }
    c.globalAlpha = 1;
    c.globalCompositeOperation = "source-over";
    for (let i = 0; i < 4; i++) {
      c.fillStyle = ["#617daf", "#485998", "#383d75", "#222853"][i];
      c.beginPath();
      c.moveTo(0, 569);
      for (let x = 0; x <= n; x++) {
        const a = (tau * x) / n,
          y = 482 + i * 11 - 19 * Math.sin(a * 10 + i) - 12 * Math.cos(a * 23 + i * 0.5) - r() * 5;
        c.lineTo(x, y);
      }
      c.lineTo(n, 570);
      c.fill();
    }
  });
  const sky = new T.Mesh(
    new T.SphereGeometry(117, 48, 24),
    new T.MeshBasicMaterial({ side: T.BackSide, map, fog: false, depthWrite: false }),
  );
  sky.renderOrder = -9;
  const moonMap = painted(384, (c, n) => {
    c.fillStyle = "#fff2c9";
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 375; i++) {
      c.fillStyle = i % 2 ? "#f6b37b18" : "#a4729d12";
      c.beginPath();
      c.arc(r() * n, r() * n, r() ** 3 * 48, 0, tau);
      c.fill();
    }
    const g = c.createLinearGradient(0, 0, n, n);
    g.addColorStop(0.25, "#ffffe7df");
    g.addColorStop(0.87, "#ffefd722");
    c.fillStyle = g;
    c.fillRect(0, 0, n, n);
  });
  const moon = new T.Mesh(
    new T.CircleGeometry(9.4, 54),
    new T.MeshBasicMaterial({ map: moonMap, fog: false }),
  );
  moon.position.set(13, 18, -80);
  sky.add(moon);
  return sky;
}
function flagstones() {
  const r = rng(46);
  const texture = painted(512, (c, n) => {
    c.fillStyle = "#122039";
    c.fillRect(0, 0, n, n);
    for (let j = 0; j < 6; j++)
      for (let k = -1; k < 4; k++) {
        const w = n / 4,
          h = n / 6,
          x = w * (k + (j % 2) * 0.5),
          y = h * j;
        const g = c.createLinearGradient(x, y, x + 21, y + h);
        g.addColorStop(0, "#718eb2");
        g.addColorStop(0.045, "#486587");
        g.addColorStop(0.78, "#395171");
        g.addColorStop(1, "#233652");
        c.globalAlpha = 0.58 + 0.41 * r();
        c.fillStyle = g;
        c.beginPath();
        c.moveTo(x + 7, y + 1);
        c.lineTo(x + w - 5, y + 1);
        c.lineTo(x + w - 1, y + 7);
        c.lineTo(x + w - 1, y + h - 4);
        c.lineTo(x + w - 5, y + h - 1);
        c.lineTo(x + 1, y + h - 1);
        c.lineTo(x + 1, y + 6);
        c.fill();
      }
    c.globalAlpha = 1;
    for (let i = 0; i < 23500; i++) {
      c.fillStyle = i % 2 ? "#221b3728" : "#cfe5ff1c";
      c.fillRect(r() * n, r() * n, r() * 5, r() * 2);
    }
    c.strokeStyle = "#a8b5d077";
    c.lineWidth = 3;
    c.translate(n / 2, n / 2);
    c.rotate(pi / 4);
    c.strokeRect(-78, -78, 156, 156);
    c.strokeRect(-68, -68, 136, 136);
    c.beginPath();
    c.arc(0, 0, 46, 0, tau);
    c.stroke();
  });
  const m = new Night();
  m.block(0, -0.45, 0, tile, 0.9, tile, 0xffffff, 0, 0, false);
  return m.mesh(texture);
}
function branchTree(tint: number) {
  const b = new Night(),
    r = rng(tint);
  const stem = (a: T.Vector3, bend: T.Vector3, end: T.Vector3, radius: number) => {
    const path = new T.QuadraticBezierCurve3(a, bend, end);
    b.put(new T.TubeGeometry(path, 5, radius, 6, false), 0, 0, 0, 0x392842);
  };
  stem(new T.Vector3(0, -1, 0), new T.Vector3(-1.5, 3, 0), new T.Vector3(0, 6, 0.5), 0.53);
  for (let i = 0; i < 6; i++) {
    const a = i * 2.4,
      x = Math.cos(a) * (2 + r() * 1.9),
      z = Math.sin(a) * (2 + r() * 1.9),
      h = 5.9 + r() * 2.7;
    stem(new T.Vector3(-0.56, 3.1, 0), new T.Vector3(x, 4.8, z), new T.Vector3(x, h, z), 0.16);
    for (let j = 0; j < 3; j++) {
      const crown = new T.IcosahedronGeometry(1, 0).scale(2.4, 1.24, 1.85);
      b.put(crown, x + r() - 0.5, h + j * 0.38, z + r(), j === 2 ? tint : 0x322955, r() * 0.25, r() * 3);
    }
    for (let j = 0; j < 8; j++) {
      const u = x + r() * 2.7 - 1.35,
        v = z + r() * 2.75 - 1.38,
        d = 1.4 + r() * 3.6;
      b.post(u, h - d * 0.46, v, 0.32, 0.013, d, tint, 4);
      if (j % 2) b.put(new T.OctahedronGeometry(0.088), u, h - d, v, pearl, 0, 0, 0, false);
    }
  }
  return b.mesh();
}
function pavilion() {
  const b = new Night();
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6,
      x = 3 * Math.cos(a),
      z = 3 * Math.sin(a);
    b.post(x, 2.4, z, 0.14, 0.22, 4.9, blue);
    for (const y of [0.42, 3.8, 4.4]) b.post(x, y, z, 0.24, 0.24, 0.17, brim, 8, false);
    b.post(x * 0.87, 3, z * 0.87, 0.14, 0.08, 1.05, 0xffcf86, 6, false);
  }
  for (const [h, r] of [
    [5.4, 4.65],
    [6.6, 3.4],
    [7.55, 2.3],
  ]) {
    b.post(0, h, 0, 0.48, r, 1.82, 0x49325b, 6);
    b.post(0, h - 0.89, 0, r, r, 0.13, brim, 6, false);
  }
  b.put(new T.OctahedronGeometry(0.68).scale(0.55, 1.7, 0.55), 0, 8.5, 0, brim);
  return b.mesh();
}
function arch() {
  const b = new Night();
  for (const side of [-1, 1]) {
    b.post(side * 3.65, 1.57, 0, 0.21, 0.44, 3.14, blue);
    b.post(side * 3.65, 2.9, 0, 0.31, 0.34, 0.3, brim, 10, false);
    b.put(new T.OctahedronGeometry(0.56).scale(0.73, 2, 0.73), side * 3.65, 3.83, 0, 0x7bfff2);
  }
  ring(b, 3.65, 0.12, 2.4, brass);
  ring(b, 3.38, 0.026, 2.4, pearl);
  for (let i = 0; i <= 12; i++) {
    const a = (i * pi) / 12;
    b.put(
      new T.OctahedronGeometry(i === 6 ? 0.55 : 0.165),
      Math.cos(a) * 3.4,
      2.4 + Math.sin(a) * 3.4,
      0,
      brim,
      a,
      0,
      0,
      false,
    );
  }
  return b.mesh();
}
function lantern() {
  const b = new Night();
  b.post(0, 0.35, 0, 0.13, 0.26, 1.2, blue, 6);
  b.post(0, 1.19, 0, 0.23, 0.18, 0.57, 0xffdb8d, 6, false);
  for (const h of [0.88, 1.49]) b.post(0, h, 0, 0.32, 0.31, 0.086, brass, 6);
  b.post(0, 1.69, 0, 0.03, 0.38, 0.39, ink, 6);
  b.put(new T.OctahedronGeometry(0.085), 0, 1.96, 0, brim, 0, 0, 0, false);
  return b.mesh();
}
function lilies() {
  const b = new Night();
  for (let i = 0; i < 4; i++) {
    const x = Math.sin(i * 2.4) * i * 0.57,
      z = Math.cos(i * 2.4) * i * 0.57;
    b.post(x, 0.01 * i, z, 0.54, 0.54, 0.07, 0x1a8c89, 9);
    if (i % 2 === 0)
      for (let j = 0; j < 7; j++) {
        const a = (j * tau) / 7;
        b.put(
          new T.OctahedronGeometry(0.27).scale(0.48, 1.54, 0.7),
          x + Math.cos(a) * 0.21,
          0.26,
          z + Math.sin(a) * 0.21,
          j % 2 ? 0xffb3ae : 0xc391e5,
          0.83,
          -a,
        );
      }
  }
  return b.mesh();
}

// These silhouettes mark different reaches even with the map closed.
function bloom() {
  const b = new Night();
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < 8; i++) {
      const a = ((i + j * 0.5) * tau) / 8,
        r = j ? 1.47 : 1.86;
      const petal = new T.SphereGeometry(1, 6, 4).scale(0.79, 1.85, 0.32);
      b.put(
        petal,
        Math.cos(a) * r,
        0.65 + j * 0.56,
        Math.sin(a) * r,
        j ? 0xffc1dc : 0xd468b5,
        0,
        pi / 2 - a,
        0.93 - j * 0.38,
      );
    }
  b.post(0, 0.25, 0, 1.47, 1, 0.42, 0xffba6f, 10, false);
  b.put(new T.OctahedronGeometry(0.86).scale(0.6, 1.7, 0.6), 0, 2, 0, 0xfff4a0, 0, 0, 0, false);
  return b.mesh();
}
function spire() {
  const b = new Night();
  b.post(0, 6, 0, 0.73, 2.35, 14, ink, 6);
  for (const y of [4, 8, 12]) {
    const r = 2.25 - y * 0.06;
    b.post(0, y + 0.4, 0, r, r + 0.12, 1.43, blue, 6);
    b.post(0, y + 0.68, 0, r + 0.11, r + 0.11, 0.19, brim, 6, false);
    b.post(0, y + 0.88, 0, r + 0.46, r + 0.46, 0.16, brass, 6);
  }
  b.post(0, 15, 0, 0.01, 1.9, 4.8, ink, 6);
  b.put(new T.OctahedronGeometry(0.79).scale(0.57, 2.19, 0.57), 0, 17.5, 0, pearl, 0, 0, 0, false);
  return b.mesh();
}
function stars() {
  const b = new Night();
  for (let i = 0; i < 8; i++) {
    const x = (i < 4 ? -1 : 1) * (2.3 + (i % 4) * 1.23),
      y = 4.8 + Math.sin(i * 4) * 1.4 + (i % 4) * 0.8,
      z = Math.cos(i * 9) * 2;
    b.post(x, y, z, 0.27, 0.31, 0.57, 0xffca7c, 6, false);
    b.post(x, y + 0.32, z, 0.03, 0.38, 0.18, brass, 6);
    b.post(x, y - 0.4, z, 0.09, 0.016, 0.34, brim, 5, false);
  }
  return b.mesh();
}
function lagoon() {
  // World-space ripples, with no reflection pass or full-screen postprocess.
  const material = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, dawn: { value: 0 } },
    vertexShader: `varying vec3 p;
 void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 p;uniform float time,dawn;
 void main(){
 vec3 v=normalize(cameraPosition-p);
 float a=sin(p.z*5.3+sin(3.*p.x+p.z+time)+time);
 float b=sin(12.*p.z-p.x*2.+sin(p.x+time)+a*2.+time);
 float w=.5+a*.24+b*.26;
 float stripe=max(0.,1.-abs(v.x+.16*v.z+.16*(w-.5))*6.)*max(0.,v.z);
 vec3 c=mix(vec3(.018,.06,.14),vec3(.19,.45,.55),pow(1.-abs(v.y),6.));
 c+=w*vec3(.01,.10,.13)+stripe*stripe*(.28+w)*vec3(.85,.65,.36);
 c+=smoothstep(.95,1.,w)*vec3(.06,.31,.23);
 gl_FragColor=vec4(c+vec3(.17,.035,.05)*dawn,1.);
 }`,
  });
  const sea = new T.Mesh(new T.PlaneGeometry(216, 216), material);
  sea.rotation.x = -pi / 2;
  return sea;
}
function astrolabe() {
  const b = new Night();
  for (let i = 0; i < 3; i++) ring(b, 4.6 + i * 0.63, i === 1 ? 0.12 : 0.04, 0, i === 1 ? brass : brim);
  for (let k = 0; k < 24; k++) {
    const a = (k * tau) / 24;
    b.put(
      new T.OctahedronGeometry(0.39).scale(0.5, k % 3 === 0 ? 2.72 : 1.14, 0.55),
      Math.cos(a) * 5.36,
      Math.sin(a) * 5.36,
      0,
      k % 3 === 0 ? pearl : brim,
      a - pi / 2,
      0,
      0,
      false,
    );
  }
  const o = b.mesh();
  o.position.set(0, 3.2, -13);
  return o;
}
export function gardenView(scene: T.Scene, wild: T.Group, arena: T.Group, soft: T.Texture, g: Game) {
  const sky = vaultOfStars(),
    sea = lagoon(),
    orb = astrolabe(),
    halo = glow(soft, 0xffda9c, 49, 49, 0.8);
  halo.position.set(13, 18, -80);
  sky.add(halo);
  scene.add(sky, sea);
  const sunrise = glow(soft, 0xffc194, 27, 18, 0.86);
  sunrise.position.set(0, 2, -14);
  arena.add(sunrise);
  const b = new Night();
  b.post(0, -0.6, 1, 22, 22.5, 1.18, 0x29395e, 48);
  for (let i = 1; i <= 7; i++) ring(b, i * 2.95, 0.025, 0.007, i % 3 ? 0x657ab1 : brim, true, 1);
  for (let i = 0; i < 24; i++) {
    const a = (i * tau) / 24;
    b.block(8.9 * Math.cos(a), 0.009, 1 + 8.9 * Math.sin(a), 0.76, 0.02, 0.76, brass, 0, pi / 4 - a);
    if (i % 3 === 0 || Math.abs(Math.cos(a)) < 0.3) continue;
    const x = Math.cos(a) * 17,
      z = Math.sin(a) * 17;
    b.post(x, 4, z, 0.39, 1.02, 11, blue, 7);
    b.post(x, 9.3, z, 0.81, 0.81, 0.36, brim, 7, false);
    b.put(new T.OctahedronGeometry(0.84).scale(0.68, 2, 0.68), x, 10.8, z, 0x95fefa);
  }
  const court = b.mesh(),
    passage = arch();
  passage.position.z = -11.5;
  arena.add(court, orb, passage);
  const pools: T.InstancedMesh[] = [];
  const pool = (mesh: T.Mesh, n: number) => {
    const o = new T.InstancedMesh(mesh.geometry, mesh.material, n);
    o.count = 0;
    o.frustumCulled = false;
    o.instanceMatrix.setUsage(T.DynamicDrawUsage);
    wild.add(o);
    pools.push(o);
    return o;
  };
  const flags = pool(flagstones(), 325),
    grove = [pool(branchTree(0x8d73da), 17), pool(branchTree(0x57bdb7), 17), pool(branchTree(0xe080ab), 17)];
  const petals = pool(bloom(), 10),
    towers = pool(spire(), 13),
    wishes = pool(stars(), 8);
  const way = pool(arch(), 5),
    arbor = pool(pavilion(), 4),
    blossoms = pool(lilies(), 56),
    posts = pool(lantern(), 84);
  const border = new Night();
  border.block(0, 0.03, 0, tile, 0.14, 0.21, 0x5e5781);
  border.block(0, 0.109, 0, tile, 0.015, 0.046, brim, 0, 0, false);
  const edges = pool(border.mesh(), 260);
  const span = new Night();
  for (let i = 0; i < 7; i++) {
    const z = (tile * (i - 3)) / 7;
    span.block(0, -0.15, z, tile * 0.967, 0.3, tile / 7 - 0.035, 0x318fa5);
    span.block(0, 0.003, z + 0.26, tile * 0.96, 0.012, 0.032, 0x8bfff3, 0, 0, false);
  }
  for (const x of [-2, 2]) span.block(x, 0.052, 0, 0.14, 0.16, tile, brim, 0, 0, false);
  const deck = pool(span.mesh(), 24);
  const matrix = new T.Matrix4();
  const put = (o: T.InstancedMesh, x: number, z: number, y = 0, s = 1, a = 0) => {
    if (o.count >= o.instanceMatrix.count) return;
    matrix.makeRotationY(a);
    matrix.multiplyScalar(s);
    matrix.elements[15] = 1;
    matrix.setPosition(x, y, z);
    o.setMatrixAt(o.count++, matrix);
  };
  let key = "";
  const pads: [number, number, number][] = [];
  const offset = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  return {
    dispose() {
      for (const p of pools) p.dispose();
    },
    step(t: number, c: T.PerspectiveCamera, tier: number) {
      const v = g.dream,
        n = v?.sector ?? 16,
        stage = dusk(n),
        f = stage / 4;
      const fog = scene.fog as T.FogExp2;
      fog.color.setHex([0x517492, 0x534884, 0x425988, 0x864c71, 0xa06980][stage]);
      fog.density = 0.022 + tier * 0.0028 + (v?.foggy ? 0.018 : 0);
      // A call or a successful echo turns the garden gold.
      const waking = v ? clamp(v.chant, 0, 1) : 0;
      sky.position.copy(c.position);
      sky.material.color.setRGB(0.78 + f * 0.55 + waking * 0.28, 1 - f * 0.31 + waking * 0.21, 1 - f * 0.22);
      wishes.position.y = 0.22 * Math.sin(t * 1.12);
      petals.position.y = 0.062 * Math.sin(t * 1.37);
      sea.position.set(c.position.x, -0.49, c.position.z);
      sea.material.uniforms.time.value = t;
      sea.material.uniforms.dawn.value = f;
      orb.rotation.z = t * 0.058 + (g.veils > 0 ? 0.23 * Math.sin(t * 1.4) : 0);
      sunrise.material.color.setHex(g.vision ? 0xb186ff : g.veils === 2 ? 0xff9978 : 0x60cffb);
      sunrise.material.opacity = 0.42 + 0.08 * Math.cos(t * 3) + (g.vision ? 0.36 : 0);
      if (!v) return;
      const zc = Math.round(v.z / tile),
        xc = Math.round(v.x / tile),
        radius = Math.max(6, 12 - tier * 2);
      let found = 0;
      for (const m of v.marks) if (m.done && (m.kind === "L" || m.kind === "W")) found++;
      const next = [xc, zc, tier, v.count, found].join("/");
      if (key !== next) {
        key = next;
        for (const p of pools) p.count = 0;
        pads.length = 0;
        let trees = 0;
        for (let j = zc - radius; j <= zc + radius; j++) {
          const row = v.map[j];
          if (!row) continue;
          for (let i = Math.max(0, xc - radius); i <= Math.min(xc + radius, row.length - 1); i++) {
            const x = i * tile,
              z = j * tile,
              h = row[i],
              code = Math.abs((i * 701 + j * 337 + i * j * 67) % 149);
            const land = h !== "#";
            const side = offset.some(([a, b]) => {
              const m = v.map[j + b]?.[i + a];
              return !!m && m !== "#";
            });
            if (!land) {
              if (side && (tier > 1 ? code % 4 === 1 : code % 3 !== 0))
                put(blossoms, x, z, -0.48, 0.77 + (code % 50) * 0.011, code);
              if (!side && Math.abs(i - 12) > 1) {
                const district = dusk(v.area({ x, z }));
                if (code % 10 === 1 && trees < 20 - tier * 4) {
                  put(grove[(code + district) % 3], x, z, -0.54, 0.76 + (code % 13) * 0.078, code);
                  trees++;
                } else if (code % 11 === 0 && (district === 1 || district === 3 || district === 4)) {
                  put(towers, x, z, -1, 0.59 + (code % 7) * 0.155, code);
                } else if (code % 13 === 0 && district % 2 === 0 && tier < 3) {
                  put(petals, x, z, -0.48, 0.82 + (code % 7) * 0.064, code);
                }
              }
              continue;
            }
            const section = v.area({ x, z });
            if (h === "=" || h === ":" || h === "~") {
              if (v.floor(x, z)) pads.push([x, z, h === "=" ? section : -1]);
              continue;
            }
            put(flags, x, z);
            if (h === "A" || h === "D") {
              put(way, x, z, h === "A" ? 0 : -0.1, h === "A" ? 1 : 0.7);
              if (tier < 3) put(wishes, x, z - 2, 0, 0.92);
              if (section % 3 === 2 && tier < 2) put(wishes, x, z + 8, 2, 1.33);
            }
            if ("acdeyr".includes(h)) put(arbor, x, z, 0, 0.94, pi / 6);
            for (const [a, b] of offset) {
              const val = v.map[j + b]?.[i + a];
              if (val && val !== "#") continue;
              put(edges, x + a * tile * 0.476, z + b * tile * 0.476, 0, 1, a ? pi / 2 : 0);
              if (a && (code % 3 === 0 || i === 12)) put(posts, x + a * tile * 0.432, z - 0.74);
            }
          }
        }
        for (const p of pools) p.instanceMatrix.needsUpdate = true;
      }
      deck.count = 0;
      for (const [x, z, section] of pads) {
        const fall =
          section === v.count - 1 && section >= 0
            ? clamp(v.pulse - (shore(section) - z / tile - 11) * -0.29 - 0.54, 0, 1)
            : 0;
        put(deck, x, z, -1.25 * fall);
      }
      deck.instanceMatrix.needsUpdate = true;
    },
  };
}
