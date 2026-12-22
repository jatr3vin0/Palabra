import type { GameCtx, Round } from "../engine";
import { pictogramReady } from "../pictos";
import { line, oval, ring, type G } from "./field";

const spread = [-1, 1] as const;
const modes = { w2p: 0, p2w: 1, w2e: 2, e2w: 3 };
const hint = [{ hl: 0 }, { hl: 1 }];

export function neonCards(c: GameCtx) {
  const words = new WeakMap<Round["target"], Map<number, HTMLCanvasElement>>();
  return (g: G, word: Round["target"], mode: Round["mode"], x: number, y: number, size: number, lit = 0) => {
    const key = size * 8 + modes[mode] * 2 + lit;
    let bySize = words.get(word), tile = bySize?.get(key);
    const waiting = !tile && mode === "w2p" && !pictogramReady(word.emoji);
    if (!tile && !waiting && typeof document !== "undefined") {
      const image = document.createElement("canvas");
      image.width = 428;
      image.height = 244;
      const paint = image.getContext("2d");
      if (paint) {
        paint.setTransform(2, 0, 0, 2, 0, 0);
        c.item(paint, word, mode, 107, 61, size, hint[lit]);
        if (!bySize) { bySize = new Map(); words.set(word, bySize); }
        bySize.set(key, image);
        tile = image;
      }
    }
    if (tile) g.drawImage(tile, x - 107, y - 61, 214, 122);
    else c.item(g, word, waiting ? "w2e" : mode, x, y, size, hint[lit]);
  };
}

export function drone(g: G, kind: number, ink: string) {
  if (kind === 2) {
    oval(g, 0, 5, 34, 25, "#100e26");
    oval(g, 0, 0, 33, 29, "#49356f");
    ring(g, 0, 0, 31, ink);
    ring(g, 0, 0, 49, "#9777ff55");
    for (let i = 0; i < 4; i++) {
      const a = Math.PI * i / 2;
      line(g, Math.cos(a) * 15, Math.sin(a) * 15, Math.cos(a) * 30, Math.sin(a) * 30, "#dcb7ff", 6);
    }
    oval(g, 0, 0, 10, 10, "#fff1da");
    return;
  }
  const span = kind === 1 ? 26 : 21, face = kind === 3 ? 19 : 13;
  g.beginPath();
  g.moveTo(-span, -9);
  g.lineTo(-face, -span);
  g.lineTo(face, -span);
  g.lineTo(span, -9);
  g.lineTo(face * .74, span);
  g.lineTo(-face * .74, span);
  g.closePath();
  g.fillStyle = "#24204a";
  g.fill();
  g.strokeStyle = ink;
  g.lineWidth = 3;
  g.stroke();
  for (const sign of spread) {
    line(g, sign * (span - 4), -8, sign * 7, 2, "#f7eff0", 4);
    line(g, sign * 8, 3, sign * (face * .67), span - 4, ink, 5);
  }
  oval(g, 0, -3, kind === 3 ? 8 : 5, 7, ink);
  if (kind === 1) line(g, -15, -16, 15, 14, "#ffd180", 3);
}

export function cockpit(g: G, x: number, y: number, dx: number, dy: number) {
  g.save();
  g.translate(x, y);
  g.rotate(dx || dy ? Math.atan2(dy, dx) : -Math.PI / 2);
  for (const side of spread) {
    line(g, -8, side * 14, -28, side * 14, "#2eafff7d", 8);
    line(g, -10, side * 16, 8, side * 11, "#48a5da", 10);
    line(g, -7, side * 12, 13, side * 8, "#c7fbff", 4);
  }
  g.beginPath();
  g.moveTo(25, 0);
  g.lineTo(-15, -12);
  g.lineTo(-11, 0);
  g.lineTo(-15, 12);
  g.closePath();
  g.fillStyle = "#56f4ff";
  g.fill();
  oval(g, 1, 0, 11, 6, "#254678");
  line(g, 4, -3, 13, -2, "#e5ffff", 3);
  g.restore();
}
