import { line, oval, slab } from "./field";

type Route = {
  name: string;
  sky: string;
  stone: string;
  glare: string;
  cuts: readonly [number, number, number];
  banks: number;
  shift: number;
  flask: number;
  reserve: number;
  boost: number;
};
export const frostRoutes: readonly Route[] = [
  { name: "Paso de la Aurora", sky: "#476590", stone: "#1c395b", glare: "#ffcba7", cuts: [139, 181, 154], banks: 2, shift: 16, flask: 0, reserve: 2.5, boost: 10 },
  { name: "Molinos de Escarcha", sky: "#375e76", stone: "#1b3b51", glare: "#c0f4e6", cuts: [190, 131, 179], banks: 5, shift: 14, flask: 2, reserve: 3.25, boost: 10.25 },
  { name: "Claustro de la Nieve", sky: "#645e86", stone: "#343354", glare: "#ffdfaa", cuts: [167, 209, 120], banks: 6, shift: 12, flask: 1, reserve: 3, boost: 10.5 },
  { name: "Bosque de Plata", sky: "#3b758a", stone: "#23435e", glare: "#bbf9ff", cuts: [118, 166, 207], banks: 3, shift: 16, flask: 3, reserve: 2.8, boost: 10.5 },
  { name: "Mirador de Granizo", sky: "#524474", stone: "#28264c", glare: "#e7c6ff", cuts: [209, 131, 173], banks: 4, shift: 16, flask: 1, reserve: 4.3, boost: 10.75 },
  { name: "Minas de Aguamarina", sky: "#4c7490", stone: "#223e5e", glare: "#a6ffef", cuts: [153, 216, 131], banks: 7, shift: 14, flask: 2, reserve: 4.1, boost: 11 },
  { name: "Granja de los Faroles", sky: "#475d83", stone: "#292f52", glare: "#ffe7a3", cuts: [202, 149, 189], banks: 0, shift: 15, flask: 0, reserve: 4.4, boost: 10.5 },
  { name: "Puente del Ventisquero", sky: "#51597e", stone: "#253553", glare: "#dee5ff", cuts: [177, 179, 218], banks: 1, shift: 10, flask: 3, reserve: 4.4, boost: 11 },
  { name: "Cúpulas del Silencio", sky: "#696695", stone: "#272c52", glare: "#eedaff", cuts: [210, 120, 211], banks: 5, shift: 12, flask: 2, reserve: 5.2, boost: 10.8 },
  { name: "Neveros del Reposo", sky: "#5a719a", stone: "#253659", glare: "#e5ecff", cuts: [151, 218, 182], banks: 3, shift: 15, flask: 3, reserve: 5.5, boost: 11.4 },
];

export function frostBank(route: Route, room: number, row: number) {
  if (!row) return { left: 15, right: 705 };
  const cut = route.cuts[row - 1] + (((room + row * 2) % 3) - 1) * route.shift;
  const left = !!(route.banks & (1 << (row - 1))) !== (room === 2 || room === 5);
  return { left: left ? 15 + cut : 15, right: left ? 705 : 705 - cut };
}

export function frostScenery(route: Route, level: number) {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 1000;
  const g = canvas.getContext("2d");
  if (!g) return;
  const sky = g.createLinearGradient(0, 160, 0, 900);
  sky.addColorStop(0, route.stone);
  sky.addColorStop(.46, route.sky);
  sky.addColorStop(1, route.stone);
  g.fillStyle = sky;
  g.fillRect(0, 0, 720, 1000);
  for (let i = 0; i < 6; i++) {
    const x = i * 166 - 47, peak = 344 + i * 43 % 145 + level * 17 % 91;
    g.fillStyle = i % 2 ? route.stone + "c0" : "#acddfc35";
    g.beginPath();
    g.moveTo(x - 137, 911);
    g.lineTo(x + 21, peak);
    g.lineTo(x + 224, 903);
    g.fill();
    line(g, x + 22, peak + 1, x + 67, peak + 144, route.glare + "55", 6);
  }
  for (let i = 0; i < 7; i++) {
    const x = 51 + i * 104, y = 722 + (i * 51 * level) % 89;
    const shadow = route.stone + "eb", shine = route.glare + "67";
    switch (level) {
      case 1:
        oval(g, x + 20, y + 56, 124, 81, shadow);
        line(g, x - 54, y + 27, x + 59, y + 13, shine, 7);
        break;
      case 2:
        slab(g, x - 23, y - 99, 41, 196, shadow, 4);
        for (let j = 0; j < 4; j++) {
          const a = j * Math.PI / 2 + i * .39;
          line(g, x, y - 104, x + Math.cos(a) * 47, y - 104 + Math.sin(a) * 47, shine, 7);
        }
        break;
      case 3:
      case 9:
        slab(g, x - 33, y - 125, 64, 237, shadow, 8);
        oval(g, x, y - 133, 38, 26, shine);
        slab(g, x - 10, y - 63, 20, 37, shine, 8);
        if (level === 3) line(g, x, y - 188, x, y - 151, shine, 6);
        break;
      case 4:
        line(g, x, y - 171, x, 941, shadow, 15);
        for (let j = 0; j < 5; j++) {
          const spread = 19 + j * 7;
          line(g, x - spread, y - 133 + j * 29, x, y - 172 + j * 26, shine, 6);
          line(g, x, y - 172 + j * 26, x + spread, y - 133 + j * 29, shadow, 9);
        }
        break;
      case 5:
        slab(g, x - 43, y - 100, 85, 18, shine, 6);
        line(g, x - 29, y - 88, x - 43, y + 94, shadow, 15);
        line(g, x + 29, y - 88, x + 43, y + 94, shadow, 15);
        break;
      case 6:
        g.fillStyle = shine;
        g.beginPath();
        g.moveTo(x - 47, y + 70);
        g.lineTo(x - 10, y - 152);
        g.lineTo(x + 37, y - 44);
        g.lineTo(x + 48, y + 70);
        g.fill();
        line(g, x - 10, y - 144, x + 13, y + 62, "#d4ffff78", 5);
        break;
      case 7:
        line(g, x, y - 158, x, y + 104, shadow, 10);
        oval(g, x, y - 115, 21, 29, route.glare + "92");
        slab(g, x - 18, y - 139, 35, 15, shadow, 5);
        break;
      case 8:
        line(g, x - 53, y - 111, x + 53, y - 111, shine, 5);
        for (let j = 0; j < 5; j++)
          line(g, x - 41 + 22 * j, y - 110, x - 41 + 22 * j, y + 82, shadow, 7);
        break;
      default:
        oval(g, x - 20, y + 34, 86, 89, shadow);
        oval(g, x + 6, y + 49, 50, 67, "#173250");
        line(g, x - 66, y + 23, x + 16, y - 42, shine, 7);
    }
  }
  return canvas;
}
