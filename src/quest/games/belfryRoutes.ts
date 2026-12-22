import type { GameCtx, Round } from "../engine";
import { pictogramReady } from "../pictos";
import { line, oval, slab, type G } from "./field";

const courses = [
  { name: "Canal del Alba", ground: "#367c73", line: "#84c8a3", dark: "#235d68", accent: "#e7e9a5", cloud: [360, 155, 555, 290, 473], signs: [101, 523, 314, 626, 208, 415], flights: [148, 360, 559], drift: 1, reward: "Extra shield" },
  { name: "Huertos de Esmeralda", ground: "#446d49", line: "#95ab59", dark: "#292e49", accent: "#e9d08b", cloud: [209, 517, 138, 613, 348], signs: [386, 130, 603, 271, 469, 556], flights: [89, 268, 448], drift: -1, reward: "Wing volley" },
  { name: "Acueducto de Tiza", ground: "#506a84", line: "#a9bdcb", dark: "#273f61", accent: "#f3f0c2", cloud: [584, 207, 439, 128, 323], signs: [557, 278, 435, 128, 646, 319], flights: [241, 414, 608], drift: 1, reward: "Bomb recharge" },
  { name: "Tejados de Ámbar", ground: "#805450", line: "#c57863", dark: "#49283f", accent: "#ffe0a0", cloud: [125, 616, 183, 371, 508], signs: [296, 640, 103, 520, 210, 425], flights: [93, 345, 622], drift: -1, reward: "Long catch" },
  { name: "Miradores de Jade", ground: "#286052", line: "#6fa498", dark: "#1c3e55", accent: "#dff6a9", cloud: [284, 468, 372, 602, 134], signs: [612, 423, 244, 134, 528, 378], flights: [142, 293, 496], drift: 1, reward: "Armor reserve" },
  { name: "Desfiladero de Cobre", ground: "#865b53", line: "#df9b70", dark: "#5b3549", accent: "#ffd3af", cloud: [548, 127, 369, 598, 188], signs: [156, 328, 487, 602, 238, 399], flights: [283, 441, 630], drift: -1, reward: "Longer cover" },
  { name: "Bóvedas del Viento", ground: "#47547a", line: "#838cae", dark: "#252941", accent: "#f3c2df", cloud: [190, 578, 302, 492, 112], signs: [486, 629, 186, 362, 98, 537], flights: [128, 359, 603], drift: 1, reward: "Wider ground strike" },
  { name: "Campiña de los Ecos", ground: "#5a597e", line: "#ac8fb2", dark: "#3d3c65", accent: "#f8d2cd", cloud: [625, 242, 520, 152, 408], signs: [205, 360, 593, 106, 459, 280], flights: [211, 347, 523], drift: -1, reward: "Harmonic bonus" },
  { name: "Torres de la Ceniza", ground: "#5a4657", line: "#ae7380", dark: "#392c4b", accent: "#ffe4a7", cloud: [100, 346, 618, 243, 466], signs: [350, 117, 626, 232, 555, 449], flights: [123, 320, 637], drift: 1, reward: "Reflect nearby fire" },
  { name: "Campanario de Alerta", ground: "#433e63", line: "#a17994", dark: "#251f45", accent: "#ffdc92", cloud: [347, 609, 112, 516, 238], signs: [636, 175, 483, 259, 347, 104], flights: [173, 402, 602], drift: -1, reward: "Bell-stun extension" },
] as const;

export const belfryRoute = (level: number) => courses[Math.max(1, Math.min(10, level)) - 1];

const modes = { w2p: 0, p2w: 1, w2e: 2, e2w: 3 };
const light = [{ hl: 0 }, { hl: 1 }];

