import { line, oval, ring, slab, type G } from "./field";

const warn = [1.37, 1.44, 1.61];
const live = [1.65, 1.27, 1.26];
const gold = "#ffd1a3";
const red = "#f95a7c";
const ta = Math.PI * 2;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function fighter(g: G, x: number, y: number, a: number) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  line(g, 0, 13, 0, 32, "#fe977a", 8);
  line(g, 0, -17, -21, 17, "#a64777", 11);
  line(g, 0, -17, 21, 17, "#a64777", 11);
  line(g, -18, 15, 18, 15, red, 8);
  oval(g, 0, 1, 8, 13, "#ffe6c4");
  g.restore();
}

/** The Accuser rotates between interceptors, tracking mines and moving gates. */
export function accuserAssault() {
  let age = 0, turn = 0, aim = 360, windup = warn[0];
  function reset() {
    age = turn = 0;
    aim = 360;
    windup = warn[0];
  }
  function update(dt: number, x: number, y: number, phase: number) {
    windup = warn[phase];
    if (age === 0) aim = clamp(phase === 1 ? y : x, phase === 1 ? 565 : 142, phase === 1 ? 838 : 578);
    age += dt;
    if (age > windup + live[phase] + 0.83) {
      turn++;
      age = 0;
    }
  }
  const wind = () => Math.min(1, age / windup);

  function cast(g: G | null, x: number, y: number, phase: number) {
    if (age >= windup + live[phase]) return false;
    const active = age >= windup;
    const t = active ? (age - windup) / live[phase] : 0;
    const s = turn % 2 ? -1 : 1;
    let hit = false;
    if (phase === 0) {
      // The two interceptors cross each other twice while diving.
      for (let i = 0; i < 2; i++) {
        const side = i ? s : -s;
        const bx = aim + side * 137 * Math.cos(t * ta);
        const by = 490 + t * 408;
        if (active && Math.hypot(bx - x, by - y) < 38) hit = true;
        if (!g) continue;
        if (active) fighter(g, bx, by, -Math.PI + side * Math.sin(t * ta) * 0.9);
        else {
          g.beginPath();
          for (let j = 0; j <= 28; j++) {
            const q = j / 28;
            g.lineTo(aim + side * 137 * Math.cos(q * ta), 490 + q * 408);
          }
          g.strokeStyle = "#ff9f7c80";
          g.lineWidth = 4;
          g.stroke();
          ring(g, aim + side * 137, 490, 27, gold, wind());
        }
      }
    } else if (phase === 1) {
      // Mines fly down the marked tracks and each ignites at the marked end.
      for (let i = 0; i < 3; i++) {
        const dir = (i % 2 ? -1 : 1) * s;
        const yy = aim + (i - 1) * 84;
        const u = clamp(t * 1.64 - i * 0.15, 0, 1);
        const xx = 360 + dir * (u * 2 - 1) * 306;
        const ignited = u >= 1;
        const reach = ignited ? 52 : 28;
        if (active && Math.hypot(xx - x, yy - y) < reach + 8) hit = true;
        if (!g) continue;
        if (active) {
          if (ignited) ring(g, xx, yy, reach, red);
          else line(g, xx - dir * 57, yy, xx, yy, "#ff8d9a84", 8);
          oval(g, xx, yy, 20, 19, "#a52a61");
          oval(g, xx, yy, 8 + (ignited ? 4 : 0), 8, "#fff8c8");
        } else {
          line(g, 54, yy, 666, yy, "#ffc09a8a", 3);
          ring(g, 360 + dir * 306, yy, 52, gold, wind());
        }
      }
    } else {
      // Two moving horizontal gates close across the arena from both ends.
      // Following the gaps keeps the full route open through the passage.
      const upper = 538 + clamp(t * 1.15, 0, 1) * 278;
      const lower = 911 - clamp(t * 1.15 - 0.15, 0, 1) * 287;
      const spread = Math.min(1, Math.abs(lower - upper) / 112);
      for (let i = 0; i < 2; i++) {
        const u = clamp(t * 1.15 - i * 0.15, 0, 1);
        const gy = i ? 911 - u * 287 : 538 + u * 278;
        const gapX = 360 + s * Math.sin(t * Math.PI) * 65 +
          (i ? -1 : 1) * s * Math.cos(u * Math.PI) * 112 * spread;
        const half = 74;
        if (active && Math.abs(y - gy) < 25 && Math.abs(x - gapX) > half - 9)
          hit = true;
        if (!g) continue;
        if (active) {
          line(g, 0, gy, gapX - half, gy, red, 28);
          line(g, gapX + half, gy, 720, gy, red, 28);
          line(g, 0, gy, gapX - half, gy, "#fff1c7", 6);
          line(g, gapX + half, gy, 720, gy, "#fff1c7", 6);
        } else {
          line(g, 0, gy, gapX - half, gy, "#ffc8848a", 6);
          line(g, gapX + half, gy, 720, gy, "#ffc8848a", 6);
          ring(g, gapX, gy, half, "#99ead7", wind());
        }
      }
    }
    return hit;
  }
  return { update, cast, wind, reset };
}

export function drawAccuser(g: G, t: number, phase: number, hit: number, wind: number) {
  const light = hit > 0 ? "#fff0c5" : "#f6969e";
  const sweep = 102 + phase * 14 + wind * 17;
  for (let side = -1; side <= 1; side += 2) {
    g.save();
    g.scale(side, 1);
    g.rotate(side * Math.sin(t * 3) * 0.035);
    g.beginPath();
    g.moveTo(5, -100);
    g.lineTo(41, -36);
    g.lineTo(sweep + 24, -53);
    g.lineTo(sweep, 9);
    g.lineTo(91, 72);
    g.lineTo(24, 32);
    g.closePath();
    g.fillStyle = "#52306b";
    g.fill();
    g.strokeStyle = "#ad6c9d";
    g.lineWidth = 6;
    g.stroke();
    line(g, 55, -24, sweep + 11, -42, light, 5);
    line(g, sweep - 9, 14, 91, 55, "#d45183", 11);
    for (let i = 0; i <= phase; i++) {
      const x = 46 + 30 * i;
      slab(g, x - 8, 5, 17, 36, "#251632", 4);
      line(g, x, 11, x, 31 + wind * 8, light, 4);
    }
    g.restore();
  }
  slab(g, -29, -67, 58, 129, "#2d1c47", 12);
  oval(g, 0, -12, 16 + wind * 8, 26, light);
  oval(g, -3, -19, 6, 13, "#ffebc8");
  if (phase === 2) ring(g, 0, -10, 48, gold, wind);
}
