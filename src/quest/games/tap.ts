import { backdrop, easeOut, lin, txt, emoji, rr } from "../draw";
import type { GameDef, Round } from "../engine";
import { pickWords } from "../store";
import { dist, glass, rand } from "./kit";
import type { Word } from "../words";

/* 1 ─ GLOBOS: tap the rising balloon that matches the heard word ─────────── */
export const globos: GameDef = {
  id: "globos", mechanic: "tap-rising", name: { es: "Globos de Palabras", en: "Word Balloons" }, icon: "🎈",
  howto: { es: "Escucha la palabra. Toca el globo correcto antes de que se escape.", en: "Listen to the word. Tap the right balloon before it floats away." },
  goal: 8, theme: "meadow",
  make(ctx) {
    type B = { w: Word; x: number; y: number; vy: number; ph: number; col: string; pop: number };
    const cols = ["#ff6b81", "#ffa94d", "#4dabf7", "#51cf66", "#b197fc", "#ffd43b"];
    let r!: Round, bs: B[] = [], wait = 0;
    const spawn = () => {
      r = ctx.round(4);
      bs = r.options.map((w, i) => ({ w, x: 95 + i * 177, y: 930 + i * 55, vy: -(78 + rand(0, 24)) * ctx.speed, ph: rand(0, 6), col: cols[i % 6], pop: 0 }));
    };
    spawn();
    const at = (b: B) => ({ x: b.x + Math.sin(ctx.t * 1.4 + b.ph) * 14, y: b.y });
    return {
      update(dt) {
        if (ctx.over) return;
        if (wait > 0) { wait -= dt; if (wait <= 0) spawn(); return; }
        for (const b of bs) if (!b.pop) b.y += b.vy * dt;
        const t = bs.find((b) => b.w.id === r.target.id);
        if (t && !t.pop && t.y < 120) { ctx.fx.popup(t.x, 260, "¡Se escapó!", "#fff"); bs = []; wait = 0.6; }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "meadow", ctx.t);
        for (const b of bs) {
          const p = at(b);
          if (b.pop) continue;
          const hl = ctx.hintOn && b.w.id === r.target.id ? 1 : 0;
          g.save();
          g.strokeStyle = "rgba(255,255,255,.8)";
          g.lineWidth = 2.5;
          g.beginPath();
          g.moveTo(p.x, p.y + 98);
          g.quadraticCurveTo(p.x + 14 * Math.sin(ctx.t * 3 + b.ph), p.y + 140, p.x, p.y + 180);
          g.stroke();
          g.shadowColor = hl ? "#ffd93d" : "rgba(30,40,90,.3)";
          g.shadowBlur = hl ? 30 : 14;
          g.shadowOffsetY = hl ? 0 : 6;
          g.fillStyle = lin(g, p.x - 70, p.y - 90, p.x + 70, p.y + 90, [[0, "#ffffff"], [0.25, b.col], [1, "rgba(0,0,0,.35)"]]);
          g.beginPath();
          g.ellipse(p.x, p.y, 78, 96, 0, 0, 6.283);
          g.fill();
          g.beginPath();
          g.moveTo(p.x - 9, p.y + 94);
          g.lineTo(p.x + 9, p.y + 94);
          g.lineTo(p.x, p.y + 108);
          g.fill();
          g.restore();
          g.fillStyle = "rgba(255,255,255,.55)";
          g.beginPath();
          g.ellipse(p.x - 36, p.y - 48, 14, 24, 0.5, 0, 6.283);
          g.fill();
          ctx.item(g, b.w, r.mode, p.x, p.y - 2, 70);
        }
      },
      down(p) {
        if (ctx.over || wait > 0) return;
        for (const b of bs) {
          const c = at(b);
          if (!b.pop && ((p.x - c.x) / 80) ** 2 + ((p.y - c.y) / 98) ** 2 < 1) {
            b.pop = 1;
            ctx.sfx("pop");
            const ok = b.w.id === r.target.id;
            ctx.answer(ok, c.x, c.y);
            if (ok) { bs.forEach((o) => (o.pop = 1)); wait = 0.7; }
            return;
          }
        }
      },
      solve() {
        const b = bs.find((x) => x.w.id === r.target.id && !x.pop);
        return b ? at(b) : undefined;
      },
    };
  },
};

