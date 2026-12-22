import { line, oval, ring, slab, type G } from "./field";

const warnings = [1.55, 1.62, 1.72];
const live = [1.18, 1.18, 1.45];
const tint = ["#fd627b", "#ffc24d", "#69d8ff"];
const rim = "#fff3cd";

function culture(g: G, x: number, y: number, r: number, phase: number, spin: number) {
  const ink = tint[phase];
  for (let j = 0; j < 8; j++) {
    const angle = j * Math.PI / 4 + spin;
    const dx = Math.cos(angle) * r, dy = Math.sin(angle) * r;
    line(g, x, y, x + dx * 1.18, y + dy * 1.18, ink, r * .21);
    oval(g, x + dx * 1.18, y + dy * 1.18, r * .19, r * .17, ink);
  }
  oval(g, x + 3, y + 6, r * 2.18, r * 2.06, "#1e1534");
  oval(g, x, y, r * 2, r * 1.94, ink);
  oval(g, x - r * .24, y - r * .36, r * 1.25, r * .87, "#ffffff84");
  oval(g, x + r * .13, y + r * .13, r * 1.3, r * 1.22, "#472345ab");
  oval(g, x - r * .25, y - r * .04, r * .34, r * .43, rim);
  oval(g, x + r * .28, y - r * .04, r * .34, r * .43, rim);
}

export function plagueAssault() {
  let age = 0, turn = 0, warning = warnings[0], trackedY = 710;
  function reset() {
    age = turn = 0;
    warning = warnings[0];
    trackedY = 710;
  }
  function update(dt: number, _x: number, y: number, phase: number) {
    warning = warnings[phase];
    if (!age) trackedY = Math.min(825, Math.max(626, y));
    age += dt;
    if (age > warning + live[phase] + .69) {
      age = 0;
      turn++;
    }
  }
  const wind = () => Math.min(1, age / warning);
  function cast(g: G | null, x: number, y: number, phase: number) {
    if (age >= warning + live[phase]) return false;
    const firing = age >= warning;
    const t = firing ? (age - warning) / live[phase] : 0;
    let hit = false;
    if (phase === 0) {
      // Three red cultures leap across adjacent bays. Their landing shadows
      // remain visible during the flight.
      const dir = turn % 2 ? -1 : 1;
      for (let j = 0; j < 3; j++) {
        const start = 147 + 214 * j - 42 * dir;
        const end = start + 84 * dir;
        const u = start + 84 * dir * t;
        const v = trackedY - Math.sin(Math.PI * t) * 159;
        if (firing && Math.hypot(x - u, y - v) < 38) hit = true;
        if (g) {
          line(g, start, trackedY, end, trackedY, "#ff78977a", 5);
          ring(g, end, trackedY, 28, firing ? rim : tint[0], firing ? t : wind());
          culture(g, u, v, 27, 0, age * 3 + j);
        }
      }
    } else if (phase === 1) {
      // Each yellow culture divides into a pair on nearby rails. The two
      // families leave the center row open.
      for (let family = -1; family <= 1; family += 2) {
        for (let daughter = -1; daughter <= 1; daughter += 2) {
          const u = 360 + (51 + 234 * t) * family;
          const v = 708 + family * 120 + daughter * 44 * t;
          if (firing && Math.hypot(x - u, y - v) < 36) hit = true;
          if (g) {
            line(g, 360 + 51 * family, 708 + family * 120, 360 + 285 * family,
              708 + family * 120 + daughter * 44, "#ffdb7b7c", 5);
            culture(g, u, v, 29 - 8 * t, 1, age * 2.6);
          }
        }
      }
    } else {
      // The blue stage alternates sealed doors in an advancing cold front.
      // Frost and its hitbox share the edge and taper during recovery.
      const front = 507 + t * 414;
      for (let j = 0; j < 6; j++) {
        const u = 105 + j * 102;
        if ((j + turn) % 3 === 1) {
          if (g) ring(g, u, firing ? front : 538, 22, "#a6ffd8", 1);
          continue;
        }
        if (firing && Math.abs(x - u) < 51 && Math.abs(y - front) < 35) hit = true;
        if (g) {
          if (firing) {
            slab(g, u - 51, front - 29, 102, 58, "#387fb4e8", 7);
            line(g, u - 47, front - 23, u + 47, front - 23, rim, 4);
            line(g, u - 22, front + 22, u + 21, front - 18, "#bbf5ff", 2);
          } else {
            line(g, u, 539, u, 902, "#6edcff75", 6);
            ring(g, u, 538, 22, tint[2], wind());
          }
        }
      }
    }
    return hit;
  }
  return { reset, update, cast, wind };
}

export function drawPlague(g: G, age: number, phase: number, hit: number, wind: number) {
  g.save();
  g.translate(0, 12 * Math.sin(age * 3) - hit * 22);
  const reach = 70 + phase * 28 + wind * 16;
  for (let j = 0; j < 6; j++) {
    const angle = age * (.67 + phase * .22) + j * Math.PI / 3;
    const x = Math.cos(angle) * reach, y = Math.sin(angle) * (83 + phase * 8);
    line(g, 0, 0, x, y, tint[phase], 9);
    culture(g, x, y, 20 + wind * 5, (phase + j) % 3, age * 2 + j);
  }
  culture(g, 0, 0, 64 + wind * 9, phase, -age * 1.45);
  if (phase === 2) {
    slab(g, -44, -85, 88, 21, "#97dafa", 7);
    line(g, -42, -82, 42, -82, rim, 5);
  }
  ring(g, 0, 0, reach + 13, hit > 0 ? "#fffde3" : tint[phase], Math.max(wind, hit));
  g.restore();
}
