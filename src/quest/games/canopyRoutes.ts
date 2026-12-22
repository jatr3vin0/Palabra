import { line, oval, slab, type G } from "./field";

const routes = [
  { name: "Root watch", color: ["#477d6f", "#8db692", "#457969", "#234f43", "#bdd787"],
    pits: [790, 1560, 880, 1675, 752, 1744], widths: [113, 126, 129, 135, 131, 145], ledges: [360, 246, 468, 253, 459, 287, 499], drift: 79 },
  { name: "Ember ravine", color: ["#6a3938", "#ce7c59", "#844747", "#4e2839", "#ffc58e"],
    pits: [1012, 1740, 756, 1570, 967, 1649], widths: [134, 122, 119, 147, 141, 150], ledges: [360, 155, 220, 464, 543, 320, 147], drift: 89 },
  { name: "Mangrove crossing", color: ["#326e82", "#89cab5", "#438294", "#215066", "#a0fcdd"],
    pits: [750, 1721, 1020, 1654, 913, 1553], widths: [115, 141, 137, 116, 148, 136], ledges: [360, 554, 476, 284, 169, 358, 543], drift: 54 },
  { name: "Stone needle pass", color: ["#4b4766", "#8e98bd", "#6a6b91", "#383550", "#c9d5ef"],
    pits: [946, 1624, 800, 1775, 822, 1544], widths: [138, 126, 153, 120, 138, 142], ledges: [360, 434, 194, 399, 567, 392, 170], drift: 96 },
  { name: "Orchid terraces", color: ["#6e3869", "#dd94ab", "#94517c", "#592951", "#ffd1e2"],
    pits: [817, 1786, 975, 1734, 911, 1800], widths: [120, 141, 128, 150, 123, 155], ledges: [360, 160, 336, 569, 382, 203, 354], drift: 67 },
  { name: "Midnight roots", color: ["#242543", "#5b7090", "#424167", "#1c2444", "#aabcf7"],
    pits: [752, 1568, 944, 1782, 1009, 1670], widths: [136, 146, 120, 153, 130, 146], ledges: [360, 541, 312, 102, 351, 586, 346], drift: 105 },
  { name: "Sunken aqueduct", color: ["#386173", "#a6bac2", "#597e88", "#2a4d60", "#bceaf0"],
    pits: [986, 1660, 789, 1563, 757, 1697], widths: [147, 124, 139, 146, 153, 132], ledges: [360, 318, 591, 525, 273, 111, 361], drift: 61 },
  { name: "Golden ridge", color: ["#69633b", "#d8c478", "#9c8844", "#524326", "#ffe798"],
    pits: [923, 1812, 1042, 1552, 809, 1642], widths: [123, 148, 146, 133, 154, 141], ledges: [360, 427, 579, 335, 159, 243, 495], drift: 86 },
  { name: "Thunder orchard", color: ["#34375e", "#918ebb", "#5e5483", "#282645", "#e6bdff"],
    pits: [760, 1796, 858, 1514, 1040, 1603], widths: [134, 153, 129, 147, 154, 150], ledges: [360, 124, 351, 569, 511, 235, 113], drift: 114 },
  { name: "Jaguar’s escarpment", color: ["#433044", "#ab7073", "#754a63", "#372a44", "#fbe0ae"],
    pits: [1044, 1706, 756, 1800, 954, 1520], widths: [153, 137, 158, 133, 154, 158], ledges: [360, 556, 379, 159, 363, 562, 327], drift: 91 },
] as const;

export const canopyRoute = (level: number) => routes[(Math.max(1, level) - 1) % routes.length];

export function canopyScenery(level: number) {
  const route = canopyRoute(level);
  const [sky, mist, middle, dark, light] = route.color;
  const type = (Math.max(1, level) - 1) % routes.length;
  let tile: HTMLCanvasElement | undefined;
  if (typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = 960;
    canvas.height = 1000;
    const g = canvas.getContext("2d");
    if (g) {
      tile = canvas;
      const haze = g.createLinearGradient(0, 240, 0, 850);
      haze.addColorStop(0, sky);
      haze.addColorStop(.56, mist);
      haze.addColorStop(1, sky);
      g.fillStyle = haze;
      g.fillRect(0, 0, 960, 1000);
      for (let i = 0; i < 12; i++) {
        const x = 40 + i * 84, y = 500 + 67 * Math.sin(i * 2.1 + type);
        const a = i % 2 ? middle : dark;
        if (type === 0 || type === 2 || type === 5 || type === 8) {
          const height = type === 2 ? 67 : type === 5 ? 210 : 124;
          line(g, x, y + 355, x + 25, y - height, a, type === 5 ? 23 : 31);
          line(g, x, y + 336, x + 82, y + 264, a, 13);
          line(g, x + 12, y + 325, x - 57, y + 278, a, 10);
          if (type === 2) {
            for (let branch = -1; branch <= 1; branch++) line(g, x + 22, y - 24, x + branch * 65, y - 107, a, 15);
            oval(g, x + 17, y - 79, 68, 30, a);
          } else if (type === 8) {
            for (let petal = -1; petal <= 1; petal++) oval(g, x + petal * 46, y - 78, 36, 55, a);
            oval(g, x, y - 91, 8, 12, light);
          } else {
            oval(g, x + 22, y - height, type === 5 ? 46 : 91, 62, a);
            oval(g, x + 48, y - height - 28, type === 5 ? 59 : 45, 36, a);
          }
        } else if (type === 4 || type === 6 || type === 7) {
          const w = type === 4 ? 121 : type === 6 ? 138 : 115;
          slab(g, x - 36, y + 82, w, 295, a, 5);
          if (type === 6) {
            oval(g, x + 28, y + 144, 37, 47, sky);
            g.fillStyle = sky;
            g.fillRect(x - 9, y + 140, 74, 228);
            line(g, x - 36, y + 91, x - 36 + w, y + 91, light, 5);
          } else {
            for (let j = 0; j < 3; j++) {
              slab(g, x - 36 + j * 9, y + j * 38, w - j * 18, 52, a, 4);
              line(g, x - 30 + j * 9, y + j * 38, x - 44 + w - j * 9, y + j * 38, light, 4);
            }
          }
        } else {
          g.fillStyle = a;
          g.beginPath(); g.moveTo(x - 110, 860); g.lineTo(x - 26, y + 55);
          g.lineTo(x + 13, y - (type === 3 ? 115 : 32)); g.lineTo(x + 48, y + (type === 1 ? 18 : 103));
          g.lineTo(x + 91, 860); g.fill();
          line(g, x + 13, y - (type === 3 ? 115 : 32), x + 50, y + 107, light, 5);
          if (type === 9) line(g, x - 88, y + 161, x + 91, y + 179, dark, 11);
        }
      }
    }
  }
  return (g: G, camera: number) => {
    if (!tile) {
      g.fillStyle = sky;
      g.fillRect(0, 0, 720, 1000);
      return;
    }
    const x = camera * .23 % 960;
    g.drawImage(tile, -x, 0);
    if (x > 240) g.drawImage(tile, 960 - x, 0);
  };
}