/* 2 ─ TOPOS: whack the mole that carries the heard word ─────────────────── */
export const topos: GameDef = {
  id: "topos", mechanic: "whack", name: { es: "Topos Traviesos", en: "Mischievous Moles" }, icon: "🐹",
  howto: { es: "Escucha la palabra. Toca el topo que la tiene.", en: "Listen to the word. Tap the mole that has it." },
  goal: 8, theme: "meadow",
  make(ctx) {
    type M = { x: number; y: number; w: Word | null; up: number; ttl: number; dead: number };
    const holes: M[] = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) holes.push({ x: 130 + c * 230, y: 420 + r * 215, w: null, up: 0, ttl: 0, dead: 0 });
    let rd!: Round, wait = 0.3;
    const start = () => {
      rd = ctx.round(3);
      const idx = [...holes.keys()].sort(() => Math.random() - 0.5).slice(0, rd.options.length);
      holes.forEach((h) => { h.w = null; h.ttl = 0; h.dead = 0; });
      idx.forEach((i, k) => { holes[i].w = rd.options[k]; holes[i].ttl = (4.2 + k * 0.2) / ctx.speed; holes[i].up = 0; });
    };
    return {
      update(dt) {
        if (ctx.over) return;
        if (wait > 0) { wait -= dt; if (wait <= 0) start(); return; }
        let active = 0;
        for (const h of holes) {
          if (!h.w) continue;
          h.ttl -= dt;
          h.up += ((h.ttl > 0.35 ? 1 : 0) - h.up) * Math.min(1, dt * 10);
          if (h.ttl <= 0) { h.w = null; h.up = 0; } else active++;
        }
        if (!active) wait = 0.5;
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "meadow", ctx.t);
        g.fillStyle = lin(g, 0, 330, 0, 1000, [[0, "#7bcf6a"], [1, "#4e9f4a"]]);
        g.fillRect(0, 330, 720, 670);
        for (const h of holes) {
          g.fillStyle = "#5a3a22";
          g.beginPath();
          g.ellipse(h.x, h.y, 92, 30, 0, 0, 6.283);
          g.fill();
          if (h.w) {
            const u = easeOut(h.up);
            g.save();
            g.beginPath();
            g.rect(h.x - 120, h.y - 220, 240, 220);
            g.clip();
            const my = h.y + 40 - u * 108;
            g.fillStyle = lin(g, h.x - 60, my - 60, h.x + 60, my + 60, [[0, "#b98a5e"], [1, "#6e4a2a"]]);
            g.beginPath();
            g.ellipse(h.x, my, 64, 72, 0, 0, 6.283);
            g.fill();
            g.fillStyle = "#6e4a2a";
            g.beginPath();
            g.arc(h.x - 46, my - 48, 15, 0, 6.283);
            g.arc(h.x + 46, my - 48, 15, 0, 6.283);
            g.fill();
            g.fillStyle = "#1d1410";
            g.beginPath();
            g.arc(h.x - 22, my - 14, 7, 0, 6.283);
            g.arc(h.x + 22, my - 14, 7, 0, 6.283);
            g.fill();
            g.fillStyle = "#ff8fa3";
            g.beginPath();
            g.ellipse(h.x, my + 10, 15, 10, 0, 0, 6.283);
            g.fill();
            g.restore();
            ctx.item(g, h.w, rd.mode, h.x, h.y - u * 135 - 32, 72, { hl: ctx.hintOn && h.w.id === rd.target.id ? 1 : 0, alpha: Math.min(1, u * 2) });
          }
          g.fillStyle = "#7a5230";
          g.beginPath();
          g.ellipse(h.x, h.y + 6, 98, 26, 0, 0, Math.PI);
          g.fill();
        }
      },
      down(p) {
        if (ctx.over) return;
        for (const h of holes) {
          if (h.w && h.up > 0.45 && !h.dead && dist(p.x, p.y, h.x, h.y - h.up * 100) < 90) {
            const ok = h.w.id === rd.target.id;
            ctx.answer(ok, h.x, h.y - 100);
            if (ok) { holes.forEach((o) => { if (o.w) { o.ttl = 0; o.w = null; } }); wait = 0.7; }
            else { h.ttl = 0.01; h.w = null; }
            return;
          }
        }
      },
      solve() {
        const h = holes.find((x) => x.w && x.w.id === rd.target.id && x.up > 0.6);
        return h ? { x: h.x, y: h.y - h.up * 100 } : undefined;
      },
    };
  },
};

