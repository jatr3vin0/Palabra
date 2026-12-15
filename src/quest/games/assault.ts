import { line, ring, oval, type G } from "./field";
import type { journey } from "./pilgrimage";
import { outline } from "./effigy";
const { sin, cos } = Math;
// A cast runs independently of player scoring. Both the warning and the
// collision pass use the same coordinates, including a boss's own silhouette.
export function assault(visit: ReturnType<typeof journey>) {
  const path = outline(visit),
    final = visit.slot >= 150;
  const face = final ? visit.slot - 150 : visit.family,
    type = final ? face % 15 : visit.family;
  const style = final ? Math.floor(face / 5) % 10 : visit.organ;
  let time = 0,
    turn = 0,
    cx = 360,
    cy = 685;
  function reset() {
    time = 0;
    turn = 0;
  }
  function update(dt: number, x: number, y: number, phase: number) {
    time += dt;
    if (time > 2.9 + style * 0.065 - phase * 0.24) {
      time = 0;
      turn++;
      cx = Math.min(530, Math.max(190, x));
      cy = Math.min(790, Math.max(590, y));
    }
  }
  const wind = () => Math.min(1, time / 1.36);
  function cast(g: G | null, x: number, y: number, phase: number) {
    const fire = time >= 1.36,
      t = Math.min(1, (time - 1.36) / 1.05),
      dir = turn % 2 ? 1 : -1;
    const a = turn * 1.17 + face;
    let touched = false;
    if (time > 2.41) return false;
    const count =
      final && phase === 2 ? path.length / 2 : 2 + (style % 4) + phase;
    const radius = final && phase === 2 ? 22 : 27;
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1),
        j = u * 2 - 1;
      let px = cx,
        py = cy;
      const z = Math.max(0, t),
        v = dir * (z - 0.5) * 2;
      if (final && phase === 2) {
        px += dir * path[i * 2] * (1.2 + z) + v * 70;
        py += path[i * 2 + 1] * (1.08 + z * 0.4);
      } else {
        switch ((type + phase * 4) % 15) {
          case 0:
            px += j * 152;
            py = 495 + 335 * z;
            break;
          case 1:
            px = 360 + v * 302;
            py += j * 101 + 44 * sin(z * 6);
            break;
          case 2:
            px += j * (260 - 206 * z);
            py = 550 + 218 * u;
            break;
          case 3:
            px += 190 * cos(a + u * 5 + v);
            py += 100 * sin(a + u * 5 + v);
            break;
          case 4:
            px += j * 122 + 80 * sin(z * 6 + a);
            py = 830 - 318 * z;
            break;
          case 5:
            px = 112 + u * 496;
            py += 137 * sin(v * 3 + i);
            break;
          case 6:
            px += j * (95 + z * 169);
            py += v * 99;
            break;
          case 7:
            px = 360 + v * 310;
            py = 530 + Math.abs(j) * 242;
            break;
          case 8:
            px += j * 162;
            py += v * 133 * (i % 2 ? 1 : -1);
            break;
          case 9:
            px += 154 * sin(v * 2 + i);
            py = 545 + 235 * u;
            break;
          case 10:
            px += 208 * cos(u * 4 + v + a);
            py += 153 * sin(u * 4 + v + a);
            break;
          case 11:
            px = 117 + 482 * u;
            py = 554 + z * z * 255;
            break;
          case 12:
            px += j * 141 + v * 95;
            py += 99 * cos(i + z * 3);
            break;
          case 13:
            px += 188 * j * z;
            py += 118 * cos(z * 5 + i);
            break;
          case 14:
            px = 360 + dir * 244 * cos(z * 3 + u);
            py = 684 + 110 * sin(z * 8 + i);
            break;
        }
      }
      px = Math.min(672, Math.max(48, px));
      py = Math.min(874, Math.max(521, py));
      if (fire && Math.hypot(px - x, py - y) < radius + 7) touched = true;
      if (g) {
        if (!fire) {
          ring(g, px, py, radius + 9, "#ffb29a", wind());
          line(g, px, py - 13, px, py + 1, "#ff7759", 6);
          oval(g, px, py + 10, 3, 3, "white");
        } else {
          oval(g, px, py, radius + 8, radius + 8, "#ff224055");
          oval(g, px, py, radius, radius, "#b4143f");
          ring(g, px, py, radius, "#ff8165");
          for (let k = -1; k <= 1; k += 2)
            line(g, px - 9, py - 9 * k, px + 9, py + 9 * k, "#fff2cc", 5);
        }
      }
    }
    return touched;
  }
  return { update, cast, wind, reset };
}
