import type { LessonId } from "./lessons";

// Optional mastery challenges are evaluated between two boss hits. Each
// chapter rewards a different motion. No extra vocabulary prompts or input
// modes during an attack, and no penalty for ignoring a challenge.
type Motion = {
  x: number;
  y: number;
  u: number;
  v: number;
  startX: number;
  startY: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  horizontal: number;
  vertical: number;
  turns: number;
  climbs: number;
  crossing: number;
  stops: number;
  held: number;
  duration: number;
  blue: boolean;
  safe: boolean;
  first: boolean;
  edge: boolean;
  high: boolean;
  low: boolean;
  gate: boolean;
  middle: boolean;
  column: boolean;
  row: boolean;
  rising: boolean;
  falling: boolean;
  leftward: boolean;
  rightward: boolean;
};
type Trial = [tip: string, ready: (s: Motion) => boolean];
const trials: Record<LessonId, Trial> = {
  ladrillos: ["Bank off a side wall", (s) => s.edge],
  calle: ["Cross the middle from below", (s) => s.low && s.rising && s.y < 685],
  serpiente: ["Weave left and right twice", (s) => s.turns >= 2],
  empuja: [
    "Slide straight across",
    (s) => s.horizontal > 240 && s.vertical < 75,
  ],
  laberinto: [
    "Visit two opposite corners",
    (s) => s.left < 178 && s.right > 542 && s.top < 607 && s.bottom > 765,
  ],
  parejas: ["Stop twice between hits", (s) => s.stops >= 2],
  conecta: [
    "Draw a long L",
    (s) =>
      s.horizontal > 214 && s.vertical > 125 && s.turns === 0 && s.climbs === 0,
  ],
  deletrea: [
    "Hit dead center after a climb",
    (s) => s.rising && s.column && s.row,
  ],
  bandejas: ["Go counter to counter", (s) => s.left < 140 && s.right > 580],
  simon: [
    "Hit on the second beat (1–2s)",
    (s) => s.duration >= 1 && s.duration < 2,
  ],
  frases: ["Pass the middle then pause", (s) => s.gate && s.held > 0.22],
  piedras: ["Land after a high arc", (s) => s.high && s.falling && s.y > 710],
  escalada: [
    "Climb two ledges without dropping",
    (s) => s.startY - s.y > 200 && s.climbs === 0,
  ],
  carriles: [
    "Change lanes and stay low",
    (s) => s.low && s.crossing > 0 && s.y > 740,
  ],
  invasores: ["Fire from a stop", (s) => s.held > 0.14 && s.column],
  honda: [
    "Pull down then swing up",
    (s) => s.bottom > s.startY + 52 && s.rising && s.bottom - s.y > 118,
  ],
  aventura: ["Leap across the center", (s) => s.crossing > 0 && s.top < 603],
  comecocos: [
    "Turn twice through the center",
    (s) => s.gate && s.turns + s.climbs >= 2,
  ],
  vuelo: ["Glide up at least 150", (s) => s.rising && s.startY - s.y > 150],
  ahorcado: [
    "Cross the upper bridge",
    (s) => s.horizontal > 225 && s.bottom < 695,
  ],
  carrera: ["Overtake on the outside", (s) => s.edge && s.crossing > 0],
  escuadron: ["Hold the central firing lane", (s) => s.middle && s.held > 0.09],
  meteoros: ["Reverse above the equator", (s) => s.turns > 0 && s.y < 685],
  neon: ["Find blue, then strike fast", (s) => s.blue && s.duration < 2.5],
  bloques: [
    "Drop straight down",
    (s) => s.y - s.startY > 116 && s.horizontal < 80,
  ],
  columnas: [
    "Climb the center column",
    (s) => s.middle && s.rising && s.vertical > 95,
  ],
  pildoras: ["Reverse vertically and land level", (s) => s.climbs > 0 && s.row],
  gemas: [
    "Cut across on a diagonal",
    (s) => Math.abs(s.x - s.startX) > 160 && Math.abs(s.y - s.startY) > 100,
  ],
  burbujas: ["Bounce off the bottom", (s) => s.bottom > 839 && s.rising],
  barriles: ["Reach the top from the left", (s) => s.left < 197 && s.y < 628],
  tuberias: [
    "Rise, then drop onto gold",
    (s) => s.climbs > 0 && s.falling && s.column,
  ],
  comando: [
    "Cover 320 without taking a hit",
    (s) => s.safe && s.horizontal > 320,
  ],
  aviones: [
    "Loop up and back down",
    (s) => s.climbs >= 1 && s.turns > 0 && s.falling,
  ],
  rayo: [
    "Flash across in under 1s",
    (s) => s.duration < 1 && s.horizontal > 230,
  ],
  campanas: ["Reach the top twice", (s) => s.high && s.climbs >= 2 && s.rising],
  modulo: ["Dock after using the blue light", (s) => s.blue && s.column],
  capsulas: ["Boost from back to front", (s) => s.left < 205 && s.x > 508],
  defensor: ["Rescue low then fly high", (s) => s.low && s.y < 603],
  tunel: ["Cross the axis twice", (s) => s.crossing >= 2],
  ciempies: [
    "Weave through the lower half",
    (s) => s.turns >= 1 && s.bottom > 776 && s.y > 685,
  ],
  justa: ["Dive down from above", (s) => s.falling && s.top < s.y - 130],
  piramide: ["Reach the apex at center", (s) => s.y < 625 && s.middle],
  excava: [
    "Dig down then return to center",
    (s) => s.bottom > 811 && s.gate && s.rising,
  ],
  hamburguesa: [
    "Cross two layers without a hit",
    (s) => s.vertical >= 240 && s.safe,
  ],
  pompas: ["Rise through the blue light", (s) => s.blue && s.rising],
  arcoiris: [
    "Arch over the center line",
    (s) => s.high && s.falling && s.crossing > 0,
  ],
  nieve: [
    "Roll down a long slope",
    (s) => s.falling && s.horizontal > 160 && s.vertical > 95,
  ],
  selva: [
    "Swing from the right bank",
    (s) => s.right > 593 && s.leftward && s.x < 385,
  ],
  zona: ["Stop at the exact target height", (s) => s.row && s.held > 0.15],
  misiles: ["Intercept on the left", (s) => s.x < 235 && s.column],
  bombas: ["Visit a wall then clear the center", (s) => s.edge && s.gate],
  buscaminas: [
    "Reach gold safely after a pause",
    (s) => s.safe && s.stops >= 1 && s.duration > 1.2,
  ],
  adivina: [
    "Hit from the right on the first try",
    (s) => s.first && s.leftward && s.column,
  ],
  crucigrama: [
    "Cross the middle in both directions",
    (s) => s.gate && s.horizontal > 142 && s.vertical > 93,
  ],
  flipper: [
    "Bounce up from the left flipper",
    (s) => s.low && s.left < 258 && s.rising,
  ],
};
export function trial(id: LessonId) {
  const [tip, ready] = trials[id];
  const s: Motion = {
    x: 0,
    y: 0,
    u: 0,
    v: 0,
    startX: 0,
    startY: 0,
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    horizontal: 0,
    vertical: 0,
    turns: 0,
    climbs: 0,
    crossing: 0,
    stops: 0,
    held: 0,
    duration: 0,
    blue: false,
    safe: true,
    first: true,
    edge: false,
    high: false,
    low: false,
    gate: false,
    middle: false,
    column: false,
    row: false,
    rising: false,
    falling: false,
    leftward: false,
    rightward: false,
  };
  let lx = 0,
    ly = 0,
    side = 0;
  function reset(x: number, y: number) {
    s.x = s.startX = s.left = s.right = lx = x;
    s.y = s.startY = s.top = s.bottom = ly = y;
    s.horizontal =
      s.vertical =
      s.turns =
      s.climbs =
      s.crossing =
      s.stops =
      s.held =
      s.duration =
        0;
    s.safe = s.first = true;
    s.blue =
      s.edge =
      s.high =
      s.low =
      s.gate =
      s.middle =
      s.column =
      s.row =
      s.rising =
      s.falling =
      s.leftward =
      s.rightward =
        false;
    side = x < 332 ? -1 : x > 388 ? 1 : 0;
  }
  function step(x: number, y: number, u: number, v: number, dt: number) {
    const dx = x - s.x,
      dy = y - s.y;
    s.duration += dt;
    s.horizontal += Math.abs(dx);
    s.vertical += Math.abs(dy);
    if (Math.abs(dx) + Math.abs(dy) < 0.4) {
      if (s.held < 0.15 && s.held + dt >= 0.15) s.stops++;
      s.held += dt;
    } else s.held = 0;
    if (Math.abs(x - lx) > 24) {
      if (x < lx ? s.rightward : s.leftward) s.turns++;
      s.leftward = x < lx;
      s.rightward = !s.leftward;
      lx = x;
    }
    if (Math.abs(y - ly) > 24) {
      if (y < ly ? s.falling : s.rising) s.climbs++;
      s.rising = y < ly;
      s.falling = !s.rising;
      ly = y;
    }
    if (Math.abs(x - 360) > 28) {
      const next = x < 360 ? -1 : 1;
      if (side && next !== side) s.crossing++;
      side = next;
    }
    s.x = x;
    s.y = y;
    s.u = u;
    s.v = v;
    s.left = Math.min(s.left, x);
    s.right = Math.max(s.right, x);
    s.top = Math.min(s.top, y);
    s.bottom = Math.max(s.bottom, y);
    s.low ||= y > 768;
    s.high ||= y < 607;
    s.edge ||= x < 93 || x > 627;
    s.middle = Math.abs(x - 360) < 94;
    s.gate ||= s.middle && Math.abs(y - 685) < 88;
    s.column = Math.abs(x - u) < 27;
    s.row = Math.abs(y - v) < 27;
  }
  return {
    tip,
    step,
    reset,
    ready: () => ready(s),
    blue() {
      s.blue = true;
    },
    hurt() {
      s.safe = false;
    },
    miss() {
      s.first = false;
    },
  };
}
