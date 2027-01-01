import * as T from "three";
import { Night } from "./towerView";
import { clamp, pi, glow } from "./valley";
import type { Game } from "./game";
import type { Actor } from "./load";

// Bone-local, so the spear, tunic and plates follow the same winged rig
// throughout the approach, leap and retreat. One batch per moving piece.
export function armLord(model: T.Group, soft: T.Texture) {
  const black = 0x231831,
    iron = 0x483a57,
    brass = 0xf2a349,
    edge = 0xffdc83,
    red = 0xae1420;
  model.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    const m = o.material;
    const tint: Record<string, number> = {
      Stone_Skin: 0xc63828,
      Membrane: 0x8b1a27,
      Eye_Glow: 0xffeb64,
      Claw_Stone: 0xf8b359,
      Horn_Stone: 0x34202d,
    };
    m.vertexColors = false;
    m.map = null;
    m.color.setHex(tint[m.name] ?? red);
    m.metalness = 0.09;
    m.roughness = 0.53;
    m.emissive.setHex(
      m.name === "Eye_Glow"
        ? 0xff9400
        : m.name === "Membrane"
          ? 0x5a0e14
          : 0x1b0404,
    );
  });
  function suit(bone: string, b: Night) {
    const piece = b.mesh();
    model.getObjectByName(bone)!.add(piece);
    return piece;
  }
  const hips = new Night();
  hips.post(0, -0.12, 0, 0.26, 0.35, 0.44, red, 12);
  hips.post(0, 0.06, 0, 0.28, 0.285, 0.14, black, 12);
  for (const y of [0.13, -0.012, -0.33])
    hips.post(
      0,
      y,
      0,
      y < -0.3 ? 0.353 : 0.285,
      y < -0.3 ? 0.357 : 0.29,
      0.025,
      brass,
      12,
    );
  for (let i = 0; i < 10; i++) {
    const a = (i * pi) / 5;
    hips.block(
      0.317 * Math.sin(a),
      -0.164,
      0.317 * Math.cos(a),
      0.155,
      0.32,
      0.045,
      i % 2 ? iron : black,
      0,
      a,
    );
  }
  hips.put(new T.OctahedronGeometry(0.101), 0, 0.045, 0.305, edge);
  suit("Hips", hips).scale.z = 0.83;
  const chest = new Night();
  chest.post(0, -0.055, 0, 0.395, 0.257, 0.374, black, 10);
  chest.post(0, 0.118, 0, 0.324, 0.39, 0.097, iron, 10);
  chest.post(0, 0.161, 0, 0.33, 0.346, 0.035, brass, 10);
  for (const d of [-1, 1]) {
    chest.block(
      0.153 * d,
      0.027,
      0.298,
      0.333,
      0.046,
      0.053,
      brass,
      d * 0.5,
      -d * 0.43,
    );
    chest.block(
      0.136 * d,
      -0.108,
      0.264,
      0.314,
      0.023,
      0.034,
      brass,
      d * 0.5,
      -d * 0.43,
    );
  }
  chest.put(new T.OctahedronGeometry(0.143), 0, 0.012, 0.372, edge);
  chest.put(
    new T.OctahedronGeometry(0.099),
    0,
    0.012,
    0.439,
    0xff3413,
    0,
    0,
    0,
    false,
  );
  suit("Chest", chest).scale.z = 0.76;
  const fire = glow(soft, 0xff4400, 0.68);
  fire.position.set(0, 0.02, 0.415);
  model.getObjectByName("Chest")!.add(fire);
  for (const [name, d] of [
    ["L", 1],
    ["R", -1],
  ] as const) {
    const pauldron = new Night();
    pauldron.post(0.05 * d, 0.022, 0, 0.148, 0.236, 0.18, iron, 8);
    pauldron.post(0.05 * d, -0.064, 0, 0.236, 0.24, 0.038, brass, 8);
    pauldron.post(0.05 * d, -0.106, 0, 0.227, 0.213, 0.06, black, 8);
    for (let i = 0; i < 3; i++)
      pauldron.put(
        new T.ConeGeometry(0.063, 0.213, 6),
        (0.08 + i * 0.054) * d,
        0.159,
        0.12 - i * 0.094,
        edge,
        -0.42 * d,
      );
    suit("Arm_" + name, pauldron);
    const cuff = new Night();
    cuff.post(0, -0.148, 0.09, 0.135, 0.099, 0.208, black, 8);
    cuff.post(0, -0.223, 0.125, 0.129, 0.13, 0.046, brass, 8);
    suit("Forearm_" + name, cuff);
  }
  const spear = new Night();
  spear.post(0, 0.27, 0, 0.024, 0.026, 1.94, black, 9);
  for (const y of [-0.67, -0.18, 0.187, 0.962, 1.044])
    spear.post(0, y, 0, 0.045, 0.045, 0.056, brass, 9);
  spear.post(0, 1.2, 0, 0.149, 0.025, 0.26, brass, 6);
  spear.post(0, 1.547, 0, 0.003, 0.149, 0.44, edge, 6);
  for (const d of [-1, 1])
    spear.put(
      new T.ConeGeometry(0.055, 0.32, 5),
      d * 0.126,
      1.213,
      0,
      brass,
      -0.57 * d,
    );
  const shaft = suit("Hand_R", spear);
  shaft.rotation.z = 0.38;
  return { shaft, fire };
}
export function duel(
  g: Game,
  dragon: Actor,
  kit: ReturnType<typeof armLord>,
  dt: number,
) {
  const b = dragon.body,
    p = g.phase,
    t = g.time;
  const arrival = p === "arrive" ? clamp(1 - g.age / 2.13, 0, 1) : 0;
  const cast = p === "fight" && g.attack !== "rest",
    fly = cast && (g.attack === "charge" || g.attack === "bomb");
  const u = cast ? g.beat / g.warn : 0;
  const launch = fly ? Math.sin(pi * clamp(u, 0, 1)) : 0;
  const thrust =
    g.attack === "charge" && cast
      ? clamp((u - 0.65) / 0.35, 0, 1) * clamp((1.47 - u) / 0.47, 0, 1)
      : 0;
  const flee = p === "flee" ? g.age : 0;
  const down =
    p === "stagger" || p === "question" || p === "challenge" || p === "finish";
  kit.shaft.rotation.x = 0.12 + thrust * 1.28;
  kit.fire.material.opacity =
    (g.dragon <= 50 ? 0.9 : 0.52) + Math.sin(8 * t) * 0.1;
  b.position.y = arrival * arrival * 8.6 + launch * 1.67 + flee * flee * 1.77;
  b.position.z -= 0.63 + arrival * 11 + flee * 4;
  b.position.z +=
    thrust * Math.max(0, Math.min(2.1, g.aimZ - b.position.z - 2.52));
  b.rotation.x += thrust * 0.27;
  b.rotation.y += pi * clamp(flee * 2, 0, 1);
  if (p === "arrive" && g.age >= 2.13 && g.age - dt < 2.13) {
    g.burst = { x: g.bx, y: 0.32, z: g.bz, color: 0xff8423, wood: false };
    g.audio.fx("boombig", 0.94, -4);
  }
  if (
    g.harbor &&
    g.harbor.stage < 1 &&
    g.harbor.z > 21 * 4.55 &&
    !g.harbor.foe
  ) {
    b.visible = true;
    b.position.set(46.9, 5.6, 83);
    b.rotation.set(0, 0, 0);
    b.scale.setScalar(2.54);
    dragon.play("Idle", 3);
  } else {
    b.scale.setScalar(1.72);
    const clip = down
      ? "Die"
      : cast
        ? g.attack === "fire" || g.attack === "bomb"
          ? "Roar"
          : "Attack"
        : p === "arrive" && !arrival
          ? "Roar"
          : "Idle";
    dragon.play(
      clip,
      down ? 4.6 : cast ? g.duration : 2.5,
      clip === "Idle",
      cast && g.beat < dt,
    );
  }
}
