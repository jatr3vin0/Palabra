import * as T from "three";
import { Batch, glow, pi, painted, rng } from "./valley";
import { drawPic } from "../pictos";
import { water } from "./frontView";
import type { City } from "./city";
import type { Game } from "./game";

// Keep the street coordinate valid. Only the camera and the boat travel below it.
// Build on the first descent, then let the regular scene cleanup dispose the group.
export function culvert(v: City, g: Game, soft: T.Texture, street: T.Group) {
  const root = new T.Group();
  street.add(root);
  root.position.set(50, -10, 0);
  const stone = new Batch(),
    r = rng(9831);
  const sea = water(0x076985, 0x53f6ff);
  sea.position.set(0, -0.14, 46);
  root.add(sea);
  const gold = 0xe8a74d,
    slate = 0x355168;
  stone.block(0, 7.8, 45, 12, 1, 70, 0x17283c);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 8; i++)
      for (let j = 0; j < 32; j++) {
        stone.block(
          s * 5.24,
          i * 0.94,
          14 + j * 2 + (i % 2),
          1,
          0.91,
          1.97,
          [0x283b53, 0x324860, 0x23364b, 0x344d60][Math.floor(4 * r())],
        );
      }
    for (let i = 0; i < 10; i++) {
      const z = 17.4 + 6.33 * i,
        x = s * 4.28;
      stone.post(x, 1.35, z, 0.43, 0.59, 4.5, slate, 8);
      for (const y of [0.32, 3.24, 3.55])
        stone.post(x, y, z, 0.67, 0.67, 0.18, gold, 8);
      for (let q = 0; q < 8; q++) {
        const a = ((q + 0.5) * pi) / 16;
        stone.block(
          s * 4.29 * Math.cos(a),
          3.55 + 3.25 * Math.sin(a),
          z,
          0.93,
          0.79,
          0.96,
          q % 2 ? 0x415871 : 0x566880,
          s * a,
        );
      }
      stone.block(x * 0.88, 2.17, z, 0.91, 0.14, 0.31, gold);
      stone.post(
        x * 0.8,
        2.46,
        z,
        0.11,
        0.18,
        0.52,
        i % 2 ? 0x5fefff : 0xffb647,
        6,
        false,
      );
      const light = glow(soft, i % 2 ? 0x24e6ff : 0xff923e, 3.4, 3.4, 0.85);
      light.position.set(x * 0.78, 2.5, z + 0.05);
      root.add(light);
    }
  }
  const active: T.Group[] = [];
  const cards: T.Mesh[] = [];
  const sockets: T.Sprite[] = [];
  for (let i = 0; i < 3; i++) {
    const z = 68 - 17 * i;
    const b = g.pack.tasks[i],
      other = b.choices.find((w) => w.id !== b.word.id)!;
    const target = (v.weak + i + 1 + (i === 2 ? 1 : 0)) % 2;
    for (let s = -1; s <= 1; s++) {
      stone.post(s * 3.66, 2.71, z, 0.32, 0.51, 6.2, 0x236581, 8);
      for (const y of [0.44, 3.76, 4.2])
        stone.post(s * 3.66, y, z, 0.57, 0.57, 0.16, gold, 8);
    }
    stone.block(0, 4.04, z, 8, 0.45, 0.64, slate);
    stone.block(0, 4.15, z + 0.37, 7.9, 0.08, 0.09, gold);
    for (let j = 0; j < 2; j++) {
      const x = (j ? 1 : -1) * 1.83;
      const gate = new T.Group(),
        bars = new Batch();
      gate.position.set(x, 0, z);
      root.add(gate);
      active.push(gate);
      for (let k = -4; k <= 4; k++)
        bars.block(k * 0.346, 1.72, 0, 0.138, 4.27, 0.15, 0x153648);
      for (const y of [0.32, 0.48, 3.18, 3.35])
        bars.block(0, y, 0, 3.28, 0.09, 0.23, gold);
      bars.put(new T.TorusGeometry(0.91, 0.086, 6, 28), 0, 1.85, 0.16, gold);
      gate.add(bars.mesh());
      const face = painted(192, (c, n) => {
        c.fillStyle = "#ffedc2";
        c.fillRect(0, 0, n, n);
        drawPic(c, (target === j ? b.word : other).emoji, n / 2, n / 2, 138);
      });
      const coin = new T.Mesh(
        new T.CircleGeometry(0.9, 32),
        new T.MeshBasicMaterial({ map: face }),
      );
      coin.position.set(0, 1.85, 0.18);
      gate.add(coin);
      cards.push(coin);
      const spark = glow(soft, 0xffc84a, 2, 2, 0.88);
      spark.position.set(x, 3.78, z + 0.55);
      root.add(spark);
      sockets.push(spark);
      const dx = i === 1 ? -2 * x : 0;
      stone.block(
        x + dx * 0.5,
        4.15,
        z + 0.38,
        0.09,
        Math.hypot(dx, 1.25),
        0.09,
        0xf3c771,
        Math.atan2(-dx, 1.25),
      );
      for (const y of [3.525, 4.775])
        stone.post(x, y, z + 0.38, 0.15, 0.15, 0.19, gold, 8, false);
    }
  }
  const landing = new Batch();
  landing.block(0, 2.54, 14, 11, 7, 1, 0x284159);
  landing.block(0, 0.08, 17, 7, 0.52, 5, 0x624446);
  for (let i = -6; i <= 6; i++)
    landing.block(
      0.52 * i,
      0.42,
      18,
      0.49,
      0.2,
      3.7,
      i % 2 ? 0x935c38 : 0x73412c,
    );
  for (const s of [-1, 1])
    landing.post(s * 1.62, 1.88, 16, 0.29, 0.4, 4.2, gold);
  landing.put(new T.TorusGeometry(1.61, 0.31, 6, 28, pi), 0, 3.86, 16, gold);
  const daylight = glow(soft, 0xffe598, 11, 11, 0.99);
  daylight.position.set(0, 2.6, 16.9);
  root.add(daylight, stone.mesh(), landing.mesh());
  const bars = new Batch();
  for (let k = -4; k <= 4; k++)
    bars.block(k * 0.328, 2.16, 0, 0.122, 4.25, 0.14, slate);
  for (const y of [0.77, 2.31, 3.75])
    bars.block(0, y, 0.1, 2.89, 0.1, 0.1, gold);
  const cage = bars.mesh();
  cage.position.z = 17;
  root.add(cage);
  const skiff = new Batch();
  for (let i = -3; i <= 3; i++)
    skiff.block(
      i * 0.27,
      0,
      -1.14,
      0.265,
      0.12,
      2.8,
      i % 2 ? 0xa46439 : 0x925331,
    );
  for (const s of [-1, 1]) {
    skiff.block(s * 0.94, 0.16, -1, 0.16, 0.4, 3.25, 0x562e23);
    skiff.block(s * 0.94, 0.39, -1, 0.19, 0.05, 3.25, gold);
    skiff.post(s * 0.93, 0.53, -2.37, 0.07, 0.12, 0.72, 0x522538);
    skiff.post(s * 0.93, 0.83, -2.37, 0.091, 0.093, 0.16, gold);
  }
  const boat = skiff.mesh();
  root.add(boat);
  return (time: number, tier: number) => {
    root.visible = v.below;
    if (!root.visible) return;
    const age = v.drift;
    sea.material.uniforms.time.value = time;
    boat.position.set(
      v.boatX - 50,
      0.065 + 0.033 * Math.sin(time * 3),
      v.boatZ,
    );
    cage.position.y = v.flags.neighbor ? 5 : 0;
    for (let k = 0; k < active.length; k++) {
      const i = Math.floor(k / 2),
        stage = v.flags.canal - 1;
      const right = v.callSide === k % 2,
        here = i === stage;
      active[k].visible = i >= stage && i <= stage + 1;
      active[k].position.y =
        here && v.sailing && right ? Math.min(4.6, age * 16) : 0;
      cards[k].visible = i === stage;
      sockets[k].visible =
        here && (v.sailing ? right : !!v.flags.misdirect && right);
    }
    for (const child of root.children)
      if (
        child instanceof T.Sprite &&
        child !== daylight &&
        !sockets.includes(child)
      )
        child.visible =
          Math.abs(child.position.z - v.boatZ) < (tier >= 2 ? 12 : 26);
  };
}
