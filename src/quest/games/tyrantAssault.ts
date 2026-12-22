import { line, oval, ring, slab, type G } from "./field";

const windups = [1.45, 1.62, 1.7];
const active = [1.12, 1.38, 1.84];
const iron = "#474262", shadow = "#191627", red = "#ff604d";
const light = "#ffdc90", brass = "#bd795b", mint = "#75f6cd";

export const tyrantOrders = [
  "Use the cover switch, then leave cover to hit the slit",
  "Rise beneath the lift to break the shield",
  "Carry the charge between the live terminals",
] as const;

export function tyrantAssault() {
  let age = 0, turn = 0, lane = 2, warning = windups[0];
  function reset() {
    age = turn = 0;
    lane = 2;
    warning = windups[0];
  }
  function update(dt: number, x: number, y: number, phase: number) {
    warning = windups[phase];
    if (!age)
      lane = phase === 1
        ? Math.max(0, Math.min(4, Math.round((x - 112) / 124)))
        : y > 716 ? 1 : 0;
    age += dt;
    if (age > warning + active[phase] + .72) {
      age = 0;
      turn++;
    }
  }
  const wind = () => Math.min(1, age / warning);
  function cast(g: G | null, x: number, y: number, phase: number) {
    if (age > warning + active[phase]) return false;
    const live = age >= warning;
    const t = live ? (age - warning) / active[phase] : 0;
    const reverse = turn % 2 > 0;
    let hit = false;
    if (phase === 0) {
      // Two gunners fire from one side. Their tracers never cover the
      // clear crossing between the firing deck and ground level.
      const source = reverse ? 698 : 22;
      for (let n = 0; n < 2; n++) {
        const gunY = 594 + lane * 195 + n * 47;
        const muzzle = source + (reverse ? -27 : 27);
        if (g) {
          slab(g, source - 18, gunY - 17, 36, 33, iron, 5);
          line(g, muzzle, gunY, 720 - muzzle, gunY, "#f7776860", 4);
          ring(g, muzzle, gunY, 16, live ? red : light, 2);
        }
        if (!live) continue;
        for (let shot = 0; shot < 3; shot++) {
          const sweep = t * 1.55 - shot * .23 - n * .11;
          if (sweep < 0 || sweep > 1) continue;
          const u = reverse ? 690 - 660 * sweep : 30 + 660 * sweep;
          if (Math.abs(x - u) < 43 && Math.abs(y - gunY) < 22) hit = true;
          if (g) {
            line(g, u + (reverse ? 38 : -38), gunY, u, gunY, red, 13);
            oval(g, u, gunY, 29, 13, light);
          }
        }
      }
    } else if (phase === 1) {
      // The bombardment locks on, then drops at the selected column
      // and its neighbors. The crosspiece marks each individual lane.
      for (let n = -1; n <= 1; n++) {
        const column = lane + n;
        if (column < 0 || column > 4) continue;
        const u = 112 + column * 124;
        const fall = t * 1.56 - Math.abs(n) * .31;
        if (g) {
          line(g, u, 507, u, 884, "#f464586c", 5);
          ring(g, u, 884, 24, live ? red : light, 2);
        }
        if (!live || fall < 0 || fall > 1) continue;
        const v = 480 + fall * fall * 400;
        if (Math.abs(x - u) < 31 && Math.abs(y - v) < 49) hit = true;
        if (g) {
          line(g, u, v - 66, u, v, red, 17);
          slab(g, u - 13, v - 17, 26, 39, brass, 7);
          oval(g, u, v + 17, 20, 15, light);
        }
      }
    } else {
      // Armored crawlers sweep opposite decks, moving and
      // turning independently. The middle catwalk stays open.
      for (let n = 0; n < 2; n++) {
        const v = 600 + 214 * n;
        const dir = (n === 0) !== reverse ? 1 : -1;
        const step = t * 1.26 - n * .20;
        const gate = 360 - dir * 299;
        if (g) {
          line(g, 55, v + 31, 665, v + 31, "#f4aa726d", 6);
          ring(g, gate, v, 29, live ? red : light, 3);
        }
        if (!live || step < 0 || step > 1) continue;
        const u = gate + dir * 598 * step;
        if (Math.abs(x - u) < 61 && Math.abs(y - v) < 34) hit = true;
        if (g) {
          slab(g, u - 55, v - 22, 110, 48, shadow, 17);
          slab(g, u - 43, v - 32, 86, 35, iron, 8);
          line(g, u - 6, v - 32, u + dir * 56, v - 32, brass, 10);
          for (let wheel = -1; wheel < 2; wheel++) {
            ring(g, u + wheel * 34, v + 11, 12, red, 3);
            line(g, u + wheel * 34, v + 11, u + wheel * 34 + 8 * Math.sin(t * 65), v + 11 + 8 * Math.cos(t * 65), light, 2);
          }
        }
      }
    }
    return hit;
  }
  return { update, cast, wind, reset };
}

export function drawTyrant(g: G, age: number, phase: number, hit: number, wind: number) {
  g.save();
  g.translate(0, 7 * Math.sin(age * 3) - hit * 16);
  for (let side = -1; side <= 1; side += 2) {
    const x = side * 103;
    g.save();
    g.translate(x, 18);
    g.rotate(side * (.13 + .45 * wind + .08 * Math.sin(age * 6)));
    slab(g, -39, -64, 78, 103, iron, 12);
    slab(g, -25, -56, 50, 31, brass, 4);
    for (let n = -1; n <= 1; n++) {
      const y = n * 19 + 26;
      slab(g, -29, y, 58, 23 + phase * 10, shadow, 6);
      line(g, -20, y + 7, 19, y + 7, wind > .65 ? red : light, 5);
    }
    g.restore();
  }
  slab(g, -93, -72, 186, 156, shadow, 22);
  slab(g, -77, -85, 154, 131, iron, 17);
  for (let n = -1; n <= 1; n++) {
    const x = n * 44;
    slab(g, x - 18, -105, 36, 54, brass, 4);
    slab(g, x - 14, -97, 28, 7, light, 2);
  }
  slab(g, -67, -26, 134, 28, shadow, 5);
  line(g, -53, -13, 53, -13, hit > 0 ? light : red, 7 + 4 * wind);
  const core = 18 + Math.sin(age * 9) * 2;
  ring(g, 0, 39, 27, wind > .65 ? red : brass, 5);
  oval(g, 0, 39, core, core, phase === 2 ? mint : light);
  for (let n = 0; n <= phase; n++) {
    const f = (age + n * .36) % 1;
    oval(g, (n - 1) * 36, 70 + f * 28, 10 + 14 * f, 13 + 21 * f, "#ff845b75");
  }
  g.restore();
}
