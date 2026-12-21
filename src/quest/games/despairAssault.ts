import { line, oval, ring, slab, type G } from "./field";

const railTop = 505;
const railBottom = 883;
const lane = (i: number) => 106 + i * 127;
const warn = [1.46, 1.28, 1.56];
const live = [0.95, 1.08, 1.21];

export function despairAssault() {
  let age = 0, turn = 0, column = 2, windup = warn[0];

  function reset() {
    age = 0;
    turn = 0;
    column = 2;
    windup = warn[0];
  }
  function update(dt: number, x: number, _y: number, phase: number) {
    windup = warn[phase];
    age += dt;
    if (age >= windup + live[phase] + (phase === 2 ? 0.46 : 0.58)) {
      age = 0;
      turn++;
      column = Math.min(4, Math.max(0, Math.round((x - lane(0)) / 127)));
    }
  }
  const wind = () => Math.min(1, age / windup);
  function rail(g: G, x: number, width: number) {
    line(g, x - width, railTop, x - width, railBottom, "#ffab765e", 4);
    line(g, x + width, railTop, x + width, railBottom, "#ffab765e", 4);
    for (let y = railTop + 34; y < railBottom; y += 59) {
      line(g, x - 13, y - 7, x, y + 5, "#ffba78", 4);
      line(g, x + 13, y - 7, x, y + 5, "#ffba78", 4);
    }
  }
  function weight(g: G, x: number, y: number, w: number, h: number) {
    line(g, x, railTop - 24, x, y - h, "#ffe5ab99", 5);
    slab(g, x - w, y - h, w * 2, h * 2, "#a62d49", 7);
    line(g, x - w + 5, y - h + 5, x + w - 5, y - h + 5, "#ffbd83", 5);
    line(g, x - w + 3, y + h, x - w + 9, y + h + 9, "#ff7860", 6);
    line(g, x + w - 3, y + h, x + w - 9, y + h + 9, "#ff7860", 6);
    oval(g, x, y, 7, 8, "#fff3c9");
  }
  function cast(g: G | null, x: number, y: number, phase: number) {
    if (age >= windup + live[phase]) return false;
    const falling = age >= windup, t = falling ? (age - windup) / live[phase] : 0;
    let hit = false;
    if (phase === 1) {
      // Two rollers cross at different levels, with a free lane between them.
      for (let i = 0; i < 2; i++) {
        const gy = (i === 0 ? 590 : 791) + (turn % 2 ? -17 : 15);
        const dir = (turn + i) % 2 ? 1 : -1;
        const bx = 360 + dir * (2 * t - 1) * 328;
        if (falling && Math.hypot(bx - x, gy - y) < 42) hit = true;
        if (!g) continue;
        if (falling) {
          line(g, bx - dir * 46, gy + 25, bx - dir * 4, gy + 25, "#ff894881", 7);
          oval(g, bx, gy, 30, 30, "#a64044");
          ring(g, bx, gy, 25, "#ffe2a3");
          const angle = t * dir * 31;
          const dx = Math.cos(angle) * 19, dy = Math.sin(angle) * 19;
          line(g, bx - dx, gy - dy, bx + dx, gy + dy, "#fff0d0", 6);
        } else {
          line(g, 55, gy - 28, 665, gy - 28, "#ff80506a", 4);
          line(g, 55, gy + 28, 665, gy + 28, "#ff80506a", 4);
          const start = dir > 0 ? 94 : 626;
          ring(g, start, gy, 35, "#ffd7a0", wind());
          line(g, start - dir * 4, gy, start + dir * 48, gy, "#ff9360", 7);
        }
      }
      return hit;
    }

    const gap = (column + 1 + (turn % 3)) % 5;
    for (let i = 0; i < 5; i++) {
      const gx = lane(i);
      const armed = phase === 0 ? i === column || i === (column + 2) % 5 : i !== gap;
      if (!armed) {
        if (phase === 2 && g && i === gap) line(g, gx, railTop + 2, gx, railBottom, "#75e5b980", 9);
        continue;
      }
      const stagger = phase === 2 ? i * 0.059 : 0;
      const fall = Math.min(1, Math.max(0, (t - stagger) / (1 - stagger)));
      const gy = 501 + 385 * fall ** 1.34;
      const w = phase === 2 ? 38 : 28, h = phase === 2 ? 23 : 34;
      if (falling && t >= stagger && Math.abs(gx - x) < w + 7 && Math.abs(gy - y) < h + 7)
        hit = true;
      if (!g) continue;
      if (!falling || t < stagger) {
        rail(g, gx, w);
        ring(g, gx, railTop + 29, w + 3, "#ffd19b", wind());
      } else weight(g, gx, gy, w, h);
    }
    return hit;
  }
  return { update, cast, wind, reset };
}
