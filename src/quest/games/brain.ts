import { game, oval, ring, runner, slab } from "./field";
import { T } from "../spoken";
import { backdrop, card, clamp, emoji, rr, shuffle, txt } from "../draw";
import type { GameDef, Round } from "../engine";
import { S } from "../store";
import { CATS, PHRASES, type Word } from "../words";
import { dist } from "./kit";

const glossOn = () => S().immersion < 2;

/* 12 ─ PAREJAS: flip cards and match each word with its picture ─────────── */
export const parejas: GameDef = {
  id: "parejas", mechanic: "memory-pairs", name: { es: "Parejas de la Memoria", en: "Memory Pairs" }, icon: "🃏",
  howto: { es: "Voltea dos cartas. Une cada palabra con su pareja.", en: "Flip two cards. Match each word with its picture or meaning." },
  goal: 6, theme: "sunset",
  make(ctx) {
    type Cd = { w: Word; pic: boolean; x: number; y: number; open: number; done: boolean; flash: number };
    const rd = ctx.round(6, { speak: false });
    ctx.setPrompt({ say: T.pairs, es: T.pairs, en: "Find the pairs" });
    ctx.say(T.pairs);
    const raw = shuffle(rd.options.flatMap((w) => [{ w, pic: false }, { w, pic: true }]));
    const cards: Cd[] = raw.map((c, i) => ({ ...c, x: 40 + (i % 3) * 215, y: 205 + Math.floor(i / 3) * 185, open: 0, done: false, flash: 0 }));
    let first: Cd | null = null, lock = 0, mism = 0;
    const W = 190, H = 165;
    const flip = (c: Cd) => {
      if (ctx.over || lock > 0 || c.done || c.open > 0.5 || c === first) return;
      c.open = 0.5;
      ctx.sfx("flip");
      ctx.say(c.w.es);
      if (!first) { first = c; return; }
      if (first.w.id === c.w.id) {
        const a = first; first = null;
        a.done = c.done = true;
        ctx.answer(true, c.x + W / 2, c.y + H / 2, c.w);
      } else {
        const a = first; first = null; lock = 1;
        window.setTimeout(() => { a.open = 0; c.open = 0; lock = 0; }, 900);
        if (++mism % 4 === 0) ctx.hurt(c.x + W / 2, c.y + H / 2);
      }
    };
    return {
      update(dt) {
        for (const c of cards) { c.flash = Math.max(0, c.flash - dt); if (c.open > 0 && c.open < 1) c.open = Math.min(1, c.open + dt * 7); }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "sunset", ctx.t);
        for (const c of cards) {
          const up = c.done || c.open > 0.5 || c.flash > 0;
          g.save();
          g.translate(c.x + W / 2, c.y + H / 2);
          const k = c.done ? 1 : c.open > 0 && c.open < 1 ? Math.abs(Math.cos(c.open * Math.PI)) : 1;
          g.scale(Math.max(0.05, k), 1);
          if (up) {
            card(g, -W / 2, -H / 2, W, H, { fill: "#ffffff", fill2: c.done ? "#c8f3d2" : "#e6efff", r: 24, glow: c.flash > 0 ? "#ffd93d" : undefined });
            if (c.pic && c.w.emoji) emoji(g, c.w.emoji, 0, 0, 92);
            else { const label = c.pic ? c.w.en : c.w.es; g.font = "800 40px sans-serif"; const fs = Math.min(42, (W - 30) / Math.max(1, g.measureText(label).width) * 40); txt(g, label, 0, 2, { size: fs, color: c.pic ? "#b45309" : "#1f2a44" }); }
          } else {
            card(g, -W / 2, -H / 2, W, H, { fill: "#8f7cff", fill2: "#5a45d6", r: 24 });
            txt(g, "?", 0, 4, { size: 76, color: "rgba(255,255,255,.85)" });
          }
          g.restore();
        }
      },
      down(p) { for (const c of cards) if (p.x > c.x && p.x < c.x + W && p.y > c.y && p.y < c.y + H) return flip(c); },
      hint() {
        const c = cards.find((x) => !x.done && x.open === 0);
        if (!c) return;
        cards.filter((x) => x.w.id === c.w.id).forEach((x) => (x.flash = 1.4));
      },
      solve() {
        if (lock > 0) return;
        if (first) { const m = cards.find((x) => x !== first && x.w.id === first!.w.id && !x.done); if (m) flip(m); return; }
        const c = cards.find((x) => !x.done && x.open === 0);
        if (c) flip(c);
      },
    };
  },
};

