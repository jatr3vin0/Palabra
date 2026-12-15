import { retain, ring, line } from "./field";
/**
 * SHOOTER KIT — one engine, several arcade shooters. The learning rule is the same in all of them: the prompt names a word (spoken,
 * and shown as a picture by the session), every enemy carries one candidate, and you shoot the one that matches. A wrong shot counts
 * as a miss for that word (it comes back later); a hazard (ramming you) costs a life but never marks a word wrong.
 *
 *   formation — enemies hold a swaying formation and dive at you in curves; drag to steer, the ship fires by itself      (Galaga-style)
 *   drift     — floating rocks wrap around the screen; your ship drifts with real momentum: stick to thrust, tap to fire  (Asteroids-style)
 *   swarm     — shapes chase you from every side; stick to move, tap anywhere to fire that way                            (twin-stick style)
 */
import { backdrop, clamp, lin } from "../draw";
import type { GameCtx, GameDef, Round } from "../engine";
import type { Word } from "../words";
import { rand } from "./kit";

type Style = "formation" | "drift" | "swarm";
type En = {
  w: Word;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hx: number;
  hy: number;
  ph: number;
  dead: number;
  mode: "form" | "dive" | "free";
  t: number;
  sx: number;
  dir: number;
  rot: number;
  sides: number;
};
type Bu = { x: number; y: number; vx: number; vy: number; life: number };

const TOP = 215,
  BOT = 985,
  R = 54;

