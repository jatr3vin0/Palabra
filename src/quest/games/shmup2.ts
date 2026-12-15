import { retain, line, oval } from "./field";
/**
 * SCROLLER SHOOTERS — the second shooter family. Same learning rule as shmup.ts (the prompt names a word; every enemy carries one candidate;
 * shoot the match; a wrong shot is a miss for that word; ramming or letting the right word escape costs a life but never marks a word wrong).
 *
 *   vertical   — 1942-style (planes) · Raiden-style (spread jets) · TwinBee-style (bells): enemy waves fly down, drag to steer
 *   horizontal — R-Type-style (a pod shields your nose) · Gradius-style (every right answer powers the ship up)
 *   defender   — both ways: enemies arrive from the left AND the right, the stick flies the ship freely, it fires the way you face
 *   tube       — Tempest-style: eight lanes down a tube, enemies climb up, swap lanes and shoot down your lane
 *   centipede  — a chain of words winds down through mushrooms; shots chip the mushrooms
 */
import { backdrop, clamp, lin, rr } from "../draw";
import type { GameCtx, GameDef, Round } from "../engine";
import type { Word } from "../words";
import { rand } from "./kit";

const TOP = 215,
  BOT = 985,
  R = 54;
type Look = "plane" | "jet" | "bell" | "orb" | "capsule" | "lander";
type Sc = {
  w: Word;
  a: number;
  c: number;
  c0: number;
  spd: number;
  ph: number;
  dead: number;
  delay: number;
  side: number;
};
type Bu = { a: number; c: number; va: number; vc: number; life: number };

