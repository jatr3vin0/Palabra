import {mission,onSurge,tier,fuse} from "./review";
import { T } from "../spoken";
import { backdrop, card, clamp, emoji, rr, shuffle, txt } from "../draw";
import type { GameDef, Round } from "../engine";
import { S } from "../store";
import { CATS, PHRASES, type Word } from "../words";
import { dist } from "./kit";

const glossOn = () => S().immersion < 2;

/* 12 ─ PAREJAS: flip cards and match each word with its picture ─────────── */
export const parejas: GameDef = mission({
  id: "parejas", mechanic: "memory-pairs", name: { es: "Parejas de la Memoria", en: "Memory Pairs" }, icon: "🃏",
  howto: { es: "Voltea dos cartas. Une cada palabra con su pareja.", en: "Flip two cards. Match each word with its picture or meaning." },
  goal: 12, theme: "sunset",
  make(ctx) {
    type Cd = { w: Word; pic: boolean; x: number; y: number; open: number; done: boolean; flash: number };
    const rank=tier(ctx);
    let cards:Cd[]=[],preview=0,lock=0,first:Cd|null=null;
    onSurge(ctx,()=>{preview=2});
    function deal(){
    preview=2.6-.48*rank;
    const rd = ctx.round(Math.min(ctx.goal-ctx.progress,3+rank), { speak: false });
    ctx.setPrompt({ say: T.pairs, es: T.pairs, en: "Find the pairs" });
    ctx.say(T.pairs);
    const raw = shuffle(rd.options.flatMap((w) => [{ w, pic: false }, { w, pic: true }]));
    cards = raw.map((c, i) => ({ ...c, x: 40 + (i % 3) * 215, y: 244 + Math.floor(i / 3) * 179, open: 0, done: false, flash: 0 }));
    } deal();
    const W = 190, H = 165;
    const flip = (c: Cd) => {
      if (ctx.over || preview>0 || lock > 0 || c.done || c.open > 0.5 || c === first) return;
      c.open = 0.5;
      ctx.sfx("flip");
      ctx.say(c.w.es);
      if (!first) { lock=.42;first = c; return; }
      if (first.w.id === c.w.id) {
        const a = first; first = null;
        a.done = c.done = true;lock=.94;
        const scout=cards.find(q=>!q.done);if(scout)scout.flash=.9;
        ctx.answer(true, c.x + W / 2, c.y + H / 2, c.w);
      } else {
        const a = first; first = null; lock = 1;
        ctx.answer(false,c.x+W/2,c.y+H/2,a.w);
      }
    };
    return {
      update(dt) {
        preview-=dt;
        if(lock>0 && (lock-=dt)<=0&&!first){
         for(const c of cards)if(!c.done)c.open=0;
         if(cards.every(c=>c.done)&&!ctx.over)deal()
        }
        for (const c of cards) { c.flash = Math.max(0, c.flash - dt); if (c.open > 0 && c.open < 1) c.open = Math.min(1, c.open + dt * 7); }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "sunset", ctx.t);
        for (const c of cards) {
          const up = preview>0||c.done || c.open > 0.5 || c.flash > 0;
          g.save();
          g.translate(c.x + W / 2, c.y + H / 2);
          const k = c.done ? 1 : c.open > 0 && c.open < 1 ? Math.abs(Math.cos(c.open * Math.PI)) : 1;
          g.scale(Math.max(0.05, k), 1);
          if (up) {
            card(g, -W / 2, -H / 2, W, H, { fill: "#ffffff", fill2: c.done ? "#c8f3d2" : "#e6efff", r: 24, glow: c.flash > 0 ? "#ffd93d" : undefined });
            ctx.item(g,c.w,c.pic?(c.w.emoji?"w2p":"w2e"):"p2w",0,0,99);
          } else {
            card(g, -W / 2, -H / 2, W, H, { fill: "#8f7cff", fill2: "#5a45d6", r: 24 });
            g.rotate(Math.PI/4);g.strokeStyle="#b6deff";g.lineWidth=4;g.strokeRect(-39,-39,78,78);g.fillStyle="#ffda7a";g.fillRect(-19,-19,38,38);
          }
          g.restore();
        }
      },
      down(p) { for (const c of cards) if (p.x > c.x && p.x < c.x + W && p.y > c.y && p.y < c.y + H) return flip(c); },
      hint() {
        const c = first??cards.find((x) => !x.done && x.open === 0);
        if (!c) return;
        cards.filter((x) => x.w.id === c.w.id).forEach((x) => (x.flash = 1.4));
      },
      solve() {
        if (lock > 0) return;
        if (first) { const m = cards.find((x) => x !== first && x.w.id === first!.w.id && !x.done); if (m) flip(m); return; }
        const c = first??cards.find((x) => !x.done && x.open === 0);
        if (c) flip(c);
      },
    };
  },
});

