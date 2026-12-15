import {game,oval,slab,runner,ring,line} from "./field";
import { backdrop, card, clamp, emoji, lin, person, pilgrimLook, rr, shuffle, txt } from "../draw";
import type { GameDef, Round } from "../engine";
import { S } from "../store";
import type { Word } from "../words";

const look = () => pilgrimLook(S().gender, S().skin, S().stage, (S().gear ?? {}) as Record<string, number>);

/* 26 ─ VUELO: Flappy-style flight through the gap that holds your word ───── */
export const vuelo: GameDef = {
  id: "vuelo", mechanic: "flappy", name: { es: "Vuelo del Ángel", en: "Angel Flight" }, icon: "🕊️",
  howto: { es: "Toca para aletear. Vuela por el hueco con la palabra correcta.", en: "Tap to flap. Fly through the gap with the right word." },
  goal: 9, theme: "sunset",
  make(ctx) {
    const PX = 190, GH = 208 - Math.min(22, (ctx.goal-9)*2.5);
    const lanes = [330, 560, 790];
    let y = 560, vy = 0, rd!: Round, wx = 0, wait = 0.8, flash = 0, started = false;
    const newWall = () => { rd = ctx.round(3); wx = 860; };
    const flap = () => { if (ctx.over) return; started = true; vy = -485; ctx.sfx("jump"); };
    newWall();
    return {
      update(dt) {
        if (ctx.over) return; dt *= ctx.speed;
        if (wait > 0) { wait -= dt; return; }
        if (!started) return;
        vy += 1450 * dt; y += vy * dt;
        if (y < 215) { y = 215; vy = 0; }
        if (y > 960) { y = 960; vy = -300; }
        const before = wx;
        wx -= 184 * dt;
        flash = Math.max(0, flash - dt);
        if (before >= PX && wx < PX) {
          const k = lanes.findIndex((c) => Math.abs(y - c) < GH / 2 - 18);
          if (k < 0) { ctx.hurt(PX, y); y = 560; vy = 0; flash = 0.5; wx = 860; }
          else { ctx.answer(rd.options[k].id === rd.target.id, PX + 60, lanes[k]); if (!ctx.over) { wx = 860 + 120; wait = 0.2; newWall(); } }
        }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "sunset", ctx.t);
        // wall with three gaps
        const x0 = wx - 46;
        for (let k = -1; k < 3; k++) {
          const top = k < 0 ? 170 : lanes[k] + GH / 2, bot = k + 1 < 3 ? lanes[k + 1] - GH / 2 : 1000;
          if (bot <= top) continue;
          g.fillStyle = lin(g, x0, 0, x0 + 92, 0, [[0, "#9a7bd6"], [0.5, "#c9b2f5"], [1, "#7e5fc0"]]);
          rr(g, x0, top, 92, bot - top, 14); g.fill();
        }
        rd.options.forEach((w, k) => {
          ctx.item(g, w, rd.mode, wx, lanes[k], 70, { hl: ctx.hintOn && w.id === rd.target.id ? 1 : 0 });
        });
        const tilt = clamp(vy / 900, -0.5, 0.6);
        g.save(); g.translate(PX, y); g.rotate(tilt);
        if (flash <= 0 || Math.floor(ctx.t * 14) % 2) { oval(g,0,0,41,23,"#fff6d6");oval(g,29,-14,20,20,"white");
          line(g,44,-11,62,-6,"#ffac51",10);oval(g,33,-18,4,5,"#233451");
          g.rotate(.7*Math.sin(ctx.t*17*ctx.speed));oval(g,-26,-9,36,14,"#99c6ff");oval(g,-32,-14,28,8,"white"); }
        g.restore();
        if (!started && wait <= 0) txt(g, "Toca para volar", 360, 330, { size: 36, color: "#fff", stroke: "rgba(60,30,90,.7)", sw: 8 });
      },
      down() { flap(); },
      act: flap,
      dir(d) { if (d === "up") flap(); },
      hint(){ctx.sfx("flip");},dbg:()=>({wx,y,vy,lanes}),
      solve() {
        if (wait > 0) return;
        const k = rd.options.findIndex((w) => w.id === rd.target.id);
        if (!started) { flap(); return; }
        if (y + Math.max(vy,0)*.075 > lanes[k]+24 && vy > -120) flap();
      },
    };
  },
};

