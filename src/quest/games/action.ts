import { backdrop, card, clamp, lin, txt } from "../draw";
import type { GameDef, Round } from "../engine";
import { rand } from "./kit";

export { escalada } from "./ascent";

export { carriles } from "./ravine";

/* 21 ─ PLINKO: drop the coin so it lands in the bucket with your word ───── */
export const plinko: GameDef = {
  id: "plinko", mechanic: "plinko-drop", name: { es: "Monedas y Cestas", en: "Coin Drop" }, icon: "🪙",
  howto: { es: "Toca arriba para soltar la moneda. Mueve el dedo para guiarla a la cesta correcta.", en: "Tap the top to drop the coin. Move your finger to steer it into the right bucket." },
  goal: 7, theme: "sunset",
  make(ctx) {
    let rd!: Round, coin: { x: number; y: number; vx: number; vy: number } | null = null, wait = 0;
    const pegs: Array<{ x: number; y: number }> = [];
    for (let r = 0; r < 4; r++) for (let j = 0; j < (r % 2 ? 5 : 6); j++) pegs.push({ x: (r % 2 ? 120 : 60) + j * 120, y: 400 + r * 100 });
    const spawn = () => { rd = ctx.round(3); coin = null; };
    spawn();
    return {
      update(dt) {
        if (ctx.over) return;
        if (wait > 0) { wait -= dt; if (wait <= 0) spawn(); return; }
        if (!coin) return;
        for (let k = 0; k < 3; k++) {
          const h = dt / 3;
          coin.vy += 1500 * ctx.speed * h;
          // steer: the coin leans toward the finger, so aiming is a skill, not luck
          coin.vx += clamp(ctx.ptr.x - coin.x, -260, 260) * 3.2 * h;
          coin.vx *= 1 - 0.9 * h;
          coin.x += coin.vx * h; coin.y += coin.vy * h;
          if (coin.x < 30) { coin.x = 30; coin.vx = Math.abs(coin.vx) * 0.6; }
          if (coin.x > 690) { coin.x = 690; coin.vx = -Math.abs(coin.vx) * 0.6; }
          for (const p of pegs) {
            const dx = coin.x - p.x, dy = coin.y - p.y, d = Math.hypot(dx, dy), rr2 = 12 + 18;
            if (d < rr2 && d > 0.01) {
              const nx = dx / d, ny = dy / d, vn = coin.vx * nx + coin.vy * ny;
              if (vn < 0) { coin.vx -= 1.45 * vn * nx; coin.vy -= 1.45 * vn * ny; coin.vx += rand(-7, 7); ctx.sfx("tick"); }
              coin.x = p.x + nx * rr2; coin.y = p.y + ny * rr2;
            }
          }
        }
        if (coin.y > 850) {
          const idx = clamp(Math.floor(coin.x / 240), 0, 2), ok = rd.options[idx].id === rd.target.id;
          ctx.answer(ok, coin.x, 850);
          coin = null; wait = 0.9;
        }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "sunset", ctx.t);
        card(g, 14, 230, 692, 770, { fill: "rgba(255,255,255,.18)", fill2: "rgba(255,255,255,.06)", border: "rgba(255,255,255,.35)", r: 34 });
        for (const p of pegs) { g.fillStyle = "#fff"; g.shadowColor = "rgba(255,255,255,.7)"; g.shadowBlur = 10; g.beginPath(); g.arc(p.x, p.y, 12, 0, 6.283); g.fill(); }
        g.shadowBlur = 0;
        rd.options.forEach((w, i) => {
          const x = i * 240 + 120, hl = ctx.hintOn && w.id === rd.target.id;
          card(g, x - 112, 840, 224, 150, { fill: hl ? "#fff3b0" : "#ffe0b8", fill2: hl ? "#ffd24d" : "#e0904a", border: "#fff", r: 28, glow: hl ? "#ffd93d" : undefined });
          ctx.item(g, w, rd.mode, x, 925, 78);
        });
        if (!coin && !ctx.over && wait <= 0) { g.globalAlpha = 0.6; g.fillStyle = "#ffd93d"; g.beginPath(); g.arc(clamp(ctx.ptr.x, 40, 680), 270, 18, 0, 6.283); g.fill(); g.globalAlpha = 1; txt(g, "Toca para soltar", 360, 300, { size: 24, color: "#fff", stroke: "rgba(40,20,70,.6)", sw: 6 }); }
        if (coin) { g.fillStyle = lin(g, coin.x - 18, coin.y - 18, coin.x + 18, coin.y + 18, [[0, "#fff3a0"], [1, "#e0a020"]]); g.strokeStyle = "#a86f00"; g.lineWidth = 3; g.beginPath(); g.arc(coin.x, coin.y, 18, 0, 6.283); g.fill(); g.stroke(); }
      },
      down(p) { if (!ctx.over && !coin && wait <= 0) { coin = { x: clamp(p.x, 40, 680), y: 270, vx: 0, vy: 0 }; ctx.sfx("pop"); } },
      solve() {
        if (coin || wait > 0) return;
        const i = rd.options.findIndex((w) => w.id === rd.target.id);
        return { x: i * 240 + 120, y: 300 };
      },
    };
  },
};

export { invasores } from "./outpost";

export { honda } from "./cascade";
