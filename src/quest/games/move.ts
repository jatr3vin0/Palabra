import { backdrop, clamp, lin, rr, shuffle } from "../draw";
import type { GameCtx, GameDef, Round } from "../engine";
import type { Word } from "../words";
import { rand } from "./kit";

/* 6 ─ CESTA: slide the basket under the falling word you heard ──────────── */
export const cesta: GameDef = {
  id: "cesta", mechanic: "catch-falling", name: { es: "La Cesta", en: "The Basket" }, icon: "🧺",
  howto: { es: "Mueve la cesta. Atrapa solo lo que escuchas.", en: "Move the basket. Catch only what you hear." },
  goal: 8, theme: "meadow",
  make(ctx) {
    type It = { w: Word; x: number; y: number; vy: number; gone: boolean };
    let rd!: Round, items: It[] = [], bx = 360, wait = 0;
    const BY = 880;
    const spawn = () => {
      rd = ctx.round(4);
      const cols = shuffle([0, 1, 2, 3]);
      items = rd.options.map((w, i) => ({ w, x: 95 + cols[i] * 177, y: 215 - i * 210, vy: (250 + rand(0, 40)) * ctx.speed, gone: false }));
    };
    spawn();
    return {
      update(dt) {
        if (ctx.over) return;
        if (wait > 0) { wait -= dt; if (wait <= 0) spawn(); return; }
        let mv = 0;
        if (ctx.held("left")) mv -= 1;
        if (ctx.held("right")) mv += 1;
        if (mv) bx += mv * 640 * dt;
        else bx += clamp(ctx.ptr.x - bx, -1600 * dt, 1600 * dt);
        bx = clamp(bx, 80, 640);
        for (const it of items) {
          if (it.gone) continue;
          it.y += it.vy * dt;
          if (it.y > BY - 40 && it.y < BY + 30 && Math.abs(it.x - bx) < 92) {
            it.gone = true;
            const ok = it.w.id === rd.target.id;
            ctx.answer(ok, it.x, BY);
            if (ok) { items.forEach((o) => (o.gone = true)); wait = 0.7; }
          } else if (it.y > 1060) it.gone = true;
        }
        if (wait <= 0 && !ctx.over && items.every((i) => i.gone)) { ctx.fx.popup(360, 520, "¡Se cayó!", "#fff"); wait = 0.5; }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "meadow", ctx.t);
        for (const it of items) if (!it.gone) ctx.item(g, it.w, rd.mode, it.x, it.y, 84, { hl: ctx.hintOn && it.w.id === rd.target.id ? 1 : 0 });
        g.save();
        g.translate(bx, BY + 10);
        g.fillStyle = lin(g, 0, -10, 0, 70, [[0, "#e0a85c"], [1, "#a8702f"]]);
        g.beginPath(); g.moveTo(-92, -8); g.lineTo(92, -8); g.lineTo(70, 66); g.quadraticCurveTo(0, 80, -70, 66); g.closePath(); g.fill();
        g.strokeStyle = "rgba(90,50,10,.45)"; g.lineWidth = 3;
        for (let i = -3; i <= 3; i++) { g.beginPath(); g.moveTo(i * 26, -6); g.lineTo(i * 20, 70); g.stroke(); }
        for (let j = 0; j < 3; j++) { g.beginPath(); g.moveTo(-84 + j * 6, 10 + j * 18); g.lineTo(84 - j * 6, 10 + j * 18); g.stroke(); }
        g.fillStyle = "#c98f45"; rr(g, -100, -20, 200, 20, 10); g.fill();
        g.restore();
      },
      solve() {
        const t = items.find((i) => !i.gone && i.w.id === rd.target.id);
        return t ? { x: t.x, y: 700 } : undefined;
      },
    };
  },
};

export { ladrillos } from "./masonry";

export { calle } from "./ferry";

export { serpiente } from "./orchard";

export { empuja } from "./depot";

export { laberinto } from "./garden";

export type { GameCtx };
