import { line, oval, slab, type G } from "./field";

const canyons = [
  { name: "Cantera del Umbral", walls: ["#383149", "#54425b", "#211d34"], seam: "#ffc897", formation: [0, 1, 2, 3], vents: [1, -1, 1], sweep: 36, beat: 2.4, gate: 38, reward: "Shield reserve" },
  { name: "Pozos del Desaliento", walls: ["#263d3a", "#355649", "#151d30"], seam: "#9cf0cd", formation: [1, 2, 1, 0, 3], vents: [-1, 1, -1], sweep: 48, beat: 2.2, gate: 50, reward: "Recovery field" },
  { name: "Catedral de Sal", walls: ["#34324f", "#645b82", "#25214a"], seam: "#f0dfff", formation: [2, 0, 3, 2, 1], vents: [1, 1, -1], sweep: 29, beat: 3.8, gate: 41, reward: "Opening salvo" },
  { name: "Forja de la Carga", walls: ["#491c33", "#7a3a37", "#301831"], seam: "#ff8d60", formation: [3, 2, 3, 0, 1], vents: [-1, 1, 1, -1], sweep: 62, beat: 3.4, gate: 62, reward: "Refitted armor" },
  { name: "Archivo de Cobre", walls: ["#312c2b", "#605232", "#283543"], seam: "#ffc568", formation: [0, 2, 0, 2, 3, 1], vents: [1, -1, -1, 1], sweep: 34, beat: 2.6, gate: 34, reward: "Salvage cache" },
  { name: "Garganta de Hielo", walls: ["#1a3758", "#3b6688", "#151f39"], seam: "#a4eaff", formation: [1, 3, 2, 0, 1], vents: [-1, -1, 1, 1], sweep: 56, beat: 1.8, gate: 71, reward: "Longer boost" },
  { name: "Vivero de Espinas", walls: ["#343b28", "#506045", "#262336"], seam: "#dbed89", formation: [1, 0, 1, 2, 3], vents: [1, 1, -1, -1], sweep: 39, beat: 3.1, gate: 68, reward: "Escort cover" },
  { name: "Puentes de Ceniza", walls: ["#3d414d", "#5c5669", "#222939"], seam: "#f9eab7", formation: [3, 0, 2, 3, 1], vents: [-1, 1, -1, 1, -1], sweep: 65, beat: 2.7, gate: 44, reward: "Clear the barrage" },
  { name: "Espejos de Vanidad", walls: ["#3e2152", "#6e3975", "#241b41"], seam: "#fab9fa", formation: [2, 1, 2, 3, 0], vents: [1, -1, -1, 1, 1], sweep: 52, beat: 4.2, gate: 56, reward: "Beam surge" },
  { name: "Grutas de la Carga", walls: ["#452c3a", "#75464b", "#292645"], seam: "#ffd689", formation: [2, 3, 1, 3, 2, 0], vents: [-1, -1, 1, -1, 1], sweep: 76, beat: 3.7, gate: 77, reward: "Dragon reserve" },
] as const;

export const capsuleCanyon = (level: number) => canyons[level - 1];

export function canyonScenery(level: number) {
  const canyon = capsuleCanyon(level), [base, relief, shade] = canyon.walls;
  let tile: HTMLCanvasElement | undefined;
  if (typeof document !== "undefined") {
    const image = document.createElement("canvas");
    image.width = 720;
    image.height = 1000;
    const g = image.getContext("2d");
    if (g) {
      tile = image;
      const dim = g.createLinearGradient(0, 200, 0, 900);
      dim.addColorStop(0, base);
      dim.addColorStop(.51, shade);
      dim.addColorStop(1, base);
      g.fillStyle = dim;
      g.fillRect(0, 0, 720, 1000);
      for (let i = 0; i < 15; i++) {
        const x = i * 53 - 20;
        const y = 305 + (i * 97 + level * 51) % 452;
        switch (level) {
          case 1:
          case 4:
            slab(g, x, 180, 28, 640, relief + "77", 2);
            line(g, x, y, x + 49, y - 104, canyon.seam + "42", 10);
            break;
          case 2:
          case 6:
            oval(g, x + 20, y, 51, 117, relief + "aa");
            oval(g, x + 20, y + (level === 2 ? 34 : -34), 39, 78, shade);
            break;
          case 3:
          case 9:
            g.beginPath();
            g.moveTo(x, y + 136);
            g.lineTo(x + 36, y - 108);
            g.lineTo(x + 69, y + 72);
            g.closePath();
            g.fillStyle = relief;
            g.fill();
            line(g, x + 36, y - 108, x + 47, y + 105, canyon.seam + "68", 5);
            break;
          case 5:
          case 8:
            slab(g, x, y, 112, 94, relief, 8);
            for (let k = 1; k < 4; k++) line(g, x, y + k * 20, x + 105, y + k * 20, canyon.seam + "33", 5);
            break;
          case 7:
          case 10:
            line(g, x, y + 230, x + 101, y - 104, relief, 17);
            line(g, x + 43, y + 98, x + 123, y + 40, canyon.seam + "39", 9);
            break;
        }
      }
    }
  }
  return (g: G, distance: number) => {
    if (!tile) { g.fillStyle = shade; g.fillRect(0, 0, 720, 1000); return; }
    const x = distance * .22 % 720;
    g.drawImage(tile, -x, 0);
    g.drawImage(tile, 720 - x, 0);
  };
}
