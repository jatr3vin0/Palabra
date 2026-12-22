import { line, ring, oval, type G } from "./field";
import type { journey } from "./pilgrimage";
import { outline } from "./effigy";
import { despairAssault } from "./despairAssault";
import { ramAssault } from "./ramAssault";
import { colossusAssault } from "./colossusAssault";
import { accuserAssault } from "./accuserAssault";
import { cometAssault } from "./cometAssault";
import { falseLightAssault } from "./falseLightAssault";
import { idolAssault } from "./idolAssault";
import { plagueAssault } from "./plagueAssault";
import { demasAssault } from "./demasAssault";
import { leviathanAssault } from "./leviathanAssault";
import { drainAssault } from "./drainAssault";
import { tyrantAssault } from "./tyrantAssault";
import { raptorAssault } from "./raptorAssault";
import { scribeAssault } from "./scribeAssault";
import { messengerAssault } from "./messengerAssault";
import { weaverAssault } from "./weaverAssault";
import { twinsAssault } from "./twinsAssault";
import { merchantAssault } from "./merchantAssault";
import { mantisAssault } from "./mantisAssault";
const { sin, cos } = Math;
// Telegraph, live time, recovery and radius. Longer casts trade distance
// for warning instead of simply punishing the same reaction time.
const faults = [
  [1.55, 0.86, 0.56, 28, "#ff7658"], // orgullo
  [1.67, 1.22, 0.48, 29, "#f2ab61"], // pereza
  [1.39, 1.08, 0.64, 23, "#ff947e"], // duda
  [1.46, 0.93, 0.73, 24, "#ff9383"], // temor
  [1.31, 0.82, 0.64, 29, "#ff6054"], // ira
  [1.52, 1.04, 0.62, 25, "#ffc479"], // vanidad
  [1.4, 1.12, 0.58, 25, "#ff8f65"], // engaño
  [1.48, 1.14, 0.59, 28, "#ffa44f"], // avaricia
  [1.63, 1.09, 0.65, 27, "#fca2ad"], // oscuridad
  [1.42, 1.16, 0.61, 24, "#ffa572"], // envidia
] as const;
// A cast runs independently of player scoring. Both the warning and the
// collision pass use the same coordinates, including a boss's own silhouette.
export function assault(visit: ReturnType<typeof journey>) {
  if (visit.id === "bloques" && visit.slot === 24) return mantisAssault();
  if (visit.id === "barriles" && visit.slot >= 150) return despairAssault();
  if (visit.id === "invasores" && visit.slot >= 150) return ramAssault();
  if (visit.id === "honda" && visit.slot >= 150) return colossusAssault();
  if (visit.id === "escuadron" && visit.slot >= 150) return accuserAssault();
  if (visit.id === "meteoros" && visit.slot >= 150) return cometAssault();
  if (visit.id === "neon" && visit.slot >= 150) return falseLightAssault();
  if (visit.id === "columnas" && visit.slot >= 150) return idolAssault();
  if (visit.id === "pildoras" && visit.slot >= 150) return plagueAssault();
  if (visit.id === "gemas" && visit.slot >= 150) return demasAssault();
  if (visit.id === "burbujas" && visit.slot >= 150) return leviathanAssault();
  if (visit.id === "tuberias" && visit.slot >= 150) return drainAssault();
  if (visit.id === "comando" && visit.slot >= 150) return tyrantAssault();
  if (visit.id === "defensor" && visit.slot >= 150) return raptorAssault();
  if (visit.id === "deletrea" && visit.slot >= 150) return scribeAssault();
  if (visit.id === "frases" && visit.slot >= 150) return messengerAssault();
  if (visit.id === "conecta" && visit.slot >= 150) return weaverAssault();
  if (visit.id === "parejas" && visit.slot >= 150) return twinsAssault();
  if (visit.id === "bandejas" && visit.slot >= 150) return merchantAssault();
  const path = outline(visit),
    final = visit.slot >= 150;
  const face = final ? visit.slot - 150 : visit.family,
    type = final ? face % 15 : visit.family;
  const style = final ? Math.floor(face / 5) % 10 : visit.organ;
  const [windup, discharge, recovery, reach, tint] = faults[style];
  const warning = final ? 1.36 : windup;
  const active = final ? 1.05 : discharge;
  const wakeGlow = tint + "52", wakeCore = tint + "a0";
  let time = 0,
    turn = 0,
    cx = 360,
    cy = 685;
  function reset() {
    time = 0;
    turn = 0;
    routeTurn = -1;
  }
  function update(dt: number, x: number, y: number, phase: number) {
    time += dt;
    const cycle = final
      ? 2.9 + style * 0.065 - phase * 0.24
      : warning + active + recovery;
    if (time > cycle) {
      time = 0;
      turn++;
      cx = Math.min(530, Math.max(190, x));
      cy = Math.min(790, Math.max(590, y));
    }
  }
  const wind = () => Math.min(1, time / warning);
  let px = 0, py = 0;
  function locate(i: number, count: number, t: number, dir: number, a: number, phase: number) {
    const u = i / (count - 1),
      j = u * 2 - 1;
    px = cx;
    py = cy;
    const z = !final && style === 4 ? t * t : t,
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
    if (!final) {
      const alternate = i % 2 ? -1 : 1;
      switch (style) {
        case 0: // Spread from a regal marching front.
          px += 43 * j * t;
          break;
        case 1: // The heavy volley rolls down and settles late.
          py += 65 * t * t - 31;
          break;
        case 2: // Alternate crisscrossing scouts.
          px += alternate * 76 * sin(t * Math.PI);
          py -= alternate * 21;
          break;
        case 3: // Recoil upward from the aim point.
          py -= 81 * sin((t * Math.PI) / 2);
          px += j * 39 * t;
          break;
        case 4: // The accelerated charge bears down on the target.
          py += 58 * z;
          break;
        case 5: // Counterparts sweep in opposite directions.
          px = 360 + (px - 360) * alternate;
          py += alternate * 42 * t;
          break;
        case 6: // Each lane takes a visible second bend.
          px += 58 * sin(t * Math.PI * 2 + i * 0.7);
          break;
        case 7: // Closing claws pull toward the point marked before firing.
          px += (cx - px) * (0.08 + 0.5 * t);
          py += (cy - py) * 0.38 * t;
          break;
        case 8: // A low shadow closes upward from both sides.
          px += dir * 36 * t;
          py += 58 - 118 * t;
          break;
        case 9: // An echo follows each leading shot on an offset path.
          px += alternate * 58 * (1 - t);
          py += alternate * 46 * (1 - t);
          break;
      }
    }
    px = Math.min(672, Math.max(48, px));
    py = Math.min(874, Math.max(521, py));
  }
  // The warning samples the same track as the live hitbox. Keep one small
  // buffer per regular guardian and rebuild it only when the volley changes.
  const samples = 12;
  const routes = final ? undefined : new Float64Array((2 + (style % 4)) * (samples + 1) * 2);
  let routeTurn = -1;
  function paintRoute(g: G, count: number, dir: number, a: number) {
    if (!routes) return;
    const stride = (samples + 1) * 2;
    if (routeTurn !== turn) {
      for (let i = 0; i < count; i++) {
        for (let step = 0; step <= samples; step++) {
          const at = i * stride + step * 2;
          locate(i, count, step / samples, dir, a, 0);
          routes[at] = px;
          routes[at + 1] = py;
        }
      }
      routeTurn = turn;
    }
    g.save();
    g.globalAlpha *= 0.68;
    g.strokeStyle = "#ffc29a";
    g.lineWidth = 4;
    g.lineCap = "round";
    g.beginPath();
    for (let i = 0; i < count; i++) {
      const start = i * stride;
      for (let j = 0; j < samples; j += 2) {
        const at = start + j * 2;
        g.moveTo(routes[at], routes[at + 1]);
        g.lineTo(routes[at + 2], routes[at + 3]);
      }
      const end = start + samples * 2;
      const x = routes[end], y = routes[end + 1];
      const dx = x - routes[end - 2], dy = y - routes[end - 1];
      const length = Math.hypot(dx, dy);
      if (length > 1) {
        const backX = dx * 10 / length, backY = dy * 10 / length;
        g.moveTo(x - backX + backY * 0.6, y - backY - backX * 0.6);
        g.lineTo(x, y);
        g.lineTo(x - backX - backY * 0.6, y - backY + backX * 0.6);
      }
    }
    g.stroke();
    g.restore();
  }

  function cast(g: G | null, x: number, y: number, phase: number) {
    const fire = time >= warning,
      t = Math.min(1, Math.max(0, (time - warning) / active)),
      dir = turn % 2 ? 1 : -1;
    const a = turn * 1.17 + face;
    let touched = false;
    if (time > warning + active) return false;
    const count =
      final && phase === 2 ? path.length / 2 : 2 + (style % 4) + phase;
    const radius = final ? (phase === 2 ? 22 : 27) : reach;
    if (!fire && g && !final && phase === 0) paintRoute(g, count, dir, a);
    for (let i = 0; i < count; i++) {
      locate(i, count, t, dir, a, phase);
      if (fire && Math.hypot(px - x, py - y) < radius + 7) touched = true;
      if (g) {
        if (!fire) {
          ring(g, px, py, radius + 9, final ? "#ffb29a" : tint, wind());
          if (!final && (style === 2 || style === 5 || style === 9))
            line(g, px - 10, py - 7, px + 10, py + 7, tint, 5);
          else line(g, px, py - 13, px, py + 1, "#ff7759", 6);
          oval(g, px, py + 10, 3, 3, "white");
        } else {
          if (!final && t > 0) {
            const headX = px, headY = py;
            locate(i, count, Math.max(0, t - 0.14), dir, a, phase);
            line(g, px, py, headX, headY, wakeGlow, radius * 1.1);
            line(g, px, py, headX, headY, wakeCore, radius * 0.34);
            px = headX;
            py = headY;
          }
          oval(g, px, py, radius + 8, radius + 8, "#ff224055");
          oval(g, px, py, radius, radius, "#b4143f");
          ring(g, px, py, radius, final ? "#ff8165" : tint);
          for (let k = -1; k <= 1; k += 2)
            line(g, px - 9, py - 9 * k, px + 9, py + 9 * k, "#fff2cc", 5);
        }
      }
    }
    return touched;
  }
  return { update, cast, wind, reset };
}
