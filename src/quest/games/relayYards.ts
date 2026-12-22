import { line, oval, slab, type G } from "./field";

const yards = [
  { title: "Dique del alba", hues: ["#101f3e", "#3e6088", "#9bfff0"], lanes: [379, 551, 665, 401, 514, 620, 349, 546], sweep: 82, clock: 2.79, gift: "Reserve shield" },
  { title: "Astillero de barro", hues: ["#302039", "#8c514c", "#ffbd9d"], lanes: [560, 455, 331, 574, 372, 642, 503, 437], sweep: 67, clock: 2.66, gift: "Longer guard" },
  { title: "Taller de tiza", hues: ["#1a2f42", "#56798f", "#d5faff"], lanes: [430, 606, 496, 350, 562, 438, 598, 381], sweep: 76, clock: 2.7, gift: "Missile reserve" },
  { title: "Fábrica de ámbar", hues: ["#3a2636", "#8a6146", "#ffdf8c"], lanes: [329, 514, 593, 377, 649, 477, 402, 559], sweep: 91, clock: 2.83, gift: "Clear the lane" },
  { title: "Pórtico de jade", hues: ["#152d39", "#377865", "#a1f4cb"], lanes: [627, 441, 533, 361, 475, 594, 338, 519], sweep: 63, clock: 2.75, gift: "Repair and reload" },
  { title: "Columnas del viento", hues: ["#202549", "#655f9d", "#e7c5ff"], lanes: [473, 627, 383, 557, 338, 512, 623, 429], sweep: 94, clock: 2.82, gift: "Longer core window" },
  { title: "Canal sumergido", hues: ["#0b3048", "#286683", "#9fe3e3"], lanes: [576, 632, 444, 364, 528, 410, 350, 593], sweep: 72, clock: 2.65, gift: "Docking reserve" },
  { title: "Muro de cobre", hues: ["#3a263e", "#8f574f", "#ffc79a"], lanes: [395, 522, 334, 611, 561, 382, 469, 626], sweep: 88, clock: 2.81, gift: "Piercing supply" },
  { title: "Puentes de ceniza", hues: ["#312744", "#754e72", "#ffdba8"], lanes: [601, 369, 505, 585, 419, 642, 458, 320], sweep: 78, clock: 2.77, gift: "Armor and lane clear" },
  { title: "Astillero del Pacto", hues: ["#181c3e", "#545981", "#a6ffe9"], lanes: [486, 561, 637, 351, 580, 428, 517, 384], sweep: 96, clock: 2.84, gift: "Final reserve" },
] as const;
export const relayYard = (level: number) => yards[Math.min(10, Math.max(1, level)) - 1];

export function yardBackdrop(level: number) {
  const yard = relayYard(level);
  const [dark, steel, glow] = yard.hues;
  let art: HTMLCanvasElement | undefined;
  if (typeof document !== "undefined") {
    const tile = document.createElement("canvas");
    tile.width = 720; tile.height = 1000;
    const g = tile.getContext("2d");
    if (g) {
      art = tile;
      const shade = g.createLinearGradient(0, 180, 0, 842);
      shade.addColorStop(0, steel); shade.addColorStop(.39, dark); shade.addColorStop(1, "#10162b");
      g.fillStyle = shade; g.fillRect(0, 0, 720, 1000);
      for (let i = -1; i < 10; i++) {
        const x = i * 90, y = 261 + (level * 53 + i * 153 + 153) % 500;
        const kind = (level - 1) % 5;
        if (kind === 0 || kind === 3) {
          slab(g, x, 205, 25, 596, steel + "9c", 4);
          line(g, x + 9, y, x + 83, y - 107, glow + "38", kind ? 14 : 7);
        } else if (kind === 1) {
          oval(g, x + 29, y, 63, 111, steel + "71");
          oval(g, x + 29, y - 16, 43, 72, dark);
        } else if (kind === 2) {
          slab(g, x - 25, y, 124, 35, steel, 5);
          line(g, x, 208, x + 36, y + 3, glow + "36", 10);
        } else {
          slab(g, x, y, 76, 202, steel + "81", 7);
          for (let j = 1; j < 4; j++) line(g, x + 8, y + j * 33, x + 67, y + j * 33, glow + "45", 7);
        }
      }
      for (let j = 0; j < 10; j++) line(g, 0, 292 + j * 51, 720, 277 + j * 51, glow + "15", 2);
    }
  }
  return (g: G, time: number) => {
    if (art) {
      const scroll = (time * 42) % 720;
      g.drawImage(art, -scroll, 0); g.drawImage(art, 720 - scroll, 0);
    } else { g.fillStyle = dark; g.fillRect(0, 0, 720, 1000); }
  };
}
