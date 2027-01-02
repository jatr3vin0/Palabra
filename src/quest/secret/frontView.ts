import { districtView } from "./landmarks";
import * as T from "three";
import type { Frontier } from "./front";
import type { Art } from "./load";
import { Batch, glow, rng, pi } from "./valley";
import { sites } from "./city";
import { tile } from "./vault";

export function water(color: number, light: number) {
  const mat = new T.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      base: { value: new T.Color(color) },
      tint: { value: new T.Color(light) },
    },
    vertexShader: `varying vec3 pos; void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
    fragmentShader: `uniform vec3 base,tint;uniform float time;varying vec3 pos;
  void main(){
    vec2 p=pos.xz;
    float a=.55*sin(p.x*.96+p.y*1.53+time)+.24*cos(p.y*3.3-time);
    float r=sin(p.y*9.+a*6.+sin(time+p.x*2.))*cos(p.x*3.+a);
    float v=pow(1.-max(0.,normalize(cameraPosition-pos).y),3.);
    vec3 col=mix(base*.52,base*1.7,clamp(.48+a*.48+v*.4,0.,1.))+tint*(smoothstep(.82,.99,r)*.51+.09*v);
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
  }`,
  });
  const mesh = new T.Mesh(new T.PlaneGeometry(162, 162), mat);
  mesh.rotation.x = -pi / 2;
  mesh.position.set(55, -0.34, 55);
  return mesh;
}
function horizon(sky: number, accent: number, panorama: T.Texture) {
  const mesh = new T.Mesh(
    new T.SphereGeometry(64, 28, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        vista: { value: panorama },
        low: { value: new T.Color(sky) },
        hot: { value: new T.Color(accent) },
      },
      vertexShader: `varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 p;uniform vec3 low,hot;uniform sampler2D vista;
   void main(){vec3 d=normalize(p);float sun=max(dot(d,normalize(vec3(.3,.29,-1.))),0.);
   float u=atan(d.x,-d.z)*.63662+.5;
   float v=clamp(.34+d.y*.94,.02,.985);
   vec3 distant=texture2D(vista,vec2(abs(mod(u+1.,2.)-1.),v)).rgb;
   vec3 col=mix(low,distant*(.44+low*.82),.42+.54*smoothstep(-.03,.14,d.y));
   col=mix(col,low*.42,smoothstep(.56,.94,d.y));
   col+=hot*pow(sun,23.)*.34;
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
   }`,
    }),
  );
  mesh.renderOrder = -3;
  return mesh;
}
const brass = 0xd99940,
  wood = 0x82422c,
  shade = 0x39283a;
const ring = (r: number, d: number, n = 16) => new T.TorusGeometry(r, d, 5, n);
export function frontierView(
  v: Frontier,
  art: Art,
  soft: T.Texture,
  group: T.Group,
) {
  const cfg = v.region,
    { land, stone, light } = cfg,
    r = rng(700 + v.n),
    waterway = v.place
      ? v.n === 15
      : land === "marsh" || land === "garden" || land === "cave";
  const sea = water(cfg.lake, light),
    sky = horizon(cfg.sky, light, art.night);
  group.add(sea, sky);
  const lamps: T.Sprite[] = [],
    borders = new Batch(),
    layers: { mesh: T.Mesh; x: number; z: number }[] = [];
  const flare = (
    x: number,
    y: number,
    z: number,
    size: number,
    tint = light,
  ) => {
    const glowball = glow(soft, tint, size, size, 0.8);
    glowball.position.set(x, y, z);
    lamps.push(glowball);
    group.add(glowball);
  };
  const foliage = (b: Batch, x: number, z: number, h: number) => {
    b.post(x, h * 0.42 - 0.27, z, 0.15, 0.43, h, 0x56363a, 7);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094 + r(),
        x1 = x + Math.cos(a) * 0.91,
        z1 = z + Math.sin(a) * 0.91;
      b.put(
        new T.DodecahedronGeometry(1.22 + r() * 0.64).scale(1.17, 0.77, 1.05),
        x1,
        h - r() * 1.1,
        z1,
        [0x276952, 0x488362, 0x719350][i],
        0,
        a,
      );
      if (land === "marsh" || land === "garden")
        for (let j = 0; j < 3; j++)
          b.post(
            x1 + 0.66 * Math.sin(j * 2),
            h - 1.76,
            z1 + 0.78 * Math.cos(j * 2),
            0.075,
            0.025,
            1.7 + r() * 1.3,
            0x487250,
            3,
          );
    }
  };
  // Static pieces share geometry buffers in small blocks. Turn off whole blocks at a distance.
  for (let j = 0; j < 25; j += 5)
    for (let i = 0; i < 25; i += 5) {
      const b = new Batch(),
        rock = new Batch(),
        boards = new Batch();
      for (let y = j; y < j + 5; y++)
        for (let x = i; x < i + 5; x++) {
          const X = x * tile,
            Z = y * tile;
          const shortcut = (x: number, z: number) =>
            v.cuts.some((c) => c.x === x && c.z === z);
          if (shortcut(x, y)) continue;
          if (v.map[y][x] !== "#") {
            const deck =
              waterway || land === "mine" || (!!v.place && v.n === 13);
            if (deck) {
              boards.block(
                X,
                -0.125,
                Z,
                tile - 0.012,
                0.25,
                tile - 0.012,
                r() > 0.52 ? 0xaf9f93 : 0xcdb59d,
                0,
                0,
                false,
              );
            } else {
              rock.block(
                X,
                -0.22,
                Z,
                tile - 0.018,
                0.44,
                tile - 0.018,
                v.place && v.n === 17
                  ? 0xe1faff
                  : v.place && v.n === 6
                    ? 0xfff0c9
                    : v.quiet
                      ? 0xffecae
                      : 0xc5bac0,
                0,
                0,
                false,
              );
              if ((x + y) % 4 === 0)
                b.block(
                  X,
                  0.008,
                  Z,
                  0.36,
                  0.014,
                  0.36,
                  brass,
                  0,
                  pi / 4,
                  false,
                );
            }
            for (const [dx, dz] of [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ])
              if (
                v.map[y + dz]?.[x + dx] === "#" &&
                !shortcut(x + dx, y + dz)
              ) {
                const ex = X + dx * 2.12,
                  ez = Z + dz * 2.12;
                if (deck) {
                  b.post(ex, 0.32, ez, 0.13, 0.18, 1.6, wood, 6);
                  b.post(ex, 0.95, ez, 0.18, 0.18, 0.13, brass, 6, false);
                  b.block(
                    ex,
                    0.46,
                    ez,
                    dx ? 0.12 : tile,
                    0.14,
                    dx ? tile : 0.12,
                    0x6a3e2c,
                  );
                } else
                  b.block(
                    ex,
                    0.1,
                    ez,
                    dx ? 0.24 : tile,
                    0.24,
                    dx ? tile : 0.24,
                    stone,
                  );
                if (r() < 0.16) {
                  b.post(ex, 1.33, ez, 0.058, 0.095, 2.76, wood, 5);
                  b.post(ex, 2.78, ez, 0.15, 0.24, 0.41, light, 6, false);
                  b.post(ex, 3.11, ez, 0, 0.36, 0.28, brass, 6);
                  flare(ex, 2.8, ez, 2.5);
                }
              }
            continue;
          }
          if (v.place && [6, 7, 15, 17].includes(v.n)) {
            if (
              ![
                v.floor(X + tile, Z),
                v.floor(X - tile, Z),
                v.floor(X, Z + tile),
                v.floor(X, Z - tile),
              ].some(Boolean)
            )
              continue;
            if (
              v.n === 17 ||
              (v.n === 15 && x > 6 && x < 18 && y > 7 && y < 17)
            ) {
              if (v.n === 17 && r() < 0.22)
                b.put(
                  new T.ConeGeometry(2.18, 6 + r() * 9, 6),
                  X,
                  -1,
                  Z,
                  0x94b1c8,
                );
              continue;
            }
            if (v.n === 6) {
              if (r() < 0.63) foliage(b, X, Z, 3 + r() * 3);
              continue;
            }
            if (v.n === 7 && x > 8 && x < 16 && y < 21) continue;
          }
          if (v.place && v.n === 15) {
            if (r() < 0.41)
              b.put(
                new T.OctahedronGeometry(0.88).scale(1, 4, 1),
                X,
                0.99,
                Z,
                0x478ddd,
                r() - 0.5,
                0,
                0,
                false,
              );
            rock.put(
              new T.DodecahedronGeometry(2.55).scale(1, 1.85, 1),
              X,
              1.75,
              Z,
              stone,
            );
            continue;
          }
          const h = 2 + r() * 5;
          if (
            !v.floor(X + tile, Z) &&
            !v.floor(X - tile, Z) &&
            !v.floor(X, Z - tile) &&
            !v.floor(X, Z + tile)
          )
            continue;
          if (
            land === "hall" ||
            land === "town" ||
            land === "court" ||
            land === "wall" ||
            v.quiet
          ) {
            const H = land === "wall" ? 7.6 : 4.2 + h * 0.55;
            rock.block(
              X,
              H * 0.5 - 0.2,
              Z,
              4.4,
              H,
              4.4,
              v.quiet ? 0xffe8ac : stone,
              0,
              0,
              false,
            );
            b.block(X, H - 0.32, Z, 4.51, 0.29, 4.51, brass);
            b.put(
              new T.CylinderGeometry(
                land === "town" ? 0.07 : 2.4,
                3.21,
                2.12,
                4,
              ),
              X,
              H + 0.76,
              Z,
              land === "town" ? 0x99412e : stone,
              0,
              pi / 4,
            );
            b.block(X, H - 0.86, Z, 4.5, 0.16, 4.5, 0x9c714d);
            if (land === "town" || v.quiet) {
              for (const d of [-1, 1]) {
                b.block(X, 2.82, Z + d * 2.37, 2.65, 0.24, 0.53, wood);
                b.block(
                  X,
                  2.1,
                  Z + d * 2.28,
                  1.03,
                  1.3,
                  0.12,
                  v.quiet ? 0x257aac : 0xa72341,
                );
                b.block(
                  X,
                  2.12,
                  Z + d * 2.36,
                  0.36,
                  0.36,
                  0.052,
                  brass,
                  pi / 4,
                );
              }
            }
            for (const a of [-1, 1])
              for (const d of [-1, 1]) {
                b.block(X + a * 1.91, 2.5, Z + d * 2.23, 0.21, 4.8, 0.17, wood);
                if (r() < 0.51)
                  b.block(
                    X + a * 0.86,
                    3.4,
                    Z + d * 2.21,
                    0.65,
                    1.11,
                    0.1,
                    light,
                    0,
                    0,
                    false,
                  );
              }
          } else if (waterway && land !== "cave") {
            if (r() < 0.39) foliage(b, X, Z, h + 1.35);
            else {
              for (let i = 0; i < 6; i++) {
                const x = X + (r() - 0.5) * 3,
                  z = Z + (r() - 0.5) * 3;
                b.put(
                  new T.ConeGeometry(0.092, 0.8 + r() * 1.47, 4),
                  x,
                  0.24,
                  z,
                  0x93b74e,
                  (r() - 0.5) * 0.93,
                );
              }
              b.post(X, -0.285, Z, 0.61, 0.52, 0.054, 0x768c3b, 8, false);
              if (r() > 0.6)
                b.put(new T.OctahedronGeometry(0.22), X, -0.08, Z, 0xffcbdc);
            }
          } else {
            const high = land === "mine" || land === "cave" ? h + 4 : h;
            rock.put(
              new T.DodecahedronGeometry(1).scale(2.6, high * 0.68, 2.64),
              X,
              high * 0.29 - 0.4,
              Z,
              stone,
              0.13 * r(),
              r() * 0.66,
              0,
              false,
            );
            if (r() > 0.36)
              rock.put(
                new T.DodecahedronGeometry(1.5).scale(1, 1.8, 1),
                X + 1.1,
                1.07,
                Z + 0.39,
                stone,
                0.25,
                r(),
                0,
                false,
              );
            if (land === "peak")
              b.post(
                X,
                high * 0.98 - 0.4,
                Z,
                0.09,
                1.49,
                high * 0.16,
                0xcce2df,
                6,
                false,
              );
            if (
              land === "mine" ||
              land === "cave" ||
              land === "rift" ||
              land === "lava"
            ) {
              if (r() < 0.36)
                for (let i = -1; i < 2; i++)
                  b.put(
                    new T.OctahedronGeometry(0.48).scale(0.88, 2.7, 1),
                    X + 1.15 + i * 0.33,
                    1.5,
                    Z + 1.15,
                    light,
                    i * 0.61,
                    0,
                    0,
                    false,
                  );
            }
          }
        }
      for (const mesh of [
        b.mesh(),
        rock.mesh(art.stones),
        boards.mesh(art.earth),
      ]) {
        if (!mesh.geometry.attributes.position.count) continue;
        if (mesh.material.map) {
          if (mesh.material.map === art.earth)
            art.earth.colorSpace = T.SRGBColorSpace;
          mesh.material.onBeforeCompile = (shader) => {
            shader.uniforms.tint = { value: new T.Color(light) };
            shader.uniforms.sky = { value: new T.Color(cfg.sky) };
            shader.vertexShader =
              "varying vec3 groundPos;\n" +
              shader.vertexShader.replace(
                "#include <begin_vertex>",
                "#include <begin_vertex>\n groundPos=position;",
              );
            shader.fragmentShader =
              "varying vec3 groundPos;uniform vec3 tint,sky;\n" +
              shader.fragmentShader.replace(
                "#include <opaque_fragment>",
                `
        vec3 view=normalize(cameraPosition-groundPos);
        float dust=sin(groundPos.z*.84+sin(groundPos.x*.83))*cos(groundPos.x*.57);
        float edge=length(mod(groundPos.xz+2.275,4.55)-2.275);
        float wet=pow(max(dot(view,normalize(vec3(-.26,.29,.84))),0.),14.);
        outgoingLight=outgoingLight*(vec3(.45)+sky*.67+dust*.11+.16*edge)+tint*wet*.22+sky*.04;
        #include <opaque_fragment>
       `,
              );
          };
        }
        group.add(mesh);
        layers.push({ mesh, x: (i + 2) * tile, z: (j + 2) * tile });
      }
    }
  const cuts = v.cuts.map(({ x, z }) => {
    const stonework = new Batch(),
      bridge = new Batch();
    stonework.block(0, 1.65, 0, 4.48, 3.64, 4.48, stone, 0, 0, false);
    bridge.block(0, -0.15, 0, tile, 0.3, tile, 0xcbb187, 0, 0, false);
    const block = stonework.mesh(art.rock),
      path = bridge.mesh(art.stones);
    block.position.set(x * tile, 0, z * tile);
    path.position.copy(block.position);
    group.add(block, path);
    return { block, path, x, z };
  });
  const end = v.exit;
  for (const side of [-1, 1]) {
    borders.post(end.x + side * 2.6, 3.6, end.z, 0.7, 0.94, 7.65, stone, 8);
    for (const y of [0.37, 5.2, 7.3])
      borders.post(end.x + side * 2.6, y, end.z, 0.94, 0.96, 0.26, brass, 8);
    borders.post(end.x + side * 2.6, 8.3, end.z, 0, 1.2, 1.92, light, 8, false);
  }
  borders.block(end.x, 5.21, end.z, 6.8, 0.71, 1.15, stone);
  if (v.n === 7) {
    borders.block(end.x, 7.65, end.z, 0.42, 5, 1, wood);
    borders.block(end.x, 8.7, end.z, 3.14, 0.44, 1, wood);
  } else borders.put(ring(1.14, 0.13), end.x, 6.6, end.z, brass);
  if (
    (land === "hall" && !(v.place && v.n === 9)) ||
    land === "cave" ||
    land === "mine" ||
    (v.place && v.n === 13)
  ) {
    borders.block(55, 10, 55, 134, 0.34, 134, stone);
    for (let i = 0; i < 12; i++)
      borders.block(i * 10, 8.6, 55, 0.39, 0.5, 115, wood);
  }
  group.add(borders.mesh());
  const district = v.place ? districtView(v, group, soft) : undefined;
  const devices = (district ? [] : v.marks)
    .filter((m) => sites[m.kind] && m.kind !== "D")
    .map((m) => {
      const b = new Batch(),
        part = new Batch(),
        k = m.kind,
        idx = "abc".indexOf(k);
      const metal = idx >= 0 ? 0xffbf63 : 0xc18747;
      b.post(0, 0.12, 0, 0.79, 0.89, 0.24, stone);
      b.post(0, 0.46, 0, 0.41, 0.68, 0.58, wood);
      b.post(0, 0.77, 0, 0.76, 0.71, 0.12, metal);
      if (v.marsh && k === "b") {
        for (let i = 0; i < 10; i++)
          part.block(0, 0, 0, 0.12, 2.68, 0.24, wood, (pi * i) / 10);
        part.put(ring(1.27, 0.14), 0, 0, 0, metal);
        for (let i = 0; i < 10; i++)
          part.block(
            Math.cos((pi * i) / 5) * 1.3,
            Math.sin((pi * i) / 5) * 1.3,
            0,
            0.21,
            0.16,
            0.85,
            wood,
            (pi * i) / 5,
          );
      } else if (v.marsh && k === "g") {
        part.post(0, 0, 0, 0.52, 0.52, 1.13, wood, 12);
        for (const a of [-0.45, 0.35])
          part.post(0, a, 0, 0.56, 0.56, 0.12, metal);
      } else if (v.marsh && k === "a") {
        for (let j = -1; j <= 1; j++)
          part.put(
            new T.CylinderGeometry(0.032, 0.061, 1.62, 5),
            j * 0.23,
            0,
            0,
            0xbed641,
            j * 0.39,
          );
        part.put(
          new T.OctahedronGeometry(0.17),
          0,
          0.72,
          0,
          light,
          0,
          0,
          0,
          false,
        );
      } else if (
        k === "g" ||
        k === "h" ||
        k === "w" ||
        k === "q" ||
        k === "p"
      ) {
        part.post(0, -0.23, 0, 0.65, 0.32, 0.39, brass);
        part.put(
          new T.OctahedronGeometry(0.28).scale(1, 1.82, 1),
          0,
          0.19,
          0,
          light,
          0,
          0,
          0,
          false,
        );
        flare(m.x, 1.7, m.z, 2.9);
      } else if (k === "r") {
        part.post(0, 0, 0, 0.27, 0.61, 0.78, brass);
        part.post(0, -0.42, 0, 0.69, 0.69, 0.13, metal);
        part.post(0, -0.57, 0, 0.11, 0.14, 0.16, shade);
      } else if (k === "f" || idx >= 0) {
        for (let i = -1; i <= 1; i += 2)
          b.post(i * 0.89, 1.1, 0, 0.114, 0.18, 2.26, stone, 6);
        part.put(ring(0.84, 0.11), 0, 0, 0, metal);
        part.put(ring(0.61, 0.044, 4), 0, 0, 0, light, 0, 0, 0, false);
        part.block(0, 0.57, 0, 0.13, 0.7, 0.14, metal);
        part.put(
          new T.OctahedronGeometry(0.21),
          0,
          0,
          0,
          light,
          0,
          0,
          0,
          false,
        );
      } else {
        part.put(ring(0.39, 0.095, 8), 0, 0.14, 0, metal);
        part.block(0, -0.28, 0, 0.17, 0.61, 0.17, brass);
        part.block(0.14, -0.54, 0, 0.3, 0.12, 0.15, light, 0, 0, false);
      }
      const stand = b.mesh(),
        wheel = part.mesh(),
        aura = glow(soft, light, 2.1);
      stand.position.set(m.x, 0, m.z);
      wheel.position.set(m.x, v.marsh && k === "b" ? 1.74 : 1.51, m.z);
      aura.position.copy(wheel.position);
      group.add(stand, wheel, aura);
      return { m, k, idx, stand, wheel, aura };
    });
  const gates = v.trip.assigned.map((_, i) => {
    const lamp = glow(soft, light, 1.54);
    lamp.position.set(
      end.x + (i - (v.trip.assigned.length - 1) / 2) * 1.3,
      5.38,
      end.z + 0.77,
    );
    group.add(lamp);
    return lamp;
  });
  return (t: number, tier: number) => {
    const dist = tier >= 3 ? 17 : tier > 0 ? 29 : 42;
    district?.(t, tier);
    sky.position.set(v.x, 0, v.z);
    sea.material.uniforms.time.value = t;
    sea.position.y =
      v.place && v.n === 17
        ? -11
        : v.place && v.n === 15
          ? -7
          : v.marsh && v.water.causeway
            ? -0.85
            : -0.34;
    for (const { x, z, path, block } of cuts) {
      const open = v.map[z][x] !== "#",
        near = Math.hypot(v.x - x * tile, v.z - z * tile) < dist;
      block.visible = near && !open;
      path.visible = near && open;
    }
    for (const obj of layers)
      obj.mesh.visible = Math.hypot(obj.x - v.x, obj.z - v.z) < dist + 14;
    for (const o of lamps)
      o.visible =
        Math.hypot(o.position.x - v.x, o.position.z - v.z) < dist * 0.62;
    for (const [i, lamp] of gates.entries())
      lamp.visible =
        v.trip.done.includes(v.trip.assigned[i]) && !(v.trip.replay && !i);
    for (const { m, k, idx, stand, wheel, aura } of devices) {
      const near = Math.hypot(m.x - v.x, m.z - v.z) < dist;
      stand.visible = wheel.visible = aura.visible = near;
      if (!near) continue;
      const gate = v.trip.assigned[idx],
        open =
          k === "f"
            ? v.done
            : idx >= 0
              ? v.trip.discovered.includes(gate)
              : !!v.flags[k];
      const yaw = Math.atan2(v.x - m.x, v.z - m.z);
      wheel.rotation.y = stand.rotation.y = yaw;
      wheel.rotation.z =
        v.marsh && k === "b"
          ? v.water.mill
            ? t
            : 0
          : open
            ? t * 0.73
            : -(v.flags["step" + k] || 0) * pi * 0.5;
      if ("de".includes(k) && v.flags[k]) wheel.visible = false;
      if (v.marsh && k === "g") {
        wheel.position.y = v.water.full ? 1.29 : 1.48;
        wheel.visible = v.water.barrel === "jetty";
        aura.position.copy(wheel.position);
      }
      aura.visible =
        wheel.visible && Math.hypot(v.x - m.x, v.z - m.z) < dist * 0.74;
      aura.material.color.setHex(
        v.trip.done.includes(gate) ? 0x83ff67 : open ? 0x69fdff : light,
      );
      aura.material.opacity =
        (open ? 0.93 : 0.39) + 0.12 * Math.sin(t * 3 + m.x);
      aura.scale.setScalar(open ? 3.6 : 1.74);
    }
  };
}
