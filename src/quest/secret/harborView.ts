import {Fair} from "./fair";
import {fairView} from "./fairView";
import { Hollow } from "./hollow";
import { hollowView } from "./hollowView";
import {passView} from "./passView";
import { towerView } from "./towerView";
import type { Art } from "./load";
import { neighbor } from "./tower";
import { canyonView } from "./canyonView";
import {hillView} from "./hillView";
import * as T from "three";
import type { Game } from "./game";
import { Batch, painted, pi, tau, rng, glow, clamp } from "./valley";
import { token } from "./crypt";
import { Harbor, isChest, portPlan, spans } from "./port";
import { heading, tile } from "./vault";

// Vertex-bake a warm side light and cool sky bounce. No shadow pass on phones.
const sun = new T.Vector3(-0.76, 1, 0.52).normalize();
// Four panels in one atlas. A cornice shadow, painted tile borders,
// window recesses and flower boxes cost one sample per wall.
function villagePaint() {
  const rand = rng(304);
  const tex = painted(1024, (c) => {
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate((i % 2) * 512, Math.floor(i / 2) * 512);
      c.beginPath();
      c.rect(0, 0, 512, 512);
      c.clip();
      const fill = (col: string, x: number, y: number, w: number, h: number) => {
        c.fillStyle = col;
        c.fillRect(x, y, w, h);
      };
      const fade = (x: number, y: number, w: number, h: number) => {
        const g = c.createLinearGradient(x, y, x, y + h);
        g.addColorStop(0, "#412539aa");
        g.addColorStop(1, "#562c3e00");
        c.fillStyle = g;
        c.fillRect(x, y, w, h);
      };
      if (i === 3) {
        fill("#fffafa", 0, 0, 512, 512);
        for (let j = 0; j < 13000; j++) {
          c.fillStyle = rand() < 0.45 ? "#fffced39" : "#68284727";
          c.beginPath();
          c.ellipse(rand() * 512, rand() * 512, 2 + rand() * 9, 1 + rand() * 3, rand() * pi, 0, tau);
          c.fill();
        }
        c.restore();
        continue;
      }
      fill("#fff5d7", 0, 0, 512, 512);
      for (let j = 0; j < 10000; j++)
        fill(rand() > 0.5 ? "#812b0e0f" : "#ed943814", rand() * 512, rand() * 512, rand() * 9, rand() * 4);
      for (const x of [0, 474])
        for (let y = 0; y < 512; y += 36) {
          fill("#99533144", x, y, 38, 36);
          fill("#fff9d7", x, y, 37, 34);
        }
      for (const y of [48, 424]) {
        fill("#813f2a", 0, y - 5, 512, 36);
        fill("#f7c36b", 0, y - 2, 512, 30);
        for (let j = 0; j < 20; j++) {
          const x = 25.6 * j;
          fill("#147e89", x, y, 24, 24);
          c.save();
          c.translate(x + 12, y + 12);
          c.rotate(pi / 4);
          fill("#ffffda", -7, -7, 14, 14);
          fill("#ed8642", -4, -4, 8, 8);
          c.restore();
        }
      }
      const door = i === 1;
      for (const x of door ? [256] : [151, 361]) {
        const r = door ? 84 : 55,
          y = door ? 211 : 197,
          bottom = door ? 512 : 342;
        const arch = (rad: number, tint: string) => {
          c.fillStyle = tint;
          c.beginPath();
          c.arc(x, y, rad, pi, tau);
          c.lineTo(x + rad, bottom);
          c.lineTo(x - rad, bottom);
          c.fill();
        };
        arch(r + 24, "#804428");
        arch(r + 21, "#ffcd85");
        arch(r + 13, "#ffffe0");
        arch(r + 5, "#8c5138");
        arch(r, "#262642");
        c.save();
        c.clip();
        if (door) {
          for (let j = 0; j < 10; j++) {
            const xx = x - r + (2 * r * j) / 10;
            fill(j % 2 ? "#864627" : "#9a522b", xx, y, 15, bottom - y);
            fill("#e69756", xx, y, 1.7, bottom - y);
          }
          for (const yy of [247, 442]) {
            fill("#312738", x - r, yy, 2 * r, 11);
            for (const s of [-1, 1]) fill("#ffce65", x + s * 64, yy + 3, 6, 6);
          }
          c.strokeStyle = "#ffbb43";
          c.lineWidth = 5;
          c.beginPath();
          c.arc(x + 30, 343, 11, 0, tau);
          c.stroke();
        } else {
          const glass = c.createLinearGradient(0, 178, 0, 355);
          glass.addColorStop(0, "#19283f");
          glass.addColorStop(1, i ? "#307386" : "#e39c50");
          c.fillStyle = glass;
          c.fillRect(x - r, y, 2 * r, 157);
          c.fillStyle = "#fffad220";
          c.beginPath();
          c.moveTo(x - r, 322);
          c.lineTo(x + 36, y);
          c.lineTo(x + r, y);
          c.lineTo(x - r, 348);
          c.fill();
          fill("#f4b671", x - 3, y - 44, 6, 202);
          fill("#f6bb67", x - r, 260, r * 2, 6);
        }
        fill("#f6cc8c", x - r, y - 6, r * 2, 9);
        fade(x - r, y + 3, r * 2, 64);
        c.restore();
        if (!door) {
          fill("#8e3c25", x - r - 35, bottom, 2 * r + 73, 21);
          fill("#fff8d4", x - r - 37, bottom, 2 * r + 76, 10);
          fade(x - r - 30, 363, 2 * r + 70, 31);
          for (let j = 0; j < 72; j++) {
            c.beginPath();
            c.fillStyle = ["#297357", "#72a12e", "#ac1454", "#fa386c", "#ffae59"][j < 44 ? j % 2 : 2 + (j % 3)];
            c.arc(x + (rand() - 0.5) * 159, 337 - rand() * 23, 3 + rand() * 9, 0, tau);
            c.fill();
          }
        }
      }
      fade(0, 0, 512, 65);
      for (let j = 0; j < 190; j++) {
        const u = rand();
        c.beginPath();
        c.fillStyle = ["#175555", "#98ac2c", "#8e2358", "#e13479", "#fe7984"][j < 116 ? j % 2 : 2 + (j % 3)];
        c.arc((i % 2 ? 1 - u : u) * 301 + (i % 2 ? 210 : 0), rand() * (192 - 169 * u), 3 + rand() * 10, 0, tau);
        c.fill();
      }
      c.restore();
    }
  });
  tex.flipY = false;
  tex.anisotropy = 4;
  return tex;
}
class Day extends Batch {
  constructor(private atlas = true) {
    super();
  }
  panel(index: number, x: number, y: number, z: number, height: number, angle: number, color: number) {
    const geo = new T.PlaneGeometry(4.45, height);
    const start = this.uv.length;
    this.put(geo, x, y, z, color, 0, angle);
    const a = geo.attributes.uv;
    for (let i = 0; i < 4; i++) {
      this.uv[start + i * 2] = ((index % 2) + 0.004 + 0.992 * a.getX(i)) * 0.5;
      this.uv[start + i * 2 + 1] = (Math.floor(index / 2) + 0.996 - 0.992 * a.getY(i)) * 0.5;
    }
  }
  put(geo: T.BufferGeometry, x: number, y: number, z: number, tint: number, rz = 0, ry = 0, rx = 0) {
    const first = this.p.length;
    super.put(geo, x, y, z, tint, rz, ry, rx, false);
    const rot = new T.Euler(rx, ry, rz, "YXZ"),
      normal = new T.Vector3();
    for (let j = first; j < this.p.length; j += 3) {
      normal.fromBufferAttribute(geo.attributes.normal, (j - first) / 3).applyEuler(rot);
      const a = Math.max(0, normal.dot(sun)),
        f = 0.43 + 0.13 * normal.y;
      if (this.atlas)
        for (let k = 0; k < 2; k++) {
          const i = (j / 3) * 2 + k;
          this.uv[i] = 0.51 + 0.47 * (this.uv[i] - Math.floor(this.uv[i]));
        }
      this.colors[j] *= f + a * 0.86;
      this.colors[j + 1] *= f * 1.15 + a * 0.69;
      this.colors[j + 2] *= f * 1.47 + a * 0.48;
    }
  }
}
const wood = 0x723c27,
  cream = 0xffedbe,
  gold = 0xffb641,
  teal = 0x188a9c,
  roof = 0xd75c32,
  slate = 0x263152;
