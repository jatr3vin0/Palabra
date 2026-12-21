import { line, oval, ring, type G } from "./field";

const windups = [1.4, 1.44, 1.63];
const duration = [1.61, 1.48, 1.7];
const gold = "#ffe0a1", heat = "#ff6c6d", ice = "#9be9f7";
const tau = Math.PI * 2;
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));
const wrap = (x: number) => x - 720 * Math.floor(x / 720);

function nugget(g: G, x: number, y: number, radius: number, rotation: number, glow: string) {
  g.save();
  g.translate(x, y);
  g.rotate(rotation);
  g.beginPath();
  for (let i = 0; i < 9; i++) {
    const angle = i * tau / 9;
    const r = radius * (i % 3 === 1 ? 1 : 0.78);
    g.lineTo(r * Math.cos(angle), r * Math.sin(angle));
  }
  g.closePath();
  g.fillStyle = "#764e68";
  g.fill();
  g.strokeStyle = glow;
  g.lineWidth = 4;
  g.stroke();
  oval(g, -radius * 0.29, -radius * 0.14, radius * 0.28, radius * 0.2, "#d59393");
  line(g, 0, -radius * 0.53, -radius * 0.12, radius * 0.55, "#4b274e", 5);
  g.restore();
}

export function cometAssault() {
  let age = 0, turn = 0, center = 360, warning = windups[0];
  function reset() {
    age = turn = 0;
    center = 360;
    warning = windups[0];
  }
  function update(dt: number, x: number, _y: number, phase: number) {
    warning = windups[phase];
    if (age === 0) center = clamp(x, 267, 453);
    age += dt;
    if (age > warning + duration[phase] + 0.68) {
      turn++;
      age = 0;
    }
  }
  const wind = () => Math.min(1, age / warning);
  const dropX = (i: number, dir: number, t: number) => 120 + i * 240 + dir * (2 * t - 1) * 67;
  const dropY = (t: number) => 510 + t ** 1.4 * 384;
  const loopX = (a: number, r: number) => center + r * Math.cos(a);
  const loopY = (a: number, r: number) => 685 + r * Math.sin(a) * 0.94;
  const seamX = (dir: number, t: number) => wrap(360 + dir * (t * 1028 - 430));
  const seamY = (t: number) => 693 + Math.sin(t * tau * 0.9) * 128;

  function cast(g: G | null, x: number, y: number, phase: number) {
    if (age >= warning + duration[phase]) return false;
    const launch = age >= warning;
    const t = launch ? (age - warning) / duration[phase] : 0;
    const dir = turn % 2 ? -1 : 1;
    let hit = false;
    if (phase === 0) {
      for (let i = 0; i < 3; i++) {
        const offset = i * 0.135;
        const q = clamp((t - offset) / (1 - offset), 0, 1);
        const bx = dropX(i, dir, q), by = dropY(q);
        if (launch && t >= offset && Math.hypot(bx - x, by - y) < 44) hit = true;
        if (!g) continue;
        if (launch && t >= offset) {
          line(g, dropX(i, dir, Math.max(q - 0.16, 0)), dropY(Math.max(q - 0.16, 0)), bx, by, "#f889766a", 13);
          nugget(g, bx, by, 32, q * 4 * dir, gold);
        } else {
          line(g, dropX(i, dir, 0), dropY(0), dropX(i, dir, 1), dropY(1), "#ffd3977a", 4);
          ring(g, dropX(i, dir, 1), dropY(1), 42, gold, wind());
        }
      }
      return hit;
    }
    if (phase === 1) {
      for (let i = 0; i < 3; i++) {
        const origin = i * tau / 3 + turn * 0.62;
        const a = origin + dir * t * tau * 0.78;
        const r = 184 - t * 105;
        const bx = loopX(a, r), by = loopY(a, r);
        if (launch && Math.hypot(bx - x, by - y) < 36) hit = true;
        if (!g) continue;
        if (launch) {
          line(g, loopX(a - dir * 0.22, r + 8), loopY(a - dir * 0.22, r + 8), bx, by, "#aa8cf7aa", 11);
          nugget(g, bx, by, 26, a, ice);
        } else {
          for (let j = 0; j < 16; j++) {
            const q = j / 16;
            oval(g, loopX(origin + dir * q * tau * 0.78, 184 - q * 105),
              loopY(origin + dir * q * tau * 0.78, 184 - q * 105), 3, 3, "#d6c6ffa2");
          }
          ring(g, bx, by, 28, ice, wind());
        }
      }
      return hit;
    }
    if (!launch) {
      if (g) {
        // Telegraph each entry on the opposite edge as well as the active side.
        for (let j = 0; j <= 34; j++) {
          const q = j / 34;
          oval(g, seamX(dir, q), seamY(q), 4, 4, "#ffa8998f");
        }
        ring(g, seamX(dir, 0), seamY(0), 39, gold, wind());
      }
      return false;
    }
    for (let i = 0; i < 4; i++) {
      const q = t - i * 0.076;
      if (q < 0) continue;
      const bx = seamX(dir, q), by = seamY(q) + (i ? (i % 2 ? -1 : 1) * i * 13 : 0);
      const size = i === 0 ? 44 : 20;
      const wrapped = Math.abs(x - bx);
      if (Math.hypot(Math.min(wrapped, 720 - wrapped), by - y) < size + 8) hit = true;
      if (!g) continue;
      for (let j = -1; j <= 1; j++) {
        const dx = bx + 720 * j;
        if (dx < -size - 18 || dx > 738 + size) continue;
        line(g, dx - dir * (i ? 28 : 57), by + 12, dx, by, "#f874767a", i ? 9 : 17);
        nugget(g, dx, by, size, q * 3.7, i ? heat : gold);
      }
    }
    return hit;
  }

  return { update, cast, wind, reset };
}

export function drawComet(g: G, t: number, phase: number, hit: number, wind: number) {
  const glow = hit > 0 ? "#fff3b7" : phase === 1 ? ice : gold;
  g.save();
  g.rotate(0.35 + Math.sin(t * 1.6) * .14);
  for (let i = 0; i < 7; i++) {
    const x = 21 * i - 68, y = -73 + 14 * i;
    line(g, x, y, x + wind * 39 + 19, y - 48 - phase * 7, "#ff795077", 12 + phase * 3);
    if (phase >= 1 && i % 2 === 0)
      oval(g, x + 15, y - 41 + Math.sin(t * 7 + i) * 6, 7, 5, glow);
  }
  nugget(g, 0, 7, 76 + phase * 9, Math.sin(t * 2) * .18, glow);
  line(g, -17, -27, 8, 4, glow, 8);
  line(g, 8, 4, -6, 49, glow, 8);
  ring(g, -7, 14, 37 + wind * 18, "#ffe5ae", wind);
  g.restore();
}