export function bellCards(c: GameCtx) {
  const words = new WeakMap<Round["target"], Map<number, HTMLCanvasElement>>();
  return (g: G, word: Round["target"], mode: Round["mode"], x: number, y: number, size: number, lit = 0) => {
    let cards = words.get(word);
    let key = size * 8 + modes[mode] * 2 + lit;
    let tile = cards?.get(key);
    if (!tile && mode === "w2p" && !pictogramReady(word.emoji)) {
      mode = "w2e";
      key = size * 8 + modes.w2e * 2 + lit;
      tile = cards?.get(key);
    }
    if (!tile && typeof document !== "undefined") {
      const image = document.createElement("canvas");
      image.width = 530; image.height = 288;
      const ctx = image.getContext("2d");
      if (ctx) {
        ctx.setTransform(2, 0, 0, 2, 0, 0);
        c.item(ctx, word, mode, 132.5, 72, size, light[lit]);
        if (!cards) { cards = new Map(); words.set(word, cards); }
        cards.set(key, image);
        tile = image;
      }
    }
    if (tile) g.drawImage(tile, x - 132.5, y - 72, 265, 144);
    else c.item(g, word, mode, x, y, size, light[lit]);
  };
}

export function flightScenery(level: number) {
  const route = belfryRoute(level);
  let ground: HTMLCanvasElement | undefined;
  if (typeof document !== "undefined") {
    const tile = document.createElement("canvas");
    tile.width = 720;
    tile.height = 680;
    const g = tile.getContext("2d");
    if (g) {
      ground = tile;
      g.fillStyle = route.ground;
      g.fillRect(0, 0, 720, 680);
      for (let offset = -680; offset <= 680; offset += 680) {
        for (let i = 0; i < 8; i++) {
          const y = offset + i * 85, x = (level * 151 + i * 193) % 720;
          const east = (i + level) % 2 ? 1 : -1;
          switch (level) {
            case 1:
            case 3:
              line(g, 438 - i * 24, y, 414 - i * 24, y + 85, route.dark, 147);
              line(g, 479 - i * 24, y, 455 - i * 24, y + 85, route.line, 13);
              if (level === 3) slab(g, x - 147, y + 32, 294, 21, route.accent, 6);
              break;
            case 2:
              for (let j = 0; j < 7; j++) {
                oval(g, 53 + j * 102, y + 48, 39, 27, route.dark);
                oval(g, 48 + j * 102, y + 39, 26, 20, route.line);
              }
              break;
            case 4:
            case 10:
              slab(g, x - 64, y - 23, 128, 73, route.dark, 3);
              for (let j = 0; j < 4; j++) line(g, x + j * 26 - 40, y - 16, x + j * 26 - 40, y + 36, route.line, 8);
              if (level === 10) oval(g, x, y, 24, 28, route.accent);
              break;
            case 5:
              oval(g, x, y, 116, 50, route.dark);
              oval(g, x + 23, y - 17, 52, 31, route.line);
              slab(g, x - 40, y + 16, 80, 14, route.accent, 4);
              break;
            case 6:
              line(g, east === 1 ? 0 : 720, y - 80, x, y + 22, route.dark, 85);
              line(g, east === 1 ? 0 : 720, y - 57, x, y + 39, route.line, 14);
              break;
            case 7:
              slab(g, x - 94, y - 35, 188, 95, route.dark, 38);
              slab(g, x - 63, y - 17, 126, 67, route.line, 29);
              line(g, x - 42, y + 34, x + 45, y + 34, route.accent, 6);
              break;
            case 8:
              for (let j = 0; j < 3; j++) oval(g, x + 36 * j, y + 15 * j, 81 - 15 * j, 39 - 7 * j, j ? route.line : route.dark);
              break;
            case 9:
              for (let j = 0; j < 5; j++) slab(g, x + j * 26 - 52, y - j * 7, 20, 94 + j * 8, j % 2 ? route.line : route.dark, 5);
              oval(g, x + 52, y - 25, 7, 9, route.accent);
              break;
          }
        }
      }
    }
  }
  return (g: G, time: number) => {
    if (!ground) {
      g.fillStyle = route.ground;
      g.fillRect(0, 0, 720, 1000);
      return;
    }
    const y = time * (47 + 2 * level) % 680 - 680;
    for (let i = 0; i < 3; i++) g.drawImage(ground, 0, y + i * 680);
    g.fillStyle = "#17203336";
    g.fillRect(0, 0, 720, 1000);
  };
}