/* 3 ─ ESCONDIDAS: find the heard word's picture in a busy scene ───────────── */
export const escondidas: GameDef = {
  id: "escondidas", mechanic: "hidden-objects", name: { es: "¿Dónde Está?", en: "Where Is It?" }, icon: "🔍",
  howto: { es: "Escucha la palabra. Busca su dibujo en la escena y tócalo.", en: "Listen to the word. Find its picture in the scene and tap it." },
  goal: 6, theme: "sunset",
  make(ctx) {
    type It = { w: Word; x: number; y: number; found: boolean; ph: number };
    const words = pickWords(14, ctx.picPool());
    const items: It[] = [];
    let tries = 0;
    while (items.length < Math.min(14, words.length) && tries++ < 3000) {
      const x = rand(70, 650), y = rand(250, 930);
      if (items.every((i) => dist(i.x, i.y, x, y) > 118)) items.push({ w: words[items.length], x, y, found: false, ph: rand(0, 6) });
    }
    let target: It | null = null;
    const next = () => {
      const left = items.filter((i) => !i.found);
      if (!left.length) return;
      const rd = ctx.round(1, { mode: "w2p", from: left.map((i) => i.w) });
      target = items.find((i) => i.w.id === rd.target.id) ?? null;
    };
    next();
    return {
      update() {},
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "sunset", ctx.t);
        for (const it of items) {
          const y = it.y + Math.sin(ctx.t * 1.6 + it.ph) * 5;
          ctx.item(g, it.w, "w2p", it.x, y, 88, { alpha: it.found ? 0.35 : 1, hl: ctx.hintOn && it === target ? 1 : 0 });
          if (it.found) txt(g, "✔", it.x, y, { size: 44, color: "#51cf66", stroke: "#fff", sw: 6 });
        }
      },
      down(p) {
        if (ctx.over || !target) return;
        for (const it of items) {
          if (it.found) continue;
          if (dist(p.x, p.y, it.x, it.y) < 50) {
            const ok = it === target;
            ctx.answer(ok, it.x, it.y);
            if (ok) { it.found = true; next(); }
            return;
          }
        }
      },
      solve() {
        return target ? { x: target.x, y: target.y + Math.sin(ctx.t * 1.6 + target.ph) * 5 } : undefined;
      },
    };
  },
};

