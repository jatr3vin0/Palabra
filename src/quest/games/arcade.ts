import { backdrop, card, clamp, emoji, lin, person, pilgrimLook, rr, shuffle, txt } from "../draw";
import type { GameDef, Round } from "../engine";
import { S } from "../store";
import type { Word } from "../words";

const look = () => pilgrimLook(S().gender, S().skin, S().stage, (S().gear ?? {}) as Record<string, number>);

/* 26 ─ VUELO: Flappy-style flight through the gap that holds your word ───── */
export const vuelo: GameDef = {
  id: "vuelo", mechanic: "flappy", name: { es: "Vuelo del Ángel", en: "Angel Flight" }, icon: "🕊️",
  howto: { es: "Toca para aletear. Vuela por el hueco con la palabra correcta.", en: "Tap to flap. Fly through the gap with the right word." },
  goal: 6, theme: "sunset",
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

/* 28 ─ AHORCADO: guess the letters of the word (the fall is a gentle splash) ── */
export const ahorcado: GameDef = {
  id: "ahorcado", mechanic: "hangman", name: { es: "El Ahorcado Amable", en: "Friendly Hangman" }, icon: "🔤",
  howto: { es: "Adivina la palabra letra por letra. Cinco errores y el peregrino se moja.", en: "Guess the word letter by letter. Five mistakes and the pilgrim gets wet." },
  goal: 5, theme: "water",
  make(ctx) {
    const strip = (s: string) => s.replace(/\u00f1/g, "\u0001").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\u0001/g, "\u00f1"); // accents fold away; ñ stays its own letter
    const keysRows = ["abcdefghi", "jklmnñopq", "rstuvwxyz"];
    const eligible = () => ctx.pool().filter((w) => !w.es.includes(" ") && w.es.length >= 3 && w.es.length <= 9 && /^[a-záéíóúñü]+$/i.test(w.es));
    let rd!: Round, word = "", got = new Set<string>(), used = new Set<string>(), miss = 0, wait = 0;
    const spawn = () => { rd = ctx.round(1, { mode: "p2w", from: eligible(), speak: false }); word = rd.target.es.toLowerCase(); got = new Set(); used = new Set(); miss = 0; };
    spawn();
    const KW = 70, KH = 78, KX = 21, KY = 690;
    const keyAt = (ch: string) => { const r = keysRows.findIndex((row) => row.includes(ch)); return { x: KX + keysRows[r].indexOf(ch) * (KW + 6), y: KY + r * (KH + 8), r }; };
    const guess = (ch: string) => {
      if (ctx.over || wait > 0 || used.has(ch)) return;
      used.add(ch); ctx.sfx("tick");
      const hits = [...word].filter((c) => strip(c) === ch);
      if (hits.length) { hits.forEach((c) => got.add(c)); if ([...word].every((c) => got.has(c))) { ctx.say(rd.target.es); ctx.answer(true, 360, 470); wait = 1.1; } }
      else if (++miss >= 5) { got = new Set([...word]); ctx.answer(false, 360, 470); wait = 1.6; }
    };
    return {
      update(dt) { if (wait > 0) { wait -= dt; if (wait <= 0 && !ctx.over) spawn(); } },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "water", ctx.t);
        card(g, 160, 205, 400, 190, { fill: "#ffffff", fill2: "#e8efff", r: 36 });
        if (rd.target.emoji) emoji(g, rd.target.emoji, 360, 300, 130); else txt(g, rd.target.en, 360, 300, { size: 44, color: "#b45309" });
        // the pilgrim on a plank over the water: every miss the plank sinks a little
        const sink = miss * 9;
        g.fillStyle = "#8a5a2b"; rr(g, 120, 430 + sink, 480, 26, 10); g.fill();
        person(g, 360, 430 + sink, 0.5, look(), ctx.t);
        g.fillStyle = "rgba(80,170,230,.55)"; g.fillRect(0, 470 + miss * 14, 720, 120);
        for (let i = 0; i < 5; i++) txt(g, i < 5 - miss ? "💙" : "💧", 190 + i * 85, 625, { size: 38 });
        const sw = 62, gap = 8, tot = word.length * (sw + gap) - gap;
        [...word].forEach((c, i) => {
          const x = 360 - tot / 2 + i * (sw + gap);
          const shown = got.has(c);
          card(g, x, 500 - 38, sw, 76, { fill: shown ? "#d6f5dc" : "#ffffff", fill2: shown ? "#8fdca0" : "#dbe5f7", r: 14, shadow: 3 });
          if (shown) txt(g, c.toUpperCase(), x + sw / 2, 502, { size: 48, color: miss >= 5 ? "#c0392b" : "#1f6b3a" });
        });
        for (const row of keysRows) for (const ch of row) {
          const { x, y } = keyAt(ch), usedK = used.has(ch), isHit = [...word].some((c) => strip(c) === ch);
          card(g, x, y, KW, KH, { fill: usedK ? (isHit ? "#bff0c8" : "#f3c4c4") : "#ffffff", fill2: usedK ? (isHit ? "#7fd18f" : "#e59a9a") : "#dfe7ff", r: 16, shadow: usedK ? 0 : 4, alpha: usedK ? 0.75 : 1, glow: ctx.hintOn && !used.has(ch) && [...word].some((c) => !got.has(c) && strip(c) === ch) ? "#ffd93d" : undefined });
          txt(g, ch.toUpperCase(), x + KW / 2, y + KH / 2 + 2, { size: 40, color: "#1f2a44" });
        }
      },
      down(p) { for (const row of keysRows) for (const ch of row) { const { x, y } = keyAt(ch); if (p.x >= x && p.x <= x + KW && p.y >= y && p.y <= y + KH) return guess(ch); } },
      solve() {
        if (wait > 0) return;
        const c = [...word].find((x) => !got.has(x));
        if (!c) return;
        const { x, y } = keyAt(strip(c));
        return { x: x + KW / 2, y: y + KH / 2 };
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
