import { backdrop, txt } from "../draw";
import type { GameDef, Round } from "../engine";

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
          ctx.item(g, w, rd.mode, x, y, 66, {
            hl: ctx.hintOn && w.id === rd.target.id ? 1 : 0,
          });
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
          txt(g, "¡Toca para parar!", 360, 940, {
            size: 34,
            color: "#fff",
            stroke: "rgba(20,20,60,.8)",
            sw: 8,
          });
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

export { carrera } from "./carrera";