function shooter(o: {
  id: string;
  mechanic: string;
  es: string;
  en: string;
  icon: string;
  howEs: string;
  howEn: string;
  style: Style;
  theme: string;
  goal: number;
  hue: string;
}): GameDef {
  return {
    id: o.id,
    mechanic: o.mechanic,
    name: { es: o.es, en: o.en },
    icon: o.icon,
    howto: { es: o.howEs, en: o.howEn },
    goal: o.goal,
    theme: o.theme,
    dpad: o.style !== "formation",
    make(ctx: GameCtx) {
      const ship = { x: 360, y: o.style === "formation" ? 900 : 760, vx: 0, vy: 0, ang: -Math.PI / 2 };
      let age = 0,
        armed = false,
        keyboard = false,
        focus = -1,
        trigger = false;
      let rd!: Round,
        en: En[] = [],
        bu: Bu[] = [],
        cool = 0,
        wait = 0,
        inv = 0,
        diveCd = 1.6,
        aiming = false;
      const alive = () => en.filter((e) => !e.dead);
      const targetEn = () => en.find((e) => !e.dead && e.w.id === rd.target.id);
      const spawn = () => {
        rd = ctx.round(4);
        age = 0;
        bu.length = 0;
        armed = aiming = trigger = false;
        focus = -1;
        en = rd.options.map((w, i) => {
          const base = {
            w,
            vx: 0,
            vy: 0,
            ph: i * 0.9,
            dead: 0,
            t: 0,
            sx: 0,
            dir: i % 2 ? 1 : -1,
            rot: rand(0, 6.28),
            sides: 5 + (i % 3),
          };
          if (o.style === "formation")
            return {
              ...base,
              x: 110 + i * 167,
              y: -80 - i * 30,
              hx: 110 + i * 167,
              hy: 290 + (i % 2) * 90,
              mode: "form" as const,
            };
          if (o.style === "drift") {
            const a = rand(0, 6.28),
              sp = rand(25, 42);
            return {
              ...base,
              x: 102 + 171 * i,
              y: i === 0 || i === 3 ? 474 : 335,
              hx: 102 + 171 * i,
              hy: 0,
              vx: Math.cos(a) * sp,
              vy: Math.sin(a) * sp,
              mode: "free" as const,
            };
          }
          const x = 100 + i * 173,
            y = i === 0 || i === 3 ? 540 : 305;
          return { ...base, x, y, hx: 0, hy: 0, mode: "free" as const };
        });
        diveCd = 4.2;
      };
      const fire = (vx: number, vy: number) => {
        bu.push({ x: ship.x, y: ship.y - 30, vx, vy, life: 1.4 });
        ctx.sfx("pop");
      };
      const clear = (t: number) => {
        en.forEach((e) => {
          if (!e.dead) e.dead = 0.001;
        });
        wait = t;
      };
      spawn();

      return {
        update(dt) {
          if (ctx.over) return;
          dt *= ctx.speed;
          age += dt;
          if (wait > 0) {
            for (const e of en) e.dead += dt;
            wait -= dt;
            if (wait <= 0) spawn();
            return;
          }
          inv = Math.max(0, inv - dt);
          const hx = (ctx.held("right") ? 1 : 0) - (ctx.held("left") ? 1 : 0),
            hy = (ctx.held("down") ? 1 : 0) - (ctx.held("up") ? 1 : 0);
          cool -= dt;

          // --- the ship
          if (o.style === "formation") {
            ship.x = hx
              ? clamp(ship.x + hx * 760 * dt, 40, 680)
              : clamp(ship.x + clamp((keyboard ? ship.x : ctx.ptr.x) - ship.x, -1700 * dt, 1700 * dt), 40, 680);
            if (armed && age >= 2.8 && !hx && (keyboard || Math.abs(ctx.ptr.x - ship.x) < 30) && cool <= 0) {
              cool = 0.26;
              fire(0, -1300);
            }
          } else if (o.style === "drift") {
            ship.vx += hx * 700 * dt;
            ship.vy += hy * 700 * dt;
            const damp = Math.pow(0.55, dt);
            ship.vx *= damp;
            ship.vy *= damp;
            ship.x += ship.vx * dt;
            ship.y += ship.vy * dt;
            if (ship.x < 0) ship.x += 720;
            if (ship.x > 720) ship.x -= 720;
            if (ship.y < TOP) ship.y += BOT - TOP;
            if (ship.y > BOT) ship.y -= BOT - TOP;
          } else {
            const l = Math.hypot(hx, hy) || 1,
              mv = hx || hy ? 470 : 0;
            ship.x = clamp(ship.x + (hx / l) * mv * dt, 40, 680);
            ship.y = clamp(ship.y + (hy / l) * mv * dt, TOP + 30, BOT - 30);
          }
          if (o.style !== "formation" && (aiming || trigger) && age >= 2.9 && cool <= 0) {
            const q = focus >= 0 ? en[focus] : ctx.ptr;
            const a = Math.atan2(q.y - ship.y, q.x - ship.x);
            trigger = false;
            ship.ang = a;
            cool = o.style === "swarm" ? 0.16 : 0.24;
            bu.push({
              x: ship.x + Math.cos(a) * 34,
              y: ship.y + Math.sin(a) * 34,
              vx: Math.cos(a) * 1250,
              vy: Math.sin(a) * 1250,
              life: 1.1,
            });
            ctx.sfx("pop");
          }

          // --- bullets
          for (const b of bu) {
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.life -= dt;
            if (b.x < -20 || b.x > 740 || b.y < TOP - 40 || b.y > BOT + 20) b.life = 0;
          }
          retain(bu, flying);

          // --- enemies
          if (o.style === "formation") {
            diveCd -= dt;
            if (diveCd <= 0) {
              const cand = alive().filter((e) => e.mode === "form");
              if (cand.length) {
                const e = cand[Math.floor(Math.random() * cand.length)];
                e.mode = "dive";
                e.t = 0;
                e.sx = e.x;
                e.dir = Math.random() < 0.5 ? -1 : 1;
              }
              diveCd = rand(1.2, 2.3);
            }
          }
          for (const e of en) {
            if (e.dead) {
              e.dead += dt;
              continue;
            }
            e.rot += dt;
            if (o.style === "formation") {
              if (e.mode === "form") {
                e.x = e.hx + Math.sin(age * 1.2 + e.ph) * 38;
                e.y += (e.hy - e.y) * Math.min(1, dt * 3);
              } else {
                e.t += dt * 0.42;
                const p = e.t;
                e.x = clamp(e.sx + Math.sin(p * 7) * 150 * e.dir + (ship.x - e.sx) * p * 0.55, 50, 670);
                e.y = 300 + p * 720;
                if (p >= 1) {
                  e.mode = "form";
                  e.y = -60;
                  e.x = e.hx;
                }
              }
            } else if (o.style === "drift") {
              e.x += e.vx * dt;
              e.y += e.vy * dt;
              if (e.x < -30) e.x = 750;
              if (e.x > 750) e.x = -30;
              const center = e.hx < 200 || e.hx > 520 ? 474 : 335;
              if (Math.abs(e.y - center) > 50) e.vy = -Math.sign(e.y - center) * Math.abs(e.vy);
              if (Math.abs(e.x - e.hx) > 34) e.vx = -Math.sign(e.x - e.hx) * Math.abs(e.vx);
            } else {
              const dx = ship.x - e.x,
                dy = ship.y - e.y,
                l = Math.hypot(dx, dy) || 1,
                sp = 40 + e.ph * 4;
              e.x += (dx / l) * sp * dt + Math.sin(age * 2 + e.ph) * 18 * dt;
              e.y += (dy / l) * sp * dt;
            }
          }

          // --- shots hit words
          for (const b of bu) {
            for (const e of en) {
              if (e.dead || b.life <= 0 || Math.hypot(b.x - e.x, b.y - e.y) > R) continue;
              b.life = 0;
              e.dead = 0.001;
              const ok = e.w.id === rd.target.id;
              ctx.answer(ok, e.x, e.y);
              if (ok) {
                clear(1.1);
                return;
              }
              break;
            }
          }
          retain(bu, flying);

          // --- ramming costs a life (never a wrong word)
          if (inv <= 0) {
            for (const e of en) {
              if (e.dead || Math.hypot(ship.x - e.x, ship.y - e.y) > R + 18) continue;
              inv = 1.6;
              ctx.hurt(ship.x, ship.y);
              const wasTarget = e.w.id === rd.target.id;
              e.dead = 0.001;
              if (wasTarget) clear(0.8);
              break;
            }
          }
        },

        draw(g) {
          backdrop(g, ctx.W, ctx.H, o.theme, ctx.t);
          if (o.style === "swarm") {
            // faint neon grid
            g.strokeStyle = "rgba(120,200,255,.10)";
            g.lineWidth = 2;
            for (let x = 0; x <= 720; x += 60) {
              g.beginPath();
              g.moveTo(x, TOP);
              g.lineTo(x, BOT);
              g.stroke();
            }
            for (let y = TOP; y <= BOT; y += 60) {
              g.beginPath();
              g.moveTo(0, y);
              g.lineTo(720, y);
              g.stroke();
            }
          }
          for (const e of en) {
            if (e.dead > 0.5) continue;
            const a = e.dead > 0 ? 1 - e.dead * 2 : 1,
              isT = ctx.hintOn && e.w.id === rd.target.id;
            g.save();
            g.globalAlpha = a;
            g.translate(e.x, e.y);
            if (o.style === "formation") {
              // winged beetle
              const flap = Math.sin(ctx.t * 14 + e.ph) * 0.35;
              g.fillStyle = o.hue;
              g.shadowColor = o.hue;
              g.shadowBlur = 12;
              for (const s of [-1, 1]) {
                g.save();
                g.scale(s, 1);
                g.rotate(flap);
                g.beginPath();
                g.ellipse(62, -4, 38, 17, 0.25, 0, 6.283);
                g.fill();
                g.restore();
              }
              g.shadowBlur = 0;
              g.fillStyle = lin(g, 0, -48, 0, 48, [
                [0, "#ffffff"],
                [1, o.hue],
              ]);
              g.beginPath();
              g.ellipse(0, 0, 58, 50, 0, 0, 6.283);
              g.fill();
              g.fillStyle = "#1b2250";
              for (const s of [-1, 1]) {
                g.beginPath();
                g.arc(s * 40, -32, 6, 0, 6.283);
                g.fill();
              }
            } else if (o.style === "drift") {
              // rock
              g.rotate(e.rot * 0.25);
              g.fillStyle = lin(g, -50, -50, 50, 50, [
                [0, "#b7a58f"],
                [1, "#6b5a4c"],
              ]);
              g.strokeStyle = "#3b3128";
              g.lineWidth = 4;
              g.beginPath();
              for (let k = 0; k < 9; k++) {
                const an = (k / 9) * 6.283,
                  rad = 54 + ((k * 7 + e.sides) % 5) * 3;
                g.lineTo(Math.cos(an) * rad, Math.sin(an) * rad);
              }
              g.closePath();
              g.fill();
              g.stroke();
              g.rotate(-e.rot * 0.25);
            } else {
              // neon polygon
              g.rotate(e.rot * 0.8);
              g.strokeStyle = o.hue;
              g.lineWidth = 5;
              g.shadowColor = o.hue;
              g.shadowBlur = 20;
              g.fillStyle = "rgba(10,18,50,.75)";
              g.beginPath();
              for (let k = 0; k < e.sides; k++) {
                const an = (k / e.sides) * 6.283;
                g.lineTo(Math.cos(an) * 58, Math.sin(an) * 58);
              }
              g.closePath();
              g.fill();
              g.stroke();
              g.shadowBlur = 0;
              g.rotate(-e.rot * 0.8);
            }
            g.restore();
            ctx.item(g, e.w, rd.mode, e.x, e.y, 62, { hl: isT ? 1 : 0, alpha: a });
          }
          g.fillStyle = "#ffe27a";
          g.shadowColor = "#ffe27a";
          g.shadowBlur = 14;
          for (const b of bu) {
            g.save();
            g.translate(b.x, b.y);
            g.rotate(Math.atan2(b.vy, b.vx) + Math.PI / 2);
            g.fillRect(-4, -16, 8, 32);
            g.restore();
          }
          g.shadowBlur = 0;
          if (inv <= 0 || Math.floor(ctx.t * 14) % 2) {
            // ship
            g.save();
            g.translate(ship.x, ship.y);
            if (o.style !== "formation") g.rotate(ship.ang + Math.PI / 2);
            g.fillStyle = lin(g, 0, -44, 0, 30, [
              [0, "#ffffff"],
              [1, "#8ea4d8"],
            ]);
            g.beginPath();
            g.moveTo(0, -48);
            g.lineTo(32, 26);
            g.lineTo(0, 10);
            g.lineTo(-32, 26);
            g.closePath();
            g.fill();
            g.fillStyle = "#ff6b6b";
            const fl = Math.sin(ctx.t * 30) * 4;
            g.beginPath();
            g.moveTo(0, 14);
            g.lineTo(9, 36 + fl);
            g.lineTo(-9, 36 + fl);
            g.fill();
            g.restore();
          }
          line(g, 210, 965, 210 + 300 * Math.min(1, age / 2.9), 965, "#6bf8eb", 7);
          if (focus >= 0) ring(g, en[focus].x, en[focus].y, 73, "#68f6ff");
        },
        hint() {
          ctx.sfx("tick");
        },
        dir(d) {
          keyboard = armed = true;
          if (o.style !== "formation") {
            focus = (focus + (d === "left" || d === "up" ? 3 : 1) + 4) % 4;
            ctx.sfx("tick");
          }
        },
        act() {
          trigger = armed = true;
        },
        down() {
          keyboard = false;
          focus = -1;
          armed = aiming = trigger = true;
        },
        move() {
          if (!keyboard || ctx.ptr.down) armed = true;
        },
        up() {
          aiming = false;
        },
        solve() {
          const t = targetEn();
          return t && age > 0.55 && wait <= 0 ? { x: t.x, y: o.style === "formation" ? 800 : t.y } : undefined;
        },
        dbg() {
          const t = targetEn();
          return { target: t && { x: t.x, y: t.y }, ship: { ...ship }, n: alive().length };
        },
      };
    },
  };
}

