import { line, oval, ring, slab, type G } from "./field";

const routes = [
  { name: "Reed estuary", ground: [191, 392, 558, 258], channel: [128, 73, .0038], gap: [0, 37, 117], air: [38, 57, 136], gift: "Escort armor", ink: ["#294d45", "#497260", "#8eaa80", "#bfa873", "#407f80"] },
  { name: "Sunken colonnade", ground: [522, 271, 464, 174], channel: [64, 178, .0028], gap: [-32, 63, 106], air: [31, 92, 135], gift: "Wider bomb blast", ink: ["#605345", "#926d54", "#c09d77", "#ebc18c", "#407c8c"] },
  { name: "Basalt steps", ground: [349, 145, 507, 598], channel: [166, 42, .0048], gap: [34, 54, 112], air: [52, 71, 139], gift: "Twin air shot", ink: ["#172a43", "#374964", "#67819d", "#b0a8a5", "#486797"] },
  { name: "Mirror delta", ground: [478, 281, 119, 532], channel: [118, 131, .0025], gap: [-56, 52, 100], air: [33, 94, 144], gift: "Current shield", ink: ["#2c4b60", "#466b86", "#8ba8b3", "#b4bccc", "#4d98a8"] },
  { name: "Amber terraces", ground: [230, 555, 306, 478], channel: [166, 56, .0033], gap: [59, 46, 106], air: [63, 55, 127], gift: "Quick bomb reload", ink: ["#583e36", "#8a5744", "#ae8462", "#e0ad69", "#667884"] },
  { name: "Luminous reefs", ground: [359, 563, 204, 332], channel: [131, 105, .0043], gap: [-6, 99, 112], air: [43, 105, 137], gift: "Double air and armor", ink: ["#23385b", "#4d5285", "#9d84aa", "#d3aec6", "#4d6ca4"] },
  { name: "Iron aqueduct", ground: [560, 372, 165, 439], channel: [97, 149, .0021], gap: [58, 80, 95], air: [56, 77, 143], gift: "Wide, fast bombs", ink: ["#283440", "#52606c", "#8297a0", "#b6b39d", "#527985"] },
  { name: "Glacier channels", ground: [250, 138, 558, 387], channel: [168, 62, .0045], gap: [-64, 74, 115], air: [42, 100, 145], gift: "Twin fire without drift", ink: ["#293c5a", "#567496", "#97b6c9", "#d6e2e1", "#547bc1"] },
  { name: "Copper floodplain", ground: [442, 219, 523, 392], channel: [79, 164, .0026], gap: [25, 104, 101], air: [68, 64, 128], gift: "Shield and quick reload", ink: ["#543843", "#865957", "#b07865", "#e4a88b", "#526d88"] },
  { name: "Broken observatory", ground: [187, 449, 569, 283], channel: [151, 91, .0037], gap: [-38, 92, 102], air: [57, 84, 146], gift: "All weapons boost", ink: ["#242940", "#4c476c", "#8d759c", "#dbadc2", "#566c9a"] },
] as const;

export const deltaRoute = (level: number) => routes[(Math.max(1, level) - 1) % routes.length];
export const routeNumber = (level: number) => (Math.max(1, level) - 1) % routes.length;

export function deltaLandscape(level: number) {
  const type = routeNumber(level), [deep, middle, detail, shore] = deltaRoute(level).ink;
  const span = 720, high = 1000;
  let texture: HTMLCanvasElement | undefined;
  if (typeof document !== "undefined") {
    const tile = document.createElement("canvas");
    tile.width = span;
    tile.height = high;
    const g = tile.getContext("2d");
    if (g) {
      texture = tile;
      const tint = g.createLinearGradient(0, 0, span, 300);
      tint.addColorStop(0, middle);
      tint.addColorStop(.47, deep);
      tint.addColorStop(1, middle);
      g.fillStyle = tint;
      g.fillRect(0, 0, span, high);
      for (let k = 0; k < 123; k++) {
        const x = k * (179 + type * 4) % span, y = k * (227 - type * 3) % high;
        const layer = k % 3 === 0 ? detail : middle;
        if (type === 0 || type === 5) {
          oval(g, x + 3, y + 4, 14 + k % 17, 19 + k % 19, deep);
          oval(g, x, y, 12 + k % 15, 15 + k % 12, layer);
          if (k % 8 === 0) ring(g, x + 13, y + 8, 36, middle);
        } else if (type === 1 || type === 6 || type === 9) {
          if (k % 3) continue;
          slab(g, x - 35, y - 24, 70, 53, deep, 3);
          line(g, x - 35, y - 24, x + 35, y - 24, layer, 8);
          if (type === 1) {
            for (let pillar = -1; pillar <= 1; pillar++) line(g, x + 21 * pillar, y - 23, x + 21 * pillar, y + 25, shore, 5);
          } else if (type === 6) {
            line(g, x - 35, y + 21, x + 35, y + 21, shore, 5);
            line(g, x - 30, y + 19, x + 29, y - 19, layer, 6);
          } else {
            ring(g, x, y + 2, 26, layer, .64);
            line(g, x, y, x + 27, y - 24, shore, 4);
          }
        } else if (type === 4 || type === 8) {
          if (k % 3) continue;
          for (let step = 0; step < 4; step++) {
            const px = x - 55 + step * 19, py = y + step * 11;
            slab(g, px, py, 77, 20, layer, 3);
            line(g, px + 1, py, px + 74, py, shore, 4);
          }
        } else {
          g.fillStyle = layer;
          g.beginPath();
          g.moveTo(x - 24, y + 32); g.lineTo(x + 10, y - 34);
          g.lineTo(x + (type === 7 ? 32 : 41), y - 5); g.lineTo(x + 4, y + 15); g.fill();
          if (k % 3 === 0) line(g, x - 24, y + 32, x + 10, y - 34, type === 3 ? middle : shore, 2.5);
        }
      }
    }
  }
  return (g: G, scroll: number) => {
    if (!texture) {
      g.fillStyle = deep;
      g.fillRect(0, 0, span, high);
      return;
    }
    const offset = scroll * .82 % high;
    g.drawImage(texture, 0, offset - high);
    g.drawImage(texture, 0, offset);
  };
}