/* 4 ─ PESCA: time the hook drop to catch the fish carrying the heard word ── */
export const pesca: GameDef = {
  id: "pesca", mechanic: "fishing-timing", name: { es: "Pesca de Palabras", en: "Word Fishing" }, icon: "🎣",
  howto: { es: "Toca para soltar el anzuelo. Pesca el pez con la palabra correcta.", en: "Tap to drop the hook. Catch the fish with the right word." },
  goal: 7, theme: "water",
  make(ctx) {
    type F = { w: Word; x: number; y: number; v: number; caught: number; flee: number };
    let rd!: Round, fish: F[] = [];
    let state: "swing" | "drop" | "reel" = "swing";
    let hx = 360, len = 0, hooked: F | null = null, wait = 0;
    const depth = [480, 590, 700, 810];
    const spawn = () => {
      rd = ctx.round(4);
      fish = rd.options.map((w, i) => ({ w, x: rand(80, 640), y: depth[i], v: (i % 2 ? 1 : -1) * rand(55, 95) * ctx.speed, caught: 0, flee: 0 }));
      state = "swing"; len = 0; hooked = null;
    };
    spawn();
    const ax = () => 360 + Math.sin(ctx.t * 1.5) * 260;
    return {
      update(dt) {
        if (ctx.over) return;
        if (wait > 0) { wait -= dt; if (wait <= 0) spawn(); return; }
        for (const f of fish) {
          if (f.caught || f.flee) { if (f.flee) { f.y += 200 * dt; f.x += f.v * 2 * dt; } continue; }
          if (state !== "drop") f.x += f.v * dt; // fish hold still while the hook falls: a fair, aimable drop
          if (f.x < 70) f.v = Math.abs(f.v);
          if (f.x > 650) f.v = -Math.abs(f.v);
        }
        if (state === "drop") {
          len += 560 * dt;
          const hy = 330 + len;
          for (const f of fish) {
            if (!f.flee && !f.caught && dist(hx, hy, f.x, f.y) < 62) {
              hooked = f; state = "reel";
              const ok = f.w.id === rd.target.id;
              ctx.answer(ok, f.x, f.y);
              if (!ok) { f.flee = 1; hooked = null; }
              else f.caught = 1;
              break;
            }
          }
          if (len > 620 && state === "drop") state = "reel";
        } else if (state === "reel") {
          len -= 640 * dt;
          if (hooked) { hooked.y = 330 + len; hooked.x = hx; }
          if (len <= 0) {
            len = 0;
            if (hooked) wait = 0.5;
            else state = "swing";
            hooked = null;
          }
        }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "water", ctx.t);
        g.fillStyle = lin(g, 0, 380, 0, 1000, [[0, "rgba(40,150,220,.55)"], [1, "rgba(10,70,140,.85)"]]);
        g.fillRect(0, 380, 720, 620);
        for (let i = 0; i < 6; i++) { g.strokeStyle = "rgba(255,255,255,.25)"; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 384 + Math.sin(ctx.t * 2 + i) * 3); for (let x = 0; x <= 720; x += 30) g.lineTo(x, 384 + Math.sin(x * 0.04 + ctx.t * 2 + i) * 5); g.stroke(); }
        // boat
        const bx = state === "swing" ? ax() : hx;
        g.fillStyle = "#c0793a";
        g.beginPath(); g.moveTo(bx - 90, 300); g.lineTo(bx + 90, 300); g.lineTo(bx + 60, 345); g.lineTo(bx - 60, 345); g.closePath(); g.fill();
        emoji(g, "🧑‍🌾", bx, 270, 60);
        g.strokeStyle = "#fff"; g.lineWidth = 3;
        const hy = 330 + len;
        g.beginPath(); g.moveTo(bx, 300); g.lineTo(bx, hy); g.stroke();
        emoji(g, "🪝", bx, hy + 8, 38);
        for (const f of fish) {
          g.save();
          g.translate(f.x, f.y);
          g.scale(f.v < 0 ? 1 : -1, 1);
          g.fillStyle = lin(g, -60, -34, 60, 34, [[0, "#ffd166"], [1, "#ff8c42"]]);
          g.beginPath(); g.ellipse(0, 0, 70, 38, 0, 0, 6.283); g.fill();
          g.beginPath(); g.moveTo(60, 0); g.lineTo(100, -30); g.lineTo(100, 30); g.closePath(); g.fill();
          g.restore();
          ctx.item(g, f.w, rd.mode, f.x, f.y, 58, { hl: ctx.hintOn && f.w.id === rd.target.id ? 1 : 0 });
        }
      },
      down() {
        if (ctx.over || wait > 0 || state !== "swing") return;
        hx = ax(); state = "drop"; len = 0; ctx.sfx("pop");
      },
      solve() {
        const f = fish.find((x) => x.w.id === rd.target.id);
        if (!f || state !== "swing") return undefined;
        // wait until the pendulum lines up under the fish
        // …and no other fish is on the way down (the hook would catch it first)
        const blocked = fish.some((o) => o !== f && !o.flee && !o.caught && o.y < f.y && Math.abs(o.x - ax()) < 75);
        if (!blocked && Math.abs(ax() - f.x) < 40) return { x: 360, y: 500 };
        return undefined;
      },
    };
  },
};

