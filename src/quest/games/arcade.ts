import { mission, tier, onSurge } from "./review";
import { slab, line, oval, type G } from "./field";
import { backdrop, card, emoji, person, pilgrimLook, rr, shuffle, txt } from "../draw";
import type { GameDef, Round } from "../engine";
import { S } from "../store";
import type { Word } from "../words";

const look = () => pilgrimLook(S().gender, S().skin, S().stage, (S().gear ?? {}) as Record<string, number>);

export { vuelo } from "./glide";

/* 27 ─ RULETA: stop the wheel on the sector with your word ──────────────── */
export const ruleta: GameDef = {
  id: "ruleta",
  mechanic: "wheel-timing",
  name: { es: "La Ruleta", en: "The Wheel" },
  icon: "🎡",
  howto: {
    es: "Toca para parar la ruleta. Que la flecha señale la palabra correcta.",
    en: "Tap to stop the wheel. Make the arrow point at the right word.",
  },
  goal: 6,
  theme: "night",
  make(ctx) {
    const CX = 360,
      CY = 590,
      R = 270;
    let rd!: Round,
      ang = 0,
      spin = 3.1,
      state: "spin" | "stop" | "wait" = "spin",
      wait = 0,
      hit = -1;
    const N = 5,
      cols = ["#ff6b6b", "#ffd93d", "#4ecdc4", "#74b9ff", "#a29bfe"];
    const spawn = () => {
      rd = ctx.round(N);
      state = "spin";
      spin = (2.6 + Math.random() * 0.8) * ctx.speed;
      hit = -1;
    };
    spawn();
    const sector = () => {
      const a = (((-Math.PI / 2 - ang) % 6.2832) + 6.2832) % 6.2832;
      return Math.floor(a / (6.2832 / N));
    };
    return {
      update(dt) {
        if (ctx.over) return;
        if (state === "spin") ang += spin * dt;
        else if (state === "stop") {
          spin = Math.max(0, spin - 7 * dt);
          ang += spin * dt;
          if (spin < 0.05) {
            state = "wait";
            wait = 1;
            hit = sector();
            ctx.answer(rd.options[hit].id === rd.target.id, CX, CY - R - 20);
          }
        } else if (state === "wait") {
          wait -= dt;
          if (wait <= 0 && !ctx.over) spawn();
        }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "night", ctx.t);
        g.save();
        g.translate(CX, CY);
        g.rotate(ang);
        const seg = 6.2832 / N;
        for (let i = 0; i < N; i++) {
          g.fillStyle = cols[i];
          g.beginPath();
          g.moveTo(0, 0);
          g.arc(0, 0, R, i * seg, (i + 1) * seg);
          g.closePath();
          g.fill();
          g.strokeStyle = "#fff";
          g.lineWidth = 5;
          g.stroke();
        }
        g.restore();
        rd.options.forEach((w, i) => {
          const a = ang + (i + 0.5) * seg,
            x = CX + Math.cos(a) * R * 0.62,
            y = CY + Math.sin(a) * R * 0.62;
          ctx.item(g, w, rd.mode, x, y, 66, { hl: ctx.hintOn && w.id === rd.target.id ? 1 : 0 });
        });
        g.fillStyle = "#fff";
        g.beginPath();
        g.arc(CX, CY, 34, 0, 6.283);
        g.fill();
        g.fillStyle = "#ff4757";
        g.beginPath();
        g.moveTo(CX - 26, CY - R - 34);
        g.lineTo(CX + 26, CY - R - 34);
        g.lineTo(CX, CY - R + 24);
        g.closePath();
        g.fill();
        g.strokeStyle = "#fff";
        g.lineWidth = 5;
        g.stroke();
        if (state === "spin")
          txt(g, "¡Toca para parar!", 360, 940, { size: 34, color: "#fff", stroke: "rgba(20,20,60,.8)", sw: 8 });
      },
      down() {
        if (state === "spin" && !ctx.over) state = "stop";
      },
      act() {
        if (state === "spin" && !ctx.over) state = "stop";
      },
      solve() {
        if (state !== "spin") return;
        const k = rd.options.findIndex((w) => w.id === rd.target.id);
        const mid = (k + 0.5) * (6.2832 / N),
          want = (((-Math.PI / 2 - mid - spin * 0.55 * 0.5) % 6.2832) + 6.2832) % 6.2832; // aim a little ahead: the wheel keeps sliding while it brakes
        if (Math.abs(((((ang - want + 3.1416) % 6.2832) + 6.2832) % 6.2832) - 3.1416) < 0.1) return { x: 360, y: 700 };
      },
    };
  },
};

export { ahorcado } from "./rope";

