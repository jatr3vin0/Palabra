import type { Site, Tool } from "./fieldPuzzles";
export const gardens = 17,
  span = 14,
  center = 12,
  shore = (i: number) => (gardens - i) * span + 3;
export const voices11 = {
  wake: "¡Despierta!",
  rest: "Descansa bajo el pino.",
  follow: "Sigue las huellas. No tomes regalos.",
  mist: "La niebla es gris y fría.",
  echoes: "Repite la melodía.",
  crown: "Toma la corona.",
  bell: "Toca la campana.",
  shield: "Toma el escudo.",
  light: "Toma la luz de la esperanza.",
  bells: "Toca las campanas. Abre la puerta.",
  run: "No pares. Llega antes que la sombra.",
  bridge: "Cruza el puente.",
  sleep: "Es hora de descansar.",
} as const;
export const gardenNames = [
  "Los sauces",
  "El primer eco",
  "El remanso",
  "El invernadero",
  "El cenador",
  "Las dos orillas",
  "El huerto de cristal",
  "Los que duermen",
  "La guía",
  "Las flores del olvido",
  "El atajo",
  "La última posada",
  "La trampa de Burbuja",
  "El testigo",
  "La vigilia",
  "La aurora",
  "La última llamada",
];
export const tolls = [2, 6, 10, 14, 16];
export const dusk = (n: number) => (n < 4 ? 0 : n < 8 ? 1 : n < 12 ? 2 : n < 15 ? 3 : 4);
export const detour = (i: number) => [1, 5, 8, 11, 14].includes(i);
export const swing = (n: number) => [1, -1, -1, 1, 1, -1, 1][n % 7];
const trips: [number, Tool][] = [
  [0, "water"],
  [3, "glass"],
  [6, "stone"],
  [9, "wheel"],
  [12, "ice"],
  [15, "glass"],
];
export const offerings = trips.map(([i, k]): Site => [
  i,
  k,
  center,
  shore(i) - 1,
  center + swing(i) * 3,
  shore(i) - 6,
]);

// Broad islands around a tidal pool. Both banks are real walking routes.
// A lantern near a fork raises the sunken middle deck. Walled coves
// occupy an entirely different arm so a sealed cove never blocks the walk.
export function gardenPlan() {
  const rows = Array.from({ length: shore(0) + 3 }, () => Array<string>(25).fill("#"));
  const cast = ["e", "c", "a", "d", "y", "r", "e", "d", "a", "r", "c", "d", "d", "y", "e", "r", "a"];
  for (let n = 0; n < gardens; n++) {
    const z = shore(n),
      s = swing(n);
    const put = (x: number, d: number, k = ".") => {
      rows[z - d][center + s * x] = k;
    };
    const bed = (a: number, b: number, lo: number, hi: number) => {
      for (let d = a; d <= b; d++) for (let i = lo; i <= hi; i++) put(i, d);
    };
    const split = detour(n),
      bend = n % 3;
    bed(0, 2, -1, 1);
    bed(2, 4, -2, 2);
    bed(4, 7, 2, 3);
    bed(5, 6, 4, 4);
    bed(7, 9, -2, 2);
    bed(9, 10, -1, 1);
    bed(10, 13, 0, 0);
    if (split || bend === 0) bed(3, 8, -3, -2);
    else if (bend === 1) {
      bed(3, 5, -2, 0);
      bed(5, 7, -1, 0);
    } else {
      bed(3, 4, -3, -1);
      bed(5, 6, -2, -1);
      bed(6, 8, -1, 0);
    }
    if (split) for (let d = 5; d <= 6; d++) put(0, d, ":");
    if (n === 0) put(0, 0, "S");
    if (split) put(1, 3, "L");
    else put(-1, 2, n % 2 ? "V" : "H");
    // A side bower and a second route behind a thorn wall.
    bed(2, 3, 3, 5);
    bed(3, 4, 5, 6);
    put(4, 2, cast[n]);
    put(6, 4, n % 2 ? "K" : "R");
    put(5, 3, n % 2 ? "H" : "V");
    if (n % 4 !== 3) {
      bed(5, 5, 5, 9);
      bed(4, 6, 8, 9);
      put(5, 5, "W");
      put(6, 5, "~");
      put(9, 5, "Z");
      put(8, 6, n % 2 ? "V" : "H");
    }
    if (n === 16) put(9, 5, "K"); // twelve star seeds in all
    put(-2, 7, n % 2 ? "V" : "H");
    if (n % 3 === 1) put(2, 8, "T");
    // A sentry guards the convergence. Hunters on the outer route and
    // an occasional skirmisher on the sheltered bank can be avoided.
    put(0, 7, "GBXMGXBBG"[n % 9]);
    if (n > 0) put(3, 5, "BGXM"[n % 4]);
    if (split || bend === 0) put(-2, 5, "GXBM"[n % 4]);
    if (n % 3 === 2) put(-1, 4, "T");
    put(0, 9, "A");
    put(0, 11, "=");
    put(0, 12, "=");
  }
  rows[shore(gardens) + 1][center] = "D";
  return rows.map((r) => r.join(""));
}