function scroller(o: {
  id: string;
  mechanic: string;
  es: string;
  en: string;
  icon: string;
  howEs: string;
  howEn: string;
  theme: string;
  goal: number;
  dir: "v" | "h" | "d";
  look: Look;
  hue: string;
  spread?: boolean;
  pod?: boolean;
  power?: boolean;
  pattern: "straight" | "sine" | "zig";
}): GameDef {
  const vertical = o.dir === "v";
  return {
    id: o.id,
    mechanic: o.mechanic,
    name: { es: o.es, en: o.en },
    icon: o.icon,
    howto: { es: o.howEs, en: o.howEn },
    goal: o.goal,
    theme: o.theme,
    dpad: o.dir === "d",
    make(ctx: GameCtx) {
      // along = the axis the enemies travel on (y when vertical, x when horizontal); across = the other axis
      const point = { x: 0, y: 0 },
        origin = { x: 0, y: 0 };
      const xy = (a: number, c: number, out = point) => {
        out.x = vertical ? c : a;
        out.y = vertical ? a : c;
        return out;
      };
      const ship = { a: vertical ? 900 : o.dir === "d" ? 360 : 100, c: vertical ? 360 : 600, face: 1 };
      let rd!: Round,
        en: Sc[] = [],
        bu: Bu[] = [],
        cool = 0,
        wait = 0,
        inv = 0,
        power = 0,
        aim: { x: number; y: number } | null = null;
      let clock = 0,
        keyboard = false,
        armed = false,
        steady = 0;
      const target = () => en.find((e) => !e.dead && e.w.id === rd.target.id);

      const lanes = () => (vertical ? [110, 270, 450, 610] : [330, 480, 630, 780]);
      const spawn = () => {
        rd = ctx.round(4);
        bu.length = 0;
        clock = steady = 0;
        armed = false;
        aim = null;
        const ls = lanes().sort(() => Math.random() - 0.5);
        en = rd.options.map((w, i) => {
          const side = o.dir === "d" ? (i % 2 ? 1 : -1) : -1;
          const a0 = vertical ? TOP - 60 : o.dir === "h" || side > 0 ? 785 : -65;
          return {
            w,
            a: a0,
            c: ls[i],
            c0: ls[i],
            spd: (o.dir === "d" ? 47 : 82) + i * 3,
            ph: i * 1.3,
            dead: 0,
            delay: i * 0.12,
            side,
          };
        });
      };
      const shoot = (da: number, dc: number) => {
        bu.push({ a: ship.a, c: ship.c, va: da * 1250, vc: dc * 1250, life: 1.3 });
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
          clock += dt;
          if (wait > 0) {
            for (const e of en) e.dead += dt;
            wait -= dt;
            if (wait <= 0) spawn();
            return;
          }
          inv = Math.max(0, inv - dt);
          cool -= dt;
          const hx = (ctx.held("right") ? 1 : 0) - (ctx.held("left") ? 1 : 0),
            hy = (ctx.held("down") ? 1 : 0) - (ctx.held("up") ? 1 : 0);
          if (hx || hy) armed = true;
          const ptrC = keyboard ? ship.c : vertical ? ctx.ptr.x : ctx.ptr.y;
          // --- the ship
          if (o.dir === "d") {
            if (hx) ship.face = hx;
            ship.a = clamp(ship.a + hx * 520 * dt, 40, 680);
            ship.c = clamp(ship.c + hy * 520 * dt, TOP + 40, BOT - 50);
            if (aim) {
              const dx = aim.x - ship.a,
                dy = aim.y - ship.c;
              ship.c += clamp(dy, -820 * dt, 820 * dt);
              if (Math.abs(dx) > 40) ship.face = Math.sign(dx);
            }
          } else if (vertical) {
            ship.c = clamp(ship.c + (hx ? hx * 760 * dt : clamp(ptrC - ship.c, -1700 * dt, 1700 * dt)), 40, 680);
          } else {
            ship.c = clamp(
              ship.c + (hy ? hy * 760 * dt : clamp(ptrC - ship.c, -1700 * dt, 1700 * dt)),
              TOP + 40,
              BOT - 50,
            );
          }
          const rate = o.power ? Math.max(0.12, 0.3 - power * 0.03) : 0.26;
          // Suppress fire while crossing other lanes or waiting for a fresh gesture.
          const moving =
            o.dir === "d"
              ? aim
                ? Math.abs(aim.y - ship.c) > 18
                : hy !== 0
              : vertical
                ? hx || Math.abs(ptrC - ship.c) > 18
                : hy || Math.abs(ptrC - ship.c) > 18;
          steady = moving ? 0 : steady + dt;
          if (armed && clock >= 2.95 && steady >= 0.16 && cool <= 0) {
            cool = rate;
            const f = o.dir === "d" ? ship.face : vertical ? -1 : 1;
            if (o.dir === "d") shoot(f, 0);
            else if (vertical) {
              shoot(f, 0);
              if (o.spread) {
                bu.push(
                  { a: ship.a, c: ship.c, va: -1100, vc: -108, life: 1.3 },
                  { a: ship.a, c: ship.c, va: -1100, vc: 108, life: 1.3 },
                );
              }
            } else {
              shoot(f, 0);
              if (o.pod) bu.push({ a: ship.a + 60, c: ship.c, va: 1250, vc: 0, life: 1.3 });
              if (o.power && power >= 3)
                bu.push(
                  { a: ship.a, c: ship.c - 26, va: 1250, vc: 0, life: 1.3 },
                  { a: ship.a, c: ship.c + 26, va: 1250, vc: 0, life: 1.3 },
                );
            }
            ctx.sfx("pop");
          }
          for (const b of bu) {
            b.a += b.va * dt;
            b.c += b.vc * dt;
            b.life -= dt;
            if (
              vertical
                ? b.a < TOP - 40 || b.a > BOT + 20 || b.c < -20 || b.c > 740
                : b.a < -30 || b.a > 760 || b.c < TOP - 40 || b.c > BOT + 30
            )
              b.life = 0;
          }
          retain(bu, flying);
          // --- enemies
          for (const e of en) {
            if (e.dead) {
              e.dead += dt;
              continue;
            }
            if (e.delay > 0) {
              e.delay -= dt;
              continue;
            }
            if (o.dir === "d")
              e.a += (ship.a - e.a > 0 ? 1 : -1) * e.spd * dt * (Math.abs(ship.a - e.a) > 20 ? 1 : 0);
            else e.a += (vertical ? 1 : -1) * e.spd * dt;
            const sw =
              o.pattern === "sine"
                ? Math.sin(clock * 1.6 + e.ph) * 22
                : o.pattern === "zig"
                  ? (Math.abs(((clock * 0.85 + e.ph) % 2) - 1) * 2 - 1) * 24
                  : 0;
            e.c =
              o.dir === "d"
                ? e.c0 + Math.sin(clock + e.ph) * 18
                : clamp(e.c0 + sw, vertical ? 50 : TOP + 40, vertical ? 670 : BOT - 40);
          }
          // --- shots meet words
          for (const b of bu)
            for (const e of en) {
              if (e.dead || e.delay > 0 || b.life <= 0) continue;
              if (Math.hypot(e.a - b.a, e.c - b.c) > R) continue;
              const p = xy(e.a, e.c);
              b.life = 0;
              e.dead = 0.001;
              const ok = e.w.id === rd.target.id;
              ctx.answer(ok, p.x, p.y);
              if (ok) {
                power = Math.min(8, power + 1);
                clear(1.05);
                return;
              }
              break;
            }
          retain(bu, flying);
          // --- the right word got away / rammed
          const t = target();
          if (t && t.delay <= 0 && (vertical ? t.a > BOT + 60 : o.dir === "h" ? t.a < -60 : false)) {
            const p = xy(Math.max(60, t.a), t.c);
            ctx.hurt(clamp(p.x, 60, 660), clamp(p.y, TOP + 20, 960));
            clear(0.7);
            return;
          }
          if (inv <= 0) {
            const s = xy(ship.a, ship.c, origin);
            for (const e of en) {
              if (e.dead || e.delay > 0) continue;
              const p = xy(e.a, e.c);
              if (Math.hypot(s.x - p.x, s.y - p.y) > R + 16) continue;
              if (
                o.pod &&
                !vertical &&
                Math.hypot(s.x + 60 - p.x, s.y - p.y) < R + 10 &&
                e.w.id !== rd.target.id
              ) {
                e.dead = 0.001;
                continue;
              } // the pod swats wrong words away
              inv = 1.6;
              ctx.hurt(s.x, s.y);
              const was = e.w.id === rd.target.id;
              e.dead = 0.001;
              if (was) clear(0.8);
              break;
            }
          }
        },
        draw(g) {
          backdrop(g, ctx.W, ctx.H, o.theme, ctx.t * (vertical ? 1 : 1));
          // scrolling dashes show the speed
          g.fillStyle = "rgba(255,255,255,.18)";
          for (let k = 0; k < 14; k++) {
            const u = (ctx.t * 220 + k * 97) % 800;
            if (vertical) g.fillRect(((k * 131) % 700) + 10, TOP + u, 3, 22);
            else g.fillRect(720 - ((ctx.t * 260 + k * 83) % 760), TOP + 20 + ((k * 61) % 740), 24, 3);
          }
          for (const e of en) {
            if (e.dead > 0.5 || e.delay > 0) continue;
            const p = xy(e.a, e.c),
              a = e.dead > 0 ? 1 - e.dead * 2 : 1;
            g.save();
            g.globalAlpha = a;
            g.translate(p.x, p.y);
            if (!vertical && o.dir === "h") g.scale(-1, 1);
            g.fillStyle = o.hue;
            g.shadowColor = o.hue;
            g.shadowBlur = 10;
            if (o.look === "plane") {
              g.beginPath();
              g.moveTo(0, 50);
              g.lineTo(18, 0);
              g.lineTo(88, -10);
              g.lineTo(88, 10);
              g.lineTo(18, 14);
              g.lineTo(10, 46);
              g.lineTo(-10, 46);
              g.lineTo(-18, 14);
              g.lineTo(-88, 10);
              g.lineTo(-88, -10);
              g.lineTo(-18, 0);
              g.closePath();
              g.fill();
            } else if (o.look === "jet") {
              g.beginPath();
              g.moveTo(0, 56);
              g.lineTo(26, 4);
              g.lineTo(80, -30);
              g.lineTo(34, 22);
              g.lineTo(22, 52);
              g.lineTo(-22, 52);
              g.lineTo(-34, 22);
              g.lineTo(-80, -30);
              g.lineTo(-26, 4);
              g.closePath();
              g.fill();
            } else if (o.look === "bell") {
              g.fillStyle = "#ffd84a";
              g.beginPath();
              g.moveTo(-56, 34);
              g.quadraticCurveTo(-56, -52, 0, -52);
              g.quadraticCurveTo(56, -52, 56, 34);
              g.closePath();
              g.fill();
              g.fillStyle = "#b8860b";
              g.beginPath();
              g.arc(0, 44, 12, 0, 6.283);
              g.fill();
            } else if (o.look === "capsule") {
              g.shadowBlur = 16;
              rr(g, -66, -40, 132, 80, 40);
              g.fill();
              g.fillStyle = "rgba(255,255,255,.35)";
              rr(g, -56, -34, 112, 22, 11);
              g.fill();
            } else if (o.look === "lander") {
              g.beginPath();
              g.ellipse(0, 0, 60, 44, 0, 0, 6.283);
              g.fill();
              g.fillRect(-46, 34, 10, 26);
              g.fillRect(36, 34, 10, 26);
            } else {
              g.beginPath();
              g.arc(0, 0, 58, 0, 6.283);
              g.fill();
              g.fillStyle = "rgba(0,0,0,.25)";
              g.beginPath();
              g.arc(-18, -18, 20, 0, 6.283);
              g.fill();
            }
            g.restore();
            ctx.item(g, e.w, rd.mode, p.x, p.y, 62, {
              hl: ctx.hintOn && e.w.id === rd.target.id ? 1 : 0,
              alpha: a,
            });
          }
          g.fillStyle = "#ffe27a";
          g.shadowColor = "#ffe27a";
          g.shadowBlur = 14;
          for (const b of bu) {
            const q = xy(b.a, b.c);
            if (vertical) g.fillRect(q.x - 4, q.y - 16, 8, 32);
            else g.fillRect(q.x - 16, q.y - 4, 32, 8);
          }
          g.shadowBlur = 0;
          if (inv <= 0 || Math.floor(ctx.t * 14) % 2) {
            const s = xy(ship.a, ship.c, origin);
            if (armed)
              line(g, s.x, s.y, vertical ? s.x : ship.face > 0 ? 700 : 20, vertical ? 230 : s.y, "#fff5", 3);
            g.save();
            g.translate(s.x, s.y);
            if (!vertical) g.rotate(o.dir === "d" && ship.face < 0 ? -Math.PI / 2 : Math.PI / 2);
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
            oval(g, 0, -9, 10, 17, "#23538c");
            oval(g, -3, -13, 4, 8, "#b8f4ff");
            g.fillStyle = "#ff6b6b";
            const fl = Math.sin(ctx.t * 30) * 4;
            g.beginPath();
            g.moveTo(0, 14);
            g.lineTo(9, 36 + fl);
            g.lineTo(-9, 36 + fl);
            g.fill();
            g.restore();
            if (o.pod && !vertical) {
              g.fillStyle = "#ffb347";
              g.shadowColor = "#ffb347";
              g.shadowBlur = 16;
              g.beginPath();
              g.arc(s.x + 62, s.y, 16, 0, 6.283);
              g.fill();
              g.shadowBlur = 0;
            }
          }
          if (o.power) {
            for (let k = 0; k < 8; k++) {
              g.fillStyle = k < power ? "#ffd84a" : "rgba(255,255,255,.25)";
              rr(g, 215 + k * 36, 962, 30, 14, 5);
              g.fill();
            }
          }
          g.fillStyle = "#14264e";
          g.fillRect(210, 945, 300, 8);
          g.fillStyle = armed ? "#70f5eb" : "#ffd565";
          g.fillRect(210, 945, 300 * Math.min(clock / 2.95, 1), 8);
        },
        down(p) {
          keyboard = false;
          armed = true;
          if (o.dir === "d") aim = p;
        },
        move(p) {
          keyboard = false;
          armed = true;
          if (aim) aim = p;
        },
        dir() {
          keyboard = true;
          aim = null;
          armed = true;
        },
        hint() {
          ctx.sfx("tick");
        },
        solve() {
          const t = target();
          if (!t || clock < 0.6 || wait > 0) return undefined;
          const p = xy(t.a, t.c);
          return o.dir === "d"
            ? { x: t.a < ship.a ? 145 : 575, y: p.y }
            : vertical
              ? { x: p.x, y: 550 }
              : { x: 430, y: p.y };
        },
        dbg() {
          const t = target();
          return { target: t && { ...xy(t.a, t.c) }, ship: { ...ship }, power };
        },
      };
    },
  };
}