/* 13 ─ CONECTA: drag a line from each word to its picture ──────────────── */
export const conecta: GameDef = {
  id: "conecta", mechanic: "drag-match", name: { es: "Conecta y Aprende", en: "Connect & Learn" }, icon: "🔗",
  howto: { es: "Arrastra cada palabra hasta su dibujo.", en: "Drag each word to its picture." },
  goal: 8, theme: "meadow",
  make(ctx) {
    type Row = { w: Word; y: number; py: number; done: boolean };
    let rows: Row[] = [], drag = -1, dp = { x: 0, y: 0 }, hintI = -1;
    const LX = 150, RX = 570;
    const spawn = () => {
      const rd = ctx.round(4, { speak: false });
      ctx.setPrompt({ say: T.match, es: T.match, en: "Match each word with its pair" });
      const pys = shuffle([0, 1, 2, 3]);
      rows = rd.options.map((w, i) => ({ w, y: 300 + i * 165, py: 300 + pys[i] * 165, done: false }));
      hintI = -1;
    };
    spawn();
    const pairs = (i: number, j: number) => rows[i].w.id === rows.find((r) => r.py === rows[j].py)?.w.id;
    const attempt = (i: number, p: { x: number; y: number }) => {
      const tj = rows.findIndex((r) => !r.done && dist(p.x, p.y, RX, r.py) < 80);
      if (tj < 0) return;
      const target = rows.find((r) => r.py === rows[tj].py)!;
      const ok = target.w.id === rows[i].w.id;
      ctx.answer(ok, RX, target.py, rows[i].w);
      if (ok) {
        rows[i].done = true; hintI = -1;
        if (rows.every((r) => r.done) && !ctx.over && ctx.progress + 0 < ctx.goal) window.setTimeout(() => !ctx.over && spawn(), 700);
      }
    };
    void pairs;
    return {
      update() {},
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "meadow", ctx.t);
        for (const r of rows) {
          // right picture (the thing at row's own py belongs to row whose word matches)
          ctx.item(g, r.w, r.w.emoji ? "w2p" : "w2e", RX, r.py, 96, { alpha: r.done ? 0.5 : 1 });
        }
        for (const [i, r] of rows.entries()) {
          if (r.done) {
            g.strokeStyle = "#2fa04a"; g.lineWidth = 8; g.lineCap = "round";
            g.beginPath(); g.moveTo(LX + 80, r.y); g.bezierCurveTo(300, r.y, 420, r.py, RX - 60, r.py); g.stroke();
          }
          const hl = (ctx.hintOn && hintI === i) ? 1 : 0;
          ctx.item(g, r.w, "p2w", LX, r.y, 94, { hl, alpha: r.done ? 0.55 : 1 });
          if (hl) { g.strokeStyle = "#ffd93d"; g.lineWidth = 6; g.beginPath(); g.moveTo(LX + 80, r.y); g.lineTo(RX - 60, r.py); g.stroke(); }
        }
        if (drag >= 0) {
          g.strokeStyle = "#ff8a3d"; g.lineWidth = 9; g.lineCap = "round";
          g.beginPath(); g.moveTo(LX + 80, rows[drag].y); g.lineTo(dp.x, dp.y); g.stroke();
          g.fillStyle = "#ff8a3d"; g.beginPath(); g.arc(dp.x, dp.y, 16, 0, 6.283); g.fill();
        }
      },
      down(p) {
        if (ctx.over) return;
        const i = rows.findIndex((r) => !r.done && Math.abs(p.x - LX) < 120 && Math.abs(p.y - r.y) < 52);
        if (i >= 0) { drag = i; dp = p; ctx.say(rows[i].w.es); ctx.sfx("pop"); }
      },
      move(p) { if (drag >= 0) dp = p; },
      up(p) { if (drag >= 0) { attempt(drag, p); drag = -1; } },
      hint() { hintI = rows.findIndex((r) => !r.done); },
      solve() {
        const i = rows.findIndex((r) => !r.done);
        if (i < 0) return;
        return { x: LX, y: rows[i].y, to: { x: RX, y: rows[i].py } };
      },
    };
  },
};

