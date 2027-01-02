import type { Site, Tool } from "./fieldPuzzles";
export const reaches = 18,
  stride = 13,
  bank = (n: number) => (reaches - n) * stride + 3;
export const riverLines = {
  title: "El Río de la Muerte",
  hand: "Dame la mano.",
  help: "Ayuda al viajero. ¡Viene el agua!",
  light: "Enciende la luz.",
  enter: "Entra en la ciudad.",
  city: "La Ciudad Celestial",
  crown: "Corona de la Vida",
  shield: "La fe es mi escudo.",
};
export const reachNames = [
  "El Río de la Muerte",
  "Dos corrientes",
  "La orilla perdida",
  "Los juncos",
  "Las luces de Belá",
  "El cielo se cierra",
  "Sin fondo",
  "La mano de Esperanza",
  "La primera tormenta",
  "El remolino",
  "La voz sobre el agua",
  "El último refugio",
  "La otra peregrina",
  "El regreso de Cristiana",
  "Los dos resplandores",
  "El amanecer",
  "Las trompetas",
  "La última orilla",
];
const lean = (i: number) => [1, -1, 1, 1, -1, -1, 1, -1][i % 8];
const carries: [number, Tool][] = [
  [1, "glass"],
  [3, "water"],
  [5, "wheel"],
  [8, "ice"],
  [10, "stone"],
  [12, "glass"],
  [15, "wheel"],
  [17, "water"],
];
export const drift: Site[] = carries.map(([n, k]) => [
  n,
  k,
  12,
  bank(n) - 1,
  12 + 3 * lean(n),
  bank(n) - 5,
]);
export const pools = [0, 3, 5, 8, 11, 14, 16];
export function riverPlan() {
  const rows = Array.from({ length: bank(0) + 3 }, () =>
    Array<string>(25).fill("#"),
  );
  for (let i = 0; i < reaches; i++) {
    const z = bank(i),
      s = lean(i);
    const set = (x: number, d: number, k = ".") => {
      rows[z - d][12 + x * s] = k;
    };
    function strip(a: number, b: number, l: number, r: number) {
      for (let d = a; d <= b; d++) for (let x = l; x <= r; x++) set(x, d);
    }
    strip(0, 2, -1, 1);
    strip(2, 3, -2, 3);
    strip(3, 6, 2, 3);
    strip(6, 7, -2, 3);
    strip(7, 9, -1, 1);
    strip(10, 12, 0, 0);
    // A fast inside ford, a deep run among the reeds, or a split around a shoal.
    if (i % 3 === 0) strip(3, 6, -1, 0);
    if (i % 3 === 1) {
      strip(3, 6, -3, -2);
      strip(4, 5, -4, -3);
    }
    if (i % 3 === 2) {
      strip(3, 4, -2, 0);
      strip(4, 6, 0, 0);
    }
    if (i === 0) set(0, 0, "S");
    strip(2, 3, 4, 5);
    strip(3, 5, 5, 5);
    set(4, 2, ["e", "c", "w", "e", "c", "w"][i % 6]);
    set(5, 3, i % 2 ? "V" : "H");
    set(5, 5, i % 2 ? "K" : "R");
    if (i % 3 !== 2) {
      strip(4, 4, 6, 9);
      strip(3, 5, 8, 9);
      set(6, 4, "W");
      set(7, 4, "~");
      set(9, 4, "Z");
      set(8, 5, "V");
    }
    set(-2, 2, i % 2 ? "V" : "H");
    set(2, 7, i % 2 ? "K" : "R");
    if (i > 0) set(3, 4, "XGBM"[i % 4]);
    if (i % 3 === 1) set(-3, 5, "MBG"[Math.floor(i / 3) % 3]);
    if (i % 3 === 2) set(0, 5, "T");
    set(0, 6, "GBXMGXBM"[i % 8]);
    set(0, 9, "A");
    set(0, 11, "=");
    set(0, 12, "=");
  }
  rows[bank(reaches) + 1][12] = "D";
  return rows.map((r) => r.join(""));
}

// Optional side waters are cut into unused reeds. No gate, carried object,
// enemy or old save index moves. The third inlet winds around a central islet.
export const inlets = [2, 7, 14];
export function inletPlan(n:number, flip:boolean) {
  const side = (flip ? 1 : -1) * lean(n);
  const width = n===2 ? 5 : n===7 ? 8 : 7;
  const row=bank(n);
  const cells:[number,number][]=[];
  for(let d=2;d<=7;d++){
    const reach = n===14 && (d===4 || d===5) ? width+2 : width;
    const inner = d===2 || d===7 ? 3 : n===14 ? width : width-1;
    for(let x=inner;x<=reach;x++)cells.push([12+side*x,row-d]);
  }
  return {cells,x:12+side*(width+(n===14?2:0)),z:row-4};
}
