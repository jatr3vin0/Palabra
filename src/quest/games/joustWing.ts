import { clamp } from "../draw";
import { oval, runner, type G } from "./field";

type Bird = { x: number; y: number; dir: number; flap: number; mind: number };
const width = 192, height = 170, originX = 91, originY = 103, frames = 9;
let sprites: HTMLCanvasElement[] | undefined;

function drawWing(g: G, flap: number, mind: number) {
  const color = mind === 0
    ? "#32efe0"
    : mind === 1
      ? "#eb5576"
      : mind === 2
        ? "#a8bcca"
        : "#596dff";
  const dark = mind === 0 ? "#075972" : "#5d243e";
  // Two sweeping tails and layered feathers show direction even in silhouette.
  for (let i = 0; i < 2; i++) {
    g.fillStyle = i ? dark : color;
    g.beginPath();
    g.moveTo(-24, -10);
    g.quadraticCurveTo(-70, 20, -85, 7 + i * 22);
    g.quadraticCurveTo(-44, 46, -7, 9);
    g.fill();
  }
  runner(g, -4, -3, 0, dark);
  oval(g, 0, 0, 49, 24, dark);
  oval(g, 4, -3, 44, 18, color);
  oval(g, 32, -14, 23, 24, color);
  oval(g, 40, -10, 15, 13, "#fff0cb");
  oval(g, 42, -18, 5, 6, "#14203b");
  oval(g, 44, -20, 2, 2, "white");
  g.fillStyle = "#ffac39";
  g.beginPath();
  g.moveTo(51, -17);
  g.lineTo(72, -9);
  g.lineTo(52, -4);
  g.fill();
  g.rotate(-0.55 + Math.max(0, flap) * 7);
  for (let i = 0; i < 4; i++) {
    oval(
      g,
      -23 - i * 6,
      6 - i * 6,
      33 - i * 2,
      9,
      i === 3 ? "#fff7d0" : i % 2 ? color : dark,
    );
  }
}

function atlas() {
  if (sprites || typeof document === "undefined") return sprites;
  const images: HTMLCanvasElement[] = [];
  for (let mind = 0; mind < 4; mind++) {
    const image = document.createElement("canvas");
    image.width = width * frames;
    image.height = height;
    const tool = image.getContext("2d");
    if (!tool) return;
    for (let frame = 0; frame < frames; frame++) {
      tool.setTransform(1, 0, 0, 1, frame * width + originX, originY);
      drawWing(tool, .17 * frame / (frames - 1), mind);
    }
    images.push(image);
  }
  sprites = images;
  return images;
}

export function wing(g: G, p: Bird, ally: boolean) {
  const mind = ally ? 0 : p.mind;
  const sprite = atlas()?.[mind];
  const frame = Math.round(clamp(p.flap / .17, 0, 1) * (frames - 1));
  const fit = Math.min(1.12, g.canvas.height * .72 / Math.max(1, g.canvas.width));
  g.save();
  g.translate(p.x, p.y);
  g.scale(.78 * p.dir * fit, .78);
  if (sprite) g.drawImage(sprite, width * frame, 0, width, height, -originX, -originY, width, height);
  else drawWing(g, p.flap, mind);
  g.restore();
}

const heraldWidth = 308, heraldHeight = 220, heraldFrames = 9;
let herald: HTMLCanvasElement | undefined;