export const carrera: GameDef = mission({
  id: "carrera",
  mechanic: "lane-race",
  name: { es: "La Gran Carrera", en: "The Great Race" },
  icon: "🏁",
  howto: {
    es: "Responde rápido. Cada respuesta buena te hace correr. ¡No dejes que el rival te alcance!",
    en: "Answer fast. Each right answer makes you run. Don't let the rival catch you!",
  },
  goal: 8,
  theme: "meadow",
  make(ctx) {
    const rank = tier(ctx),
      lane = (i: number) => 150 + 210 * i;
    let rd = ctx.round(3),
      x = 360,
      aim = 1,
      y = 200,
      rival = 0,
      road = 0,
      boost = 0,
      guard = 0,
      gap = 0;
    let block = 0,
      second = -1,
      barY = 550;
    function barricades() {
      block = Math.floor(Math.random() * 3);
      second = rank >= 2 ? (block + 1 + Math.floor(Math.random() * 2)) % 3 : -1;
      barY = 505 + rank * 20;
    }
    barricades();
    onSurge(ctx, () => {
      barY = 1100;
      boost = 4;
      guard = 3;
    });
    function car(g: G, X: number, Y: number, paint: string) {
      g.save();
      g.translate(X, Y);
      oval(g, 5, 12, 58, 78, "#0006");
      for (let i = -1; i <= 1; i += 2) {
        slab(g, i * 40 - 9, -50, 18, 35, "#111928", 5);
        slab(g, i * 40 - 9, 26, 18, 35, "#111928", 5);
      }
      slab(g, -42, -68, 84, 139, paint, 24);
      slab(g, -34, -33, 68, 79, "#122540", 18);
      slab(g, -30, -28, 60, 19, "#8ad9ee", 9);
      slab(g, -31, -3, 62, 28, paint, 6);
      for (let i = -1; i <= 1; i += 2) {
        slab(g, i * 23 - 11, -62, 22, 10, "#fff5c3", 5);
        slab(g, i * 23 - 11, 54, 22, 8, "#fa404b", 4);
      }
      g.restore();
    }
    return {
      update(dt) {
        const d = aim * 210 + 150 - x;
        x += Math.sign(d) * Math.min(Math.abs(d), dt * 665);
        boost -= dt;
        guard -= dt;
        road += dt * (boost > 0 ? 610 : 370);
        rival += dt / (ctx.goal * (5.9 - rank * 0.25));
        if (rival >= 1) {
          ctx.finish(false);
          return;
        }
        if (gap > 0) {
          gap -= dt;
          if (gap <= 0) {
            rd = ctx.round(3);
            y = 210;
            barricades();
          }
          return;
        }
        const step = dt * (180 + rank * 9);
        y += step;
        barY += step;
        if (
          barY >= 744 &&
          barY - step < 744 &&
          guard <= 0 &&
          (Math.abs(x - lane(block)) < 95 || (second >= 0 && Math.abs(x - lane(second)) < 95))
        ) {
          ctx.hurt(x, 790);
          boost = 0;
          guard = 1.1;
          rival += 0.03;
          ctx.fx.burst(x, 757, "#ff682e", 20);
        }
        if (y >= 785) {
          const i = Math.round((x - 150) / 210),
            ok = rd.options[i] === rd.target;
          ctx.answer(ok, x, 800);
          gap = 0.65;
          if (ok) {
            boost = 2;
            guard = 0.65;
            rival = Math.max(0, rival - 0.012);
          } else boost = 0;
        }
      },
      draw(g) {
        g.fillStyle = "#134c49";
        g.fillRect(0, 0, 720, 1000);
        g.fillStyle = "#273548";
        g.fillRect(45, 0, 630, 1000);
        for (let j = -1; j < 10; j++) {
          const Y = j * 115 + (road % 115);
          for (let i = 0; i < 2; i++) {
            g.fillStyle = "#e6ecf3";
            g.fillRect(251 + 210 * i, Y, 8, 61);
            g.fillRect(26 + 648 * i, Y, 20, 115);
            g.fillStyle = "#f67845";
            g.fillRect(26 + 648 * i, Y, 20, 55);
          }
        }
        if (gap <= 0) {
          for (let i = 0; i < 3; i++) {
            const X = lane(i),
              w = rd.options[i];
            if (!w) continue;
            slab(g, X - 91, y - 75, 182, 150, ctx.hintOn && w === rd.target ? "#ffdc67" : "#197771", 22);
            slab(g, X - 84, y - 68, 168, 136, "#f8fffe", 17);
            ctx.item(g, w, rd.mode, X, y, 95);
            if (i === block || i === second) {
              slab(g, X - 80, barY - 22, 160, 44, "#ff6637", 7);
              for (let k = -2; k <= 2; k++) line(g, X + 29 * k - 8, barY + 15, X + 29 * k + 8, barY - 15, "white", 10);
            }
          }
        }
        if (boost > 0)
          for (let k = -1; k <= 1; k += 2) oval(g, x + k * 23, 898, 12, 45 + 9 * Math.sin(road), "#7ef8ff");
        car(g, x, 800, guard > 0 ? "#51fae4" : "#ffc642");
        slab(g, 75, 914, 570, 65, "#0b163d", 17);
        line(g, 108, 934, 108 + (501 * ctx.progress) / ctx.goal, 934, "#ffcf64", 11);
        line(g, 108, 960, 108 + 501 * rival, 960, "#fb5859", 11);
        g.save();
        g.translate(108 + 501 * rival, 960);
        g.rotate(1.57);
        g.scale(0.35, 0.35);
        car(g, 0, 0, "#ff596a");
        g.restore();
      },
      down(p) {
        aim = Math.min(2, Math.max(0, Math.floor(p.x / 240)));
      },
      move(p) {
        if (ctx.ptr.down) aim = Math.min(2, Math.max(0, Math.floor(p.x / 240)));
      },
      dir(d) {
        if (d === "left") aim = Math.max(0, aim - 1);
        if (d === "right") aim = Math.min(2, aim + 1);
      },
      hint() {
        ctx.sfx("flip");
      },
      dbg: () => ({ aim, x, y, barY, rival, boost }),
      solve() {
        if (gap > 0) return;
        let i = rd.options.indexOf(rd.target);
        if (barY < 750 && (i === block || i === second)) i = second < 0 ? (block + 1) % 3 : 3 - block - second;
        return { x: lane(i), y: 800 };
      },
    };
  },
});
