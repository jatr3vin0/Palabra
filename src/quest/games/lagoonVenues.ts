import { line, oval, slab } from "./field";

type Venue = {
  name: string;
  sky: string;
  deep: string;
  glow: string;
  gaps: readonly [number, number, number];
  sides: number;
  moon: number;
  shift: number;
  perk: string;
  rapid: number;
  wave: number;
  coins: number;
};
export const lagoonVenues: readonly Venue[] = [
  { name: "Ribera de la Aurora", sky: "#34265c", deep: "#15284d", glow: "#ffcda0", gaps: [131, 212, 140], sides: 5, moon: 154, shift: 25, perk: "ESPUMA RÁPIDA", rapid: 4, wave: 0, coins: 5 },
  { name: "Bosque Hundido", sky: "#214d51", deep: "#122635", glow: "#a8e185", gaps: [242, 121, 194], sides: 3, moon: 513, shift: 20, perk: "ONDA VERDE", rapid: 0, wave: 1.8, coins: 5 },
  { name: "Palacio de Sal", sky: "#5b5275", deep: "#272d54", glow: "#e8ebf5", gaps: [182, 268, 119], sides: 6, moon: 344, shift: 27, perk: "PERLAS DE SAL", rapid: 0, wave: 0, coins: 10 },
  { name: "Puentes de Bruma", sky: "#203e64", deep: "#172743", glow: "#b8dcfa", gaps: [82, 225, 255], sides: 1, moon: 593, shift: 18, perk: "RÁFAGA DE BRUMA", rapid: 2.3, wave: 1.05, coins: 5 },
  { name: "Cuevas del Granate", sky: "#5a2948", deep: "#301b40", glow: "#ff9b98", gaps: [219, 154, 114], sides: 4, moon: 224, shift: 17, perk: "GRANATE VELOZ", rapid: 6, wave: 0, coins: 6 },
  { name: "Huerto de Faroles", sky: "#574866", deep: "#162540", glow: "#ffe595", gaps: [145, 182, 262], sides: 2, moon: 413, shift: 24, perk: "COSECHA DE LUZ", rapid: 2.2, wave: 0, coins: 9 },
  { name: "Dársena de Coral", sky: "#334c77", deep: "#23234e", glow: "#ffb3d1", gaps: [0, 0, 0], sides: 0, moon: 0, shift: 0, perk: "MAREA SERENA", rapid: 0, wave: 2.45, coins: 6 },
  { name: "Observatorio de Niebla", sky: "#31345f", deep: "#111632", glow: "#acbbff", gaps: [192, 84, 233], sides: 7, moon: 119, shift: 19, perk: "ÓRBITA DE PLATA", rapid: 3.25, wave: 1.25, coins: 7 },
  { name: "Vertiente de los Ecos", sky: "#346180", deep: "#183548", glow: "#a6f0ff", gaps: [272, 106, 172], sides: 0, moon: 602, shift: 18, perk: "RÁFAGA DE ECO", rapid: 5, wave: 1.1, coins: 5 },
  { name: "Laguna del Consuelo", sky: "#44417b", deep: "#173752", glow: "#ead1ff", gaps: [168, 257, 99], sides: 5, moon: 349, shift: 30, perk: "CORONA DE NÁCAR", rapid: 5.25, wave: 2.1, coins: 8 },
];
const coralGaps = [151, 226, 85, 183, 278, 119] as const;
export function lagoonShelf(venue: Venue, level: number, room: number, row: number) {
  const plan = (room + level) % 6;
  const coral = !venue.shift;
  const gap = coral ? coralGaps[(row + plan) % 6]
    : venue.gaps[row - 1] + (((room + row * 2) % 3) - 1) * venue.shift;
  const left = coral ? (row + plan) % 2 === 0
    : !!(venue.sides & (1 << (row - 1))) !== (room === 3 || room === 6);
  return { left: left ? 16 : gap, right: left ? 720 - gap : 704 };
}
export function lagoonBackdrop(venue: Venue, level: number) {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 1000;
  const g = canvas.getContext("2d");
  if (!g) return;
  const water = g.createLinearGradient(0, 0, 0, 934);
  water.addColorStop(0, venue.deep);
  water.addColorStop(.35, venue.sky);
  water.addColorStop(1, venue.deep);
  g.fillStyle = water;
  g.fillRect(0, 0, 720, 1000);
  const moonX = 116 + level * 71 % 486;
  oval(g, moonX, 286, 104, 84, venue.glow + "26");
  oval(g, moonX, 286, 80, 66, venue.glow + "ab");
  oval(g, moonX + 24, 261, 59, 56, venue.sky);
  for (let i = 0; i < 25; i++) {
    const x = i * 161 % 705, y = 214 + (i * 97) % 545;
    oval(g, x, y, i % 3 + 1, i % 3 + 1, venue.glow + "80");
  }
  for (let i = 0; i < 7; i++) {
    const x = 46 + i * 105, y = 664 + (i * level * 37) % 128;
    const dim = venue.deep + "d8", light = venue.glow + "31";
    switch (level) {
      case 1:
        oval(g, x, y + 76, 130, 104, dim);
        line(g, x - 63, y + 83, x + 63, y + 73, light, 3);
        break;
      case 2:
        line(g, x, 901, x + 29, y - 80, dim, 19);
        for (let k = 0; k < 5; k++) oval(g, x + (k % 2 ? 31 : -16), y + 19 * k - 38, 25, 9, light);
        break;
      case 3:
        slab(g, x - 32, y - 105, 65, 360, dim, 2);
        slab(g, x - 37, y - 120, 74, 18, light, 3);
        line(g, x - 23, y - 100, x - 23, 880, light, 6);
        break;
      case 4:
        line(g, x - 51, y - 46, x + 58, y - 46, light, 8);
        for (let k = 0; k < 5; k++) line(g, x + k * 19 - 43, y - 45, x + k * 19 - 43, y + 85, dim, 5);
        break;
      case 5:
        g.fillStyle = dim;
        g.beginPath();
        g.moveTo(x - 57, 857);
        g.lineTo(x - 12, y - 113);
        g.lineTo(x + 57, 857);
        g.fill();
        line(g, x - 12, y - 113, x - 9, 846, light, 6);
        break;
      case 6:
        line(g, x, 301, x, y - 95, dim, 3);
        oval(g, x, y - 75, 36, 49, light);
        slab(g, x - 9, y - 91, 18, 34, venue.glow + "8f", 7);
        break;
      case 7:
        line(g, x, 868, x + 22, y - 60, dim, 17);
        line(g, x + 14, y + 26, x - 28, y - 12, light, 11);
        line(g, x + 19, y - 1, x + 47, y - 47, light, 9);
        break;
      case 8:
        oval(g, x, y + 36, 62, 79, dim);
        line(g, x - 40, y + 36, x + 40, y + 36, light, 5);
        oval(g, x, y + 26, 15, 17, light);
        break;
      case 9:
        slab(g, x - 35, y - 170, 49, 341, dim, 7);
        for (let k = 0; k < 4; k++) line(g, x - 20 + k * 7, y - 155, x - 20 + k * 7, 875, light, 3);
        break;
      default:
        for (let k = -2; k <= 2; k++) {
          line(g, x, y + 75, x + k * 14, y - 54 + Math.abs(k) * 11, light, 7);
          oval(g, x + k * 14, y - 58 + Math.abs(k) * 11, 8, 10, light);
        }
    }
  }
  return canvas;
}