/* 14 ─ DELETREA: build the heard word from scrambled letters ────────────── */
export const deletrea: GameDef = {
  id: "deletrea", mechanic: "spell", name: { es: "Deletrea la Palabra", en: "Spell the Word" }, icon: "🔤",
  howto: { es: "Escucha la palabra. Toca las letras en orden.", en: "Listen to the word. Tap the letters in order." },
  goal: 6, theme: "castle",
  make(ctx) {
    type Tile = { ch: string; x: number; y: number; used: boolean; shake: number };
    let rd!: Round, word: string[] = [], filled = 0, tiles: Tile[] = [], wr = 0, wait = 0, reveal = false;
    const eligible = () => ctx.pool().filter((w) => !w.es.includes(" ") && w.es.length <= 8 && w.es.length >= 3);
    const spawn = () => {
      rd = ctx.round(1, { mode: "p2w", from: eligible() });
      word = Array.from(rd.target.es);
      filled = 0; wr = 0; reveal = false;
      const per = Math.min(5, word.length), rows = Math.ceil(word.length / per);
      tiles = shuffle(word.map((ch, i) => ({ ch, i }))).map((o, k) => {
        const row = Math.floor(k / per), inRow = Math.min(per, word.length - row * per), col = k % per;
        return { ch: o.ch, x: 360 + (col - (inRow - 1) / 2) * 112, y: 690 + row * 120, used: false, shake: 0 };
      });
      void rows;
    };
    spawn();
    const tap = (t: Tile) => {
      if (ctx.over || wait > 0 || t.used || reveal) return;
      if (t.ch === word[filled]) {
        t.used = true; filled++; ctx.sfx("pop");
        if (filled >= word.length) { ctx.say(rd.target.es); ctx.answer(true, 360, 520); wait = 1; }
      } else {
        t.shake = 0.4; wr++; ctx.sfx("bad");
        if (wr >= 3) { reveal = true; filled = word.length; ctx.answer(false, 360, 520); wait = 1.6; }
      }
    };
    return {
      update(dt) {
        for (const t of tiles) t.shake = Math.max(0, t.shake - dt);
        if (wait > 0) { wait -= dt; if (wait <= 0 && !ctx.over) spawn(); }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "castle", ctx.t);
        card(g, 210, 215, 300, 230, { fill: "#ffffff", fill2: "#e8efff", r: 40 });
        if (rd.target.emoji) emoji(g, rd.target.emoji, 360, 330, 150); else txt(g, rd.target.en, 360, 335, { size: 46, color: "#b45309" });
        const sw = 76, gap = 10, tot = word.length * (sw + gap) - gap;
        word.forEach((ch, i) => {
          const x = 360 - tot / 2 + i * (sw + gap);
          card(g, x, 500, sw, 92, { fill: i < filled ? "#d6f5dc" : "#ffffff", fill2: i < filled ? "#8fdca0" : "#dbe5f7", r: 18, shadow: 4 });
          if (i < filled) txt(g, ch, x + sw / 2, 548, { size: 58, color: reveal ? "#c0392b" : "#1f6b3a" });
        });
        const next = tiles.find((t) => !t.used && t.ch === word[filled]);
        for (const t of tiles) {
          if (t.used) continue;
          const sx = t.shake > 0 ? Math.sin(t.shake * 60) * 8 : 0;
          card(g, t.x - 46 + sx, t.y - 46, 92, 92, { fill: "#ffe9a8", fill2: "#ffc94d", r: 22, glow: ctx.hintOn && t === next ? "#ffd93d" : undefined });
          txt(g, t.ch, t.x + sx, t.y + 3, { size: 60, color: "#5a3a00" });
        }
      },
      down(p) { const t = tiles.find((q) => !q.used && Math.abs(p.x - q.x) < 46 && Math.abs(p.y - q.y) < 46); if (t) tap(t); },
      solve() {
        const t = tiles.find((x) => !x.used && x.ch === word[filled]);
        return t && !reveal && wait <= 0 ? { x: t.x, y: t.y } : undefined;
      },
    };
  },
};

