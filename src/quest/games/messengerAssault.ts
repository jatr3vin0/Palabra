import { line, oval, ring, slab, type G } from "./field";

const windups = [1.64, 1.55, 1.8];
const discharge = [1.31, 1.47, 1.5];
const brass = "#f3cf86", dark = "#172338", metal = "#485778";
const coral = "#ff7257", warm = "#ffcea0", green = "#86ffd1";
const towers = [120, 360, 600];
const rows = [774, 616, 717];

export const messengerOrders = [
  "Connect the three relay posts in order",
  "Carry the order onto the moving ferry dock",
  "Prime the ground relay, then hold on the antenna",
] as const;

export function relayX(index: number, stage: number) {
  return towers[index % 2 ? stage : 2 - stage];
}
export function relayY(index: number, stage: number) {
  return rows[(stage + index) % rows.length];
}

export function messengerDockX(base: number, time: number) {
  return base + 40 * Math.sin(time * 1.7);
}
export function messengerDockY(time: number) {
  return 604 + 38 * Math.sin(time * 2.05);
}

export function ferry(g: G, x: number, y: number, hostile: boolean, direction = 1) {
  g.save();
  g.translate(x, y);
  g.scale(direction, 1);
  oval(g, 0, 14, 67, 19, "#202b496c");
  slab(g, -65, -1, 124, 27, dark, 12);
  slab(g, -49, -16, 93, 18, hostile ? coral : green, 6);
  slab(g, -37, -36, 60, 20, metal, 5);
  for (let i = -1; i <= 1; i++) line(g, i * 18, -28, i * 18 + 8, -28, brass, 3);
  line(g, -14, -38, -14, -65, metal, 5);
  line(g, -15, -64, 7, -57, hostile ? coral : brass, 5);
  line(g, 32, 0, 60, 0, warm, 3);
  g.restore();
}

export function messengerAssault() {
  let age = 0, turn = 0, lane = 1, warning = windups[0];
  function reset() {
    age = turn = 0;
    lane = 1;
    warning = windups[0];
  }
  function update(dt: number, x: number, _y: number, phase: number) {
    warning = windups[phase];
    if (!age) lane = Math.max(0, Math.min(2, Math.floor(x / 240)));
    age += dt;
    if (age > warning + discharge[phase] + .75) {
      turn++;
      age = 0;
    }
  }
  const wind = () => Math.min(1, age / warning);
  function cast(g: G | null, x: number, y: number, phase: number) {
    if (age >= warning + discharge[phase]) return false;
    const live = age >= warning;
    const t = live ? (age - warning) / discharge[phase] : 0;
    let hit = false;
    if (phase === 0) {
      // A sweep crosses each relay floor. The lit pass is the
      // same width and position for the warning and the live beam.
      for (let n = 0; n < 2; n++) {
        const gap = towers[(lane + n + turn) % 3];
        const f = t * 1.22 - n * .23;
        const v = n ? 893 - f * 373 : 521 + f * 372;
        if (g && !live) {
          line(g, gap, 523, gap, 893, "#86ffd16e", 7);
          const y = n ? 880 : 527;
          line(g, 52, y, gap - 57, y, "#fc927d82", 7);
          line(g, gap + 57, y, 668, y, "#fc927d82", 7);
        }
        if (!live || f < 0 || f > 1) continue;
        if (Math.abs(y - v) < 21 && Math.abs(x - gap) > 57) hit = true;
        if (g) {
          line(g, 52, v, gap - 57, v, coral, 13);
          line(g, gap + 57, v, 668, v, coral, 13);
          oval(g, gap - 57, v, 12, 11, warm);
          oval(g, gap + 57, v, 12, 11, warm);
        }
      }
    } else if (phase === 1) {
      // Harbor patrol boats read as solid threats and run on two
      // separate currents. The passenger dock floats above both.
      for (let n = 0; n < 2; n++) {
        const dir = (turn + n) % 2 ? 1 : -1;
        const v = 719 + n * 121;
        const f = t * 1.19 - n * .16;
        const home = 360 - 335 * dir;
        if (g) {
          line(g, 48, v + 12, 672, v + 12, "#98dcf577", 5);
          if (!live) ring(g, home, v, 35, warm, wind());
        }
        if (!live || f < 0 || f > 1) continue;
        const u = home + dir * 670 * f;
        if (Math.abs(x - u) < 57 && y > v - 30 && y < v + 21) hit = true;
        if (g) ferry(g, u, v, true, dir);
      }
    } else {
      // Three descending gate bands leave a signed route. Follow its
      // shifting opening to reach the grounded relay without contact.
      for (let n = 0; n < 3; n++) {
        const gate = towers[(lane + n + turn) % 3];
        const f = t * 1.48 - n * .19;
        if (g && !live) {
          const y = 520 + 79 * n;
          line(g, 49, y, gate - 61, y, "#ff8a736c", 6);
          line(g, gate + 61, y, 671, y, "#ff8a736c", 6);
          ring(g, gate, y, 20, green, wind());
        }
        if (!live || f < 0 || f > 1) continue;
        const v = 513 + 389 * f;
        if (Math.abs(x - gate) > 61 && Math.abs(y - v) < 25) hit = true;
        if (g) {
          slab(g, 47, v - 13, gate - 108, 26, "#a94b50", 5);
          slab(g, gate + 61, v - 13, 672 - gate - 61, 26, "#a94b50", 5);
          line(g, 51, v - 10, gate - 63, v - 10, warm, 4);
          line(g, gate + 63, v - 10, 670, v - 10, warm, 4);
          line(g, gate - 61, v + 13, gate + 61, v + 13, "#a5f9cb9c", 3);
        }
      }
    }
    return hit;
  }
  return { reset, update, cast, wind };
}

export function drawMessenger(g: G, age: number, phase: number, hit: number, wind: number) {
  g.save();
  g.translate(0, 6 * Math.sin(age * 3) - hit * 17);
  for (let side = -1; side <= 1; side += 2) {
    g.save();
    g.scale(side, 1);
    g.translate(76 + phase * 12, -13);
    g.rotate(.1 + wind * .58 + Math.sin(age * 2.6) * .18);
    line(g, -41, 38, 16, -23, metal, 18);
    oval(g, 30, -29, 74, 87, dark);
    oval(g, 19, -37, 63, 81, metal);
    oval(g, 11, -41, 46, 65, wind > .65 ? coral : green);
    line(g, 7, -69, 7, -14, brass, 5);
    for (let i = -1; i <= 1; i++)
      line(g, -15, -41 + 15 * i, 32, -41 + 15 * i, dark, 4);
    g.restore();
  }
  slab(g, -62, -51, 124, 144, dark, 17);
  slab(g, -51, -45, 102, 123, metal, 14);
  slab(g, -42, -92, 84, 58, "#705978", 12);
  line(g, -29, -88, -11, -128, brass, 5);
  line(g, 29, -88, 11, -128, brass, 5);
  oval(g, 0, -65, 61, 23, wind > .65 ? coral : green);
  for (let n = 0; n < 4; n++) {
    const u = 1 - ((age * 1.2 + n * .23) % 1);
    ring(g, 0, 5, 17 + u * 42, hit > 0 ? warm : brass, 0.34);
  }
  slab(g, -33, 45, 66, 13, dark, 6);
  slab(g, -31, 46, 62 * wind, 10, wind > .65 ? coral : green, 5);
  g.restore();
}
