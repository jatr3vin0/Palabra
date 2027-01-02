import * as T from "three";
import { clone } from "three/examples/jsm/utils/SkeletonUtils.js";
import { dawn } from "./hillView";
import { Actor, type Art } from "./load";
import type { Game } from "./game";
import { Night } from "./towerView";
import { shade, glow, clamp, pi, tau, rng } from "./valley";
import { relic, iron, ember, gold, ice, lantern } from "./ravineProps";
import { isWoman, visitorVoice } from "./peregrinas";
import { visitors as cast, middle, startRow, reach, host, danger, type Ravine } from "./ravine";
import { tile, type Mark } from "./vault";
import { riverView } from "./riverView";
import { gardenView } from "./gardenView";
import { castleWorld } from "./castleView";
import { drawPic, picHere } from "../pictos";
import { powers9 } from "./ravineLines";

// Aim each joint in the coordinate space of its animated parent.
// The clip supplies the shoulder and wrist rotation for both rigs.
function reachHand(body:T.Group,up:boolean){
  const target=new T.Vector3(),aim=new T.Vector3(),q=new T.Quaternion();
  for(const [name,child,y] of [["RightArm","RightForeArm",up?.32:-.54],["RightForeArm","RightHand",up?.77:-.14]] as const){
    const joint=body.getObjectByName(name),end=body.getObjectByName(child);
    if(!joint?.parent||!end)return;
    joint.parent.getWorldQuaternion(q);
    aim.set(.24,y,up?-1:1).normalize().applyQuaternion(q.invert());
    target.copy(end.position).normalize().applyQuaternion(joint.quaternion);
    joint.quaternion.premultiply(q.setFromUnitVectors(target,aim));
  }
}
const obsidian = 0x424b65,
  moon = 0x8e97a9,
  jet = 0x172238;
