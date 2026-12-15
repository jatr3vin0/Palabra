import { vista } from "./skylines";
import type { LessonId } from "./lessons";
import type { GameCtx } from "../engine";
import { line, oval, ring, type G } from "./field";

// The skyline is rendered once per visit. It doubles as the arena for the local guardian.
const sin = Math.sin;
function facet(g: G, x: number, y: number, w: number, h: number, ink: string) {
  g.fillStyle = ink;
  g.beginPath();
  g.moveTo(x - w, y);
  g.lineTo(x + w * 0.35, y - h);
  g.lineTo(x + w, y);
  g.fill();
  g.fillStyle = "#ffffff2b";
  g.beginPath();
  g.moveTo(x - w, y);
  g.lineTo(x + w * 0.35, y - h);
  g.lineTo(x, y);
  g.fill();
}
function pigment(h: number, s: number, l: number) {
  const a = s * Math.min(l, 1 - l);
  function byte(n: number) {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))))
      .toString(16)
      .padStart(2, "0");
  }
  return "#" + byte(0) + byte(8) + byte(4);
}
export function palette(route: number, k: number) {
  const h = (route * 137.508 + 53 * k) % 360;
  return [
    pigment((h + 324) % 360, 0.72, 0.105),
    pigment(h, 0.68, 0.43),
    pigment((h + 45 + (route % 4) * 40) % 360, 0.96, 0.76),
  ];
}
export function landscape(
  k: number,
  seed: number,
  route: number,
  profile: number[],
  colors: string[],
  id: LessonId,
  emblem: ReturnType<typeof import("./insignia").insignia>,
) {
  if (typeof document === "undefined") return;
  const a = document.createElement("canvas");
  a.width = 720;
  a.height = 1000;
  const g = a.getContext("2d");
  if (!g) return;
  const [night, sky, sun] = colors;
  function random() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const wash = g.createLinearGradient(0, 130, 0, 970);
  wash.addColorStop(0, night);
  wash.addColorStop(0.5, sky);
  wash.addColorStop(1, night);
  g.fillStyle = wash;
  g.fillRect(0, 0, 720, 1000);
  const sx = 155 + random() * 410,
    sy = 330 + random() * 155;
  const halo = g.createRadialGradient(sx, sy, 15, sx, sy, 327);
  halo.addColorStop(0, sun);
  halo.addColorStop(1, sun + "00");
  g.fillStyle = halo;
  g.fillRect(0, 0, 720, 1000);
  for (let i = 0; i < 150; i++)
    oval(g, random() * 720, random() * 600 + 165, random() * 2, 2, "#ffffff88");
  if (k !== 2 && k !== 6) {
    oval(g, sx, sy, k === 7 ? 139 : 86, k === 7 ? 139 : 86, sun);
    if (k === 8) oval(g, sx + 7, sy - 5, 84, 84, night);
    if (k === 7) {
      g.save();
      g.translate(sx, sy);
      g.rotate(-0.33);
      g.scale(1, 0.24);
      for (let r = 168; r < 240; r += 7) ring(g, 0, 0, r, "#8beeffa8");
      g.restore();
    }
  }
  for (let layer = 0; layer < 3; layer++) {
    const base = 610 + 154 * layer,
      ink = layer === 0 ? night + "72" : layer === 1 ? night + "ba" : night;
    if (k === 5) {
      g.fillStyle = ink;
      g.beginPath();
      g.moveTo(0, 1000);
      for (let x = 0; x <= 724; x += 4)
        g.lineTo(x, base + 74 * sin(x / 145 + layer * 3));
      g.lineTo(724, 1000);
      g.fill();
      for (let i = 0; i < 7; i++)
        facet(g, random() * 720, base + 45, 55, 100 + random() * 120, ink);
    }
    for (let i = 0; i < 18; i++) {
      const x = i * 46 - 45 + random() * 30,
        h = 50 + random() * 230,
        y = base + random() * 87;
      if (k === 0) {
        line(g, x, y, x, y - h, ink, 13);
        for (let j = 0; j < 4; j++)
          facet(g, x, y - j * h * 0.18, (5 - j) * 11, h * 0.6, ink);
      } else if (k === 1 || k === 3) {
        facet(g, x, y + 46, k === 1 ? 135 : 52, h * 1.22, ink);
        if (k === 3) facet(g, x, y + 46, 24, h, sun + "66");
        else if (i % 4 === 1)
          line(g, x + 47, y - h + 45, x - 16, y, sun + "73", 4);
      } else if (k === 2) {
        g.beginPath();
        g.moveTo(x, y + 130);
        g.bezierCurveTo(x - 90, y - h, x + 91, y, x, y - h);
        g.strokeStyle = ink;
        g.lineWidth = 19;
        g.stroke();
        ring(g, x, y - h - 25, 5 + random() * 13, "#9fffff67");
      } else if (k === 4) {
        for (let j = 0; j < 5; j++)
          oval(g, x + j * 15, y + random() * 24, 64, 34, ink);
        if (i % 6 === 0) {
          line(g, x, y, x - 53, y + 102, sun, 5);
          line(g, x - 53, y + 102, x + 4, y + 80, sun, 5);
          line(g, x + 4, y + 80, x - 46, y + 177, sun, 5);
        }
      } else if (k === 6 || k === 9) {
        g.fillStyle = ink;
        g.fillRect(x - 21, y - h, 42, h + 145);
        if (k === 6) g.fillRect(x - 30, y - h - 22, 60, 25);
        else facet(g, x, y - h, 27, 87, ink);
        for (let j = 0; j < 4; j++)
          if (random() < 0.6) {
            g.fillStyle = sun + "b2";
            g.fillRect(x - 5, y - h + 12 + j * 37, 9, 20);
          }
      } else if (k === 8) {
        line(g, x, y + 123, x, y - h, ink, 14);
        line(g, x, y - h * 0.6, x + 58, y - h - 50, ink, 6);
        line(g, x, y - h * 0.4, x - 44, y - h * 0.88, ink, 6);
      } else if (k === 7) {
        oval(g, x, y, random() * 24 + 4, 14, ink);
      }
    }
  }
  vista(g, id, k, night, sky, sun);
  // Carved local gate, road or crest. Draw the route in perspective so
  // backgrounds still identify the campaign when actors cover the centre.
  const van = 198 + ((route * 113) % 331),
    base = 476 + (route % 5) * 26;
  g.fillStyle = night + "af";
  g.fillRect(0, base, 720, 1000 - base);
  for (let j = 0; j < 17; j++) {
    const d = (j / 16) ** 2,
      y = base + d * (1000 - base);
    const mid = van + (360 - van) * d + Math.sin(d * 6 + route) * 62 * d;
    const w = 24 + 420 * d;
    if (k === 1 || k === 4 || k === 8) line(g, 0, y, 720, y, sun + "30", 3);
    else line(g, mid - w, y, mid + w, y, sun + "58", 1 + 6 * d);
    if (j % 3 === 0) {
      line(g, mid - w, y, mid - w, y - 65 * d, sky, 7);
      oval(g, mid - w, y - 65 * d, 2 + d * 5, 3 + d * 5, sun);
    }
  }
  for (let side = -1; side <= 1; side += 2) {
    g.save();
    g.translate(side < 0 ? 0 : 720, 0);
    g.scale(-side, 1);
    for (let j = 0; j < 4; j++) {
      const scale = (1.48 - j * 0.3) * (0.52 + 0.08 * (k % 5)),
        y = 758 - j * 109,
        off = 25 + 47 * j;
      g.save();
      g.translate(off, y);
      g.scale(scale, scale);
      g.fillStyle = night;
      g.strokeStyle = sky;
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(-15, 170);
      for (let u = 0; u < profile.length; u += 2)
        g.lineTo(profile[u], profile[u + 1] * (0.72 + (route % 6) * 0.17));
      g.lineTo(0, 170);
      g.fill();
      g.stroke();
      for (let u = 0; u < profile.length; u += 2)
        oval(g, profile[u] * 0.81, profile[u + 1] * 0.64, 2, 4, sun);
      g.restore();
    }
    g.restore();
  }
  // Local banners, route map and illuminated relief.
  for (let i = 0; i < 2; i++) {
    const x = i ? 647 : 73,
      y = 315 + (route % 3) * 20;
    g.fillStyle = night + "bb";
    g.beginPath();
    g.moveTo(x - 51, y - 92);
    g.lineTo(x + 51, y - 92);
    g.lineTo(x + 51, y + 65);
    g.lineTo(x, y + 106);
    g.lineTo(x - 51, y + 65);
    g.fill();
    line(g, x - 56, y - 92, x + 56, y - 92, sun, 6);
    emblem(g, x, y, 71, sun);
  }
  return a;
}

// Paint between the native sky and foreground so tiles, words and actors
// keep their original contrast. The session owns this one cached image.
const backdrops = new WeakMap<GameCtx, HTMLCanvasElement>();
const tones = new WeakMap<GameCtx, string[]>();
export function tone(ctx: GameCtx, n: 3 | 4 | 5) {
  return tones.get(ctx)?.[n - 3] ?? ["#082332", "#117759", "#85ffab"][n - 3];
}
export function setHorizon(ctx: GameCtx, art: HTMLCanvasElement, k: string[]) {
  tones.set(ctx, k);
  backdrops.set(ctx, art);
}
export function horizon(g: G, ctx: GameCtx, opacity = 0.69) {
  const art = backdrops.get(ctx);
  if (!art) return;
  g.save();
  g.globalAlpha = opacity;
  g.drawImage(art, 0, 0);
  g.restore();
}
