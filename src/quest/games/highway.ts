import { T } from "../spoken";
import type { GameCtx } from "../engine";
import { actor, slab, oval, line, ring, type G } from "./field";

export const cars = [
  {
    name: T.crCar,
    style: "Equilibrado",
    speed: 1,
    steer: 682,
    width: 43,
    paint: "#ffa828",
    wins: 0,
  },
  {
    name: T.crBike,
    style: T.crAgile,
    speed: 1.045,
    steer: 890,
    width: 22,
    paint: "#44ecbf",
    wins: 1,
  },
  {
    name: T.crTruck,
    style: T.crHeavy,
    speed: 0.96,
    steer: 575,
    width: 53,
    paint: "#ff6138",
    wins: 2,
  },
  {
    name: T.crRace,
    style: T.crFast,
    speed: 1.14,
    steer: 735,
    width: 46,
    paint: "#a58bff",
    wins: 3,
  },
];
// Courses have distinct event schedules. Weather changes as a route crosses district boundaries.
export const track = [
  ["Puerta", "ciudad", "#354c66", "#192942", "Brasa", "Sol", 0, 1],
  ["Dunas", "arena", "#ab6644", "#533549", "Risco", "Luz", 2, 3],
  ["Cumbre", "montaña", "#375656", "#132f39", "Cierzo", "Pico", 1, 5],
  ["Faroles", "noche", "#22315a", "#11132c", "Sombra", "Vega", 3, 2],
  ["Ribera", "lluvia", "#215270", "#13263f", "Trueno", "Gota", 4, 0],
  ["Páramo", "niebla", "#687f89", "#354457", "Eco", "Roque", 5, 4],
  ["Glaciar", "hielo", "#72b3c1", "#415a83", "Norte", "Velo", 6, 1],
  ["Occidente", "sol", "#ad5656", "#462449", "Ascua", "Lumbre", 7, 5],
  ["Barranco", "puente", "#1f7582", "#143650", "Vértigo", "Sal", 2, 6],
  [
    "Ciudad Celestial",
    "tormenta",
    "#5d4685",
    "#231c47",
    "Vanidad",
    "Orgullo",
    4,
    7,
  ],
] as const;
type Garage = { wins: number; credit: number; parts: number; model: number };
const key = "pal.carrera.garage.1";
const pendingPrizes = new WeakMap<GameCtx, { pay?: () => void }>();

// Only the dedicated finale opts into deferral. A departed race drops the
// pending prize with its session, and an ordinary course can pay at its flag.
export function deferGaragePrize(c: GameCtx) {
  const pending: { pay?: () => void } = {};
  pendingPrizes.set(c, pending);
  return () => {
    const pay = pending.pay;
    pending.pay = undefined;
    pay?.();
  };
}
export function garagePrize(c: GameCtx, pay: (deferred: boolean) => void) {
  const pending = pendingPrizes.get(c);
  if (pending) pending.pay = () => pay(true);
  else pay(false);
}
export function loadGarage(): Garage {
  try {
    const s = JSON.parse(localStorage.getItem(key) || "null");
    if (
      s &&
      [s.wins, s.credit, s.parts, s.model].every(
        (n) => Number.isSafeInteger(n) && n >= 0,
      ) &&
      s.parts < 8 &&
      s.model < 4 &&
      s.wins >= cars[s.model].wins
    )
      return s;
  } catch {}
  return { wins: 0, credit: 0, parts: 0, model: 0 };
}
export function saveGarage(s: Garage) {
  try {
    localStorage.setItem(key, JSON.stringify(s));
    return true;
  } catch {
    return false;
  }
}
export function buy(s: Garage, i: number) {
  const price = (i + 1) * 10;
  if (
    i < 0 ||
    i > 2 ||
    !Number.isInteger(i) ||
    s.credit < price ||
    s.parts & (1 << i)
  )
    return false;
  s.credit -= price;
  s.parts |= 1 << i;
  saveGarage(s);
  return true;
}
type Lap = { time: number; trail: number[]; splits: number[] };
const lapKey = (course: number, goal: number) =>
  "pal.carrera.lap.2." + course + "." + goal;