/* 15 ─ BANDEJAS: sort each word into the right basket ───────────────────── */
export const bandejas: GameDef = {
  id: "bandejas", mechanic: "sort-bins", name: { es: "Ordena el Mercado", en: "Sort the Market" }, icon: "🧺",
  howto: { es: "Arrastra cada cosa a su cesta, o toca la cesta.", en: "Drag each thing to its basket, or tap the basket." },
  goal: 8, theme: "sunset",
  make(ctx) {
    type Bin = { cat: string; x: number };
    let bins: Bin[] = [], rd!: Round, item = { x: 360, y: 400, drag: false }, home = { x: 360, y: 420 };
    const spawn = () => {
      const present = [...new Set(ctx.pool().map((w) => w.cat))].filter((c) => !!CATS[c]).filter((c) => ctx.pool().filter((w) => w.cat === c).length >= 2);
      const cats = bins.length ? bins.map((b) => b.cat) : shuffle(present).slice(0, 3);
      if (!bins.length || Math.random() < 0.3) { bins = shuffle(present).slice(0, 3).map((cat, i) => ({ cat, x: 130 + i * 230 })); }
      void cats;
      rd = ctx.round(1, { mode: "w2p", from: ctx.pool().filter((w) => bins.some((b) => b.cat === w.cat)) });
      item = { ...home, drag: false };
    };
    spawn();
    const choose = (b: Bin) => {
      if (ctx.over) return;
      const ok = b.cat === rd.target.cat;
      ctx.answer(ok, b.x, 800);
      if (ok) window.setTimeout(() => !ctx.over && spawn(), 600); else item = { ...home, drag: false };
    };
    const binAt = (p: { x: number; y: number }) => bins.find((b) => Math.abs(p.x - b.x) < 105 && p.y > 690);
    return {
      update(dt) { if (!item.drag) { item.x += (home.x - item.x) * Math.min(1, dt * 12); item.y += (home.y - item.y) * Math.min(1, dt * 12); } },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "sunset", ctx.t);
        card(g, 200, 250, 320, 330, { fill: "#fff", fill2: "#fff1d6", r: 44 });
        const t = rd.target;
        g.save(); g.translate(item.x - 360, item.y - 420);
        emoji(g, t.emoji, 360, 380, 150);
        txt(g, t.es, 360, 505, { size: 52, color: "#1f2a44" });
        g.restore();
        for (const b of bins) {
          const c = CATS[b.cat];
          const hl = ctx.hintOn && b.cat === rd.target.cat ? "#ffd93d" : undefined;
          card(g, b.x - 100, 700, 200, 200, { fill: "#c98f45", fill2: "#8a5a2c", border: "#e8c68e", r: 34, glow: hl });
          emoji(g, c.emoji, b.x, 770, 76);
          txt(g, c.es, b.x, 850, { size: 28, color: "#fff", stroke: "rgba(60,30,0,.7)", sw: 6 });
          if (glossOn()) txt(g, c.en, b.x, 880, { size: 20, color: "#ffe9b8" });
        }
      },
      down(p) {
        const b = binAt(p);
        if (b) return choose(b);
        if (Math.abs(p.x - item.x) < 140 && Math.abs(p.y - item.y) < 150) { item.drag = true; ctx.say(rd.target.es); }
      },
      move(p) { if (item.drag) { item.x = p.x; item.y = p.y - 40; } },
      up(p) { if (item.drag) { item.drag = false; const b = binAt(p); if (b) choose(b); } },
      solve() { const b = bins.find((x) => x.cat === rd.target.cat); return b ? { x: item.x, y: item.y, to: { x: b.x, y: 800 } } : undefined; },
    };
  },
};