function makeHerald() {
  const image = document.createElement("canvas");
  image.width = heraldWidth * heraldFrames;
  image.height = heraldHeight;
  const g = image.getContext("2d");
  if (!g) return;
  const metal = g.createLinearGradient(0, -100, 21, 39);
  metal.addColorStop(0, "#f4c9ff");
  metal.addColorStop(.30, "#955eac");
  metal.addColorStop(.64, "#492e61");
  metal.addColorStop(1, "#130d28");
  const brass = g.createLinearGradient(0, -77, 45, 27);
  brass.addColorStop(0, "#fff0be");
  brass.addColorStop(.35, "#d6a573");
  brass.addColorStop(1, "#783d5d");
  const feather = g.createLinearGradient(0, -94, 0, 55);
  feather.addColorStop(0, "#aa79c4");
  feather.addColorStop(.42, "#4d325f");
  feather.addColorStop(1, "#171222");
  for (let f = 0; f < heraldFrames; f++) {
    g.setTransform(1, 0, 0, 1, f * heraldWidth + 151, 127);
    const beat = f / (heraldFrames - 1);
    g.fillStyle = "#23172c";
    g.beginPath();
    g.moveTo(21, -2);
    g.quadraticCurveTo(-36, -48, -64, -14);
    g.lineTo(-134, 42);
    g.lineTo(-55, 26);
    g.lineTo(-102, 60);
    g.quadraticCurveTo(-22, 27, 21, -2);
    g.fill();

    // Stacked feather blades make the banking direction readable during the dive.
    for (const side of [-1, 1]) {
      g.save();
      g.scale(1, side);
      g.rotate((.28 + beat * .54) * (side === 1 ? 1 : .74));
      for (let i = 5; i >= 0; i--) {
        const y = i * 8 - 41;
        g.fillStyle = feather;
        g.strokeStyle = i % 2 ? "#d39bba" : "#633e76";
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(-6, 4);
        g.quadraticCurveTo(-48, y + 15, -118 - i * 2, y + 4);
        g.quadraticCurveTo(-81, y + 31, -34, i * 5 + 9);
        g.quadraticCurveTo(-13, 30, -6, 4);
        g.fill();
        g.stroke();
      }
      g.restore();
    }

    g.fillStyle = metal;
    g.strokeStyle = "#e8bfa3";
    g.lineWidth = 2.8;
    g.beginPath();
    g.moveTo(-31, -5);
    g.quadraticCurveTo(-3, -36, 46, -24);
    g.quadraticCurveTo(79, -26, 92, -52);
    g.lineTo(116, -47);
    g.lineTo(99, -31);
    g.quadraticCurveTo(71, -27, 65, 5);
    g.quadraticCurveTo(34, 37, -29, 14);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = brass;
    g.beginPath();
    g.moveTo(-9, -43);
    g.lineTo(27, -46);
    g.lineTo(49, -10);
    g.lineTo(31, 13);
    g.lineTo(9, 4);
    g.closePath();
    g.fill();
    g.stroke();
    g.fillStyle = metal;
    g.beginPath();
    g.moveTo(0, -56);
    g.lineTo(3, -75);
    g.lineTo(17, -93);
    g.lineTo(29, -81);
    g.lineTo(46, -72);
    g.lineTo(33, -54);
    g.lineTo(6, -50);
    g.closePath();
    g.fill();
    g.stroke();
    oval(g, 23, -67, 13, 3, "#140e2a");
    oval(g, 29, -67, 5, 2, "#ffce6d");
    oval(g, 98, -46, 5, 3, "#f0f99c");
    g.fillStyle = brass;
    g.beginPath();
    g.moveTo(27, -57);
    g.lineTo(133, -99);
    g.lineTo(115, -78);
    g.lineTo(32, -50);
    g.closePath();
    g.fill();
    oval(g, 22, -34, 9, 10, "#ffdba5");
    oval(g, 20, -35, 4, 6, "#d574b4");
  }
  return image;
}

export function envyWing(g: G, p: Bird, mode: number) {
  herald ??= makeHerald();
  if (!herald) return wing(g, p, false);
  const frame = Math.round(clamp(p.flap / .10, 0, 1) * (heraldFrames - 1));
  const fit = Math.min(1.12, g.canvas.height * .72 / Math.max(1, g.canvas.width));
  g.save();
  g.translate(p.x, p.y + 7);
  g.scale(p.dir * fit, 1);
  g.rotate(mode > 0 ? -.38 : mode < 0 ? .18 : 0);
  g.drawImage(herald, frame * heraldWidth, 0, heraldWidth, heraldHeight, -151, -127, heraldWidth, heraldHeight);
  g.restore();
}
