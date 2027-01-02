import * as T from "three";
import { drawPic } from "../pictos";
import { Batch, glow, painted, pi, rng, tau } from "./valley";

export function vortex(soft: T.Texture, rock: T.Texture) {
  const group = new T.Group();
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { t: { value: 0 }, power: { value: 1 } },
    vertexShader: `varying vec2 v;void main(){v=(uv-.5)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;uniform float t,power;
    void main(){
      float r=length(v)*1.18;
      float a=atan(v.y,v.x);
      float w=a*4.+r*18.-t*3.;
      float wave=.022*sin(w)+.013*sin(13.*a-t*2.1+8.*r)+.009*cos(a*23.+t*4.);
      float e=abs(.817+wave-r);
      float halo=.032/(.015+e);
      float spiral=cos(w+2.4*sin(a*3.-t*2.+r*17.)+1.7*cos(a*6.+r*14.-t*5.));
      float stream=.09/(1.08-spiral);
      vec3 c=mix(vec3(.09,.035,.245),vec3(.11,.3,.79),r);
      c+=vec3(.045,.59,1.)*(halo+stream*.64)+pow(halo,3.)*.26+vec3(.34,.1,.59)*sin(2.*a-t*3.+r*19.)*.47;
      c+=vec3(.48,.95,1.)*pow(1.-min(r,1.),3.)*power;
      gl_FragColor=vec4(c,1.-smoothstep(.85,1.13,r));
    }`,
  });
  const plane = new T.Mesh(new T.PlaneGeometry(5.45, 5.45), mat);
  plane.renderOrder = 2;
  group.add(plane);
  const b = new Batch(),
    metal = new Batch();
  for (let i = 0; i < 32; i++) {
    const a = (i * tau) / 32;
    b.block(Math.sin(a) * 2.05, Math.cos(a) * 2.05, -0.18, 0.39, i % 4 === 0 ? 0.52 : 0.372, 0.5, 0xb6c8ff, -a);
    for (const r of [1.91, 2.22])
      metal.block(Math.sin(a) * r, Math.cos(a) * r, 0.087, 0.198 * r, 0.038, 0.032, 0xdca04f, -a, 0, false);
    if (!(i % 2))
      metal.block(
        Math.sin(a) * 2.074,
        Math.cos(a) * 2.074,
        0.11,
        0.176,
        0.176,
        0.046,
        0xb97431,
        pi / 4 - a,
        0,
        false,
      );
    if (!(i % 2))
      metal.block(
        Math.sin(a) * 2.074,
        Math.cos(a) * 2.074,
        0.145,
        0.103,
        0.103,
        0.04,
        i % 4 ? 0xffce75 : 0xabffff,
        pi / 4 - a,
        0,
        false,
      );
  }
  group.add(b.mesh(rock), metal.mesh(), glow(soft, 0x078eff, 7, 7, 0.65));
  const sparks = new Batch();
  const rand = rng(109);
  for (let i = 0; i < 104; i++) {
    const a = rand() * tau,
      r = 1.7 + rand() ** 2 * 0.89;
    sparks.block(
      r * Math.sin(a),
      r * Math.cos(a),
      rand() * 0.6,
      rand() * 0.15,
      0.016,
      0.023,
      i % 3 ? 0x8affff : 0xffd57a,
      -a,
      0,
      false,
    );
  }
  const dust = sparks.mesh();
  group.add(dust);
  return {
    group,
    step(t: number, power: number) {
      mat.uniforms.t.value = t;
      mat.uniforms.power.value = 1 + power * 6;
      dust.rotation.z = t * 1.82;
      group.scale.setScalar(1 + power ** 3 * 2.1 + 0.016 * Math.sin(t * 3));
    },
  };
}

