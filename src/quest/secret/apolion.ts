import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { clamp, pi, glow, tau } from "./valley";
import type { Game } from "./game";
import type { Actor } from "./load";

// A ridged metal inlay through a sequence of cross sections. Each point
// carries the width of the ridge. The two edges catch different lights.
type Row = [x: number, y: number, z: number, width: number];
function relief(rows: Row[], tint: number, depth: number) {
  const p: number[] = [],
    idx: number[] = [],
    colors: number[] = [];
  const n = 8,
    c = new T.Color(tint);
  for (let i = 0; i < rows.length; i++) {
    const [x, y, z, w] = rows[i],
      a = rows[Math.max(i - 1, 0)],
      b = rows[Math.min(i + 1, rows.length - 1)];
    const tangent = new T.Vector3(
      b[0] - a[0],
      b[1] - a[1],
      b[2] - a[2],
    ).normalize();
    const side = new T.Vector3(-tangent.y, tangent.x, 0).normalize();
    const loft = new T.Vector3().crossVectors(tangent, side);
    for (let j = 0; j < n; j++) {
      const k = i * n + j,
        next = i * n + ((j + 1) % n);
      const point = new T.Vector3(x, y, z)
        .addScaledVector(side, w * Math.cos((tau * j) / n))
        .addScaledVector(loft, depth * w * Math.sin((tau * j) / n));
      p.push(...point.toArray());
      const f =
        (j === 2 ? 1.24 : j === 1 || j === 3 ? 0.94 : 0.43) *
        (i === 0 ? 0.52 : 1);
      colors.push(c.r * f, c.g * f, c.b * f);
      if (i) idx.push(k - n, next - n, k, next - n, next, k);
    }
  }
  const geom = new T.BufferGeometry();
  geom.setAttribute("position", new T.Float32BufferAttribute(p, 3));
  geom.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  geom.setIndex(idx);
  geom.computeVertexNormals();
  return geom;
}
export function armLord(
  model: T.Group,
  soft: T.Texture,
  clips: T.AnimationClip[],
  wrath=false,
) {
  // A folded idle reads as a small lizard in portrait. Blend the flying
  // rig's articulated span over ground attacks, leaving the legs free.
  const brass=wrath?0x9b3524:0xf59d2c,gold=wrath?0xff6928:0xffda84,night=wrath?0x2c1323:0x172641,scale=wrath?0x511e31:0x485570;
  const fly = clips.find((c) => c.name === "Fly")!;
  const target = fly.tracks
    .filter((track) => /(Wing|Finger).*quaternion/.test(track.name))
    .map((track) => {
      const bone = model.getObjectByName(track.name.split(".")[0])!;
      const key = (fraction: number) =>
        new T.Quaternion().fromArray(
          track.values,
          4 * Math.round((track.times.length - 1) * fraction),
        );
      return {
        bone,
        low: key(0.073),
        high: key(0.285),
        pose: new T.Quaternion(),
      };
    });
  const head = model.getObjectByName("Head")!;
  const wings = (g: Game) => {
    const spread =
      g.phase === "fight" && (g.attack === "charge" || g.attack === "bomb");
    const strength =
      g.phase === "flee"
        ? 0
        : g.phase === "arrive"
          ? clamp((g.age - 1.75) * 1.94, 0, 0.63)
          : spread
            ? 0.67 *
              (1 -
                clamp(Math.sin(pi * clamp(g.beat / g.warn, 0, 1)) * 1.7, 0, 1))
            : 0.67;
    const t = 0.48 + 0.42 * Math.sin(2.97 * g.time);
    for (const q of target)
      q.bone.quaternion.slerp(q.pose.copy(q.low).slerp(q.high, t), strength);
    head.scale.setScalar(wrath?1.34:1.24);
  };
  const heat = { value: 0 };
  model.traverse((o) => {
    if (!(o instanceof T.SkinnedMesh)) return;
    const m = o.material as T.MeshStandardMaterial;
    m.fog = false;
    m.metalness = 0.32;
    m.roughness = 0.76;
    m.onBeforeCompile = (shader) => {
      shader.uniforms.heat = heat;
      shader.fragmentShader =
        "uniform float heat;\n" +
        shader.fragmentShader.replace(
          "#include <opaque_fragment>",
          `
      float rim=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),2.55);
      float feather=smoothstep(.06,.48,diffuseColor.r-diffuseColor.b);
      vec3 coal=vec3(.035,.071,.21);
      outgoingLight=outgoingLight*vec3(.94,.69,.63)+coal*(1.-feather)*.38;
      outgoingLight+=rim*mix(vec3(.027,.06,.145),vec3(1.,.22,.022),feather);
      outgoingLight+=heat*(rim+.13)*vec3(.45,.066,.005);
      ${wrath?`
        #ifdef USE_MAP
        vec2 row=vMapUv*vec2(175.,154.);
        row.x+=.5*mod(floor(row.y),2.);
        vec2 scales=fract(row)-.5;
        float arc=length(vec2(scales.x,scales.y+.28));
        float edge=1.-smoothstep(.018,.092,abs(arc-.56));
        outgoingLight=outgoingLight*vec3(.92,.47,.52)*(.83+.21*scales.y)+rim*vec3(.24,.033,.006);
        outgoingLight+=edge*(.28+.7*heat)*vec3(.39,.065,.009);
        #endif
      `:""}
      #include <opaque_fragment>
    `,
        );
    };
  });
  const metal = new T.MeshStandardMaterial({
    vertexColors: true,
    metalness: 0.47,
    roughness: 0.32,
    side: T.DoubleSide,
  });
  const lit = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
  });
  function attach(bone: string, bits: T.BufferGeometry[], shine = false) {
    const mesh = new T.Mesh(mergeGeometries(bits), shine ? lit : metal);
    for (const part of bits) part.dispose();
    model.getObjectByName(bone)!.add(mesh);
  }
  const crest: T.BufferGeometry[] = [],
    eyes: T.BufferGeometry[] = [],
    mantle: T.BufferGeometry[] = [];
  // Geometry in rest-pose coordinates relative to Head, centered on the snout.
  const horn: Row[] = [
    [0.077, 0.031, 0.21, 0.012],
    [0.131, 0.069, 0.14, 0.055],
    [0.204, 0.104, 0.046, 0.057],
    [0.29, 0.167, -0.052, 0.046],
    [0.358, 0.27, -0.148, 0.027],
    [0.38, 0.398, -0.23, 0.0006],
  ];
  for (const side of [-1, 1]) {
    function sweep(list: Row[], color: number, depth = 0.72, offset = 0) {
      return relief(
        list.map(([x, y, z, w]) => [side * x - 0.004, y, z + offset, w]),
        color,
        depth,
      );
    }
    if(wrath){
      for(let j=0;j<3;j++){
        const y=.026-j*.07;
        crest.push(sweep([[.105,y,.145,.018],[.209,y+.017,.102,.048],[.32,y+.08,-.04,.025],[.422,y+.118,-.185,.001]],j===0?gold:night));
      }
      eyes.push(sweep([[.055,-.052,.305,.006],[.127,.009,.255,.023],[.216,.065,.211,.001]],0xff2d08));
    }
    crest.push(
      sweep(horn, night, 0.97),
      sweep(
        horn.map(([x, y, z, w]) => [x, y, z + w * 0.91, w * 0.19]),
        gold,
      ),
    );
    crest.push(
      sweep(
        [
          [0.098, -0.015, 0.223, 0.022],
          [0.165, -0.031, 0.155, 0.034],
          [0.245, 0.005, 0.082, 0.021],
          [0.295, 0.064, 0.009, 0.0005],
        ],
        brass,
      ),
    );
    crest.push(
      sweep(
        [
          [0.024, -0.035, 0.324, 0.004],
          [0.069, 0.005, 0.316, 0.019],
          [0.106, 0.037, 0.286, 0.024],
          [0.149, 0.06, 0.23, 0.02],
          [0.197, 0.132, 0.144, 0.002],
        ],
        gold,
      ),
    );
    crest.push(
      sweep(
        [
          [0.064, -0.056, 0.282, 0.001],
          [0.088, -0.037, 0.293, 0.026],
          [0.111, -0.015, 0.267, 0.02],
          [0.136, 0.008, 0.243, 0.001],
        ],
        night,
      ),
    );
    eyes.push(
      sweep(
        [
          [0.063, -0.055, 0.303, 0.001],
          [0.084, -0.042, 0.305, 0.012],
          [0.102, -0.032, 0.296, 0.014],
          [0.125, -0.009, 0.263, 0.0001],
        ],
        0xffbb14,
      ),
    );
    eyes.push(
      sweep(
        [
          [0.074, -0.05, 0.311, 0.001],
          [0.095, -0.035, 0.31, 0.006],
          [0.116, -0.021, 0.284, 0.0002],
        ],
        0xfffbc4,
      ),
    );
    const spark = glow(soft, 0xff7d05, 0.115, 0.09, 0.72);
    spark.position.set(0.089 * side, -0.034, 0.31);
    model.getObjectByName("Head")!.add(spark);
    const shoulder: Row[] = [
      [0.005, -0.144, 0.364, 0.002],
      [0.11, -0.063, 0.367, 0.075],
      [0.205, 0.032, 0.279, 0.072],
      [0.284, 0.108, 0.17, 0.06],
      [0.366, 0.178, 0.06, 0.004],
    ];
    // Chest origin is left of the breastbone on this rig.
    for (let i = 0; i < 3; i++) {
      const plate: Row[] = shoulder.map(([x, y, z, w]) => [
        x * side + 0.119,
        y + 0.082 * i,
        z + (0.025 - 0.017 * i),
        w,
      ]);
      mantle.push(relief(plate, i === 2 ? scale : night, 0.54));
      mantle.push(
        relief(
          plate.map(([x, y, z, w]) => [x, y - 0.033, z + w * 0.57, w * 0.122]),
          i === 2 ? gold : brass,
          0.72,
        ),
      );
    }
    const claw = side < 0 ? "RightWingUpper" : "LeftWingUpper";
    const blade: Row[] = [
      [0, -0.075, 0, 0.003],
      [0.026, 0.033, 0.031, 0.083],
      [0.077, 0.116, 0.017, 0.052],
      [0.116, 0.205, -0.063, 0.001],
    ];
    attach(claw, [
      sweep(blade, night),
      sweep(
        blade.map(([x, y, z, w]) => [x, y, z + w * 0.7, w * 0.28]),
        brass,
      ),
    ]);
  }
  crest.push(
    relief(
      [
        [-0.005, -0.116, 0.38, 0.001],
        [0, -0.017, 0.322, 0.018],
        [0, 0.046, 0.286, 0.041],
        [0, 0.119, 0.204, 0.045],
        [0, 0.235, 0.109, 0.01],
        [0, 0.299, 0.033, 0.001],
      ],
      brass,
      0.59,
    ),
  );
  eyes.push(
    relief(
      [
        [0, -0.014, 0.345, 0.001],
        [0, 0.047, 0.317, 0.019],
        [0, 0.112, 0.237, 0.001],
      ],
      0xffab08,
      0.68,
    ),
  );
  mantle.push(
    relief(
      [
        [0.119, -0.182, 0.361, 0.001],
        [0.119, 0.022, 0.455, 0.1],
        [0.119, 0.201, 0.412, 0.001],
      ],
      gold,
      0.58,
    ),
  );
  mantle.push(
    relief(
      [
        [0.119, -0.102, 0.431, 0.001],
        [0.119, 0.018, 0.506, 0.061],
        [0.119, 0.153, 0.469, 0.001],
      ],
      0x07cacc,
      0.5,
    ),
  );
  // Engraved collar and stepped shield plates. The gem is the weak
  // point and lights up only for an earned counter or the last strike.
  for (const d of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const leaf: Row[] = [
        [0.119, -0.233 + j * 0.064, 0.3 + 0.052 * j, 0.001],
        [0.119 + d * 0.075, -0.182 + j * 0.073, 0.308 + 0.048 * j, 0.042],
        [0.119 + d * 0.159, -0.128 + j * 0.061, 0.248 + 0.045 * j, 0.019],
        [0.119 + d * 0.205, -0.043 + j * 0.049, 0.22 + 0.036 * j, 0.001],
      ];
      mantle.push(relief(leaf, night, 0.87));
      mantle.push(
        relief(
          leaf.map(([x, y, z, w]) => [x, y - 0.021, z + w * 0.92, w * 0.14]),
          brass,
          0.8,
        ),
      );
    }
    mantle.push(
      relief(
        [
          [0.119, 0.017, 0.474, 0.002],
          [0.119 + d * 0.131, 0.185, 0.399, 0.022],
          [0.119 + d * 0.207, 0.219, 0.27, 0.023],
          [0.119 + d * 0.194, 0.179, 0.118, 0.009],
        ],
        gold,
        0.7,
      ),
    );
  }
  const focus = glow(soft, 0x22ddff, 0.41, 0.59, 0.72);
  focus.position.set(0.119, 0.018, 0.55);
  model.getObjectByName("Chest")!.add(focus);
  attach("Chest", mantle);
  attach("Head", crest);
  attach("Head", eyes, true);
  const mouth = new T.Object3D();
  mouth.position.set(0, -0.211, 0.409);
  model.getObjectByName("Head")!.add(mouth);
  const fire = glow(soft, 0xff691a, 1.54, 1.46);
  mouth.add(fire);
  return { heat, mouth, fire, wings, focus };
}

