import { autumn, harvestSky, nightWatch, roofBoards } from "./cityAutumn";
import * as T from "three";
import { vortex } from "./props";
import { Batch, glow, pi, rng, painted, flameTexture } from "./valley";
import { sites, type City } from "./city";
import { tile } from "./vault";
import type { Art } from "./load";
import { schemes } from "../immersive";

// One atlas for all the plaster, window mullions, ironwork and exposed timber.
// Depth comes from actual projecting floors, lintels, eaves and canopies.
function plaster() {
  const r = rng(403);
  return painted(1024, (c, n) => {
    const rect = (x: number, y: number, w: number, h: number, s: string) => {
      c.fillStyle = s;
      c.fillRect(x, y, w, h);
    };
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate((i % 2) * 512, i >= 2 ? 512 : 0);
      c.beginPath();
      c.rect(0, 0, 512, 512);
      c.clip();
      const base = ["#c78558", "#788795", "#b34e39", "#ceaa72"][i];
      rect(0, 0, 512, 512, base);
      for (let y = 250; y < 520; y += 30)
        for (let x = y % 60 === 10 ? -45 : 0; x < 520; x += 88) {
          rect(x, y, 88, 30, "#2d2028");
          const brick = ["#9e6249", "#637489", "#a54b44", "#877370"][i];
          rect(x + 1, y + 1, 85, 27, brick);
          rect(x + 1, y + 1, 85, 27, r() > 0.45 ? "#2d21404a" : "#ffbc6d25");
          rect(x + 3, y + 2, 81, 2, "#be9e8655");
        }
      for (const x of [4, 245, 485]) {
        rect(x, 0, 27, 508, "#321e25");
        rect(x + 4, 0, 3, 507, "#97603e");
        for (let y = 16; y < 481; y += 42) rect(x + 12, y, 4, 4, "#ca9158");
      }
      for (const y of [0, 35, 220, 244, 480]) {
        rect(0, y, 512, 17, "#321a21");
        rect(0, y, 512, 3, "#ad7254");
      }
      for (const x of [138, 374]) {
        c.save();
        c.translate(x, 114);
        for (const s of [-1, 1]) {
          c.save();
          c.scale(s, 1);
          c.rotate(-0.4);
          rect(58, -44, 15, 186, "#452638");
          c.restore();
        }
        if (i === 0 || i === 2) {
          for (const side of [-1, 1]) {
            c.save();
            c.scale(side, 1);
            rect(46, -20, 40, 98, "#3a2532");
            rect(48, -18, 36, 92, i ? "#174e61" : "#833537");
            for (let y = -14; y < 68; y += 9)
              rect(50, y, 32, 4, i ? "#4a9293" : "#b05d43");
            for (const y of [-12, 59]) rect(47, y, 40, 6, "#392735");
            c.restore();
          }
        }
        const light = c.createRadialGradient(0, 18, 5, 0, 18, 130);
        light.addColorStop(0, "#ffcc5ec0");
        light.addColorStop(1, "#ff910000");
        c.fillStyle = light;
        c.fillRect(-128, -110, 256, 262);
        for (let j = 0; j < 2; j++) {
          const w = j ? 37 : 47;
          c.beginPath();
          if (i === 1) {
            c.moveTo(-w, -0.67 * w);
            c.lineTo(w, -0.67 * w);
          } else if (i === 2) {
            c.moveTo(-w, 0);
            c.quadraticCurveTo(-w, -w * 0.71, 0, -w * 1.23);
            c.quadraticCurveTo(w, -w * 0.71, w, 0);
          } else c.arc(0, 0, w, pi, 2 * pi);
          c.lineTo(w, 78);
          c.lineTo(-w, 78);
          c.fillStyle = j ? (r() > 0.24 ? "#ffbd5e" : "#293346") : "#251a26";
          c.fill();
        }
        if (i === 3) {
          c.save();
          c.beginPath();
          c.arc(0, 0, 37, pi, 2 * pi);
          c.lineTo(37, 78);
          c.lineTo(-37, 78);
          c.clip();
          for (let j = -6; j < 7; j++) {
            c.save();
            c.translate(j * 24, 0);
            for (const sign of [-1, 1]) {
              c.save();
              c.rotate(sign * 0.52);
              rect(-1.5, -80, 3, 240, "#6c4033");
              c.restore();
            }
            c.restore();
          }
          c.restore();
        }
        rect(-4, i === 1 ? -26 : -42, 8, i === 1 ? 103 : 119, "#5e3327");
        rect(-38, 1, 76, 7, "#733420");
        rect(-38, 39, 76, 6, "#663529");
        rect(-62, 78, 124, 11, "#362331");
        c.restore();
      }
      // Paint flowering vines in the existing sheet. No extra geometry.
      const garden = rng(947 + i);
      for (const side of [-1, 1]) {
        c.save();
        c.translate(side === 1 ? 0 : 512, 0);
        c.scale(side, 1);
        for (let j = 0; j < 4; j++) {
          const x = 43 + j * 21;
          const length = 24 + garden() * (j === 0 ? 185 : 97);
          for (let y = 0; y < length; y += 7) {
            c.fillStyle = [
              "#1b3842",
              "#255650",
              "#649345",
              "#9fb83d",
              "#ffbe45",
            ][Math.floor(garden() * 4 + 0.5)];
            c.beginPath();
            c.ellipse(
              x + Math.sin(y * 0.15) * 8 + garden() * 7,
              222 + y,
              7,
              13,
              Math.sin(y) * 0.92,
              0,
              2 * pi,
            );
            c.fill();
            if (garden() > 0.81)
              rect(
                x + garden() * 17,
                224 + y,
                7,
                7,
                i % 2 ? "#f7614c" : "#fff2a4",
              );
          }
        }
        c.restore();
      }
      // The same joinery is visible under the market awnings and behind the
      // carved doorframes. Sample the panel again on the recessed front face.
      c.save();
      c.translate(0, 128);
      c.scale(1, 0.75);
      const wood = ["#70331f", "#18555d", "#593445", "#765638"][i];
      rect(181, 284, 150, 228, "#221820");
      for (let j = 0; j < 6; j++) {
        const x = 184 + j * 24;
        rect(x, 288, 22, 224, wood);
        rect(x, 288, 2, 218, "#ffd49066");
        for (let f = 0; f < 8; f++)
          rect(
            x + garden() * 20,
            292 + garden() * 170,
            1 + garden(),
            40,
            "#170f2a38",
          );
      }
      for (const y of [354, 466]) {
        rect(181, y, 150, 11, "#201f27");
        rect(181, y, 150, 2, "#c38546");
        for (const x of [189, 224, 248, 269, 300, 319])
          rect(x, y + 3, 4, 4, "#dfa66b");
      }
      c.save();
      c.translate(256, 328);
      c.rotate(pi / 4);
      rect(-27, -27, 54, 54, "#2b151c");
      rect(-23, -23, 46, 46, "#e8a054");
      rect(-20, -20, 40, 40, "#fff1a8");
      for (const x of [-9, 7]) {
        rect(x, -20, 3, 40, "#653327");
        rect(-20, x, 40, 3, "#653327");
      }
      c.restore();
      c.restore();
      const dark = c.createLinearGradient(0, 0, 0, 512);
      dark.addColorStop(0, "#150f27b0");
      dark.addColorStop(0.23, "#3a172400");
      dark.addColorStop(0.5, "#230d1db0");
      dark.addColorStop(0.72, "#340e200a");
      dark.addColorStop(1, "#150e23bb");
      c.fillStyle = dark;
      c.fillRect(0, 0, 512, 512);
      c.restore();
    }
    const a = c.getImageData(0, 0, n, n);
    for (let i = 0; i < a.data.length; i += 4) {
      const l = (r() - 0.5) * 26;
      for (let j = 0; j < 3; j++) a.data[i + j] += l;
    }
    c.putImageData(a, 0, 0);
  });
}
function paving(art: Art, shadow: T.Texture) {
  const geo = new T.PlaneGeometry(112, 112).rotateX(-pi / 2);
  const material = new T.ShaderMaterial({
    uniforms: {
      ground: { value: art.stones },
      shadows: { value: shadow },
      earth: { value: art.earth },
      relief: { value: art.normal },
      smoke: { value: new T.Color(0xc49591) },
      heat: { value: 0 },
    },
    vertexShader: `varying vec3 pos;void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
    fragmentShader: `varying vec3 pos;uniform sampler2D ground,earth,relief,shadows;uniform vec3 smoke;uniform float heat;
  void main(){
   vec2 p=pos.xz*.192;
   vec3 stone=texture2D(ground,p).rgb;
   vec3 dirt=texture2D(earth,p*.7).rgb;
   vec3 n=texture2D(relief,p).rgb*2.-1.;
   n=normalize(vec3(n.x,n.z,n.y));
   vec3 eye=normalize(cameraPosition-pos),sun=normalize(vec3(-.12,.26,-.92));
   float field=1.-smoothstep(11.,22.,pos.z+dirt.r*5.);
   float street=1.-smoothstep(1.4,2.5,abs(pos.x-50.)+dirt.g);
   vec3 tex=mix(stone,dirt*vec3(.63,.85,.27),field*(1.-street));
   float spec=pow(max(dot(n,normalize(sun+eye)),0.),24.);
   vec3 occlusion=texture2D(shadows,(pos.xz+6.)/112.).rgb;
   float daylight=occlusion.r;
   float sunlit=max(0.,dot(n,sun))*daylight;
   vec3 col=tex*(vec3(.115,.205,.42)+vec3(1.37,.79,.32)*sunlit);
   float center=length((pos.xz-vec2(50.05,81.9)));
   float shallow=1.-smoothstep(.05,.4,dirt.r+sin(pos.z*1.7+pos.x*.45)*.066);
   float water=shallow*(1.-field);
   vec3 ref=reflect(-eye,normalize(mix(n,vec3(0.,1.,0.),.73)));
   float gloss=pow(max(dot(ref,sun),0.),24.);
   vec3 tint=mix(vec3(.12,.35,.63),vec3(1.,.65,.18),daylight);
   float sheen=pow(1.-max(0.,dot(n,eye)),3.);
   col=mix(col,tint*.55+vec3(1.2,.66,.22)*gloss*daylight,water*(.28+.62*sheen));
   col+=spec*vec3(.99,.51,.19)*(.6+heat)*daylight + .07*sheen*vec3(.46,.72,1.);
   col+=vec3(1.,.37,.044)*(.62+heat)/(1.+center*center*1.68);
   vec2 sconces=vec2(abs(pos.x-50.05)-6.825,pos.z-81.9);
   col+=vec3(.91,.25,.04)*(.51+heat)/(1.+dot(sconces,sconces));
   col*=.45+.55*occlusion.b;
   gl_FragColor=vec4(mix(col,smoke,smoothstep(9.,42.,distance(pos,cameraPosition))),1.);
   #include <colorspace_fragment>
  }`,
  });
  const floor = new T.Mesh(geo, material);
  material.addEventListener("dispose", () => shadow.dispose());
  floor.position.set(50, 0, 50);
  return floor;
}
const honey = 0xffcb6d,
  oak = 0x804431,
  metal = 0x392b39;
function feature(k: string) {
  const b = new Batch();
  const block = (
    x: number,
    y: number,
    w: number,
    h: number,
    c: number,
    z = 0,
    d = 0.24,
  ) => b.block(x, y, z, w, h, d, c);
  const rim = (x: number, y: number, r: number, color: number) =>
    b.put(new T.TorusGeometry(r, 0.052, 6, 26), x, y, 0.2, color);
  if (k === "c") {
    for (let j = 0; j < 5; j++)
      for (let i = -1; i <= 1; i++)
        block(
          i * 0.81,
          j * 0.38 + 0.19,
          0.798,
          0.37,
          j === 2 ? 0xb15c39 : 0x958788,
          0,
          0.55,
        );
    // A mason's sunburst split between the three loose stones.
    for(const sign of [-1,1]) {
      for(const x of [-.81,0,.81]){
        const z=sign*.289
        b.put(new T.TorusGeometry(.135,.016,4,18),x,.95,z,0xffcf74,0,0,0,false)
        b.put(new T.OctahedronGeometry(.096).scale(.75,1,.23),x,.95,z,0x14d4e1,0,0,0,false)
        for(const d of [-1,1]){
          b.block(x+d*.261,.95,z,.159,.02,.019,0xffbd55,0,0,false)
          b.block(x+d*.33,.95,z,.069,.069,.023,0xffbd55,pi*.25,0,false)
        }
      }
      for(const r of [.36,.405])b.put(new T.TorusGeometry(r,.016,4,32),0,1.525,sign*.285,0xffac63)
      for(let j=0;j<16;j++){
        const a=j*pi/8
        b.put(new T.OctahedronGeometry(.107).scale(.32,1,.12),.276*Math.sin(a),1.525+.276*Math.cos(a),sign*.296,0xffd66e,-a,0,0,false)
      }
      for(const h of [.107,1.877])block(0,h,2.45,.081,0xbf7e43,sign*.296,.049)
    }
  } else if (k === "b" || k === "u") {
    block(0, 0.71, 1.53, 1.42, oak, 0, 1.28);
    for (let i = -1; i <= 1; i++)
      block(0, 0.72 + i * 0.55, 1.66, 0.13, honey, 0.65);
    for (const i of [-1, 1]) block(i * 0.7, 0.72, 0.14, 1.48, 0xb47745, 0.67);
    if (k === "b") b.block(0, 0.76, 0.75, 1.54, 0.12, 0.12, 0xe6af7b, 0.62);
    if (k === "u")
      for (const side of [-1, 1])
        for (let n = 0; n < 20; n++) {
          const h = 0.25 + ((n * 13) % 6) * 0.029,
            x = ((n % 10) - 4.5) * 0.135,
            y = 0.24 + h / 2 + (n > 9 ? 0.55 : 0);
          block(
            x,
            y,
            0.12,
            h,
            [0xc53125, 0x326b72, 0xb26528, 0x27654b][n % 4],
            side * 0.67,
            0.08,
          );
          block(x, y + 0.06, 0.116, 0.024, honey, side * 0.72, 0.022);
        }
  } else if (k === "a" || k === "v" || k === "s") {
    block(0, 1.35, 2.2, 2.7, oak);
    block(0, 1.6, 1.81, 1.74, 0x095573, 0.17);
    for (const i of [-1, 0, 1]) block(i * 0.84, 1.6, 0.08, 1.76, honey, 0.34);
    for (const i of [0.9, 1.6, 2.32]) block(0, i, 1.85, 0.07, honey, 0.32);
    block(0, 2.67, 2.58, 0.21, metal);
    if (k === "v") {
      block(0, 1.57, 1.55, 1.99, 0x672837, 0.45, 0.12);
      for (const x of [-0.76, 0.76]) block(x, 1.57, 0.11, 1.99, honey, 0.49);
      for (const y of [0.6, 2.54]) block(0, y, 1.56, 0.11, honey, 0.49);
      b.put(
        new T.SphereGeometry(0.62, 9, 6).scale(0.95, 1, 0.16),
        0,
        1.29,
        0.55,
        0x297685,
      );
      b.put(
        new T.SphereGeometry(0.5, 10, 7).scale(1, 1.13, 0.26),
        0,
        1.91,
        0.58,
        metal,
      );
      b.put(
        new T.SphereGeometry(0.39, 10, 7).scale(0.88, 1, 0.24),
        0,
        1.89,
        0.68,
        0xd99456,
      );
      for (const x of [-0.13, 0.13])
        block(x, 1.93, 0.052, 0.066, metal, 0.78, 0.025);
      for (let n = 0; n < 4; n++)
        block(0, 1.79 - n * 0.075, 0.6 - n * 0.12, 0.117, 0x512838, 0.76, 0.06);
    }
  } else if (k === "r") {
    for (const a of [-1, 1]) block(a * 0.78, 1.33, 0.18, 2.66, oak);
    block(0, 2.64, 1.88, 0.18, oak);
    b.post(0, 1.96, 0, 0.26, 0.61, 1.06, honey);
    b.post(0, 1.42, 0, 0.65, 0.65, 0.12, 0xd49331);
  } else {
    b.post(0, 0.38, 0, 0.44, 0.61, 0.76, 0x796069, 8);
    for (const j of [0.16, 0.72, 0.84])
      b.post(0, j, 0, 0.58, 0.58, 0.09, 0xd79a48, 8);
    if (k === "g" || k === "h") {
      b.post(0, 1.14, 0, 0.138, 0.15, 0.62, 0xffe6a8, 12, false);
      b.post(0, .92, 0, .32, .16, .093, 0xd89a3d, 16);
      for(let i=0;i<8;i++){
        const a=i*pi/4,dx=Math.sin(a),dz=Math.cos(a)
        b.put(new T.OctahedronGeometry(.154).scale(.63,1.16,.24),dx*.525,.443,dz*.525,honey,0,a)
        b.put(new T.OctahedronGeometry(.096).scale(.64,1.09,.21),dx*.55,.443,dz*.55,0x0fc7de,0,a,0,false)
        b.post(dx*.14,1.36+(i%3)*.02,dz*.14,.02,.014,.12+(i%3)*.07,0xffefb1,6,false)
      }
    } else if (k === "w") {
      b.post(0, 0.86, 0, 0.53, 0.53, 0.11, 0x35c6d4, 16, false);
      for (const x of [-0.57, 0.57]) block(x, 1.27, 0.13, 2.45, oak);
      block(0, 2.43, 1.48, 0.17, oak);
      b.post(0, 1.93, 0, 0.027, 0.026, 0.91, honey);
      b.post(0, 1.39, 0, 0.27, 0.21, 0.36, oak, 10);
    } else if (k === "e") {
      for (const i of [-1, 1])
        b.block(0.13, 1.27 + i * 0.25, 0, 1.52, 0.13, 0.74, oak, i * 0.32);
      b.put(
        new T.CylinderGeometry(0.48, 0.12, 1.16, 10),
        0,
        1.27,
        0,
        0xb23e28,
        -pi / 2,
      );
      block(-0.8, 1.27, 0.49, 0.19, honey);
    } else if (k === "p" || k === "q") {
      for (let i = -1; i <= 1; i++)
        b.put(
          new T.SphereGeometry(0.27, 9, 6).scale(0.74, 0.62, 1.42),
          i * 0.33,
          1,
          0,
          0xffae50,
          0,
          0.4,
        );
    } else {
      const r = k === "f" ? 0.94 : 0.53;
      rim(0, r + 0.87, r, honey);
      for (let i = 0; i < 6; i++)
        b.block(0, r + 0.87, 0.11, 0.07, r * 2, 0.09, 0x77bbbd, (i * pi) / 6);
      b.post(0, r + 0.86, 0.21, 0.2, 0.2, 0.3, honey);
    }
  }
  return b.mesh();
}
export function cityView(v: City, art: Art, soft: T.Texture, group: T.Group) {
  const random = rng(771),
    sky = harvestSky(),
    kindle=nightWatch(v,group,soft),
    grove=autumn(v,group),
    floor = paving(art,grove.shadow),
    atlas = plaster();
  group.add(sky, floor);
  const chunks = new Map<
    number,
    { b: Batch; t: Batch; wall: Batch; x: number; z: number }
  >();
  const chunk = (x: number, z: number) => {
    const key = Math.floor(x / 19) * 10 + Math.floor(z / 19);
    if (!chunks.has(key))
      chunks.set(key, {
        b: new Batch(),
        wall: new Batch(),
        t: new Batch(),
        x: Math.floor(x / 19) * 19 + 9,
        z: Math.floor(z / 19) * 19 + 9,
      });
    return chunks.get(key)!;
  };
  const ember = flameTexture(),
    fires: T.Sprite[] = [],
    smog: T.Sprite[] = [],
    lit: T.Sprite[] = [];
  function lamp(x: number, y: number, z: number, large = false) {
    const g = glow(soft, 0xff6812, large ? 5.6 : 3.3, large ? 5.6 : 3.3, 0.69);
    g.position.set(x, y, z);
    group.add(g);
    lit.push(g);
    const fire = glow(ember, 0xffcf68, 0.63, 1.1, 0.98);
    fire.position.set(x, y, z);
    fire.userData.large = large;
    group.add(fire);
    fires.push(fire);
    if (large)
      for (let j = 0; j < 3; j++) {
        const puff = glow(soft, 0x261834, 4, 4, 0.76);
        puff.material.blending = T.NormalBlending;
        puff.userData.at = [x, y, z, j];
        group.add(puff);
        smog.push(puff);
      }
  }
  const doors = new Map<string, T.Mesh>();
  for (let j = 0; j < v.map.length; j++)
    for (let i = 0; i < v.width; i++) {
      const x = i * tile,
        z = j * tile;
      if (v.floor(x, z)) continue;
      const faces = [0, 1, 2, 3].filter((k) =>
        v.floor(
          x + Math.sin((k * pi) / 2) * tile,
          z + Math.cos((k * pi) / 2) * tile,
        ),
      );
      if (!faces.length) continue;
      const branch =
        i === 14 && j === 16 ? "b" : i === 8 && j === 11 ? "u" : "";
      if (branch) {
        const b = new Batch();
        for (let n = 0; n < 11; n++)
          b.block(x, 1.9, z + (n - 5) * 0.41, 1.9, 3.8, 0.39, oak);
        const bar = b.mesh();
        group.add(bar);
        doors.set(branch, bar);
        continue;
      }
      const { b, t, wall } = chunk(x, z);
      const h = 3.98 + Math.floor(random() * 3) * 0.86,
        w = tile;
      const tint = Math.floor(random() * 4);
      b.block(x, h / 2, z, w - 0.025, h, w - 0.025, 0x432237);
      const roof = [0xd03928, 0x315a98, 0x10656b, 0x9b193e][tint];
      b.put(
        new T.CylinderGeometry(0.62, 3.78, 2.37, 4).rotateY(pi / 4),
        x,
        h + 1.1,
        z,
        roof,
      );
      b.block(x, h, z, w + 0.41, 0.22, w + 0.41, metal);
      for (let j=1;j<=3;j++) {
        const r=3.87-j*.76;
        b.put(new T.CylinderGeometry(r-.115,r,.095,4).rotateY(pi/4),x,h-.085+j*.58,z,j===3?0xefba60:0x432634);
      }
      if (random() < 0.42) {
        b.block(x + 0.95, h + 1.69, z, 0.62, 3.6, 0.64, 0x924635);
        b.block(x + 0.95, h + 3.41, z, 0.83, 0.21, 0.84, 0x453246);
      }
      for (const side of faces) {
        const a = (side * pi) / 2,
          dx = Math.sin(a),
          dz = Math.cos(a);
        const px = x + dx * w * 0.5,
          pz = z + dz * w * 0.5;
        const u = wall.uv.length;
        wall.put(
          new T.PlaneGeometry(w, h),
          px,
          h * 0.5,
          pz,
          0xffffff,
          0,
          a,
          0,
          false,
        );
        const ox = (tint % 2) * 0.5,
          oy = Math.floor(tint / 2) * 0.5;
        wall.uv.splice(
          u,
          8,
          ox + 0.002,
          oy + 0.498,
          ox + 0.498,
          oy + 0.498,
          ox + 0.002,
          oy + 0.002,
          ox + 0.498,
          oy + 0.002,
        );
        for (const k of [-1, 1])
          t.block(
            px + dz * k * 2.16,
            h * 0.5,
            pz - dx * k * 2.16,
            0.21,
            h,
            0.25,
            oak,
            0,
            a,
          );
        t.block(px, 2.28, pz, w + 0.15, 0.19, 0.32, metal, 0, a);
        if (random() < 0.32) {
          for (let n = -3; n <= 3; n++)
            t.put(
              new T.BoxGeometry(0.49, 0.085, 1.18),
              px + dx * 0.54 + dz * n * 0.485,
              2.34,
              pz + dz * 0.54 - dx * n * 0.485,
              n % 2 ? 0xffd491 : tint % 2 ? 0x087578 : 0xc52531,
              0,
              a,
              0.23,
            );
        } else {
          t.block(px, 0.92, pz, 1.3, 1.85, 0.14, 0x341f28, 0, a);
          for (const sign of [-1,1]) {
            t.block(px+dx*.11+dz*sign*.69,1,pz+dz*.11-dx*sign*.69,.13,2,.28,0x592132,0,a)
          }
          t.block(px+dx*.16,.097,pz+dz*.16,1.62,.194,.56,0x775456,0,a)
          t.block(px+dx*.19,.92,pz+dz*.19,1.19,.077,.08,metal,0,a)
          t.block(px+dx*.28+dz*.33,.79,pz+dz*.28-dx*.33,.11,.13,.14,honey,0,a,false)
          const entry = wall.uv.length;
          wall.put(new T.PlaneGeometry(1.28,1.85),px+dx*.12,.945,pz+dz*.12,0xffffff,0,a,0,false);
          const l = ox + 181/1024, r = ox + 331/1024, top = oy + 171/1024, low = oy + 0.003;
          wall.uv.splice(entry,8,l,top,r,top,l,low,r,low);
          t.block(px, 1.97, pz, 1.53, 0.16, 0.25, 0xc98945, 0, a);
        }
        if (random() < 0.12 && j >= 5) {
          const tx = px + dx * 0.48 + dz * 1.42,
            tz = pz + dz * 0.48 - dx * 1.42;
          b.block(
            tx - dx * 0.22,
            1.2,
            tz - dz * 0.22,
            0.13,
            0.14,
            0.62,
            metal,
            0,
            a,
          );
          b.post(tx, 1.43, tz, 0.13, 0.067, 0.59, oak);
          b.post(tx, 1.65, tz, 0.24, 0.09, 0.23, metal);
          lamp(tx, 2.01, tz);
        }
      }
      if ((random() < 0.083 || (j === 16 && (i === 9 || i === 13))) && j >= 5)
        lamp(x, h + 2.43, z, true);
    }
  // A bell tower, crenellated gate and small cloth pennants silhouetted over the square.
  const tower = new Batch();
  for (const [col, row, h] of [
    [10, 16, 10],
    [7, 13, 13],
    [13, 13, 9],
    [4, 9, 12],
    [18, 3, 12],
    [9, 1, 9],
    [13, 1, 9],
  ]) {
    const x = col * tile,
      z = row * tile;
    tower.post(x, h / 2, z, 1.5, 1.85, h, 0xa87658, 12);
    for (const y of [h, h - 2.7, h - 3.2])
      tower.post(x, y, z, 1.97, 1.91, 0.27, 0x57333a, 12);
    tower.post(x, h + 2.15, z, 0.07, 2.44, 4.41, 0x294368, 10);
    tower.post(x, h + 4.75, z, 0.05, 0.23, 1.4, honey);
    for (let i = 0; i < 8; i++) {
      const a = (i * pi) / 4;
      tower.block(
        x + Math.sin(a) * 1.63,
        h - 1.3,
        z + Math.cos(a) * 1.63,
        0.55,
        1.37,
        0.1,
        0xffaa4c,
        0,
        a,
        false,
      );
    }
  }
  const tx = 11 * tile;
  for (const n of [-1, 1]) {
    tower.block(tx + n * 2.1, 2.6, 2.85, 1.3, 5.2, 1.7, 0x927574);
    tower.block(tx + n * 2.1, 5.3, 2.85, 1.6, 0.34, 2, 0x57373c);
    tower.block(tx + n * 2.1, 3.4, 3.81, 0.77, 2.96, 0.1, 0xba1534);
  }
  tower.block(tx, 5, 2.86, 5.5, 0.89, 1.5, 0x98695c);
  for (const row of [17, 12, 7]) {
    const y = row === 17 ? 4.48 : 5.3;
    for (let n = -6; n <= 6; n++) {
      const x = tx + n * 0.45;
      tower.post(
        x,
        y + 0.045 * n * n,
        row * tile,
        0.014,
        0.218,
        0.54,
        n % 2 ? 0xe7a146 : 0xa31c35,
        3,
      );
      tower.block(
        x,
        y + 0.26 + 0.045 * n * n,
        row * tile,
        0.51,
        0.034,
        0.035,
        0x31202a,
        0.19 * n,
      );
    }
  }
  for (const [x, z] of [
    [9.5, 18],
    [12.5, 18],
    [2, 16.3],
    [19, 15],
    [10, 9],
    [12, 6],
    [9.8, 2],
    [12.2, 2],
  ]) {
    tower.post(x * tile, 0.67, z * tile, 0.13, 0.2, 1.34, oak);
    tower.post(x * tile, 1.35, z * tile, 0.43, 0.2, 0.41, honey);
    lamp(x * tile, 1.91, z * tile);
  }

  group.add(tower.mesh());
  const meshChunks = () => [...chunks.values()].map((c) => {
    const blocks = c.b.mesh(),
      wood = c.t.mesh(),
      walls = c.wall.mesh(atlas);
    group.add(blocks, wood, walls);
    return { ...c, blocks, wood, walls };
  });
  // A high walk, with ladders on both sides and three reusable signal fires.
  const walk = new Batch(),
    firesAbove: T.Sprite[] = [];
  const bridgeZ = 10 * tile;
  for (let j = 0; j < 60; j++) {
    const x = tile * 2 + (j - 0.5) * 1.4;
    walk.block(
      x,
      8.87,
      bridgeZ,
      1.385,
      0.26,
      3.43,
      j % 2 ? 0xa16745 : 0x995435,
    );
    if (j % 3 === 0) {
      for (const side of [-1, 1]) {
        walk.post(x, 9.34, bridgeZ + side * 1.6, 0.09, 0.13, 1.25, oak, 6);
        walk.block(x + 2, 9.72, bridgeZ + side * 1.6, 4.27, 0.12, 0.12, oak);
        walk.post(x, 9.99, bridgeZ + side * 1.6, 0.076, 0.15, 0.21, honey, 6);
      }
    }
  }
  for (const x of [2, 6, 11, 16, 20]) {
    for (const s of [-1, 1]) {
      walk.post(
        x * tile + s * 0.49,
        4.57,
        bridgeZ + 1.64,
        0.105,
        0.14,
        9.4,
        oak,
        6,
      );
      walk.post(
        x * tile + s * 0.64,
        4.48,
        bridgeZ - 1.56,
        0.16,
        0.21,
        8.96,
        oak,
        6,
      );
      walk.block(
        x * tile + s * 1.66,
        7.62,
        bridgeZ - 1.56,
        0.21,
        3.23,
        0.2,
        oak,
        -s * 0.71,
      );
    }
    for (let i = 0; i < 19; i++)
      walk.block(
        x * tile,
        0.26 + i * 0.48,
        bridgeZ + 1.68,
        1.19,
        0.09,
        0.14,
        0xd39a5a,
      );
    if (x === 2 || x === 20) continue;
    walk.post(x * tile, 9.63, bridgeZ - 1.34, 0.19, 0.3, 1.26, metal);
    walk.post(x * tile, 10.19, bridgeZ - 1.34, 0.56, 0.2, 0.42, honey);
    for(const h of [9.07,9.19,9.83,9.97,10.37])
      walk.post(x*tile,h,bridgeZ-1.34,h>10?.55:.3,h>10?.55:.31,.046,0xffb455,10,false)
    for(let i=0;i<8;i++){
      const a=i*pi/4
      walk.put(new T.OctahedronGeometry(.152).scale(.49,1.7,.44),x*tile+.48*Math.sin(a),10.38,bridgeZ-1.34+.48*Math.cos(a),0xe49644)
      walk.put(new T.OctahedronGeometry(.105).scale(.65,1.85,.44),x*tile+.25*Math.sin(a),9.52,bridgeZ-1.34+.25*Math.cos(a),0x00d8ec,0,0,0,false)
    }
    const flare = glow(ember, 0xffc363, 1.18, 2, 1);
    flare.position.set(x * tile, 11, bridgeZ - 1.34);
    group.add(flare);
    firesAbove.push(flare);
  }
  const deck = walk.mesh();
  deck.add(roofBoards());
  group.add(deck);
  const lights = [0, 1, 2].map((i) => {
    const x = tx + (i - 1) * 1.17;
    const l = glow(soft, 0xffd168, 2.35, 2.35, 1);
    l.position.set(x, 4.8, 3.7);
    const b = new Batch();
    b.block(x, 4.8, 3.67, 0.64, 0.83, 0.14, 0xffc85d, 0, 0, false);
    const pane = b.mesh();
    group.add(l, pane);
    return [l, pane];
  });
  const gears = v.marks
    .filter((m) => sites[m.kind] && m.kind !== "D")
    .map((m) => {
      const k = m.kind,
        id = schemes[0]["abc".indexOf(k)];
      const model = feature(k);
      model.position.set(m.x, 0, m.z);
      group.add(model);
      const aura = glow(soft, 0xffac31, 2.45, 2.45, 0.74);
      aura.position.set(m.x, 1.32, m.z);
      group.add(aura);
      const gate = id ? vortex(soft, art.rock) : undefined;
      if (gate) {
        gate.group.position.set(m.x, 1.39, m.z);
        group.add(gate.group);
      }
      return { k, m, id, model, aura, gate };
    });
  const details = new Batch(),
    west = 2 * tile,
    east = 20 * tile;
  for (const i of [-1, 1]) {
    // Wagon tracks disappear beneath a pantry crate and reappear behind it.
    details.block(
      east + i * 0.51,
      0.04,
      16 * tile + 0.63,
      0.14,
      0.055,
      6.4,
      metal,
    );
    for (let n = 0; n < 7; n++)
      details.block(
        east,
        0.027,
        16 * tile - 2 + n * 0.9,
        1.52,
        0.032,
        0.18,
        oak,
      );
    // Open shutters frame the western portal under a pitched canopy.
    details.block(west + i * 1.36, 1.65, 15 * tile, 0.16, 3.3, 0.26, oak);
    details.block(
      west + i * 0.84,
      3.37,
      15 * tile,
      1.96,
      0.22,
      1.87,
      0x184e6c,
      -i * 0.36,
    );
  }
  const leaf = rng(925);
  // The final stretch opens onto wheat, with a low split-rail fence.
  for (const side of [-1, 1]) {
    const x = tx + side * 3.6;
    for (let j = 0; j < 5; j++)
      details.post(x, 0.47, 10 + j * 2, 0.1, 0.12, 0.98, oak, 6);
    for (const y of [0.45, 0.82]) details.block(x, y, 14, 0.08, 0.09, 8, oak);
    for (let j = 0; j < 128; j++) {
      const u = leaf(),
        p = x + side * (0.14 + leaf() * 7),
        z = 10 + leaf() * 7.4;
      details.put(
        new T.ConeGeometry(0.12, 0.6 + u * 0.34, 3),
        p,
        0.29,
        z,
        u > 0.46 ? 0xe4af40 : 0xa99c34,
        0.25,
      );
    }
  }
  // The four bronze pieces echo the same bell motif over the back lanes.
  for (const index of v.bronze) {
    const x = (index % v.width) * tile,
      z = Math.floor(index / v.width) * tile;
    const dx = x < 50 ? -1 : 1,
      dz = z < 50 ? -1 : 1;
    const batch = chunk(x, z).b;
    const a = x + dx * 1.75,
      b = z + dz * 1.74;
    for (const i of [-1, 1]) {
      batch.post(a + i * 0.86, 2.04, b, 0.145, 0.18, 4.1, oak, 8);
      for (const y of [0.37, 3.68])
        batch.post(a + i * 0.86, y, b, 0.21, 0.21, 0.19, honey, 8);
    }
    batch.block(a, 4, b, 2.54, 0.24, 0.26, oak);
    batch.post(a, 3.53, b, 0.045, 0.05, 0.95, metal, 6);
    batch.post(a, 2.91, b, 0.25, 0.46, 0.58, honey, 10);
    batch.post(a, 2.61, b, 0.48, 0.53, 0.09, 0xffd772, 10);
    batch.post(a, 2.49, b, 0.11, 0.08, 0.19, metal, 8);
    lamp(a, 3.24, b - dz * 0.35);
  }
  const grids=meshChunks();
  const extras = details.mesh();
  group.add(extras);
  const vapor = glow(soft, 0xded8b2, 1.1, 1.5, 0.53);
  group.add(vapor);
  const plume = glow(soft, 0x39242f, 7, 7, 0.92);
  plume.material.blending = T.NormalBlending;
  group.add(plume);
  const wick = glow(ember, 0xffd271, 0.52, 0.94, 1);
  group.add(wick);
  return (time: number, tier: number) => {
    const near = (x: number, z: number, d: number) =>
      Math.hypot(v.x - x, v.z - z) < d;
    grove.step(time,tier);
    kindle(time,tier);
    sky.position.set(v.x, v.above?9:0, v.z);
    deck.visible = Math.abs(v.z - bridgeZ) < (tier >= 2 ? 17 : 30);
    firesAbove.forEach((fire, i) => {
      fire.visible = deck.visible && !!v.flags["fire" + "dge"[i]];
      fire.material.rotation = 0.12 * Math.sin(time * 8 + i);
    });
    floor.material.uniforms.heat.value =
      0.17 * Math.sin(time * 6) + v.trip.done.length * 0.13;
    for (const c of grids) {
      const d = Math.hypot(c.x - v.x, c.z - v.z);
      c.blocks.visible = d < (tier >= 2 ? 31 : v.above ? 56 : 44);
      c.walls.visible = d < (tier >= 2 ? 31 : 44);
      c.wood.visible = d < (tier >= 2 ? 20 : 28);
    }
    for (const [k, door] of doors)
      door.visible =
        k === "u" ? !v.flags.u : !v.trip.discovered.includes("empuja");
    fires.forEach((s, i) => {
      const big = s.userData.large;
      lit[i].visible = s.visible = near(
        s.position.x,
        s.position.z,
        tier >= 2 ? 13 : 24,
      );
      if (s.visible) {
        s.scale.y =
          (big ? 4.1 : 1.08) + Math.sin(time * 12 + i) * (big ? 0.66 : 0.14);
        s.scale.x = big ? 3.8 : 0.72;
        s.material.rotation = 0.14 * Math.sin(time * 8 + i);
      }
    });
    for (const p of smog) {
      const [x, y, z, j] = p.userData.at;
      p.visible = (tier < 2 || !j) && near(x, z, tier >= 2 ? 18 : 30);
      const u = (time * 0.28 + j / 3) % 1;
      p.position.set(x + u * 3, y + u * 6.4, z);
      p.material.opacity = 0.98 * (1 - u);
      p.scale.setScalar(3 + u * 7);
    }
    for (const [i, ls] of lights.entries())
      for (const l of ls) l.visible = v.trip.done.includes(schemes[0][i]);
    vapor.visible =
      near(tx, tile * 10, 15) && !v.trip.discovered.includes("ladrillos");
    vapor.position.set(
      tx + (v.weak - 1) * 0.8 + 0.12 * Math.sin(time * 2),
      0.9 + ((time * 0.6) % 1.4),
      tile * 10 + 0.36,
    );
    vapor.material.opacity = 0.5 * (1 - ((time * 0.6) % 1.4) / 1.4);
    plume.visible = !v.flags.vent;
    plume.position.set(tx + Math.sin(time), 1.74, tile * 6);
    for (const { m, k, id, model, aura, gate } of gears) {
      const show = near(m.x, m.z, 19),
        open = id && v.trip.discovered.includes(id);
      model.visible = show && !open && (!v.flags[k] || !"deg".includes(k));
      if (gate) gate.group.visible = !!(open && show);
      aura.visible = model.visible || !!gate?.group.visible;
      if (k === "g") wick.visible = model.visible;
      if (!show) continue;
      const angle = Math.atan2(v.x - m.x, v.z - m.z);
      if ("def".includes(k)) model.rotation.y = angle;
      if (k === "b") model.position.z = m.z - (v.flags.crate || 0) * 0.72;
      if (k === "u") model.position.x = m.x + (v.flags.u ? 1.62 : 0);
      if (k === "f") {
        model.rotation.z = v.flags.vent ? 0.04 * Math.sin(time * 3) : 0;
      }
      if (open && gate) {
        gate.group.rotation.y = angle;
        gate.step(time, 0);
        gate.group.scale.multiplyScalar(0.6);
      }
      aura.material.color.setHex(
        open && !v.trip.done.includes(id) ? 0x23ffd4 : 0xffa531,
      );
      aura.material.opacity = 0.68 + 0.24 * Math.sin(time * 3 + m.index);
      if (k === "g") {
        wick.visible = model.visible;
        wick.position.set(m.x, 1.81, m.z);
        wick.material.rotation = 0.22 * Math.sin(time * 3);
      }
    }
  };
}
