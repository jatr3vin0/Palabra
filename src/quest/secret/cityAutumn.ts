// The last evening of the harvest. Place foliage on real branches and let the
// same crowns pattern the street below. All foliage shares one cutout sheet.
import * as T from "three";
import { Batch, glow, painted, pi, rng, tau } from "./valley";
import type { City } from "./city";
import { tile } from "./vault";

export function harvestSky() {
  const tex = painted(1024, (c, n) => {
    const rand = rng(908),
      grad = c.createLinearGradient(0, 0, 0, n);
    for (const [y, col] of [
      [0, "#122654"],
      [0.24, "#2266c8"],
      [0.33, "#52b6f1"],
      [0.394, "#93dafa"],
      [0.45, "#ffe4af"],
      [0.5, "#ff884a"],
      [1, "#793653"],
    ] as const)
      grad.addColorStop(y, col);
    c.fillStyle = grad;
    c.fillRect(0, 0, n, n);
    // Sunlit cumulus. Wrap each crown at the meridian.
    for (let j = 0; j < 56; j++) {
      const x = rand() * n,
        y = 330 + rand() * 137,
        w = 10 + rand() * 55;
      for (const shift of [-n, 0, n]) {
        if (x + shift < -98 || x + shift > n + 98) continue;
        c.save();
        c.translate(x + shift, y);
        c.scale(1, 1.55);
        const g = c.createLinearGradient(0, -w * 0.65, 0, w * 0.14);
        g.addColorStop(0, "#fffbe8");
        g.addColorStop(0.35, "#fff1ce");
        g.addColorStop(0.79, "#ffb49e");
        g.addColorStop(1, "#9577af16");
        c.fillStyle = g;
        for (let i = 0; i < 13; i++) {
          const u = i / 6 - 1,
            r = w * (0.17 + 0.17 * Math.sin(i * 2.18 + j) ** 2);
          c.beginPath();
          c.ellipse(
            u * w * 0.79,
            -w * (1 - u * u) * 0.26,
            r,
            r * 0.91,
            0,
            0,
            tau,
          );
          c.fill();
        }
        c.restore();
      }
    }
    const sx = 768,
      sy = 438,
      halo = c.createRadialGradient(sx, sy, 1, sx, sy, 111);
    halo.addColorStop(0, "#fffced");
    halo.addColorStop(0.18, "#fff29cf9");
    halo.addColorStop(0.48, "#ffbe55ad");
    halo.addColorStop(1, "#ff8d2800");
    c.fillStyle = halo;
    c.fillRect(0, 0, n, n);
    c.beginPath();
    c.ellipse(sx, sy, 9.6, 19, 0, 0, tau);
    c.fillStyle = "#ffffef";
    c.fill();
    for (let k = 0; k < 3; k++) {
      c.fillStyle = ["#d78488a1", "#935a88ac", "#745178"][k];
      c.beginPath();
      c.moveTo(0, n);
      for (let x = 0; x <= n; x += 2)
        c.lineTo(
          x,
          481 +
            k * 13 +
            16 * Math.sin(x * 0.037 + k) +
            3 * Math.cos(x * 0.23 + k) +
            rand() * 4,
        );
      c.lineTo(n, n);
      c.fill();
    }
    // A second tier of spires hides the far draw limit from the high walk.
    for (let i = 0; i < 113; i++) {
      const x = i * 9.2,
        h = 6 + rand() * 26,
        y = 526 - h;
      c.fillStyle = i % 2 ? "#8c5677" : "#794965";
      c.fillRect(x - 5, y, 11, 80);
      c.beginPath();
      c.moveTo(x - 7, y + 1);
      c.lineTo(x, y - rand() * 27);
      c.lineTo(x + 7, y + 1);
      c.fill();
      c.fillStyle = "#ffc088";
      for (let j = 0; j < 3; j++)
        if (rand() > 0.44) c.fillRect(x - 4 + j * 3, y + 3, 1, 4);
    }
  });
  const sky = new T.Mesh(
    new T.SphereGeometry(63, 48, 24),
    new T.MeshBasicMaterial({
      map: tex,
      side: T.BackSide,
      depthWrite: false,
      fog: false,
    }),
  );
  sky.renderOrder = -5;
  return sky;
}
function leaves() {
  return painted(512, (c, n) => {
    const rand = rng(1701);
    // Each quadrant has its own silhouette, underpainting, half-light and sun edge.
    for (let k = 0; k < 4; k++) {
      c.save();
      c.translate(
        (((k % 2) + 0.5) * n) / 2,
        ((Math.floor(k / 2) + 0.5) * n) / 2,
      );
      const colors = [
        ["#652436", "#ab2f25", "#ea511d", "#ff912e", "#ffdc67", "#fff09d"],
        ["#7e302d", "#ba4519", "#ec7921", "#ffb935", "#ffe985", "#fff4c0"],
        ["#1a3a4a", "#215457", "#287560", "#75a740", "#d6db5c", "#ffef9d"],
        ["#672244", "#9f2440", "#da3243", "#ff6052", "#ff9c6c", "#ffd795"],
      ][k];
      const clumps = Array.from({ length: 32 }, (_, i) => {
        const a = i * 2.39,
          rad = 85 * Math.sqrt(rand());
        return [Math.sin(a) * rad, Math.cos(a) * rad * 0.88, 19 + rand() * 17];
      }).sort((a, b) => b[1] - a[1]);
      for (const [x, y, r] of clumps) {
        const l = Math.max(
          0,
          Math.min(2, Math.round(1 - y / 45 + rand() - 0.5)),
        );
        c.fillStyle = colors[l];
        c.beginPath();
        c.ellipse(x, y, r * 0.84, r * 0.72, 0, 0, tau);
        c.fill();
        for (let j = 0; j < 94; j++) {
          const a = j * 2.39,
            rad = r * Math.sqrt(rand()),
            dx = rad * Math.sin(a),
            dy = rad * Math.cos(a);
          const f = Math.min(
            5,
            Math.max(0, Math.floor(l + 0.72 - (dy / r) * 1.35 + rand() * 1.2)),
          );
          c.fillStyle = colors[f];
          c.beginPath();
          c.ellipse(
            x + dx,
            y + dy,
            2 + rand() * 4.3,
            1.4 + rand() * 2.3,
            a * 0.82,
            0,
            tau,
          );
          c.fill();
        }
      }
      // Sunlit flowers are part of the ground foliage, even on light mode.
      if (k === 2)
        for (let j = 0; j < 31; j++) {
          const a = j * 2.4,
            r = Math.sqrt(rand()) * 74;
          const x = Math.cos(a) * r,
            y = Math.sin(a) * r * 0.66;
          c.fillStyle = j % 3 ? "#fff9c8" : "#ff976c";
          for (let petal = 0; petal < 5; petal++) {
            const t = (petal * tau) / 5;
            c.beginPath();
            c.ellipse(
              x + Math.sin(t) * 5,
              y + Math.cos(t) * 5,
              3,
              5,
              -t,
              0,
              tau,
            );
            c.fill();
          }
          c.fillStyle = "#ffae11";
          c.fillRect(x - 3, y - 3, 6, 6);
        }
      c.restore();
    }
  });
}
// Between the walkable cell centers. Never put a trunk on a route or a trigger.
import { orchards } from "./cityTrees";
function spray(
  batch: Batch,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  angle: number,
  roll: number,
  k: number,
  light: number,
  pitch = 0,
) {
  const i = batch.uv.length;
  batch.put(
    new T.PlaneGeometry(w, h),
    x,
    y,
    z,
    light,
    roll,
    angle,
    pitch,
    false,
  );
  const u = (k % 2) * 0.5 + 0.007,
    v = k < 2 ? 0.507 : 0.007;
  batch.uv.splice(i, 8, u, v + 0.486, u + 0.486, v + 0.486, u, v, u + 0.486, v);
}
export function autumn(v: City, group: T.Group) {
  const rand = rng(902),
    atlas = leaves(),
    leafy = new Batch(),
    bark = new Batch(),
    extra = new Batch(),
    drift = new Batch();
  const shadow = painted(1024, (ctx, n) => {
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, n, n);
    ctx.scale(n / 112, n / 112);
    ctx.translate(6, 6);
    function spot(x: number, z: number, size: number, color: string) {
      const grad = ctx.createRadialGradient(x, z, 0, x, z, size);
      grad.addColorStop(0, color);
      grad.addColorStop(1, "#17233b00");
      ctx.fillStyle = grad;
      ctx.fillRect(x - size, z - size, 2 * size, 2 * size);
    }
    for (let j = 0; j < v.map.length; j++)
      for (let i = 0; i < v.width; i++) {
        const x = i * tile,
          z = j * tile;
        if (v.floor(x, z)) continue;
        ctx.fillStyle = "#334670ae";
        ctx.fillRect(x - 2.5, z - 2.14, 7.3, 8.2);
        spot(x, z, 5.1, "#132440ff");
      }
    for (const [x, z, h] of orchards) {
      spot(x, z, 1.5, "#131439ff");
      spot(x + 0.55, z + 2, 5.6, "#1b194dd7");
      for (let j = 0; j < 125; j++) {
        const t = rand() * tau,
          w = Math.sqrt(rand()) * h * 0.7;
        ctx.fillStyle = rand() > 0.2 ? "#201f454a" : "#7d8bc026";
        ctx.beginPath();
        ctx.ellipse(
          x + 0.7 + w * Math.cos(t),
          z + 2.45 + w * Math.sin(t),
          0.13 + rand() * 0.38,
          0.24 + rand() * 0.42,
          t,
          0,
          tau,
        );
        ctx.fill();
      }
    }
    for (const m of v.marks)
      if ("abcdefgprhsuwD".includes(m.kind)) spot(m.x, m.z, 1.9, "#17183fdf");
  });
  shadow.flipY = false;
  for (const [x, z, h, k] of orchards) {
    const skew = (rand() - 0.5) * 0.26;
    // A leaning trunk with a flared foot, a bowed waist and a fork.
    // Leave hidden ends uncapped to pay for the extra rings.
    const trunk = new T.CylinderGeometry(0.18, 0.4, h * 0.7, 8, 3, true);
    const p = trunk.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const t = Math.floor(i / 9);
      const w = [1, 0.95, 0.83, 1.18][t];
      p.setX(i, p.getX(i) * w + [0, 0.03, 0.16 * Math.sin(x), 0][t]);
      p.setZ(i, p.getZ(i) * w + 0.12 * Math.sin((t * pi) / 3) * Math.cos(z));
    }
    trunk.computeVertexNormals();
    bark.put(trunk, x, h * 0.35, z, 0x9d5440, skew);
    for (let j = 0; j < 7; j++) {
      const a = j * 2.399 + x,
        rad = 1.5 + rand() * 0.7,
        r = Math.sin(a),
        f = Math.cos(a);
      const y = h * (0.8 + rand() * 0.27);
      const base = new T.Vector3(
          x - skew * h * 0.18,
          h * (0.47 + 0.13 * Math.sin(j * 8 + x)),
          z + 0.08 * Math.cos(z),
        ),
        top = new T.Vector3(x + rad * r, y, z + rad * f);
      const d = top.clone().sub(base);
      const branch = new T.CylinderGeometry(
        0.045,
        0.15,
        d.length() + 0.09,
        5,
        2,
        true,
      );
      const joint = branch.attributes.position;
      for (let i = 6; i < 12; i++) {
        joint.setX(i, joint.getX(i) + 0.34 * Math.sin(a));
        joint.setZ(i, joint.getZ(i) + 0.29 * Math.cos(a));
      }
      branch.computeVertexNormals();
      branch.applyQuaternion(
        new T.Quaternion().setFromUnitVectors(
          new T.Vector3(0, 1, 0),
          d.normalize(),
        ),
      );
      const mid = base.lerp(top, 0.5);
      bark.put(branch, mid.x, mid.y, mid.z, 0x9b5235);
      const w = 2.51 + rand() * 1.37;
      for (let s = 0; s < 3; s++)
        spray(
          s === 2 ? extra : leafy,
          top.x,
          top.y,
          top.z,
          w,
          w * 0.82,
          a + s * 1.12,
          rand() - 0.5,
          k,
          s === 0 ? 0xffe2be : 0xffffff,
          s === 2 ? 0.85 : -0.28,
        );
      bark.put(
        new T.CylinderGeometry(0.18, 0.045, 1.16, 5, 1, true),
        x + 0.36 * r,
        0.142,
        z + 0.36 * f,
        0x975341,
        1.21,
        a - pi / 2,
      );
      spray(
        leafy,
        x + 0.51 * r,
        0.23,
        z + 0.51 * f,
        1.51,
        0.93,
        a,
        0.1,
        2,
        0xaccda0,
      );
    }
    for (let i = 0; i < 10; i++)
      spray(
        leafy,
        x + Math.sin(i * 2.4) * 0.96,
        h * (1.04 + 0.12 * Math.sin(i)),
        z + Math.cos(i * 2.4) * 0.96,
        3.6,
        3.25,
        i * 0.82,
        0.2 * i,
        k,
        0xffffff,
        0.54,
      );
    for (let i = 0; i < 42; i++) {
      const a = rand() * tau,
        d = 0.5 + rand() * 4.4;
      drift.put(
        new T.CircleGeometry(0.056 + rand() * 0.089, 5).scale(1, 0.44, 1),
        x + Math.sin(a) * d,
        0.016 + rand() * 0.013,
        z + Math.cos(a) * d,
        [0xffaa32, 0xca4323, 0xffdb67, 0xd45120][i % 4],
        a,
        rand() * tau,
        -pi / 2,
        false,
      );
    }
  }
  // Window boxes and short banks of herbs grow right up against the walls.
  for (let j = 1; j < v.map.length; j++)
    for (let i = 1; i < v.width; i++) {
      const x = i * tile,
        z = j * tile;
      if (v.floor(x, z)) continue;
      for (let n = 0; n < 4; n++) {
        const a = (n * pi) / 2,
          s = Math.sin(a),
          c = Math.cos(a);
        if (!v.floor(x + s * tile, z + c * tile)) continue;
        const side = rand() > 0.5 ? 1 : -1,
          px = x + s * 2.48 + c * 1.45 * side,
          pz = z + c * 2.48 - s * 1.45 * side;
        const high = rand() > 0.6,
          level = high ? 2.69 : 0.28;
        if (high)
          bark.block(
            px - c * side * 0.36,
            2.4,
            pz + s * side * 0.36,
            1.51,
            0.28,
            0.46,
            0x87483b,
            0,
            a,
          );
        for (let t = 0; t < 3; t++)
          spray(
            leafy,
            px - c * t * 0.36 * side,
            level,
            pz + s * t * 0.36 * side,
            1.32,
            0.71 + rand() * 0.33,
            a,
            rand() * 0.54 - 0.27,
            t === 2 && high ? 3 : 2,
            0xf1e4ce,
            0.18,
          );
      }
    }
  // This small repeating woodcut also textures the window boxes.
  const grain = painted(256, (c, n) => {
    c.fillStyle = "#f4ded2";
    c.fillRect(0, 0, n, n);
    const noise = rng(212);
    for (let j = 0; j < 125; j++) {
      const x = noise() * n,
        y = noise() * n,
        length = 16 + noise() * 102;
      c.fillStyle = j % 3 ? "#70383259" : "#ffd98581";
      for (const v of [y, y - n]) {
        c.beginPath();
        c.moveTo(x, v);
        c.quadraticCurveTo(x - 11, v + length * 0.32, x + 4, v + length);
        c.quadraticCurveTo(x + noise() * 10, v + length * 0.56, x, v);
        c.fill();
      }
    }
  });
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  const crowns = leafy.mesh(atlas),
    tips = extra.mesh(atlas),
    wood = bark.mesh(grain),
    fallen = drift.mesh();
  for (const layer of [crowns, tips]) {
    layer.material.alphaTest = 0.49;
    layer.material.side = T.DoubleSide;
    layer.material.onBeforeCompile = (s) => {
      s.uniforms.season = time;
      s.vertexShader =
        "uniform float season;\n" +
        s.vertexShader.replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
        transformed.x+=.08*sin(position.x*.91+position.z*.62+season*1.9)*smoothstep(.35,4.,position.y);`,
        );
    };
  }
  const time = { value: 0 };
  group.add(crowns, tips, wood, fallen);
  const sparks = new T.BufferGeometry(),
    pts: number[] = [],
    tints: number[] = [];
  for (let i = 0; i < 192; i++) {
    pts.push(rand() * 23, rand() * 12, rand() * 23);
    const col = new T.Color([0xffeb9c, 0xff8025, 0xffb73f, 0xff5e27][i % 4]);
    tints.push(col.r, col.g, col.b);
  }
  sparks.setAttribute("position", new T.Float32BufferAttribute(pts, 3));
  sparks.setAttribute("tint", new T.Float32BufferAttribute(tints, 3));
  const airborne = new T.Points(
    sparks,
    new T.ShaderMaterial({
      uniforms: { season: time },
      transparent: true,
      depthWrite: false,
      vertexShader: `uniform float season;attribute vec3 tint;varying vec3 hue;varying float angle;
    void main(){
      float t=season*.72+position.y;angle=t*3.+position.z;
      vec3 p=position+vec3(t*1.55+1.2*sin(t+position.x),-t+.4*sin(5.*t),sin(t*2.));
      p=mod(p-cameraPosition+vec3(11.5,3.,11.5),vec3(23.,12.,23.))-vec3(11.5,3.,11.5);
      gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+p,1.);
      hue=tint*clamp((p.y+cameraPosition.y)*2.,0.,1.);
      gl_PointSize=clamp(78./max(1.,gl_Position.w),2.,27.);
    }`,
      fragmentShader: `varying vec3 hue;varying float angle;
    void main(){vec2 p=gl_PointCoord-.5;float s=sin(angle),c=cos(angle);
      vec2 q=vec2(c*p.x-s*p.y,s*p.x+c*p.y);
      if(abs(q.x)+abs(q.y)*(2.2+sin(angle))>.48||hue.r<.1)discard;
      gl_FragColor=vec4(hue,.9);
      #include <colorspace_fragment>
    }`,
    }),
  );
  airborne.frustumCulled = false;
  group.add(airborne);
  const nearby = [crowns, wood, tips, fallen].map(neighborhood);
  return {
    shadow,
    step(t: number, tier: number) {
      for (const cull of nearby)
        cull(v.x, v.z, tier >= 3 ? 21 : tier >= 2 ? 27 : 49);
      time.value = t;
      tips.visible = tier < 2;
      fallen.visible = tier < 3;
      airborne.visible = !v.below && tier < 4;
      sparks.setDrawRange(0, tier >= 2 ? 44 : 192);
    },
  };
}

// Limit the index list, not the landscape. No extra draw calls, and no mesh
// or material churn when a phone crosses into the lower quality tiers.
function neighborhood(mesh: T.Mesh) {
  const g = mesh.geometry,
    indices = g.index!,
    src = indices.array.slice();
  let lastX = -200,
    lastZ = -200,
    lastRange = -1;
  return (x: number, z: number, range: number) => {
    if (lastRange === range && Math.hypot(x - lastX, z - lastZ) < 6) return;
    lastX = x;
    lastZ = z;
    lastRange = range;
    let count = 0;
    const p = g.attributes.position;
    for (let j = 0; j < src.length; j += 3) {
      const a = src[j],
        dx = p.getX(a) - x,
        dz = p.getZ(a) - z;
      if (dx * dx + dz * dz < range * range) {
        indices.array[count++] = a;
        indices.array[count++] = src[j + 1];
        indices.array[count++] = src[j + 2];
      }
    }
    indices.needsUpdate = true;
    g.setDrawRange(0, count);
  };
}

// A line of festival lamps. Taking the candle lights the route to the hollow
// wall in a wave. The wind in the crack and the candle both lead to that wall.
export function nightWatch(v: City, group: T.Group, soft: T.Texture) {
  const brass = new Batch(),
    glass = new Batch();
  const lights: T.Sprite[] = [];
  const x0 = 11 * tile;
  const lantern = (x: number, y: number, z: number) => {
    brass.post(x, y + 0.56, z, 0.019, 0.019, 0.65, 0x382338, 5);
    for (const d of [-1, 1]) {
      brass.post(
        x,
        y + d * 0.27,
        z,
        d === 1 ? 0.14 : 0.34,
        d === 1 ? 0.34 : 0.14,
        0.17,
        0x76303a,
        8,
      );
      brass.post(x, y + d * 0.2, z, 0.31, 0.31, 0.047, 0xffcf72, 8, false);
    }
    for (let n = 0; n < 6; n++)
      brass.post(
        x + 0.235 * Math.sin((n * tau) / 6),
        y,
        z + 0.235 * Math.cos((n * tau) / 6),
        0.017,
        0.017,
        0.41,
        0x985339,
        5,
      );
    brass.put(
      new T.OctahedronGeometry(0.122).scale(0.55, 1.35, 0.55),
      x,
      y - 0.44,
      z,
      0xffbd50,
    );
    glass.post(x, y, z, 0.237, 0.237, 0.395, 0xffef93, 8, false);
    const l = glow(soft, 0xff9526, 2.6);
    l.position.set(x, y, z);
    group.add(l);
    lights.push(l);
  };
  const route = [17.6, 15.7, 13.7, 11.7, 10.45];
  for (const [i, t] of route.entries()) {
    const z = t * tile,
      w = i === 0 ? 9.3 : i === 4 ? 3.8 : 2.75;
    const h = i === 0 ? 4.5 : 3.86;
    for (const d of [-1, 1]) {
      const y = h + 0.78;
      brass.block(
        x0 + d * w * 0.5,
        y + 0.38,
        z,
        Math.hypot(w, 0.76),
        0.036,
        0.04,
        0x3a222b,
        d * Math.atan2(0.76, w),
      );
      lantern(x0 + d * w * 0.56, h + 0.32, z);
    }
    lantern(x0, h - 0.1, z);
  }
  const casing = brass.mesh(),
    panes = glass.mesh();
  group.add(casing, panes);
  let ignition = v.flags.g ? -10 : -1;
  return (time: number, tier: number) => {
    if (v.flags.g && ignition === -1) ignition = time;
    const active = !!v.flags.g;
    panes.material.color.setHex(active ? 0xffefaa : 0x96667e);
    casing.visible = panes.visible = Math.abs(v.x - x0) < 23 && v.z > 22;
    lights.forEach((l, i) => {
      const dt = time - ignition - 0.3 * Math.floor(i / 3);
      l.visible =
        active &&
        dt >= 0 &&
        Math.hypot(l.position.x - v.x, l.position.z - v.z) <
          (tier >= 2 ? 9 : 19);
      if (!l.visible) return;
      l.material.opacity = 0.81 + 0.06 * Math.sin(time * 6 + i);
      l.scale.setScalar(2.8 + Math.max(0, 1 - dt * 1.65) * 3);
    });
  };
}

// The upper walk is made from painted, end-nailed boards. Reuse a single
// repeat strip rather than modeling thousands of joins.
export function roofBoards() {
  const plank = painted(512, (c, n) => {
    const rand = rng(818);
    for (let i = 0; i < 8; i++) {
      const y = i * 64;
      c.fillStyle = "#381724";
      c.fillRect(0, y, n, 64);
      c.fillStyle = ["#a35b38", "#b57547", "#a96546", "#c88658"][i % 4];
      c.fillRect(0, y + 3, n, 60);
      c.fillStyle = "#ffd99c95";
      c.fillRect(0, y + 3, n, 2);
      for (let j = 0; j < 59; j++) {
        const x = rand() * n,
          a = y + rand() * 48 + 7;
        c.lineWidth = rand() * 2.6;
        c.strokeStyle = j % 2 ? "#46182447" : "#ffd5803a";
        c.beginPath();
        c.moveTo(x, a);
        c.bezierCurveTo(x - 36, a + rand() * 6, x - 48, a - 5, x - 189, a);
        c.stroke();
      }
      for (const x of [24, 488]) {
        c.fillStyle = "#50231f";
        c.beginPath();
        c.arc(x, y + 34, 6, 0, tau);
        c.fill();
        c.fillStyle = "#f9ca89";
        c.fillRect(x - 3, y + 29, 6, 3);
      }
    }
    const shade = c.createLinearGradient(0, 0, n, 0);
    shade.addColorStop(0, "#201939aa");
    shade.addColorStop(0.45, "#33172a11");
    shade.addColorStop(1, "#58202f81");
    c.fillStyle = shade;
    c.fillRect(0, 0, n, n);
    c.fillStyle = "#ffe2a6";
    c.fillRect(54, 0, 3, n);
    c.fillRect(455, 0, 3, n);
  });
  plank.wrapT = T.RepeatWrapping;
  plank.repeat.y = 17;
  const deck = new T.Mesh(
    new T.PlaneGeometry(3.42, 84),
    new T.MeshBasicMaterial({ map: plank }),
  );
  deck.rotation.set(-pi / 2, 0, pi / 2);
  deck.position.set(tile * 2 + 40.6, 9.008, 10 * tile);
  return deck;
}