/* 5 ─ CAÑÓN: aim and fire at the bubble that holds the heard word ───────── */
export const canon: GameDef = {
  id: "canon", mechanic: "aim-shoot", name: { es: "Cañón de Burbujas", en: "Bubble Cannon" }, icon: "💥",
  howto: { es: "Apunta con el dedo y toca para disparar a la burbuja correcta.", en: "Aim with your finger and tap to shoot the right bubble." },
  goal: 7, theme: "castle",
  make(ctx) {
    type Bu = { w: Word; x: number; y: number; ph: number; pop: number };
    let rd!: Round, bu: Bu[] = [], ball: { x: number; y: number; vx: number; vy: number } | null = null, ang = 0, wait = 0;
    const CX = 360, CY = 900;
    const spawn = () => {
      rd = ctx.round(4);
      bu = rd.options.map((w, i) => ({ w, x: 95 + i * 177, y: 330 + (i % 2) * 150, ph: rand(0, 6), pop: 0 }));
    };
    spawn();
    const pos = (b: Bu) => ({ x: b.x + Math.sin(ctx.t * 0.9 + b.ph) * 28, y: b.y + Math.cos(ctx.t * 0.7 + b.ph) * 14 });
    const aimAt = (p: { x: number; y: number }) => { ang = Math.max(-1.3, Math.min(1.3, Math.atan2(p.x - CX, CY - p.y))); };
    return {
      update(dt) {
        if (ctx.over) return;
        if (wait > 0) { wait -= dt; if (wait <= 0) spawn(); return; }
        if (!ball) return;
        ball.x += ball.vx * dt; ball.y += ball.vy * dt;
        for (const b of bu) {
          const p = pos(b);
          if (!b.pop && dist(ball.x, ball.y, p.x, p.y) < 78) {
            b.pop = 1; ctx.sfx("pop");
            const ok = b.w.id === rd.target.id;
            ctx.answer(ok, p.x, p.y);
            ball = null;
            if (ok) { bu.forEach((o) => (o.pop = 1)); wait = 0.8; }
            return;
          }
        }
        if (ball.y < -30 || ball.x < -30 || ball.x > 750) ball = null;
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "castle", ctx.t);
        for (const b of bu) {
          if (b.pop) continue;
          const p = pos(b);
          glass(g, p.x, p.y, 78, ctx.hintOn && b.w.id === rd.target.id ? "#ffe27a" : "#9fd8ff");
          ctx.item(g, b.w, rd.mode, p.x, p.y, 66);
        }
        // aim guide
        g.save();
        g.setLineDash([4, 14]);
        g.strokeStyle = "rgba(255,255,255,.7)";
        g.lineWidth = 5;
        g.lineCap = "round";
        g.beginPath(); g.moveTo(CX, CY); g.lineTo(CX + Math.sin(ang) * 700, CY - Math.cos(ang) * 700); g.stroke();
        g.restore();
        g.save();
        g.translate(CX, CY);
        g.rotate(ang);
        g.fillStyle = lin(g, -30, 0, 30, 0, [[0, "#444c63"], [0.5, "#8892ad"], [1, "#444c63"]]);
        rr(g, -26, -90, 52, 100, 14); g.fill();
        g.fillStyle = "#2b3145"; rr(g, -32, -98, 64, 20, 8); g.fill();
        g.restore();
        g.fillStyle = "#5b4636"; g.beginPath(); g.arc(CX, CY + 14, 54, Math.PI, 0); g.fill();
        if (ball) { g.fillStyle = "#222"; g.beginPath(); g.arc(ball.x, ball.y, 17, 0, 6.283); g.fill(); g.fillStyle = "rgba(255,255,255,.6)"; g.beginPath(); g.arc(ball.x - 5, ball.y - 6, 5, 0, 6.283); g.fill(); }
      },
      move(p) { aimAt(p); },
      down(p) {
        if (ctx.over || wait > 0) return;
        aimAt(p);
        if (!ball) { ball = { x: CX + Math.sin(ang) * 80, y: CY - Math.cos(ang) * 80, vx: Math.sin(ang) * 980, vy: -Math.cos(ang) * 980 }; ctx.sfx("pop"); }
      },
      solve() {
        const b = bu.find((x) => x.w.id === rd.target.id && !x.pop);
        if (!b) return undefined;
        const p = pos(b);
        // lead the target slightly: fire straight at where it is now
        return p;
      },
    };
  },
};