export const aviones = scroller({
  id: "aviones",
  mechanic: "vertical-shooter-planes",
  es: "Escuadrilla del Pacífico",
  en: "Pacific Squadron",
  icon: "✈️",
  howEs: "Arrastra tu avión y dispara al avión correcto.",
  howEn: "Drag your plane to shoot the matching plane.",
  theme: "water",
  goal: 8,
  dir: "v",
  look: "plane",
  hue: "#ff7a6b",
  pattern: "sine",
});
export const rayo = scroller({
  id: "rayo",
  mechanic: "vertical-shooter-spread",
  es: "Rayo Violeta",
  en: "Violet Lightning",
  icon: "⚡",
  howEs: "Apunta al objetivo correcto con el disparo en abanico.",
  howEn: "Aim the spread at the matching target.",
  theme: "night",
  goal: 8,
  dir: "v",
  look: "jet",
  hue: "#b88cff",
  spread: true,
  pattern: "zig",
});
export const campanas = scroller({
  id: "campanas",
  mechanic: "vertical-shooter-bells",
  es: "Las Campanas Voladoras",
  en: "Flying Bells",
  icon: "🔔",
  howEs: "Arrastra tu nave y dispara a la campana correcta.",
  howEn: "Drag your ship and shoot the matching bell.",
  theme: "meadow",
  goal: 8,
  dir: "v",
  look: "bell",
  hue: "#ffd84a",
  pattern: "sine",
});
export const modulo = scroller({
  id: "modulo",
  mechanic: "horizontal-shooter-pod",
  es: "Nave con Módulo",
  en: "Pod Fighter",
  icon: "🚀",
  howEs: "Sube o baja. El módulo protege tu nave. Dispara al objetivo.",
  howEn: "Move vertically. Your pod protects you. Shoot the matching target.",
  theme: "night",
  goal: 8,
  dir: "h",
  look: "orb",
  hue: "#7cf7c8",
  pod: true,
  pattern: "sine",
});
export const capsulas = scroller({
  id: "capsulas",
  mechanic: "horizontal-shooter-power",
  es: "Cápsulas de Poder",
  en: "Power Capsules",
  icon: "💊",
  howEs: "Arrastra y apunta a la cápsula correcta para mejorar tu nave.",
  howEn: "Drag to shoot the right capsule and upgrade your ship.",
  theme: "desert",
  goal: 8,
  dir: "h",
  look: "capsule",
  hue: "#ff9d4a",
  power: true,
  pattern: "zig",
});
export const defensor = scroller({
  id: "defensor",
  mechanic: "defender",
  es: "Defensor del Valle",
  en: "Valley Defender",
  icon: "🛡️",
  howEs: "Toca a la izquierda o derecha para disparar a la palabra.",
  howEn: "Tap left or right to fire at the matching word.",
  theme: "sunset",
  goal: 8,
  dir: "d",
  look: "lander",
  hue: "#9cff6b",
  pattern: "straight",
});

