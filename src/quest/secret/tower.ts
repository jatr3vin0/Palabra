import type { Lesson } from "./lesson";
import { clash } from "../clash";

// Existing Mexican recordings. A villager speaks first and the request comes
// from this player's lesson. Never pick a substitute word in the view.
export const townLines = {
  greet: "¡Hola, peregrino! Sigue la luz.",
  hello: "hola",
  night: "buenas noches",
  help: "ayuda",
  request: "Escucha y toca",
  thanks: "¡Gracias!",
  bell: "la campana",
  time: "La campana suena a las ocho.",
  clock: "el reloj",
  water: "la fuente",
  star: "la estrella",
  secret: "secreto",
  sun: "el sol",
  moon: "la luna",
} as const;
export const neighbor = (k: string) => ["U", "N", "L"].includes(k);
export const districtFor = (row: number) => (row >= 14 ? 0 : row >= 9 ? 1 : 2);
// The wall immediately south of the clock is solid. Look along the street,
// leaving space to the left of the dial for the two controls.
export function clockEye(q: { x: number; z: number }, flip: boolean, portrait: number) {
  const s = flip ? -1 : 1;
  return {
    x: q.x + s * (3.87 + portrait * 0.8),
    z: q.z + s * 1.54 * (1 - portrait),
    yaw: s * Math.PI * 0.5,
    y: 1.84 - portrait * 1.13,
  };
}
// Look through the open gate instead of through the dial or the awning.
export function gateEye(pivot: { z: number }, stage: number, remaining: number) {
  const progress = 1 - Math.max(0, Math.min(1, remaining / 2.48));
  const offset = stage === 3 ? 1.56 : stage === 6 ? -0.46 : -1.08;
  return { z: pivot.z + offset - progress * progress * 0.68, y: 2.36 - 0.43 * progress, pitch: 0.1 };
}
export const clockHint = (hour: number, quarter: number, target:number) => (hour !== target ? 0 : quarter !== 0 ? 1 : -1);
// A draw just behind the short hand should not cost eleven taps.
export const clockStart = (flip: boolean,target:number) => [(target+12-(flip?4:3))%12,flip?3:2];

export function lanternWords(p: Lesson) {
  const words = [p.rounds[0].word];
  for (const entry of [p.rounds[1], p.rounds[2], ...p.tasks]) {
    const w = entry.word;
    if (words.every((x) => x.id !== w.id && !clash(x, w))) words.push(w);
    if (words.length === 3) return words;
  }
  return p.rounds[0].choices;
}
// The three northbound paths are locked in turn. A bell opens a cross street
// inside its own district, never a way around a required encounter.
export function towerPlan() {
  return [
    "#####################",
    "#########.D.#########",
    "#####.B.G.O...X..C###",
    "################~####",
    "#.J.#.###C###.##~#V##",
    "#..L..G.:......BI..##",
    "###.###.#.##GP###.###",
    "###.B.X.M..F..#C..###",
    "###+#################",
    "#C.QG..R..:..B....H##",
    "##.####.#.#.###.GN.##",
    "##..BX..#.#.###.#.J##",
    "##V######.G..X.B..###",
    "##############=######",
    "###.V##.###.G.A...C##",
    "##.W.GX..B..##.##.###",
    "##.####:######F.M.###",
    "##C...B...U..V#######",
    "#####H##J....########",
    "#########.S.H########",
    "#####################",
  ];
}