/* 27 ─ RULETA: stop the wheel on the sector with your word ──────────────── */
export const ruleta: GameDef = {
  id: "ruleta", mechanic: "wheel-timing", name: { es: "La Ruleta", en: "The Wheel" }, icon: "🎡",
  howto: { es: "Toca para parar la ruleta. Que la flecha señale la palabra correcta.", en: "Tap to stop the wheel. Make the arrow point at the right word." },
  goal: 6, theme: "night",
  make(ctx) {
    const CX = 360, CY = 590, R = 270;
    let rd!: Round, ang = 0, spin = 3.1, state: "spin" | "stop" | "wait" = "spin", wait = 0, hit = -1;
    const N = 5, cols = ["#ff6b6b", "#ffd93d", "#4ecdc4", "#74b9ff", "#a29bfe"];
    const spawn = () => { rd = ctx.round(N); state = "spin"; spin = (2.6 + Math.random() * 0.8) * ctx.speed; hit = -1; };
    spawn();
    const sector = () => { const a = (((-Math.PI / 2 - ang) % 6.2832) + 6.2832) % 6.2832; return Math.floor(a / (6.2832 / N)); };
    return {
      update(dt) {
        if (ctx.over) return;
        if (state === "spin") ang += spin * dt;
        else if (state === "stop") {
          spin = Math.max(0, spin - 7 * dt); ang += spin * dt;
          if (spin < 0.05) { state = "wait"; wait = 1; hit = sector(); ctx.answer(rd.options[hit].id === rd.target.id, CX, CY - R - 20); }
        } else if (state === "wait") { wait -= dt; if (wait <= 0 && !ctx.over) spawn(); }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "night", ctx.t);
        g.save(); g.translate(CX, CY); g.rotate(ang);
        const seg = 6.2832 / N;
        for (let i = 0; i < N; i++) {
          g.fillStyle = cols[i]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, i * seg, (i + 1) * seg); g.closePath(); g.fill();
          g.strokeStyle = "#fff"; g.lineWidth = 5; g.stroke();
        }
        g.restore();
        rd.options.forEach((w, i) => {
          const a = ang + (i + 0.5) * seg, x = CX + Math.cos(a) * R * 0.62, y = CY + Math.sin(a) * R * 0.62;
          ctx.item(g, w, rd.mode, x, y, 66, { hl: ctx.hintOn && w.id === rd.target.id ? 1 : 0 });
        });
        g.fillStyle = "#fff"; g.beginPath(); g.arc(CX, CY, 34, 0, 6.283); g.fill();
        g.fillStyle = "#ff4757"; g.beginPath(); g.moveTo(CX - 26, CY - R - 34); g.lineTo(CX + 26, CY - R - 34); g.lineTo(CX, CY - R + 24); g.closePath(); g.fill();
        g.strokeStyle = "#fff"; g.lineWidth = 5; g.stroke();
        if (state === "spin") txt(g, "¡Toca para parar!", 360, 940, { size: 34, color: "#fff", stroke: "rgba(20,20,60,.8)", sw: 8 });
      },
      down() { if (state === "spin" && !ctx.over) state = "stop"; },
      act() { if (state === "spin" && !ctx.over) state = "stop"; },
      solve() {
        if (state !== "spin") return;
        const k = rd.options.findIndex((w) => w.id === rd.target.id);
        const mid = (k + 0.5) * (6.2832 / N), want = (((-Math.PI / 2 - mid - spin * 0.55 * 0.5) % 6.2832) + 6.2832) % 6.2832; // aim a little ahead: the wheel keeps sliding while it brakes
        if (Math.abs((((ang - want + 3.1416) % 6.2832) + 6.2832) % 6.2832 - 3.1416) < 0.1) return { x: 360, y: 700 };
      },
    };
  },
};

