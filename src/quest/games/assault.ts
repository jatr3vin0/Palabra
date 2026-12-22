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

// Each silhouette faces up before it is turned along its flight path.
const volleys = [
  [0, -.94, .44, -.42, .45, .21, .12, .8, -.19, .36, -.55, .17, -.41, -.43], // Lobo fang
  [0, -.88, .38, -.65, .83, -.15, .63, .02, .46, .5, .25, .36, 0, .85, -.25, .36, -.65, .49, -.52, -.25], // Cuervo feather
  [0, -.34, .42, -.38, .7, -.8, .81, -.34, .61, .37, .32, .77, -.32, .77, -.61, .37, -.81, -.34, -.7, -.8, -.42, -.38], // Toro horns
  [0, -.92, .24, -.63, .64, -.7, .55, -.27, .88, 0, .58, .26, .64, .66, .23, .55, 0, .92, -.23, .55, -.64, .66, -.58, .26, -.88, 0, -.55, -.27, -.64, -.7, -.24, -.63], // León sun
  [0, -.99, .21, -.36, .58, .22, .29, .82, 0, .48, -.29, .82, -.58, .22, -.21, -.36], // Avispa stinger
  [0, -.92, .48, -.45, .82, .1, .42, .06, .47, .51, 0, .87, -.47, .51, -.42, .06, -.82, .1, -.48, -.45], // Basilisco scale
  [0, -.36, .52, -.85, .86, -.48, .48, -.25, .67, .13, .45, .75, -.45, .75, -.67, .13, -.48, -.25, -.86, -.48, -.52, -.85], // Cangrejo claw
  [0, -.93, .56, -.32, .64, .18, .85, .23, .53, .7, -.53, .7, -.85, .23, -.64, .18, -.56, -.32], // Jabalí wedge
  [0, -.92, .45, -.39, .9, 0, .45, .39, 0, .92, -.45, .39, -.9, 0, -.45, -.39], // Vigía eye
  [.68, -.72, .17, .17, .52, .83, .07, .91, -.61, .2, -.74, -.54, -.42, -.83, -.22, -.17], // Mantis scythe
  [-.59, -.84, .59, -.84, .38, -.47, .11, 0, .38, .47, .59, .84, -.59, .84, -.38, .47, -.11, 0, -.38, -.47], // Reloj hourglass
  [-.77, -.67, -.41, -.67, -.41, -.43, -.15, -.43, -.15, -.73, .15, -.73, .15, -.43, .41, -.43, .41, -.67, .77, -.67, .6, .63, -.6, .63], // Muralla battlement
  [0, -.9, .58, -.38, .63, .05, .38, .83, .2, .39, 0, .91, -.2, .39, -.38, .83, -.63, .05, -.58, -.38], // Calamar ink
  [0, -.9, .51, -.52, .66, .15, .82, .77, .18, .48, -.09, .91, -.24, .43, -.82, .77, -.66, .15, -.51, -.52], // Espectro spirit
  [0, -.92, .6, -.48, .39, -.06, .21, .04, .38, .68, .08, .91, -.29, .59, -.13, .21, -.61, -.05, -.34, -.36], // Áspid coil
] as const;