/* 13 ─ CONECTA: drag a line from each word to its picture ──────────────── */
export const conecta: GameDef = mission({
  id: "conecta", mechanic: "drag-match", name: { es: "Conecta y Aprende", en: "Connect & Learn" }, icon: "🔗",
  howto: { es: "Arrastra cada palabra hasta su dibujo.", en: "Drag each word to its picture." },
  goal: 12, theme: "meadow",
  make(ctx) {
    type Row = { w: Word; y: number; base:number; py: number; done: boolean };
    let rows: Row[] = [], drag = -1, dp = { x: 0, y: 0 }, hintI = -1;
    const rank=tier(ctx),timer=fuse(ctx,22-rank*2);
    let freeze=0,cooling=0,clock=0;
    onSurge(ctx,()=>{timer.stop();freeze=7});
    const LX = 150, RX = 570;
    const spawn = () => {
      const rd = ctx.round(4, { speak: false });
      ctx.setPrompt({ say: T.match, es: T.match, en: "Match each word with its pair" });
      const pys = shuffle([0, 1, 2, 3]);
      rows = rd.options.map((w, i) => ({ w, y: 300 + i * 165, base:300+pys[i]*165,py: 300 + pys[i] * 165, done: false }));
      hintI = -1;
    };
    spawn();
    
    const attempt = (i: number, p: { x: number; y: number }) => {
      const tj = rows.findIndex((r) => !r.done && dist(p.x, p.y, RX, r.py) < 80);
      if (tj < 0) return;
      const target=rows[tj];cooling=1.95;drag=-1;
      const ok = target.w.id === rows[i].w.id;
      ctx.answer(ok, RX, target.py, rows[i].w);
      if (ok) {
        rows[i].done = true; hintI = -1;
        timer.bonus(5);
      }
    };
    
    return {
      update(dt) {
        if(cooling>0){
          if((cooling-=dt)<=0&&rows.every(r=>r.done)){timer.reset();spawn()}
          return
        }
        timer.tick(dt);
        if((freeze-=dt)<=0)clock+=dt;
        for(const r of rows)if(!r.done)r.py=r.base+rank*10*Math.sin(clock*1.6+r.base)
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "meadow", ctx.t);
        for (const r of rows) {
          // right picture (the thing at row's own py belongs to row whose word matches)
          ctx.item(g, r.w, r.w.emoji ? "w2p" : "w2e", RX, r.py, 96, { alpha: r.done ? 0.5 : 1 });
        }
        for(let i=0;i<rows.length;i++){const r=rows[i];
          if (r.done) {
            g.strokeStyle = "#2fa04a"; g.lineWidth = 8; g.lineCap = "round";
            g.beginPath(); g.moveTo(LX + 80, r.y); g.bezierCurveTo(300, r.y, 420, r.py, RX - 60, r.py); g.stroke();
          }
          const hl = (ctx.hintOn && hintI === i) ? 1 : 0;
          ctx.item(g, r.w, "p2w", LX, r.y, 94, { hl, alpha: r.done ? 0.55 : 1 });
          if (hl) { g.strokeStyle = "#ffd93d"; g.lineWidth = 6; g.beginPath(); g.moveTo(LX + 80, r.y); g.lineTo(RX - 60, r.py); g.stroke(); }
        }
        timer.draw(g);
        if(cooling>0){g.fillStyle="#f5c265";g.fillRect(44,908,632*cooling/1.95,10)}
        if (drag >= 0) {
          g.strokeStyle = "#ff8a3d"; g.lineWidth = 9; g.lineCap = "round";
          g.beginPath(); g.moveTo(LX + 80, rows[drag].y); g.lineTo(dp.x, dp.y); g.stroke();
          g.fillStyle = "#ff8a3d"; g.beginPath(); g.arc(dp.x, dp.y, 16, 0, 6.283); g.fill();
        }
      },
      down(p) {
        if (ctx.over||cooling>0) return;
        if(drag>=0&&p.x>360){attempt(drag,p);return}
        const i = rows.findIndex((r) => !r.done && Math.abs(p.x - LX) < 120 && Math.abs(p.y - r.y) < 52);
        if (i >= 0) { drag = i; dp = p; ctx.say(rows[i].w.es); ctx.sfx("pop"); }
      },
      move(p) { if (drag >= 0) dp = p; },
      up(p) {if(drag>=0&&p.x>360)attempt(drag,p)},
      hint() { hintI = rows.findIndex((r) => !r.done); },
      solve() {
        const i = rows.findIndex((r) => !r.done);
        if(i<0||cooling>0)return;
        return { x: LX, y: rows[i].y, to: { x: RX, y: rows[i].py } };
      },
    };
  },
});