/* 28 ─ AHORCADO: guess the letters of the word (the fall is a gentle splash) ── */
export const ahorcado = game(
  "ahorcado",
  "hangman",
  "El Ahorcado Amable",
  "Gentle Hangman",
  "🔤",
  "Elige la imagen. Descubre las letras antes de caer al agua.",
  "Choose a picture. Uncover letters before falling into the water.",
  "water",
  3,
  (f, c) => {
    let word = "",
      revealed: string[] = [],
      letters: string[] = [],
      miss = 0,
      cursor = 0,
      matching = true;
    const font = { size: 43, color: "#1f3453" };
    function rack() {
      const choices = new Set<string>();
      for (let j = 0; j < word.length && choices.size < 4; j++) if (!revealed[j]) choices.add(word[j]);
      for (const ch of shuffle("ABCDEFGHIJKLMNÑOPQRSTUVWXYZ".split("")))
        if (choices.size < 10 && !word.includes(ch)) choices.add(ch);
      letters = shuffle([...choices]);
      cursor = 0;
    }
    function choose(i: number) {
      if (i < 0) return;
      if (matching) {
        if (i !== f.correct || !word) {
          f.answer(i);
          return;
        }
        matching = false;
        cursor = 0;
        c.say(f.rd.target.es);
        return;
      }
      const ch = letters[i];
      if (!ch) return;
      if (!word.includes(ch)) {
        c.sfx("bad");
        c.fx.burst(360, 532, "#aaeaff", 7);
        if (++miss === 5) f.answer((f.correct + 1) % f.spots.length);
      } else {
        c.sfx("tick");
        for (let j = 0; j < word.length; j++) if (word[j] === ch) revealed[j] = ch;
        if (revealed.join("") === word) {
          f.answer(f.correct);
          return;
        }
      }
      rack();
    }
    return {
      reset() {
        word = f.rd.target.es.toUpperCase().replace(/[^A-ZÑÁÉÍÓÚÜ]/g, "");
        revealed = new Array(word.length).fill("");
        miss = 0;
        matching = !word || f.rd.mode === "w2p" || f.rd.mode === "w2e";
        for (let i = 0; i < f.spots.length; i++) f.at(i, 125 + 235 * i, 761);
        rack();
      },
      step() {},
      tap(p) {
        if (matching) choose(f.near(p, 115));
        else if (p.y >= 660 && p.y < 960) choose(Math.floor(p.x / 144) + 5 * Math.floor((p.y - 660) / 150));
      },
      key(d) {
        const n = matching ? f.spots.length : 10;
        cursor = (cursor + (d === "left" ? -1 : d === "right" ? 1 : 5) + n) % n;
        f.cursor = cursor;
        c.sfx("tick");
      },
      act() {
        choose(cursor);
      },
      paint(g) {
        const y = 395 + miss * 29;
        slab(g, 190, y, 340, 24, "#884529");
        runner(g, 360, y, f.age);
        for (let j = 0; j < 13; j++) oval(g, j * 60, 542 + Math.sin(j + f.age * 3) * 8, 52, 20, "#78daff");
        if (matching) {
          for (let i = 0; i < f.spots.length; i++) f.item(g, i, 94);
          return;
        }
        const w = Math.min(70, 650 / word.length);
        for (let i = 0; i < word.length; i++) {
          const x = 360 + w * (i - (word.length - 1) / 2);
          slab(g, x - w * 0.46, 567, w * 0.92, 76, "#fff6d6");
          font.size = w * 0.68;
          txt(g, revealed[i], x, 605, font);
        }
        for (let i = 0; i < letters.length; i++) {
          const x = 72 + (i % 5) * 144,
            y = 735 + Math.floor(i / 5) * 150;
          slab(g, x - 61, y - 61, 122, 122, c.hintOn && word.includes(letters[i]) ? "#ffce55" : "#f1faff");
          font.size = 52;
          txt(g, letters[i], x, y, font);
          if (i === cursor) ring(g, x, y, 65, "#164e75");
        }
      },
      auto(i) {
        choose(matching ? i : letters.findIndex((ch) => word.includes(ch)));
      },
      debug: () => ({ miss, revealed, letters }),
    };
  },
);