/* 16 ─ SIMÓN: watch the sequence of pictures, then repeat it ─────────────── */
export const simon = game(
  "simon",
  "sequence-memory",
  "Simón Dice",
  "Simon Says",
  "🧠",
  "Repite los destellos y termina con la palabra que escuchaste.",
  "Repeat the flashes and finish with the word you heard.",
  "night",
  4,
  (f, c) => {
    let index = 0,
      playAt = 0,
      last = -1,
      light = 0,
      replay = 0;
    let pattern: number[] = [];
    function show() {
      index = 0;
      last = -1;
      light = 0;
      replay = f.age;
      playAt = f.age + 1.2 + pattern.length * 0.8;
    }
    function press(i: number) {
      if (i < 0 || f.age < playAt || light > 0) return;
      if (index === pattern.length) {
        f.answer(i);
        return;
      }
      if (pattern[index] !== i) {
        c.sfx("bad");
        show();
        return;
      }
      last = i;
      light = 0.22;
      index++;
      c.sfx("pop");
    }
    return {
      reset() {
        const n = Math.min(5, 2 + Math.floor(c.progress / 4) + Math.floor((c.goal - 8) / 4));
        pattern = Array.from({ length: n }, () => Math.floor(Math.random() * f.spots.length));
        for (let i = 0; i < f.spots.length; i++) f.at(i, 198 + 324 * (i % 2), 482 + 281 * Math.floor(i / 2));
        show();
      },
      step(dt) {
        light = Math.max(0, light - dt);
        if (f.age >= playAt) { if (f.age-dt<playAt) {index=0;light=0;} return; }
        const j = Math.floor((f.age - replay - 0.9) / 0.8);
        if (j >= 0 && j < pattern.length && j !== index - 1) {
          last = pattern[j];
          index = j + 1;
          light = 0.57;
          c.sfx("tick");
        }
      },
      paint(g) {
        for (let j = 0; j <= pattern.length; j++)
          oval(g, 360 + 52 * (j - pattern.length / 2), 268, 16, 16, j < index ? "#6af8ce" : "#7586ac");
        for (let i = 0; i < f.spots.length; i++) {
          const p = f.spots[i],
            lit = last === i && light > 0;
          slab(g, p.x - 132, p.y - 116, 264, 232, lit ? "#ffdb73" : "#354d75", 42);
          if (index === pattern.length && f.age >= playAt) f.item(g, i, 106);
          else {
            ring(g, p.x, p.y, 65, lit ? "white" : "#9abbe4");
            if (f.cursor === i || (c.hintOn && f.age >= playAt && pattern[index] === i))
              ring(g, p.x, p.y, 88, "#ffdf70");
          }
        }
      },
      tap(p) {
        press(f.near(p, 132));
      },
      auto(i) {
        press(pattern[index] ?? i);
      },
      debug: () => ({ pattern, index, playAt }),
    };
  },
);

/* 17 ─ FRASES: put the words of a sentence in order ──────────────────────── */
export const frases: GameDef = {
  id: "frases", mechanic: "sentence-builder", name: { es: "Arma la Frase", en: "Build the Sentence" }, icon: "💬",
  howto: { es: "Escucha la frase. Toca las palabras en orden.", en: "Listen to the sentence. Tap the words in order." },
  goal: 5, theme: "meadow",
  make(ctx) {
    type T = { s: string; x: number; y: number; used: boolean; shake: number };
    let ph = PHRASES[0], words: string[] = [], filled = 0, tiles: T[] = [], wr = 0, wait = 0, reveal = false, last = "";
    const spawn = () => {
      const choices = PHRASES.filter((p) => p.id !== last);
      ph = choices[Math.floor(Math.random() * choices.length)];
      last = ph.id;
      words = ph.es.split(" ");
      filled = 0; wr = 0; reveal = false;
      ctx.setPrompt({ say: ph.es, en: ph.en, es: undefined });
      ctx.say(ph.es);
      const order = shuffle(words.map((s, i) => ({ s, i })));
      const per = 3;
      tiles = order.map((o, k) => {
        const row = Math.floor(k / per), inRow = Math.min(per, order.length - row * per), col = k % per;
        return { s: o.s, x: 360 + (col - (inRow - 1) / 2) * 215, y: 700 + row * 110, used: false, shake: 0 };
      });
    };
    spawn();
    const done = (ok: boolean) => {
      ctx.answer(ok, 360, 480, { id: ph.id, es: ph.es, en: ph.en, emoji: "💬" });
      if (ok) ctx.say(ph.es);
      wait = ok ? 1.4 : 2;
    };
    return {
      update(dt) {
        for (const t of tiles) t.shake = Math.max(0, t.shake - dt);
        if (wait > 0) { wait -= dt; if (wait <= 0 && !ctx.over) spawn(); }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "meadow", ctx.t);
        card(g, 40, 250, 640, 330, { fill: "#fff", fill2: "#eef4ff", r: 36 });
        txt(g, ph.en, 360, 290, { size: 30, color: "#6b7a99" });
        let x = 70, y = 380;
        g.font = "800 50px sans-serif";
        words.forEach((w, i) => {
          const ww = g.measureText(w).width + 36;
          if (x + ww > 650) { x = 70; y += 90; }
          rr(g, x, y - 36, ww, 72, 18);
          g.fillStyle = i < filled ? (reveal ? "#ffd6d6" : "#d6f5dc") : "#eef1f8";
          g.fill();
          if (i >= filled) { g.strokeStyle = "#c5cee0"; g.lineWidth = 3; g.setLineDash([8, 6]); g.stroke(); g.setLineDash([]); }
          if (i < filled) txt(g, w, x + ww / 2, y + 2, { size: 50, color: reveal ? "#c0392b" : "#1f6b3a" });
          x += ww + 14;
        });
        const next = tiles.find((t) => !t.used && t.s === words[filled]);
        for (const t of tiles) {
          if (t.used) continue;
          const sx = t.shake > 0 ? Math.sin(t.shake * 60) * 8 : 0;
          card(g, t.x - 98 + sx, t.y - 40, 196, 80, { fill: "#ffe9a8", fill2: "#ffc94d", r: 22, glow: ctx.hintOn && t === next ? "#ffd93d" : undefined });
          g.font = "800 40px sans-serif";
          const fs = Math.min(40, (170 / Math.max(1, g.measureText(t.s).width)) * 40);
          txt(g, t.s, t.x + sx, t.y + 2, { size: fs, color: "#5a3a00" });
        }
      },
      down(p) {
        if (ctx.over || wait > 0 || reveal) return;
        const t = tiles.find((q) => !q.used && Math.abs(p.x - q.x) < 98 && Math.abs(p.y - q.y) < 40);
        if (!t) return;
        if (t.s === words[filled]) {
          t.used = true; filled++; ctx.sfx("pop"); ctx.say(t.s);
          if (filled >= words.length) done(true);
        } else {
          t.shake = 0.4; wr++; ctx.sfx("bad");
          if (wr >= 3) { reveal = true; filled = words.length; done(false); }
        }
      },
      solve() { const t = tiles.find((x) => !x.used && x.s === words[filled]); return t && wait <= 0 && !reveal ? { x: t.x, y: t.y } : undefined; },
    };
  },
};

