// Small drawing kit shared by the rebuilt games: outlined text, polygons and flying debris.
import { slab, tau, type G } from "./field";
export function text(g: G, s: string, x: number, y: number, size: number, color = "#fff6d8", edge = "#2a1420") {
  g.font = "900 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.lineWidth = size / 6;
  g.strokeStyle = edge;
  g.lineJoin = "round";
  g.strokeText(s, x, y);
  g.fillStyle = color;
  g.fillText(s, x, y);
}
export function poly(g: G, color: string | CanvasGradient, ...p: number[]) {
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.closePath();
  g.fill();
}
export function sky(g: G, ...stops: string[]) {
  const s = g.createLinearGradient(0, 100, 0, 1000);
  stops.forEach((c, i) => s.addColorStop(i / Math.max(1, stops.length - 1), c));
  g.fillStyle = s;
  g.fillRect(-20, -20, 760, 1040);
}
/** Red edges when something is about to go wrong. */
export function dread(g: G, amount: number) {
  if (amount <= 0.02) return;
  const v = g.createRadialGradient(360, 560, 260, 360, 560, 640);
  v.addColorStop(0, "#ff200000");
  v.addColorStop(1, "#ff2000");
  g.globalAlpha = Math.min(0.8, amount);
  g.fillStyle = v;
  g.fillRect(-20, -20, 760, 1040);
  g.globalAlpha = 1;
}
type Bit = { x: number; y: number; vx: number; vy: number; life: number; size: number; color: string; spin: number };
export function debris() {
  const bits: Bit[] = [];
  return {
    add(x: number, y: number, color: string, n: number, force = 1, size = 1) {
      for (let i = 0; i < n && bits.length < 220; i++) {
        const a = Math.random() * tau,
          v = (90 + Math.random() * 300) * force;
        bits.push({
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - 180,
          life: 0.7 + Math.random() * 0.5,
          size: (7 + Math.random() * 15) * size,
          color,
          spin: a,
        });
      }
    },
    update(dt: number) {
      for (let i = bits.length - 1; i >= 0; i--) {
        const a = bits[i];
        a.vy += dt * 900;
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        a.spin += dt * 7;
        if ((a.life -= dt) <= 0) bits.splice(i, 1);
      }
    },
    draw(g: G) {
      for (const a of bits) {
        g.save();
        g.globalAlpha = Math.min(1, a.life * 2);
        g.translate(a.x, a.y);
        g.rotate(a.spin);
        slab(g, -a.size / 2, -a.size / 2, a.size, a.size * 0.8, a.color, 3);
        g.restore();
      }
    },
  };
}