/* 29 ─ CARRERA: a quiz race — answer faster than the rival runs ──────────── */
export const carrera: GameDef = {
  id: "carrera", mechanic: "quiz-race", name: { es: "La Gran Carrera", en: "The Great Race" }, icon: "🏁",
  howto: { es: "Responde rápido. Cada respuesta buena te hace correr. ¡No dejes que el rival te alcance!", en: "Answer fast. Each right answer makes you run. Don't let the rival catch you!" },
  goal: 8, theme: "meadow",
  make(ctx) {
    let rd!: Round, rival = 0.06, wait = 0;
    const spawn = () => { rd = ctx.round(4); };
    spawn();
    const slots = (i: number) => ({ x: 40 + (i % 2) * 330, y: 560 + Math.floor(i / 2) * 215, w: 310, h: 190 });
    const pick = (i: number) => {
      if (ctx.over || wait > 0) return;
      const { x, y, w, h } = slots(i);
      ctx.answer(rd.options[i].id === rd.target.id, x + w / 2, y + h / 2);
      if (!ctx.over) { wait = 0.55; }
    };
    return {
      update(dt) {
        if (ctx.over) return;
        rival += (0.9 / (ctx.goal * 7.2)) * ctx.speed * dt; // the rival finishes in ≈ goal × 7 s
        if (rival >= 1) { rival = 0.55 * (ctx.progress / ctx.goal); ctx.hurt(600, 330); }
        if (wait > 0) { wait -= dt; if (wait <= 0) spawn(); }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "meadow", ctx.t);
        for (const [i, lane] of [270, 400].entries()) {
          g.fillStyle = i ? "#b9d97a" : "#cfe89a"; rr(g, 30, lane - 50, 660, 100, 20); g.fill();
          g.fillStyle = "#fff"; g.fillRect(650, lane - 50, 10, 100);
          for (let k = 0; k < 6; k++) { g.fillStyle = (k % 2) ? "#222" : "#fff"; g.fillRect(650 + (k % 2) * 5, lane - 50 + k * 17, 5, 17); }
        }
        const me = ctx.progress / ctx.goal;
        person(g, 90 + me * 520, 320, 0.62, look(), ctx.t, { walk: 1 });
        emoji(g, "🦊", 90 + rival * 520, 440, 70);
        txt(g, "Tú", 90 + me * 520, 232, { size: 22, color: "#2d5016" }); txt(g, "Rival", 90 + rival * 520, 358, { size: 22, color: "#7a4a1e" });
        rd.options.forEach((w, i) => {
          const s = slots(i);
          card(g, s.x, s.y, s.w, s.h, { fill: "#ffffff", fill2: "#e1ecff", r: 30, glow: ctx.hintOn && w.id === rd.target.id ? "#ffd93d" : undefined });
          ctx.item(g, w, rd.mode, s.x + s.w / 2, s.y + s.h / 2, 96);
        });
      },
      down(p) { for (let i = 0; i < 4; i++) { const s = slots(i); if (p.x >= s.x && p.x <= s.x + s.w && p.y >= s.y && p.y <= s.y + s.h) return pick(i); } },
      solve() {
        if (wait > 0) return;
        const i = rd.options.findIndex((w) => w.id === rd.target.id);
        const s = slots(i);
        return { x: s.x + s.w / 2, y: s.y + s.h / 2 };
      },
    };
  },
};
void shuffle; void ({} as Word);