/* TEMPEST ─ eight lanes down a tube; enemies climb up your lane ------------------------------ */
export const tunel: GameDef = {
  id: "tunel",
  mechanic: "tube-shooter",
  name: { es: "El Túnel de Palabras", en: "Word Tunnel" },
  icon: "🕳️",
  howto: { es: "Desliza hasta el carril correcto para disparar.", en: "Slide to the matching lane to fire." },
  goal: 8,
  theme: "night",
  dpad: false,
  make(ctx) {
    const N = 8,
      CX = 360,
      CY = 600,
      R0 = 70,
      R1 = 360;
    type E = { w: Word; lane: number; d: number; spd: number; dead: number; delay: number };
    let age = 0,
      armed = false;
    let rd!: Round,
      en: E[] = [],
      me = 0,
      cool = 0,
      wait = 0,
      inv = 0,
      bu: Array<{ lane: number; d: number }> = [];
    const ang = (l: number) => ((l + 0.5) / N) * 6.283 - 1.5708;
    const at = (l: number, d: number) => {
      const r = R0 + (R1 - R0) * d;
      return { x: CX + Math.cos(ang(l)) * r, y: CY + Math.sin(ang(l)) * r * 0.82 };
    };
    const target = () => en.find((e) => !e.dead && e.w.id === rd.target.id);
    const spawn = () => {
      rd = ctx.round(4);
      age = 0;
      armed = false;
      bu.length = 0;
      const lanes = [0, 1, 2, 3, 4, 5, 6, 7].sort(() => Math.random() - 0.5).slice(0, 4);
      en = rd.options.map((w, i) => ({
        w,
        lane: lanes[i],
        d: 0.22,
        spd: 0.092 + i * 0.008,
        dead: 0,
        delay: i * 0.23,
      }));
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
          wait -= dt;
          if (wait <= 0) spawn();
          return;
        }
        inv = Math.max(0, inv - dt);
        cool -= dt;

        if (armed && age >= 2.95 && cool <= 0) {
          cool = 0.3;
          bu.push({ lane: me, d: 1 });
          ctx.sfx("pop");
        }
        for (const b of bu) b.d -= dt * 1.5;
        retain(bu, inTube);
        for (const e of en) {
          if (e.dead) {
            e.dead += dt;
            continue;
          }
          if (e.delay > 0) {
            e.delay -= dt;
            continue;
          }
          e.d += e.spd * dt;
        }
        for (const b of bu)
          for (const e of en) {
            if (e.dead || e.delay > 0 || e.lane !== b.lane || Math.abs(e.d - b.d) > 0.09) continue;
            b.d = -1;
            e.dead = 0.001;
            const p = at(e.lane, e.d),
              ok = e.w.id === rd.target.id;
            ctx.answer(ok, p.x, p.y);
            if (ok) {
              clear(1.05);
              return;
            }
            break;
          }
        retain(bu, inTube);
        const t = target();
        if (t && t.d >= 1 && inv <= 0) {
          inv = 1.2;
          const p = at(t.lane, 1);
          ctx.hurt(p.x, p.y);
          clear(0.7);
          return;
        }
        for (const e of en) if (!e.dead && e.delay <= 0 && e.d >= 1 && e !== t) e.dead = 0.001;
        if (wait <= 0 && !ctx.over && !target() && en.some((e) => !e.dead)) clear(0.5);
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "night", ctx.t);
        g.strokeStyle = "rgba(120,220,255,.5)";
        g.lineWidth = 3;
        g.shadowColor = "#5cf0ff";
        g.shadowBlur = 8;
        for (let l = 0; l <= N; l++) {
          const a = (l / N) * 6.283 - 1.5708,
            p0 = { x: CX + Math.cos(a) * R0, y: CY + Math.sin(a) * R0 * 0.82 },
            p1 = { x: CX + Math.cos(a) * R1, y: CY + Math.sin(a) * R1 * 0.82 };
          g.beginPath();
          g.moveTo(p0.x, p0.y);
          g.lineTo(p1.x, p1.y);
          g.stroke();
        }
        for (const r of [R0, R1]) {
          g.beginPath();
          g.ellipse(CX, CY, r, r * 0.82, 0, 0, 6.283);
          g.stroke();
        }
        g.shadowBlur = 0;
        g.fillStyle = "rgba(255,225,90,.28)";
        g.beginPath();
        const a0 = ang(me) - 0.39,
          a1 = ang(me) + 0.39;
        g.moveTo(CX + Math.cos(a0) * R1, CY + Math.sin(a0) * R1 * 0.82);
        g.lineTo(CX + Math.cos(a1) * R1, CY + Math.sin(a1) * R1 * 0.82);
        g.lineTo(CX + Math.cos(a1) * (R1 + 40), CY + Math.sin(a1) * (R1 + 40) * 0.82);
        g.lineTo(CX + Math.cos(a0) * (R1 + 40), CY + Math.sin(a0) * (R1 + 40) * 0.82);
        g.fill();
        for (const e of en) {
          if (e.dead > 0.5 || e.delay > 0) continue;
          const p = at(e.lane, e.d),
            s = 0.55 + e.d * 0.75,
            a = e.dead > 0 ? 1 - e.dead * 2 : 1;
          g.save();
          g.globalAlpha = a;
          g.translate(p.x, p.y);
          g.scale(s, s);
          g.fillStyle = "#ff6bd6";
          g.shadowColor = "#ff6bd6";
          g.shadowBlur = 14;
          g.beginPath();
          g.moveTo(0, -56);
          g.lineTo(60, 0);
          g.lineTo(0, 56);
          g.lineTo(-60, 0);
          g.closePath();
          g.fill();
          g.restore();
          ctx.item(g, e.w, rd.mode, p.x, p.y, 62 * s, {
            hl: ctx.hintOn && e.w.id === rd.target.id ? 1 : 0,
            alpha: a,
          });
        }
        g.fillStyle = "#ffe27a";
        for (const b of bu) {
          const p = at(b.lane, b.d);
          g.beginPath();
          g.arc(p.x, p.y, 8, 0, 6.283);
          g.fill();
        }
        if (inv <= 0 || Math.floor(ctx.t * 14) % 2) {
          const p = at(me, 1.04);
          g.save();
          g.translate(p.x, p.y);
          g.rotate(ang(me) + 1.5708 + Math.PI);
          g.fillStyle = "#ffd84a";
          g.beginPath();
          g.moveTo(0, -34);
          g.lineTo(32, 20);
          g.lineTo(0, 6);
          g.lineTo(-32, 20);
          g.closePath();
          g.fill();
          g.restore();
        }
        line(g, 210, 975, 210 + 300 * Math.min(age / 2.95, 1), 975, "#7bf6de", 8);
      },
      down(p) {
        armed = true;
        const a = Math.atan2((p.y - CY) / 0.82, p.x - CX) + 1.5708;
        me = ((Math.floor((((a + 6.283 * 2) % 6.283) / 6.283) * N) % N) + N) % N;
      },
      move(p) {
        if (ctx.ptr.down) {
          const a = Math.atan2((p.y - CY) / 0.82, p.x - CX) + 1.5708;
          me = ((Math.floor((((a + 6.283 * 2) % 6.283) / 6.283) * N) % N) + N) % N;
        }
      },
      dir(d) {
        armed = true;
        cool = 0.24;
        if (d === "left") me = (me + N - 1) % N;
        if (d === "right") me = (me + 1) % N;
      },
      hint() {
        ctx.sfx("tick");
      },
      dbg: () => ({ me, en, age }),
      solve() {
        const t = target();
        if (!t || t.delay > 0 || wait > 0) return undefined;
        if (age > 0.9) this.down?.(at(t.lane, 0.65));
      },
    };
  },
};

