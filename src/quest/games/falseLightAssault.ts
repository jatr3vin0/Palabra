import { line, oval, ring, slab, type G } from "./field";

const warning = [1.51, 1.37, 1.59];
const live = [0.77, 1.2, 1.36];
const hot = "#ff527c", pale = "#ffdb9d", lilac = "#ba8fff";
const tau = 2 * Math.PI;
const clamp = (x: number, a: number, b: number) => Math.max(a, Math.min(x, b));

export function falseLightAssault() {
  let age = 0, turn = 0, aim = 360, windup = warning[0];
  function reset() {
    age = turn = 0;
    aim = 360;
    windup = warning[0];
  }
  function update(dt: number, x: number, _y: number, phase: number) {
    windup = warning[phase];
    if (age === 0) aim = clamp(x, 168, 552);
    age += dt;
    if (age > windup + live[phase] + 0.59) {
      turn++;
      age = 0;
    }
  }
  const wind = () => Math.min(1, age / windup);

  function cast(g: G | null, x: number, y: number, phase: number) {
    if (age >= windup + live[phase]) return false;
    const fires = age >= windup, t = fires ? (age - windup) / live[phase] : 0;
    let hit = false;
    if (phase === 0) {
      // The shaded reflections are safe. Only the bright prism fires.
      for (let i = -1; i <= 1; i++) {
        const lane = aim + i * 105;
        if (i === 0 && fires && y >= 499 && y <= 900 && Math.abs(lane - x) < 48) hit = true;
        if (!g) continue;
        const ink = i ? "#b992f060" : pale;
        ring(g, lane, 521, i ? 21 : 33, ink, wind());
        if (fires && i === 0) {
          slab(g, lane - 39, 499, 78, 401, "#ff44788e", 7);
          line(g, lane, 499, lane, 900, "#fff4c7", 13);
        } else {
          for (let y = 539; y < 897; y += 34)
            line(g, lane, y, lane, y + 17, ink, i ? 2 : 6);
        }
      }
      return hit;
    }
    if (phase === 1) {
      // A mirrored cage moves down the arena. The open corners stay traversable.
      const dir = turn % 2 ? -1 : 1;
      const cy = 523 + t * 359;
      for (let side = -1; side <= 1; side += 2) {
        const fromX = 360 + side * (65 + 107 * t);
        const toX = 360 + side * (176 + 87 * t);
        const fromY = cy + side * dir * 39, toY = cy - side * dir * 43;
        const lx = toX - fromX, ly = toY - fromY;
        const q = clamp(((x - fromX) * lx + (y - fromY) * ly) / (lx * lx + ly * ly), 0, 1);
        if (fires && Math.hypot(x - fromX - lx * q, y - fromY - ly * q) < 28) hit = true;
        if (!g) continue;
        if (fires) {
          line(g, fromX, fromY, toX, toY, hot, 42);
          line(g, fromX, fromY, toX, toY, "#ffefd0", 7);
          oval(g, fromX, fromY, 13, 11, pale);
          oval(g, toX, toY, 13, 11, pale);
        } else {
          line(g, fromX, fromY, fromX + side * 104, fromY + 352, "#e67aaf7b", 4);
          line(g, toX, toY, toX + side * 88, toY + 352, "#e67aaf7b", 4);
          line(g, fromX, fromY, toX, toY, pale, 6 * wind());
        }
      }
      return hit;
    }
    // Three refracted spokes sweep between two radii, leaving two kinds
    // of escape: pass inside the core or run beyond the beam tips.
    const cx = 360, cy = 691;
    const dir = turn % 2 ? -1 : 1;
    for (let i = 0; i < 3; i++) {
      const a = turn * .51 + i * tau / 3 + t * dir * 2.13;
      const dx = Math.cos(a), dy = Math.sin(a);
      const p = (x - cx) * dx + (y - cy) * dy;
      const q = clamp(p, 84, 262);
      if (fires && Math.hypot(x - cx - q * dx, y - cy - q * dy) < 23) hit = true;
      if (!g) continue;
      if (fires) {
        line(g, cx + dx * 84, cy + dy * 84, cx + dx * 262, cy + dy * 262, hot, 33);
        line(g, cx + dx * 84, cy + dy * 84, cx + dx * 262, cy + dy * 262, "#fff2c1", 6);
        oval(g, cx + dx * 84, cy + dy * 84, 12, 13, pale);
      } else {
        for (let j = 0; j <= 12; j++) {
          const b = a + j * dir * 2.13 / 12;
          oval(g, cx + 262 * Math.cos(b), cy + 262 * Math.sin(b), 4, 4, "#ffb2888c");
        }
        line(g, cx + dx * 84, cy + dy * 84, cx + dx * 262, cy + dy * 262, pale, 6);
      }
    }
    if (g) ring(g, cx, cy, 57, "#74edcc99", fires ? 1 : wind());
    return hit;
  }
  return { update, cast, wind, reset };
}

export function drawFalseLight(g: G, t: number, phase: number, hit: number, wind: number) {
  const ink = hit ? "#fff9d9" : phase === 2 ? "#f8a5f2" : lilac;
  g.save();
  g.rotate(Math.sin(t * 1.7) * .065);
  for (let side = -1; side <= 1; side += 2) {
    const wing = 102 + phase * 16 + wind * 19;
    g.save();
    g.scale(side, 1);
    g.beginPath();
    g.moveTo(9, -50);
    g.lineTo(77, -71);
    g.lineTo(wing, -31);
    g.lineTo(wing - 24, 54);
    g.lineTo(31, 85);
    g.closePath();
    g.fillStyle = "#38295e";
    g.fill();
    g.strokeStyle = ink;
    g.lineWidth = 6;
    g.stroke();
    for (let i = 0; i <= phase + 1; i++) {
      line(g, 37 + i * 16, -37 + i * 7, wing - 16, -25 + i * 17, i % 2 ? "#f099c9" : "#7164d2", 7);
    }
    g.restore();
  }
  slab(g, -27, -55, 54, 126, "#522a78", 18);
  oval(g, 0, -1, 16 + wind * 10, 34, ink);
  oval(g, -3, -10, 7, 18, "#fff2e4");
  for (let i = 0; i < 3; i++) {
    const a = t * (1.1 + phase * .44) + i * tau / 3;
    oval(g, Math.cos(a) * 68, Math.sin(a) * 50, 8, 8, "#f9c3f3");
  }
  ring(g, 0, 0, 53 + 12 * wind, lilac, wind);
  g.restore();
}