const hand = 0xffd680;
const bank = tile * middle;
function road(art: Art) {
  const b = new Night(),
    r = rng(68);
  b.block(0, -0.22, 0, tile, 0.44, tile, 0xd6c9c8);
  b.post(0, -4.66, 0, 2.34, 1.73, 9, 0x514965, 7);
  for (let i = 0; i < 8; i++) {
    const a = (tau * i) / 8;
    b.put(
      new T.DodecahedronGeometry(0.46 + r() * 0.47).scale(0.81, 2.35, 0.87),
      1.94 * Math.sin(a),
      -1.94,
      1.94 * Math.cos(a),
      0xb0a0a2,
      r() - 0.5,
      r(),
    );
  }
  for (let i = 0; i < 14; i++) {
    const x = (r() > 0.5 ? 1 : -1) * (1.47 + r() * 0.74);
    b.put(new T.DodecahedronGeometry(0.026 + r() * 0.13), x, -0.007, r() * 4.48 - 2.24, 0xb3b4c7);
  }
  const m = b.mesh(art.stones);
  const warmth = { value: 0 },
    flame = { value: 0 };
  m.material.onBeforeCompile = (s) => {
    s.uniforms.warmth = warmth;
    s.uniforms.flame = flame;
    s.vertexShader =
      "varying vec3 localEye;\n" +
      s.vertexShader.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\nlocalEye=mvPosition.xyz;",
      );
    s.fragmentShader =
      "varying vec3 localEye;uniform float warmth,flame;\n" +
      s.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
      float d=length(localEye);
      float lamp=exp(-.062*pow(max(0.,d-2.),2.))*smoothstep(.25,.82,-localEye.z/d);
      vec3 shade=mix(vec3(.22,.4,.65),vec3(.98,.12,.045),flame);
      outgoingLight*=shade+lamp*vec3(2.25,1.35,.48)*warmth;
      outgoingLight+=lamp*vec3(.065,.03,.009)*warmth;
      #include <opaque_fragment>`,
      );
  };
  return { m, warmth, flame };
}
function tree() {
  const b = new Night(),
    r = rng(741);
  function branch(pt: T.Vector3, dir: T.Vector3, rad: number, depth: number) {
    const end = pt.clone().add(dir),
      mid = pt.clone().lerp(end, 0.5);
    const geom = new T.CylinderGeometry(rad * 0.59, rad, dir.length() + rad * 0.24, 6);
    geom.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.clone().normalize()),
    );
    b.put(geom, mid.x, mid.y, mid.z, 0x353147);
    if (depth > 0)
      for (const s of [-1, 1]) {
        const child = dir.clone().multiplyScalar(0.59);
        child.x += s * (0.31 + r()) * dir.length() * 0.45;
        child.z += (r() - 0.5) * dir.length() * 0.83;
        child.y += (r() - 0.42) * 0.82;
        branch(end, child, rad * 0.59, depth - 1);
      }
  }
  branch(new T.Vector3(0, -1.3, 0), new T.Vector3(-0.28, 3.91, 0.37), 0.418, 4);
  for (let i = 0; i < 6; i++)
    b.post(0.285 * Math.sin(i), 0.32, 0.285 * Math.cos(i), 0.04, 0.28, 1.42, 0x2f293a, 5);
  return b.mesh();
}
function body() {
  const b = new Night();
  for (const s of [-1, 1]) {
    b.post(2.67 * s, 2.21, 0, 0.38, 0.52, 4.54, obsidian, 9);
    for (const y of [0.17, 0.59, 3.4, 4.22])
      b.post(s * 2.67, y, 0, 0.6, 0.63, 0.24, y === 3.4 ? 0xad7435 : moon, 9);
    b.post(2.67 * s, 4.91, 0, 0.01, 0.62, 1.27, jet, 6);
    for (let j = 0; j < 9; j++) {
      const a = ((j + 0.5) * pi) / 18;
      b.block(
        s * 2.67 * Math.cos(a),
        3.9 + 2.65 * Math.sin(a),
        0,
        0.75,
        0.482,
        0.72,
        j % 2 ? obsidian : 0x606482,
        s * a,
      );
      b.block(s * 2.395 * Math.cos(a), 3.9 + 2.395 * Math.sin(a), 0.39, 0.127, 0.422, 0.07, 0xc68c53, s * a);
    }
    b.block(s * 2.67, 3.02, 0.44, 0.55, 1.62, 0.06, 0x661933);
    b.block(s * 2.67, 2.224, 0.44, 0.389, 0.389, 0.07, 0x661933, pi / 4);
    b.block(s * 2.67, 3.06, 0.5, 0.28, 0.28, 0.074, gold, pi / 4);
    lantern(b, s * 2.14, 2.83, 0.04);
  }
  b.block(0, 6.4, 0, 0.824, 0.824, 1.04, iron, pi / 4);
  b.block(0, 6.4, 0.56, 0.44, 0.44, 0.091, gold, pi / 4);
  return b.mesh();
}
function blades() {
  const b = new Night();
  for (let i = -5; i <= 5; i++) {
    const h = 4.59 - 0.056 * i * i;
    b.post(i * 0.38, h * 0.5, 0, 0.048, 0.091, h, iron, 6);
    b.put(new T.OctahedronGeometry(0.139).scale(0.83, 3.1, 0.89), i * 0.38, h, 0, gold);
  }
  for (let i = 0; i < 2; i++) b.block(0, 0.78 + i * 1.87, 0, 4.58, 0.132, 0.15, 0xb5935b);
  b.block(0, 1.7, 0, 1.23, 1.23, 0.26, iron, pi / 4);
  b.block(0, 1.7, 0.16, 0.95, 0.95, 0.087, gold, pi / 4);
  b.block(0, 1.7, 0.221, 0.76, 0.76, 0.086, jet, pi / 4);
  return b.mesh();
}
function hollow(soft: T.Texture) {
  const mouth = new T.Group(),
    b = new Night(),
    r = rng(737);
  for (let i = 0; i < 53; i++) {
    const a = (i * tau) / 53,
      x = Math.cos(a),
      z = Math.sin(a),
      h = 1.39 + r() * 2.46;
    b.post(x * 5.3, -0.98, z * 10, 0.62, 1.52, 1.72 + r() * 1.36, 0x502d41, 7);
    b.put(
      new T.ConeGeometry(0.48, h, 6),
      x * 4.8,
      h * 0.43 - 0.42,
      z * 9.2,
      0xf0874c,
      x * 0.36,
      0,
      -z * 0.35,
    );
    b.post(x * 3.9, -1.57, z * 7.8, 0.51, 0.316, 2.6, ember, 6, false);
  }
  for (let i = 0; i < 25; i++)
    b.post(
      (r() - 0.5) * 6,
      -0.66,
      (r() - 0.5) * 12,
      0.04,
      0.8,
      1 + r() * 4.4,
      i % 2 ? 0xff3c07 : 0xffb118,
      6,
      false,
    );
  b.put(new T.CylinderGeometry(4.97, 2, 0.32, 22).scale(1, 1, 1.89), 0, -0.36, 0, 0xff5311, 0, 0, 0, false);
  mouth.add(b.mesh());
  const smoke = Array.from({ length: 18 }, (_, i) => {
    const f = glow(soft, i % 2 ? 0xff520f : 0xff8d28, 4.4, 8, 0.69);
    if (i % 3 === 0) {
      f.material.blending = T.NormalBlending;
      f.material.color.setHex(0x2b1c2b);
    }
    mouth.add(f);
    return f;
  });
  return { mouth, smoke };
}
function mire() {
  const mat = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, fire: { value: 0 } },
    vertexShader: `
 varying vec3 p;
 void main(){vec4 a=modelMatrix*vec4(position,1.);p=a.xyz;gl_Position=projectionMatrix*viewMatrix*a;}`,
    fragmentShader: `
 varying vec3 p;uniform float time,fire;
 void main(){vec2 u=p.xz*.68;float ripple=sin(u.x*1.6+sin(u.y*2.+time)+time*.86)+cos(3.*u.y+sin(u.x*.74+time));
 float light=pow(max(0.,ripple*.5),6.);vec3 c=vec3(.006,.054,.054)+.14*light*vec3(.2,1.,.75);
 c=mix(c,vec3(.36,.036,.006)+light*vec3(.9,.11,0.),fire);
 gl_FragColor=vec4(mix(c,vec3(.007,.014,.031),smoothstep(4.,39.,distance(p,cameraPosition))),1.);
 #include <colorspace_fragment>
 }`,
  });
  const o = new T.Mesh(new T.PlaneGeometry(78, 142), mat);
  o.rotation.x = -pi / 2;
  return o;
}
function tower() {
  const b = new Night();
  b.post(0, 3, 0, 1.56, 2.72, 20, obsidian, 8);
  b.post(0, 13.47, 0, 2.31, 1.58, 1.28, 0x897079, 8);
  for (let i = 0; i < 9; i++) {
    const a = (tau * i) / 9;
    b.block(1.93 * Math.sin(a), 14.5, 1.93 * Math.cos(a), 0.78, 1.32, 0.69, moon, 0, a);
    for (let k = 0; k < 3; k++)
      b.block(
        (1.75 + k * 0.16) * Math.sin(a),
        10.87 - 3.4 * k,
        (1.75 + k * 0.16) * Math.cos(a),
        0.145,
        1.02,
        0.11,
        k === 1 ? iron : gold,
        0,
        a,
        false,
      );
  }
  return b.mesh();
}
function peal() {
  const b = new Night();
  for (let i = -2; i <= 2; i++) b.post(i * 0.67, 0.39, 0, 0.028, 0.16, 0.85, 0xf8673d, 5);
  b.block(0, 0.04, 0, 4.45, 0.08, 0.43, ember, 0, 0, false);
  return b.mesh();
}
function planks() {
  const b = new Night(),
    r = rng(827);
  for (let i = 0; i < 13; i++) {
    const z = tile * ((i + 0.5) / 13 - 0.5);
    b.block(0, -0.08, z, tile, 0.16, tile / 13 - 0.012, i % 2 ? 0x814737 : 0x93583d);
    for (const side of [-1, 1]) {
      b.post(side * 1.78, 0.006, z, 0.036, 0.054, 0.024, 0x564451, 6);
      b.block(side * (0.5 + r()), 0.002, z, 1.3, 0.004, 0.018, 0x693325);
    }
  }
  for (const side of [-1, 1]) {
    b.block(side * 1.78, -0.26, 0, 0.27, 0.35, tile, 0x482836);
    for (const end of [-1, 1]) {
      b.post(side * 2.12, 0.19, end * 1.41, 0.112, 0.15, 1.52, 0x442630, 7);
      b.post(side * 2.12, 0.77, end * 1.41, 0.152, 0.143, 0.1, gold, 7);
    }
    b.block(side * 2.12, 0.74, 0, 0.078, 0.082, tile, 0x875745);
  }
  return b.mesh();
}
function pedestal() {
  const b = new Night();
  b.post(0, 0.31, 0, 0.37, 0.56, 0.63, iron, 8);
  b.post(0, 0.63, 0, 0.568, 0.46, 0.127, 0xa67943, 8);
  b.post(0, 0.712, 0, 0.48, 0.56, 0.06, gold, 10, false);
  return b.mesh();
}

