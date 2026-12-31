import * as T from "three";
import { Batch, glow, pi, rng } from "./valley";
import { type Vault, tile } from "./vault";
import type { Art } from "./load";

// Rain collecting under the second arch has flooded the gorge. The bright
// water and the hanging gardens share the same floor plan as the walkways.
export function grotto(v: Vault, art: Art, soft: T.Texture, group: T.Group, lights: T.Sprite[]) {
  const cliff = new Batch(),
    timber = new Batch(),
    garden = new Batch(),
    water = new Batch();
  const r = rng(49512),
    half = tile / 2,
    edge = 1.39;
  const sectors: { x: number; z: number; start: number[]; end: number[] }[] = [];
  const indices = () => [cliff.idx.length, timber.idx.length, garden.idx.length];
  const rose = (x: number, y: number, z: number, tint: number, size: number) => {
    const mist = glow(soft, tint, size, size * 1.3, 0.56);
    mist.position.set(x, y, z);
    lights.push(mist);
    group.add(mist);
  };
  for (let j = 0; j < v.map.length; j++)
    for (let i = 0; i < v.width; i++) {
      const x = i * tile,
        z = j * tile;
      if (!v.floor(x, z)) continue;
      const start = indices();
      // The centre deck continues into each open side. Each board gets a
      // different grain origin and the gaps let you see the water below.
      const east = v.floor(x + tile, z),
        west = v.floor(x - tile, z),
        north = v.floor(x, z - tile),
        south = v.floor(x, z + tile);
      const turn = (east || west) && !(north && south);
      const planks = (cx: number, cz: number, w: number, depth: number, angle: number, n: number) => {
        for (let t = 0; t < n; t++) {
          const along = ((t + 0.5) / n - 0.5) * depth;
          timber.block(
            cx + along * Math.sin(angle),
            -0.092 - r() * 0.013,
            cz + along * Math.cos(angle),
            w + 0.06 * r(),
            0.18,
            depth / n - 0.016,
            [0xac7047, 0xb77b4e, 0xa16a48, 0xc08b55][Math.floor(r() * 4)],
            0,
            angle,
            false,
          );
        }
      };
      planks(x, z, edge * 2, edge * 2, turn ? pi / 2 : 0, 8);
      for (let d = 0; d < 4; d++) {
        const a = (d * pi) / 2,
          s = Math.sin(a),
          c = Math.cos(a),
          cx = x - s * half,
          cz = z - c * half;
        const X = (q: number, inset = 0) => cx + c * q + s * inset,
          Z = (q: number, inset = 0) => cz - s * q + c * inset;
        if (v.floor(x - s * tile, z - c * tile)) {
          planks(X(0, (half - edge) / 2), Z(0, (half - edge) / 2), edge * 2, half - edge, a, 3);
          if (d < 2)
            for (const side of [-1, 1]) {
              const tx = X(side * edge),
                tz = Z(side * edge);
              timber.post(tx, 0.09, tz, 0.104, 0.142, 1.46, 0x58351f, 7, false);
              for (const y of [0.47, 0.56, 0.65])
                garden.post(tx, y, tz, 0.12, 0.125, 0.064, 0xd29c5a, 7, false);
              garden.post(tx, 0.83, tz, 0.107, 0.11, 0.034, 0xffc97a, 7, false);
            }
          continue;
        }
        const fall = (i * 3 + j * 5 + d) % 5 === 1 || (j === 11 && i === 6 && d === 2);
        const high = 6.4 + r() * 5;
        cliff.block(
          X(0, -0.58),
          high * 0.5 - 0.38,
          Z(0, -0.58),
          tile + 1.24,
          high + 1,
          0.88,
          0x447583,
          0,
          a,
          false,
        );
        for (let n = -2; n <= 2; n++) {
          const q = n * 0.95 + (r() - 0.5) * 0.19,
            base = fall && Math.abs(n) < 2 ? -0.97 : -0.55 - r() * 0.31;
          const h = high * (0.61 + r() * 0.37),
            span = 0.64 + 0.18 * r();
          cliff.post(
            X(q, base),
            h * 0.5 - 0.38,
            Z(q, base),
            span * 0.78,
            span * 1.13,
            h + 0.2,
            [0x56808b, 0x42748a, 0x49888b, 0x779084][Math.floor(r() * 4)],
            6,
          );
          const y = 2.1 + r() * 2.7;
          cliff.post(X(q, base), y, Z(q, base), span * 1.4, span, 0.97, 0x84a993, 7);
          garden.post(X(q, base), y + 0.5, Z(q, base), span * 1.03, span * 1.45, 0.25, 0x55934d, 7, false);
          // Ivy hangs in irregular lengths from the damp rim.
          if (!fall || Math.abs(n) >= 2) {
            const length = 3 + Math.floor(r() * 8);
            for (let t = 0; t < length; t++) {
              const dx = q + 0.061 * Math.cos(t * 0.86);
              const inset = base + span * 1.4 + 0.022;
              garden.put(
                new T.OctahedronGeometry(0.126, 0).scale(1.22, 1.49, 0.4),
                X(dx, inset),
                y + 0.52 - 0.19 * t,
                Z(dx, inset),
                t % 2 ? 0x76b954 : 0x38815d,
                t % 2 ? 0.52 : -0.52,
                a,
                0,
                false,
              );
            }
          }
        }
        if (fall) {
          // The red vertex channel marks the vertical part of the stream.
          water.put(
            new T.PlaneGeometry(1.55, high + 0.82),
            X(0, 0.22),
            high * 0.5 - 0.41,
            Z(0, 0.22),
            0xff0000,
            0,
            a,
            0,
            false,
          );
          rose(X(0, 0.38), 0.01, Z(0, 0.38), 0xaafff7, 3.1);
          rose(X(0, 0.28), 3.34, Z(0, 0.28), 0x29dbe5, 4.5);
        }
        const q = (r() - 0.5) * 1.52 + (fall ? 1.27 : 0);
        // River boulders, sprays of leaves and light-catching quartz.
        for (let k = 0; k < 4; k++) {
          const along = q + (0.5 - r()) * 1.43;
          cliff.put(
            new T.DodecahedronGeometry(0.32 + r() * 0.32, 0),
            X(along, 0.18),
            -0.18,
            Z(along, 0.18),
            0x447375,
            r(),
            a,
          );
        }
        if ((i + j + d) % 3 === 0 || fall) {
          for (let k = -1; k < 2; k++) {
            const h = k ? 0.55 + r() * 0.45 : 1.21 + r() * 0.63,
              size = k ? 0.105 : 0.177;
            const quartz = new T.CylinderGeometry(size * 0.68, size, h, 5, 2);
            const pos = quartz.getAttribute("position");
            for (let n = 0; n < pos.count; n++) if (pos.getY(n) > h * 0.42) pos.setXYZ(n, 0, h * 0.59, 0);
            garden.put(
              quartz,
              X(q + 0.24 * k, 0.36),
              0.15 + h * 0.34,
              Z(q + 0.24 * k, 0.36),
              k ? 0x47f7da : 0xacfff4,
              k * -0.36,
              a,
              0,
              false,
            );
          }
          rose(X(q, 0.54), 0.75, Z(q, 0.54), 0x02fad5, 2.86);
        } else {
          for (let k = -3; k <= 3; k++)
            garden.put(
              new T.OctahedronGeometry(0.145).scale(0.81, 3.58, 0.5),
              X(q + 0.12 * k, 0.42),
              0.38,
              Z(q + 0.12 * k, 0.42),
              k % 2 ? 0x68ab46 : 0x418550,
              -k * 0.31,
              a,
              0.13,
              false,
            );
        }
        if (r() < 0.43) {
          // Mooring ropes along the two sides of a walkway.
          for (const b of [-1, 1]) {
            const tx = X(b * edge, half - edge),
              tz = Z(b * edge, half - edge);
            timber.post(tx, 0.014, tz, 0.07, 0.086, 1.13, 0x58381e, 6, false);
            garden.put(
              new T.CylinderGeometry(0.027, 0.027, edge + 0.012, 5),
              X(b * edge * 0.5, half - edge),
              0.36,
              Z(b * edge * 0.5, half - edge),
              0xcb995e,
              pi / 2 + 0.167 * b,
              a,
              0,
              false,
            );
          }
        }
      }
      sectors.push({ x, z, start, end: indices() });
    }
  water.put(
    new T.PlaneGeometry(tile * v.width, tile * v.map.length),
    tile * v.width * 0.5,
    -0.31,
    tile * v.map.length * 0.5,
    0,
    0,
    0,
    -pi / 2,
    false,
  );
  const stream = water.mesh(),
    banks = cliff.mesh(art.rock),
    deck = timber.mesh(),
    leaves = garden.mesh();
  group.add(stream, banks, deck, leaves);
  const clock = { value: 0 };
  const material = (mesh: typeof deck, name: string, fragment: string) => {
    mesh.material.customProgramCacheKey = () => name;
    mesh.material.onBeforeCompile = (shader) => {
      shader.uniforms.clock = clock;
      shader.vertexShader =
        "varying vec3 worldPos;varying vec2 grain;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nworldPos=position;grain=uv;",
        );
      shader.fragmentShader =
        "varying vec3 worldPos;varying vec2 grain;uniform float clock;\n" +
        shader.fragmentShader.replace("#include <opaque_fragment>", fragment + "\n#include <opaque_fragment>");
    };
  };
  material(
    stream,
    "spring",
    `
 vec2 uv=worldPos.xz;
 if(vColor.r>.5){
   uv=vec2(uv.x+uv.y,worldPos.y);
   float streaks=sin(uv.x*55.+.72*sin(uv.x*33.)+sin(clock*3.+uv.y*2.));
   float foam=sin(uv.y*5.+clock*11.+sin(uv.x*44.)*6.);
   outgoingLight=mix(vec3(.008,.27,.39),vec3(.5,1.,.94),.52+.22*streaks+.13*foam);
   outgoingLight+=.32*(1.-smoothstep(-.35,.42,uv.y));
 }else{
   float w=sin(uv.x*7.+clock+sin(uv.y*10.-clock))*.5+.5*sin(uv.y*11.+sin(uv.x*9.-clock)+clock);
   float line=smoothstep(.72,.94,w);
   outgoingLight=vec3(.006,.31,.36)+vec3(.04,.24,.21)*w+vec3(.56,.78,.82)*line;
 }`,
  );
  material(
    banks,
    "river-cliff",
    `
 float waterLight=1.-smoothstep(-.44,2.8,worldPos.y);
 outgoingLight*=vec3(.89,1.32,1.48)+waterLight*vec3(.34,1.5,1.22);
 outgoingLight+=waterLight*vec3(.005,.064,.079)*(.72+.28*sin(worldPos.y*13.+sin(dot(worldPos.xz,vec2(4.7)))+clock*2.1));`,
  );
  material(
    deck,
    "planks",
    `
 float fiber=sin(grain.y*65.+sin(grain.x*11.+sin(grain.y*31.))*1.15);
 float small=sin(grain.y*330.+sin(grain.x*18.+grain.y*24.)*2.);
 vec2 lane=abs(mod(worldPos.xz+2.275,4.55)-2.275);
 float sun=.67+.31*sin((worldPos.x+worldPos.z)*1.43)+.18*sin(worldPos.z*2.-worldPos.x*.44);
 outgoingLight*=vec3(1.,.91,.73)*sun*(.92+fiber*.15+small*.06)+vec3(.13,.32,.51);
 outgoingLight+=.037*vec3(.1,1.,1.)*smoothstep(1.01,1.51,min(lane.x,lane.y));
 `,
  );
  const batches = [banks, deck, leaves].map((m) => {
    const ix = m.geometry.getIndex()!;
    ix.setUsage(T.DynamicDrawUsage);
    return { ix, all: ix.array.slice(), mesh: m };
  });
  let last = -1;
  return (time: number, tier: number) => {
    clock.value = time;
    const key = v.index(v.x, v.z) + tier * v.cells;
    if (last === key) return;
    last = key;
    batches.forEach(({ ix, all, mesh }, b) => {
      let count = 0;
      for (const sec of sectors) {
        if (Math.hypot(sec.x - v.x, sec.z - v.z) > (tier >= 2 ? 14.7 : 20)) continue;
        ix.array.set(all.subarray(sec.start[b], sec.end[b]), count);
        count += sec.end[b] - sec.start[b];
      }
      mesh.geometry.setDrawRange(0, count);
      ix.needsUpdate = true;
    });
  };
}