/* 14 ─ DELETREA: build the heard word from scrambled letters ────────────── */
export const deletrea: GameDef = mission({
  id: "deletrea", mechanic: "spell", name: { es: "Deletrea la Palabra", en: "Spell the Word" }, icon: "🔤",
  howto: { es: "Escucha la palabra. Toca las letras en orden.", en: "Listen to the word. Tap the letters in order." },
  goal: 8, theme: "castle",
  make(ctx) {
    type Tile = { ch: string; x: number; y: number; used: boolean; shake: number };
    let rd!: Round, word: string[] = [], filled = 0, tiles: Tile[] = [], wr = 0, wait = 0, reveal = false;
    const rank=tier(ctx), timer=fuse(ctx,18-rank*2);
    onSurge(ctx,timer.stop);
    const pool=ctx.pool(),short=pool.filter(w=>!w.es.includes(" ")&&w.es.length<=8&&w.es.length>=3);
    const eligible=short.length?short:pool;
    let cooling=0;
    const spawn = () => {
      rd = ctx.round(1, { mode: "p2w", from: eligible });
      word = Array.from(rd.target.es.replace(/\s/g,""));
      timer.reset();
      const keys=word.slice();
      for(let i=0;i<rank && keys.length<10;i++)keys.push("rst"[i]);
      filled = 0; wr = 0; reveal = false;
      const per = Math.min(keys.length,Math.max(5,Math.ceil(keys.length/3))), rows = Math.ceil(word.length / per);
      tiles = shuffle(keys.map((ch, i) => ({ ch, i }))).map((o, k) => {
        const row = Math.floor(k / per), inRow = Math.min(per, keys.length - row * per), col = k % per;
        return { ch: o.ch, x: 360 + (col - (inRow - 1) / 2) * Math.min(112,676/per), y: 652 + row * 113, used: false, shake: 0 };
      });
      void rows;
    };
    spawn();
    const tap = (t: Tile) => {
      if (ctx.over || cooling>0 || wait > 0 || t.used || reveal) return;
      if (t.ch === word[filled]) {
        cooling=.36; t.used = true; filled++; ctx.sfx("pop");
        if (filled >= word.length) { ctx.say(rd.target.es); ctx.answer(true, 360, 520); wait = 1.8; }
      } else {
        t.shake = 0.4; wr++; ctx.sfx("bad");
        ctx.answer(false,t.x,t.y); cooling=.6;timer.reset();
      }
    };
    return {
      update(dt) {
        cooling-=dt;if(wait<=0)timer.tick(dt);
        for (const t of tiles) t.shake = Math.max(0, t.shake - dt);
        if (wait > 0) { wait -= dt; if (wait <= 0 && !ctx.over) spawn(); }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "castle", ctx.t);
        card(g, 210, 215, 300, 230, { fill: "#ffffff", fill2: "#e8efff", r: 40 });
        ctx.item(g,rd.target,rd.target.emoji?"w2p":"w2e",360,330,142);
        timer.draw(g);
        g.strokeStyle="#32d6c5";g.lineWidth=10;g.beginPath();g.arc(360,332,101,-1.57,6.28*filled/word.length-1.57);g.stroke();
        const gap = 5, sw = Math.min(76,690/word.length-gap), tot = word.length * (sw + gap) - gap;
        word.forEach((ch, i) => {
          const x = 360 - tot / 2 + i * (sw + gap);
          card(g, x, 500, sw, 92, { fill: i < filled ? "#d6f5dc" : "#ffffff", fill2: i < filled ? "#8fdca0" : "#dbe5f7", r: 18, shadow: 4 });
          if (i < filled) txt(g, ch, x + sw / 2, 548, { size: Math.min(58,sw), color: reveal ? "#c0392b" : "#1f6b3a" });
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
        return t && cooling<=0 && !reveal && wait <= 0 ? { x: t.x, y: t.y } : undefined;
      },
    };
  },
});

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

export { simon } from "./chimes";

/* 17 ─ FRASES: put the words of a sentence in order ──────────────────────── */
export const frases: GameDef = mission({
  id: "frases", mechanic: "sentence-builder", name: { es: "Arma la Frase", en: "Build the Sentence" }, icon: "💬",
  howto: { es: "Escucha la frase. Toca las palabras en orden.", en: "Listen to the sentence. Tap the words in order." },
  goal: 8, theme: "meadow",
  make(ctx) {
    type T = { s: string; x: number; y: number; used: boolean; shake: number };
    const rank=tier(ctx),timer=fuse(ctx,19-2*rank);
    onSurge(ctx,timer.stop);
    const phrases=PHRASES.map(p=>({...p,emoji:"",cat:"phrase"}));
    let cooling=0;
    let ph = phrases[0], words: string[] = [], filled = 0, tiles: T[] = [], wr = 0, wait = 0, reveal = false;
    const spawn = () => {
      ph=ctx.round(1,{from:phrases,mode:"w2e",speak:false}).target;
      timer.reset();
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
      ctx.answer(ok,360,480,ph);
      if (ok) ctx.say(ph.es);
      wait = ok ? 2.1 : 0;
    };
    return {
      update(dt) {
        cooling-=dt;if(wait<=0)timer.tick(dt);
        for (const t of tiles) t.shake = Math.max(0, t.shake - dt);
        if (wait > 0) { wait -= dt; if (wait <= 0 && !ctx.over) spawn(); }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "meadow", ctx.t);
        card(g, 40, 250, 640, 330, { fill: "#fff", fill2: "#eef4ff", r: 36 });
        timer.draw(g);
        if(rank<2||ctx.hintOn||wait>0)ctx.item(g,ph,"w2e",360,298,72);
        for(let i=0;i<words.length;i++){g.fillStyle=i<filled?"#47e6b2":"#385379";g.fillRect(55+i*610/words.length,591,600/words.length-6,12)}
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
        if (ctx.over || cooling>0 || wait > 0 || reveal) return;
        const t = tiles.find((q) => !q.used && Math.abs(p.x - q.x) < 98 && Math.abs(p.y - q.y) < 40);
        if (!t) return;
        if (t.s === words[filled]) {
          cooling=.48; t.used = true; filled++; ctx.sfx("pop");
          if (filled >= words.length) done(true);
        } else {
          t.shake = 0.4; wr++; ctx.sfx("bad");
          cooling=.65;done(false);timer.reset();
        }
      },
      solve() { const t = tiles.find((x) => !x.used && x.s === words[filled]); return t && cooling<=0 && wait <= 0 && !reveal ? { x: t.x, y: t.y } : undefined; },
    };
  },
});

export { piedras } from "./rapids";

void clamp;