export function duel(
  g: Game,
  dragon: Actor,
  kit: ReturnType<typeof armLord>,
  dt: number,
) {
  const b = dragon.body,
    p = g.phase;
  const entry = p === "arrive" ? clamp(1 - g.age / 2.19, 0, 1) : 0;
  const cast = p === "fight" && g.attack !== "rest",
    u = cast ? g.beat / g.warn : 0;
  const down =
    p === "stagger" || p === "question" || p === "challenge" || p === "finish";
  const retreat = p === "flee" ? g.age : 0;
  const charge = cast && g.attack === "charge",
    bomb = cast && g.attack === "bomb";
  const rise = charge || bomb ? Math.sin(pi * clamp(u, 0, 1)) : 0;
  const dive = charge
    ? clamp((u - 0.62) / 0.38, 0, 1) * clamp((1.44 - u) / 0.44, 0, 1)
    : 0;
  const open = g.counter > 0 || g.attack === "rest" || down;
  kit.focus.material.color.setHex(open ? 0xffe071 : 0x29dcff);
  kit.focus.material.opacity =
    (open ? 0.99 : 0.51) + Math.sin(g.time * 8) * 0.12;
  kit.heat.value = cast
    ? Math.max(0, Math.sin(pi * clamp(u, 0, 1))) * (g.dragon < 50 ? 1.31 : 0.68)
    : 0.08;
  kit.fire.visible = cast && g.attack === "fire" && u < 0.55;
  kit.fire.material.opacity = clamp(u * 2.1, 0, 1);
  b.position.y =
    0.044 + entry * entry * 4.81 + retreat * retreat * 0.97 + rise * 0.55;
  b.position.z -= 2.38 + entry * 11 + retreat * 4 + rise * 1.4;
  const bank = cast ? Math.sin(pi * clamp(u, 0, 1)) : 0;
  b.rotation.y += 0.154 * Math.sin(g.time * 1.61) + entry * 1.09;
  b.position.x +=
    entry * 4.9 + bank * (charge ? -1.14 : g.attack === "arrows" ? 0.58 : 0);
  b.rotation.z = charge ? -0.177 * bank : 0.169 * entry;
  if (g.battle && g.dragon <= 50)
    b.position.y += 0.024 * (1 + Math.sin(7 * g.time));
  b.position.z += dive * 1.36;
  b.rotation.x += dive * 0.18;
  b.rotation.y += pi * clamp(retreat * 1.22, 0, 1);
  if (p === "arrive" && g.age >= 2.19 && g.age - dt < 2.19) {
    g.burst = { x: g.bx, y: 0.32, z: g.bz, color: 0xff8120, wood: false };
    g.audio.fx("boombig", 0.94, -4);
  }
  if (g.harbor && g.harbor.stage < 1 && g.harbor.z > 95 && !g.harbor.foe) {
    b.visible = true;
    b.position.set(46, 5.6, 83);
    b.rotation.set(0, -0.23, 0);
    b.scale.setScalar(2.34);
    dragon.play("Spread Wings", 4.4);
    return;
  }
  if(g.level===12){
    b.scale.set(3.14,2.46,2.36);
    b.position.z-=.77;
    const flying=cast&&(g.attack==="arrows"||g.surge||g.attack==="gale");
    if(flying){
      b.position.y+=1.36*bank;
      b.position.x+=1.24*bank*(g.cycle%2?1:-1);
      b.rotation.z+=.24*bank*(g.cycle%2?1:-1);
      b.position.z-=bank*1.48;
    }
    if(cast&&(g.attack==="bite"||g.attack==="tail"))b.position.z+=Math.sin(pi*clamp(u-.41,0,1))*1.15;
    kit.heat.value+=.32*g.tide;
    if(p==="flee"){b.position.y-=retreat*4.8;b.scale.multiplyScalar(1-retreat)}
  }else if(g.level===9){
    b.scale.set(2.86,2.26,2.17);
    b.position.z-=.49;
    if(cast&&(g.attack==="bite"||g.attack==="tail"))b.position.z+=Math.sin(pi*clamp(u-.44,0,1))*.84;
    if(g.dragon<=50)kit.heat.value+=.54;
    b.rotation.z+=.072*Math.sin(g.time*2.5)
  }else b.scale.set(2.61, 2.05, 2.02);
  const moves = {
    fire: "Breathe Fire",
    sand: "Spread Wings", howl: "Spread Wings", gale: "Spread Wings", arrows: "Spread Wings",
    tail: "Tail Swipe",
    bite: "Claw Swipe",
    bomb: "Fire From the Air",
    charge: "Fly",
    rest: "Idle",
  };
  const clip = down
    ? "Hit"
    : p === "flee"
      ? "Fly"
      : p === "arrive"
        ? entry > 0.36
          ? "Fly"
          : entry > 0
            ? "Land"
            : "Roar"
        : cast
          ? moves[g.attack]
          : "Idle";
  dragon.play(
    clip,
    clip === "Fly"
      ? 1.42
      : clip === "Land"
        ? 0.87
        : down
          ? 1.6
          : cast
            ? g.duration
            : 2.33,
    clip === "Idle" || clip === "Fly",
    cast && g.beat < dt,
  );
}

