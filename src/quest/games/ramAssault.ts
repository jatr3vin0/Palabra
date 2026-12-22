import { line, oval, ring, slab, type G } from "./field";

const telegraph = [1.35, 1.18, 1.52];
const discharge = [0.75, 1.46, 1.22];
const warningInk = "#ffc27c";
const plasma = "#e75662";
const floor = 904;
const ceiling = 512;
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

// Panels unfold as the ram switches from its barrel to its escort hangars
// and finally its siege array. The three silhouettes occupy the same anchor.
export function drawRam(g: G, t: number, phase: number, hit: number, wind: number) {
  const recoil = Math.sin(t * 7) * wind * 7;
  const glow = hit > 0 ? "#fff2be" : "#ffb376";
  const spread = 101 + phase * 18;
  g.save();
  g.translate(0, -recoil);
  for (let side = -1; side <= 1; side += 2) {
    g.save();
    g.scale(side, 1);
    g.beginPath();
    g.moveTo(8, -102);
    g.lineTo(96, -66);
    g.lineTo(spread + 25, -18 - phase * 15);
    g.lineTo(spread, 53 + phase * 10);
    g.lineTo(27, 79);
    g.lineTo(0, 102);
    g.closePath();
    g.lineWidth = 7;
    g.strokeStyle = "#160f30";
    g.stroke();
    g.fillStyle = "#654171";
    g.fill();
    line(g, 15, -90, 91, -54, "#f7aa83", 7);
    line(g, 91, -54, spread + 19, -17 - phase * 15, "#c681b5", 7);
    line(g, 31, 68, spread - 8, 47 + phase * 10, "#291d46", 12);
    for (let i = 0; i < 3; i++)
      slab(g, 42 + i * 18, -34 + 11 * i, 15, 37, glow, 3);
    if (phase === 1) {
      const hatch = 45 + 19 * wind;
      slab(g, 69, 25, 64, hatch, "#1a1538", 5);
      line(g, 79, 30, 79, hatch + 14, glow, 6);
      line(g, 123, 30, 123, hatch + 14, glow, 6);
    } else if (phase === 2) {
      const tilt = Math.sin(t * 4) * 7;
      for (let i = 0; i < 3; i++) {
        const x = 54 + i * 34;
        line(g, x, 28, x + tilt, 95 + i * 5, "#d37e9d", 13);
        oval(g, x + tilt, 95 + i * 5, 12 + wind * 5, 11, glow);
      }
    }
    g.restore();
  }
  slab(g, -27, -77, 54, 145 + (phase === 0 ? wind * 24 : 0), "#2b224a", 12);
  oval(g, 0, 3, 18 + wind * 5, 25, glow);
  oval(g, -5, -4, 8, 14, "#fff1cc");
  ring(g, 0, 3, 33, "#e77a87", wind);
  g.restore();
}

