import * as T from "three";
import { Night } from "./towerView";
import { pi, tau, clamp, glow, rng, painted } from "./valley";
import { tile } from "./vault";
import type { Game } from "./game";

const pearl = 0xffe8b3,
  gold = 0xf6a33b,
  bronze = 0xb75e29,
  opal = 0x5781ac,
  navy = 0x152442;
function horizon() {
  const random = rng(361);
  const texture = painted(1536, (c, n) => {
    const sky = c.createLinearGradient(0, 0, 0, n * 0.534);
    [
      "#030926",
      "#0d153c",
      "#231f55",
      "#4a3974",
      "#ae6086",
      "#ffae77",
      "#58569e",
    ].forEach((col, i) =>
      sky.addColorStop([0, 0.54, 0.7, 0.8, 0.87, 0.925, 1][i], col),
    );
    c.fillStyle = sky;
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 3100; i++) {
      const x = n * random(),
        y = random() * n * 0.45;
      c.fillStyle = "rgba(227,250,255," + random() + ")";
      c.fillRect(x, y, 1.5 * random(), 1.9 * random());
    }
    for (let k = 0; k < 170; k++) {
      const x = random() * n,
        y = n * (0.35 + 0.11 * random());
      c.save();
      c.translate(x, y);
      c.scale(1, 0.11 + random() * 0.17);
      const w = random() * 116 + 24,
        grad = c.createRadialGradient(0, 0, 0, 0, 0, w);
      grad.addColorStop(0, k % 4 ? "#39245047" : "#ffb1884a");
      grad.addColorStop(1, "#56346100");
      c.fillStyle = grad;
      c.fillRect(-w, -w, w * 2, w * 2);
      c.restore();
    }
    for (let j = 0; j < 3; j++) {
      const ridge = [...Array(64)].map(() => random());
      c.fillStyle = ["#7c5180", "#4b396d", "#232755"][j];
      c.beginPath();
      c.moveTo(0, n);
      for (let i = 0; i <= 512; i++) {
        const x = i / 8,
          l = Math.floor(x),
          h = ridge[l % 64] * (1 - x + l) + ridge[(l + 1) % 64] * (x - l);
        c.lineTo((i * n) / 512, n * (0.49 + j * 0.012) - h * 58 - random() * 8);
      }
      c.lineTo(n, n);
      c.fill();
    }
  });
  const sky = new T.Mesh(
    new T.SphereGeometry(74, 48, 24),
    new T.MeshBasicMaterial({
      map: texture,
      side: T.BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
  sky.renderOrder = -8;
  return sky;
}
// Build the skyline once, with applied light and small arcades cut into the walls.
function towers() {
  const b = new Night(),
    r = rng(303);
  b.post(0, -4.37, 0, 16.44, 21, 7.18, 0x462e53, 28);
  for (let i = -12; i <= 12; i++) {
    const x = i * 1.19,
      z = -r() * 3 + Math.cos(i) * 0.6,
      h =
        i === 0
          ? 12
          : 2 + (1 - Math.abs(i) / 13) * (4 + r() * 4) + (i % 4 === 0 ? 2 : 0);
    const base = i % 3 === 0 ? 0.92 : 0.64,
      ink = i % 3 === 1 ? 0xbf8262 : 0xffcf85;
    b.post(x, h / 2, z, base * 0.84, base, h, ink, 8);
    for (const a of [0.44, 0.89, 1])
      b.post(x, h * a, z, base, base * 1.11, 0.17, gold, 8);
    b.post(x, h + base * 0.33, z, base * 0.8, base, 0.68, pearl, 8, false);
    b.post(
      x,
      h + base * 1.86,
      z,
      0.034,
      base * 1.13,
      base * 2.83,
      i % 3 ? gold : bronze,
      8,
    );
    b.post(x, h + 3.7 * base, z, 0.012, 0.049, base * 1.55, pearl, 5, false);
    for (let j = 1; j < h - 1; j += 1.25)
      for (const d of [-1, 1])
        b.block(
          x + d * base * 0.32,
          j + 0.5,
          z + base * 0.88,
          0.14,
          0.54,
          0.12,
          j % 2 < 1 ? 0xfff4cb : 0xa45641,
        );
  }
  for (let i = -14; i <= 14; i++) {
    const z = 3 - Math.abs(i) * 0.18;
    b.block(i, 0.65, z, 1.03, 2.85, 0.88, pearl);
    b.block(i, 0.76, z + 0.46, 0.54, 1.84, 0.1, bronze);
    b.block(i, 1.93, z + 0.53, 1, 0.25, 0.26, gold);
    b.post(i, 2.3, z, 0.02, 0.28, 0.98, pearl, 6);
  }
  // Anchor the light on the far bank, even when the camera sinks.
  for (let i = -15; i <= 15; i++) {
    const z = 3.52 - Math.abs(i) * 0.18;
    b.put(
      new T.DodecahedronGeometry(1, 0).scale(1.56, 3.8 + r() * 0.64, 1.32),
      i,
      -4.1,
      z,
      i % 2 ? 0x543364 : 0x603d6a,
      0,
      i,
    );
    b.block(i, -0.72, z, 1.04, 0.22, 1.15, gold);
  }
  const m = b.mesh();
  m.material.fog = false;
  return m;
}
function channel() {
  const b = new Night();
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.46,
      y = 0.23 + 0.78 * (0.5 + 0.5 * Math.cos(i * 2.72));
    b.put(
      new T.DodecahedronGeometry(0.69, 0).scale(1.1, y + 0.19, 1.23),
      x,
      -0.23,
      0.37 * Math.sin(i * 3),
      i % 3 ? 0x384666 : 0x50436d,
      0,
      i,
    );
    for (let j = 0; j < 3; j++) {
      const h = 0.93 + Math.sin(i * 12 + j * 2) * 0.45;
      b.put(
        new T.ConeGeometry(0.091, h, 4),
        x + j * 0.095,
        h * 0.43,
        -0.19 + j * 0.25,
        j === 1 ? 0x57c8ad : 0x276574,
        (j - 1) * 0.56,
        i,
      );
    }
    if (i % 2)
      b.put(
        new T.OctahedronGeometry(0.12).scale(1, 2.35, 1),
        x,
        y * 0.72 + 0.24,
        0.32,
        0x83f2ed,
        0,
        i,
        0,
        false,
      );
  }
  return b.mesh();
}
function obelisk() {
  const b = new Night();
  b.post(0, 1.16, 0, 0.3, 0.56, 2.72, navy, 6);
  for (const h of [0.4, 0.62, 2.24, 2.47])
    b.post(0, h, 0, 0.54, 0.56, 0.12, gold, 6);
  b.put(new T.OctahedronGeometry(0.39).scale(1, 2, 1), 0, 3.17, 0, 0xffc670);
  for (const x of [-1, 1])
    b.put(
      new T.ConeGeometry(0.175, 1.57, 5),
      x * 0.46,
      2.93,
      0,
      opal,
      -x * 0.18,
    );
  return b.mesh();
}
// A single surface. Distorted bands of reflected light and a moving wake
// avoid reflection cameras and render targets even on the oldest tier.
function water() {
  const mat = new T.ShaderMaterial({
    uniforms: {
      clock: { value: 0 },
      light: { value: 0 },
      storm: { value: 0 },
      foam: { value: 0 },
      quality: { value: 1 },
      sun: { value: 0 },
      wave: { value: -30 },
      mirror: { value: new T.Vector2(-50, -50) },
    },
    vertexShader: `
 varying vec3 point;
 void main(){point=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);}`,
    fragmentShader: `
 varying vec3 point;uniform float clock,light,storm,foam,quality,sun,wave;uniform vec2 mirror;
 void main(){
 vec2 p=point.xz;vec2 rel=p-cameraPosition.xz;float d=length(rel);float t=clock;
 float v=sin(p.x*2.23+p.y*1.17+t)+.52*sin(p.x*3.14-p.y*2.54+t*1.54);
 float rip=sin(p.y*8.+v*2.3+sin(p.x*1.3+t*.72)+t*2.5);
 float f=sin(p.y*2.8-v+t*1.4);
 if(quality>.5)rip+=.32*sin(p.y*16.+p.x*4.+f*3.+t*3.);
 float s=clamp(1.-abs((p.x-sun+v*.28+rip*.31)/(d*.145+.4)),0.,1.);
 s*=s*step(rel.y,0.);
 float glint=smoothstep(.76,1.25,rip+.13*v);
 vec3 water=mix(vec3(.009,.062,.116),vec3(.02,.23,.238),.47+.28*f+.16*v);
 water=mix(water,vec3(.076,.039,.13),storm*.6);
 water+=vec3(.03,.12,.14)*glint;
 water+=s*vec3(1.,.41,.103)*(.18+.26*light+glint+.08*rip);
 float ring=abs(length(p-mirror)-.52-.08*f);
 water+=vec3(1.,.6,.12)*(1.-smoothstep(.02,.098,ring));
 water+=vec3(1.,.52,.13)*max(0.,1.-length((p-mirror)*vec2(2.4,1.1)))*(1.6+rip*.7);
 float wake=abs(d-1.22-.17*f-.12*v);
 water+=foam*vec3(.46,1.,.91)*(1.-smoothstep(.03,.14,wake))*max(0.,rip);
 water+=vec3(.25,.88,1.)*(1.-smoothstep(.22,1.32,abs(p.y-wave+v*.28)));
 water=mix(water,vec3(.27,.18,.34)+light*vec3(.35,.18,.04),smoothstep(14.,59.,d));
 gl_FragColor=vec4(water,1.);
 #include <colorspace_fragment>
 }`,
    side: T.DoubleSide,
  });
  const plane = new T.Mesh(new T.PlaneGeometry(129, 129).rotateX(-pi / 2), mat);
  plane.position.y = 0.075;
  return plane;
}
export function riverView(
  scene: T.Scene,
  wild: T.Group,
  arena: T.Group,
  soft: T.Texture,
  g: Game,
) {
  const sky = horizon(),
    city = towers(),
    river = water(),
    u = river.material.uniforms;
  const halo = glow(soft, 0xffb764, 58, 49, 0.99),
    sun = new T.Mesh(
      new T.CircleGeometry(7.4, 48),
      new T.MeshBasicMaterial({ color: 0xffe2a6, fog: false }),
    );
  const sunburst = new Night();
  for (let i = 0; i < 56; i++) {
    const a = (tau * i) / 56;
    sunburst.put(
      new T.ConeGeometry(i % 2 ? 0.064 : 0.12, i % 3 ? 6 : 9, 3),
      Math.cos(a) * 8,
      Math.sin(a) * 8,
      0,
      0xffd69a,
      a - pi / 2,
      0,
      0,
      false,
    );
  }
  const rays = sunburst.mesh();
  rays.material.fog = false;
  scene.add(sky, river, city, sun, halo, rays);
  const reed = channel(),
    posts = obelisk();
  const pool = (src: T.Mesh, n: number) => {
    const m = new T.InstancedMesh(src.geometry, src.material, n);
    m.frustumCulled = false;
    m.count = 0;
    wild.add(m);
    return m;
  };
  const beds = pool(reed, 196),
    pylons = pool(posts, 26);
  const last = posts.clone();
  last.scale.setScalar(2.1);
  for (let j = 0; j < 8; j++) {
    const tower = last.clone();
    tower.position.set(
      (j % 2 ? 1 : -1) * (7.5 + 0.8 * Math.sin(j)),
      0,
      13 - 10 * Math.floor(j / 2),
    );
    arena.add(tower);
  }
  const obj = new T.Object3D();
  function place(
    m: T.InstancedMesh,
    x: number,
    z: number,
    a: number,
    s: number,
    h: number,
  ) {
    if (m.count >= m.instanceMatrix.count) return;
    obj.position.set(x, 0, z);
    obj.rotation.y = a;
    obj.scale.set(s, h, s);
    obj.updateMatrix();
    m.setMatrixAt(m.count++, obj.matrix);
  }
  const glint = glow(soft, 0xffab42, 2.6, 1.25, 0.95);
  wild.add(glint);
  const pearlLight=glow(soft,0xffd483,3.2,2.4,.94);
  const waterPearl=new T.Mesh(new T.OctahedronGeometry(.44,1), new T.MeshStandardMaterial({
    color:0xfff4dc,emissive:0x67bef0,roughness:.22,metalness:.25
  }));
  wild.add(pearlLight,waterPearl);
  const crest = new T.Mesh(
    new T.PlaneGeometry(15, 2, 30, 1),
    new T.MeshBasicMaterial({
      color: 0x63fffc,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
      side: T.DoubleSide,
    }),
  );
  scene.add(crest);
  let old = "";
  return {
    dispose() {
      beds.dispose();
      pylons.dispose();
    },
    step(t: number, c: T.PerspectiveCamera, tier: number) {
      const v = g.river,
        atCity = ["flee", "gate", "door", "opening", "win"].includes(g.phase);
      const dawn = v ? clamp((v.count - 11) / 7, 0, 1) : atCity ? 1 : 0;
      const storm = v
        ? clamp(Math.min(v.count - 4, 15 - v.count) / 3, 0, 1)
        : g.battle && !atCity
          ? 1
          : 0;
      const camera = c.position,
        x = v ? v.start.x : 0;
      const flash = storm * Math.pow(Math.max(0, Math.cos(t * 1.37)), 80);
      const mist = scene.fog as T.FogExp2;
      mist.color.setRGB(
        0.14 + dawn * 0.32 + flash * 0.12,
        0.108 + dawn * 0.16,
        0.244 + dawn * 0.08,
      );
      mist.density = 0.031 + tier * 0.003 + storm * 0.009;
      sky.position.copy(camera);
      sky.material.color.setRGB(
        0.92 + dawn * 0.91 - storm * 0.53 + flash,
        0.89 + dawn * 0.69 - storm * 0.48 + flash,
        1 - storm * 0.26 + flash,
      );
      river.position.set(camera.x, 0.075, camera.z);
      const surge = !!v?.surge || g.surge;
      const w = v?.surge
        ? 1 - v.surge / 2.2
        : g.surge
          ? clamp(g.beat / g.warn, 0, 1.4)
          : 0;
      u.wave.value = surge ? (v?.z ?? g.aimZ) - 9 + 9 * w : camera.z - 75;
      crest.visible = surge && w < 1.15;
      crest.position.set(v?.x ?? g.aimX, 0.05, u.wave.value);
      if (crest.visible) {
        const edge = crest.geometry.attributes.position;
        for (let i = 0; i < 31; i++) {
          const y =
            1 +
            0.26 * Math.sin(i * 1.6 + t * 6) +
            0.2 * Math.sin(i * 0.74 - t * 5);
          edge.setY(i, y);
          edge.setZ(i, 0.3 * Math.cos(i * 1.25 + t * 5));
        }
        edge.needsUpdate = true;
      }
      crest.scale.y = 0.26 + Math.sin(Math.min(1, w) * pi) * 0.65;
      crest.rotation.x = -0.45;
      u.clock.value = t;
      u.light.value = dawn;
      u.quality.value = Number(tier < 3);
      u.sun.value = x;
      u.foam.value = g.walk ? 0.56 : v?.grace ? 0.86 : 0;
      u.storm.value = storm;
      const dist = v
        ? 54 - v.count * 0.95
        : atCity
          ? 36 - (8 * g.unlocked) / g.lockCount
          : 54;
      city.position.set(x, v ? 1.45 : 0, v ? camera.z - dist : -dist);
      city.scale.setScalar(v ? 0.73 + dawn * 0.18 : 1);
      sun.position.set(x, city.position.y + 9, city.position.z - 6);
      rays.position.copy(sun.position);
      halo.position.copy(sun.position);
      rays.rotation.z = t * 0.023;
      if (g.phase === "opening" || g.phase === "win") {
        const a = g.open;
        sky.material.color.setRGB(1.9 + a, 1.72 + a * 1.38, 1.25 + a);
        halo.material.opacity = 0.71 + 0.29 * a;
        city.material.color.setRGB(1 + 0.32 * a, 1 + 0.22 * a, 1 + 0.11 * a);
      }
      rays.visible = tier < 3;
      glint.visible = false;
      u.mirror.value.set(-100, -100);
      if (!v) return;
      if (v.puzzle) {
        const p = v.point(v.reflection);
        u.mirror.value.set(p.x, p.z + 1.16);
        glint.position.set(p.x, 0.22, p.z + 1.12);
        glint.visible = true;
      }
      const spring=v.spring;
      pearlLight.visible=waterPearl.visible=!!spring;
      if(spring){
        waterPearl.position.set(spring.x*tile,.79+.12*Math.sin(3*t),spring.z*tile);
        waterPearl.rotation.y=t;
        pearlLight.position.copy(waterPearl.position);
      }
      const row = Math.round(v.z / tile),
        col = Math.round(v.x / tile),
        cache = [tier, row, col, v.count, v.channels].join("/");
      if (cache === old) return;
      old = cache;
      beds.count = pylons.count = 0;
      const radius = 10 - tier;
      for (let j = row - radius; j <= row + radius; j++)
        for (let k = col - radius; k <= col + radius; k++) {
          const a = v.map[j]?.[k];
          if (!a || a === "#") continue;
          const seed = Math.abs(j * 31 + k * 59);
          for (const [dx, dz] of [
            [0, 1],
            [0, -1],
            [1, 0],
            [-1, 0],
          ]) {
            if (v.map[j + dz]?.[k + dx] !== "#") continue;
            const tx = (k + dx * 0.575) * tile,
              tz = (j + dz * 0.575) * tile;
            place(beds, tx, tz, dx ? pi / 2 : 0, 1, 0.67 + (seed % 6) * 0.12);
            if ((seed + dx) % 8 === 0)
              place(pylons, tx, tz, 0, 1.15, 1 + (seed % 4) * 0.33);
          }
          if (a === "A" || a === "D")
            for (const d of [-1, 1])
              place(
                pylons,
                k * tile + 3.34 * d,
                (j - 0.4) * tile,
                0,
                1.4,
                1.53,
              );
        }
      beds.instanceMatrix.needsUpdate =
        pylons.instanceMatrix.needsUpdate = true;
    },
  };
}
