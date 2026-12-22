// CONTRACT fixed: [vuelo: glider, gravity and wall, instructions]   swappable: [three passage labels in each wall]
// CONTRACT fixed: [ahorcado: alphabet controls, plank and flood, name and instructions]   swappable: [the hidden engine word and three engine-supplied word guesses]
// CONTRACT fixed: [carrera: track, runner, rival and race clock, instructions]   swappable: [four word choices per race round]
import { backdrop, card, clamp, emoji, lin, person, pilgrimLook, rr, shuffle, txt } from "../draw";
import type { GameDef, Round } from "../engine";
import { S } from "../store";
import type { RoundWord as Word } from "./kit";

const look = () => pilgrimLook(S().gender, S().skin, S().stage, (S().gear ?? {}) as Record<string, number>);

/* 26 ─ VUELO: Flappy-style flight through the gap that holds your word ───── */
export const vuelo: GameDef = {
  id: "vuelo", mechanic: "flappy", name: { es: "Vuelo del Ángel", en: "Angel Flight" }, icon: "🕊️",
  howto: { es: "Toca para aletear. Vuela por el hueco con la palabra correcta.", en: "Tap to flap. Fly through the gap with the right word." },
  goal: 8, theme: "sunset",
  make(ctx) {
    const PX = 190, GH = 170;
    const lanes = [330, 560, 790];
    let y = 560, vy = 0, rd!: Round, wx = 0, wait = 0.8, flash = 0, started = false;
    const newWall = () => { rd = ctx.round(3); wx = 860; };
    const flap = () => { if (ctx.over) return; started = true; vy = -640; ctx.sfx("jump"); };
    newWall();
    return {
      update(dt) {
        if (ctx.over) return;
        if (wait > 0) { wait -= dt; return; }
        if (!started) return;
        vy += 1900 * dt; y += vy * dt;
        if (y < 215) { y = 215; vy = 0; }
        if (y > 960) { y = 960; vy = -300; }
        const before = wx;
        wx -= 230 * ctx.speed * dt;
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
        if (flash <= 0 || Math.floor(ctx.t * 14) % 2) { emoji(g, "🕊️", 0, 0, 92); }
        g.restore();
        if (!started && wait <= 0) txt(g, "Toca para volar", 360, 330, { size: 36, color: "#fff", stroke: "rgba(60,30,90,.7)", sw: 8 });
      },
      down() { flap(); },
      act: flap,
      dir(d) { if (d === "up") flap(); },
      solve() {
        if (wait > 0) return;
        const k = rd.options.findIndex((w) => w.id === rd.target.id);
        if (!started) { flap(); return; }
        if (y > lanes[k] + 28 && vy > -120) flap();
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

export const ahorcado: GameDef = {
  id: "ahorcado", mechanic: "hangman", name: { es: "El Ahorcado Amable", en: "Friendly Hangman" }, icon: "🔤",
  howto: { es: "Adivina la palabra letra por letra. Cinco errores y el peregrino se moja.", en: "Guess the letters to uncover the word. Pick the matching word before the plank sinks." },
  goal: 8, theme: "water", dpad: true,
  make(ctx) {
    const fold = (s: string) => s.normalize("NFC").toLowerCase().replace(/ñ/g, "\u0001").normalize("NFD").replace(/\p{M}/gu, "").replace(/\u0001/g, "ñ");
    const alphabet = Array.from("abcdefghijklmnñopqrstuvwxyz");
    const CW = 66, CH = 66, X = 32, Y = 640;
    const letter = /\p{L}/u;
    let round = ctx.round(3, { speak: false });
    let chars = Array.from(round.target.es.normalize("NFC"));
    let used = new Set<string>(), miss = 0, wait = 0, streak = 0, focus = -1;
    let showed = false, flood = false;
    const homes = [135, 360, 585];
    const at = (i: number) => ({ x: X + (i % 9) * (CW + 8) + CW / 2, y: Y + Math.floor(i / 9) * (CH + 8) + CH / 2 });
    const reset = () => {
      round = ctx.round(3, { speak: false });
      chars = Array.from(round.target.es.normalize("NFC"));
      used = new Set(); miss = 0; showed = false; flood = false; focus = -1;
      ctx.setPrompt({ say: round.target.es, emoji: round.target.emoji, sub: round.target.emoji ? undefined : round.target.en });
    };
    ctx.setPrompt({ say: round.target.es, emoji: round.target.emoji, sub: round.target.emoji ? undefined : round.target.en });
    const unlocked = () => chars.every(ch => !letter.test(ch) || used.has(fold(ch)));
    const splash = (big: boolean) => {
      flood = true;
      ctx.sfx(big ? "bad" : "tick");
      ctx.fx.burst(360, 536, "#72daff", big ? 57 : 25);
      ctx.fx.burst(360, 537, "#dcf4ff", big ? 35 : 13);
    };
    const guess = (i: number) => {
      const ch = alphabet[i];
      if (ctx.over || wait > 0 || showed || !ch || used.has(ch)) return;
      used.add(ch);
      if (chars.some(c => fold(c) === ch)) {
        ctx.sfx("flip");
      } else {
        miss++;
        splash(miss === 5);
        if (miss === 5) {
          streak = 0;
          ctx.hurt(360, 538);
          wait = 1;
        }
      }
    };
    const submit = (i: number) => {
      const chosen = round.options[i];
      if (ctx.over || wait > 0 || !unlocked() || !chosen) return;
      const correct = chosen.id === round.target.id;
      ctx.say(chosen.es);
      ctx.answer(correct, homes[i], 746, round.target);
      showed = true; wait = .94;
      if (!correct) { streak = 0; splash(true); return; }
      streak++;
      ctx.sfx("jump"); ctx.sfx("pop");
      ctx.fx.burst(homes[i], 746, "#ffefae", 42);
      ctx.fx.burst(360, 532, "#8dfff0", 32);
      if ([3, 5, 10].includes(streak)) { ctx.sfx("win"); ctx.fx.confetti(ctx.W); }
    };
    return {
      update(dt) {
        if (wait > 0) {
          wait = Math.max(0, wait - dt * ctx.speed);
          if (wait === 0 && !ctx.over) reset();
        }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "water", ctx.t);
        card(g, 155, 211, 410, 179, { fill: "#fff", fill2: "#dcecff", r: 30 });
        ctx.item(g, round.target, round.target.emoji ? "w2p" : "w2e", 360, 301, 126);
        const sink = miss * 11;
        g.fillStyle = "#8a5a2b"; rr(g, 120, 433 + sink, 480, 26, 10); g.fill();
        person(g, 360, 433 + sink, 0.5, look(), ctx.t);
        g.fillStyle = flood ? "#3788b4a0" : "#359ed472"; g.fillRect(0, 520 + Math.max(0, 4 - miss) * 13, 720, 92);
        const cols = Math.min(12, chars.length);
        const step = Math.min(64, 610 / Math.max(1, cols));
        for (const [i, ch] of chars.entries()) {
          const count = Math.min(cols, chars.length - Math.floor(i / cols) * cols);
          const x = 360 + (i % cols - (count - 1) / 2) * step, y = 492 + Math.floor(i / cols) * 56;
          const visible = showed || used.has(fold(ch)) || !letter.test(ch);
          card(g, x - step * .44, y - 24, step * .88, 48, { fill: visible ? "#c6f2d5" : "#fff", fill2: "#bed0e7", r: 10, shadow: 2 });
          if (visible) txt(g, ch, x, y, { size: step * .63, color: "#254754" });
        }
        if (unlocked() || showed) {
          for (const [i, word] of round.options.entries()) {
            const x = homes[i];
            card(g, x - 96, 679, 192, 135, { fill: "#467da0", fill2: "#294461", r: 18, glow: focus === i ? "#ffdb95" : undefined });
            ctx.item(g, word, "p2w", x, 746, 78, { hl: ctx.hintOn && word.id === round.target.id ? 1 : 0 });
          }
        } else for (const [i, ch] of alphabet.entries()) {
          const {x,y}=at(i);
          card(g, x - CW / 2, y - CH / 2, CW, CH, { fill: used.has(ch) ? "#a8b9cb" : "#ffffff", fill2: "#c0d9ef", r: 15, glow: i === focus ? "#ffdb96" : undefined });
          txt(g, ch, x, y, { size: 35, color: "#272d47" });
        }
      },
      down(p) {
        if (unlocked() && p.y >= 679 && p.y <= 814) submit(homes.findIndex(x => Math.abs(p.x - x) < 97));
        else {
          const i = alphabet.findIndex((_, k) => { const {x,y}=at(k);return Math.abs(p.x-x)<CW/2&&Math.abs(p.y-y)<CH/2; });
          if (i >= 0 && !unlocked()) guess(i);
        }
      },
      dir(d) {
        const n = unlocked() ? round.options.length : alphabet.length;
        const vertical = unlocked() ? 1 : 9;
        const shift = d === "left" ? -1 : d === "right" ? 1 : d === "up" ? -vertical : vertical;
        focus = focus < 0 ? 0 : (focus + shift + n) % n;
      },
      act() { if (unlocked()) submit(focus); else guess(focus); },
      hint() {
        if (unlocked()) focus = round.options.findIndex(w => w.id === round.target.id);
        else focus = alphabet.findIndex(ch => !used.has(ch) && chars.some(c => fold(c) === ch));
      },
      solve() {
        if (wait) return;
        if (unlocked()) return { x: homes[round.options.findIndex(w => w.id === round.target.id)], y: 746 };
        const i = alphabet.findIndex(ch => !used.has(ch) && chars.some(c => fold(c) === ch));
        if (i >= 0) return at(i);
      },
    };
  },
};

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