/* 18 ─ PIEDRAS: hop across the swamp by tapping the numbers in order ─────── */
export const piedras = game(
  "piedras",
  "ordered-stepping",
  "Las Piedras del Pantano",
  "Swamp Stepping Stones",
  "🪨",
  "Escucha y salta a la piedra correcta antes de que desaparezca.",
  "Listen and jump to the matching stone before it sinks.",
  "water",
  3,
  (f, c) => {
    let jump = 0,
      x = 360,
      y = 893;
    function leap(i: number) {
      if (i < 0 || jump) return;
      f.selected = i;
      jump = 0.001;
      c.sfx("jump");
    }
    return {
      reset() {
        jump = 0;
        x = 360;
        y = 893;
        for (let i = 0; i < f.spots.length; i++) f.at(i, 123 + 237 * i, 400 + (i % 2) * 195);
      },
      step(dt) {
        for (let i = 0; i < f.spots.length; i++) {
          const p = f.spots[i];
          p.x = 123 + 237 * i + 28 * Math.sin(f.age * 1.7 + i);
          p.y = 395 + (i % 2) * 170 + 24 * Math.cos(i + f.age * 2) + Math.max(0, f.age - 6) * 95;
        }
        if (jump) {
          jump = Math.min(1, jump + dt * 1.48);
          const p = f.spots[f.selected];
          x = 360 + (p.x - 360) * jump;
          y = 893 + (p.y - 825) * jump - 160 * Math.sin(Math.PI * jump);
          if (jump === 1) f.answer(f.selected);
        } else if (f.age > 8.5) f.hurt(x, y);
      },
      paint(g) {
        for (let i = 0; i < f.spots.length; i++) {
          const p = f.spots[i];
          oval(g, p.x, p.y + 79, 117, 42, "#c2ffff77");
          oval(g, p.x, p.y + 66, 106, 52, "#45627a");
          oval(g, p.x, p.y + 44, 105, 47, "#c5e1d4");
          ring(g, p.x, p.y, 79, "#79ffdc", Math.max(0, 1 - f.age / 8.5));
          f.item(g, i);
        }
        oval(g, 360, 930, 168, 59, "#337763");
        runner(g, x, y, f.age);
      },
      tap(p) {
        leap(f.near(p, 121));
      },
      auto: leap,
      debug: () => ({ x, y, jump }),
    };
  },
);

void clamp;