export const escuadron = shooter({
  id: "escuadron",
  mechanic: "formation-shooter",
  es: "Escuadrón de Palabras",
  en: "Word Squadron",
  icon: "🛸",
  howEs: "Arrastra la nave y dispara al insecto correcto.",
  howEn: "Drag your ship and shoot the matching beetle.",
  style: "formation",
  theme: "night",
  goal: 8,
  hue: "#7ee0ff",
});
export const meteoros = shooter({
  id: "meteoros",
  mechanic: "drift-shooter",
  es: "Lluvia de Meteoros",
  en: "Meteor Drift",
  icon: "☄️",
  howEs: "Toca la roca correcta. Usa la palanca para esquivar.",
  howEn: "Tap the matching rock. Steer to dodge.",
  style: "drift",
  theme: "night",
  goal: 8,
  hue: "#ffb86b",
});
export const neon = shooter({
  id: "neon",
  mechanic: "twin-stick",
  es: "Enjambre de Neón",
  en: "Neon Swarm",
  icon: "💠",
  howEs: "Esquiva el enjambre y dispara a la figura correcta.",
  howEn: "Dodge the swarm and fire at the matching shape.",
  style: "swarm",
  theme: "night",
  goal: 8,
  hue: "#5cf0ff",
});

const flying = (b: { life: number }) => b.life > 0;
