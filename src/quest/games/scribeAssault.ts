import { line, oval, ring, slab, type G } from "./field";

const windups = [1.54, 1.74, 1.8];
const liveTimes = [1.34, 1.51, 1.73];
const copper = "#c48c6c", brass = "#ffe0a0", red = "#ff7059";
const dark = "#21192e", iron = "#553f67", ink = "#332748", mint = "#96fccc";

export const scribeOrders = [
  "Climb the three carved glyphs in order",
  "Remember the seal when the ink covers it",
  "Bind the three glyphs between the quill passes",
] as const;

const column = [148, 360, 572];
const rise = [804, 711, 613];
const pages = [[748, 615, 724], [621, 751, 645], [800, 653, 768]];
export function glyphX(phase: number, index: number, stroke: number) {
  const side = index % 2 ? stroke : 2 - stroke;
  return column[phase === 2 ? (side + 1) % 3 : side];
}
export function glyphY(phase: number, index: number, stroke: number) {
  return phase === 0 ? rise[stroke] : pages[index % pages.length][stroke];
}

export function carvedGlyph(g: G, x: number, y: number, index: number, color: string) {
  if (index === 0) {
    line(g, x - 13, y + 11, x, y - 12, color, 5);
    line(g, x, y - 12, x + 13, y + 11, color, 5);
    line(g, x - 8, y + 3, x + 8, y + 3, color, 4);
  } else if (index === 1) {
    line(g, x - 10, y - 12, x - 10, y + 12, color, 5);
    for (let n = -1; n <= 1; n++) line(g, x - 10, y + n * 12, x + 10, y + n * 12, color, 4);
  } else {
    ring(g, x, y, 13, color);
  }
}

function block(g: G, x: number, y: number, rune: number, live: boolean) {
  const color = live ? brass : "#f7a387";
  slab(g, x - 28, y - 23, 56, 48, dark, 9);
  slab(g, x - 23, y - 21, 46, 32, live ? red : iron, 6);
  line(g, x - 15, y + 12, x + 14, y + 12, color, 3);
  if (rune % 3 === 0) {
    line(g, x - 13, y + 4, x, y - 16, color, 4);
    line(g, x + 13, y + 4, x, y - 16, color, 4);
  } else if (rune % 3 === 1) {
    line(g, x - 14, y - 15, x + 13, y - 15, color, 4);
    line(g, x, y - 16, x, y + 4, color, 4);
  } else ring(g, x, y - 6, 10, color, .75);
}

export function scribeAssault() {
  let age = 0, turn = 0, lane = 2, row = 0, warning = windups[0];
  function reset() {
    age = turn = row = 0;
    lane = 2;
    warning = windups[0];
  }
  function update(dt: number, x: number, y: number, phase: number) {
    warning = windups[phase];
    if (!age) {
      lane = Math.min(4, Math.max(0, Math.round((x - 112) / 124)));
      row = y > 705 ? 1 : 0;
    }
    age += dt;
    if (age > warning + liveTimes[phase] + .88) {
      age = 0;
      turn++;
    }
  }
  function cast(g: G | null, x: number, y: number, phase: number) {
    if (age > warning + liveTimes[phase]) return false;
    const live = age >= warning;
    const f = live ? (age - warning) / liveTimes[phase] : 0;
    let hit = false;
    if (phase === 0) {
      // Falling stone letters follow their visible vertical guides.
      for (let n = 0; n < 5; n++) {
        if (n % 2 !== lane % 2) continue;
        const u = 112 + n * 124;
        const t = f * 1.4 - ((n + turn) % 3) * .12;
        if (g && !live) {
          line(g, u, 498, u, 870, "#f6a47e79", 4);
          block(g, u, 515, n, false);
        }
        if (!live || t < 0 || t > 1) continue;
        const v = 500 + 394 * t * t;
        if (Math.abs(x - u) < 34 && Math.abs(y - v) < 40) hit = true;
        if (g) {
          line(g, u, v - 63, u, v, "#f99368a1", 13);
          block(g, u, v, n, true);
        }
      }
    } else if (phase === 1) {
      // Two ink spills flood marked reading rows. The gap between them
      // remains usable after the letters fade.
      for (let n = 0; n < 2; n++) {
        const v = 558 + row * 159 + n * 70;
        const dir = (n + turn) % 2 ? -1 : 1;
        const t = f * 1.28 - n * .18;
        const from = 360 - dir * 332;
        if (g && !live) {
          line(g, from, v, 720 - from, v, "#fe9b8264", 5);
          oval(g, from, v, 25, 26, copper);
        }
        if (!live || t < 0 || t > 1) continue;
        const u = from + dir * 664 * t;
        if (Math.abs(x - u) < 64 && Math.abs(y - v) < 27) hit = true;
        if (g) {
          line(g, u - 115 * dir, v, u, v, "#ff704675", 32);
          oval(g, u, v, 90, 48, ink);
          line(g, u + dir * 23, v - 16, u + dir * 39, v, red, 7);
        }
      }
    } else {
      // The last press runs two quills on separate rails. Each live
      // nib swings between the rails and leaves the upper aisle clear.
      for (let n = 0; n < 2; n++) {
        const dir = (turn + n) % 2 ? -1 : 1;
        const t = f * 1.26 - n * .2;
        const v = 655 + n * 153;
        const from = 360 - dir * 321;
        if (g && !live) {
          line(g, from, v, 720 - from, v, "#ff9d7872", 6);
          ring(g, from, v, 21, copper);
        }
        if (!live || t < 0 || t > 1) continue;
        const u = from + dir * 642 * t;
        const nib = v + 38 * Math.sin(t * Math.PI * 2);
        if (Math.abs(x - u) < 53 && Math.abs(y - nib) < 29) hit = true;
        if (g) {
          line(g, u, nib, u - dir * 116, nib - 38, "#fa8f726e", 27);
          line(g, u, nib, u - dir * 86, nib - 29, brass, 11);
          oval(g, u, nib, 28, 27, red);
        }
      }
    }
    return hit;
  }
  return { reset, update, cast, wind: () => Math.min(1, age / warning) };
}

export function drawScribe(g: G, age: number, phase: number, hit: number, wind: number) {
  g.save();
  g.translate(0, 6 * Math.sin(age * 2.9) - hit * 16);
  for (let side = -1; side <= 1; side += 2) {
    g.save();
    g.scale(side, 1);
    g.translate(65, 10);
    g.rotate(.23 + wind * .35 + Math.sin(age * 4) * .11);
    slab(g, -19, -80, 70, 148, dark, 15);
    slab(g, -12, -75, 63, 139, phase === 2 ? copper : iron, 12);
    for (let j = 0; j < 5; j++) line(g, -4, -51 + j * 21, 34, -54 + j * 21, brass, 4);
    line(g, 39, 44, 64, 89, mint, 9);
    g.restore();
  }
  slab(g, -64, -93, 128, 183, dark, 24);
  slab(g, -53, -85, 106, 153, iron, 20);
  slab(g, -42, -72, 84, 33, copper, 9);
  line(g, -35, -29, -13, -24, hit > 0 ? brass : mint, 7);
  line(g, 13, -24, 35, -29, hit > 0 ? brass : mint, 7);
  oval(g, 0, 25, 59, 50, dark);
  ring(g, 0, 25, 25 + 6 * wind, phase === 2 ? red : brass, .95);
  for (let i = -1; i <= 1; i++) line(g, i * 13, 48, i * 14, 70, copper, 5);
  g.restore();
}
