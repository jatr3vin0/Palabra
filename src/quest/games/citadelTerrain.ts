import { line, oval, ring, slab, type G } from "./field";

const settlements = [
  ["#15132d", "#393150", "#594678", "#dfacfb"],
  ["#391611", "#652822", "#a0452d", "#ffa350"],
  ["#0c2439", "#265c83", "#317e9b", "#a4f4fd"],
  ["#253126", "#385b38", "#6e8850", "#d7e68b"],
  ["#242641", "#526c96", "#819fc5", "#ddf8ff"],
  ["#302217", "#674529", "#966335", "#ffe186"],
  ["#201734", "#482954", "#814a97", "#f59cdb"],
  ["#103034", "#145c5b", "#258879", "#8ff9ca"],
  ["#201e3c", "#343765", "#5b62a1", "#c2b4ff"],
  ["#250f20", "#542441", "#8a3e53", "#ffc38f"],
] as const;

export const terrainIndex = (level: number) => (Math.max(1, level) - 1) % settlements.length;
const period = 800;

export function citadelTerrain(level: number) {
  const shape = terrainIndex(level), [deep, floor, wall, lit] = settlements[shape];
  let tile: HTMLCanvasElement | undefined;
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = 720;
    canvas.height = period;
    const g = canvas.getContext("2d");
    if (g) {
      tile = canvas;
      const haze = g.createLinearGradient(0, 0, 720, 0);
      haze.addColorStop(0, floor);
      haze.addColorStop(.48, deep);
      haze.addColorStop(1, floor);
      g.fillStyle = haze;
      g.fillRect(0, 0, 720, period);
      for (let i = 0; i < 76; i++) {
        const x = i * 173 % 720, y = i * 219 % period;
        line(g, x, y, x + 8 + i % 19, y + 6, floor, 2);
      }
      for (let i = -1; i <= 4; i++) {
        const y = i * 200 + 56;
        switch (shape) {
          case 0: // Opposing watchtowers.
            for (let x = 90; x < 700; x += 540) {
              slab(g, x - 57, y, 114, 120, deep, 8);
              slab(g, x - 57, y - 12, 114, 77, wall, 8);
              for (let u = -1; u <= 1; u++) slab(g, x + u * 32 - 9, y + 21, 18, 28, lit, 4);
            }
            break;
          case 1: // Broken magma bridges.
            line(g, -20, y - 42, 740, y + 127, wall, 43);
            line(g, -20, y - 35, 740, y + 134, lit, 6);
            slab(g, 60 + (i & 1) * 236, y - 12, 193, 66, deep, 9);
            break;
          case 2: // Canals and locks.
            g.fillStyle = floor;
            g.fillRect(120, y - 50, 154, 201);
            g.fillRect(446, y - 50, 154, 201);
            for (let j = 0; j < 5; j++) {
              line(g, 139 + j * 22, y + j * 22, 179 + j * 22, y + j * 22, lit, 3);
              line(g, 471 + j * 22, y + j * 22, 515 + j * 22, y + j * 22, lit, 3);
            }
            slab(g, 254, y + 36, 211, 23, wall, 5);
            break;
          case 3: // Stepped gardens.
            for (let j = 0; j < 5; j++) {
              const x = 45 + j * 121;
              oval(g, x + (i & 1) * 40, y + j * 16, 41, 24, wall);
              oval(g, x + (i & 1) * 40, y + j * 16 - 8, 25, 12, lit);
            }
            break;
          case 4: // Ice crevasses and faceted shelves.
            for (let j = 0; j < 5; j++) {
              const x = j * 150 - 48 + (i & 1) * 65;
              g.fillStyle = wall;
              g.beginPath(); g.moveTo(x, y + 42); g.lineTo(x + 75, y - 54);
              g.lineTo(x + 106, y + 26); g.lineTo(x + 32, y + 105); g.fill();
              line(g, x + 12, y + 42, x + 75, y - 54, lit, 4);
            }
            break;
          case 5: // Foundry pipes and furnaces.
            for (let x = 124; x < 700; x += 235) {
              line(g, x, y - 31, x + 69, y + 37, wall, 22);
              slab(g, x - 79, y - 39, 98, 128, deep, 9);
              slab(g, x - 67, y - 10, 70, 46, lit, 7);
              for (let j = 0; j < 3; j++) line(g, x - 59, y + j * 12, x - 8, y + j * 12, wall, 6);
            }
            break;
          case 6: // Hanging arc gates.
            for (let j = 0; j < 3; j++) {
              const x = 120 + j * 240 + (i & 1) * 56;
              oval(g, x, y + 43, 77, 70, wall);
              oval(g, x, y + 53, 57, 57, deep);
              ring(g, x, y + 35, 26, lit, 4);
            }
            break;
          case 7: // Hourglass turbine farms.
            line(g, 110, y, 610, y, wall, 12);
            for (let x = 104; x < 700; x += 171) {
              oval(g, x, y, 44, 52, floor);
              ring(g, x, y, 43, lit, 4);
              line(g, x - 29, y - 29, x + 29, y + 29, wall, 12);
              line(g, x + 29, y - 29, x - 29, y + 29, wall, 12);
            }
            break;
          case 8: // Stair-step ramps.
            for (let j = 0; j < 6; j++) {
              const x = i & 1 ? j * 106 : 614 - j * 106;
              slab(g, x, y + j * 18, 104, 92, wall, 4);
              slab(g, x + 3, y + j * 18 + 4, 98, 19, lit, 3);
              slab(g, x + 8, y + j * 18 + 31, 90, 48, floor, 3);
            }
            break;
          default: // Damaged circular bastion.
            oval(g, 360, y + 34, 218, 97, wall);
            oval(g, 360, y + 33, 165, 73, deep);
            ring(g, 360, y + 34, 59, lit, 7);
            for (let j = -1; j <= 1; j += 2) {
              line(g, 360 + j * 163, y, 360 + j * 191, y + 52, deep, 30);
              line(g, 360 + j * 190, y + 22, 360 + j * 285, y + 82, lit, 4);
            }
        }
      }
    }
  }
  return (g: G, time: number) => {
    if (!tile) {
      g.fillStyle = deep;
      g.fillRect(0, 0, 720, 1000);
      return;
    }
    const y = (time * (114 + shape * 2.7)) % period - period;
    for (let row = y; row < 1000; row += period) g.drawImage(tile, 0, row);
  };
}