export function loadLap(course: number, goal: number): Lap | undefined {
  try {
    const a = JSON.parse(localStorage.getItem(lapKey(course, goal)) || "null");
    if (
      a &&
      Number.isFinite(a.time) &&
      a.time > 0 &&
      Array.isArray(a.splits) &&
      a.splits.length === goal &&
      a.splits.every(Number.isFinite) &&
      Array.isArray(a.trail) &&
      a.trail.length <= 7200 &&
      a.trail.length % 2 === 0 &&
      a.trail.every(Number.isFinite)
    )
      return a;
  } catch {}
}
export function saveLap(
  course: number,
  goal: number,
  time: number,
  samples: Int32Array,
  splits: number[],
) {
  const best = loadLap(course, goal);
  if (best && best.time <= time) return false;
  try {
    localStorage.setItem(
      lapKey(course, goal),
      JSON.stringify({
        time,
        trail: Array.from(samples.subarray(0, 2 * (1 + Math.floor(time * 12)))),
        splits,
      }),
    );
    return true;
  } catch {
    return false;
  }
}
// Body codes 0–3 correspond to the garage. 4 is a freight hauler, 5 a bus, 6 a patrol cruiser.
export function vehicle(
  g: G,
  x: number,
  y: number,
  k: number,
  paint: string,
  bank = 0,
  signal = 0,
  doors = 0,
  t = 0,
  damage = 0,
  lights = false,
) {
  actor(g, x);
  g.translate(x, y);
  g.rotate(bank);
  const heavy = k === 4 || k === 5,
    w = k === 1 ? 19 : heavy ? 53 : k === 2 ? 49 : 42,
    h = heavy ? 89 : k === 2 ? 75 : 62;
  slab(g, -w + 4, -h + 9, 2 * w, 2 * h, "#06112697", 19);
  if (lights) {
    g.fillStyle = "#ffefae42";
    g.beginPath();
    g.moveTo(-w, -h);
    g.lineTo(-115, -285);
    g.lineTo(115, -285);
    g.lineTo(w, -h);
    g.fill();
  }
  if (k === 1) {
    for (let i = -1; i <= 1; i += 2) {
      slab(g, -9, i * 43 - 21, 18, 42, "#10172c", 7);
      line(g, -3, i * 43 - 15, -3, i * 43 + 15, "#455376", 3);
    }
    slab(g, -16, -46, 32, 89, paint, 12);
    line(g, -26, -25, 26, -25, "#a2bad8", 6);
    oval(g, 0, 2, 18, 29, "#1c2551");
    oval(g, 0, -14, 17, 19, paint);
    slab(g, -14, -23, 28, 10, "#143153", 4);
    oval(g, -4, -43, 8, 4, "#fff9ab");
  } else {
    for (let i = -1; i <= 1; i += 2) {
      for (let j = -1; j <= 1; j += 2) {
        slab(g, i * w - 9, h * 0.6 * j - 16, 18, 32, "#0c1326", 5);
        line(g, i * w, h * 0.6 * j - 11, i * w, h * 0.6 * j + 9, "#323c55", 3);
      }
      slab(g, i * (w + 4) - 7, -19, 14, 11, paint, 4);
    }
    slab(g, -w, -h, w * 2, h * 2, paint, k === 3 ? 14 : 21);
    slab(g, -w + 4, -h + 6, w * 2 - 8, h * 2 - 15, "#ffffff24", 15);
    line(g, -w + 6, -h + 21, -w + 6, h - 19, "#fff6dba6", 3);
    line(g, w - 5, -h + 18, w - 5, h - 18, "#18173661", 5);
    if (k === 3) {
      slab(g, -54, 45, 108, 13, "#172339", 5);
      line(g, -51, 47, 51, 47, paint, 4);
      line(g, 0, -59, 0, 39, "#fff2c3", 12);
    }
    const top = heavy ? -74 : -35;
    slab(g, -w + 9, top, 2 * w - 18, heavy ? 32 : 74, "#122649", 10);
    slab(g, -w + 13, top + 4, 2 * w - 26, 17, "#367796", 7);
    line(g, -w + 17, top + 6, -6, top + 6, "#a6eff8", 4);
    if (k === 4 || k === 2) {
      slab(
        g,
        -w + 2,
        heavy ? -40 : 0,
        w * 2 - 4,
        heavy ? 124 : 69,
        "#3e485e",
        8,
      );
      slab(
        g,
        -w + 6,
        heavy ? -38 : 2,
        w * 2 - 12,
        heavy ? 115 : 61,
        k === 4 ? "#a5c7db" : "#36465f",
        5,
      );
      for (let i = -2; i <= 2; i++)
        line(
          g,
          i * 14,
          heavy ? -31 : 10,
          i * 14,
          heavy ? 68 : 54,
          k === 4 ? "#7399b8" : "#566985",
          5,
        );
    } else if (k === 5) {
      for (let i = 0; i < 4; i++) {
        slab(g, -44, -34 + i * 28, 88, 22, "#122749", 4);
        slab(g, -33, -35 + i * 28, 66, 24, "#f4d779", 4);
      }
      for (let i = -1; i <= 1; i += 2)
        if (doors > 0) {
          slab(g, i > 0 ? w : -w - doors, -20, doors, 40, "#ffd965", 4);
          line(g, i * (w + doors), -20, i * (w + doors), 20, "#fffec9", 6);
        }
    } else {
      slab(g, -w + 14, -11, 2 * w - 28, 33, paint, 7);
      line(g, -w + 20, -7, w - 21, -7, "#ffffff94", 3);
      if (k === 6) {
        slab(g, -35, -6, 70, 15, "#15335b", 5);
        for (let i = -1; i <= 1; i += 2)
          slab(
            g,
            17 * i - 14,
            -5,
            28,
            12,
            Math.sin(t * 23) * i > 0 ? "#ff2638" : "#47bfff",
            4,
          );
      }
    }
    for (let i = -1; i <= 1; i += 2) {
      slab(g, i * (w - 16) - 10, -h + 5, 20, 8, "#fff8c6", 4);
      slab(g, i * (w - 15) - 10, h - 12, 20, 8, "#b81536", 4);
      line(g, i * (w - 15) - 6, h - 10, i * (w - 15) + 6, h - 10, "#ff816e", 3);
    }
  }
  if (signal && Math.sin(t * 18) > -0.25) {
    oval(g, signal * w, h - 11, 18, 18, "#ffb4246e");
    oval(g, signal * w, h - 11, 10, 10, "#ffe873");
  }
  if (damage) {
    line(g, -18, -h + 5, 0, -h + 20, "#3c172e", 5);
    line(g, 0, -h + 20, -11, -h + 25, "#3c172e", 5);
    for (let i = 0; i < 5; i++) {
      const f = (t * 1.7 + i * 0.2) % 1;
      oval(
        g,
        -w + Math.sin(i * 3 + t * 7) * 10,
        32 + 86 * f,
        6 + 10 * f,
        5 + 8 * f,
        "#4c526890",
      );
    }
  }
  g.restore();
}
export function can(g: G, x: number, y: number, kind: number, t: number) {
  actor(g, x);
  g.translate(x, y + Math.sin(t * 6) * 4);
  oval(g, 0, 24, 34, 10, "#04132188");
  if (kind === 2) {
    g.rotate(0.55);
    line(g, 0, -17, 0, 24, "#1c3e54", 18);
    line(g, 0, -17, 0, 24, "#e9faff", 11);
    ring(g, 0, 23, 7, "#a2d8ec");
    line(g, -14, -28, -14, -14, "#fff", 9);
    line(g, 14, -28, 14, -14, "#fff", 9);
    line(g, -14, -14, 14, -14, "#fff", 9);
  } else {
    const color = kind === 1 ? "#1c91ee" : "#28b585";
    slab(g, -16, -36, 30, 18, "#122744", 5);
    slab(g, -11, -31, 19, 12, color, 4);
    slab(g, 10, -32, 13, 12, "#ffc563", 3);
    slab(g, -24, -22, 48, 54, color, 7);
    line(g, -17, -17, -17, 22, "#bffaf8", 3);
    if (kind === 1) {
      oval(g, 3, 9, 11, 13, "#cffbff");
      line(g, 3, -10, 3, 5, "#cffbff", 7);
    } else {
      line(g, -6, -3, 12, -3, "#fff2b1", 5);
      line(g, -6, -3, -6, 19, "#fff2b1", 5);
      line(g, -4, 8, 8, 8, "#fff2b1", 5);
    }
  }
  g.restore();
}
export function span(g: G, x: number, y: number, w: number) {
  slab(g, x - w / 2, y - 59, w, 118, "#050b1b", 0);
  for (let i = -1; i <= 1; i += 2) {
    line(g, x - w / 2, y + 59 * i, x + w / 2, y + 59 * i, "#ffd05e", 7);
    for (let j = -w / 2; j < w / 2 - 24; j += 32)
      line(g, x + j, y + 47 * i, x + j + 14, y + 60 * i, "#f18b39", 8);
  }
}
export function arch(g: G, x: number, y: number, w: number, finish: boolean) {
  for (let i = -1; i <= 1; i += 2) {
    slab(g, x + (i * w) / 2 - 9, y - 34, 18, 78, "#d5e0e8", 4);
    oval(g, x + (i * w) / 2, y - 29, 9, 9, "#ffed6b");
  }
  for (let i = 0; i < 16; i++)
    for (let j = 0; j < 2; j++)
      slab(
        g,
        x - w / 2 + (i * w) / 16,
        y - 9 + j * 10,
        w / 16 + 1,
        10,
        (i + j) % 2 ? (finish ? "#111629" : "#0b926d") : "#fffbe8",
        0,
      );
}
export function scenery(g: G, x: number, y: number, k: number, side: number) {
  if (k === 0 || k === 3 || k === 7) {
    slab(g, x - 37, y - 72, 74, 144, "#0f172f", 3);
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 3; j++)
        slab(
          g,
          x - 28 + j * 21,
          y - 59 + i * 24,
          13,
          13,
          (i + j) % 3 === 1 ? "#f5c273" : "#35547b",
          2,
        );
  } else if (k === 1) {
    line(g, x, y + 31, x, y - 33, "#256550", 13);
    line(g, x, y - 4, x + 22 * side, y - 19, "#45a576", 10);
    oval(g, x, y + 34, 24, 9, "#e7b35c");
  } else {
    oval(g, x + 7, y + 17, 37, 37, "#03142166");
    oval(g, x, y, 33, 43, k === 6 ? "#b9edfc" : "#194f42");
    oval(g, x - 8, y - 8, 24, 28, k === 6 ? "#e7ffff" : "#45855e");
  }
}
