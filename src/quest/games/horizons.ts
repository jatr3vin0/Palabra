import type { GameCtx } from "../engine";
import { line, oval, ring, tau, type G } from "./field";

// The skyline is rendered once per visit. It doubles as the arena for the local guardian.
export const realms = [
  ["Bosque de jade", "Astado", "Raíces", "#082332", "#117759", "#85ffab"],
  ["Caldera", "Salamandra", "Furia", "#310e32", "#ef4817", "#ffcd54"],
  ["Fosa de coral", "Medusa", "Marea", "#090f41", "#087ba4", "#64ffff"],
  ["Catedral de hielo", "Búho polar", "Escarcha", "#23378b", "#54adc7", "#ebffff"],
  ["Tormenta", "Mantarraya", "Relámpago", "#1c114d", "#884ac0", "#ff9dfe"],
  ["Mar de dunas", "Escarabajo", "Espejismo", "#661737", "#f29640", "#fff097"],
  ["Templo hundido", "Centinela", "Armadura", "#10263d", "#348278", "#edff85"],
  ["Órbita", "Satélite", "Gravedad", "#090a37", "#3948ae", "#98aaff"],
  ["Eclipse", "Murciélago", "Sombra", "#260834", "#9f174f", "#ff80a2"],
  ["Ciudad del alba", "Corona del abismo", "Aurora", "#120d38", "#ba5d82", "#ffe583"],
] as const;
const sin = Math.sin,
  cos = Math.cos;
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
export function landscape(k: number, seed: number) {
  if (typeof document === "undefined") return;
  const a = document.createElement("canvas");
  a.width = 720;
  a.height = 1000;
  const g = a.getContext("2d");
  if (!g) return;
  const [, , , night, sky, sun] = realms[k];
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
  for (let i = 0; i < 150; i++) oval(g, random() * 720, random() * 600 + 165, random() * 2, 2, "#ffffff88");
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
      for (let x = 0; x <= 724; x += 4) g.lineTo(x, base + 74 * sin(x / 145 + layer * 3));
      g.lineTo(724, 1000);
      g.fill();
      for (let i = 0; i < 7; i++) facet(g, random() * 720, base + 45, 55, 100 + random() * 120, ink);
    }
    for (let i = 0; i < 18; i++) {
      const x = i * 46 - 45 + random() * 30,
        h = 50 + random() * 230,
        y = base + random() * 87;
      if (k === 0) {
        line(g, x, y, x, y - h, ink, 13);
        for (let j = 0; j < 4; j++) facet(g, x, y - j * h * 0.18, (5 - j) * 11, h * 0.6, ink);
      } else if (k === 1 || k === 3) {
        facet(g, x, y + 46, k === 1 ? 135 : 52, h * 1.22, ink);
        if (k === 3) facet(g, x, y + 46, 24, h, sun + "66");
        else if (i % 4 === 1) line(g, x + 47, y - h + 45, x - 16, y, sun + "73", 4);
      } else if (k === 2) {
        g.beginPath();
        g.moveTo(x, y + 130);
        g.bezierCurveTo(x - 90, y - h, x + 91, y, x, y - h);
        g.strokeStyle = ink;
        g.lineWidth = 19;
        g.stroke();
        ring(g, x, y - h - 25, 5 + random() * 13, "#9fffff67");
      } else if (k === 4) {
        for (let j = 0; j < 5; j++) oval(g, x + j * 15, y + random() * 24, 64, 34, ink);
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
  return a;
}

// Articulated silhouettes share a shaded central body. Each has a different outer rig.
export function guardian(g: G, k: number, t: number, seed: number, hit: number) {
  const [, , , ink, mid, glow] = realms[k];
  const pulse = sin(t * 4),
    w = 82 + (seed % 19);
  g.save();
  g.rotate(0.047 * sin(t * 3));
  g.scale(1 + hit * 0.12, 1 - hit * 0.14);
  for (let side = 0; side < 2; side++) {
    g.save();
    if (side) g.scale(-1, 1);
    for (let j = 0; j < 5; j++) {
      const x = 58 + j * 28,
        flap = sin(t * 4 + j * 0.52) * 24;
      if (k === 0) {
        line(g, x, -j * 18, x + 39, -j * 18 - 18, glow, 13);
        line(g, x + 31, -j * 18, x + 27, -j * 25 - 39, glow, 7);
        oval(g, x + 26, -j * 25 - 43, 6, 10, "#fff");
      }
      if (k === 1) {
        facet(g, x, 28 - j * 7, 33, 112 + flap, mid);
        facet(g, x, 19 - j * 7, 17, 65 + flap, glow);
      }
      if (k === 2) {
        g.beginPath();
        g.moveTo(26 + j * 11, 27);
        g.bezierCurveTo(x, 90, x - 73, 131, x + flap, 145 + flap);
        g.lineWidth = 12;
        g.strokeStyle = mid;
        g.stroke();
        oval(g, x + flap, 145 + flap, 8, 8, glow);
      }
      if (k === 3 || k === 8 || k === 4) {
        const y = (k === 4 ? 26 : -47) + flap * j * 0.75;
        line(g, 46, 20, x + 33, y, mid, 35);
        facet(g, x + 19, y - 10, 29, k === 8 ? -110 + j * 11 : k === 3 ? -145 + j * 18 : 78, mid);
        line(g, x, y, x + 23, y - 8, glow, 5);
      }
      if (k === 5) {
        line(g, 58, j * 22 - 46, 143, j * 42 - 105, mid, 14);
        line(g, 143, j * 42 - 105, 160 + flap, j * 50 - 94, glow, 7);
      }
      if (k === 6) {
        g.fillStyle = mid;
        g.fillRect(72 + j * 21, -65 + j * 21 + flap, 41, 85);
        g.fillStyle = glow;
        g.fillRect(75 + j * 21, -57 + j * 21 + flap, 33, 7);
      }
      if (k === 7 || k === 9) {
        const a = t + (j * tau) / 5;
        oval(g, 130 + cos(a) * 69, sin(a) * 106, 19, 19, ink);
        ring(g, 130 + cos(a) * 69, sin(a) * 106, 18, glow);
        if (k === 9) facet(g, j * 25, -40, 26, 112 - j * 17 + flap, glow);
      }
    }
    g.restore();
  }
  oval(g, 0, 0, w + 10, 84, ink);
  oval(g, 0, -7, w, 73, hit > 0.6 ? "white" : mid);
  oval(g, -12, -38, w * 0.7, 31, "#ffffff27");
  oval(g, 0, 9, w * 0.84, 43, ink);
  if (k === 7 || k === 2 || k === 6) {
    ring(g, 0, 9, 31, glow);
    oval(g, 0, 9, 20 + 4 * pulse, 22, "white");
  } else
    for (let i = -1; i <= 1; i += 2) {
      oval(g, i * 35, 6, 22, 16 + 3 * pulse, glow);
      oval(g, i * 32, 8, 7, 11, ink);
      line(g, i * 12, -9, i * 65, -37, mid, 13);
    }
  facet(g, 0, 98, 21, 46, glow);
  g.restore();
}

// Paint between the native sky and foreground so tiles, words and actors
// keep their original contrast. The session owns this one cached image.
const backdrops = new WeakMap<GameCtx, HTMLCanvasElement>();
const tones = new WeakMap<GameCtx, number>();
export function tone(ctx: GameCtx, n: 3 | 4 | 5) {
  return realms[tones.get(ctx) ?? 0][n];
}
export function setHorizon(ctx: GameCtx, art: HTMLCanvasElement, k: number) {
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
