import { line, oval, ring, slab, type G } from "./field";

const warnings = [1.52, 1.65, 1.74];
const active = [1.28, 1.16, 1.49];
const gold = "#ffc769";
const hot = "#f77756";
const pale = "#fff1b5";
const stone = "#544760";

export const oreOrders = [
  "Break the ore and catch the shard",
  "Move the ore cart along its track",
  "Intercept the bouncing ore",
] as const;

const shuttle = (f: number, index: number) => 1 - Math.abs((f * .95 + index * .73) % 2 - 1);
export const oreX = (f: number, index: number) => 98 + 524 * shuttle(f, index);
export const oreY = (f: number, index: number) =>
  777 - 160 * Math.abs(Math.sin(shuttle(f, index) * 2 * Math.PI));

function rock(g: G, x: number, y: number, r: number, rotation: number, bright = false) {
  g.save();
  g.translate(x, y);
  g.rotate(rotation);
  g.beginPath();
  g.moveTo(0, -r);
  g.lineTo(r * .78, -r * .48);
  g.lineTo(r, r * .28);
  g.lineTo(r * .33, r * .83);
  g.lineTo(-r * .66, r * .73);
  g.lineTo(-r * .93, -r * .22);
  g.closePath();
  g.fillStyle = bright ? gold : stone;
  g.fill();
  g.strokeStyle = "#261a30";
  g.lineWidth = 3;
  g.stroke();
  g.beginPath();
  g.moveTo(0, -r);
  g.lineTo(r * .78, -r * .48);
  g.lineTo(r * .68, .04 * r);
  g.lineTo(-r * .14, -r * .28);
  g.lineTo(-r * .93, -r * .22);
  g.closePath();
  g.fillStyle = bright ? pale : "#986f84";
  g.fill();
  line(g, -r * .48, r * .51, r * .57, -r * .20, bright ? "#d4893e" : "#c99578", r * .19);
  g.restore();
}

export function oreCart(g: G, x: number, y: number, dir: number, light: string) {
  slab(g, x - 37, y - 13, 74, 30, "#7b4b47", 5);
  line(g, x - 36, y - 13, x + 36, y - 13, light, 5);
  oval(g, x - 22, y + 17, 17, 17, "#1a1727");
  oval(g, x + 22, y + 17, 17, 17, "#1a1727");
  rock(g, x + 7 * dir, y - 21, 18, .3 * dir, true);
  rock(g, x - 16 * dir, y - 18, 14, -.37 * dir);
}

export function demasAssault() {
  let age = 0, turn = 0, warning = warnings[0], track = 1, slot = 2;
  function reset() {
    age = turn = 0;
    warning = warnings[0];
    track = 1;
    slot = 2;
  }
  function update(dt: number, x: number, y: number, phase: number) {
    warning = warnings[phase];
    if (age === 0) {
      track = Math.max(0, Math.min(2, Math.round((y - 571) / 131)));
      slot = Math.max(1, Math.min(4, Math.round((x - 105) / 102)));
    }
    age += dt;
    if (age > warning + active[phase] + .63) {
      age = 0;
      turn++;
    }
  }
  const wind = () => Math.min(1, age / warning);
  function cast(g: G | null, x: number, y: number, phase: number) {
    if (age >= warning + active[phase]) return false;
    const firing = age >= warning;
    const t = firing ? (age - warning) / active[phase] : 0;
    const dir = turn % 2 ? -1 : 1;
    let hit = false;
    if (phase === 0) {
      // A coupled ore train takes just one of the three marked tracks.
      const v = 571 + track * 131;
      for (let n = 0; n < 3; n++)
        if (g) {
          const rail = 571 + n * 131;
          const ink = track === n ? hot : "#879aaa53";
          line(g, 51, rail - 25, 672, rail - 25, ink, 4);
          line(g, 51, rail + 27, 672, rail + 27, ink, 4);
        }
      for (let i = 0; i < 3; i++) {
        const u = 360 + dir * (820 * t - 378 - 91 * i);
        if (firing && Math.abs(x - u) < 41 && Math.abs(y - v) < 40) hit = true;
        if (g) oreCart(g, u, v, dir, firing ? pale : hot);
      }
      if (g && !firing) ring(g, 360 - dir * 263, v, 29, gold, wind());
    } else if (phase === 1) {
      // Both counterweights follow their marked shafts, one on the
      // captured lane and one on the far side of the gap.
      for (let i = 0; i < 2; i++) {
        const lane = i ? (slot + (dir > 0 ? 2 : 4)) % 6 : slot;
        const u = 105 + 102 * lane;
        const v = 511 + t * (433 - i * 37) - i * 92;
        if (firing && Math.abs(x - u) < 46 && Math.abs(y - v) < 42) hit = true;
        if (g) {
          line(g, u, 503, u, firing ? v : 908, firing ? "#f4c15aa1" : "#fb805f7a", 7);
          rock(g, u, v, 43, dir * (age + i) * .6, true);
          ring(g, u, 905, 23, i ? hot : pale, firing ? t : wind());
        }
      }
    } else {
      // The rubble breaks against the ridge on both sides. Its mouth
      // stays open, but changes lanes between cave-ins.
      const mouth = 224 + ((slot + turn) % 4) * 88;
      const z = Math.sin(t * Math.PI);
      for (let row = 0; row < 4; row++) {
        const v = 554 + row * 98;
        if (g) ring(g, mouth, v, 16, "#82ffe3", firing ? 1 - .4 * z : wind());
        for (let side = -1; side <= 1; side += 2) {
          const edge = side > 0 ? 750 : -30;
          const u = edge + ((mouth + side * (69 + row * 7)) - edge) * z;
          const r = 35 + row * 2;
          if (firing && Math.hypot(x - u, y - v) < r + 6) hit = true;
          if (g) {
            if (!firing) line(g, edge, v, mouth + side * (69 + row * 7), v, "#f8896575", 5);
            rock(g, u, v, r, side * (row + t * 4), row % 2 === 0);
          }
        }
      }
    }
    return hit;
  }
  return { update, cast, wind, reset };
}

export function drawDemas(g: G, age: number, phase: number, hit: number, wind: number) {
  g.save();
  g.translate(0, -hit * 20 + Math.sin(age * 2.7) * 7);
  for (let side = -1; side <= 1; side += 2) {
    const swing = Math.sin(age * (2.2 + phase) + side) * .27;
    g.save();
    g.translate(side * (75 + phase * 15), 38);
    g.rotate(side * (.23 + wind * .34) + swing);
    slab(g, -16, -68, 32, 147, "#4b2e42", 12);
    line(g, -4, -70, -4, 61, "#e3a769", 8);
    rock(g, 0, 67, 33, .57 * side, true);
    g.restore();
  }
  rock(g, 0, 23, 79, 0);
  slab(g, -55, -73, 110, 70, "#764548", 16);
  slab(g, -65, -75, 130, 23, "#d28d51", 7);
  line(g, -55, -67, 55, -67, pale, 6);
  rock(g, 0, -46, 22, .28 * Math.sin(age), true);
  oval(g, -27, -23, 18, 12, pale);
  oval(g, 27, -23, 18, 12, pale);
  slab(g, -35, 0, 70, 20, "#311d35", 8);
  for (let n = 0; n < 4 + phase; n++) {
    const a = age * (1.05 + phase * .3) + n * Math.PI * 2 / (4 + phase);
    rock(g, Math.cos(a) * (107 + wind * 16), Math.sin(a) * 84, 12, a, n % 2 === 0);
  }
  if (wind > 0) ring(g, 0, -1, 86 + 35 * wind, pale, .12 + wind * .5);
  g.restore();
}