function limestone() {
  const rand = rng(223);
  const tex = painted(512, (c, n) => {
    c.fillStyle = "#846250";
    c.fillRect(0, 0, n, n);
    for (let j = 0; j < 6; j++)
      for (let i = -1; i < 4; i++) {
        const x = i * 128 + (j % 2) * 64,
          y = (j * n) / 6;
        const l = 70 + rand() * 14;
        c.fillStyle = "hsl(32,36%," + (l - 13) + "%)";
        c.fillRect(x, y, 127, 84);
        c.fillStyle = "#ffebc6";
        c.fillRect(x + 2, y + 1, 124, 81);
        c.fillStyle = "hsl(" + (30 + rand() * 7) + ",43%," + l + "%)";
        c.fillRect(x + 3, y + 3, 123, 79);
        for (let j = 0; j < 26; j++) {
          c.fillStyle = rand() > 0.5 ? "#fffada14" : "#7044330c";
          c.beginPath();
          c.ellipse(x + rand() * 127, y + rand() * 80, 2 + rand() * 14, 2 + rand() * 6, rand(), 0, tau);
          c.fill();
        }
      }
    for (let i = 0; i < 38000; i++) {
      c.fillStyle = i % 2 ? "#fff1bb26" : "#59231318";
      c.fillRect(n * rand(), n * rand(), 1.5, 1.5);
    }
  });
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  tex.anisotropy = 4;
  return tex;
}
// A distant, painted panorama follows the eye. The skyline and boats keep parallax.
function weather(scene: T.Scene) {
  const rand = rng(777);
  const skyMap = painted(1024, (c, n) => {
    const gradient = c.createLinearGradient(0, n * 0.21, 0, n * 0.54);
    gradient.addColorStop(0, "#2462ba");
    gradient.addColorStop(0.45, "#47b5ee");
    gradient.addColorStop(0.87, "#ffedc8");
    gradient.addColorStop(1, "#fff3d4");
    c.fillStyle = gradient;
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 32; i++) {
      const x = rand() * n,
        y = 335 + rand() * 154,
        s = 3 + rand() * 15;
      for (let j = 0; j < 22; j++) {
        const t = rand() - 0.5,
          r = s * (0.42 + rand() * 0.66) * (1 - Math.abs(t));
        const u = x + t * s * 4,
          v = y - r * 0.64;
        const grad = c.createLinearGradient(u, v - r, u, v + r);
        grad.addColorStop(0, "#fffbecda");
        grad.addColorStop(0.57, "#fff6eaa5");
        grad.addColorStop(1, "#bbbdda0a");
        c.fillStyle = grad;
        c.beginPath();
        c.ellipse(u, v, r * 0.63, r, 0, 0, tau);
        c.fill();
      }
    }
  });
  const sky = new T.Mesh(
    new T.SphereGeometry(120, 48, 24),
    new T.MeshBasicMaterial({
      map: skyMap,
      side: T.BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
  sky.renderOrder = -5;
  scene.add(sky);
  const mts = new Day();
  for (let i = 0; i < 56; i++) {
    const a = (i * tau) / 56,
      r = 75 + rand() * 14;
    const h = 8 + rand() * 23;
    mts.post(
      Math.cos(a) * r,
      h * 0.38 - 5,
      Math.sin(a) * r,
      rand() * 9,
      14 + rand() * 11,
      h,
      [0x6f7597, 0x757797, 0x508889, 0x39697d][i % 4],
      7,
    );
  }
  const horizon = mts.mesh();
  scene.add(horizon);
  // Moving bands in world space, soft foam around projected stone piers.
  const water = new T.Mesh(
    new T.PlaneGeometry(265, 265),
    new T.ShaderMaterial({
      uniforms: {
        time: { value: 0 },
        shadeMap: { value: null as T.Texture | null },
        signX: { value: 1 },
        town: { value: 0 },
      },
      vertexShader: `varying vec3 pos;void main(){vec4 w=modelMatrix*vec4(position,1.);pos=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      fragmentShader: `varying vec3 pos;uniform float time,signX,town;uniform sampler2D shadeMap;
   void main(){
    vec2 q=pos.xz;float t=time*1.3;
    float r=sin(q.y*4.+t+1.2*sin(q.x*2.+t))+sin(q.x*1.3-t*.55+q.y*7.)+sin(q.y*14.+q.x*.6+t);
    float wave=sin(q.y*1.4+.7*sin(q.x*2.)+t)+.4*r;
    float near=clamp(1.-length(pos-cameraPosition)/51.,0.,1.);
    vec2 uv=(vec2((q.x-45.5)*signX+45.5,q.y)+2.275)/95.55;
    float bank=texture2D(shadeMap,uv+.0008*wave).r*town;
    vec3 water=mix(vec3(.045,.50,.68),vec3(.07,.83,.76),near*.7+wave*.058);
    water+=vec3(.15,.14,.1)*smoothstep(.95,1.46,wave);
    water=mix(water,vec3(.046,.31,.42),bank*.9);
    water+=vec3(.75,.87,.85)*smoothstep(2.24,2.73,r);
    water=mix(vec3(.68,.85,.91),water,smoothstep(0.,.55,near));
    gl_FragColor=vec4(water,1.);}`,
    }),
  );
  water.rotation.x = -pi / 2;
  scene.add(water);
  return {
    water,
    step(t: number, c: T.Camera) {
      sky.position.copy(c.position);
      horizon.position.set(c.position.x * 0.87, 0, c.position.z * 0.87);
      water.position.set(c.position.x, -0.83, c.position.z);
      water.material.uniforms.time.value = t;
    },
  };
}
function house(b: Day, x: number, z: number, h: number, style: number) {
  const wall = [0xffdf93, 0xffb597, 0xfffbe9, 0x90e2eb, 0xffdb9a, 0xffb4a4][style % 6];
  b.block(x, h / 2 - 0.65, z, 4.44, h + 1.3, 4.44, wall);
  b.block(x, -0.38, z, 4.57, 1.63, 4.57, 0xa56344);
  b.block(x, h - 0.1, z, 4.86, 0.25, 4.87, wood);
  b.put(new T.CylinderGeometry(0.24, 3.62, 1.72, 4), x, h + 0.85, z, roof, 0, pi / 4);
  b.post(x, h + 1.76, z, 0.19, 0.25, 0.18, gold);
  b.block(x, h - 0.52, z, 4.52, 0.17, 4.52, cream);
  const low = h > 5.5;
  if (low) b.block(x, 3.21, z, 4.7, 0.22, 4.7, cream);
  for (const dir of [-1, 1]) {
    const start = dir === 1 ? 0 : pi;
    for (let side = 0; side < 2; side++) {
      const a = start + (side * pi) / 2;
      for (let floor = 0; floor < (low ? 2 : 1); floor++) {
        const height = low ? h / 2 : h;
        b.panel(
          !side && !floor ? 1 : style % 2 ? 0 : 2,
          x + Math.sin(a) * 2.24,
          height * (floor + 0.5),
          z + Math.cos(a) * 2.24,
          height,
          a,
          wall,
        );
      }
    }
    if (low) {
      b.block(x, h - 2.64, z + dir * 2.57, 3.64, 0.21, 0.88, wood);
      b.block(x, h - 1.97, z + dir * 2.96, 3.62, 0.1, 0.1, wood);
      for (let i = -3; i <= 3; i++) b.block(x + i * 0.56, h - 2.28, z + dir * 2.96, 0.063, 0.7, 0.071, teal);
    }
  }
}
function awning(b: Day, x: number, z: number, tint: number) {
  for (const s of [-1, 1]) b.post(x + 1.88 * s, 1.36, z + 3.6, 0.069, 0.079, 2.72, wood, 6);
  for (let j = -4; j <= 4; j++) {
    const col = j % 2 ? cream : tint;
    b.put(new T.BoxGeometry(0.48, 0.066, 1.97), x + j * 0.477, 2.93, z + 3.16, col, 0, 0, 0.275);
    b.block(x + j * 0.477, 2.55, z + 4.08, 0.48, 0.26, 0.065, col);
  }
}
function grove(b: Day, x: number, z: number, rand: () => number, pink: boolean) {
  b.post(x, 0.34, z, 0.24, 0.43, 4.31, wood, 7);
  for (let i = 0; i < 11; i++) {
    const r = 0.82 + rand() * 0.87;
    b.put(
      new T.DodecahedronGeometry(r),
      x + Math.sin(i * 2.4) * 1.07,
      2.7 + rand() * 2.35,
      z + Math.cos(i * 2.4),
      (pink ? [0xed4082, 0xd92881, 0xff86a2, 0xbb337c] : [0x80bb42, 0xb9d641, 0x469c57, 0x20845e])[i % 4],
      i,
    );
  }
}
function flags(b: Day, x: number, z: number, y: number, w: number) {
  for (const s of [-1, 1]) b.post(x + (w * s) / 2, (y - 1.4) / 2, z, 0.073, 0.117, y + 1.4, wood, 6);
  const n = Math.ceil(w / 0.92);
  for (let i = 0; i < n; i++) {
    const a = (i + 0.5) / n - 0.5,
      ht = y - 1.19 + 4.76 * a * a;
    const tint = [0xe94249, 0xffbc21, 0x25c8be, 0xdf4286, 0x3769c9][i % 5];
    b.block(x + a * w, ht, z, (w / n) * 1.12, 0.042, 0.04, wood, Math.atan((a * 9.52) / w));
    b.put(new T.ConeGeometry(0.48, 0.89, 3), x + a * w, ht - 0.36, z, tint, pi, 0, 0.17);
  }
}
function boat(b: Day, x: number, z: number, h: number, tint: number) {
  b.post(x, -0.58, z, 1.43, 0.94, 0.7, wood, 8);
  b.post(x, -0.22, z, 1.46, 1.46, 0.1, cream, 8);
  b.post(x, h * 0.5 - 0.24, z, 0.06, 0.07, h, wood, 6);
  for (let i = 0; i < 12; i++) {
    const a = i / 12;
    b.block(
      x + 0.6 * (1 - a),
      0.02 + a * h * 0.91,
      z,
      1.24 * (1 - a),
      h * 0.079,
      0.06,
      i % 4 === 0 ? tint : cream,
    );
  }
}

// A tapered, shaded drop. Repeated by instancing for the serpent and fountain.
function waterDrop(radius:number){
  const shape=new T.LatheGeometry([[0,-1],[.64,-.73],[.81,-.16],[.64,.44],[.25,1.07],[0,1.56]]
    .map(([x,y])=>new T.Vector2(x*radius,y*radius)),7);
  return shape;
}
function glassWater(){
  return new T.MeshPhongMaterial({color:0x41d9f7,emissive:0x0a657f,specular:0xf4ffff,shininess:26,transparent:true,opacity:.83,depthWrite:false});
}
function quay(scene: T.Scene, stone: T.Texture, paint: T.Texture) {
  const zones = new Map<number, Day>();
  const town = new T.Group(),
    b = new Day(),
    paving = new Day(false),
    detail = new Day(),
    rand = rng(889),
    grid = portPlan();
  const shadows = painted(1024, (c, n) => {
    c.fillStyle = "black";
    c.fillRect(0, 0, n, n);
    c.scale(n / 21, n / 21);
    c.translate(0.5, 0.5);
    c.fillStyle = "#606060";
    c.shadowColor = "#e4e4e4";
    c.shadowBlur = 13;
    grid.forEach((row, j) =>
      [...row].forEach((k, i) => {
        if (k !== "#" && !spans[k]) c.fillRect(i - 0.494, j - 0.494, 0.988, 0.988);
      }),
    );
    c.shadowBlur = 0;
    for (let j = 0; j < 21; j++)
      for (let i = 0; i < 21; i++) {
        const k = grid[j][i],
          x = i * tile,
          z = j * tile;
        const cell = Math.floor(i / 4) + Math.floor(j / 4) * 6;
        if (!zones.has(cell)) zones.set(cell, new Day());
        const b = zones.get(cell)!;
        if (spans[k]) continue;
        if (k !== "#") {
          paving.block(x, -0.73, z, tile, 1.46, tile, 0xfffaf4);
          for (let m = 0; m < 4; m++) {
            const a = (m * pi) / 2,
              u = Math.round(Math.sin(a)),
              v = Math.round(Math.cos(a));
            if (grid[j + v]?.[i + u] !== "#") continue;
            const px = x + u * 2.1,
              pz = z + v * 2.1;
            b.block(px, 0.033, pz, 4.53, 0.093, 0.32, cream, 0, a);
            b.block(px + u * 0.12, -0.33, pz + v * 0.12, 4.54, 0.2, 0.31, 0x995e3a, 0, a);
            if ((i + j + m) % 2 === 0) {
              for (const sign of [-1, 1]) {
                const xx = px + v * sign * 1.87,
                  zz = pz + u * sign * 1.87;
                b.post(xx, -0.17, zz, 0.164, 0.178, 1.88, wood, 6);
                b.post(xx, 0.589, zz, 0.179, 0.179, 0.149, gold, 6);
              }
              detail.block(px, 0.518, pz, 3.74, 0.065, 0.055, 0xeec183, 0, a);
            }
          }
          continue;
        }
        if ((i === 15 && j === 13) || (i === 9 && j === 8)) continue;
        // Reserve clear space for the fountain dolly, even in the reflected town.
        if (i===4 && (j===6||j===7)) continue;
        const at = (x: number, y: number) => grid[y]?.[x] && grid[y][x] !== "#";
        if (!at(i, j + 1) && !at(i - 1, j) && !at(i + 1, j) && !at(i, j - 1)) continue;
        if (
          !i ||
          i === 20 ||
          !j ||
          j >= 18 ||
          [
            "9,18",
            "11,18",
            "13,13",
            "13,12",
            "15,12",
            "9,15",
            "11,15",
            "10,15",
            "14,6",
            "5,4",
            "3,4",
            "9,3",
            "10,3",
          ].includes(i + "," + j)
        )
          continue;
        const nearMarket = j === 15 && (i === 8 || i === 12);
        const fruit = nearMarket ? 0 : rand();
        if (
          (fruit < 0.43 && !at(i, j - 1) && j !== 11 && j !== 13) ||
          nearMarket ||
          ([2, 6, 9, 12, 16].includes(i) && fruit < 0.6 && j !== 13)
        ) {
          const h = rand() > 0.27 ? 6.47 : 3.52;
          house(b, x, z, h, (i + j * 3) % 6);
          if (at(i, j + 1)) awning(b, x, z, (i + j) % 2 ? 0xcf2b50 : teal);
          c.fillStyle = "#fafafa";
          c.beginPath();
          c.moveTo(i - 0.52, j + 0.51);
          c.lineTo(i - 0.52, j - 0.51);
          c.lineTo(i - 0.52 + h * 0.17, j - 0.51 - h * 0.12);
          c.lineTo(i + 0.52 + h * 0.17, j - 0.51 - h * 0.12);
          c.lineTo(i + 0.52 + h * 0.17, j + 0.51 - h * 0.12);
          c.lineTo(i + 0.52, j + 0.51);
          c.fill();
        } else if (fruit > 0.75 || (i === 9 && j === 15)) {
          b.post(x, -0.6, z, 1.93, 2.32, 1.8, 0xa37150, 9);
          b.post(x, 0.29, z, 1.88, 1.96, 0.43, 0x82b73d, 9);
          grove(b, x, z, rand, fruit > 0.86);
          c.fillStyle = "#d0d0d0";
          c.beginPath();
          c.arc(i + 0.65, j - 0.48, 0.54, 0, tau);
          c.fill();
        }
      }
  });
  shadows.colorSpace = T.NoColorSpace;
  shadows.flipY = false;
  const floor = paving.mesh(stone);
  floor.material.onBeforeCompile = (s) => {
    s.uniforms.shadowField = { value: shadows };
    s.vertexShader =
      "varying vec2 pavement;\n" +
      s.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n pavement=(position.xz+2.275)/95.55;",
      );
    s.fragmentShader =
      "varying vec2 pavement;uniform sampler2D shadowField;\n" +
      s.fragmentShader.replace(
        "#include <map_fragment>",
        "#include <map_fragment>\n diffuseColor.rgb*=mix(vec3(1.),vec3(.36,.51,.76),smoothstep(.48,1.,texture2D(shadowField,pavement).r));",
      );
  };
  for (const [x, z, w] of [
    [10, 16.52, 11.5],
    [10, 15, 9],
    [5, 14, 6],
    [14, 9.3, 8],
    [12, 5, 6],
    [4, 8.8, 12],
    [9, 2.35, 8],
  ])
    flags(detail, x * tile, z * tile, 5.3, w);
  for (const [x, z] of [
    [7, 18],
    [13, 18],
    [16, 11],
    [11, 12],
    [6, 12],
    [1, 8],
    [7, 3],
    [18, 3],
  ])
    boat(b, x * tile, z * tile, 3.5 + rand() * 4, rand() > 0.5 ? 0xe64234 : teal);
  // A cream tower and four cloth sails above the mill landing.
  const mx = 15 * tile,
    mz = 13 * tile;
  b.post(mx, 4.42, mz, 1.68, 2.17, 11.9, cream, 16);
  for (const y of [0.26, 3.3, 9.93, 10.3]) b.post(mx, y, mz, 2.22, 2.26, 0.24, y < 1 ? teal : wood, 16);
  b.post(mx, 11.8, mz, 0.06, 2.47, 3.08, roof, 16);
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4;
    b.block(mx + 1.96 * Math.sin(a), 4.93, mz + 1.96 * Math.cos(a), 0.75, 1.27, 0.08, slate, 0, a);
  }
  const sail = new Day();
  for (let i = 0; i < 4; i++) {
    const a = (i * pi) / 2;
    sail.block(2.95 * Math.cos(a), 2.95 * Math.sin(a), 0, 6, 0.205, 0.22, wood, a);
    for (let j = 0; j < 9; j++) {
      const x = 1.35 + j * 0.537,
        y = 0.59;
      sail.block(
        x * Math.cos(a) - y * Math.sin(a),
        x * Math.sin(a) + y * Math.cos(a),
        0,
        0.542,
        1.16,
        0.11,
        j === 7 || j === 1 ? 0xcf3044 : cream,
        a,
      );
    }
  }
  sail.put(new T.CylinderGeometry(0.45, 0.48, 0.5, 12), 0, 0, 0, gold, 0, 0, pi / 2);
  const mill = sail.mesh();
  mill.position.set(mx, 8.76, mz + 2.36);
  mill.rotation.z = 0.53;
  // Open belfry. Real bells share the colors of the listening puzzle.
  const tx = 9 * tile,
    tz = 8 * tile;
  b.block(tx, 4.2, tz, 3.74, 11.6, 3.74, 0xffbf53);
  for (const y of [1, 5.8, 9.93, 13.95]) b.block(tx, y, tz, 4.35, 0.36, 4.35, cream);
  for (const s of [-1, 1])
    for (const r of [-1, 1]) b.block(tx + s * 1.61, 12, tz + r * 1.61, 0.5, 4, 0.5, 0xe78c45);
  b.put(new T.CylinderGeometry(0.1, 3.27, 4, 4), tx, 16, tz, teal, 0, pi / 4);
  b.post(tx, 18.21, tz, 0.18, 0.29, 0.9, gold);
  const metal = new Day();
  metal.post(0, -1.44, 0, 0.63, 1.16, 1.77, gold, 16);
  metal.post(0, -2.3, 0, 1.19, 1.37, 0.29, gold, 16);
  metal.post(0, -0.3, 0, 0.14, 0.16, 0.94, wood, 8);
  metal.put(new T.IcosahedronGeometry(0.34), 0, -2.56, 0, wood);
  const bell = metal.mesh();
  bell.position.set(tx, 13.92, tz);
  // Working fountain in a mosaic basin. Arcs spring up when the water connects.
  const fx = 4 * tile,
    fz = 5 * tile;
  b.post(fx, 0.26, fz, 1.48, 1.64, 0.52, teal, 16);
  b.post(fx, 0.56, fz, 1.59, 1.59, 0.15, cream, 16);
  b.post(fx, 1.06, fz, 0.19, 0.46, 1.22, 0xdf8b42, 10);
  b.post(fx, 1.61, fz, 0.76, 0.46, 0.22, teal, 14);
  const spray = new Day();
  spray.post(0, 0.645, 0, 1.48, 1.49, 0.04, 0x34cfed, 16);
  const stream=new T.InstancedMesh(waterDrop(.074),glassWater(),64);
  stream.frustumCulled=false;
  const arc=new T.Matrix4(),tilt=new T.Matrix4();
  const fountain = spray.mesh();
  fountain.position.set(fx, 0, fz);
  fountain.add(stream);
  for (const [x, z] of [
    [14, 14],
    [10, 9],
  ]) {
    b.post(x * tile, 0.54, z * tile, 0.33, 0.54, 1.08, teal, 10);
    b.post(x * tile, 1.09, z * tile, 0.48, 0.44, 0.16, gold, 10);
    b.post(x * tile, 1.2, z * tile, 0.29, 0.29, 0.08, 0x7cfeee, 10);
  }
  const bridges: T.Mesh[] = [];
  for (const [k, stage] of Object.entries(spans)) {
    const bridge = new Day();
    grid.forEach((row, j) =>
      [...row].forEach((char, i) => {
        if (char !== k) return;
        const x = i * tile,
          z = j * tile,
          west = k === "+";
        for (let s = -4; s <= 4; s++)
          bridge.block(
            x + (west ? (s * tile) / 9 : 0),
            -0.14,
            z + (west ? 0 : (s * tile) / 9),
            west ? 0.498 : tile,
            0.28,
            west ? tile : 0.498,
            s % 2 ? 0xed9c50 : 0xc76b32,
          );
        for (const s of [-1, 1]) {
          const px = x + (west ? 0 : 2 * s),
            pz = z + (west ? 2 * s : 0);
          bridge.block(px, 0.68, pz, west ? tile : 0.12, 0.126, west ? 0.12 : tile, wood);
          for (const t of [-1, 1]) {
            bridge.post(px + (west ? t * 1.3 : 0), 0.05, pz + (west ? 0 : t * 1.3), 0.16, 0.16, 1.67, teal, 6);
            bridge.post(
              px + (west ? t * 1.3 : 0),
              0.86,
              pz + (west ? 0 : t * 1.3),
              0.185,
              0.185,
              0.17,
              gold,
              6,
            );
          }
        }
      }),
    );
    const mesh = bridge.mesh();
    mesh.userData.stage = stage;
    town.add(mesh);
    bridges.push(mesh);
  }
  const trim = detail.mesh();
  const blocks = [...zones]
    .filter(([, v]) => v.p.length)
    .map(([key, v]) => {
      const mesh = v.mesh(paint);
      town.add(mesh);
      return {
        x: ((key % 6) * 4 + 1.5) * tile,
        z: (Math.floor(key / 6) * 4 + 1.5) * tile,
        mesh,
      };
    });
  town.add(b.mesh(paint), floor, mill, bell, fountain, trim);
  scene.add(town);
  return {
    shadows,stream,
    step(v: Harbor | undefined, t: number, tier: number) {
      town.visible = !!v;
      if (!v) return;
      town.scale.x = v.flip ? -1 : 1;
      town.position.x = v.flip ? 20 * tile : 0;
      trim.visible = true;
      const at = v.flip ? 20 * tile - v.x : v.x;
      for (const block of blocks)
        block.mesh.visible = Math.hypot(block.x - at, block.z - v.z) < [86, 66, 55, 44, 36][tier];
      mill.rotation.z = 0.53 + (v.stage >= 3 ? t * 0.67 : 0);
      bell.rotation.z = v.stage >= 6 ? 0.58 * Math.sin(t * 4) : 0;
      fountain.visible = v.stage >= 9;
      if(fountain.visible){
        const rise=clamp((2.48-v.reveal)/1.44,0,1);
        stream.count=tier>=2?32:64;
        for(let i=0;i<stream.count;i++){
          const a=i%8*pi/4,u=(Math.floor(i/8)*8/stream.count+t*1.32+.19*(i%8))%1;
          const y=1.7+rise*5.8*u*(1-u)-1.05*u*u;
          arc.makeRotationY(-a).multiply(tilt.makeRotationZ(-Math.atan2(1.36,5.8*rise*(1-2*u)-2.1*u)));
          stream.setMatrixAt(i,arc.setPosition(1.38*u*Math.cos(a),y,1.38*u*Math.sin(a)));
        }
        stream.instanceMatrix.needsUpdate=true;
      }
      for (const mesh of bridges) {
        const n = mesh.userData.stage;
        mesh.visible = v.stage >= n;
        mesh.position.y = v.stage === n ? -2.1 * clamp((v.reveal - 0.45) / 1.62, 0, 1) : 0;
      }
    },
  };
}

function terrace(scene: T.Scene, stone: T.Texture, paint: T.Texture) {
  const group = new T.Group(),
    b = new Day(),
    floor = new Day(false),
    rand = rng(125);
  for (let i = 0; i < 10; i++) floor.block(0, -0.74, -4.4 + i * 3.04, 12.8, 1.48, 3.04, cream);
  floor.block(0, -0.74, -14, 12.8, 1.48, 5.1, cream);
  const planks = new Day();
  for (let i = 0; i < 12; i++)
    planks.block(0, -0.13, -6.15 - i * 0.464, 10.8, 0.26, 0.455, i % 2 ? 0xd58d49 : 0xb77141);
  const drawbridge = planks.mesh();
  group.add(drawbridge);
  for (const sign of [-1, 1]) {
    for (let j = -15; j < 25; j += 4) {
      const x = sign * 6.16;
      b.block(x, 0.04, j, 0.44, 0.12, 4, 0xe9be8b);
      b.post(x, 0.64, j, 0.234, 0.35, 1.34, teal, 7);
      b.post(x, 1.36, j, 0.36, 0.37, 0.18, gold, 7);
      b.block(x, 0.84, j + 2, 0.137, 0.16, 4, wood);
      if (j === 13 || j === -11 || j === 5) grove(b, x, j, rand, j !== 5);
    }
    for (let i = 0; i < 9; i++) {
      const x = sign * (i < 6 ? 16 + rand() * 8 : 9 + rand() * 5),
        z = 26 - i * 6;
      house(b, x, z, 3.4 + rand() * 6, i);
      if (i % 2) grove(b, x - sign * 2.8, z, rand, i === 3);
    }
    boat(b, sign * 10, -3, 5.2, teal);
    boat(b, sign * 11, 11, 6, roof);
    b.post(sign * 5, -0.02, -10, 1.05, 1.65, 2.4, 0xe59958);
    b.post(sign * 5, 4, -10, 0.46, 0.68, 6.5, cream);
    b.post(sign * 5, 7.31, -10, 0.81, 0.81, 0.41, gold);
    b.post(sign * 5, 8.62, -10, 0.012, 1.03, 2.36, teal);
  }
  flags(b, 0, 11, 6.47, 11.46);
  flags(b, 0, -11, 8.22, 10);
  for (const r of [3.7, 4.12])
    b.put(new T.TorusGeometry(r, 0.058, 4, 54, pi), 0, 0.016, -5, gold, 0, 0, pi / 2);
  group.add(b.mesh(paint), floor.mesh(stone));
  scene.add(group);
  return { group, drawbridge };
}
function seascape(scene: T.Scene, g: Game) {
  const stone = limestone(),
    paint = villagePaint(),
    sky = weather(scene),
    port = quay(scene, stone, paint),
    arena = terrace(scene, stone, paint);
  const water = sky.water.material.uniforms;
  water.shadeMap.value = port.shadows;
  const jet = new T.InstancedMesh(
    waterDrop(.122),glassWater(),
    32,
  );
  jet.frustumCulled = false;
  scene.add(jet);
  const p = new T.Matrix4(),
    jaw = new T.Vector3();
  const foam = new T.InstancedMesh(
    waterDrop(.071),glassWater(),
    56,
  );
  foam.frustumCulled = false;
  const foamRing=new T.InstancedMesh(new T.RingGeometry(.83,1,24).rotateX(-pi/2),
    new T.MeshBasicMaterial({color:0xd5ffff,transparent:true,opacity:.63,depthWrite:false,side:T.DoubleSide}),8);
  foamRing.frustumCulled=false;
  scene.add(foam,foamRing);
  let mouth: T.Object3D | undefined;
  return {
    dispose() {
      port.shadows.dispose();
      jet.dispose();
      foam.dispose();foamRing.dispose();port.stream.dispose();
    },
    step(t: number, c: T.Camera, tier: number, body: T.Group) {
      const v = g.harbor;
      scene.fog!.color.setHex(0xc6e0e8);
      (scene.fog as T.FogExp2).density = tier > 2 ? 0.019 : 0.015;
      arena.group.visible = !v;

      sky.step(t, c);
      port.step(v, t, tier);
      if (!v) sky.water.position.y = -0.39;
      arena.drawbridge.position.y =
        g.phase === "flee"
          ? -1.6 * clamp((2.9 - g.age) / 1.25, 0, 1)
          : ["gate", "opening", "win", "lost", "door"].includes(g.phase)
            ? 0
            : -1.6;
      foam.visible = g.battle && g.phase !== "question";
      foamRing.visible=foam.visible;
      if (foam.visible) {
        foam.count=tier>=2?24:56;
        for(let i=0;i<8;i++){
          const angle=i*2.4+t*.57,d=(t*.86+i*.19)%1;
          const r=1.05+d*.62;
          foamRing.setMatrixAt(i,p.makeScale(.17+d*.33,1,.19+d*.21).setPosition(
            body.position.x+Math.cos(angle)*r,-.36+.04*Math.sin(angle*3),body.position.z+1+Math.sin(angle)*r*.72));
        }
        foamRing.instanceMatrix.needsUpdate=true;
        for (let i = 0; i < foam.count; i++) {
          const a = i * 2.4 + t * 1.2,
            r = 1.1 + 0.66 * Math.sin(1.8 * t + i * 1.53);
          foam.setMatrixAt(
            i,
            p.makeTranslation(
              body.position.x + Math.cos(a) * r,
              -.44 + (.25+.44*Math.abs(Math.sin(i*7)))*Math.abs(Math.sin(4*t+i)),
              body.position.z + 1 + r * 0.64 * Math.sin(a),
            ),
          );
        }
        foam.instanceMatrix.needsUpdate = true;
      }
      water.signX.value = v?.flip ? -1 : 1;
      water.town.value = v ? 1 : 0;
      jet.visible =
        g.phase === "fight" && g.attack === "fire" && g.beat > 0.36 * g.warn && g.beat < g.warn + 0.17;
      if (jet.visible) {
        mouth ??= body.getObjectByName("Jaw_End");
        (mouth ?? body).getWorldPosition(jaw);
        for (let i = 0; i < 32; i++) {
          const a = ((t * 2 + i / 32) % 1) * clamp((g.beat / g.warn - 0.36) * 1.6, 0, 1);
          jet.setMatrixAt(
            i,
            p.makeTranslation(
              jaw.x + (g.aimX - jaw.x) * a + 0.13 * Math.sin(i * 5),
              jaw.y + (0.45 - jaw.y) * a + 0.12 * Math.sin(i * 2),
              jaw.z + (g.aimZ - jaw.z) * a,
            ),
          );
        }
        jet.instanceMatrix.needsUpdate = true;
      }
    },
  };
}

// Shared pickups, heading and navigation marks follow each chapter's actual grid.
export function harborView(scene: T.Scene, soft: T.Texture, g: Game, art: Art) {
  const land = g.level===8?fairView(scene,soft,g,art):g.level===7?hollowView(scene,soft,g,art):g.level===6?hillView(scene,soft,g,art):g.level===5?passView(scene,soft,g,art):g.level===4?towerView(scene,soft,g,art):g.level === 3 ? canyonView(scene, soft, g, art.rock) : seascape(scene, g);
  const p = new T.Matrix4();
  const group = new T.Group(),
    model = g.level===8?new Fair(false,g.pack):g.level===7?new Hollow(false):new Harbor(false, g.level === 3, g.level===4,g.level>=5,g.level===6);
  const props = model.marks.map((m) => {
    if(g.level>=4 && neighbor(m.kind))return;
    if (!isChest(m.kind) && !"CFHVD".includes(m.kind)) return;
    const obj = token({ ...m, kind: isChest(m.kind) ? "U" : m.kind }, soft);
    group.add(obj);
    if (isChest(m.kind) || "HVC".includes(m.kind)) {
      const dark = new T.Mesh(
        new T.PlaneGeometry(2.7, 2.12),
        new T.MeshBasicMaterial({
          color: 0x261121,
          map: soft,
          transparent: true,
          depthWrite: false,
        }),
      );
      dark.rotation.x = -pi / 2;
      dark.position.y = 0.018;
      obj.add(dark);
    }
    return obj;
  });
  // Compass diamond, gold rim and route studs live in the world.
  const pointer = new T.Group(),
    flare = glow(soft, 0xffba31, 2.4);
  const gem = new T.Mesh(
    new T.OctahedronGeometry(0.34),
    new T.MeshStandardMaterial({
      color: 0xffac27,
      emissive: 0xbd5302,
      metalness: 0.33,
      roughness: 0.28,
    }),
  );
  gem.scale.y = 1.37;
  pointer.add(gem, flare);
  const ring = new T.Mesh(
    new T.RingGeometry(1.12, 1.24, 40),
    new T.MeshBasicMaterial({ color: 0xffdb55, side: T.DoubleSide }),
  );
  ring.rotation.x = -pi / 2;
  group.add(pointer, ring);
  const dots = new T.InstancedMesh(
    new T.OctahedronGeometry(0.116),
    new T.MeshBasicMaterial({ color: 0xffdb55 }),
    30,
  );
  dots.frustumCulled = false;
  group.add(dots);
  scene.add(group);
  // A thread of gold travels out of a solved chest, turns the corner and
  // shows the first stretch of the new route without moving the player.
  let lastHarbor: Harbor | undefined,
    chapterStep = -1,
    hintPath: { x: number; z: number }[] = [];
  const current = new T.InstancedMesh(
    new T.OctahedronGeometry(0.14),
    new T.MeshBasicMaterial({ color: 0xffd35b }),
    28,
  );
  current.frustumCulled = false;
  group.add(current);
  const lights = Array.from({ length: 5 }, () => {
    const light = glow(soft, 0xffc748, 1.7, 3.3);
    group.add(light);
    return light;
  });
  return {
    dispose() {
      current.dispose();
      dots.dispose();
      land.dispose();
    },
    step(t: number, c: T.Camera, tier: number, body: T.Group) {
      const v = g.harbor;
      group.visible = !!v;
      land.step(t, c, tier, body);
      if (!v) return;
      for (let i = 0; i < props.length; i++) {
        const obj = props[i];
        if (!obj) continue;
        const m = v.marks.find(
          (x) =>
            x.index ===
            (v.flip ? model.marks[i].index + 20 - 2 * (model.marks[i].index % 21) : model.marks[i].index),
        )!;
        const distance = Math.hypot(m.x - v.x, m.z - v.z);
        obj.visible = !m.done && distance < (tier >= 2 ? 14 : 23) && (!isChest(m.kind) || v.highlight(m.kind));
        if (!obj.visible) continue;
        obj.position.set(m.x, 0, m.z);
        if (isChest(m.kind) || m.kind === "C") obj.rotation.y = Math.atan2(v.x - m.x, v.z - m.z);
      }
      const mark = v.mission.mark;
      if (v !== lastHarbor || v.stage !== chapterStep) {
        lastHarbor = v;
        chapterStep = v.stage;
        hintPath = [{ x: v.x, z: v.z }, ...v.path(mark)];
      }
      const elapsed = v.clock - v.change;
      current.visible =
        !g.fair && !g.hollow && !!v.stage && !v.foe && !v.reveal && !v.target.length && elapsed < 3.6 && hintPath.length > 1;
      if (current.visible) {
        for (let i = 0; i < 28; i++) {
          const s = clamp(elapsed * 2.1 - i * 0.058, 0, hintPath.length - 1.001);
          const a = Math.floor(s),
            u = s - a,
            r = hintPath[a],
            b = hintPath[a + 1];
          current.setMatrixAt(
            i,
            p
              .makeTranslation(
                r.x + (b.x - r.x) * u,
                0.38 + 0.2 * Math.sin(t * 9 - i * 0.38),
                r.z + (b.z - r.z) * u,
              )
              .scale(new T.Vector3(0.5, 0.5, 0.5)),
          );
        }
        current.instanceMatrix.needsUpdate = true;
      }
      const loot = v.secrets;
      lights.forEach((light, i) => {
        const m = loot[i];
        light.visible = !!m && Math.hypot(v.x - m.x, v.z - m.z) < 13;
        if (light.visible) light.position.set(m.x, 1.18 + 0.15 * Math.sin(t * 4), m.z);
      });
      const icon = document.getElementById("sw-compass");
      if (icon) icon.style.transform = "rotate(" + (v.yaw - heading(v, v.bearing(mark))) + "rad)";
      ring.visible = (!g.fair||g.fair.guided) && (!g.hollow||g.hollow.guided) && !v.foe && !v.device && !v.reveal && v.exitTime === 0;
      // Leave the floor ring on the speaker, but remove the overhead diamond
      // once it could touch the crown in the portrait close-up.
      pointer.visible = ring.visible && !(v.talking && v.close === mark);
      pointer.position.set(mark.x, (mark.kind === "D" ? 3.6 : (v.tower||v.pass)?2.78:2.16) + 0.17 * Math.sin(3 * t), mark.z);
      gem.rotation.y = t * 2;
      ring.position.set(mark.x, 0.052, mark.z);
      let n = 0,
        x = v.x,
        z = v.z;
      for (const pt of v.target) {
        const d = Math.hypot(pt.x - x, pt.z - z);
        for (let i = 0.48; i < d && n < 30; i += 0.83)
          dots.setMatrixAt(n++, p.makeTranslation(x + ((pt.x - x) * i) / d, 0.083, z + ((pt.z - z) * i) / d));
        if (n === 30) break;
        x = pt.x;
        z = pt.z;
      }
      dots.count = n;
      dots.visible = n > 0 && !v.foe;
      if (n) dots.instanceMatrix.needsUpdate = true;
    },
  };
}