/** Ariete de Incredulidad trades its gun, escort and siege array as the shields break. */
export function ramAssault() {
  let age = 0, turn = 0, aim = 360, windup = telegraph[0];

  function reset() {
    age = 0;
    turn = 0;
    aim = 360;
    windup = telegraph[0];
  }

  function update(dt: number, x: number, _y: number, phase: number) {
    windup = telegraph[phase];
    if (age === 0) aim = clamp(x, 98, 622);
    age += dt;
    if (age >= windup + discharge[phase] + 0.78) {
      turn++;
      age = 0;
    }
  }

  const wind = () => Math.min(1, age / windup);

  function gapLeft(t: number) {
    return 145 + (turn % 3) * 100 +
      Math.sin(t * Math.PI) * (turn % 2 ? 29 : -29);
  }

  function guideX(desired: number, x: number, y: number, phase: number) {
    if (phase === 0 && age > windup - .36 && age < windup + discharge[0]) {
      if (Math.abs(x - aim) < 71 || Math.abs(desired - aim) < 71) {
        const left = clamp(aim - 87, 55, 665);
        const right = clamp(aim + 87, 55, 665);
        if (aim - left < 71) return right;
        if (right - aim < 71) return left;
        return Math.abs(x - left) < Math.abs(x - right) ? left : right;
      }
    }
    if (phase === 2) {
      const atRail = (y - ceiling) / (floor - ceiling);
      const crossing = windup + Math.max(0, Math.min(1, atRail)) * discharge[2];
      if (age > crossing - .54 && age < crossing + .145) {
        const left = gapLeft(atRail), right = left + 245;
        return Math.abs(x - left) < Math.abs(x - right) ? left : right;
      }
    }
    return desired;
  }

  function cast(g: G | null, x: number, y: number, phase: number) {
    if (age >= windup + discharge[phase]) return false;
    const fired = age >= windup;
    const t = fired ? (age - windup) / discharge[phase] : 0;
    if (phase === 0) {
      // The cannon locks the approach lane at the start of its warning.
      const spread = 41 + t * 22;
      if (g) {
        if (fired) {
          slab(g, aim - spread, ceiling, spread * 2, floor - ceiling, "#e72956a0", 10);
          line(g, aim, ceiling, aim, floor, "#fff6ca", 12 - t * 5);
          ring(g, aim, floor - 1, spread + t * 26, plasma);
        } else {
          line(g, aim - 63, ceiling, aim - 63, floor, "#ff994f8a", 4);
          line(g, aim + 63, ceiling, aim + 63, floor, "#ff994f8a", 4);
          line(g, aim, ceiling, aim, floor, "#ffce7566", 2);
          ring(g, aim, 818, 63, warningInk, wind());
        }
      }
      return fired && y >= ceiling && y <= floor && Math.abs(x - aim) < spread + 6;
    }
    if (phase === 1) {
      // The escorts traverse opposite ways. The third ship follows the lower
      // escort with a delay, so a dodge through its wake still takes timing.
      let touched = false;
      for (let i = 0; i < 3; i++) {
        const dir = (i + turn) % 2 ? -1 : 1;
        const gy = 610 + i * 107;
        const progress = clamp(t * 1.2 - i * 0.105, 0, 1);
        const gx = 360 + dir * (progress * 2 - 1) * 412;
        const yy = gy + Math.sin(progress * Math.PI * 2) * 30 * dir;
        if (fired && Math.hypot(gx - x, yy - y) < 42) touched = true;
        if (!g) continue;
        if (!fired) {
          for (let j = 0; j < 6; j++) {
            const tx = 56 + j * 121;
            const ty = gy + Math.sin((tx - 360) * Math.PI / 412) * -30;
            line(g, tx - dir * 18, ty - 10, tx, ty, "#ffc27c81", 5);
            line(g, tx, ty, tx - dir * 18, ty + 10, "#ffc27c81", 5);
          }
        } else {
          line(g, gx - dir * 62, yy, gx, yy, "#e7498077", 12);
          line(g, gx + dir * 29, yy, gx - dir * 22, yy - 24, plasma, 12);
          line(g, gx + dir * 29, yy, gx - dir * 22, yy + 24, plasma, 12);
          oval(g, gx, yy, 15, 9, "#fff3c0");
        }
      }
      return touched;
    }
    // The siege array sends a wave of linked plasma walls. Its two openings
    // travel with the wall and stay visible through the overlapping discharge.
    const wall = ceiling + t * (floor - ceiling);
    const left = gapLeft(t), right = left + 245;
    const open = 54;
    if (g) {
      slab(g, left - open, ceiling, open * 2, floor - ceiling, "#66e5d226", 8);
      slab(g, right - open, ceiling, open * 2, floor - ceiling, "#66e5d226", 8);
      for (let i = 0; i < 3; i++) {
        const from = i === 0 ? 0 : (i === 1 ? left : right) + open;
        const to = i === 2 ? 720 : (i === 0 ? left : right) - open;
        if (fired) {
          slab(g, from, wall - 24, to - from, 48, "#dd3677b0", 6);
          line(g, from, wall, to, wall, "#ffe9b2", 10);
        } else {
          line(g, from, ceiling, to, ceiling, warningInk, 8 * wind() + 3);
          for (let j = from + 12; j < to; j += 29)
            line(g, j, ceiling + 12, j, floor, "#ffb66131", 2);
        }
      }
    }
    return fired && Math.abs(y - wall) < 30 &&
      Math.abs(x - left) > open - 6 && Math.abs(x - right) > open - 6;
  }

  return { update, cast, wind, reset, guideX };
}