export function gate(scene: T.Group, soft: T.Texture, count = 7) {
  const doors = new T.Group(),
    g = new Batch();
  for (let i = -7; i <= 7; i++) {
    const x = i * 0.31,
      h = 3.18 + Math.sqrt(2.27 ** 2 - x * x);
    g.block(x, h / 2, 0, 0.301, h, 0.36, i % 2 ? 0x234764 : 0x15314b, 0, 0, false);
    g.block(x - 0.14, h / 2, 0.189, 0.019, h - 0.1, 0.018, 0x4b7789, 0, 0, false);
  }
  for (const y of [0.54, 1.21, 3.14]) g.block(0, y, 0.2, 4.54, 0.115, 0.12, 0xa97443, 0, 0, false);
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32;
    for (const r of [1.12, 1.53])
      g.block(Math.sin(a) * r, 2.52 + Math.cos(a) * r, 0.32, r * 0.198, 0.11, 0.14, 0xe8ad5e, -a, 0, false);
    g.block(Math.sin(a) * 1.32, 2.52 + Math.cos(a) * 1.32, 0.26, 0.24, 0.29, 0.16, 0x664732, -a, 0, false);
  }
  for (const [size, color] of [
    [1.35, 0xd39c52],
    [1.19, 0x092236],
    [0.43, 0xfab954],
    [0.29, 0x59eaff],
  ])
    g.block(0, 2.52, 0.58 - size * 0.1, size, size, 0.09, color, pi / 4, 0, false);
  g.block(0, 2.26, 0.65, 0.08, 0.46, 0.08, 0xffe6a3, 0, 0, false);
  // Give the enamel panels, hinge straps and hammered brass their own grain.
  for (const side of [-1, 1])
    for (const y of [0.54, 1.21, 3.14]) {
      for (const x of [1.78, 2.04]) g.block(x * side, y, 0.3, 0.073, 0.073, 0.085, 0xffdf88, pi / 4, 0, false);
    }
  const brass = g.mesh(wood());
  brass.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      `
      vec3 grain = texture2D(map, vMapUv).rgb;
      diffuseColor.rgb *= (0.42+grain.r*1.82)*(.87+.28*sin(vMapUv.y*15.));
    `,
    );
  };
  doors.add(brass);
  const lights: T.Mesh<T.OctahedronGeometry, T.MeshBasicMaterial>[] = [];
  for (let i = 0; i < count; i++) {
    const a = ((i - Math.floor(count / 2)) * tau) / count,
      b = new T.Mesh(new T.OctahedronGeometry(0.202), new T.MeshBasicMaterial({ color: 0x50708a }));
    b.position.set(1.32 * Math.sin(a), 2.52 + 1.32 * Math.cos(a), 0.48);
    b.add(glow(soft, 0x42fff4, 1.4));
    lights.push(b);
    doors.add(b);
  }
  doors.position.set(0, 0, -13.6);
  scene.add(doors);
  const shine = glow(soft, 0x00bfff, 3);
  shine.position.set(0, 2.55, 0.76);
  doors.add(shine);
  return (locks: number, open: number) => {
    lights.forEach((b, i) => {
      b.material.color.setHex(i < locks ? 0xbaffff : 0x647c92);
      b.children[0].visible = i < locks;
    });
    doors.position.y = 7.9 * open;
    shine.material.opacity = 0.42 + 0.05 * locks;
  };
}
function wood() {
  const map = painted(256, (c, n) => {
    const r = rng(781);
    c.fillStyle = "#ad5b25";
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 2500; i++) {
      c.fillStyle = i % 2 ? "#3a0e0663" : "#ffbc633b";
      c.fillRect(r() * n, r() * n, r() * 1.9, 10 + r() * 128);
    }
    for (let i = 0; i < n; i += 42) {
      c.fillStyle = "#43180c";
      c.fillRect(i, 0, 3, n);
      c.fillStyle = "#ffc27a";
      c.fillRect(i + 3, 0, 2, n);
    }
  });
  map.wrapS = map.wrapT = T.RepeatWrapping;
  return map;
}
export function crate(emoji: string, harvest=false) {
  const box = new T.Group(),
    b = new Batch();
  b.block(0, 0.58, 0, 1.15, 1.15, 1.15, 0xffffff, 0, 0, false);
  if(harvest){
    // Explicit UVs on every face, including the side visible from the alley.
    const lid=new T.BoxGeometry(1.14,1.14,1.14)
    const wall=new T.Mesh(lid,new T.MeshStandardMaterial({map:wood(),roughness:.84,color:0xe7a467}))
    wall.position.y=.58
    box.add(wall)
  }else box.add(b.mesh(wood()));
  const frame = new Batch();
  for (const s of [-1, 1]) {
    for (const y of [0.08, 1.09]) {
      frame.block(0, y, s * 0.588, 1.21, 0.13, 0.105, 0xc87a33, 0, 0, false);
      frame.block(s * 0.58, y, 0, 0.1, 0.13, 1.22, 0xbb6627, 0, 0, false);
    }
    frame.block(s * 0.531, 0.59, 0.58, 0.13, 0.96, 0.13, 0xeda452, 0, 0, false);
    frame.block(0, 0.58, 0.61, 1.31, 0.105, 0.05, 0xd88133, (s * pi) / 4, 0, false);
    for (const y of [0.087, 1.088]) {
      frame.block(s * 0.518, y, 0.65, 0.203, 0.17, 0.07, 0x55332a, 0, 0, false);
      frame.block(s * 0.519, y, 0.69, 0.073, 0.073, 0.04, 0xffd27b, pi / 4, 0, false);
    }
  }
  if(harvest)for(const s of [-1,1]){
    for(const d of [-1,1]){
      frame.block(s*.58,.58,d*.515,.11,1.14,.13,0x91422c)
      for(const y of [.096,1.083]){
        frame.block(s*.627,y,d*.514,.061,.18,.206,0x3e2732)
        frame.block(s*.66,y,d*.515,.043,.066,.066,0xffbf4c,0,0,false)
      }
    }
    frame.block(s*.591,.58,0,1.26,.094,.055,0xbf682e,pi*.25,s*pi*.5)
    frame.block(s*.49,.59,-.59,.16,.99,.07,0x974821)
    frame.block(0,1.16,s*.49,1.15,.042,.117,0xf2a653)
  }
  box.add(frame.mesh());
  if (!emoji) return box;
  const sign = painted(256, (c, n) => {
    c.beginPath();
    c.arc(128, 128, 124, 0, tau);
    c.fillStyle = "#391c0d";
    c.fill();
    c.beginPath();
    c.arc(128, 128, 117, 0, tau);
    c.fillStyle = "#ffc15c";
    c.fill();
    c.beginPath();
    c.arc(128, 128, 109, 0, tau);
    c.fillStyle = "#fff0c2";
    c.fill();
    drawPic(c, emoji, n / 2, n / 2, 176);
  });
  const disk = new T.Mesh(
    new T.PlaneGeometry(0.98, 0.98),
    new T.MeshBasicMaterial({ map: sign, alphaTest: 0.35 }),
  );
  disk.position.set(0, 0.641, 0.83);
  disk.rotation.x = -0.34;
  box.add(disk);
  return box;
}
export function effects(scene: T.Scene, soft: T.Texture) {
  const ring = (a: number, b: number, color: number) => {
    const m = new T.Mesh(
      new T.RingGeometry(a, b, 56),
      new T.MeshBasicMaterial({ color, transparent: true, side: T.DoubleSide, depthWrite: false }),
    );
    m.rotation.x = -pi / 2;
    m.position.y = 0.044;
    return m;
  };
  const mark = ring(0.96, 1, 0xff5722),
    fill = ring(0, 1, 0xf13d13),
    safe = ring(0.95, 1, 0xffde73);
  const beam = glow(soft, 0xffc345, 1.36, 5.6);
  const missile = glow(soft, 0xff5409, 2.85);
  const core = glow(soft, 0xffed6a, 1.06);
  const warning = ring(0.95, 1, 0x83f6ff);
  const cut = new T.Mesh(
    new T.RingGeometry(0.82, 1, 36, 1, 0, 2.8),
    new T.MeshBasicMaterial({
      color: 0xffffbc,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  const bubble = new T.Mesh(
    new T.IcosahedronGeometry(1.15, 1),
    new T.MeshBasicMaterial({ wireframe: true, color: 0x80f5ff, transparent: true, opacity: 0.28 }),
  );
  scene.add(safe, mark, fill, beam, missile, core, warning, cut, bubble);
  const bits = new T.BufferGeometry(),
    points = new Float32Array(64 * 3),
    vel = points.slice();
  const dots = new T.Points(
    bits,
    new T.PointsMaterial({
      size: 0.14,
      depthWrite: false,
      map: soft,
      transparent: true,
      blending: T.AdditiveBlending,
    }),
  );
  bits.setAttribute("position", new T.BufferAttribute(points, 3));
  dots.frustumCulled = false;
  scene.add(dots);
  let life = 0;
  const debris = new T.InstancedMesh(
    new T.BoxGeometry(0.2, 0.5, 0.09),
    new T.MeshBasicMaterial({ color: 0xb86a39 }),
    12,
  );
  debris.frustumCulled = false;
  scene.add(debris);
  const dummy = new T.Object3D();
  return {
    mark,
    fill,
    missile,
    core,
    warning,
    safe,
    beam,
    cut,
    bubble,
    blast(x: number, y: number, z: number, color: number, chips = false, pottery = false) {
      life = 0.74;
      dots.material.color.setHex(color);
      debris.visible = chips;
      debris.material.color.setHex(pottery ? (color === 0xd67b50 ? color : 0x31d2d3) : 0xb86a39);
      for (let i = 0; i < points.length; i += 3) {
        points.set([x, y, z], i);
        const a = Math.random() * tau,
          r = 1 + Math.random() * 4;
        vel.set([Math.sin(a) * r, Math.random() * 5 + 1, Math.cos(a) * r], i);
      }
    },
    step(dt: number, eye: T.Vector3) {
      life -= dt;
      dots.visible = life > 0;
      if (life <= 0) {
        debris.visible = false;
        return;
      }
      dots.material.opacity = Math.min(1, life * 2.3);
      for (let i = 0; i < points.length; i += 3) {
        vel[i + 1] -= dt * 13;
        for (let j = i; j < i + 3; j++) points[j] += vel[j] * dt;
        if (i < 36 && debris.visible) {
          dummy.position.fromArray(points, i);
          dummy.rotation.set(life * 11 + i, i * 5, life * 9);
          // Limit each chip's apparent size even when it flies straight
          // back at the player. Keep the prize visible through the spray.
          const distance = dummy.position.distanceTo(eye);
          dummy.scale.setScalar(Math.max(0, Math.min(.63, (distance - .44) * .32, life * 2)));
          dummy.updateMatrix();
          debris.setMatrixAt(i / 3, dummy.matrix);
        }
      }
      debris.instanceMatrix.needsUpdate = true;
      bits.attributes.position.needsUpdate = true;
    },
  };
}
