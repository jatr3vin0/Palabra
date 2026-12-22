import { line, oval, slab, type G } from "./field";

const coasts = [
  ["#075772", "#279190", "#15ad9c", "#f2d591", "#5e965d", "#225c54"],
  ["#12697a", "#1d8d9b", "#6fd6c5", "#e9da9f", "#76ae68", "#1a6c6b"],
  ["#1f4280", "#376780", "#9bc6d0", "#bfc0b3", "#737488", "#3c465f"],
  ["#042944", "#155875", "#3d89ae", "#ddb873", "#626b5f", "#2c4946"],
  ["#186974", "#438982", "#89bfb0", "#d6cb90", "#406e58", "#21494d"],
  ["#143b72", "#367895", "#c9e9e2", "#e1dcc0", "#86a399", "#477386"],
  ["#363360", "#60668c", "#c4a9ba", "#eda978", "#a05f6b", "#5f3b59"],
  ["#252c5a", "#485988", "#9190cc", "#cbafd9", "#7676a0", "#484470"],
  ["#28516d", "#528395", "#ace0d3", "#e4ca93", "#62797c", "#2f5c6c"],
  ["#1d315b", "#514968", "#b39cdc", "#d4b88c", "#626884", "#404366"],
] as const;
export const coastlineIndex = (level: number) => (Math.max(1, level) - 1) % coasts.length;

function polygon(g: G, shape: number, x: number, y: number, w: number, h: number, fill: string) {
  g.fillStyle = fill;
  g.beginPath();
  for (let n = 0; n < 12; n++) {
    const angle = n * Math.PI / 6;
    const ridge = 1 + .18 * Math.sin(n * (shape + 3.07) + shape) - .13 * Math.cos(n * .87 + shape);
    const dx = Math.cos(angle) * ridge, dy = Math.sin(angle) * ridge;
    g.lineTo(x + dx * w, y + dy * h + dx * (shape % 2 ? 11 : -11));
  }
  g.closePath();
  g.fill();
}

export function carrierCoast(level: number) {
  const shape = coastlineIndex(level), pal = coasts[shape];
  let context: G | undefined, water: CanvasGradient | undefined;
  function sea(g: G) {
    if (context !== g || !water) {
      context = g;
      water = g.createLinearGradient(0, 0, 720, 1000);
      water.addColorStop(0, pal[0]);
      water.addColorStop(.54, pal[1]);
      water.addColorStop(1, pal[0]);
    }
    g.fillStyle = water;
    g.fillRect(0, 0, 720, 1000);
  }

  function art(g: G, time: number) {
    for (let i = 0; i < 47; i++) {
      const x = (i * (217 + shape * 16)) % 726, y = (time * (131 + shape * 8) + i * (297 + 7 * shape)) % 1030;
      line(g, x, y, x + 15 + shape, y - 4 - shape % 3, "#dbfff24f", 3.5);
    }
    for (let i = 0; i < 3; i++) {
      const y = ((time * (112 + shape * 6.7) + i * (661 - shape * 5)) % 1550) - 260;
      const x = shape === 0 ? 49 + i * 311 : 53 + ((i * (267 + shape * 9) + shape * 161) % 635);
      const w = 99 + (13 * i + shape * 15) % 51, h = 118 + (i * 29 + shape * 11) % 83;
      if (shape === 1 || shape === 5) {
        oval(g, x, y, w + 22, h + 17, pal[2]);
        oval(g, x, y, w, h, pal[3]);
        oval(g, x + 9, y - 10, w * .78, h * .82, shape === 1 ? pal[1] : pal[4]);
        if (shape === 1) oval(g, x + 21, y + 27, w * .54, h * .59, pal[0]);
      } else {
        polygon(g, shape, x, y, w + 15, h + 18, pal[2]);
        polygon(g, shape, x, y, w, h, pal[3]);
        polygon(g, shape, x, y - 5, w * .78, h * .81, pal[4]);
      }
      const n = shape === 1 ? 0 : shape === 3 || shape === 8 ? 6 : 11;
      for (let j = 0; j < n; j++) {
        const px = x + w * .61 * Math.sin(j * 4.12 + shape) * Math.cos(j * 3.37);
        const py = y + h * .71 * Math.cos(j * 2.79);
        if (shape === 3 || shape === 8) {
          slab(g, px - 16, py - 23, 32, 46, pal[5], 4);
          line(g, px - 12, py - 15, px + 12, py - 15, pal[3], 4);
        } else if (shape === 2 || shape === 5 || shape === 6) {
          polygon(g, 4 + shape, px, py, 26, 49, pal[5]);
          line(g, px + 7, py - 21, px - 5, py + 4, pal[2], 4);
        } else {
          oval(g, px - 3, py + 4, 18, 23, pal[5]);
          oval(g, px - 6, py - 4, 13, 14, pal[4]);
        }
      }
      if (shape === 3 || shape === 8) {
        const side = i % 2 ? -1 : 1;
        line(g, x + side * 44, y + 23, x + side * (w + 72), y + 23, pal[3], 13);
        line(g, x + side * (w + 72), y + 23, x + side * (w + 72), y + 66, pal[5], 12);
      }
      if (shape === 6) {
        oval(g, x, y - 32, 36, 49, pal[5]);
        oval(g, x + 9, y - 39, 24, 31, pal[3]);
        line(g, x + 9, y - 25, x + 41, y + 43, "#ffa486", 8);
      }
      if (shape === 9) {
        line(g, x - 22, y - 64, x + 8, y + 11, "#d2b7e5b8", 5);
        line(g, x + 8, y + 11, x - 13, y + 13, "#d2b7e5b8", 5);
        line(g, x - 13, y + 13, x + 33, y + 86, "#d2b7e5b8", 5);
      }
    }
  }
  return { sea, art };
}