// Attack art is driven by the very same warning clock as damage. No
// particles decide whether a hit landed, and every cue survives low detail.
export function powers(scene: T.Scene, soft: T.Texture) {
  const orbit = new T.Group(),
    rock = new T.Mesh(
      new T.IcosahedronGeometry(1, 2),
      new T.ShaderMaterial({
        uniforms: { tick: { value: 0 }, back: { value: 0 } },
        vertexShader: `varying vec3 v;varying float rim;
       void main(){v=position;vec4 p=modelViewMatrix*vec4(position,1.);
       rim=1.-max(0.,dot(normalize(normalMatrix*normal),normalize(-p.xyz)));
       gl_Position=projectionMatrix*p;}`,
        fragmentShader: `varying vec3 v;varying float rim; uniform float tick;uniform float back;
       void main(){vec3 p=v*6.;
       float a=sin(p.x*2.+sin(p.y*1.6+tick))+sin(p.y+sin(p.z*2.+tick))+cos(p.z-tick*.8+cos(p.x*1.4));
       float b=clamp(.99-abs(a)*.5+rim*.67,0.,1.);
       vec3 base=mix(vec3(1.,.205,.012),vec3(.06,.47,.97),back);
       gl_FragColor=vec4(mix(base,vec3(1.,.97,.75),b*b),1.);}`,
      }),
    );
  const flare = glow(soft, 0xff4d08, 7, 7, 0.94);
  orbit.add(rock, flare);
  scene.add(orbit);
  const flame = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xffba33 }),
    45,
  );
  const ring = new T.Mesh(
    new T.RingGeometry(0.91, 1, 48),
    new T.MeshBasicMaterial({
      color: 0xffb42b,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -pi / 2;
  const pieces: T.BufferGeometry[] = [];
  for (const [r, b, h, z] of [
    [0.022, 0.024, 1.25, 0],
    [0.001, 0.098, 0.29, 0.732],
    [0.027, 0.078, 0.26, -0.507],
  ]) {
    const bit = new T.CylinderGeometry(r, b, h, 5)
      .rotateX(pi / 2)
      .translate(0, 0, z);
    pieces.push(bit);
  }
  const arrows = new T.InstancedMesh(
    mergeGeometries(pieces),
    new T.MeshBasicMaterial({ color: 0xffdd72 }),
    7,
  );
  for (const shape of pieces) shape.dispose();
  arrows.frustumCulled = flame.frustumCulled = false;
  scene.add(arrows, flame, ring);
  const pivot = new T.Object3D(),
    a = new T.Vector3(),
    b = new T.Vector3(),
    source = new T.Vector3();
  return {
    dispose() {
      arrows.dispose();
      flame.dispose();
    },
    step(g: Game, mouth: T.Object3D, tier: number) {
      const t = g.time,
        cast = g.phase === "fight",
        k = g.attack,
        u = cast ? g.beat / g.warn : 0;
      const back =
        k === "fire" &&
        g.beat > g.warn &&
        g.beat <= g.warn + 0.36 &&
        g.duration > g.warn + 1.4;
      orbit.visible = arrows.visible = flame.visible = ring.visible = false;
      if (!cast || k === "rest") return;
      const h = clamp((u - 0.42) / 0.58, 0, 1);
      if ((u <= 1 || back) && (k === "fire" || k === "bomb")) {
        const meteor = k === "bomb";
        const v = back ? 1 - clamp((g.beat - g.warn) / 0.36, 0, 1) : h;
        orbit.visible = flame.visible = true;
        if (meteor) source.set(g.aimX + 1.5, 7.6, g.aimZ - 2.1);
        else mouth.getWorldPosition(source);
        b.set(g.aimX, meteor ? 0.33 : 1.08, g.aimZ - 0.63);
        orbit.position.copy(source).lerp(b, v);
        const radius =
          (meteor ? 0.55 : 0.306) *
          clamp(u * 3.4, 0.1, 1) *
          (1 + 0.07 * Math.sin(36 * t));
        orbit.scale.setScalar(radius);
        rock.material.uniforms.tick.value = t * 8;
        rock.material.uniforms.back.value = Number(back);
        flare.material.color.setHex(back ? 0x59faff : 0xff6e10);
        flame.material.color.setHex(back ? 0x98fcff : 0xffac26);
        flame.count = tier >= 2 ? 12 : 38;
        for (let i = 0; i < flame.count; i++) {
          const f = (t * 3.5 + i * 0.319) % 1,
            ang = i * 6.93 + t;
          pivot.position.copy(source).lerp(b, v + f * (back ? 0.3 : -0.26));
          pivot.position.x += Math.cos(ang) * radius * (f + 0.32);
          pivot.position.y += Math.sin(ang) * radius * (f + 0.32);
          pivot.scale.setScalar(0.018 + 0.051 * (1 - f));
          pivot.updateMatrix();
          flame.setMatrixAt(i, pivot.matrix);
        }
        flame.instanceMatrix.needsUpdate = true;
      }
      if (k === "arrows" && u <= 1) {
        arrows.visible = flame.visible = true;
        flame.count = tier >= 2 ? 14 : 42;
        const progress = clamp((u - 0.47) / 0.53, 0, 1.32);
        flame.material.color.setHex(0xff651e);
        for (let i = 0; i < 7; i++) {
          const d = i - 3;
          a.set(g.bx + 1.05 * d, 3.58 - d * d * 0.14, g.bz - 0.19);
          b.set(g.aimX + 0.43 * d, 1.57, g.aimZ - 1.1);
          pivot.position.copy(a);
          pivot.lookAt(b);
          pivot.rotateX(0.33 * (1 - progress));
          pivot.position.lerp(b, progress);
          pivot.scale.setScalar(clamp(u * 4.5, 0.01, 1.24));
          pivot.updateMatrix();
          arrows.setMatrixAt(i, pivot.matrix);
          for (let j = i; j < flame.count; j += 7) {
            const f = (t * 3 + j * 0.17) % 1;
            pivot.position.copy(a).lerp(b, progress - 0.27 * f);
            pivot.position.y += 0.11 * Math.sin(5 * t + j);
            pivot.scale.set(0.038, 0.038, 0.26 * (1 - f));
            pivot.updateMatrix();
            flame.setMatrixAt(j, pivot.matrix);
          }
        }
        arrows.instanceMatrix.needsUpdate =
          flame.instanceMatrix.needsUpdate = true;
      }
      if ((k === "tail" || k === "charge" || k === "bomb") && u < 1.35) {
        const jump = k === "tail",
          dive = k === "charge";
        const f = jump
          ? clamp((u - 0.53) / 0.47, 0, 1.6)
          : clamp((u - 0.92) / 0.42, 0, 1);
        ring.visible = f > 0;
        ring.position.set(
          jump ? g.bx : g.aimX,
          jump ? 0.23 : 0.09,
          jump ? g.bz : g.aimZ,
        );
        ring.scale.setScalar(
          jump ? Math.hypot(g.aimX - g.bx, g.aimZ - g.bz) * f : 4.72 * f,
        );
        ring.material.opacity = jump ? 0.8 : 1 - f;
        ring.material.color.setHex(dive ? 0x96faff : 0xff6c19);
      }
    },
  };
}
