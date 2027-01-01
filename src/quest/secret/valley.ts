import * as T from "three";
import type { Art } from "./load";
export const pi = Math.PI,
  tau = pi * 2;
export const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
export function rng(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
    return (seed >>> 0) / 4294967296;
  };
}
export function painted(n: number, draw: (ctx: CanvasRenderingContext2D, n: number) => void) {
  const c = document.createElement("canvas");
  c.width = c.height = n;
  draw(c.getContext("2d")!, n);
  const texture = new T.CanvasTexture(c);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}
export function halo() {
  return painted(128, (c, n) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [t, a] of [
      [0, 1],
      [0.1, 0.83],
      [0.25, 0.45],
      [0.48, 0.16],
      [0.75, 0.048],
      [1, 0],
    ])
      g.addColorStop(t, "rgba(255,255,255," + a + ")");
    c.fillStyle = g;
    c.fillRect(0, 0, n, n);
  });
}
export function glow(map: T.Texture, color: number, w: number, h = w, opacity = 0.8) {
  const s = new T.Sprite(
    new T.SpriteMaterial({
      map,
      color,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity,
      fog: false,
    }),
  );
  s.scale.set(w, h, 1);
  return s;
}
export function shade(w: number, d: number) {
  const map = painted(64, (c) => {
    const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "#020519f5");
    g.addColorStop(0.56, "#03091eb8");
    g.addColorStop(1, "#03112200");
    c.fillStyle = g;
    c.fillRect(0, 0, 64, 64);
  });
  const s = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  s.rotation.x = -pi / 2;
  return s;
}
// Static geometry is batched by surface. Bake moon, torch pools and crevice shadows
// at the vertices, so no shadow maps, individual lamps or per-brick calls are needed.
export const lamps = [
  [-2.45, 13.4],
  [2.45, 13.4],
  [-3.85, 7.2],
  [3.85, 7.2],
  [-3.9, 3.4],
  [3.9, 3.4],
  [-5.8, -3.8],
  [5.8, -3.8],
  [-3.45, -11.6],
  [3.45, -11.6],
];
const sun = new T.Vector3(-0.56, 0.8, -0.57).normalize();
export class Batch {
  p: number[] = [];
  uv: number[] = [];
  colors: number[] = [];
  idx: number[] = [];
  private rand = rng(918);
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
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz, "YXZ"));
    const a = geo.attributes,
      base = this.p.length / 3,
      u = this.rand(),
      v = this.rand();
    const vec = new T.Vector3(),
      normal = new T.Vector3(),
      c = new T.Color(tint);
    for (let i = 0; i < a.position.count; i++) {
      vec.fromBufferAttribute(a.position, i).applyMatrix4(m);
      normal.fromBufferAttribute(a.normal, i).transformDirection(m);
      const X = vec.x + x,
        Y = vec.y + y,
        Z = vec.z + z;
      this.p.push(X, Y, Z);
      const top = Math.abs(normal.y) > 0.6;
      this.uv.push((Math.abs(normal.x) > 0.6 ? Z : X) * 0.33 + u, (top ? Z : Y) * 0.33 + v);
      let fire = 0;
      if (lit)
        for (const [lx, lz] of lamps) {
          const d = (X - lx) ** 2 + (Y - 1.8) ** 2 + (Z - lz) ** 2;
          if (d < 23) fire += 2.5 / (0.5 + d) - 0.102;
        }
      const f = (0.21 + 0.22 * (1 + normal.y) + 0.84 * Math.max(0, normal.dot(sun))) * (Y < 0.1 ? 0.46 : 1);
      if (lit)
        this.colors.push(
          c.r * (f * 0.49 + fire * 2.4),
          c.g * (f * 0.77 + fire * 0.8),
          c.b * (f * 1.34 + fire * 0.22),
        );
      else this.colors.push(c.r, c.g, c.b);
    }
    const ix = geo.getIndex();
    for (let i = 0; i < (ix ? ix.count : a.position.count); i++) this.idx.push(base + (ix ? ix.getX(i) : i));
    geo.dispose();
  }
  block(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: number,
    rz = 0,
    ry = 0,
    lit = true,
  ) {
    this.put(new T.BoxGeometry(w, h, d), x, y, z, tint, rz, ry, 0, lit);
  }
  post(x: number, y: number, z: number, r: number, b: number, h: number, tint: number, n = 10, lit = true) {
    this.put(new T.CylinderGeometry(r, b, h, n), x, y, z, tint, 0, 0, 0, lit);
  }
  mesh(map: T.Texture | null = null) {
    const g = new T.BufferGeometry();
    for (const [key, arr, n] of [
      ["position", this.p, 3],
      ["uv", this.uv, 2],
      ["color", this.colors, 3],
    ] as const)
      g.setAttribute(key, new T.Float32BufferAttribute(arr, n));
    g.setIndex(this.idx);
    return new T.Mesh(g, new T.MeshBasicMaterial({ map, vertexColors: true, side: T.DoubleSide }));
  }
}
function floor(art: Art) {
  const mat = new T.ShaderMaterial({
    uniforms: {
      tiles: { value: art.stones },
      earth: { value: art.earth },
      relief: { value: art.normal },
      lights: { value: lamps.map(([x, z]) => new T.Vector2(x, z)) },
      clock: { value: 0 },
      magic: { value: new T.Vector3() },
      truncate: { value: 0 },
    },
    vertexShader: `varying vec3 pos;
    void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
    fragmentShader: `varying vec3 pos;
    uniform sampler2D tiles,earth,relief;
    uniform vec2 lights[10];uniform float clock;uniform vec3 magic;uniform float truncate;
    void main(){
      if(truncate>.5 && pos.z>10.)discard;vec2 xz=pos.xz;
      vec2 t=xz*vec2(.188,-.188);
      vec3 e=texture2D(earth,t*.86).rgb;
      vec3 stone=texture2D(tiles,t).rgb;
      vec3 n=texture2D(relief,t).rgb*2.-1.;
      n=normalize(vec3(n.x,n.z,-n.y));
      float dist=length(xz-vec2(0.,-6.5));
      float dirt=abs(xz.x+.46*sin(xz.y*1.35))-1.48-.45*cos(xz.y*.83);
      dirt=min(dirt,dist-4.9);
      float path=1.-smoothstep(-.73,.62,dirt+e.r*1.4-stone.g);
      vec3 tex=mix(e*vec3(.49,.74,.64),stone,path);
      vec3 eye=normalize(cameraPosition-pos);
      vec3 moon=normalize(vec3(-.53,.6,-1.));
      float key=max(0.,dot(n,moon));
      float sheen=pow(max(dot(n,normalize(moon+eye)),0.),22.)*path;
      vec3 light=vec3(.21,.36,.62)+key*vec3(.37,.63,.75);
      float shafts=sin(.87*xz.x+.66*xz.y+.24*sin(xz.x*4.));
      light*=.7+.43*smoothstep(-.44,.75,shafts);
      vec3 spec=vec3(.18,.51,.69)*sheen;
      for(int i=0;i<10;i++){
        vec2 off=lights[i]-xz;float dd=dot(off,off);if(dd>24.)continue;
        vec3 dir=normalize(vec3(off.x,1.65,off.y));
        float fall=(1./(1.+dd)-.04)*(.97+.05*sin(clock*8.+off.y));
        light+=vec3(6.2,2.16,.45)*fall*max(0.,dot(n,dir));
        spec+=vec3(5.,1.5,.21)*fall*pow(max(0.,dot(n,normalize(eye+dir))),12.);
        light*=.46+.54*smoothstep(.18,1.1,dd);
      }
      vec2 delta=xz-magic.xy;
      light+=magic.z*vec3(.08,1.8,2.7)/(1.+dot(delta,delta)*.63);
      // Broken gilt rings set into the stone in the arena.
      float ring=min(abs(dist-4.48),abs(dist-4.63));
      float angle=atan(xz.y+6.5,xz.x);
      if(ring<.033&&sin(angle*24.)>-.88)tex=mix(tex,vec3(.97,.73,.32),.73);
      float fog=smoothstep(8.,39.,length(cameraPosition-pos));
      gl_FragColor=vec4(mix(tex*light+spec,vec3(.22,.39,.55),fog),1.);
    }`,
  });
  const plane = new T.Mesh(new T.PlaneGeometry(15, 41), mat);
  plane.rotation.x = -pi / 2;
  plane.position.z = 3;
  return plane;
}
export function valley(scene: T.Group, art: Art, soft: T.Texture) {
  const rand = rng(3872),
    stone = new Batch(),
    trim = new Batch(),
    wild = new Batch(),
    leaves = new Batch(),
    far = new Batch(),
    back = new Batch();
  const trees: T.Group[] = [];
  const ground = floor(art);
  scene.add(ground);
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms: { night: { value: art.night }, aspect: { value: 1 }, pan: { value: 0 } },
      vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,1.,1.);}`,
      fragmentShader: `uniform sampler2D night;uniform float aspect,pan;varying vec2 st;
    void main(){float w=min(.98,aspect*.85);vec2 t=vec2((st.x-.5)*w+mix(.34,.5,w*w)+pan,clamp(.98-(1.-st.y)*w*1.792/aspect,.01,.99));
    vec3 col=texture2D(night,t).rgb;
    gl_FragColor=vec4(mix(col*vec3(.94,1.17,1.35),vec3(.047,.14,.26),1.-smoothstep(.37,.72,st.y)),1.);
    #include <colorspace_fragment>
    }`,
      depthWrite: false,
      depthTest: false,
    }),
  );
  sky.frustumCulled = false;
  sky.renderOrder = -10;
  scene.parent!.add(sky);
  function tower(x: number, z: number, h: number, r: number) {
    far.post(x, h * 0.5 - 3, z, r, r * 1.2, h + 6, 0xb5a6a0, 8);
    far.post(x, h - 0.3, z, r * 1.15, r, 0.86, 0xa29b90, 8);
    far.post(x, h + r * 1.3, z, 0.04, r * 1.27, r * 2.6, 0x45456e, 8);
    far.post(x, h + r * 2.6, z, 0.035, 0.08, 1.35, 0xe7b179, 5);
    for (let i = -1; i < 2; i++)
      far.block(x + i * r * 0.53, h - 1.55, z + r * (i ? 0.86 : 1.03), 0.14, 0.68, 0.07, 0xffcc78, 0, 0, false);
  }
  const arch = (z: number, r: number, y: number) => {
    for (let i = 0; i < 19; i++) {
      const a = (pi * (i + 0.5)) / 19;
      stone.block(
        r * Math.cos(a),
        y + r * Math.sin(a),
        z,
        ((r * pi) / 19) * 0.99,
        i === 9 ? 0.88 : 0.65,
        0.92,
        0xf6edda,
        a - pi / 2,
      );
    }
    for (const s of [-1, 1]) {
      const x = r * s;
      for (let i = 0; i < 6; i++) stone.block(x, (y * (i + 0.5)) / 6, z, 0.69, y / 6 - 0.02, 0.97, 0xe1d6bc);
      for (const h of [0.3, y - 0.1]) stone.block(x, h, z, 0.96, 0.35, 1.26, 0xfff1d9);
    }
  };
  arch(-13.75, 2.5, 3.16);
  for (const s of [-1, 1]) {
    tower(7 * s, -20, 10 + 2 * s, 2.2);
    tower(11 * s, -28, 15 - 4 * s, 2.5);
    tower(4 * s, -26, 8, 1.38);
    for (let i = 0; i < 7; i++) {
      const x = s * (3.5 + i * 1.07);
      stone.block(x, 1.75, -14, 1.04, 3.6, 1.6, 0xb4b1ad);
      stone.block(x, 3.58, -14, 1.08, 0.32, 1.8, 0xe8d6be);
      if (i % 2 === 0) stone.block(x, 4, -14, 0.83, 0.72, 1.26, 0xe9d3ae);
    }
    for (let i = 0; i < 24; i++) {
      const x = (10.9 + rand() * 12) * s,
        z = 17 - rand() * 50,
        h = 3 + rand() * 14;
      const b = new T.DodecahedronGeometry(1).scale(2 + rand() * 3, h, 2.5 + rand() * 4);
      back.put(b, x, -3, z, 0xaca6a3, 0.14 * s, rand());
      for (let j = 0; j < 3; j++) {
        const tx = x + j * 0.62,
          ty = h * 0.63 + rand() * 3;
        back.post(tx, ty, z, 0.018, 0.62, 3.2, 0x294751, 6);
        back.post(tx, ty - 0.88, z, 0.1, 0.99, 2.35, 0x274048, 6);
      }
    }
    for (const z of [15.7, 8.1, -1.9, -9.5]) {
      const x = s * (z > 0 ? 5.3 : 6.95);
      const tree = art.tree.scene.clone();
      const bounds = new T.Box3().setFromObject(tree);
      tree.scale.setScalar(7.4 / (bounds.max.y - bounds.min.y));
      tree.position.set(x, -0.7 - bounds.min.y * tree.scale.y, z);
      tree.rotation.y = rand() * 6;
      if (z === 8.1 || z === -9.5) {
        trees.push(tree);
        scene.add(tree);
      }
      for (let j = 0; j < 4; j++) {
        const h = rand() * 3 + 1;
        stone.post(x + j * s * 0.86, h * 0.5 - 0.4, z, 0.68, 0.94, h, 0xa7a099, 6);
      }
    }
    for (let i = 0; i < 46; i++) {
      const z = 18 - i * 0.71,
        x = s * (width(z) + 0.99 + rand() * 0.32);
      const h = 0.14 + rand() ** 3 * 0.8;
      stone.put(
        new T.DodecahedronGeometry(0.68).scale(1, h * 1.5, 0.92),
        x,
        0,
        z,
        0xb3a8a0,
        rand() * 0.24,
        rand(),
      );
    }
    for (let i = 0; i < 165; i++) {
      const z = 16 - rand() * 29,
        x = s * (1.7 + (width(z) - 1) * rand() + 0.42 * Math.sin(z));
      if (Math.hypot(x, z + 6.5) < 4.8) continue;
      const h = rand() * 0.5 + 0.14;
      for (let j = 0; j < 5; j++) {
        const a = rand() * tau;
        leaves.put(
          new T.ConeGeometry(0.055, h * (0.55 + rand()), 3, 1, true),
          x + Math.sin(a) * 0.14,
          h * 0.27,
          z + Math.cos(a) * 0.14,
          [0x408489, 0x72ab89, 0x246353, 0x7c9e57][j % 4],
          rand() * 1.25,
          a,
        );
      }
      if (rand() < 0.33)
        leaves.put(
          new T.OctahedronGeometry(0.065),
          x,
          h * 0.72,
          z,
          rand() < 0.5 ? 0xff9991 : 0xb1ccff,
          0,
          0,
          0,
          false,
        );
      wild.put(
        new T.DodecahedronGeometry(0.08 + rand() * 0.14).scale(1, 0.55, 0.7),
        x,
        0.012,
        z,
        0xc4b19e,
        0,
        rand() * pi,
      );
    }
    for (const z of [11, 4.8, 1, -7.4, -12.7]) {
      const x = s * (width(z) + 0.82),
        h = 3.6 + rand() * 1.8;
      for (let j = 0; j < 6; j++) stone.post(x, ((j + 0.5) * h) / 6, z, 0.4, 0.42, h / 6 - 0.022, 0xdbcbaf, 8);
      for (const y of [0.28, h - 0.36, h]) stone.block(x, y, z, 1.05, 0.24, 1.05, 0xe1cda2);
      trim.post(x, h - 0.12, z, 0.45, 0.46, 0.105, 0xd7ac5f);
      if (z === -12.7 || z === 11) {
        const bx = x - s * 0.84;
        trim.block(bx, h - 0.27, z, 2.1, 0.06, 0.06, 0xd6b76f);
        trim.block(bx, h - 1.45, z, 0.84, 2.37, 0.044, 0xb4263c);
        trim.block(bx, h - 2.6, z, 0.59, 0.59, 0.044, 0xb4263c, 0.785);
        for (const side of [-1, 1])
          trim.block(bx + 0.374 * side, h - 1.49, z + 0.031, 0.029, 2.3, 0.02, 0xfdd095);
        trim.block(bx, h - 1.42, z + 0.04, 0.43, 0.43, 0.026, 0xffca6a, 0.785);
        trim.block(bx, h - 1.42, z + 0.07, 0.28, 0.28, 0.024, 0x96213e, 0.785);
      }
    }
  }
  const fire: T.Sprite[] = [];
  const flame = flameTexture();
  for (const [x, z] of lamps) {
    stone.post(x, 0.45, z, 0.26, 0.47, 0.89, 0xc8bda1, 8);
    trim.post(x, 1.03, z, 0.117, 0.16, 0.62, 0x744735);
    trim.post(x, 1.32, z, 0.36, 0.15, 0.25, 0xda8033);
    trim.post(x, 1.475, z, 0.34, 0.36, 0.065, 0xffc266);
    trim.post(x, 1.52, z, 0.23, 0.26, 0.08, 0xffce5a, 9, false);
    for (let i = 0; i < 3; i++) {
      const f = glow(
        i === 2 ? flame : soft,
        [0xff5912, 0xff8c15, 0xfff5bd][i],
        [4, 1.47, 0.55][i],
        [4, 2.4, 0.625][i],
        i === 0 ? 0.59 : 1,
      );
      if (i === 2) f.material.blending = T.NormalBlending;
      f.position.set(x, 1.76, z + 0.1);
      fire.push(f);
      scene.add(f);
    }
  }
  const detail = leaves.mesh(),
    grit = wild.mesh(art.rock),
    horizon = far.mesh(art.rock),
    ridge = back.mesh(art.rock);
  scene.add(stone.mesh(art.rock), trim.mesh(), detail, grit, horizon, ridge);
  const motes = new T.BufferGeometry(),
    pts = [];
  for (let i = 0; i < 370; i++) pts.push(rand() * 16 - 8, rand() * 8, -14 + rand() * 33);
  motes.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  const sparks = new T.Points(
    motes,
    new T.PointsMaterial({
      color: 0xffcf71,
      map: soft,
      size: 0.117,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  scene.add(sparks);
  return {
    ground,
    sky,
    step(time: number, camera: T.PerspectiveCamera, tier: number, travel: number) {
      sky.material.uniforms.aspect.value = camera.aspect;
      sky.material.uniforms.pan.value =
        clamp(0.16 * camera.rotation.y + camera.position.x * 0.003, -0.21, 0.21) *
        (1 - 0.92 * clamp(camera.aspect, 0, 1));
      if (!scene.visible) return;
      ground.material.uniforms.truncate.value = Number(travel > 0);
      ground.material.uniforms.clock.value = time;
      fire.forEach((f, i) => {
        const v = Math.sin(time * 9 + i * 4) + 0.44 * Math.sin(time * 16 - i);
        f.position.y = 1.76 + 0.058 * v;
        f.material.rotation = 0.12 * v;
        f.material.opacity = (i % 3 === 0 ? 0.58 : 0.94) + v * 0.082;
        f.visible =
          (tier < 3 || i % 3 !== 0) &&
          f.position.z < camera.position.z - 0.4 &&
          (Math.abs(f.position.x - camera.position.x) < 6.4 || f.position.z < camera.position.z - 5);
      });
      sparks.position.y = 0.41 * Math.sin(time * 0.6);
      sparks.position.x = 0.57 * Math.sin(time * 0.4);
      sparks.visible = detail.visible = tier < 4;
      grit.visible = tier < 3;
      ridge.visible = tier < 4;
      for (const tree of trees) tree.visible = tier < 4 && tree.position.z < camera.position.z - 1.4;
    },
  };
}
export function width(z: number) {
  return 4.9 - 1.56 * Math.exp(-((z - 3.4) ** 2) / 4) - 2.95 * Math.exp(-((z - 13.5) ** 2) / 6);
}

export function flameTexture() {
  return painted(96, (c, n) => {
    const g = c.createLinearGradient(0, 0, 0, n);
    g.addColorStop(0, "#ff410055");
    g.addColorStop(0.45, "#ff8200");
    g.addColorStop(0.86, "#fff5a2");
    g.addColorStop(1, "#ffffca");
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(47, 95);
    c.bezierCurveTo(3, 95, 24, 46, 11, 35);
    c.lineTo(34, 54);
    c.bezierCurveTo(19, 29, 62, 21, 49, 0);
    c.bezierCurveTo(84, 16, 46, 44, 68, 53);
    c.lineTo(83, 34);
    c.bezierCurveTo(78, 57, 108, 87, 47, 95);
    c.fill();
  });
}