/* CENTIPEDE ─ a chain of words winds down through mushrooms ------------------------------------ */
export const ciempies: GameDef = {
  id: "ciempies",
  mechanic: "centipede",
  name: { es: "El Ciempiés de Palabras", en: "Word Centipede" },
  icon: "🐛",
  howto: {
    es: "Arrastra la nave y dispara al segmento correcto del ciempiés.",
    en: "Drag the ship to shoot the matching segment.",
  },
  goal: 8,
  theme: "meadow",
  make(ctx) {
    const COLS = 8,
      CW = 87,
      GY = 250,
      ROW = 62,
      ROWS = 11;
    type Seg = { w: Word; col: number; row: number; dir: number; dead: number; sub: number };
    let keyboard = false,
      age = 0,
      armed = false;
    let rd!: Round,
      seg: Seg[] = [],
      mush = new Map<number, number>(),
      x = 360,
      cool = 0,
      wait = 0,
      inv = 0,
      bu: Array<{ x: number; y: number }> = [],
      tick = 0;
    const onScreen = (b: { y: number }) => b.y > GY - 30;
    const key = (c: number, r: number) => r * 100 + c;
    const px = (c: number) => 12 + c * CW + CW / 2,
      py = (r: number) => GY + r * ROW + ROW / 2;
    const target = () => seg.find((s) => !s.dead && s.w.id === rd.target.id);
    const spawn = () => {
      rd = ctx.round(4);
      age = 0;
      armed = false;
      bu.length = 0;
      mush = new Map();
      tick = 0;
      for (let k = 0; k < 6 + (ctx.goal - 8); k++)
        mush.set(key(Math.floor(Math.random() * COLS), 1 + Math.floor(Math.random() * (ROWS - 4))), 2);
      seg = rd.options.map((w, i) => ({ w, col: 3 - i, row: 0, dir: 1, dead: 0, sub: 0 }));
    };
    const clear = (t: number) => {
      seg.forEach((s) => {
        if (!s.dead) s.dead = 0.001;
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
          wait -= dt;
          if (wait <= 0) spawn();
          return;
        }
        inv = Math.max(0, inv - dt);
        cool -= dt;
        const hx = (ctx.held("right") ? 1 : 0) - (ctx.held("left") ? 1 : 0);
        x = clamp(
          hx ? x + hx * 760 * dt : x + clamp((keyboard ? x : ctx.ptr.x) - x, -1700 * dt, 1700 * dt),
          40,
          680,
        );
        if (armed && age >= 2.95 && !hx && tick >= 0.32 && tick < 0.51 && cool <= 0) {
          cool = 0.3;
          bu.push({ x, y: 930 });
          ctx.sfx("pop");
        }
        for (const b of bu) b.y -= 2450 * dt;
        tick += dt * 1.05;
        if (tick >= 1) {
          tick = 0;
          // Keep the train together on a bend so a second label never
          // shields the selected segment in the same firing lane.
          const bend = seg.some(
            (s) => !s.dead && (s.col + s.dir < 0 || s.col + s.dir >= COLS || mush.has(key(s.col + s.dir, s.row))),
          );
          for (const s of seg)
            if (!s.dead) {
              if (bend) {
                s.row++;
                s.dir = -s.dir;
                mush.delete(key(s.col, s.row));
              } else s.col += s.dir;
            }
        }
        for (const s of seg) if (s.dead) s.dead += dt;
        for (const b of bu) {
          const c = Math.floor((b.x - 12) / CW),
            r = Math.floor((b.y - GY) / ROW);
          const m = mush.get(key(c, r));
          if (m && b.y < py(r) + 28) {
            b.y = -999;
            if (m <= 1) mush.delete(key(c, r));
            else mush.set(key(c, r), m - 1);
            continue;
          }
          for (const s of seg)
            if (!s.dead && Math.abs(b.x - px(s.col)) < 40 && Math.abs(b.y - py(s.row)) < 40) {
              b.y = -999;
              s.dead = 0.001;
              const ok = s.w.id === rd.target.id;
              ctx.answer(ok, px(s.col), py(s.row));
              if (ok) {
                clear(1.05);
                return;
              }
              break;
            }
        }
        retain(bu, onScreen);
        const t = target();
        if (t && t.row >= ROWS - 1) {
          ctx.hurt(px(t.col), py(ROWS - 1));
          clear(0.7);
          return;
        }
        if (inv <= 0)
          for (const s of seg)
            if (!s.dead && s.row >= ROWS - 1 && Math.abs(px(s.col) - x) < 52) {
              inv = 1.4;
              ctx.hurt(x, 930);
              s.dead = 0.001;
              if (s === t) clear(0.7);
              break;
            }
        if (wait <= 0 && !ctx.over && !target() && seg.some((s) => !s.dead)) clear(0.5);
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "meadow", ctx.t);
        for (const [k, hp] of mush) {
          const r = Math.floor(k / 100),
            c = k % 100;
          g.fillStyle = hp > 1 ? "#d8433a" : "#9a2c26";
          g.beginPath();
          g.ellipse(px(c), py(r) - 4, 26, 22, 0, Math.PI, 0);
          g.fill();
          g.fillStyle = "#f3ead8";
          g.fillRect(px(c) - 8, py(r) - 4, 16, 22);
          g.fillStyle = "rgba(255,255,255,.8)";
          g.beginPath();
          g.arc(px(c) - 9, py(r) - 14, 4, 0, 6.283);
          g.arc(px(c) + 8, py(r) - 10, 3, 0, 6.283);
          g.fill();
        }
        for (const s of seg) {
          if (s.dead > 0.5) continue;
          const a = s.dead > 0 ? 1 - s.dead * 2 : 1;
          g.save();
          g.globalAlpha = a;
          g.fillStyle = "#58c94b";
          g.strokeStyle = "#2b7a2b";
          g.lineWidth = 4;
          g.beginPath();
          g.arc(px(s.col), py(s.row), 36, 0, 6.283);
          g.fill();
          g.stroke();
          g.restore();
          ctx.item(g, s.w, rd.mode, px(s.col), py(s.row), rd.mode === "w2p" ? 65 : 37, {
            hl: ctx.hintOn && s.w.id === rd.target.id ? 1 : 0,
            alpha: a,
          });
        }
        g.fillStyle = "#ffe27a";
        for (const b of bu) g.fillRect(b.x - 4, b.y - 14, 8, 28);
        if (inv <= 0 || Math.floor(ctx.t * 14) % 2) {
          g.save();
          g.translate(x, 930);
          g.fillStyle = "#e8eefc";
          g.beginPath();
          g.moveTo(0, -42);
          g.lineTo(32, 24);
          g.lineTo(0, 10);
          g.lineTo(-32, 24);
          g.closePath();
          g.fill();
          g.restore();
        }
        line(g, 210, 975, 210 + 300 * Math.min(age / 2.95, 1), 975, "#7bf6de", 8);
      },
      hint() {
        ctx.sfx("tick");
      },
      dir() {
        armed = keyboard = true;
      },
      down() {
        armed = true;
        keyboard = false;
      },
      move() {
        armed = true;
        keyboard = false;
      },
      dbg: () => ({ seg, tick, x, age }),
      solve() {
        const t = target();
        return t && wait <= 0 ? { x: px(t.col), y: 800 } : undefined;
      },
    };
  },
};
void rand;

const flying = (b: { life: number }) => b.life > 0;

const inTube = (b: { d: number }) => b.d > 0;
