import { line, oval, slab } from "./field";

type Route = {
  name: string;
  sky: string;
  valley: string;
  glow: string;
  ledges: readonly number[];
  width: number;
  rise: number;
  tide: number;
  frost: number;
  release: number;
  span: number;
};
export const prismRoutes: readonly Route[] = [
  { name: "Costa del Alba", sky: "#655a94", valley: "#224572", glow: "#ffe0a1", ledges: [0, -130, 88, -113, 13, 151, -94, 122, 24], width: 328, rise: 194, tide: -2, frost: 6.4, release: 66, span: 336 },
  { name: "Barranco de los Olivos", sky: "#477b74", valley: "#233e58", glow: "#c7f8a1", ledges: [0, 105, -32, -116, 141, -81, 30, 122, -141], width: 335, rise: 194, tide: 0, frost: 6, release: 82, span: 336 },
  { name: "Torres de Porcelana", sky: "#7d759b", valley: "#34496e", glow: "#e5eeff", ledges: [0, -94, 4, 135, -103, 117, -36, -149, 132], width: 342, rise: 196, tide: 2, frost: 6.5, release: 67, span: 348 },
  { name: "Catarata Turquesa", sky: "#327e9b", valley: "#183953", glow: "#a9ffed", ledges: [0, 153, 6, -141, 21, 117, -132, 93, -43], width: 330, rise: 195, tide: 1, frost: 7, release: 70, span: 341 },
  { name: "Costillas de Basalto", sky: "#684459", valley: "#342b51", glow: "#ffba87", ledges: [0, -108, 156, 64, -140, 83, -138, 11, 120], width: 321, rise: 199, tide: 1, frost: 6, release: 94, span: 351 },
  { name: "Jardines del Viento", sky: "#557f8a", valley: "#2b4c65", glow: "#fff1ba", ledges: [0, 48, 146, -127, -57, 137, 21, -149, 119], width: 338, rise: 196, tide: -1, frost: 6.7, release: 72, span: 350 },
  { name: "Arrecife de Cristal", sky: "#50477d", valley: "#251f55", glow: "#ffc6fa", ledges: [0, -153, 58, -52, 127, -116, 18, 134, -102], width: 333, rise: 197, tide: 1, frost: 6.2, release: 86, span: 344 },
  { name: "Campanarios en la Niebla", sky: "#71658d", valley: "#292c55", glow: "#ebcdfb", ledges: [0, 102, -117, 32, 150, -84, -133, 103, -149], width: 327, rise: 199, tide: 0, frost: 7.1, release: 66, span: 348 },
  { name: "Cornisas del Trueno", sky: "#3d527d", valley: "#232c55", glow: "#c7dbff", ledges: [0, -89, 127, -152, 5, 141, -44, 96, -131], width: 324, rise: 200, tide: 2, frost: 6.4, release: 92, span: 356 },
  { name: "Arcos del Pacto", sky: "#6a548a", valley: "#26335f", glow: "#ffe5bb", ledges: [0, 143, -122, 61, -134, 87, -44, 148, -51], width: 330, rise: 198, tide: 1, frost: 7.2, release: 90, span: 353 },
];

export function prismLedge(route: Route, peak: number, index: number) {
  if (!index) return { left: 45, right: 675 };
  const span = route.ledges.length - 1;
  const placement = 1 + (index + (peak - 1) * 2 - 1) % span;
  const side = peak % 2 ? 1 : -1;
  const x = 360 + route.ledges[placement] * side;
  const width = route.width - (index + peak) % 3 * 17;
  return { left: x - width / 2, right: x + width / 2 };
}

export function prismScenery(route: Route, level: number) {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 1000;
  const g = canvas.getContext("2d");
  if (!g) return;
  const sky = g.createLinearGradient(0, 191, 0, 926);
  sky.addColorStop(0, route.valley);
  sky.addColorStop(.42, route.sky);
  sky.addColorStop(1, route.valley);
  g.fillStyle = sky;
  g.fillRect(0, 0, 720, 1000);
  const sun = 110 + level * 91 % 465;
  oval(g, sun, 354, 113, 100, route.glow + "26");
  oval(g, sun, 354, 74, 67, route.glow + "b7");
  for (let i = 0; i < 10; i++) {
    const x = 27 + i * 77, at = 592 + (i * (53 + level * 15)) % 188;
    const shadow = route.valley + "e0", ray = route.glow + "40";
    if (level === 1) {
      oval(g, x, at + 167, 111, 189, shadow);
      line(g, x - 50, at + 113, x + 41, at + 85, ray, 7);
    } else if (level === 2) {
      line(g, x, 906, x + 10, at - 35, shadow, 18);
      for (let j = 0; j < 5; j++)
        oval(g, x + (j % 2 ? 23 : -14), at + j * 25 - 63, 24, 10, ray);
    } else if (level === 3 || level === 8) {
      const width = level === 3 ? 43 : 53;
      slab(g, x - width / 2, at - 133, width, 440, shadow, 5);
      oval(g, x, at - 137, width / 2 + 8, 19, ray);
      for (let j = 0; j < 3; j++) slab(g, x - 6, at - 83 + 61 * j, 12, 33, ray, 4);
      if (level === 8) line(g, x, at - 157, x, at - 193, ray, 5);
    } else if (level === 4) {
      slab(g, x - 38, at - 149, 56, 490, shadow, 7);
      for (let j = 0; j < 4; j++) line(g, x - 25 + j * 8, at - 140, x - 25 + j * 8, 969, ray, 4);
    } else if (level === 5 || level === 7) {
      g.fillStyle = shadow;
      g.beginPath();
      g.moveTo(x - 52, 1000);
      g.lineTo(x - 12, at - 125);
      g.lineTo(x + 48, at - 34);
      g.lineTo(x + 62, 1000);
      g.fill();
      line(g, x - 10, at - 112, x - 1, 878, ray, level === 7 ? 9 : 4);
    } else if (level === 6) {
      line(g, x, 960, x + 33, at - 11, shadow, 19);
      for (let j = 0; j < 4; j++) oval(g, x + j * 15 - 12, at - j * 18, 24, 20, ray);
      oval(g, x + 30, at - 61, 12, 13, route.glow + "a0");
    } else if (level === 9) {
      slab(g, x - 29, at - 108, 57, 408, shadow, 6);
      for (let j = 0; j < 3; j++) line(g, x - 29, at + j * 60, x + 28, at + j * 60 - 27, ray, 8);
    } else {
      line(g, x - 32, 960, x - 32, at, shadow, 20);
      line(g, x + 33, 960, x + 33, at, shadow, 20);
      g.save();
      g.strokeStyle = ray;
      g.lineWidth = 9;
      g.beginPath();
      g.arc(x, at, 36, Math.PI, Math.PI * 2);
      g.stroke();
      g.restore();
    }
  }
  return canvas;
}
