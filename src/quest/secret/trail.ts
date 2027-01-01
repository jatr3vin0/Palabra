import * as T from "three";
import type { Game } from "./game";
import type { Art } from "./load";
import { Batch, glow, pi, rng } from "./valley";
import { entrances } from "./vault";
import { at, breadth, bridge, trials, outsideRoad } from "./path";

export function putOnRoad(item: T.Object3D, x: number, z: number, y = 0) {
  const p = at(x, z, y);
  item.position.set(p.x, p.y, p.z);
  item.rotation.y = p.yaw;
}
// Keep the same surface normals all the way through a bend. Lamp pools are
// baked along the road. Only the moving glints use the phone's fragment units.
function paving(art: Art) {
  const positions: number[] = [],
    uv: number[] = [],
    index: number[] = [],
    shade: number[] = [];
  const across = 12;
  for (let i = 0; i <= 356; i++) {
    const s = 10 + i * 0.5,
      half = breadth(s) + 0.74;
    for (let j = 0; j <= across; j++) {
      const lane = ((2 * j) / across - 1) * half,
        p = at(lane, s, 0.014);
      positions.push(p.x, p.y, p.z);
      uv.push(lane, s);
      const d = (Math.abs(lane) - half + 0.36) ** 2 + (((s + 5) % 10) - 5) ** 2;
      shade.push(Math.max(0, 1 / (1 + d * 0.57) - 0.06), half, bridge(s) ? 1 : 0);
      if (i && j) {
        const k = i * (across + 1) + j;
        index.push(k - across - 2, k - 1, k, k - across - 2, k, k - across - 1);
      }
    }
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
  geo.setIndex(index);
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute("bake", new T.Float32BufferAttribute(shade, 3));
  const m = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      stone: { value: art.stones },
      earth: { value: art.earth },
      relief: { value: art.normal },
      tick: { value: 0 },
    },
    vertexShader: `
 attribute vec3 bake; varying vec3 light;varying vec2 lane; varying vec3 pos;
 void main(){pos=position;light=bake;lane=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}
 `,
    fragmentShader: `
 varying vec3 light;varying vec2 lane; varying vec3 pos;
 uniform sampler2D stone,earth,relief;uniform float tick;
 void main(){
  vec2 t=lane*vec2(.2,-.2);
  vec3 tiles=texture2D(stone,t).rgb, dirt=texture2D(earth,t*.85).rgb;
  vec3 eye=normalize(cameraPosition-pos);
  vec3 n=texture2D(relief,t).rgb*2.-1.;n=normalize(vec3(n.x,n.z,-n.y));
  float side=abs(lane.x+.17*sin(lane.y*1.31)+.13*cos(lane.y*.8));
  float p=1.-smoothstep(1.12,2.03,side+.78*dirt.r-.84*tiles.g);
  float flecks=.57+.5*smoothstep(-.65,.44,sin(lane.y*.71+lane.x*1.4)+.57*sin(lane.y*2.+lane.x*.6));
  vec3 moon=normalize(vec3(-.46,.66,-1.));
  float shine=pow(max(0.,dot(n,normalize(eye+moon))),22.);
  float lightLevel=max(dot(n,moon),0.);
  vec3 base=mix(dirt*vec3(.64,.84,.76),tiles,p);
  vec3 illumination=vec3(.2,.37,.62)+lightLevel*vec3(.5,.63,.74);
  vec3 col=base*illumination*flecks+vec3(.16,.43,.57)*shine*p;
  float lamp=light.x*(.96+.06*sin(tick*6.4+lane.y));
  col+=lamp*base*vec3(3.56,1.37,.36)*(.78+n.x*sign(lane.x)*.7);
  if(light.z>.5){
    float row=lane.y*2.45;
    float grain=texture2D(earth,vec2(lane.x*.09,row*.22)).g;
    float v=fract(row+.02*grain);
    vec3 board=mix(vec3(.064,.04,.04),vec3(.46,.32,.21),grain*1.6);
    float nail=length(vec2((abs(lane.x)-light.y+.8)*2.45,v-.5));
    board*=.76+.19*cos(floor(row)*43.)+.23*sin(lane.x*1.1+floor(row));
    board*=.27+.86*smoothstep(.0,.053,v);
    board+=.18*(smoothstep(.04,.06,v)-smoothstep(.06,.08,v));
    col=board*(vec3(.68,.87,1.33)*flecks+lamp*vec3(2.6,1.,.29))+.16*(1.-smoothstep(.04,.115,nail));
  }
  gl_FragColor=vec4(mix(col,vec3(.23,.405,.57),smoothstep(8.,38.,length(cameraPosition-pos))),1.);
 }`,
  });
  return new T.Mesh(geo, m);
}
// Each section has separate batches so a phone never submits the whole valley.
class RoadBatch extends Batch {
  override put(
    geo: T.BufferGeometry,
    lane: number,
    y: number,
    s: number,
    tint: number,
    rz = 0,
    ry = 0,
    rx = 0,
    lit = true,
  ) {
    const p = at(lane, s, y);
    const first = this.p.length;
    super.put(geo, p.x, p.y, p.z, tint, rz, ry + p.yaw, rx, lit);
    if (!lit) return;
    const lamp =
      Math.max(0, 1 - Math.abs(((s + 5) % 10) - 5) * 0.27) * Math.max(0, 1 - Math.abs(y - 1.6) * 0.25);
    for (let i = first; i < this.p.length; i += 3) {
      this.colors[i] *= 1.1 + 1.68 * lamp;
      this.colors[i + 1] *= 1.08 + 0.42 * lamp;
      this.colors[i + 2] *= 1.04 - 0.12 * lamp;
    }
  }
}
export function trail(scene: T.Scene, art: Art, soft: T.Texture, g: Game) {
  const road = new T.Group(),
    ground = paving(art);
  scene.add(road);
  road.add(ground);
  const rand = rng(108);
  const pieces: { group: T.Group; detail: T.Mesh; mid: number }[] = [];
  const lights: { halo: T.Sprite; z: number }[] = [];
  const water = new T.Mesh(
    new T.PlaneGeometry(175, 244),
    new T.ShaderMaterial({
      uniforms: { time: { value: 0 }, ripples: { value: art.normal } },
      vertexShader: `
  varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying vec3 p;uniform float time;uniform sampler2D ripples;
  void main(){
   vec2 st=p.xz*vec2(.048,.22);
   vec3 a=texture2D(ripples,st+time*vec2(.02,-.05)).rgb;
   vec3 b=texture2D(ripples,st.yx+time*vec2(.026,.035)).rgb;
   vec3 n=normalize(vec3(a.x+b.y-1.,1.,b.x+a.y-1.));
   vec3 eye=normalize(cameraPosition-p);
   float glint=pow(max(0.,dot(n,normalize(eye+vec3(.1,.46,-.96)))),34.);
   vec3 c=mix(vec3(.014,.125,.19),vec3(.2,.78,.94),glint);
   gl_FragColor=vec4(mix(c,vec3(.24,.4,.56),smoothstep(9.,35.,length(cameraPosition-p))),1.);
  }`,
    }),
  );
  water.rotation.x = -pi * 0.5;
  water.position.set(0, -4.2, 76);
  road.add(water);
  const drops: T.Mesh[] = [];
  const fallMat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { noise: { value: art.earth }, time: water.material.uniforms.time },
    vertexShader: `varying vec2 v;varying vec3 pos;void main(){v=uv;pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
    fragmentShader: `uniform sampler2D noise;uniform float time;varying vec2 v;varying vec3 pos;
 void main(){vec2 st=vec2(v.x*1.74,v.y*.65+time*.45);float f=texture2D(noise,st).g+texture2D(noise,st*vec2(2.,1.3)).r*.4;
 float alpha=smoothstep(.0,.15,min(v.x,1.-v.x))*smoothstep(.02,.49,f);
 gl_FragColor=vec4(mix(vec3(.25,.58,.8),vec3(.86,.98,1.),f+pow(1.-v.y,5.)),alpha*(1.-smoothstep(13.,32.,length(cameraPosition-pos))));}`,
  });
  // Lanterns, slate roofs, granite buttresses and glass all have separate tints.
  const wheel = new T.Group();
  for (let start = 10; start < 186; start += 16) {
    const group = new T.Group(),
      stone = new RoadBatch(),
      wood = new RoadBatch(),
      wild = new RoadBatch(),
      paint = new RoadBatch();
    const pine = (x: number, s: number, h: number) => {
      x = outsideRoad(x, s, h * 0.235);
      wood.post(x, h * 0.27, s, 0.093, 0.21, h * 0.68, 0x664435, 6);
      for (let i = 0; i < 4; i++) {
        const r = h * (0.235 - 0.035 * i);
        wild.put(
          new T.ConeGeometry(r, h * 0.53, 8, 1, true),
          x,
          h * (0.39 + i * 0.136),
          s,
          [0x1b4a4b, 0x166056, 0x237161, 0x488d71][i],
          0,
          rand() * 6,
        );
      }
    };
    const home = (side: number, s: number) => {
      const x = side * (breadth(s) + 2.85),
        ink = 0x503234;
      const h = 3.75 + rand() * 2,
        front = x - side * 1.99;
      stone.block(x, h * 0.5 - 1, s, 3.94, h + 2, 4.99, 0xdac6ab);
      stone.block(x, h * 0.67, s, 4.04, h * 0.62, 5, rand() < 0.5 ? 0xffc986 : 0xffdaba);
      for (const a of [-1, 1]) {
        wood.block(x + a * 0.98, h + 0.85, s, 3.13, 0.23, 5.48, 0x33415c, -a * 0.747);
        wood.block(x + a * 2.12, h - 0.21, s, 0.12, 0.19, 5.47, ink);
        for (let j = 0; j < 4; j++)
          wood.block(x + a * (0.4 + j * 0.5), h + 1.63 - j * 0.47, s, 0.13, 0.16, 5.55, 0x435972, -a * 0.747);
      }
      stone.post(x + 0.63, h + 1.36, s - 1.1, 0.34, 0.39, 2.5, 0xb59178, 5);
      for (const z of [-2.36, -1, 1, 2.36]) wood.block(front, h * 0.5, s + z, 0.2, h, 0.17, ink);
      for (const y of [0.24, 2.28, h - 0.1]) wood.block(front, y, s, 0.23, 0.21, 5.07, ink);
      wood.block(front, 1.06, s, 0.1, 2.12, 1.29, 0x693a2a);
      for (let i = -3; i <= 3; i++)
        wood.block(front - side * 0.07, 1.1, s + i * 0.16, 0.08, 1.94, 0.034, 0xc38a57);
      for (const z of [-1.65, 0, 1.65]) {
        const y = (h + 2.23) * 0.5;
        wood.block(front, y, s + z, 0.18, 1.45, 0.99, ink);
        for (const a of [-0.207, 0.207])
          for (const b of [-0.27, 0.27])
            paint.block(
              front - side * 0.106,
              y + b,
              s + z + a,
              0.055,
              0.47,
              0.337,
              rand() < 0.22 ? 0xc95a20 : 0xffcf7a,
              0,
              0,
              false,
            );
        wood.block(front - side * 0.19, y - 0.68, s + z, 0.37, 0.14, 1.16, 0x6e3932);
        for (let i = 0; i < 7; i++)
          wild.put(
            new T.IcosahedronGeometry(0.123),
            front - side * 0.32,
            y - 0.55 + rand() * 0.12,
            s + z + (i - 3) * 0.14,
            i % 2 ? 0xff697c : 0x57844f,
          );
      }
      for (let i = 0; i < 11; i++) {
        const z = s + (i - 5) * 0.32;
        paint.block(
          front - side * 0.57,
          2.37,
          z,
          1.22,
          0.11,
          0.325,
          i % 2 ? 0xd63938 : 0xffcf8d,
          0.32 * side,
        );
        paint.block(front - side * 1.14, 2.08, z, 0.085, 0.27, 0.325, i % 2 ? 0xd63938 : 0xffcf8d);
      }
    };
    const arch = (s: number, r: number) => {
      for (const u of [-1, 1]) {
        for (let i = 0; i < 6; i++) stone.block(u * r, (i + 0.5) * 0.56, s, 0.77, 0.547, 1.47, 0xe4d2ad);
        for (const h of [0.22, 3.16]) stone.block(u * r, h, s, 1.08, 0.32, 1.76, 0xffe6c2);
        paint.block(u * r, 3.33, s, 1.06, 0.07, 1.73, 0xd59b39);
      }
      for (let i = 0; i < 21; i++) {
        const a = ((i + 0.5) * pi) / 21;
        stone.block(
          r * Math.cos(a),
          3.37 + Math.sin(a) * r,
          s,
          ((r + 0.15) * pi) / 21,
          i === 10 ? 0.95 : 0.74,
          1.42,
          0xe2d6b4,
          a - pi / 2,
        );
      }
    };
    for (let s = start; s < start + 16 && s < 186; s++) {
      const w = breadth(s),
        cross = bridge(s);
      if ([14, 39, 63, 110, 138, 166].includes(s)) arch(s, 3.18);
      if ([125, 132, 139, 146, 153].includes(s)) home(s === 132 || s === 146 ? -1 : 1, s);
      if ([127, 142, 154].includes(s)) {
        for (let i = -6; i <= 6; i++) {
          const h = 4.1 + 0.017 * i * i;
          wood.block(i * 0.49, h, s, 0.51, 0.03, 0.03, 0x382317, i * 0.073);
          paint.put(
            new T.OctahedronGeometry(0.105).scale(1, 1.58, 1),
            i * 0.49,
            h - 0.16,
            s,
            i % 2 ? 0xffc65a : 0xffebbb,
            0,
            0,
            0,
            false,
          );
        }
      }
      for (const u of [-1, 1]) {
        const lane = (w + 0.48) * u;
        if (cross) {
          wood.block(lane, -0.12, s, 0.32, 0.44, 1.73, 0x735036);
          wood.block(lane, 0.76, s, 0.115, 0.14, 1.53, 0xab7950);
          wood.block(lane, 0.41, s, 0.06, 0.07, 1.46, 0x6b4434);
          if (!(s % 2)) {
            wood.post(lane, 0.41, s, 0.102, 0.167, 1.18, 0x52312a, 7);
            paint.post(lane, 0.89, s, 0.158, 0.166, 0.118, 0xb67c35, 7);
          }
        } else {
          if (s % 2 === 0) stone.block(0, -4.1, s, (w + 0.67) * 2, 6.5, 3.16, 0x72868e);
          const low = s > 123 && s < 158;
          stone.put(
            new T.DodecahedronGeometry(0.69).scale(1, 0.3 + rand() * 0.37, 1.51),
            lane + 0.13 * u,
            -0.12,
            s,
            0x979685,
            rand() * 0.16,
            rand() * 0.46,
          );
          for (let j = 0; j < 5; j++) {
            const xx = u * (w - 0.38 + rand() * 0.8),
              zz = s + rand(),
              h = 0.14 + rand() * 0.42;
            wild.put(
              new T.ConeGeometry(0.094, h, 3, 1, true),
              xx,
              h * 0.38,
              zz,
              [0x67a358, 0x3c8462, 0x75a06e][j % 3],
              rand() - 0.5,
              rand() * 3,
            );
            if (!j)
              wild.put(
                new T.OctahedronGeometry(0.079),
                xx,
                h * 0.86,
                zz,
                s % 2 ? 0xff9473 : 0x99acff,
                0,
                0,
                0,
                false,
              );
          }
          if (!low && s % 3 === 1) pine((w + 1.86 + rand() * 1.77) * u, s, 2.8 + rand() * 6);
        }
        if (s % 10 === 0) {
          const y = cross ? 1.22 : 1.62;
          wood.post(lane, y * 0.5, s, 0.082, 0.15, y, 0x593827, 7);
          paint.post(lane, y, s, 0.133, 0.14, 0.11, 0xb27c32, 8);
          paint.post(lane, y + 0.24, s, 0.174, 0.127, 0.42, 0xffc151, 6, false);
          paint.post(lane, y + 0.53, s, 0.019, 0.26, 0.21, 0x462e36, 6);
          const lamp = glow(soft, 0xff7e25, 2.4, 2.95, 0.89);
          putOnRoad(lamp, lane, s, y + 0.25);
          lights.push({ halo: lamp, z: s });
          group.add(lamp);
        }
        if (s % 6 === 1) {
          const h = 5 + rand() * 13,
            x = outsideRoad(u * (11 + rand() * 6), s, 5);
          stone.put(
            new T.DodecahedronGeometry(1).scale(3 + rand() * 2, h, 4),
            x,
            -3.8,
            s,
            0x87919d,
            0.09 * u,
            rand(),
          );
          if (rand() > 0.64) {
            const top = h * 0.77 + rand() * 4;
            stone.post(x, top * 0.5, s, 1.46, 1.82, top, 0xc9bda6, 10);
            stone.post(x, top, s, 1.78, 1.51, 0.81, 0xe9d8be, 10);
            wood.post(x, top + 1.72, s, 0.04, 1.88, 3.29, 0x4b526c, 10);
            for (let i = -1; i <= 1; i++)
              paint.block(x + i * 0.63, top - 1, s + 1.38, 0.16, 0.56, 0.11, 0xffda7a, 0, 0, false);
          }
        }
      }
      if ([98, 71, 34].includes(s)) {
        const lane = s === 98 ? 8 : -9;
        stone.put(new T.DodecahedronGeometry(1).scale(3, 9, 3.5), lane * 1.29, 0.5, s, 0x697488);
        const fall = new T.Mesh(new T.PlaneGeometry(5, 15.8), fallMat);
        putOnRoad(fall, lane, s, 1.4);
        fall.rotation.y -= Math.sign(lane) * 1.31;
        drops.push(fall);
        group.add(fall);
        for (let j = 0; j < 4; j++) {
          const mist = glow(soft, 0x93eeff, 5, 3, 0.52);
          putOnRoad(mist, lane * 0.88, s + j - 2, -3.52 + rand());
          group.add(mist);
        }
      }
      if (s === 119) {
        stone.post(-6, 2, s, 1.54, 2.21, 9.66, 0xdeb88b, 12);
        wood.post(-6, 7.8, s, 0, 1.92, 2.61, 0xb65036, 12);
        putOnRoad(wheel, -4.08, s, 5.63);
        wheel.rotation.y += pi * 0.41;
        const sails = new Batch();
        for (let i = 0; i < 4; i++) {
          const a = i * pi * 0.5;
          sails.block(1.76 * Math.cos(a), 1.76 * Math.sin(a), 0, 3.62, 0.13, 0.14, 0x67331c, a, 0, false);
          for (let j = 0; j < 9; j++) {
            const l = 1.16 + j * 0.28;
            sails.block(
              l * Math.cos(a) - 0.36 * Math.sin(a),
              l * Math.sin(a) + 0.36 * Math.cos(a),
              0,
              0.259,
              0.62,
              0.077,
              j === 7 ? 0xb93039 : 0xe5bf85,
              a,
              0,
              false,
            );
          }
        }
        wheel.add(sails.mesh());
        group.add(wheel);
      }
    }
    const detail = wild.mesh();
    group.add(stone.mesh(art.rock), wood.mesh(), paint.mesh(), detail);
    road.add(group);
    pieces.push({ group, mid: start + 8, detail });
  }
  const portals = entrances.map((z) => {
    const portal = new T.Group(),
      frame = new Batch();
    for (const side of [-1, 1]) {
      for (let i = 0; i < 7; i++) frame.block(side * 2.14, (i + 0.5) * 0.49, 0, 0.73, 0.476, 0.92, 0xc1afb1);
      frame.block(side * 2.14, 3.49, 0, 0.94, 0.27, 1.02, 0xf2cb89);
      const glowBlue = glow(soft, 0x4ceeff, 2.88, 5);
      glowBlue.position.set(side * 1.45, 1.7, 0.16);
      portal.add(glowBlue);
    }
    for (let i = 0; i < 19; i++) {
      const a = (pi * (i + 0.5)) / 19;
      frame.block(Math.cos(a) * 2.14, 3.43 + Math.sin(a) * 2.14, 0, 0.38, 0.79, 1.01, 0xe9d6af, a - pi / 2);
    }
    frame.block(0, 1.57, 0, 3.84, 3.76, 0.53, 0x03071a, 0, 0, false);
    for (let i = 0; i < 8; i++)
      frame.block(
        0,
        3.56 + i * 0.224,
        0,
        Math.sqrt(1.9 ** 2 - (i * 0.224) ** 2) * 2,
        0.31,
        0.53,
        0x03071a,
        0,
        0,
        false,
      );
    const near = glow(soft, 0x187cff, 5.3, 6.7);
    near.position.set(0, 1.92, 0.34);
    portal.add(frame.mesh(art.rock), near);
    putOnRoad(portal, 0, z - 0.46);
    road.add(portal);
    return portal;
  });
  const roadblocks = trials.map(({ act, z }) => {
    const object = new T.Group(),
      b = new Batch(),
      w = breadth(z);
    if (act === "strike") {
      for (let i = -6; i <= 6; i++) {
        b.block(
          (i * w) / 6,
          0.73,
          0,
          w / 6 - 0.028,
          1.51 + rand() * 0.33,
          0.16,
          i % 2 ? 0x88401c : 0xb15926,
          0,
          0,
          false,
        );
        b.block((i * w) / 6, 0.77, 0.113, 0.055, 1.46, 0.05, 0x582418, 0, 0, false);
      }
      for (const tilt of [-0.29, 0.29]) b.block(0, 0.86, 0.2, 2 * w, 0.18, 0.15, 0xd88c46, tilt, 0, false);
    } else if (act === "jump") {
      b.block(0, 0.27, 0, w * 2 + 0.92, 0.51, 0.48, 0x734332, 0, 0, false);
      for (let i = -5; i <= 5; i++)
        b.block(i * 0.32, 0.28, 0.25, 0.156, 0.49, 0.051, 0xffcc63, -0.38, 0, false);
    } else {
      for (let i = -5; i <= 5; i++) {
        const spark = glow(soft, 0xff4510, 1.31, 2.4);
        spark.position.set(i * 0.38, 0.81, 0);
        object.add(spark);
        b.put(
          new T.OctahedronGeometry(0.21).scale(1, 3.2 + rand(), 1),
          i * 0.39,
          0.52,
          0,
          0xffba25,
          0.16,
          0,
          0,
          false,
        );
      }
    }
    object.add(b.mesh());
    putOnRoad(object, 0, z);
    road.add(object);
    return object;
  });
  const guide = new Batch();
  for (const u of [-1, 1]) guide.block(u * 0.21, 0, 0.11, 0.56, 0.028, 0.135, 0xffdf88, 0, -u * 0.57, false);
  const arrows = Array.from({ length: 4 }, () => {
    const a = guide.mesh();
    a.material.transparent = true;
    a.material.depthWrite = false;
    road.add(a);
    return a;
  });
  const mote = new T.BufferGeometry(),
    centers = [];
  for (let i = 0; i < 1450; i++) {
    const p = at((rand() - 0.5) * 11, rand() * 177 + 9, rand() * 5);
    centers.push(p.x, p.y, p.z);
  }
  mote.setAttribute("position", new T.Float32BufferAttribute(centers, 3));
  const flies = new T.Points(
    mote,
    new T.PointsMaterial({
      size: 0.15,
      map: soft,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      color: 0xffca58,
    }),
  );
  road.add(flies);
  return (time: number, tier: number) => {
    const s = g.z;
    road.visible = g.onRoad;
    if (!road.visible) return;
    ground.material.uniforms.tick.value = water.material.uniforms.time.value = time;
    wheel.rotation.order = "YXZ";
    wheel.rotation.z = time * 0.52;
    flies.position.y = Math.sin(time) * 0.37;
    flies.visible = tier < 3;
    for (const { group, detail, mid } of pieces) {
      group.visible = mid > s - (tier < 3 ? 42 : 32) && mid < s + 13;
      detail.visible = tier < 4 && mid > s - 29;
    }
    for (const l of lights) {
      l.halo.visible = l.z < s + 1 && l.z > s - 21;
      l.halo.material.opacity = 0.85 + 0.1 * Math.sin(l.z + time * 7);
    }
    portals.forEach((p, i) => {
      p.visible = g.visited <= i && Math.abs(s - entrances[i]) < 28;
    });
    roadblocks.forEach((b, i) => {
      b.visible = g.phase === "trail" && g.round === i + 1 && !g.cleared;
      if (i === 2) b.scale.y = 1 + 0.19 * Math.sin(time * 10);
    });
    arrows.forEach((a, i) => {
      const ahead = 2.6 + i * 1.24;
      a.visible = g.phase === "trail" && !g.obstacle && s > ahead + 10;
      if (a.visible) {
        putOnRoad(a, g.x * 0.4, s - ahead, 0.099);
        a.rotation.x = -Math.atan(at(0, s - ahead + 0.5).y - at(0, s - ahead - 0.5).y);
        a.material.opacity = 0.49 + 0.38 * Math.sin(time * 4 - i * 1.2);
      }
    });
    if (g.phase === "trail" && g.walk && g.stepClock > 0.26) {
      if (bridge(s) && Math.floor(s) % 8 === 1 && g.stepClock === 0.295) g.audio.fx("wave", 0.32);
      if (s > 125 && s < 160 && Math.floor(s) % 14 === 1 && g.stepClock === 0.295) g.audio.fx("bird", 0.25);
    }
  };
}
