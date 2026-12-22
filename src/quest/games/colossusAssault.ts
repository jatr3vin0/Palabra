import { line, oval, ring, slab, type G } from "./field";

const tell = [1.46, 1.36, 1.72];
const live = [1.02, 1.3, 1.5];
const amber = "#ffc587";
const heat = "#ff646a";
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

export function colossusAssault() {
  let age = 0, turn = 0, mark = 360, windup = tell[0];
  function reset() {
    age = turn = 0;
    mark = 360;
    windup = tell[0];
  }
  function update(dt: number, x: number, _y: number, phase: number) {
    windup = tell[phase];
    if (age === 0) mark = clamp(x, 142, 578);
    age += dt;
    if (age > windup + live[phase] + 0.84) {
      age = 0;
      turn++;
    }
  }
  const wind = () => Math.min(1, age / windup);
  function brokenArc(g: G, x: number, y: number, radius: number, a: number, b: number) {
    g.moveTo(x + radius * Math.cos(a), y + radius * Math.sin(a));
    g.arc(x, y, radius, a, b);
  }
  function cast(g: G | null, x: number, y: number, phase: number, future = 0) {
    const when = age + future;
    if (when >= windup + live[phase]) return false;
    const active = when >= windup;
    const t = active ? (when - windup) / live[phase] : 0;
    if (phase < 2) {
      let hit = false;
      for (let i = 0; i < 3; i++) {
        let px: number, py: number;
        const dir = turn % 2 ? 1 : -1;
        if (phase === 0) {
          // Lofted rocks fall into three marked craters. The center goes off last.
          const floor = 770 + 25 * (i % 2);
          const lane = clamp(mark + (i - 1) * 179, 53, 667);
          const u = clamp(t * 1.25 - (i === 1 ? 0.19 : 0.02 * i), 0, 1);
          px = lane + (1 - u) * (360 - lane) * 0.55;
          py = floor - 365 * (1 - u) - 116 * Math.sin(Math.PI * u);
          if (g && !active) {
            line(g, (lane + 360) / 2, 526, lane, floor, "#ffc58755", 3);
            ring(g, lane, floor, 54, amber, wind());
          }
        } else {
          // Slabs tumble down a chasm at three alternating slopes.
          const u = clamp(t * 1.22 - i * 0.13, 0, 1);
          const sign = i % 2 ? -dir : dir;
          px = 360 + sign * (u * 2 - 1) * 411;
          py = 555 + i * 98 + sign * (u - 0.5) * 82;
          if (g && !active) {
            const gy = 555 + i * 98;
            line(g, 0, gy - sign * 39, 720, gy + sign * 39, "#ffc587aa", 5);
            ring(g, sign > 0 ? 49 : 671, gy - 33, 27, amber, wind());
          }
        }
        if (!active) continue;
        if (Math.hypot(px - x, py - y) < (phase === 0 ? 46 : 42)) hit = true;
        if (!g) continue;
        g.save();
        g.translate(px, py);
        g.rotate((i + t * 3.4) * dir);
        slab(g, -29, -24, 58, 48, "#694157", 10);
        slab(g, -24, -18, 48, 37, "#c47f71", 6);
        line(g, -18, -14, 16, -10, amber, 6);
        line(g, -9, -1, 11, 14, "#4a243b", 5);
        g.restore();
      }
      return hit;
    }
    // Split shock rings radiate from different anchors. Open wedges are
    // outlined during the windup and remain safe for both pulses.
    const ox = 360 + ((turn % 3) - 1) * 85, oy = 624;
    const right = Math.PI / 2 - 0.62, left = Math.PI / 2 + 0.62;
    const rightWidth = turn % 2 ? 0.43 : 0.51, leftWidth = turn % 2 ? 0.51 : 0.43;
    const angle = Math.atan2(y - oy, x - ox);
    const gap = Math.abs(angle - right) < rightWidth || Math.abs(angle - left) < leftWidth;
    const distance = Math.hypot(x - ox, y - oy);
    let hit = false;
    if (g && !active) {
      for (let i = 0; i < 2; i++) {
        const a = i ? left : right;
        const width = i ? leftWidth : rightWidth;
        for (let edge = -1; edge <= 1; edge += 2) {
          const b = a + edge * width;
          line(g, ox, oy, ox + 404 * Math.cos(b), oy + 404 * Math.sin(b), "#66e2cb90", 5);
        }
      }
      ring(g, ox, oy, 45, amber, wind());
    }
    for (let i = 0; i < 2; i++) {
      if (!active || t < i * 0.24) continue;
      const radius = 44 + (t - i * 0.24) * 425;
      if (Math.abs(distance - radius) < 24 && !gap) hit = true;
      if (!g) continue;
      g.beginPath();
      brokenArc(g, ox, oy, radius, -Math.PI, right - rightWidth);
      brokenArc(g, ox, oy, radius, right + rightWidth, left - leftWidth);
      brokenArc(g, ox, oy, radius, left + leftWidth, Math.PI);
      g.strokeStyle = heat;
      g.lineWidth = 24;
      g.stroke();
      g.strokeStyle = "#ffe8ad";
      g.lineWidth = 6;
      g.stroke();
    }
    return hit;
  }
  function guideRail(x: number, y: number, phase: number) {
    const threatened = (at: number) =>
      cast(null, at, y, phase, .14) || cast(null, at, y, phase, .27) || cast(null, at, y, phase, .43);
    if (!threatened(x)) return x;
    let spot = x, distance = Infinity;
    for (let j = 0; j < 5; j++) {
      const at = 103 + j * 128, d = Math.abs(x - at);
      if (d < distance && !threatened(at)) {
        spot = at;
        distance = d;
      }
    }
    return spot;
  }
  return { update, cast, wind, reset, guideRail };
}

/** Layered stone, bracing arms and a fissure that opens in the last phase. */
export function drawColossus(g: G, t: number, phase: number, hit: number, wind: number) {
  const amberLit = hit > 0 ? "#fff5d4" : amber;
  for (let side = -1; side <= 1; side += 2) {
    const stretch = wind * (phase === 0 ? 17 : 34);
    const arm = 109 + stretch;
    const palm = 29 + Math.sin(t * 3) * 9 + (phase === 2 ? stretch : 0);
    line(g, side * 33, -34, side * arm, -19, "#543049", 47);
    line(g, side * arm, -19, side * (arm + 19), palm, "#a57770", 42);
    slab(g, side * (arm + 19) - 27, palm - 10, 54, 49, "#754858", 10);
    line(g, side * (arm + 19) - 17, palm - 2, side * (arm + 19) + 17, palm - 2, amberLit, 5);
  }
  slab(g, -73, -44, 146, 128, "#523344", 21);
  slab(g, -60, -31, 120, 101, "#8e6269", 14);
  slab(g, -41, -97, 82, 74, "#b27a73", 17);
  line(g, -33, -82, 30, -82, "#e3a37e", 10);
  line(g, -31, -56, 31, -56, "#2c263d", 17);
  line(g, -22, -54, 22, -54, amberLit, 5 + wind * 3);
  const split = 11 + wind * (phase === 2 ? 24 : 7);
  oval(g, 0, 28, split, 22, "#3e283b");
  line(g, 0, -4, -split, 19, amberLit, 6);
  line(g, -split, 19, split, 40, amberLit, 6);
  line(g, split, 40, 0, 69, amberLit, 6);
  if (phase === 2) ring(g, 0, 35, 52 + wind * 13, heat, wind);
}