function volleyMark(g: G, family: number, x: number, y: number,
    radius: number, heading: number, tint: string, live: boolean) {
  const contour = volleys[family];
  g.save();
  g.translate(x, y);
  g.rotate(heading);
  g.beginPath();
  g.moveTo(contour[0] * radius, contour[1] * radius);
  for (let i = 2; i < contour.length; i += 2)
    g.lineTo(contour[i] * radius, contour[i + 1] * radius);
  g.closePath();
  if (live) {
    g.fillStyle = tint;
    g.fill();
  }
  g.strokeStyle = live ? "#fff0cd" : "#ffe7b6";
  g.lineWidth = live ? 2.5 : 2;
  g.stroke();
  g.restore();
}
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
  const contactRadius = reach + 7;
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
  const samples = 48;
  const dashSteps = 4;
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
    const opacity = g.globalAlpha;
    // The lane shows the swept contact width, including the player's margin.
    // Stroke all paths together so intersections keep the same opacity.
    g.globalAlpha = opacity * (0.14 + 0.12 * wind());
    g.strokeStyle = "#ffac70";
    g.lineWidth = contactRadius * 2;
    g.lineCap = g.lineJoin = "round";
    g.beginPath();
    for (let i = 0; i < count; i++) {
      const start = i * stride;
      g.moveTo(routes[start], routes[start + 1]);
      for (let j = 1; j <= samples; j++) {
        const at = start + j * 2;
        g.lineTo(routes[at], routes[at + 1]);
      }
    }
    g.stroke();

    g.globalAlpha = opacity * 0.76;
    g.strokeStyle = "#ffc29a";
    g.lineWidth = 4;
    g.beginPath();
    for (let i = 0; i < count; i++) {
      const start = i * stride;
      for (let j = 0; j < samples; j += dashSteps * 2) {
        const at = start + j * 2;
        g.moveTo(routes[at], routes[at + 1]);
        for (let k = at + 2; k <= at + dashSteps * 2; k += 2)
          g.lineTo(routes[k], routes[k + 1]);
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
    const collisionRadius = final ? radius + 7 : contactRadius;
    if (!fire && g && !final && phase === 0) paintRoute(g, count, dir, a);
    for (let i = 0; i < count; i++) {
      locate(i, count, t, dir, a, phase);
      if (fire && Math.hypot(px - x, py - y) < collisionRadius) touched = true;
      if (g) {
        if (!fire) {
          ring(g, px, py, radius + 9, final ? "#ffb29a" : tint, wind());
          if (final) {
            line(g, px, py - 13, px, py + 1, "#ff7759", 6);
            oval(g, px, py + 10, 3, 3, "white");
          } else {
            const centerX = px, centerY = py;
            locate(i, count, 0.12, dir, a, phase);
            const heading = Math.atan2(py - centerY, px - centerX) + Math.PI / 2;
            volleyMark(g, type, centerX, centerY, radius * 0.62, heading, tint, false);
          }
        } else {
          let heading = 0;
          if (!final) {
            const headX = px, headY = py;
            if (t > 0) {
              locate(i, count, Math.max(0, t - 0.14), dir, a, phase);
              line(g, px, py, headX, headY, wakeGlow, radius * 1.1);
              line(g, px, py, headX, headY, wakeCore, radius * 0.34);
              heading = Math.atan2(headY - py, headX - px) + Math.PI / 2;
            } else {
              locate(i, count, 0.12, dir, a, phase);
              heading = Math.atan2(py - headY, px - headX) + Math.PI / 2;
            }
            px = headX;
            py = headY;
          }
          oval(g, px, py, radius + 8, radius + 8, "#ff224055");
          oval(g, px, py, radius, radius, "#b4143f");
          ring(g, px, py, radius, final ? "#ff8165" : tint);
          if (final) {
            for (let k = -1; k <= 1; k += 2)
              line(g, px - 9, py - 9 * k, px + 9, py + 9 * k, "#fff2cc", 5);
          } else {
            g.strokeStyle = "#ffd2a6";
            g.lineWidth = 2;
            g.beginPath();
            g.arc(px, py, contactRadius, 0, 2 * Math.PI);
            g.stroke();
            volleyMark(g, type, px, py, radius * 0.87, heading, tint, true);
          }
        }
      }
    }
    return touched;
  }
  function incoming(x: number, y: number, phase: number) {
    if (final || phase !== 0) return false;
    const horizon = .56;
    const untilFire = warning - time;
    if (untilFire > horizon || untilFire < -active) return false;
    const first = Math.max(0, -untilFire / active);
    const last = Math.min(1, (horizon - untilFire) / active);
    const count = 2 + style % 4;
    const dir = turn % 2 ? 1 : -1;
    const a = turn * 1.17 + face;
    const limit = contactRadius * contactRadius;
    const steps = Math.max(1, Math.ceil((last - first) * samples));
    for (let i = 0; i < count; i++) {
      for (let j = 0; j <= steps; j++) {
        locate(i, count, first + (last - first) * j / steps, dir, a, phase);
        const dx = px - x, dy = py - y;
        if (dx * dx + dy * dy < limit) return true;
      }
    }
    return false;
  }
  return { update, cast, wind, reset, incoming };
}