export function ravineView(scene: T.Scene, soft: T.Texture, g: Game, art: Art) {
  const sky = dawn(art.night);
  // Keep the horizon at .56. Bend the outer sky towards the poles
  // instead of stretching the last painted row in a tall viewport.
  art.night.repeat.set(2, 1);
  art.night.offset.set(-0.23, 0);
  const uv = sky.geometry.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) {
    const y = uv.getY(i) - 0.5,
      span = y > 0 ? 0.435 : 0.555;
    uv.setY(i, 0.56 + span * Math.tanh((2.12 * y) / span));
  }
  const wild = new T.Group(),
    arena = new T.Group(),
    marsh = mire(),
    rift = hollow(soft);
  scene.add(sky, wild, arena);
  wild.add(marsh, rift.mouth);
  const roadbed = road(art),
    models = new Map<string, T.Mesh>();
  for (const k of new Set([...powers9, "unlit", ..."RJKHLVWZ"])) models.set(k, relic(k));
  // Three reusable discs regardless of how many words are in the bank.
  // All three change together, and only once per new gate.
  function medallion(){
    const image=document.createElement("canvas");
    image.width=image.height=256;
    const map=new T.CanvasTexture(image);
    map.colorSpace=T.SRGBColorSpace;
    const mesh=new T.Mesh(new T.CircleGeometry(.81,36),new T.MeshBasicMaterial({map,toneMapped:false}));
    mesh.visible=false;
    wild.add(mesh);
    let last="";
    return {mesh, show(key:string,x:number,y:number,z:number,c:T.PerspectiveCamera){
      if(!picHere(key))return;
      if(last!==key){
        const ctx=image.getContext("2d")!;
        ctx.fillStyle="#693d23"; ctx.fillRect(0,0,256,256);
        for(const [r,fill] of [[125,"#ffdf86"],[118,"#af6325"],[114,"#fff4cc"]] as const){
          ctx.fillStyle=fill;ctx.beginPath();ctx.arc(128,128,r,0,tau);ctx.fill();
        }
        drawPic(ctx,key,128,128,172);
        map.needsUpdate=true;last=key;
      }
      mesh.position.set(x,y,z);mesh.quaternion.copy(c.quaternion);mesh.visible=true;
    }};
  }
  const discs:ReturnType<typeof medallion>[]=[];
  const forest = tree(),
    keep = tower(),
    arch = body(),
    fence = blades(),
    stakes = peal(),
    stone = pedestal();
  const visitors = [art.player, art.guest!].map((src) => {
    const actor = new Actor({ ...src, scene: clone(src.scene) as T.Group }),
      shadow = shade(1.74, 1.1);
    actor.body.traverse((o) => {
      if (o.userData.piece) o.visible = false;
    });
    const sign = glow(soft, 0xffce7a, 0.65, 0.65);
    wild.add(actor.body, shadow, sign);
    return { actor, shadow, sign };
  });
  const r = rng(79);
  // Draw only the nearby stretch of the winding road. Repeat stones and ruins
  // with one matrix pool per material instead of a scene node per piece.
  const pool = (src: T.Mesh, cap: number) => {
    const mesh = new T.InstancedMesh(src.geometry, src.material, cap);
    mesh.frustumCulled = false;
    mesh.count = 0;
    wild.add(mesh);
    return mesh;
  };
  const floor = pool(roadbed.m, 260),
    woods = pool(forest, 25),
    posts = pool(keep, 12),
    stones = pool(
      new T.Mesh(
        new T.DodecahedronGeometry(1, 0),
        new T.MeshStandardMaterial({ map: art.rock, color: 0x928b92 }),
      ),
      220,
    ),
    weeds = pool(
      new T.Mesh(new T.ConeGeometry(0.12, 1, 3), new T.MeshBasicMaterial({ color: 0x28535a })),
      390,
    ),
    arches = pool(arch, 8);
  const obj = new T.Object3D();
  function stamp(o: T.InstancedMesh, x: number, y: number, z: number, w = 1, h = w, d = w, a = 0, lean = 0) {
    if (o.count >= o.instanceMatrix.count) return;
    obj.rotation.set(0, a, lean);
    obj.scale.set(w, h, d);
    obj.position.set(x, y, z);
    obj.updateMatrix();
    o.setMatrixAt(o.count++, obj.matrix);
  }
  const store = new Map<string, T.InstancedMesh>();
  for (const [key, m] of models) store.set(key, pool(m, 16));
  const bars = pool(fence, 6),
    thorns = pool(stakes, 6),
    stands = pool(stone, 8);
  const spans = pool(planks(), 10);
  const staticPools = [floor, woods, posts, stones, weeds, arches, spans];
  let lastCell = -1,
    lastTier = -1,
    version = "",
    lastTime = 0;
  function layout(v: Ravine, tier: number) {
    const center = Math.round(v.z / tile),
      near = [13, 12, 10, 8, 6][tier];
    for (const o of staticPools) o.count = 0;
    for (let row = center - near; row <= center + near; row++) {
      const line = v.map[row];
      if (!line) continue;
      const z = row * tile,
        rand = rng(9991 + row * 517);
      const zone = v.area({ x: 0, z }),
        part = startRow(zone) - row;
      if (part === 17 || (part === 1 && zone % 2 === 0))
        stamp(arches, bank, 0, z, zone === 7 ? 1.42 : 1, zone > 10 ? 1.28 : 1, 1);
      if ((zone === 4 || zone === 12) && part >= 6 && part <= 13) {
        const side = (zone === 4 ? 1 : -1) * (v.flip ? -1 : 1);
        if (part === 7 || part === 12) {
          for (const n of [5, 10])
            stamp(
              posts,
              bank + side * tile * (n === 5 ? 3.9 : 11.18),
              -4,
              z,
              0.85,
              zone === 4 ? 0.63 : 1.14,
              0.85,
              0.67,
              side * 0.09,
            );
        }
        if (part === 10) stamp(arches, bank + side * tile * 7.5, 0, z, 1.33, 1.27, 1);
      }
      if (zone >= 10 && part >= 12 && part < 17 && part % 2 === 0) {
        for (const side of [-1, 1])
          stamp(posts, bank + side * 9, -5, z, 0.87, 0.94, 0.87, 0.15 * side, side * 0.055);
      }
      for (let i = 0; i < line.length; i++) {
        const k = line[i],
          x = i * tile;
        if (k === "#" || !v.floor(x, z)) continue;
        if (i === middle && part >= 19 && part <= 20) {
          stamp(spans, x, 0, z);
          continue;
        }
        stamp(floor, x, 0, z, 1, 1, 1, (pi / 2) * Math.floor(rand() * 4));
        for (const d of [-1, 1]) {
          if (line[i + d] !== "#") continue;
          const o = x + d * 2.54;
          if (zone !== 7 && rand() < (zone > 1 && zone < 7 ? 0.59 : 0.16))
            stamp(woods, o, -0.56, z, 0.69 + rand() * 0.61, 0.73 + rand() * 0.56, 0.87, rand() * 6);
          if (rand() < 0.64 && (zone !== 7 || d > 0))
            stamp(
              stones,
              o + d * 0.25,
              -1.38,
              z,
              0.72 + rand(),
              1.62 + rand() * 1.51,
              0.7 + rand(),
              rand(),
              d * -0.11,
            );
          if (d === 1 && tier < 4)
            for (let j = 0; j < 8; j++)
              stamp(
                weeds,
                o + rand() * 0.52,
                -0.041,
                z + rand() * 4.5 - 2.25,
                1,
                0.32 + rand() * 0.98,
                1,
                rand(),
                -0.43 + rand() * 0.95,
              );
        }
      }
      if (row % 5 === 2 && zone !== 7) {
        const x = (row % 2 ? 1 : -1) * (19 + rand() * 14) + bank;
        if ([0, 1, -1].every((k) => line[Math.round(x / tile) + k] === "#"))
          stamp(posts, x, -4, z, 0.87, 0.51 + rand(), 0.88, rand() * 3, 0.09 * rand());
      }
      if (row % 2 === 0)
        for (const d of [-1, 1]) {
          const x = bank + d * (12 + rand() * 19);
          if (zone !== 7 && [0, 1, -1].every((k) => line[Math.round(x / tile) + k] === "#"))
            stamp(stones, x, -4.8, z, 3.27, 5 + rand() * 12, 2.97, rand(), rand() * 0.32);
        }
    }
    for (const o of staticPools) o.instanceMatrix.needsUpdate = true;
  }
  const portals = new Night(),
    ground = new Night(),
    scarp = new Night();
  ground.block(0, -0.62, 0, 28, 1.21, 49, 0xb2b2b9);
  for (let i = 0; i < 69; i++) {
    const z = -21 + r() * 42,
      s = i % 2 ? 1 : -1;
    const h = 2 + r() * 9;
    scarp.put(
      new T.DodecahedronGeometry(2 + r() * 1.39).scale(1, h * 0.34, 1),
      s * (11 + r() * 7),
      -0.79,
      z,
      moon,
      r() * 0.4,
      r(),
    );
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = s * (7.32 + r() * 2),
        z = 14 - i * 7;
      const c = keep.clone();
      c.position.set(x, -4, z);
      c.rotation.z = s * (0.04 + r() * 0.22);
      c.scale.setScalar(0.77 + r() * 0.36);
      arena.add(c);
      const tree = forest.clone();
      tree.position.set(x - s * 1.8, -0.11, z - 2.14);
      arena.add(tree);
      const glowFire = glow(soft, 0xff6022, 4, 6, 0.7);
      glowFire.position.set(x, 1.23, z + 1.83);
      arena.add(glowFire);
    }
    for (let i = 0; i < 30; i++) {
      const a = i * 0.1;
      portals.block(
        s * 5.82 * Math.sin(a),
        0.016,
        -5.6 + 5.82 * Math.cos(a),
        0.58,
        0.015,
        0.09,
        0xffbf66,
        0,
        -s * a,
        false,
      );
    }
  }
  const entrance = arch.clone();
  entrance.position.z = 12;
  entrance.scale.setScalar(1.62);
  if(g.level>=10)arena.clear();
  else arena.add(ground.mesh(art.earth), scarp.mesh(art.rock), portals.mesh(), entrance);
  const garden=g.level===11?gardenView(scene,wild,arena,soft,g):undefined;
  const river=g.level===12?riverView(scene,wild,arena,soft,g):undefined;
  if(river||garden)for(const p of staticPools)p.count=0;
  const castle=g.level===10?castleWorld(scene,wild,arena,soft,g,art):undefined;
  const pads = Array.from({ length: 3 }, () => glow(soft, ice, 3.3, 3.3, 0.95));
  const hint = glow(soft, hand, 2.22, 2.22, 0.84);
  const beam = new T.Mesh(new T.ConeGeometry(0.204, 0.35, 5), new T.MeshBasicMaterial({ color: 0xffe58b }));
  beam.rotation.z = pi;
  wild.add(...pads, hint, beam);
  const sparks = new T.BufferGeometry(),
    sparkData = new Float32Array(240 * 3);
  sparks.setAttribute("position", new T.BufferAttribute(sparkData, 3));
  const flecks = new T.Points(
    sparks,
    new T.PointsMaterial({
      map: soft,
      color: 0xffdf80,
      size: 0.185,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  flecks.frustumCulled = false;
  scene.add(flecks);
  const guideLights = pool(
    new T.Mesh(new T.OctahedronGeometry(0.126), new T.MeshBasicMaterial({ color: ice })),
    12,
  );
  const flare = glow(soft, 0xff6732, 2.31, 2.31, 0.92),
    core = glow(soft, 0xffef90, 0.81, 0.81);
  wild.add(flare, core);
  const embers = Array.from({ length: 14 }, () => glow(soft, 0xff9432, 2.16, 3.24, 0.75));
  wild.add(...embers);
  const lamps = Array.from({ length: 6 }, () => glow(soft, ice, 1.19, 1.32, 0.85));
  wild.add(...lamps);
  const smokeLight = glow(soft, 0xfe3c08, 18, 19, 0.92);
  rift.mouth.add(smokeLight);
  return {
    dispose() {
      river?.dispose();garden?.dispose();
      castle?.dispose();
      for (const o of [...staticPools, ...store.values(), bars, guideLights, thorns, stands]) o.dispose();
    },
    step(t: number, c: T.PerspectiveCamera, tier: number) {
      const v = g.ravine,
        dt = clamp(t - lastTime, 0, 0.072);
      lastTime = t;
      wild.visible = !!v;
      arena.visible = !v;
      sky.visible = !river&&!garden&&(!castle || !v);
      sky.position.copy(c.position);
      const ash = v && !river && !castle && !garden ? clamp(1 - Math.abs(v.z / tile - startRow(7) + 15) / 16, 0, 1) : 0;
      const cold = v ? clamp(v.frost, 0, 1) : 0;
      const blessed = !!v && (v.ward || v.hintTime > 0);
      const dawn = v ? Math.max(0, (v.sector - 10) * 0.145) : 1;
      const mist = scene.fog as T.FogExp2;
      mist.color.setRGB(
        0.009 + 0.039 * dawn + 0.165 * ash,
        0.016 + 0.048 * dawn + 0.045 * cold,
        0.042 + 0.102 * dawn + 0.137 * cold,
      );
      mist.density = v ? (blessed ? 0.026 : 0.034) + cold * 0.031 + ash * 0.012 + tier * 0.0027 : 0.026;
      sky.material.color.setRGB(
        0.47 + 0.48 * dawn + 0.5 * ash,
        0.54 + 0.38 * dawn - 0.33 * ash,
        0.71 + 0.28 * dawn - 0.39 * ash,
      );
      sky.rotation.y = v ? ash * 0.48 : 1.28;
      const particles = [220, 156, 96, 54, 21][tier];
      for (let i = 0; i < particles; i++) {
        const j = i * 3;
        sparkData[j] = c.position.x + Math.sin(i * 3.82) * 13 + Math.sin(i * 42 + t * 0.7);
        sparkData[j + 1] = ((t * (0.36 + ash * 1.1) + i * 3.09) % 6) - 0.25;
        sparkData[j + 2] = c.position.z + Math.cos(i * 13.14) * 12;
      }
      sparks.attributes.position.needsUpdate = true;
      sparks.setDrawRange(0, particles);
      flecks.material.color.setHex(ash > 0.2 || !v || v.kindled ? 0xff9c34 : blessed ? 0x36fff2 : 0xc1fbff);
      castle?.step(t,dt,tier);
      garden?.step(t,c,tier);river?.step(t,c,tier);
      if (!v) return;
      const cell = Math.round(v.z / tile),
        change = v.count + ":" + v.marks.filter((m) => m.done && m.kind === "W").length;
      if (cell !== lastCell || tier !== lastTier || version !== change) {
        if(!river&&!castle&&!garden)layout(v, tier);
        version = change;
        lastTier = tier;
        lastCell = cell;
      }
      roadbed.warmth.value = (blessed ? 1.43 : 0.87) - cold * 0.47 + Math.sin(t * 8) * 0.026;
      roadbed.flame.value = v.kindled ? Math.max(0.63, ash) : ash;
      marsh.visible=!river&&!castle&&!garden;
      marsh.position.set(bank + 39, -0.53, v.z);
      marsh.material.uniforms.time.value = t;
      marsh.material.uniforms.fire.value = ash;
      rift.mouth.position.set(bank - 8, 0, (startRow(7) - 16) * tile);
      rift.mouth.visible = ash > 0.02;
      if (ash > 0)
        for (const [i, f] of rift.smoke.entries()) {
          f.visible = i < 18 - tier * 3;
          f.position.set(
            2 * Math.cos(i * 2.56 + t * 0.6),
            ((t * 1.6 + i * 2.77) % 7) - 1,
            6 * Math.sin(i * 2.76),
          );
          f.material.opacity = 0.73 - 0.087 * f.position.y;
        }
      for (const o of [guideLights, bars, stands, thorns, ...store.values()]) o.count = 0;
      for (const s of [...pads, ...embers, ...lamps, beam, hint]) s.visible = false;
      let ne = 0,
        ns = 0;
      let npc: Mark | undefined,
        nearest = 19 - tier * 1.62;
      for (const list of v.routeMarks.slice(Math.max(0, v.sector - 1), v.sector + 2))
        for (const m of list) {
          const k = m.kind,
            d = reach(v, m);
          if (d > 42 - tier * 4 || k === "S" || danger.includes(k)) continue;
          if (k === "A" || k === "D") {
            if(garden||river)continue;
            if (
              k === "D" ||
              !m.done ||
              (v.pulse > 0 && m === v.routeMarks[v.count - 1]?.find((o) => o.kind === "A"))
            )
              stamp(bars, m.x, m.done ? -5 * clamp(1 - v.pulse / 1.6, 0, 1) : 0, m.z - (castle?2:1.93) * tile);
            if (k === "A")
              for (const s of [-1, 1]) {
                if (ne < embers.length) {
                  const fire = embers[ne++];
                  fire.visible = true;
                  fire.position.set(m.x + 2.14 * s, 2.83, m.z + 0.12);
                  fire.material.opacity = 0.68 + 0.117 * Math.sin(8 * t);
                }
              }
            continue;
          }
          if ((m.done && k !== "L") || v.hidden(m.x, m.z)) continue;
          if (host(m)) {
            if (d < nearest) {
              nearest = d;
              npc = m;
            }
            continue;
          }
          if (k === "T") {
            stamp(thorns, m.x, v.ambush ? -0.09 : -0.74, m.z);
            continue;
          }
          if (!store.has(k)) continue;
          const z = k === "Z",
            s = k === "V" ? 0.77 : 1;
          stamp(
            store.get(k)!,
            m.x,
            z ? 1.29 + 0.15 * Math.cos(3 * t) : k === "L" ? 0.78 : 0.67,
            m.z,
            s,
            s,
            s,
            z ? t : k === "W" ? pi / 2 : k === "J" ? 0.35 : 0,
          );
          if (k === "L" && ne < embers.length) {
            const f = embers[ne++];
            f.visible = true;
            f.position.set(m.x + 0.24, 1.77, m.z);
            f.material.opacity = m.done ? 1 : 0.42;
            f.material.color.setHex(m.done ? ice : 0xffba46);
          }
          if ((z || k === "W" || v.hintTime > 0 || g.castle?.isPart(m)) && ns < lamps.length) {
            const f = lamps[ns++];
            f.visible = true;
            f.position.set(m.x, z ? 1.25 : 1.77, m.z);
            f.material.opacity = 0.69 + 0.2 * Math.sin(4 * t);
          }
        }
      const crossing=g.river;
      if(crossing?.rescue||crossing?.rescued&&crossing.grace>0&&crossing.cooldown>0&&crossing.sector===(crossing.rescued===1?6:13)){
        const back=crossing.rescue===2;
        npc={kind:(crossing.rescue||crossing.rescued)===2?"r":"e",index:-1,done:false,
          x:v.x+(crossing.rescue?0:crossing.rescued===2?-1.5*Math.sin(pi*crossing.grace/2.4):1.56*(2.4-crossing.grace)),
          z:v.z+(back?2.5:crossing.rescued===2?crossing.grace*2.1-2.54:-2.54)};
        nearest=2.55;
      }
      for (const [i, p] of visitors.entries()) {
        const visible = !!npc && i === Number(isWoman(visitorVoice(cast[npc.kind].face)) !== (g.outfit.hero === "girl"));
        const a = p.actor;
        a.body.visible = p.shadow.visible = p.sign.visible = visible;
        if (!visible || !npc) continue;
        a.body.position.set(npc.x, npc.index===-1&&crossing?.rescue===2?-.33+Math.sin(t*5)*.07:0, npc.z);
        a.body.rotation.y = npc.index===-1&&!crossing?.rescue?pi:Math.atan2(v.x - npc.x, v.z - npc.z);
        a.play(npc.index===-1&&!crossing?.rescue?"Walk":nearest < 5 ? "Look Around" : "Idle", 2.37);
        a.step(dt);
        if(npc.index===-1&&crossing?.rescue)reachHand(a.body,crossing.rescue===2);
        p.shadow.position.set(npc.x, 0.027, npc.z);
        p.sign.position.set(npc.x, 2.26 + 0.104 * Math.sin(4 * t), npc.z);
      }
      for (const d of discs) d.mesh.visible=false;
      if (v.count < v.need && !((river||garden)&&g.field) && !g.castle?.sealed && !g.castle?.listening && reach(v, v.gate) < 31) {
        const painted=!v.puzzle && v.board.choices.some(w=>!powers9.includes(w.es));
        for (let i = 0; i < 3; i++) {
          const p = v.point(i),
            light = pads[i],
            word = v.board.choices[i].es;
          const mesh = store.get(garden&&v.puzzle?"la campana":v.puzzle ? (v.lights & (1 << i) ? "la lámpara" : "unlit") : word)!;
          const y =
            1.46 +
            0.064 * Math.sin(i + 2 * t) +
            (v.pulse > 0 && i === v.lastTap && v.pulse < 0.55 ? v.pulse * 0.72 : 0);
          stamp(stands, p.x, 0, p.z);
          const scale = word === "la lámpara" || v.puzzle ? 1.34 : 0.94;
          if(painted) (discs[i]??=medallion()).show(v.board.choices[i].emoji,p.x,y,p.z,c);
          else stamp(
            mesh,
            p.x,
            y,
            p.z,
            scale,
            scale,
            scale,
            0.34 * (1 - i) + 0.194 * Math.sin(t * 2) + (word === "la llave" ? -0.29 : 0),
          );
          light.visible = true;
          light.position.set(p.x, y, p.z - 0.17);
          light.material.color.setHex(v.puzzle ? (v.lights & (1 << i) ? 0xffbf29 : 0x214069) : 0x46cfff);
          light.material.opacity = v.puzzle && !(v.lights & (1 << i)) ? 0.08 : 0.84 + 0.14 * Math.sin(t * 4);
          if(garden&&v.puzzle){
            const ring=g.dream?.cueBell===i;
            light.material.color.setHex([0xe392ff,0x6fffea,0xffbf48][i]);
            light.material.opacity=ring?1:.36;
            light.position.y+=ring?.46:0;
          }
          if (v.atFire && (v.assisted || v.miss) && i === v.pick) {
            hint.visible = beam.visible = true;
            hint.position.set(p.x, 2.66, p.z);
            beam.position.set(p.x, 2.67 + 0.135 * Math.sin(t * 6), p.z);
            beam.rotation.y = t * 2;
          }
        }
      }
      if (!v.foe)
        for (let i = 0; i < Math.min(9, v.target.length); i++) {
          const p = v.target[i];
          stamp(guideLights, p.x, 0.134 + Math.sin(t * 5 - i) * 0.055, p.z, 0.68, 1.42, 0.68, t);
        }
      for (const o of [guideLights, bars, stands, thorns, ...store.values()])
        if (o.count) o.instanceMatrix.needsUpdate = true;
      flare.visible = core.visible = !!v.foe && v.disguised && !v.hit && v.enemyTime > 1.12;
      if (flare.visible && v.foe) {
        const f = v.foe,
          u = clamp((v.enemyTime - 1.12) / 1.06, 0, 1);
        flare.position.set(f.x + (v.x - f.x) * u, 1.26 + Math.sin(pi * u) * 0.58, f.z + (v.z - f.z) * u);
        core.position.copy(flare.position);
      }
    },
  };
}
