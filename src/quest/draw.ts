/**
 * Vector drawing kit — gradients, soft shadows, glossy cards, particles,
 * parallax scenery and a layered paper-doll pilgrim. No bitmaps, no fetches.
 */
import type { Word } from "./words";

export const FONT = '"Baloo 2","Nunito","Trebuchet MS","Segoe UI",system-ui,sans-serif';
export const EMOJI = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const easeBack = (t: number) => {
  const c = 1.9, x = clamp(t, 0, 1) - 1;
  return 1 + x * x * ((c + 1) * x + c);
};
export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
export function shuffle<T>(a: T[]): T[] {
  const r = [...a];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

export function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const k = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + k, y);
  g.arcTo(x + w, y, x + w, y + h, k);
  g.arcTo(x + w, y + h, x, y + h, k);
  g.arcTo(x, y + h, x, y, k);
  g.arcTo(x, y, x + w, y, k);
  g.closePath();
}
export function lin(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, stops: Array<[number, string]>): CanvasGradient {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) gr.addColorStop(o, c);
  return gr;
}

type TxtOpt = { size?: number; weight?: number; color?: string; align?: CanvasTextAlign; stroke?: string; sw?: number; shadow?: boolean; base?: CanvasTextBaseline; alpha?: number };
export function txt(g: CanvasRenderingContext2D, s: string, x: number, y: number, o: TxtOpt = {}): void {
  g.save();
  g.font = `${o.weight ?? 800} ${o.size ?? 28}px ${FONT}`;
  g.textAlign = o.align ?? "center";
  g.textBaseline = o.base ?? "middle";
  g.lineJoin = "round";
  if (o.alpha != null) g.globalAlpha = o.alpha;
  if (o.shadow) {
    g.shadowColor = "rgba(0,0,0,.35)";
    g.shadowBlur = 6;
    g.shadowOffsetY = 2;
  }
  if (o.stroke) {
    g.lineWidth = o.sw ?? 6;
    g.strokeStyle = o.stroke;
    g.strokeText(s, x, y);
  }
  g.fillStyle = o.color ?? "#fff";
  g.fillText(s, x, y);
  g.restore();
}
export function emoji(g: CanvasRenderingContext2D, e: string, x: number, y: number, size: number, shadow = true): void {
  g.save();
  g.font = `${size}px ${EMOJI}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#000"; // colour emoji ignore the colour but not its alpha: never inherit a see-through fill
  if (shadow) {
    g.shadowColor = "rgba(20,30,60,.35)";
    g.shadowBlur = size * 0.18;
    g.shadowOffsetY = size * 0.06;
  }
  g.fillText(e, x, y + size * 0.04);
  g.restore();
}
/** Glossy rounded card (buttons, tiles, bricks). */
export function card(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, o: { fill?: string; fill2?: string; border?: string; r?: number; shadow?: number; glow?: string; alpha?: number } = {}): void {
  const r = o.r ?? 18;
  g.save();
  if (o.alpha != null) g.globalAlpha = o.alpha;
  g.shadowColor = o.glow ?? "rgba(15,25,60,.30)";
  g.shadowBlur = o.glow ? 22 : (o.shadow ?? 14);
  g.shadowOffsetY = o.glow ? 0 : 5;
  rr(g, x, y, w, h, r);
  g.fillStyle = lin(g, x, y, x, y + h, [[0, o.fill ?? "#ffffff"], [1, o.fill2 ?? "#dfe9ff"]]);
  g.fill();
  g.shadowColor = "transparent";
  g.lineWidth = 3;
  g.strokeStyle = o.border ?? "rgba(255,255,255,.9)";
  g.stroke();
  // top gloss
  rr(g, x + 4, y + 4, w - 8, h * 0.42, Math.max(4, r - 4));
  g.fillStyle = "rgba(255,255,255,.35)";
  g.fill();
  g.restore();
}

/** A quiz item: picture (w2p) or Spanish word chip (p2w). */
export function drawItem(g: CanvasRenderingContext2D, w: Word, mode: "w2p" | "p2w" | "w2e" | "e2w", x: number, y: number, size: number, o: { hl?: number; alpha?: number; tint?: string } = {}): void {
  g.save();
  if (o.alpha != null) g.globalAlpha = o.alpha;
  if (mode === "w2p") {
    g.beginPath();
    g.arc(x, y, size * 0.56, 0, Math.PI * 2);
    g.fillStyle = lin(g, x, y - size / 2, x, y + size / 2, [[0, "#ffffff"], [1, o.tint ?? "#dbe8ff"]]);
    g.shadowColor = o.hl ? "#ffd93d" : "rgba(15,25,60,.3)";
    g.shadowBlur = o.hl ? 26 : 12;
    g.shadowOffsetY = o.hl ? 0 : 4;
    g.fill();
    g.shadowColor = "transparent";
    g.lineWidth = o.hl ? 5 : 3;
    g.strokeStyle = o.hl ? "#ffd93d" : "rgba(255,255,255,.95)";
    g.stroke();
    emoji(g, w.emoji, x, y, size * 0.7);
  } else {
    // Text chip: Spanish (p2w / e2w) or the English meaning (w2e).
    const label = mode === "w2e" ? w.en : w.es;
    g.font = `800 ${size * 0.4}px ${FONT}`;
    const tw = Math.max(size * 0.9, g.measureText(label).width + size * 0.45);
    const fs = tw > size * 2.3 ? size * 0.4 * ((size * 2.3) / tw) : size * 0.4;
    g.font = `800 ${fs}px ${FONT}`;
    const ww = Math.min(size * 2.3, Math.max(size * 0.9, g.measureText(label).width + size * 0.45));
    card(g, x - ww / 2, y - size * 0.34, ww, size * 0.68, { fill: "#ffffff", fill2: o.tint ?? (mode === "w2e" ? "#ffeccf" : "#e6efff"), r: size * 0.3, glow: o.hl ? "#ffd93d" : undefined });
    txt(g, label, x, y + 1, { size: fs, color: "#1f2a44" });
  }
  g.restore();
}

// ------------------------------------------------------------------ FX
type P = { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string; s: number; rot: number; vr: number; shape: number };
export class FX {
  ps: P[] = [];
  pops: Array<{ x: number; y: number; t: string; c: string; life: number }> = [];
  burst(x: number, y: number, c = "#ffd93d", n = 16): void {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * 6.283, v = 90 + Math.random() * 260;
      this.ps.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, life: 0, max: 0.6 + Math.random() * 0.5, c, s: 4 + Math.random() * 6, rot: 0, vr: 0, shape: 0 });
    }
  }
  confetti(W: number): void {
    const cols = ["#ff6b6b", "#ffd93d", "#4ecdc4", "#74b9ff", "#a29bfe", "#55efc4"];
    for (let i = 0; i < 90; i++)
      this.ps.push({ x: Math.random() * W, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 120, vy: 120 + Math.random() * 240, life: 0, max: 2.4 + Math.random(), c: cols[i % cols.length], s: 8 + Math.random() * 8, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10, shape: 1 });
  }
  popup(x: number, y: number, t: string, c = "#ffffff"): void {
    this.pops.push({ x, y, t, c, life: 0 });
  }
  update(dt: number): void {
    for (const p of this.ps) {
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.shape ? 60 : 420) * dt;
      p.rot += p.vr * dt;
    }
    this.ps = this.ps.filter((p) => p.life < p.max);
    for (const q of this.pops) q.life += dt;
    this.pops = this.pops.filter((q) => q.life < 1.1);
  }
  draw(g: CanvasRenderingContext2D): void {
    for (const p of this.ps) {
      g.save();
      g.globalAlpha = clamp(1 - p.life / p.max, 0, 1);
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.fillStyle = p.c;
      if (p.shape) g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      else {
        g.beginPath();
        g.arc(0, 0, p.s * (1 - p.life / p.max * 0.5), 0, 6.283);
        g.fill();
      }
      g.restore();
    }
    for (const q of this.pops) {
      const k = q.life / 1.1;
      txt(g, q.t, q.x, q.y - easeOut(k) * 70, { size: 38, color: q.c, stroke: "rgba(20,30,70,.85)", sw: 8, alpha: 1 - k * k, shadow: true });
    }
  }
}

// ------------------------------------------------------------------ scenery
export type Pal = { top: string; mid: string; bot: string; h1: string; h2: string; ground: string; sun?: string; stars?: boolean };
export const PAL: Record<string, Pal> = {
  meadow: { top: "#6ec6ff", mid: "#bfe8ff", bot: "#fff4d6", h1: "#a5e08f", h2: "#6fcf7f", ground: "#4fb866", sun: "#fff3a8" },
  sunset: { top: "#5b4fa8", mid: "#f58aa8", bot: "#ffd29c", h1: "#8a5fa0", h2: "#5e4a8c", ground: "#3f3470", sun: "#ffe2a8" },
  night: { top: "#0d1740", mid: "#233a7a", bot: "#4a63a8", h1: "#2a3f7a", h2: "#1d2f66", ground: "#16244f", stars: true, sun: "#e8f0ff" },
  water: { top: "#4cc3ff", mid: "#8fe0ff", bot: "#d5f6ff", h1: "#5ec7e8", h2: "#34a9d6", ground: "#1f86b8", sun: "#fffbd0" },
  desert: { top: "#ffb067", mid: "#ffd79a", bot: "#fff0cf", h1: "#f0c27a", h2: "#e3a85a", ground: "#cf9144", sun: "#fff6c8" },
  cave: { top: "#2a2142", mid: "#40335f", bot: "#5b4a80", h1: "#4a3d6e", h2: "#352b55", ground: "#251d3d", stars: true },
  castle: { top: "#7d93c9", mid: "#b8c6e8", bot: "#eef0fb", h1: "#98a8c8", h2: "#7d8db0", ground: "#5d6c8f", sun: "#fff" },
  snow: { top: "#9ad7ff", mid: "#d6f0ff", bot: "#ffffff", h1: "#e6f4ff", h2: "#cfe6f7", ground: "#b8d6ea", sun: "#fff" },
};
export function hills(g: CanvasRenderingContext2D, W: number, base: number, amp: number, color: string, seed: number, scroll = 0): void {
  const r = rng(seed);
  const a = r() * 6, b = r() * 6, f = 0.004 + r() * 0.004;
  g.beginPath();
  g.moveTo(0, base + 400);
  for (let x = 0; x <= W; x += 12) g.lineTo(x, base + Math.sin((x + scroll) * f + a) * amp + Math.sin((x + scroll) * f * 2.3 + b) * amp * 0.4);
  g.lineTo(W, base + 400);
  g.closePath();
  g.fillStyle = color;
  g.fill();
}
export function cloud(g: CanvasRenderingContext2D, x: number, y: number, s: number, a = 0.9): void {
  g.save();
  g.globalAlpha = a;
  g.fillStyle = "#fff";
  g.shadowColor = "rgba(90,120,180,.25)";
  g.shadowBlur = 14;
  g.beginPath();
  g.ellipse(x, y, 60 * s, 24 * s, 0, 0, 6.283);
  g.ellipse(x - 34 * s, y + 6 * s, 34 * s, 20 * s, 0, 0, 6.283);
  g.ellipse(x + 38 * s, y + 8 * s, 38 * s, 20 * s, 0, 0, 6.283);
  g.ellipse(x + 6 * s, y - 16 * s, 34 * s, 22 * s, 0, 0, 6.283);
  g.fill();
  g.restore();
}
/** Full-canvas themed backdrop. */
export function backdrop(g: CanvasRenderingContext2D, W: number, H: number, kind: keyof typeof PAL | string, t: number): void {
  const p = PAL[kind] ?? PAL.meadow;
  g.fillStyle = lin(g, 0, 0, 0, H, [[0, p.top], [0.55, p.mid], [1, p.bot]]);
  g.fillRect(0, 0, W, H);
  if (p.stars) {
    const r = rng(7);
    for (let i = 0; i < 60; i++) {
      const tw = 0.5 + 0.5 * Math.sin(t * 2 + i);
      g.fillStyle = `rgba(255,255,255,${0.25 + tw * 0.6})`;
      g.beginPath();
      g.arc(r() * W, r() * H * 0.6, 1 + r() * 2, 0, 6.283);
      g.fill();
    }
  }
  if (p.sun) {
    const gr = g.createRadialGradient(W * 0.8, 150, 10, W * 0.8, 150, 150);
    gr.addColorStop(0, p.sun);
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(W * 0.8 - 160, -10, 320, 320);
  }
  cloud(g, ((t * 14) % (W + 300)) - 120, 230, 1.0, 0.7);
  cloud(g, ((t * 9 + 400) % (W + 300)) - 120, 330, 0.7, 0.55);
  hills(g, W, H - 420, 40, p.h1, 11, t * 4);
  hills(g, W, H - 300, 50, p.h2, 23, t * 8);
  g.fillStyle = lin(g, 0, H - 200, 0, H, [[0, p.ground], [1, "rgba(0,0,0,.25)"]]);
  g.fillRect(0, H - 200, W, 200);
}

// ------------------------------------------------------------------ people
export const SKINS = ["#ffe2c6", "#f1c08f", "#cf9266", "#9a6440", "#6b4128"];
export type Look = {
  skin: string; hair: string; style: "short" | "long" | "bun" | "hood" | "bald";
  robe: string; rags?: boolean; burden?: number; worn?: string[]; tiers?: Record<string, number>; hat?: string; faith?: boolean;
};
export function pilgrimLook(gender: "boy" | "girl" | null, skin: number, stage: number, tiers: Record<string, number>): Look {
  const girl = gender === "girl";
  return {
    skin: SKINS[skin] ?? SKINS[1],
    hair: girl ? "#7a4a2a" : "#4a3020",
    style: girl ? "long" : "short",
    robe: stage >= 1 ? "#ffffff" : "#8a6a4a",
    rags: stage < 1,
    burden: stage < 1 ? 1 : 0,
    worn: Object.keys(tiers).filter((k) => tiers[k] > 0),
    tiers,
  };
}
function head(g: CanvasRenderingContext2D, L: Look, t: number): void {
  const blink = Math.sin(t * 1.7) > 0.985 ? 0.15 : 1;
  // back hair
  if (L.style === "long") {
    g.fillStyle = L.hair;
    rr(g, -23, -112, 46, 56, 20);
    g.fill();
  }
  if (L.style === "hood") {
    g.fillStyle = L.robe;
    g.beginPath();
    g.arc(0, -98, 25, 0, 6.283);
    g.fill();
  }
  g.beginPath();
  g.arc(0, -98, 20, 0, 6.283);
  g.fillStyle = lin(g, -14, -120, 14, -78, [[0, L.skin], [1, shade(L.skin, -0.12)]]);
  g.fill();
  // hair cap
  if (L.style !== "bald" && L.style !== "hood") {
    g.fillStyle = L.hair;
    g.beginPath();
    g.arc(0, -101, 21, Math.PI * 1.03, Math.PI * 1.97);
    g.quadraticCurveTo(14, -104, 4, -108);
    g.quadraticCurveTo(-8, -100, -20, -96);
    g.closePath();
    g.fill();
    if (L.style === "bun") {
      g.beginPath();
      g.arc(0, -124, 9, 0, 6.283);
      g.fill();
    }
  }
  // face
  g.fillStyle = "#2a1f2d";
  g.beginPath();
  g.ellipse(-7, -96, 2.6, 3.6 * blink, 0, 0, 6.283);
  g.ellipse(7, -96, 2.6, 3.6 * blink, 0, 0, 6.283);
  g.fill();
  g.fillStyle = "rgba(255,120,120,.35)";
  g.beginPath();
  g.ellipse(-12, -89, 4, 2.6, 0, 0, 6.283);
  g.ellipse(12, -89, 4, 2.6, 0, 0, 6.283);
  g.fill();
  g.strokeStyle = "#8a3d3d";
  g.lineWidth = 2;
  g.lineCap = "round";
  g.beginPath();
  g.arc(0, -90, 5, 0.15 * Math.PI, 0.85 * Math.PI);
  g.stroke();
}
export function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => clamp(Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k), 0, 255);
  return `rgb(${f((n >> 16) & 255)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
/** Armor materials, tier 1 (wood) … 8 (glorious gold): base, shadow, highlight, trim. */
const MAT: Array<{ b: string; d: string; l: string; t: string }> = [
  { b: "#a8733f", d: "#6e4a26", l: "#c99a62", t: "#6e4a26" },
  { b: "#8a5a3a", d: "#5a3a22", l: "#b07a52", t: "#e3cc96" },
  { b: "#c98a3b", d: "#8a5a1e", l: "#f0b765", t: "#f6d28a" },
  { b: "#8f98a6", d: "#566070", l: "#c0c8d4", t: "#3f4652" },
  { b: "#c4cedd", d: "#7d8aa0", l: "#f4f7fb", t: "#5b6b86" },
  { b: "#e8edf5", d: "#98a5ba", l: "#ffffff", t: "#4f8cf0" },
  { b: "#ffcf3f", d: "#b8860b", l: "#fff1a8", t: "#ff9d00" },
  { b: "#ffe680", d: "#e0a000", l: "#ffffff", t: "#fff3b0" },
];
const metal = (g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, m: { b: string; d: string; l: string }) => lin(g, x0, y0, x1, y1, [[0, m.l], [0.45, m.b], [1, m.d]]);
const gem = (g: CanvasRenderingContext2D, x: number, y: number, r: number, c: string) => {
  g.fillStyle = c; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); g.fill();
  g.fillStyle = "rgba(255,255,255,.7)"; g.beginPath(); g.moveTo(x - r * 0.1, y - r * 0.8); g.lineTo(x + r * 0.5, y - r * 0.1); g.lineTo(x - r * 0.1, y - r * 0.2); g.closePath(); g.fill();
};
/** Feet at (x,y). height ≈ 135·s. `walk` 0..1 animates; `face` ±1; `fall` 0..1 drops the burden. */
export function person(g: CanvasRenderingContext2D, x: number, y: number, s: number, L: Look, t: number, o: { walk?: number; face?: number; fall?: number; glow?: boolean } = {}): void {
  const walk = o.walk ?? 0;
  const w = new Set(L.worn ?? []);
  const T = (k: string): number => L.tiers?.[k] ?? (w.has(k) ? 1 : 0);
  const sw = Math.sin(t * 11) * walk;
  const setMin = ["belt", "shoes", "breastplate", "shield", "helmet", "sword"].every((k) => T(k) > 0) ? Math.min(...["belt", "shoes", "breastplate", "shield", "helmet", "sword"].map(T)) : 0;
  const bob = -Math.abs(Math.sin(t * 11)) * 3.2 * walk + Math.sin(t * 2) * 1.2 * (1 - walk);
  g.save();
  g.translate(x, y);
  g.scale(s * (o.face ?? 1), s);
  // ground shadow
  g.fillStyle = "rgba(10,20,40,.28)";
  g.beginPath();
  g.ellipse(0, 1, 30, 8, 0, 0, 6.283);
  g.fill();
  if (o.glow) {
    const gr = g.createRadialGradient(0, -70, 10, 0, -70, 95);
    gr.addColorStop(0, "rgba(255,244,170,.75)");
    gr.addColorStop(1, "rgba(255,244,170,0)");
    g.fillStyle = gr;
    g.fillRect(-100, -170, 200, 200);
  }
  if (setMin >= 3) { // a full set: the better the set, the brighter the pilgrim
    const k = setMin / 8, gr = g.createRadialGradient(0, -70, 8, 0, -70, 80 + k * 70);
    gr.addColorStop(0, `rgba(255,${230 - k * 40 | 0},${150 - k * 90 | 0},${0.25 + k * 0.45})`);
    gr.addColorStop(1, "rgba(255,230,150,0)");
    g.fillStyle = gr; g.fillRect(-160, -240, 320, 300);
    if (setMin >= 8) for (let i = 0; i < 7; i++) { const a = t * 1.6 + i * 0.9, r = 38 + (i % 3) * 12; g.fillStyle = `rgba(255,248,190,${0.5 + 0.4 * Math.sin(t * 5 + i)})`; g.beginPath(); g.arc(Math.cos(a) * r, -70 + Math.sin(a * 1.3) * 62, 2.4 + (i % 2), 0, 6.283); g.fill(); }
  }
  g.translate(0, bob);
  // burden (behind)
  const fall = o.fall ?? 0;
  if ((L.burden ?? 0) > 0 || fall > 0) {
    g.save();
    g.translate(-24 - fall * 60, -62 + fall * fall * 70);
    g.rotate(-fall * 1.6);
    g.globalAlpha = 1 - fall * 0.9;
    g.fillStyle = lin(g, -20, -30, 20, 30, [[0, "#9b7448"], [1, "#6a4a2a"]]);
    rr(g, -22, -30, 44, 58, 18);
    g.fill();
    g.strokeStyle = "#e9d6a6";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(-22, -12);
    g.quadraticCurveTo(0, -4, 22, -12);
    g.stroke();
    g.restore();
  }
  // legs + shoes (sandals → winged golden boots)
  const ts = T("shoes"), ms = MAT[Math.max(0, ts - 1)];
  for (const sgn of [-1, 1]) {
    const ox = sgn * 8, sv = sgn * sw * 7;
    g.fillStyle = L.rags ? "#7b5a3b" : shade(L.skin, -0.05);
    rr(g, ox - 4.5, -30, 9, 28 + Math.max(0, -sv) * 0.4, 4);
    g.fill();
    g.fillStyle = ts ? ms.b : L.rags ? "#4a3322" : "#6b4a2b";
    g.beginPath();
    g.ellipse(ox + 2, -1 + sv * 0.3, 10 + ts * 0.25, ts ? 5.8 + ts * 0.15 : 5.2, 0, 0, 6.283);
    g.fill();
    if (ts) {
      g.fillStyle = ms.l; g.fillRect(ox - 3, -8 + sv * 0.3, 10, 2.5); // strap
      if (ts >= 3) { g.fillStyle = ms.t; g.fillRect(ox - 4, -14 + sv * 0.2, 12, 2.2); }
      if (ts >= 5) { g.fillStyle = ms.d; g.fillRect(ox - 5, -20 + sv * 0.1, 14, 3); }
      if (ts >= 7) { // little wings at the ankle
        g.fillStyle = ts >= 8 ? "#ffffff" : ms.l;
        for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(ox - sgn * (6 + k * 2.5), -14 - k * 3.2 + sv * 0.2, 7 - k, 2.4, sgn * -0.5, 0, 6.283); g.fill(); }
      }
      if (ts >= 8) { g.fillStyle = "rgba(255,240,170,.35)"; g.beginPath(); g.ellipse(ox + 2, 0, 16, 5, 0, 0, 6.283); g.fill(); }
    }
  }
  // robe / rags
  const base = L.robe;
  g.fillStyle = lin(g, -26, -80, 26, -26, [[0, shade(base, 0.12)], [1, shade(base, -0.14)]]);
  g.beginPath();
  g.moveTo(-17, -80);
  g.lineTo(17, -80);
  if (L.rags) {
    g.lineTo(27, -28);
    for (let i = 0; i < 6; i++) g.lineTo(27 - (i + 1) * 9, -28 + (i % 2 ? -7 : 5));
  } else {
    g.quadraticCurveTo(30, -52, 28, -26);
    g.quadraticCurveTo(0, -20, -28, -26);
  }
  g.quadraticCurveTo(-30, -52, -17, -80);
  g.closePath();
  g.fill();
  if (L.rags) {
    g.fillStyle = "#b98b5a";
    rr(g, -12, -64, 11, 10, 2);
    g.fill();
    g.fillStyle = "#7d8b6a";
    rr(g, 3, -48, 12, 11, 2);
    g.fill();
    g.strokeStyle = "rgba(0,0,0,.35)";
    g.setLineDash([3, 3]);
    g.strokeRect(-12, -64, 11, 10);
    g.strokeRect(3, -48, 12, 11);
    g.setLineDash([]);
    g.strokeStyle = "#d8c28d"; // rope belt
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(-20, -52);
    g.quadraticCurveTo(0, -46, 20, -52);
    g.stroke();
  } else {
    g.fillStyle = "rgba(255,255,255,.55)";
    g.beginPath();
    g.moveTo(0, -80);
    g.lineTo(5, -26);
    g.lineTo(-3, -26);
    g.closePath();
    g.fill();
  }
  // breastplate: wooden boards → leather → bronze → iron → steel → silver → gold → glorious
  const tb = T("breastplate"), mb = MAT[Math.max(0, tb - 1)];
  if (tb) {
    if (tb >= 8) { g.save(); g.shadowColor = "#fff3a0"; g.shadowBlur = 16; }
    g.fillStyle = tb <= 2 ? mb.b : metal(g, -16, -80, 16, -48, mb);
    g.beginPath();
    g.moveTo(-17, -80); g.lineTo(17, -80); g.quadraticCurveTo(19, -62, 12, -48); g.lineTo(-12, -48); g.quadraticCurveTo(-19, -62, -17, -80);
    g.fill();
    g.strokeStyle = tb >= 5 ? mb.t : mb.d; g.lineWidth = tb >= 5 ? 2.4 : 1.5; g.stroke();
    if (tb >= 8) g.restore();
    if (tb === 1) { g.strokeStyle = mb.d; g.lineWidth = 1.2; for (const px of [-8, 0, 8]) { g.beginPath(); g.moveTo(px, -79); g.lineTo(px, -50); g.stroke(); } }
    if (tb === 2) { g.strokeStyle = mb.t; g.lineWidth = 1; g.setLineDash([2.5, 2.5]); g.beginPath(); g.moveTo(-14, -77); g.lineTo(14, -77); g.moveTo(-11, -52); g.lineTo(11, -52); g.stroke(); g.setLineDash([]); }
    if (tb >= 3) { g.fillStyle = mb.l; for (const [rx, ry] of [[-12, -75], [12, -75], [-10, -55], [10, -55]]) { g.beginPath(); g.arc(rx, ry, 1.5, 0, 6.283); g.fill(); } }
    if (tb >= 4) { g.strokeStyle = mb.d; g.lineWidth = 1; g.beginPath(); g.moveTo(-13, -66); g.lineTo(13, -66); g.stroke(); }
    if (tb >= 6) { g.fillStyle = mb.t; g.fillRect(-2, -76, 4, 20); g.fillRect(-8, -70, 16, 4); } // a cross on the chest
    if (tb >= 7) gem(g, 0, -63, tb >= 8 ? 5 : 3.5, tb >= 8 ? "#ff4d6d" : "#e0245e");
    if (tb >= 5) { g.fillStyle = metal(g, 0, -84, 0, -76, mb); g.beginPath(); g.ellipse(-19, -78, 7, 4.5, -0.3, 0, 6.283); g.ellipse(19, -78, 7, 4.5, 0.3, 0, 6.283); g.fill(); } // shoulder plates
  }
  // belt of truth
  const tl = T("belt"), ml = MAT[Math.max(0, tl - 1)];
  if (tl) {
    g.fillStyle = tl <= 2 ? ml.b : metal(g, -20, -52, 20, -45, ml);
    g.fillRect(-20, -52, 40, 7);
    if (tl >= 3) { g.fillStyle = ml.t; g.fillRect(-20, -52, 40, 1.6); g.fillRect(-20, -46.6, 40, 1.4); }
    g.fillStyle = tl <= 2 ? ml.d : ml.l;
    rr(g, -5, -54, 10, 11, tl >= 4 ? 5 : 2); g.fill();
    if (tl >= 6) gem(g, 0, -48.5, tl >= 8 ? 3.6 : 2.6, tl >= 8 ? "#4dd0ff" : "#5fa8ff");
    if (tl >= 5) { g.fillStyle = ml.b; for (const tx of [-14, 14]) { g.beginPath(); g.moveTo(tx - 2, -45); g.lineTo(tx + 2, -45); g.lineTo(tx, -36); g.closePath(); g.fill(); } }
    if (tl >= 8) { g.save(); g.shadowColor = "#fff3a0"; g.shadowBlur = 10; g.fillStyle = "#fff6c0"; g.fillRect(-20, -49.5, 40, 1.2); g.restore(); }
  }
  // arms
  const armCol = L.rags ? "#8a6a4a" : base;
  g.lineCap = "round";
  g.lineWidth = 9;
  for (const sgn of [-1, 1]) {
    const a = sgn * sw * 0.5;
    g.strokeStyle = armCol;
    g.beginPath();
    g.moveTo(sgn * 17, -76);
    g.lineTo(sgn * (23 + a * 6), -52 + a * 6);
    g.stroke();
    g.fillStyle = L.skin;
    g.beginPath();
    g.arc(sgn * (23 + a * 6), -50 + a * 6, 5.2, 0, 6.283);
    g.fill();
  }
  head(g, L, t);
  // helmet: wooden bowl → … → winged golden helm with a flaming plume
  const th = T("helmet"), mh = MAT[Math.max(0, th - 1)];
  if (th) {
    if (th >= 8) { g.save(); g.shadowColor = "#fff3a0"; g.shadowBlur = 18; }
    if (th >= 7) { g.fillStyle = th >= 8 ? "#ffffff" : mh.l; for (const sg of [-1, 1]) for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(sg * (24 + k * 4), -103 - k * 5, 10 - k, 3.2, sg * -0.6 - k * 0.12, 0, 6.283); g.fill(); } }
    g.fillStyle = th <= 2 ? mh.b : metal(g, -20, -124, 20, -94, mh);
    g.beginPath(); g.arc(0, -101, 22.5, Math.PI, 0); g.lineTo(22, -97); g.lineTo(-22, -97); g.closePath(); g.fill();
    g.strokeStyle = mh.d; g.lineWidth = 1.4; g.stroke();
    if (th === 1) { g.lineWidth = 1.1; for (const px of [-12, -4, 4, 12]) { g.beginPath(); g.moveTo(px, -122); g.lineTo(px * 1.05, -98); g.stroke(); } }
    if (th === 2) { g.strokeStyle = mh.t; g.setLineDash([2.5, 2.5]); g.beginPath(); g.moveTo(0, -123); g.lineTo(0, -98); g.stroke(); g.setLineDash([]); g.fillStyle = mh.d; rr(g, -24, -99, 7, 14, 3); g.fill(); rr(g, 17, -99, 7, 14, 3); g.fill(); }
    if (th >= 3) { g.fillStyle = mh.d; g.fillRect(-2.2, -100, 4.4, 15); } // nose guard
    if (th >= 4) { g.fillStyle = mh.b; rr(g, -24, -99, 7, 15, 3); g.fill(); rr(g, 17, -99, 7, 15, 3); g.fill(); g.fillStyle = mh.d; g.fillRect(-22, -101, 44, 3); } // cheek plates and brim
    if (th >= 5) { g.fillStyle = mh.l; g.beginPath(); g.moveTo(-3, -123); g.quadraticCurveTo(0, -131, 3, -123); g.lineTo(3, -100); g.lineTo(-3, -100); g.closePath(); g.fill(); } // crest ridge
    if (th >= 6) { g.fillStyle = th >= 7 ? "#e8334a" : mh.t; g.beginPath(); g.moveTo(0, -124); g.quadraticCurveTo(20, -140, 26, -112); g.quadraticCurveTo(12, -124, 0, -118); g.fill(); } // plume
    if (th >= 8) { // a flame plume and a jewel
      for (const [k, c] of [[0, "#ffb300"], [1, "#fff3a0"]] as const) { g.fillStyle = c; g.beginPath(); g.moveTo(-6 + k * 2, -123); g.quadraticCurveTo(-8, -142 - k * 4, 0, -150 + k * 6 + Math.sin(t * 9) * 3); g.quadraticCurveTo(8, -140, 6 - k * 2, -123); g.fill(); }
      gem(g, 0, -110, 4, "#ff4d6d");
    }
    if (th >= 8) g.restore();
  }
  // shield (front hand): wooden buckler → … → a golden shield of faith with jewels
  const tf = T("shield"), mf = MAT[Math.max(0, tf - 1)];
  if (tf) {
    g.save();
    g.translate(-30, -50);
    g.rotate(-0.12);
    const k = 0.82 + tf * 0.045;
    g.scale(k, k);
    if (tf >= 8) { g.shadowColor = "#fff3a0"; g.shadowBlur = 18; }
    if (tf >= 7) { g.fillStyle = tf >= 8 ? "#fff" : mf.l; for (const sg of [-1, 1]) { g.beginPath(); g.ellipse(sg * 19, -8, 8, 3, sg * -0.7, 0, 6.283); g.fill(); g.beginPath(); g.ellipse(sg * 21, -2, 7, 2.6, sg * -0.4, 0, 6.283); g.fill(); } }
    g.fillStyle = tf <= 2 ? mf.b : metal(g, -14, -20, 14, 22, mf);
    g.beginPath();
    if (tf <= 2) g.arc(0, 2, 17, 0, 6.283);
    else { g.moveTo(-15, -20); g.lineTo(15, -20); g.lineTo(15, 4); g.quadraticCurveTo(15, 18, 0, 26); g.quadraticCurveTo(-15, 18, -15, 4); g.closePath(); }
    g.fill();
    g.lineWidth = tf >= 5 ? 3.4 : 2.4; g.strokeStyle = tf >= 4 ? mf.t : mf.d; g.stroke();
    if (tf === 1) { g.lineWidth = 1.2; g.strokeStyle = mf.d; for (const px of [-8, 0, 8]) { g.beginPath(); g.moveTo(px, -14); g.lineTo(px, 18); g.stroke(); } }
    if (tf === 2) { g.strokeStyle = mf.t; g.lineWidth = 1.2; g.setLineDash([3, 3]); g.beginPath(); g.arc(0, 2, 13, 0, 6.283); g.stroke(); g.setLineDash([]); }
    if (tf >= 4) { g.fillStyle = mf.l; for (const [rx, ry] of [[-11, -15], [11, -15], [-11, 2], [11, 2]]) { g.beginPath(); g.arc(rx, ry, 1.6, 0, 6.283); g.fill(); } }
    if (tf >= 5) { g.fillStyle = mf.l; g.beginPath(); g.arc(0, 0, 5.5, 0, 6.283); g.fill(); g.strokeStyle = mf.d; g.lineWidth = 1; g.stroke(); }
    if (tf >= 6) { g.fillStyle = mf.t; g.fillRect(-2, -14, 4, 28); g.fillRect(-9, -4, 18, 4); }
    if (tf >= 7) { gem(g, 0, -1, tf >= 8 ? 4 : 3, "#e0245e"); gem(g, -11, -15, 2.4, "#5fa8ff"); gem(g, 11, -15, 2.4, "#5fd18a"); }
    g.restore();
  }
  // sword (right): wooden practice sword → … → a blade of light
  const tw = T("sword"), mw = MAT[Math.max(0, tw - 1)];
  if (tw) {
    g.save();
    g.translate(30, -52);
    g.rotate(0.35 + Math.sin(t * 2) * 0.04);
    const len = 40 + tw * 3.5;
    if (tw >= 6) { g.shadowColor = tw >= 8 ? "#fff6a8" : "#cfe3ff"; g.shadowBlur = tw >= 8 ? 22 : 10; }
    g.fillStyle = tw <= 2 ? mw.b : tw >= 8 ? lin(g, -3, -len, 3, 0, [[0, "#ffffff"], [1, "#ffe680"]]) : metal(g, -3, -len, 3, 0, mw);
    g.beginPath();
    g.moveTo(-4, 0); g.lineTo(-3, -len + 6); g.lineTo(0, -len); g.lineTo(3, -len + 6); g.lineTo(4, 0);
    g.closePath(); g.fill();
    g.shadowBlur = 0;
    g.strokeStyle = mw.d; g.lineWidth = 0.8; g.stroke();
    g.fillStyle = tw <= 2 ? mw.d : mw.t; g.fillRect(-10 - (tw >= 5 ? 3 : 0), -2, 20 + (tw >= 5 ? 6 : 0), 5); // crossguard
    g.fillStyle = tw <= 2 ? "#7a4a22" : mw.d; g.fillRect(-2.5, 3, 5, 13);
    if (tw === 2) { g.strokeStyle = "#e3cc96"; g.lineWidth = 1.2; for (let y = 5; y < 15; y += 3) { g.beginPath(); g.moveTo(-2.5, y); g.lineTo(2.5, y + 1.5); g.stroke(); } }
    if (tw >= 7) gem(g, 0, 18, 3, tw >= 8 ? "#4dd0ff" : "#e0245e");
    if (tw >= 8) for (let k = 0; k < 4; k++) { g.fillStyle = `rgba(255,248,190,${0.4 + 0.5 * Math.sin(t * 6 + k)})`; g.beginPath(); g.arc(Math.sin(t * 3 + k * 1.7) * 9, -((t * 30 + k * 18) % len), 2, 0, 6.283); g.fill(); }
    g.restore();
  }
  g.restore();
}
export const NPC_LOOKS: Look[] = [
  { skin: SKINS[1], hair: "#d8d8d8", style: "bald", robe: "#3f6fd1" },
  { skin: SKINS[2], hair: "#2b1d14", style: "short", robe: "#c0463d" },
  { skin: SKINS[0], hair: "#c97a2b", style: "long", robe: "#2f9d6e" },
  { skin: SKINS[3], hair: "#1a1410", style: "bun", robe: "#b86bd0" },
  { skin: SKINS[1], hair: "#6b3d20", style: "hood", robe: "#d99a2b" },
  { skin: SKINS[4], hair: "#111", style: "short", robe: "#2b8fb8" },
  { skin: SKINS[2], hair: "#e6e6e6", style: "bald", robe: "#8a5a3a" },
  { skin: SKINS[0], hair: "#2d2d2d", style: "long", robe: "#d9566e" },
];
