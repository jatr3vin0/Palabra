import { plinth, token } from "./relief";
import { art, fill, floor as ground, hasArt, scene, who } from "./paint";
import { actor } from "./field";
import { rows, stage } from "../stage";
import { setPiece } from "./scenery";
import { mission, onSurge, tier } from "./review";
import { person, pilgrimLook, card, clamp, isNumber, isSide, placed, rr, shuffle, txt } from "../draw";
import type { GameDef, Round } from "../engine";
import { S, byEar } from "../store";
import type { Word } from "../words";

const GUESTS = ["abuela", "mercader", "mujer", "pregonero", "hombre", "caridad", "fiel", "piedad", "servicial", "prudencia", "sincero", "esperanza", "interprete", "discrecion", "guardia"];
const uniform = () => pilgrimLook(S().gender, S().skin, S().stage, {});

/* 12 ─ PAREJAS: flip cards and match each word with its picture ─────────── */
export const parejas: GameDef = mission({
  id: "parejas",
  mechanic: "memory-pairs",
  name: { es: "Parejas de la Memoria", en: "Memory Pairs" },
  icon: "🃏",
  howto: {
    es: "Voltea dos cartas. Une cada palabra con su pareja.",
    en: "Flip two cards. Match each word with its picture or meaning.",
  },
  goal: 12,
  theme: "sunset",
  make(ctx) {
    const level = ctx.level, rank = tier(ctx), pairs = Math.min(3 + rank, ctx.pool().length);
    const land = ["lagoon", "water", "sea", "r09", "ruins", "snow", "cave", "waterworks", "r33", "deep"][level - 1];
    const relic = ["r-seashell", "e-anchor", "turtle", "e-lifering", "key", "icerock", "crystal", "r-bigwave", "jellyfish", "chest"][level - 1];
    const gems = ["gemblue", "gemgreen", "gemviolet", "gemorange", "gemred", "gemyellow"];
    const cols = level === 2 ? 2 : [4, 6, 8, 10].includes(level) ? 4 : 3;
    const pitch = Math.floor(672 / cols), W = Math.min(260, pitch - 14), H = 150;
    const top = 192, dy = 163;
    const deck = top + Math.ceil(2 * pairs / cols) * dy;
    rows.now = [174, deck + 151];
    type Cd = {
      w: Word; pic: boolean; listening: boolean; phrase: boolean; x: number; y: number; met: boolean;
      open: number; done: boolean; flash: number; reveal: number; tool: string;
    };
    let board = 0, rival = 0, ice = 0, eyes = 1, run = 0, flips = 0;
    // On deeper dives a visible mismatch floods half the tank. A second
    // costs a heart. Six uninterrupted rescues patch the leak.
    // Count lost air in sixths. Two blind misses and the next wave
    // warn of the same danger even if the cards were never seen.
    let leak = 0, flood = 0;
    const pulseDuration = 1.55;
    let sonar = 0, ox = 0, oy = 0, sinking = 0, warning = 0;
    let preview = 0, closing = 0, lock = 0, first: Cd | null = null;
    let cursor = 0, keyed = false, cards: Cd[] = [];
    let treasure = 0, recovered = 0, opened = false, shellTap = 0;
    ctx.goal = Math.ceil(ctx.goal / pairs) * pairs;
    ctx.manualEnd = true;
    onSurge(ctx, () => { preview = Math.max(preview, 2.6); });
    function deal() {
      cursor = recovered = flips = 0;
      opened = false;
      if (++board > 1) ctx.sfx("shuffle", { vol: 0.55 });
      // Keep enough real viewing time even on the fastest dive.
      preview = (5.6 + rank * 0.65) * ctx.speed + 0.82;
      const rd = ctx.round(pairs, { speak: false });
      ctx.setPrompt({ say: "", sub: "🎧 ↔ 🖼️" });
      const raw = shuffle(rd.options.flatMap(w => [{ w, pic: false }, { w, pic: true }]));
      cards = raw.map((c, i) => {
        const slot = (i + board) % raw.length;
        const tool = level >= 5 && slot === 0 ? "key" :
          level >= 6 && slot === 3 ? "icerock" :
          level >= 3 && slot === 2 ? "turtle" :
          level >= 2 && slot === 1 ? "r-seashell" : "";
        return {
          ...c, listening: !c.pic && !byEar(c.w.id), phrase: /\s/.test(c.pic ? c.w.en : c.w.es), tool, met: false, x: 360 + (i % cols - (cols - 1) / 2) * pitch - W / 2,
          y: top + Math.floor(i / cols) * dy, open: 0, done: false, flash: 0, reveal: 0,
        };
      });
    }
    deal();
    // The SECOND card is the origin. Discovery follows geometry alone.
    function ping(c: Cd) {
      sonar = pulseDuration;
      ox = c.x + W / 2;
      oy = c.y + H / 2;
      let best: Cd | undefined, dist = Infinity;
      for (const z of cards) {
        if (z.done || z === c) continue;
        const dx = Math.abs(z.x - c.x) / pitch, dySteps = Math.abs(z.y - c.y) / dy;
        const n = dx + dySteps;
        if (n < dist) { best = z; dist = n; }
        const line = level === 1 ? n === 1 :
          level === 2 ? !dx :
          level === 3 ? !dySteps :
          level === 4 ? !dx || !dySteps :
          level === 5 ? dx === dySteps :
          level === 6 ? n === 2 :
          level === 7 ? dx === dySteps || !dx :
          level === 8 ? (recovered % 2 ? !dx : !dySteps) :
          level === 9 ? n >= 3 || dx === dySteps :
          (recovered % 2 ? dx === dySteps : !dx || !dySteps);
        if (line) z.flash = 2.4;
      }
      if (best) best.flash = Math.max(best.flash, 1.95);
      ctx.sfx("pop", { vol: 0.45, pan: (ox - 360) / 500 });
    }
    const buffered: Cd[] = [];
    const flip = (c: Cd) => {
      if (ctx.over || c.done || c === first) return;
      cursor = cards.indexOf(c);
      if (lock > 0) {
        if (buffered.length < 2 && !buffered.includes(c)) {
          buffered.push(c);
          ctx.sfx("tick", { vol: 0.36 });
        }
        return;
      }
      const visible = Math.max(preview, closing) > 0.82 || c.reveal > 0.5;
      if (preview > 0) {
        // One full breath to find the second card even after an early tap.
        closing = Math.max(preview < 0.82 ? preview : 0.82 + 1.6 * ctx.speed, closing);
        preview = 0;
      }
      if (c.open > 0.5) return;
      if (c.tool === "icerock") {
        ice = 8;
        ctx.sfx("glass", { vol: 0.48 });
      } else if (c.tool === "turtle") {
        rival = Math.max(leak / 6, rival - 0.24);
        ctx.sfx("bubbles", { vol: 0.42 });
      } else if (c.tool === "r-seashell") {
        for (const a of cards) if (!a.done && a !== c && (a.x === c.x || a.y === c.y)) a.flash = 2;
        ctx.sfx("harp", { vol: 0.36 });
      }
      if (c.tool !== "key") c.tool = "";
      if (rival < 1) warning = 0;
      flips++;
      c.open = c.reveal > 0.5 || closing > 0.82 ? 1 : 0.55;
      ctx.sfx("flip", { vol: 0.58, pan: (c.x + W / 2 - 360) / 500 });
      if (!first) {
        ctx.say(c.w.es);
        ctx.setPrompt({ say: c.w.es, sub: "♫" });
        lock = 0.7 * ctx.speed;
        first = c;
        return;
      }
      ctx.setPrompt({ say: "", sub: "🎧 ↔ 🖼️" });
      if (first.w.id === c.w.id) {
        // Both cards name the same object. It was called on the first flip.
        const a = first;
        first = null;
        recovered++;
        run++;
        if (leak && run === 6) {
          leak = 0;
          ctx.sfx("bubbles", { vol: 0.45 });
        }
        rival = Math.max(leak / 6, rival - 0.13);
        if (rival < 1) warning = 0;
        if (a.tool === "key" || c.tool === "key") {
          opened = true;
          ctx.extraCoins += 2;
          ctx.sfx("lock", { vol: 0.52 });
          for (const z of cards) if (!z.done) z.flash = 2.4;
        }
        if (run % 3 === 0) {
          eyes++;
          ctx.sfx("coins", { vol: 0.52 });
          ctx.extraCoins += 3;
        }
        if (run % 2 === 0) ice = 5;
        a.done = c.done = true;
        lock = 1.36 * ctx.speed;
        ping(c);
        if (recovered === cards.length / 2) {
          treasure = ctx.progress + 1 >= ctx.goal ? 3.35 : level === 5 || level === 10 ? 2.4 : 1.9;
          lock = treasure * ctx.speed;
          ctx.fx.confetti(720);
        }
        ctx.answer(true, c.x + W / 2, c.y + H / 2, c.w, undefined, pairs - recovered + 1);
        if (recovered === cards.length / 2 && ctx.progress >= ctx.goal) ctx.celebrating = true;
      } else {
        const a = first;
        if (c.listening) ctx.say(c.w.es);
        first = null;
        lock = 1.34 * ctx.speed;
        run = 0;
        sinking = 0.85;
        // A blind flip can still be a first look, even in deep water.
        const deepMiss = level >= 6 && visible;
        if ((deepMiss && leak >= 3) || (a.met && c.met) || cards.some((q) => q !== a && q.w.id === a.w.id && q.met)) {
          if (leak) rival = Math.max(0, rival - leak / 6);
          leak = 0;
          rival += 0.1;
          ctx.answer(false, c.x + W / 2, c.y + H / 2, a.w, undefined, pairs - recovered);
        } else {
          if (level >= 6) {
            leak = Math.min(6, leak + (deepMiss ? 3 : 2));
            rival = Math.max(rival, leak / 6);
            if (leak === 6) {
              // Resolve the wave during the mismatch animation. No new
              // prompt or listening timer runs while the wave breaks.
              flood = 0.9 * ctx.speed;
              lock = Math.max(lock, flood / ctx.calm + 0.1 * ctx.speed);
              ctx.sfx("wave", { vol: 0.48 });
            }
          } else rival += 0.2;
          a.flash = c.flash = 0.9;
          ctx.sfx("bad");
          ctx.fx.burst(c.x + W / 2, c.y + H / 2, "#ff6a4a", 20);
        }
        a.met = c.met = true;
      }
    };
    return {
      update(dt) {
        shellTap = Math.max(0, shellTap - dt);
        sonar = Math.max(0, sonar - dt);
        sinking = Math.max(0, sinking - dt);
        if (Math.max(preview, closing) > 0.82 && Math.max(preview, closing) <= dt + 0.82) ctx.sfx("slide", { vol: 0.45 });
        preview -= dt;
        closing = Math.max(0, closing - dt);
        if (lock <= 0 && buffered.length) {
          const card = buffered.shift()!;
          if (cards.includes(card)) flip(card);
        }
        ice -= dt;
        if (flood > 0 && (flood -= dt * ctx.calm) <= 0) {
          leak = warning = 0;
          rival = 0.25;
          ctx.hurt(360, deck + 74);
        }
        if (preview <= 0 && ice <= 0 && !first && flips && lock <= 0) {
          rival += (dt * ctx.calm) / (75 - 10 * rank);
          if (rival >= 1) {
            if (!warning) {
              warning = 1.3;
              ctx.sfx("wave", { vol: 0.42 });
            } else if ((warning -= dt * ctx.calm) <= 0) {
              warning = 0;
              ctx.hurt(360, deck + 74);
              leak = 0;
              rival = 0.25;
            }
          } else warning = 0;
        }
        // A queued second flip can start the chest in this very tick.
        // Drive the overlay from the same countdown as the deal so that
        // the first-touch pause never freezes a gem over the new cards.
        const locked = lock > 0;
        lock = Math.max(0, lock - dt);
        if (treasure > 0) {
          const old = treasure;
          treasure = lock / ctx.speed;
          if (old > 1.36 && treasure <= 1.36) ctx.sfx("sparkle", { vol: 0.5 });
        }
        if (locked && !lock && !first) {
          for (const c of cards) if (!c.done) c.open = 0;
          if (recovered === cards.length / 2 && !ctx.over) {
            buffered.length = 0;
            if (ctx.progress >= ctx.goal) ctx.finish(true);
            else deal();
          }
        }
        for (const c of cards) {
          // Sonar can expose a whole row at once. Turn the cards over
          // instead of flashing a wall of white into view for a frame.
          c.flash = Math.max(0, c.flash - dt);
          c.reveal = clamp(c.reveal + (c.flash > 0 ? 1 : -1) * dt * 3.6, 0, 1);
          if (c.open > 0 && c.open < 1) c.open = Math.min(1, c.open + dt * 7);
        }
      },
      draw(g) {
        const t = ctx.t, floor = stage.b - 18, base = deck + 74;
        scene(g, land, 0, { scroll: 12 * Math.sin(t * 0.24) });
        if (stage.b - deck > 230) {
          const room = stage.b - deck - 166;
          const size = Math.min(138, room * 0.74);
          art(g, level === 1 ? "crab" : level === 10 ? "ruin" : relic, 162, floor - size * 0.55 + Math.sin(t * 1.8) * 6, size);
          art(g, opened || treasure > 0 ? "chestopen" : "chest", 524, floor, size, { at: 1 });
        }
        if (pairs === 5) {
          // Unoccupied sockets hold the dive companions, never an answer.
          const y = deck - dy + H / 2;
          const x = 360 + pitch * (cols === 4 ? 0.5 : 1);
          art(g, relic, x, y + Math.sin(t * 2) * 9, 100);
          if (cols === 4) art(g, opened ? "chestopen" : "chest", x + pitch, y, 82);
        }
        for (let i = 0; i < 9; i++) {
          const y = stage.b - ((i * 169 + t * (22 + i * 4)) % (stage.b - stage.t));
          art(g, "e-bubble", (i * 271) % 720 + Math.sin(i + t) * 16, y, 13 + i * 3, { alpha: 0.55 });
        }
        // One deep-water console. The shell is a thumb-sized second look.
        g.fillStyle = "#061d36ed";
        rr(g, 20, base - 69, 680, 138, 32);
        g.fill();
        art(g, warning > 0 ? "r-bigwave" : level === 1 ? "e-lifering" : relic, 77, base, 82 + Math.sin(t * 3) * 3);
        for (let i = 0; i < pairs; i++) {
          const x = 153 + i * 348 / pairs;
          art(g, gems[i], x, base - 14, 52, { alpha: i < recovered ? 1 : 0.26 });
        }
        g.fillStyle = warning > 0 ? "#ff5040" : "#ab394a";
        g.fillRect(124, base + 31, 362, 16);
        g.fillStyle = ice > 0 ? "#92dfff" : "#57f3bd";
        g.fillRect(124, base + 31, 362 * Math.max(0, 1 - rival), 16);
        if (leak) art(g, "r-bigwave", 486 - 362 * leak / 6, base + 38, flood > 0 ? 78 : 41, { rot: 0.12 * Math.sin(t * 4) });
        card(g, 522, base - 65, 168, 130, { fill: eyes ? "#0da6ad" : "#536885", fill2: "#102946", shadow: 0, r: 27 });
        art(g, "r-seashell", 573, base, shellTap > 0 ? 56 : 68, { rot: eyes ? Math.sin(t * 3) * 0.13 : 0 });
        txt(g, "×" + eyes, 644, base, { size: 39, color: "#e5ffff" });
        if (sinking > 0) {
          art(g, "r-bigwave", 355, base + 22 - sinking * 30, 105, { alpha: sinking });
        }
        // Let the pulse travel through the gaps, behind every answer.
        if (sonar > 0) {
          g.save();
          g.lineWidth = 5;
          g.strokeStyle = "#92ffff";
          g.globalAlpha = sonar * 0.55;
          for (let j = 0; j < 2; j++) {
            g.beginPath();
            g.arc(ox, oy, 6 + j * 62 + (pulseDuration - sonar) * 436, 0, 6.29);
            g.stroke();
          }
          g.restore();
        }
        for (const c of cards) {
          // Turn the deck down in a ripple, keeping a tapped card face up.
          const delay = (c.x - 22) / pitch * 0.12 + (c.y - top) / dy * 0.05;
          const turn = Math.max(c.reveal, clamp((Math.max(preview, closing) - delay) / 0.31, 0, 1));
          const exposed = c.done || c.open > 0;
          const up = turn > 0.5 || exposed;
          g.save();
          g.translate(c.x + W / 2, c.y + H / 2);
          const k = exposed ? (c.done ? 1 : Math.abs(Math.cos(c.open * Math.PI))) : Math.abs(Math.cos(turn * Math.PI));
          g.scale(Math.max(0.05, k), 1);
          if (up) {
            card(g, -W / 2, -H / 2, W, H, {
              fill: "#fffef9", fill2: c.done ? "#99e5cd" : c.pic ? "#d3ecff" : "#ffefd6",
              r: 22, shadow: 0, border: c === first ? "#ffbd36" : c.done ? "#39d1a0" : "#fff",
            });
            // A face-up sound card speaks when turned. Before recognition
            // there is no need to read it or match two identical pictures.
            if (c.listening) txt(g, "🎧", 0, 0, { size: 61, color: "#145069" });
            else ctx.item(g, c.w, c.pic ? (c.w.emoji ? "w2p" : "w2e") : "p2w", 0, 0, c.pic && c.w.emoji ? 126 : 99, { box: stage.wide && c.phrase ? Math.min(W - 12, H * 0.82) : W - 12, bare: true });
          } else {
            card(g, -W / 2, -H / 2, W, H, { fill: "#193f69", fill2: "#041b36", border: "#e6c188", r: 22, shadow: 0 });
            if (c.tool) {
              art(g, c.tool, 0, 0, 95, { rot: 0.08 * Math.sin(t * 3 + c.x) });
            } else {
              fill(g, "cardback", -W / 2 + 5, -H / 2 + 6, W - 10, H - 12);
            }
            // A wet corner remembers a previous mismatch. Same mark on
            // every explored back, independent of its word or partner.
            if (c.met) {
              const x = W / 2 - 24, y = H / 2 - 24;
              g.fillStyle = "#07344e";
              g.beginPath();
              g.arc(x, y, 18, 0, Math.PI * 2);
              g.fill();
              g.strokeStyle = "#79f4e1";
              g.lineWidth = 5;
              g.beginPath();
              g.arc(x, y, 11, 0, Math.PI * 2);
              g.stroke();
            }
          }
          g.restore();
          if (buffered.includes(c)) {
            g.strokeStyle = "#95ffce";
            g.lineWidth = 7;
            g.strokeRect(c.x + 7, c.y + 7, W - 14, H - 14);
          }
          if ((c === first || (keyed && cards[cursor] === c)) && !c.done) {
            g.strokeStyle = "#ffdc5a";
            g.lineWidth = 6;
            rr(g, c.x, c.y, W, H, 24);
            g.stroke();
          }
        }
        if (treasure > 0) {
          const last = ctx.progress >= ctx.goal;
          const total = last ? 3.35 : level === 5 || level === 10 ? 2.4 : 1.9;
          const f = Math.min(clamp((total - treasure - 0.35) * 1.9, 0, 1), treasure / 0.28);
          if (!f) return;
          const y = (stage.free + stage.b) * 0.5;
          g.save();
          g.globalAlpha = f;
          if (last && level === 10) scene(g, "palace", 0, { rise: 1 - treasure / total });
          else { g.fillStyle = "#041735b8"; g.fillRect(stage.l, stage.free, stage.r - stage.l, stage.b - stage.free); }
          const size = Math.min(260, (stage.b - stage.free) * 0.38);
          art(g, treasure <= 1.36 ? "chestopen" : "chest", 360, y + (1 - f) * 118, size);
          for (let i = 0; i < pairs; i++) {
            const angle = 6.283 * i / pairs + treasure;
            art(g, gems[i], 360 + Math.cos(angle) * 232 * f, y + Math.sin(angle) * size * 0.85, 64);
          }
          if (treasure <= 1.36) for (let j = 0; j < (last ? 20 : 8); j++) {
            const u = (1.36 - treasure) * (0.75 + (j % 5) * 0.08);
            art(g, j % 3 ? "coin" : "e-sparkles", 360 + Math.sin(j * 7) * 300 * u, y - size * (0.2 + 3.2 * u * (1 - u)), 45, { rot: j + u * 5 });
          }
          g.restore();
        }
      },
      dir(d) {
        keyed = true;
        const at = cards[cursor];
        const dx = d === "left" ? -pitch : d === "right" ? pitch : 0;
        const step = d === "up" ? -dy : d === "down" ? dy : 0;
        const i = cards.findIndex(a => a.x === at.x + dx && a.y === at.y + step);
        if (i >= 0) cursor = i;
      },
      act() {
        flip(cards[cursor]);
      },
      replay() {
        if (first) ctx.say(first.w.es);
      },
      dbg: () => ({ cards, W, H, cursor, first: cards.indexOf(first!), lock, preview }),
      down(p) {
        keyed = false;
        if (p.y >= deck && p.y < deck + 150 && p.x > 514 && treasure <= 0 && eyes > 0) {
          if (shellTap > 0) return;
          shellTap = 0.24 * ctx.speed;
          // Never burn a second look while the whole deck is still showing.
          if (Math.max(preview, closing) >= 0.82) {
            ctx.sfx("tick", { vol: 0.32 });
            return;
          }
          eyes--;
          ctx.sfx("open", { vol: 0.5 });
          preview = 2.9 * ctx.speed + 0.82;
          closing = 0;
          return;
        }
        for (const c of cards) if (p.x > c.x && p.x < c.x + W && p.y > c.y && p.y < c.y + H) return flip(c);
      },
      hint() {
        const c = first ?? cards.find((x) => !x.done && x.open === 0);
        if (!c) return;
        cards.filter((x) => x.w.id === c.w.id).forEach((x) => (x.flash = 1.4));
      },
      solve() {
        if (lock > 0 || preview > 0) return;
        if (first) {
          const m = cards.find((x) => x !== first && x.w.id === first!.w.id && !x.done);
          if (m) flip(m);
          return;
        }
        const c = first ?? cards.find((x) => !x.done && x.open === 0);
        if (c) flip(c);
      },
    };
  },
});

/* 13 ─ CONECTA: drag a line from each word to its picture ──────────────── */
export const conecta: GameDef = mission({
  id: "conecta",
  mechanic: "drag-match",
  name: { es: "Conecta y Aprende", en: "Connect & Learn" },
  icon: "🔗",
  howto: {
    es: "Conecta palabras y dibujos. Ilumina el tablero sin cruzar cables.",
    en: "Connect words to pictures. Light every tile without crossing wires.",
  },
  goal: 12,
  theme: "meadow",
  make(ctx) {
    const level = ctx.level,
      links = level === 1 ? 3 : 4,
      rank = tier(ctx),
      size = 5 + rank,
      // Five streets fit the short side of a phone. Grow eastward so a
      // rotation only changes the pitch, never a wire or a cell index.
      streets = level === 1 ? 4 : 5,
      N = size * streets;
    // Keep circuit IDs stable on rotation, project the longer axis down
    // the glass in portrait so even the palace has five wide columns.
    const turned = () => size > streets && level > 1 && !stage.wide;
    const columns = () => turned() ? streets : size;
    const rows = () => turned() ? size : streets;
    const top = () => stage.wide ? stage.free : 286;
    const pitch = () => (stage.wide ? stage.b - stage.free : 624) / rows();
    const X = (i: number) => 10 + ((turned() ? Math.floor(i / size) : i % size) + 0.5) * 700 / columns(),
      Y = (i: number) => top() + ((turned() ? i % size : Math.floor(i / size)) + 0.5) * pitch();
    function cell(x: number, y: number) {
      const col = Math.floor((x - 10) * columns() / 700), row = Math.floor((y - top()) / pitch());
      if (col < 0 || col >= columns() || row < 0 || row >= rows()) return -1;
      return turned() ? col * size + row : row * size + col;
    }
    let nextSound = 0;
    function wireSound(j: number, sound: "flip" | "tick" | "pop" | "close", pitch = 0) {
      if (ctx.t < nextSound) return;
      nextSound = ctx.t + 0.14;
      ctx.sfx(sound, { pan: (X(j) - 360) / 520, vol: 0.44, pitch });
    }
    const power = ["#29e3c4", "#ffae46", "#87bcff", "#fc86d5"];
    let decoy = -1,
      repair = false;
    const tint = power.slice();
    const widths = [10, 10, 10, 10];
    let rd: Round,
      route: number[][] = [],
      paths: number[][] = [],
      live = -1,
      night = 0,
      freeze = 0, // the dark stands still
      show = 0, // the way of the cables that must be laid again (their answers are all known by then)
      aid = 0, // ⚡: wrong pictures turn grey
      bonus = 0,
      board = 0,
      wait = 0,
      cut = false;
    const barriers = new Set<number>(),
      valves = new Map<number, number>();
    let surge = 0,
      load = 0,
      count = 0;
    const ends = new Int16Array(N),
      owner = new Int16Array(N),
      paid = new Uint8Array(links);
    const last = (a: number[]) => a[a.length - 1];
    let cursor = 0,
      request = 0,
      asked = 0;
    const land = ["g7", "lagoon", "meadow", "waterworks", "castle", "mine", "snow", "volcano", "cyber", "palace"][level - 1];
    const surface = ["asphalt", "river", "meadow", "metal", "castle", "earth", "snow", "lava", "night", "marble"][level - 1];
    const skyline = ["w-edificio", "r-dock", "r-windmill", "bridge", "r-castle", "minecart", "r-nighttree", "e-volcano", "r-city", "r-sungate"][level - 1];
    const flank = ["r-house", "r-palm", "sunflower", "r-swamptree", "pine", "crystal", "snowpine", "redrock", "w-edificio", "r-goldtree"][level - 1];
    function village(g: CanvasRenderingContext2D, y: number, lit: number) {
      for (let k = 0; k < 7; k++) {
        const side = k % 2 === 0;
        const x = 48 + k * 104, on = lit * 7 >= k + 0.5;
        const height = side ? (k % 3 ? 62 : 88) : k === 3 ? 116 : 91;
        art(g, side ? flank : skyline, x, y, height, { at: 1, alpha: on ? 1 : 0.52, flip: k > 3 });
        if (on) art(g, "lamp", x + 30, y, 40, { at: 1 });
      }
    }
    const stops = new Set<number>(), visited = new Set<number>();
    let keyed = false, touched = -1, fault = -1, trip = 0, express = 0, celebration = 0, buffered = -1;
    // Four clean connections after a blackout can restore a damaged district.
    const fullLives = ctx.lives;
    let clean = 0, restored = 0, heldFor = 0, heldEnd = -1;
    const festival = level === 5 || level === 10;
    const finalBoard = () => board * links >= ctx.goal;
    const district = Math.min(4, Math.floor((level - 1) / 2));
    const roofs = ["#193652", "#193f48", "#42305f", "#502c45", "#223766"];
    let tracing = false,
      pulse = -1,
      train = 0,
      guide = -1,
      armed = -1;
    const sameRow = (a: number, b: number) => Math.floor(a / size) === Math.floor(b / size);
    function announce() {
      tracing = false;
      fault = heldEnd = armed = -1;
      asked = ctx.t;
      if (request < 0) {
        ctx.setPrompt({ say: "", sub: "⚡" });
        return;
      }
      const w = rd.options[request];
      ctx.setPrompt({ say: w.es, sub: byEar(w.id) ? w.es : rd.options.some(isNumber) ? `🎧  ${w.es}` : `🎧${request + 1}  ${w.es}` });
      ctx.say(w.es);
    }
    const turns = (w: { es: string }) => isSide(w.es) || isSide(w.es, true); // "derecha", "arriba"
    function start() {
      show = 0; // whatever was shown belongs to the last board: a new board never starts with its answers drawn
      rd = ctx.round(level >= 6 ? 5 : links, { speak: false });
      // A fifth decoy may never take the actual target off the playable board, nor a word that has a side of its own ("derecha").
      if (rd.options.length > 4 && (rd.options[4] === rd.target || turns(rd.options[4]))) {
        const options = rd.options.slice();
        let to = options.findIndex((w, k) => k < 4 && w !== rd.target && !turns(w));
        if (to < 0 && options[4] === rd.target) to = 0; // four directions and one other word: the word that is asked for comes first
        if (to >= 0) [options[to], options[4]] = [options[4], options[to]];
        rd = { ...rd, options };
      }
      request = rd.options.indexOf(rd.target);
      pulse = guide = -1;
      train = 0;
      announce();
      cursor = 0;
      stops.clear();
      visited.clear();
      fault = buffered = -1;
      trip = express = celebration = 0;
      ends.fill(-1);
      owner.fill(-1);
      paid.fill(0);
      cut = false;
      night = 0;
      live = -1;
      board++;
      // Peel concentric blocks into one continuous, non-crossing route.
      // Rotate and mirror the street plan between boards.
      const order: number[] = [];
      function block(x: number, y: number) {
        if (size === streets && (district + board) % 2 === 0) [x, y] = [y, x];
        if ((level + board) % 2) x = size - 1 - x;
        if ((district + board) % 3 === 0) y = streets - 1 - y;
        order.push(y * size + x);
      }
      // Cut one Hamiltonian walk into independent circuits. The whole map
      // always has a solution, including after mirrors and street closures.
      if (level === 1 || level === 4 || level === 7) {
        for (let y = 0; y < streets; y++)
          for (let x = 0; x < size; x++) block(y % 2 ? size - x - 1 : x, y);
      } else if (level === 2 || level === 6 || level === 9) {
        for (let x = 0; x < size; x++)
          for (let y = 0; y < streets; y++) block(x, x % 2 ? streets - y - 1 : y);
      } else for (let l = 0, r = size - 1, bottom = streets - 1; l <= bottom; l++, r--, bottom--) {
        for (let x = l; x <= r; x++) block(x, l);
        if (l === bottom) break;
        for (let y = l + 1; y <= bottom; y++) block(r, y);
        for (let x = r - 1; x >= l; x--) block(x, bottom);
        for (let y = bottom - 1; y > l; y--) block(l, y);
      }
      barriers.clear();
      valves.clear();
      load = count = surge = 0;
      if ((level + board) % 3 === 0) order.reverse();
      if (board % 3 === 2)
        for (let k = 0; k < N; k++) order[k] = Math.floor(order[k] / size) * size + size - 1 - (order[k] % size);
      // Exchange the tail at an adjacent street. This folds the later
      // districts into doglegs without joining two non-neighbouring cells.
      if (level >= 5) for (let n = 0; n < level - 3 + board; n++) {
        const tip = last(order);
        for (let k = 0; k < N - 2; k++) {
          const h = (k + n * 7 + board) % (N - 2), v = order[h];
          if (Math.abs(tip % size - v % size) + Math.abs(Math.floor(tip / size) - Math.floor(v / size)) !== 1) continue;
          order.splice(h + 1, N, ...order.slice(h + 1).reverse());
          break;
        }
        order.reverse();
      }
      if (level >= 2) {
        barriers.add(order.shift()!);
        barriers.add(order.pop()!);
        for (const j of barriers) owner[j] = -2;
      }
      repair = level >= 7 && board % 2 === 1;
      // The wires end wherever the streets lead them. So the streets are dealt to the words, not the words to the streets: "derecha" gets the one that ends furthest to the right.
      let cuts = Array.from({ length: links }, (_, i) => order.slice(Math.floor((i * order.length) / links), Math.floor(((i + 1) * order.length) / links)));
      if (rd.sides) cuts = placed(cuts, (a) => X(last(a)), (a) => Y(last(a)), rd.options.slice(0, links).map((w) => w.es));
      // The fifth picture beyond "derecha", or itself a "derecha" that is not the last on the right: then this board has four.
      const beyond = (w: { es: string }, x: number, y: number) => isSide(w.es) * x > 0 || isSide(w.es, true) * y > 0;
      const past = (j: number) => cuts.some((a, i) => beyond(rd.options[i], X(j) - X(last(a)), Y(j) - Y(last(a))) || beyond(rd.options[4], X(last(a)) - X(j), Y(last(a)) - Y(j)));
      decoy = rd.options.length > 4 ? ([...barriers].find((j) => !past(j)) ?? -1) : -1;

      paths = [];
      route = [];
      for (let i = 0; i < links; i++) {
        const a = cuts[i];
        if (level >= 3 && a.length > 3) valves.set(a[2], a[1]);
        if (level >= 4) stops.add(a[a.length - 2]);
        if (level >= 8) stops.add(a[1]);
        // Snow insulates the middle relay. It needs a continuous approach.
        if (repair && a.length > 6) valves.set(a[3], a[2]);
        if (level === 9 && a.length > 6) valves.set(a[4], a[3]);
        if (level === 10 && a.length > 6) valves.set(a[5], a[4]);
        const w = rd.options[i];
        tint[i] = power[(i + district) % 4];
        widths[i] = Math.min(20, 6 + w.es.length * 1.4);
        route.push(a);
        paths.push([]);
        ends[a[0]] = i;
        ends[last(a)] = i + 4;
      }
    }
    ctx.goal = Math.ceil(ctx.goal / links) * links;
    start();
    ctx.manualEnd = true;
    onSurge(ctx, () => {
      freeze = aid = 12;
      night = 0;
    });
    function clear(i: number) {
      for (const j of paths[i]) {
        owner[j] = -1;
        count--;
      }
      paths[i].length = 0;
    }
    // A hand-drawn detour can strand the next feeder. Only restore the
    // already-paid cables, and only when they obstruct the requested route.
    function reroute(i: number) {
      if (!route[i].some((j) => owner[j] >= 0 && owner[j] !== i)) return;
      for (let h = 0; h < links; h++) if (paid[h] && h !== i) clear(h);
      for (let h = 0; h < links; h++) {
        if (!paid[h] || h === i) continue;
        for (const j of route[h]) {
          paths[h].push(j);
          owner[j] = h;
          count++;
        }
      }
      cut = true;
      ctx.sfx("gear", { vol: 0.48 });
    }
    function trace(j: number) {
      if (trip > 0) return;
      if (j >= 0 && live >= 0 && j === decoy) {
        const k = last(paths[live]);
        if (Math.abs((j % size) - (k % size)) + Math.abs(Math.floor(j / size) - Math.floor(k / size)) === 1) {
          short(j, live);
          night += 0.08;
          clear(live);
          live = -1;
        }
        return;
      }
      if (j < 0 || live < 0 || owner[j] === -2) return;
      const i = live,
        p = paths[i],
        k = last(p);
      if (j === k) return;
      if (owner[j] === i) {
        while (last(p) !== j) {
          owner[p.pop()!] = -1;
          count--;
        }
        wireSound(j, "close");
        cut = true;
        return;
      }
      if (Math.abs((j % size) - (k % size)) + Math.abs(Math.floor(j / size) - Math.floor(k / size)) !== 1) return;
      if (owner[j] >= 0) return;
      if (valves.has(j) && valves.get(j) !== k) {
        ctx.fx.burst(X(j), Y(j), "#ffac48", 12);
        wireSound(j, "tick");
        return;
      }
      if (ends[j] >= 0 && ends[j] !== i + 4) {
        if (ends[j] >= 4) {
          short(j, i);
          clear(i);
          live = -1;
          cut = true;
        }
        return;
      }
      p.push(j);
      owner[j] = i;
      count++;
      if (stops.has(j) && !visited.has(j)) {
        visited.add(j);
        express = Math.min(2, express + 1);
        freeze = Math.max(freeze, 3);
        wireSound(j, "flip", 5);
      } else if (ends[j] < 0) wireSound(j, "pop", Math.min(6, p.length - 2));
      if (ends[j] === i + 4) {
        if (!paid[i]) {
          if (++load === 3 && !cut) {
            freeze = 4;
            bonus++;
            ctx.extraCoins++;
            ctx.sfx("power", { vol: 0.58 });
            ctx.fx.burst(360, 228, "#ffd85a", 34);
          }
          if (festival && !cut && load === links) {
            ctx.extraCoins += 2;
            ctx.sfx("bell", { vol: 0.43 });
          }
          if (load >= 4 && surge > 0 && cut) night += 0.12;
          surge = 2;
          if (++clean >= 4 && ctx.lives < fullLives && restored < Math.ceil(ctx.goal / 8)) {
            ctx.lives++;
            restored++;
            clean = 0;
            ctx.sfx("power", { vol: 0.52 });
            ctx.fx.burst(X(j), Y(j), "#63ffca", 22);
          }
          ctx.answer(true, X(j), Y(j), rd.options[i], undefined, unpaid());
          pulse = i;
          train = 1.55;
          paid[i] = 1;
          request = -1;
          // Route power to the opposite feeder first so a sweep along
          // the streets cannot complete a board by following the last wire.
          const side = (district + board) % 2 ? 3 : 1;
          for (const shift of links === 3 ? (i === 2 ? [1, 2] : [2, 1]) : [2, side, 4 - side]) {
            const next = (i + shift) % links;
            if (!paid[next]) {
              request = next;
              break;
            }
          }
          announce();
          night = Math.max(0, night - 0.12);
        }
        live = -1;
        if (owner.indexOf(-1) < 0 && paths.every((q, h) => last(q) === last(route[h]))) {
          ctx.sfx("field", { vol: 0.65 });
          if (!cut) {
            bonus += 3;
            ctx.extraCoins += 3;
            ctx.fx.burst(360, 520, "#ffd85a", 42);
          }
          ctx.celebrating = ctx.progress >= ctx.goal;
          celebration = ctx.progress >= ctx.goal ? 3.15 * ctx.speed : 1.7;
          wait = celebration;
          if (festival || ctx.progress >= ctx.goal) ctx.sfx("train", { vol: 0.55 });
          ctx.fx.confetti(720);
        } else if (request < 0 && paths.every((p, h) => last(p) === last(route[h]))) {
          // A shortcut can strand dark blocks. Keep every earned answer,
          // reopen only the cables that need rerouting and show the detour.
          for (let h = 0; h < links; h++)
            if (paths[h].length !== route[h].length || paths[h].some((v, j) => v !== route[h][j])) clear(h);
          ctx.sfx("gear");
          freeze = show = 6;
          guide = paths.findIndex((p) => !p.length);
        }
      }
    }
    /** A cable the game draws by itself: only the one asked for after 💡, or all of them when every answer is in and only the way is wrong. */
    const given = (i: number): boolean => (ctx.hintOn && (i === request || request < 0)) || (show > 0 && request < 0);
    /** ⚡ leaves two pictures to choose from: the right one and one wrong one. */
    const grey = (i: number): boolean => aid > 0 && request >= 0 && i !== request && i !== [4, 3, 2, 1, 0].find((k) => k !== request && !paid[k] && (k < links || (k === 4 && decoy >= 0)));
    function cableLine(g: CanvasRenderingContext2D, a: number[]) {
      if (a.length < 2) return;
      for (let h = 0; h < a.length; h++) {
        const j = a[h],
          k = ends[j] < 0 ? j : a[h === 0 ? 1 : h - 1];
        g.lineTo(X(j) + (X(k) - X(j)) * 0.47, Y(j) + (Y(k) - Y(j)) * 0.47);
      }
    }
    const unpaid = () => paid.filter((v, k) => !v && !grey(k)).length + Number(decoy >= 0 && !grey(4));
    function short(j: number, i: number) {
      if (paid[i] || trip > 0) return;
      trip = 0.68 * ctx.speed;
      clean = 0;
      heldEnd = -1;
      fault = j;
      express = 0;
      ctx.answer(false, X(j), Y(j), rd.options[i], undefined, unpaid());
      for (const a of paths[i]) ctx.fx.burst(X(a), Y(a), "#ff7150", 7);
      ctx.fx.burst(X(j), Y(j), "#ff675a", 22);
      tracing = false;
      armed = -1;
      load = 0;
    }
    function begin(j: number) {
      if (j < 0 || wait > 0 || trip > 0) return;
      tracing = true;
      const i = ends[j];
      if (i >= 0 && i < links) {
        if (paid[i] && request >= 0) return;
        if (!paid[i] && i !== request && request >= 0) {
          short(j, request);
          if (live >= 0) clear(live);
          live = -1;
          return;
        }
        if (!byEar(rd.options[i].id)) ctx.say(rd.options[i].es);
        if (live >= 0 && live !== i) clear(live);
        if (paths[i].length) cut = true;
        clear(i);
        reroute(i);
        live = i;
        wireSound(j, "flip");
        paths[i].push(j);
        owner[j] = i;
        count++;
      } else trace(j);
    }
    // A destination tap sends current as far as the next bend. Manual
    // dragging, backtracking and the directional cursor remain free-form.
    function contact(j: number) {
      if (j < 0 || wait > 0) return;
      if (trip > 0) {
        // Suppress a repeated slip on the same blown fuse, keep a new choice.
        if (j !== fault && ends[j] >= 0) buffered = j;
        return;
      }
      // A decoy is a choice even when tapped before laying any wire.
      const k = j === decoy ? 4 : ends[j] - 4;
      if (k === 4 && request < 0) return;
      if (k < 0) {
        if (live >= 0 && ends[j] < 0) {
          const start = last(paths[live]);
          if (sameRow(start, j) || start % size === j % size) {
            const inc = (sameRow(start, j) ? 1 : size) * Math.sign(j - start);
            if (inc)
              for (let a = start + inc; a !== j + inc && live >= 0; a += inc) {
                trace(a);
                if (live < 0 || last(paths[live]) !== a) break;
              }
            return;
          }
        }
        begin(j);
        return;
      }
      if (paid[k] && request >= 0) return;
      if (request >= 0 && request !== k) {
        short(j, request);
        if (live >= 0) clear(live);
        live = -1;
        return;
      }
      const r = route[k];
      if (live !== k || paths[k].some((v, n) => v !== r[n])) begin(r[0]);
      if (live !== k) return;
      // A lit relay buys one extra straight. Spend it only at a bend.
      let extra = express > 0;
      for (let h = paths[k].length; h < r.length && live === k; h++) {
        trace(r[h]);
        if (live !== k || last(paths[k]) !== r[h]) break;
        if (h + 1 < r.length && r[h + 1] - r[h] !== r[h] - r[h - 1]) {
          if (!extra) break;
          express--;
          extra = false;
          ctx.sfx("warp", { vol: 0.38 });
        }
      }
      if (live === k) {
        if (ctx.ptr.down) {
          heldFor = 0;
          heldEnd = j;
        }
        armed = k;
        cursor = last(paths[k]);
      }
    }
    return {
      update(dt) {
        // Hold the destination to wind the train round bends. Moving off
        // the station immediately hands control back to free tracing.
        if (heldEnd >= 0 && ctx.ptr.down && armed === live && live >= 0 &&
            (heldFor += dt) >= 0.36 * ctx.speed) contact(heldEnd);
        if (trip > 0) {
          trip = Math.max(0, trip - dt);
          // A miss clears the engine prompt, but this wire is still due.
          // Restore the speaker without interrupting the spoken correction.
          if (!trip && request >= 0 && !paid[request]) {
            const word = rd.options[request].es;
            ctx.setPrompt({ say: word, sub: word });
          }
        }
        if (!trip && buffered >= 0) {
          const j = buffered;
          buffered = -1;
          contact(j);
        }
        train = Math.max(0, train - dt);
        if (wait > 0) {
          if ((wait -= dt) <= 0) {
            if (ctx.progress >= ctx.goal) ctx.finish(true);
            else start();
          }
          return;
        }
        surge -= dt;
        freeze -= dt;
        show -= dt;
        aid -= dt;
        if (tracing && live >= 0 && freeze <= 0 && ctx.t - asked > 5) {
          const old = night;
          night += dt / (42 - level * 1.6);
          if (old < 0.8 && night >= 0.8) ctx.sfx("clock");
        }
        if (night >= 1) {
          night = 0;
          ctx.hurt(360, 490);
        }
      },
      draw(g) {
        const city = scene(g, land, 0, { bottom: stage.b });
        if (!city) { g.fillStyle = "#0b162e"; g.fillRect(0, 0, 720, 1000); }
        const lit = count / (N - barriers.size);
        const unit = 700 / columns(), dy = pitch(), roof = top() - 6, side = Math.min(unit, dy);
        const room = stage.wide ? side : Math.min(unit, dy * 1.27);
        const plate = stage.wide ? dy * 0.74 : room * 0.84;
        if (!stage.wide) village(g, roof, lit);
        const paved = ground(g, surface, 10, top(), 700, dy * rows(), { size: 420, ox: level === 2 || level === 8 ? ctx.t * 11 : 0, dim: 0.19 });
        for (let j = 0; j < N; j++) {
          const x = X(j),
            y = Y(j),
            e = ends[j];
          const energized = owner[j] >= 0;
          g.fillStyle = energized ? tint[owner[j]] + "63" : night > j / N ? "#101b31e6" : roofs[district] + (paved ? "70" : "");
          g.strokeStyle = energized ? tint[owner[j]] + "be" : "#dbf4ff5c";
          g.lineWidth = 2;
          rr(g, x - unit / 2 + 2, y - dy / 2 + 2, unit - 4, dy - 4, 11);
          g.fill();
          g.stroke();
          if (e < 0 && owner[j] === -1 && !valves.has(j) && !stops.has(j)) {
            // Recessed sockets make the empty routing cells read as places to play.
            const r = side * 0.09;
            g.fillStyle = "#0911249c";
            g.beginPath();
            g.arc(x, y, r, 0, Math.PI * 2);
            g.fill();
            g.strokeStyle = "#cbf4ff75";
            g.stroke();
          }
          if (stops.has(j)) {
            const hot = visited.has(j);
            art(g, hot ? "e-bulb" : "e-battery", x, y, side * (hot ? 0.43 : 0.52), { alpha: hot ? 0.65 : 1 });
          }
          if (j === decoy) {
            const w = rd.options[4];
            ctx.item(g, w, w.emoji ? "w2p" : "w2e", x, y, plate, { box: room * 0.91, alpha: grey(4) ? 0.25 : 1 });
            continue;
          }
          if (owner[j] === -2) {
            if (fill(g, skyline, x - unit * 0.42, y - dy * 0.4, unit * 0.84, dy * 0.8)) continue;
            g.fillStyle = "#748392";
            g.fillRect(x - 25, y - 26, 50, 48);
            g.fillStyle = "#0e2134";
            g.fillRect(x - 11, y, 22, 22);
            continue;
          }
          if (valves.has(j)) {
            const step = j - valves.get(j)!;
            const d = turned() ? Math.abs(step) === 1 ? step * size : step / size : step;
            txt(g, d === 1 ? "→" : d === -1 ? "←" : d > 0 ? "↓" : "↑", x, y, { size: side * 0.55, color: "#ffed98", stroke: "#40221a", sw: 5 });
          }
          if (e >= 0) {
            if (e < 4 && !fill(g, "tile", x - unit * 0.47, y - dy * 0.47, unit * 0.94, dy * 0.94)) {
            g.fillStyle = e < 4 ? (request === e ? "#86ffe6" : "#ffdc8c") : "#e2f4ff";
            rr(g, x - unit * 0.46, y - dy * 0.46, unit * 0.92, dy * 0.92, 14);
            g.fill();
            }
            // Keep the starting socket above the painted tile, including
            // on narrow boards. Never highlight the matching destination.
            if (e < 4 && (e === request || (request < 0 && e === guide))) {
              const edge = Math.min(unit, dy);
              const width = Math.min(8, edge * 0.075);
              rr(g, x - unit * 0.45, y - dy * 0.45, unit * 0.9, dy * 0.9, 14);
              g.strokeStyle = "#063343";
              g.lineWidth = width + 4;
              g.stroke();
              g.strokeStyle = "#53ffe4";
              g.lineWidth = width * (0.85 + 0.15 * Math.sin(ctx.t * 7));
              g.stroke();
            }
            if (e >= 4 && paid[e - 4] && request >= 0 && (pulse !== e - 4 || train <= 0)) {
              fill(g, skyline, x - unit * 0.4, y - dy * 0.38, unit * 0.8, dy * 0.76);
              art(g, "lamp", x + unit * 0.27, y + dy * 0.22, side * 0.35);
              continue;
            }
            const w = rd.options[e % 4];
            if (e < 4 && !byEar(w.id) && rd.options.some(isNumber)) { // the words are numbers: a socket called 4 beside the word "uno" is a riddle, so it only wears the headphones
              txt(g, "🎧", x, y, { size: plate * 0.7, color: "#145069" });
              continue;
            }
            if (e < 4 && !byEar(w.id)) {
              // A cable source is not a replay button. Give each sound
              // terminal a stable identity without drawing any answer path.
              txt(g, "🎧", x - room * .1, y, { size: plate * 0.6, color: "#145069" });
              const numberX = x + room * .23;
              if (e === request) {
                g.fillStyle = "#145069";
                g.beginPath();
                g.arc(numberX, y, room * .195, 0, Math.PI * 2);
                g.fill();
              }
              txt(g, String(e + 1), numberX, y, { size: room * .32, color: e === request ? "#fff" : "#41260e" });
              continue;
            }
            ctx.item(g, w, e < 4 ? "p2w" : w.emoji ? "w2p" : "w2e", x, y, plate, { box: room * (e < 4 ? 0.79 : 0.91), bare: e < 4 && hasArt("tile"), alpha: e >= 4 && !paid[e - 4] && grey(e - 4) ? 0.25 : 1 });
          }
        }
        g.lineCap = "round"; // a cable has a round end, not a cut block
        for (let i = 0; i < links; i++) {
          const a = given(i) ? route[i] : paths[i];
          if (a.length > 1) {
            g.strokeStyle = "#060e23";
            g.lineWidth = widths[i] + 8;
            g.beginPath();
            cableLine(g, a);
            g.stroke();
          }
          if (repair && !paths[i].length && !given(i) && paid[i]) {
            // a torn wire hangs from every picture: it shows where the cable ends, never which word it belongs to
            const wire = route[i];
            g.strokeStyle = "#466c84";
            g.lineWidth = 6;
            g.beginPath();
            for (let h = 1; h < wire.length - 1; h++) {
              if (h < wire.length / 2) g.moveTo(X(wire[h]), Y(wire[h]));
              else g.lineTo(X(wire[h]), Y(wire[h]));
            }
            g.stroke();
          }
          g.strokeStyle = tint[i];
          g.lineWidth = widths[i];
          g.lineJoin = "round";
          g.beginPath();
          cableLine(g, a);
          g.stroke();
          if (a.length > 1) {
            g.strokeStyle = "#ffffffaa";
            g.lineWidth = 2.5;
            g.stroke();
          }
        }
        if (train > 0 && pulse >= 0) {
          const track = paths[pulse];
          if (track.length > 2) {
            const progress = 1 + (1 - train / 1.55) * (track.length - 3);
            for (let h = 2; h >= 0; h--) {
              const f = progress - h * 0.44;
              if (f < 1) continue;
              const m = Math.floor(f), j = track[m], k = track[m + 1];
              const x = X(j) + (X(k) - X(j)) * (f - m);
              const y = Y(j) + (Y(k) - Y(j)) * (f - m);
              art(g, h ? "e-sparkles" : "loco", x, y, side * (h ? 0.31 : 0.61), { wide: true, rot: Math.atan2(Y(k) - Y(j), X(k) - X(j)) });
            }
          }
        }
        if (fault >= 0) {
          g.strokeStyle = trip > 0 ? "#ff7141" : "#ed4836";
          g.lineWidth = 7;
          rr(g, X(fault) - unit * 0.45, Y(fault) - dy * 0.46, unit * 0.9, dy * 0.92, 14);
          g.stroke();
        }
        if (live >= 0 && armed === live) {
          const r = route[live], j = last(paths[live]), n = r[paths[live].length];
          if (n !== undefined && r[paths[live].length - 1] === j) {
            const u = 0.14 + 0.23 * ((ctx.t * 1.8) % 1);
            g.fillStyle = "#fff6b2";
            g.beginPath();
            g.arc(X(j) + (X(n) - X(j)) * u, Y(j) + (Y(n) - Y(j)) * u, 9, 0, 7);
            g.fill();
          }
        }
        if (armed >= 0 && live === armed) {
          const v = last(paths[live]),
            end = last(route[live]);
          g.strokeStyle = tint[live];
          g.lineWidth = 6;
          rr(g, X(end) - unit * 0.47, Y(end) - dy * 0.47, unit * 0.94, dy * 0.94, 13);
          g.stroke();
          g.strokeStyle = "#fff";
          g.lineWidth = 4;
          g.beginPath();
          g.arc(X(v), Y(v), 14 + Math.sin(ctx.t * 7) * 4, 0, 7);
          g.stroke();
          // Show the next turn only after the destination was chosen.
          const nextCell = route[live][paths[live].length];
          if (nextCell != null) {
            const dx = X(nextCell) - X(v), dy = Y(nextCell) - Y(v);
            const phase = 0.24 + 0.14 * Math.sin(ctx.t * 6);
            txt(g, dx ? dx > 0 ? "→" : "←" : dy > 0 ? "↓" : "↑",
              X(v) + phase * dx, Y(v) + phase * dy, { size: side * 0.43, color: "#ffffff", stroke: "#142343", sw: 5 });
          }
        }
        if (keyed) {
          g.lineWidth = 4;
          g.strokeStyle = "#ffcb42";
          rr(g, X(cursor) - unit * 0.47, Y(cursor) - dy * 0.47, unit * 0.94, dy * 0.94, 11);
          g.stroke();
        }
        if (wait > 0 && finalBoard()) {
          // Once the final word lands, the district replaces the switchboard.
          const f = 1 - wait / celebration;
          g.save();
          g.globalAlpha = Math.min(1, f * 3);
          scene(g, level === 10 ? (stage.wide ? "palgate-l" : "palgate-p") : land, 0, { rise: f });
          village(g, stage.b - 180 * Math.min(1, f * 3), Math.min(1, f * 2));
          const rail = stage.b - 100;
          art(g, "loco", -90 + f * 910, rail, 125, { wide: true });
          if (festival) {
            art(g, level === 10 ? "r-sungate" : "r-castle", 360, rail - 75, Math.min(330, f * 570), { at: 1 });
            for (let h = 0; h < 8; h++) art(g, "e-sparkles", 360 + Math.cos(h * Math.PI / 4) * f * 330, rail - 260 + Math.sin(h * Math.PI / 4) * f * 190, 58);
          }
          g.restore();
        }
        if (stage.wide) {
          g.fillStyle = "#fc784d";
          g.fillRect(10, stage.b - 5, night * 700, 5);
          return;
        }
        g.fillStyle = "#09152deb";
        rr(g, 10, 921, 700, 74, 20);
        g.fill();
        if (express) art(g, "e-battery", 620, 956, 58);
        txt(g, "⚡ " + count + " / " + (N - barriers.size) + "    ★ " + bonus, 159, 964, {
          size: 29,
          color: "#96fff2",
        });
        g.fillStyle = "#fc784d";
        g.fillRect(40, 928, night * 640, 10);
      },
      dir(d) {
        keyed = true;
        const j = cursor + (turned()
          ? { up: -1, down: 1, left: -size, right: size }
          : { up: -size, down: size, left: -1, right: 1 })[d];
        if (j < 0 || j >= N || Math.abs((j % size) - (cursor % size)) > 1) return;
        cursor = j;
        if (live >= 0) trace(cursor);
      },
      act() {
        if (trip > 0 || wait > 0) return;
        if (live >= 0) {
          clear(live);
          live = -1;
        } else contact(cursor);
      },
      replay() {
        if (request >= 0) ctx.say(rd.options[request].es);
      },
      dbg: () => ({ /** cables drawn by the game that give an answer away (must be 0 without 💡) */ leak: ctx.hintOn ? 0 : [0, 1, 2, 3].filter((i) => given(i) && !paid[i]).length, cursor, request, live, route, paths, paid: Array.from(paid), wait, size, turned: turned(), age: ctx.t - asked }),
      down(p) {
        keyed = false;
        touched = cell(p.x, p.y);
        contact(touched);
      },
      move(p) {
        if (ctx.ptr.down && live >= 0) {
          const j = cell(p.x, p.y),
            k = last(paths[live]);
          // The destination is still held. Tiny movements inside its cell
          // must not draw a straight shortcut from the last bend through
          // another picture. Only leaving the cell starts free tracing.
          if (heldEnd >= 0 && j === heldEnd) return;
          heldEnd = -1;
          if (j >= 0 && j !== k && (j % size === k % size || Math.floor(j / size) === Math.floor(k / size))) {
            const inc = (j % size === k % size ? size : 1) * Math.sign(j - k);
            for (let h = k + inc; h !== j + inc && live >= 0; h += inc) {
              trace(h);
              if (live >= 0 && last(paths[live]) !== h) break;
            }
          }
        }
      },
      cancel() { heldEnd = touched = -1; },
      up(p) {
        const j = cell(p.x, p.y);
        heldEnd = -1;
        if (j !== touched) trace(j);
        touched = -1;
      },
      hint() {
        freeze = 6;
      },
      solve() {
        if (wait > 0) return;
        if (live < 0) {
          if (ctx.t - asked < 4) return;
          const i = request >= 0 ? request : paths.findIndex((a, k) => last(a) !== last(route[k]));
          if (i >= 0) begin(route[i][0]);
          else if (owner.includes(-1)) for (let k = 0; k < 4; k++) clear(k);
        } else trace(route[live][paths[live].length]);
      },
    };
  },
});

/* 14 ─ DELETREA: build the heard word from scrambled letters ────────────── */
export const deletrea: GameDef = mission({
  id: "deletrea",
  mechanic: "spell",
  name: { es: "Deletrea la Palabra", en: "Spell the Word" },
  icon: "🔤",
  howto: { es: "Escucha la palabra. Toca las letras en orden.", en: "Listen to the word. Tap the letters in order." },
  goal: 8,
  theme: "castle",
  make(ctx) {
    const scenery = setPiece("deletrea", tier(ctx));
    type Tile = { ch: string; x: number; y: number; used: boolean; shake: number };
    let rd!: Round,
      word: string[] = [],
      filled = 0,
      tiles: Tile[] = [],
      focus = false,
      wait = 0,
      reveal = false;
    const rank = tier(ctx);
    const level = ctx.level;
    const shaft = Math.min(4, Math.floor((level - 1) / 2));
    const [world, shelf, prize] = [
      ["g8", "ram", "e-hook"], ["mine", "platwood", "gemblue"],
      ["waterworks", "platsteel", "r-buoy"], ["peaks", "platsnow", "ice"],
      ["volcano", "platlava", "gemred"], ["jungle", "platgrass", "r-firefly"],
      ["cave", "platstone", "crystal"], ["lab", "platsteel", "e-battery"],
      ["planet", "platcloud", "r-manastar"], ["palace", "platbrass", "key"],
    ][level - 1];
    const columns = [5,4,5,6,4,5,6,5,4,6][level-1];
    const spaces = new Set<number>();
    let keyboard = 96, pressure = 0, brake = 0, snap = 0, earned = 0;
    let progressY = 0;
    const transfer = [0,0,0,0,1,2,0,3,2,1][level-1];
    const boostX = () => side() === 121 ? 599 : 121;
    const ink = ["#ffcb68", "#65e7ff", "#cba6ff", "#abff96", "#ff7174"][shaft];
    const suit = uniform();
    let step = 0,
      lift = 0,
      crack = 0;
    const side = () => (transfer ? Math.floor(filled / transfer) % 2 : Number(level === 2 || level === 4)) ? 599 : 121;
    const height = () => 430 - (123 * filled) / word.length;
    const queue: Tile[] = [];
    const hot = (tile: Tile) =>
      tiles[flame] === tile || (shaft >= 3 && tiles[(flame + Math.floor(tiles.length / 2)) % tiles.length] === tile);
    let mimic: Tile | undefined,
      flooded = false,
      glow = false,
      finalRoom = false;
    let boostJump = 0,
      leap = false,
      flame = 0,
      trap = 0,
      light = 0;
    let runner = 66,
      feet = 852,
      target: Tile | undefined,
      cargo: Tile | undefined,
      travel = 0,
      from = 66,
      floor = 852,
      stone = 0,
      veil = 0,
      boost = 0,
      guard = 0;
    onSurge(ctx, () => {
      boost = 7;
      stone = 0;
    });

    // Pressure belongs to the winch. Spend it on a risky key or keep it
    // through the next word. It never submits a letter for the player.
    function release() {
      if (boostJump > 0 || wait > 0) return;
      leap = true;
      light = 3;
      boostJump = 4;
      if (pressure >= 3) {
        pressure = 0;
        brake = 4;
        stone = Math.max(0, stone - 0.35);
        ctx.fx.burst(boostX(), 344, ink, 22);
        ctx.sfx(flooded ? "wave" : "hydraulic", { vol: 0.62 });
      } else ctx.sfx("jump");
    }
    function selectTile(tile: Tile) {
      if (wait > 0 || reveal) return;
      // With repeated letters a second tap on the same key can use the
      // next matching physical tile while the first is still travelling.
      if (tile === target || queue.includes(tile)) {
        const spare = tiles.find(q => !q.used && q !== target && q.ch === tile.ch && !queue.includes(q));
        if (!spare) return;
        tile = spare;
      }
      if (tile.used) return;
      if (target || cooling > 0) {
        if (!queue.includes(tile)) {
          queue.push(tile);
          ctx.sfx("tick", { vol: 0.35, pan: tile.x / 360 - 1 });
        }
        return;
      }
      ctx.sfx("chain", { vol: 0.4, pan: tile.x / 360 - 1 });
      leap = light > 0;
      move(tile);
    }
    function move(x: Tile) {
      target = x;
      travel = 0;
      from = runner;
      floor = feet;
    }

    let cooling = 0,
      cursor = 0,
      called = 0;
    const spawn = () => {
      rd = ctx.round(3, { speak: false });
      called = ctx.t;
      cursor = 0;
      focus = false;
      // The listening pause can hold the first frame for a long time.
      // Retire the previous win before drawing the new switch.
      earned = snap = 0;
      ctx.setPrompt({ say: rd.target.es, sub: "♫" });
      ctx.say(rd.target.es);
      mimic = undefined;
      finalRoom = ctx.progress === ctx.goal - 1;
      word = Array.from(rd.target.es.replace(/\s/g, ""));
      flooded = level === 3 || level === 4 || (level >= 6 && (ctx.progress + rank) % 3 === 0);
      spaces.clear();
      let letters = 0;
      for (const ch of rd.target.es) {
        if (/\s/.test(ch)) spaces.add(letters);
        else letters++;
      }
      trap = 0;
      flame = 0;
      light = 0;
      stone = 0;
      queue.length = 0;
      lift = step = crack = 0;
      filled = 0;
      runner = side();
      feet = 430;
      guard = 0;
      const keys = word.slice();
      for (const w of rd.options)
        if (w !== rd.target && keys.length < 12) {
          const extra = Array.from(w.es).find((ch) => !word.includes(ch) && ch.trim());
          if (extra) keys.push(extra);
        }
      // Repeated or single letters still need a distinct, selectable wrong tile.
      if (keys.every((k) => k === keys[0])) keys.push(keys[0] === "a" ? "e" : "a");

      reveal = false;
      const per = Math.min(keys.length, Math.max(columns, Math.ceil(keys.length / 3)));
      keyboard = Math.min(96, Math.floor(676 / per) - 3);
      tiles = shuffle(keys.map((ch, i) => ({ ch, i }))).map((o, k) => {
        const row = Math.floor(k / per),
          inRow = Math.min(per, keys.length - row * per),
          col = k % per;
        return {
          ch: o.ch,
          x: 360 + (col - (inRow - 1) / 2) * Math.min(112, 676 / per),
          y: 624 + row * 103,
          used: false,
          shake: 0,
        };
      });

    };
    spawn();
    const tap = (t: Tile) => {
      if (ctx.over || cooling > 0 || wait > 0 || t.used || reveal) return;
      if (t.ch === word[filled]) {
        stone = Math.max(0, stone - 0.025);
        cooling = 0.1;
        t.used = true;
        filled++;
        step = 0.36;
        runner = side();
        feet = height();
        ctx.sfx("pop", { vol: 0.5, pitch: filled % 6, pan: runner / 360 - 1 });
        ctx.fx.burst(runner, feet, ink, 12);
        if (filled % 3 === 0) {
          pressure = Math.min(3, pressure + 1);
          boostJump = Math.max(0, boostJump - 1);
          light = 2.5;
          stone = Math.max(0, stone - 0.13);
          ctx.sfx("jump");
        }
        if (filled >= word.length) {
          pressure = Math.min(3, pressure + 1);
          glow = ctx.combo >= 2;
          if (brake > 0) {
            ctx.extraCoins += 2;
            ctx.fx.burst(boostX(), 340, "#fff2a2", 24);
          }
          ctx.answer(true, 360, 495, undefined, undefined, new Set(tiles.map(t => t.ch)).size);
          lift = 1.2;
          ctx.sfx("gear", { vol: 0.52 });
          earned = 1.1;
          if (finalRoom) {
            ctx.fx.confetti(720);
            ctx.sfx("harp", { vol: 0.62 });
          }
          ctx.setPrompt({ say: "", es: rd.target.es });
          if (stone < 0.55) {
            ctx.sfx("coin", { vol: 0.48, delay: 0.15 });
            ctx.extraCoins++;
            ctx.fx.burst(360, 345, ink, 35);
          }
          wait = 1.1;
        }
      } else {
        guard = 3;
        mimic = t;

        stone = 0.1;
        t.shake = 0.4;
        pressure = Math.max(0, pressure - 1);
        ctx.answer(false, t.x, t.y, undefined, undefined, new Set(tiles.filter(t => !t.used).map(t => t.ch)).size);
        cooling = 0.6;
        wait = 1.7;
        crack = 1.7;
        reveal = true;
        queue.length = 0;
        ctx.fx.burst(side(), height(), "#ff5831", 35);
        ctx.setPrompt({ say: "", es: rd.target.es });
      }
    };
    return {
      update(dt) {
        earned = Math.max(0, earned - dt);
        brake = Math.max(0, brake - dt);
        snap = Math.max(0, snap - dt);
        const climb = Math.min(1, (ctx.progress + (wait > 0 ? 0 : filled / word.length)) / ctx.goal);
        progressY += (climb - progressY) * Math.min(1, dt * 4);
        cooling -= dt;
        step = Math.max(0, step - dt);
        lift = Math.max(0, lift - dt);
        crack = Math.max(0, crack - dt);
        if (queue.length && !target && cooling <= 0) {
          const tile = queue.shift()!;
          if (tiles.includes(tile)) selectTile(tile);
        }
        guard -= dt;
        if (guard <= 0) mimic = undefined;
        light -= dt;
        boostJump -= dt;
        if (wait <= 0 && boost <= 0 && brake <= 0 && filled > 0 && level > 1) {
          trap += dt;
          if (trap >= 3.8) {
            trap = 0;
            flame = (flame + [1, 2, 1, 3, 5][shaft]) % tiles.length;
            ctx.sfx(flooded ? "drip" : "fire", { vol: 0.42 });
          }
        }
        veil -= dt;
        boost -= dt;
        if (wait <= 0 && boost <= 0 && brake <= 0 && filled > 0) {
          if (ctx.t - called >= 4)
            stone += (dt * ctx.calm * (guard > 0 ? 1.6 : 1)) / (17 + Math.max(0, word.length - 7) * 1.6 - rank * 2);
          if (stone >= 1) {
            snap = 0.68;
            ctx.fx.burst(side(), height(), "#ff7654", 30);
            ctx.sfx("boom");
            ctx.hurt(side(), height() - 50);
            stone = 0;
            guard = 0;
          }
          if (rank > 0 && veil <= 0 && stone > 0.3 && stone < 0.34) {
            veil = 5;
            ctx.sfx("stone", { vol: 0.5 });
          }
        }
        if (target) {
          const u = (travel = Math.min(
            1,
            travel + dt * Math.min(4, Math.max(1.65, word.length / 5.6)) * (boost > 0 || brake > 0 ? 4 : flooded ? 2.4 : cargo ? 2.55 : 3.3),
          ));
          runner = from + ((cargo ? side() : target.x) - from) * u;
          feet =
            floor +
            ((cargo ? height() : target.y + 33) - floor) * u -
            Math.sin(u * Math.PI) * (cargo ? 70 : leap ? 235 : 142);
          if (u >= 1) {
            if (!cargo && hot(target) && trap >= 2.65 && trap < 3.72 && !leap && boost <= 0) {
              // A dangerous key costs distance, never the selected letter.
              stone = Math.min(0.98, stone + 0.14);
              trap = 0;
              ctx.sfx(flooded ? "splash" : "sizzle");
              ctx.fx.burst(runner, feet, "#ff6837", 18);
            }
            if (cargo) {
              const tile = cargo;
              cargo = target = undefined;
              tap(tile);
            } else {
              cargo = target;
              move(cargo);
              ctx.sfx("flip", { vol: 0.48, pan: runner / 360 - 1 });
            }
          }
        }
        for (const t of tiles) t.shake = Math.max(0, t.shake - dt);
        if (wait > 0) {
          wait -= dt;
          if (wait <= 0 && !ctx.over) spawn();
        }
      },
      draw(g) {
        if (!scene(g, world, 0, { rise: progressY })) scenery(g, ctx.t);
        g.fillStyle = "#0d122b59";
        g.fillRect(stage.l, stage.t, stage.r - stage.l, stage.b - stage.t);
        if (!hasArt("lift")) { g.fillStyle = "#100d28cc"; g.fillRect(0, 143, 720, 857); }
        for (const x of [121, 599]) {
          if (x !== side()) continue;
          actor(g, x, 310);
          g.fillStyle = ink;
          g.fillRect(x - 3, 187, 6, 248);
          for (let k = 0; k < 7; k++) {
            const y = 430 - k * 20.5;
            g.fillStyle = k <= (6 * filled) / word.length ? ink : "#423b51";
            rr(g, x - 43 + Math.sin(k + shaft) * 14, y, 86, 12, 5);
            g.fill();
          }
          g.restore();
        }
        // The winch moves the cargo. The rider stays on the lift.
        const platformX = side(), platformY = height();
        const up = art(g, "lift", platformX, Math.max(294, platformY - lift * (1.2 - lift) * 65) + 26, 186, { at: 1 });
        if (lift > 0 && !up) {
          g.fillStyle = ink;
          g.fillRect(platformX - 54, Math.max(294, platformY - lift * (1.2 - lift) * 65), 108, 12);
        }
        {
          const riderY = Math.max(294, platformY - Math.sin(step * 8) * 26 - lift * (1.2 - lift) * 65 + crack * (1.7 - crack) * 70);
          actor(g, platformX, riderY);
          person(
            g,
            platformX,
            riderY,
            stage.wide ? .74 : Math.max(.74, Math.min(.95, (riderY - stage.free - 10) / 157)),
            suit,
            ctx.t * 3,
            { walk: step > 0 ? 1 : 0, face: platformX < 360 ? 1 : -1 },
          );
          g.restore();
        }
        if (target) {
          // Thread the line behind the clue and the loose letters.
          g.save();
          g.globalAlpha = 0.7;
          g.strokeStyle = ink;
          g.lineWidth = 5;
          g.beginPath();
          g.moveTo(side(), height());
          g.lineTo(runner, feet);
          g.stroke();
          g.beginPath();
          g.arc(runner, feet, 21, 0, 6.29);
          g.stroke();
          g.restore();
          if (cargo) {
            card(g, runner - 27, feet - 27, 54, 54, { fill: "#fff7cc", fill2: ink, r: 10 });
            txt(g, cargo.ch, runner, feet, { size: 36, color: "#422114" });
          }
        }
        // The object hangs inside the rescue winch. Each recovered letter
        // lifts it and lights another segment of the cable around it.
        const lifted = filled / word.length;
        actor(g,360,332);
        g.lineCap = "round";
        g.strokeStyle = "#0b1839aa";
        g.lineWidth = 16;
        g.beginPath(); g.arc(360,332,101,0,2*Math.PI); g.stroke();
        g.strokeStyle = ink;
        g.lineWidth = 5;
        for (let i=0; i<word.length; i++) {
          const a = Math.PI*2*i/word.length - Math.PI/2;
          g.beginPath(); g.arc(360,332,101,a-.025,a+.025); g.stroke();
        }
        g.restore();
        if (earned > 0) {
          art(g, finalRoom ? "chestopen" : prize, 360, 328, 134 + 22 * Math.sin(earned * 3));
        } else ctx.item(g, rd.target, rd.target.emoji ? "w2p" : "w2e", 360, 351 - 36*lifted, 142, { box: 184 });
        g.fillStyle = "#291832";
        g.fillRect(0, 898, 720, 102);
        g.fillStyle = flooded ? "#09bcde" : "#ff6228";
        if (flooded && ground(g, "river", stage.l, 960 - stone * 49, stage.r - stage.l, 90 + stone * 49, { size: 240, ox: ctx.t * 40 })) {
        } else if (!flooded && hasArt("campfire")) for (let i = 0; i < 12; i++) art(g, "e-boom", 30 + 60 * i, 990 - stone * 30 + 6 * Math.sin(i * 3 + ctx.t * 6), 74 + stone * 34 + 8 * Math.sin(i * 5 + ctx.t * 9));
        else for (let i = 0; i < 24; i++) {
          const h = 20 + stone * 49 + 14 * Math.sin(i * 3 + ctx.t * 6);
          g.fillRect(30 * i, 998 - h, 31, h);
        }

        if (finalRoom) {
          g.strokeStyle = ink;
          g.lineWidth = 6;
          rr(g, 202, 207, 316, 246, 46);
          g.stroke();
        }
        const bx = 51 + 597 * stone;
        const rock = art(g, "boulder", bx, 927, 68, { rot: stone * 26 });
        if (!rock) { g.fillStyle = "#331d21";
        g.beginPath();
        g.arc(bx, 924, 35, 0, 6.29);
        g.fill(); }
        if (!rock) { g.save();
        g.translate(bx, 924);
        g.rotate(stone * 26);
        g.strokeStyle = "#e1aa6d";
        g.lineWidth = 7;
        g.strokeRect(-18, -18, 36, 36);
        g.restore(); }
        if (snap > 0) art(g, "e-boom", 650, 914, 94 * snap / 0.68);
        if (stone > 0.72) {
          g.fillStyle = "#ff6940";
          g.fillRect(bx, 963, 654 - bx, 7);
        }
        actor(g,360,332);
        g.strokeStyle = "#32d6c5";
        g.lineWidth = 10;
        g.beginPath();
        g.arc(360,332,101,-Math.PI/2,2*Math.PI*lifted-Math.PI/2);
        g.stroke();
        g.restore();
        // Retract the old rack before the next word arrives.
        g.save();
        if (wait > 0) g.globalAlpha = Math.min(1, wait / 0.38);
        else if (ctx.progress) g.globalAlpha = Math.min(1, 0.35 + (ctx.t - called) * 3);
        const gap = 5, room = 684 - spaces.size * 15,
          sw = Math.min(76, room / word.length - gap),
          tot = word.length * (sw + gap) - gap + spaces.size * 15;
        let x = 360 - tot / 2;
        word.forEach((ch, i) => {
          if (spaces.has(i)) x += 15;
          card(g, x, 467, sw, 96, {
            fill: i < filled ? "#d6f5dc" : "#ffffff",
            fill2: i < filled ? "#8fdca0" : "#dbe5f7",
            r: 18,
            shadow: 4,
          });
          if (i < filled || reveal)
            txt(g, ch, x + sw / 2, 516, { size: Math.min(58, sw), color: reveal ? "#c0392b" : "#1f6b3a" });
          x += sw + gap;
        });
        const next = tiles.find((t) => !t.used && t.ch === word[filled]);
        for (const t of tiles) {
          if (!fill(g, shelf, t.x - keyboard / 2 - 3, t.y + 35, keyboard + 6, 16)) {
          g.fillStyle = "#5b3631";
          g.fillRect(t.x - 50, t.y + 44, 100, 19);
          g.fillStyle = "#ce8654";
          g.fillRect(t.x - 50, t.y + 44, 100, 6);
          }
          if (t.used || t === cargo) continue;
          const sx = t.shake > 0 ? Math.sin(t.shake * 60) * 8 : 0;
          const lamp = (ctx.hintOn && t === next) || (focus && tiles[cursor] === t);
          if (lamp || !fill(g, "tile", t.x - keyboard / 2 + sx, t.y - 48, keyboard, 96)) card(g, t.x - keyboard / 2 + sx, t.y - 46, keyboard, 92, {
            fill: "#ffe9a8",
            fill2: "#ffc94d",
            r: 22,
            glow: ctx.hintOn && t === next ? "#ffd93d" : tiles[cursor] === t ? "#25faff" : undefined,
          });
          if (hot(t) && trap > 1.8 && boost <= 0) {
            g.fillStyle = trap < 2.65 ? "#ffdc68" : "#ff6325";
            g.fillRect(t.x - keyboard * 0.45, t.y + 35, keyboard * 0.9, 9);
          }
          txt(g, t.ch, t.x + sx, t.y + 3, { size: Math.min(60, keyboard * 0.78), color: "#5a3a00" });
          if (queue.includes(t)) {
            g.strokeStyle = ink;
            g.lineWidth = 6;
            rr(g, t.x - keyboard / 2, t.y - 46, keyboard, 92, 22);
            g.stroke();
          }
          if (veil > 4 && !glow) {
            g.fillStyle = ink + "44";
            g.fillRect(t.x - 38, t.y + 33, 76, 5);
          }
        }
        g.restore();
        const bx2 = boostX(), by = 332;
        card(g, bx2 - 59, by - 63, 118, 126, { fill: brake > 0 ? "#23a392" : "#122642", fill2: "#142036", r: 29 });
        art(g, boostJump > 0 ? "e-hook" : "lever", bx2, by - 9, 72, { alpha: boostJump > 0 && !earned ? 0.65 : 1 });
        for (let i = 0; i < 3; i++) {
          g.fillStyle = i < pressure ? "#ffe17a" : "#536283";
          g.fillRect(bx2 - 42 + 30 * i, by + 37, 25, 10);
        }
        if (boostJump > 0) {
          g.fillStyle = ink;
          g.fillRect(bx2 - 52, by + 75, 104 * (1 - boostJump / 4), 7);
        }
        if (finalRoom && earned > 0) art(g, "key", bx2, 416, 68);
        if (mimic) {
          const hop = Math.abs(Math.sin(ctx.t * 15)) * 10;
          card(g, 45 - 28, 415 - 63 - hop, 56, 54, { fill: "#ff8760", fill2: "#bc3437", r: 9 });
          txt(g, mimic.ch, 45, 415 - 35 - hop, { size: 33, color: "#fff" });
          g.fillStyle = "#48242f";
          g.fillRect(45 - 20, 415 - 11 - hop, 11, 10 + hop);
          g.fillRect(45 + 10, 415 - 11 - hop, 11, 18 - hop);
        }
      },
      dir(d) {
        if (d === "up") {
          release();
          return;
        }
        focus = true;
        if (d === "down") {
          selectTile(tiles[cursor]);
          return;
        }
        cursor = (cursor + (d === "left" ? -1 : 1) + tiles.length) % tiles.length;
      },
      act() {
        focus = true;
        selectTile(tiles[cursor]);
      },
      replay() {
        if (!wait) ctx.say(rd.target.es);
      },
      dbg: () => ({
        tiles,
        cursor,
        word,
        filled,
        target: !!target,
        cooling,
        wait,
        trap,
        flame,
        light,
        pressure, brake, stone, boostJump,
        age: ctx.t - called,
      }),
      down(p) {
        if (mimic && p.x < 100 && p.y > 330 && p.y < 445) {
          mimic = undefined;
          guard = 0;
          ctx.extraCoins++;
          ctx.fx.popup(108, 408, "+1", "#ffe790");
          ctx.sfx("coin");
          return;
        }
        focus = false;
        if (Math.abs(p.x - boostX()) <= 75 && Math.abs(p.y - 332) < 80) {
          release();
          return;
        }
        const t = tiles.find((q) => !q.used && Math.abs(p.x - q.x) <= keyboard / 2 + 1 && Math.abs(p.y - q.y) <= 49);
        if (t) selectTile(t);
      },
      solve() {
        if (ctx.t - called < 4) return;
        const t = tiles.find((x) => !x.used && x.ch === word[filled]);
        if (!target && t === tiles[flame] && trap > 2.15 && light <= 0 && boost <= 0) return;
        if (!target && t && cooling <= 0 && !reveal && wait <= 0) selectTile(t);
      },
    };
  },
});

/* 15 ─ BANDEJAS: sort each word into the right basket ───────────────────── */
export const bandejas: GameDef = mission({
  id: "bandejas",
  mechanic: "sort-bins",
  name: { es: "Ordena el Mercado", en: "Sort the Market" },
  icon: "🧺",
  howto: {
    es: "Lleva cada pedido al cliente antes de que se acabe su paciencia.",
    en: "Drag each order to its customer before patience runs out.",
  },
  goal: 10,
  theme: "sunset",
  make(ctx) {
    const level = ctx.level, rank = tier(ctx), suit = uniform();
    const land = ["r02", "r37", "water", "r39", "station", "snow", "mine", "cyber", "volcano", "palace"][level - 1];
    const surface = ["wood", "meadow", "river", "brick", "metal", "snow", "cave", "night", "lava", "marble"][level - 1];
    const vehicle = ["cart", "r-hayrack", "r-sailwhite", "r-windmill", "loco", "snowpine", "minecart", "truck", "r-torchpost", "r-sungate"][level - 1];
    const stock = Math.min(ctx.pool().length, level < 3 ? 3 : level < 6 ? 4 : 5);
    const timer = [1, 1, 1];
    ctx.goal = Math.ceil(ctx.goal / 3) * 3;
    ctx.manualEnd = true;
    rows.now = [173, 1040];
    let cursor = 0, active = 0, asked = 0, parade = 0;
    let tip = false, warning = false, missed = -1, perk = 0;
    let purchase: "ice" | "e-sparkles" = "ice";
    const bellX = (i: number) => 120 + i * 240 + (level >= 4 ? Math.sin(elapsed * 1.9) * 44 : 0);
    let dragX = 0,
      dragY = 0;
    let originX = 0,
      originY = 0,
      cart = 0,
      misfire = 0;
    const maxHearts = ctx.lives;
    // Each two full markets fund one recovery from their receipts.
    let takings = 0, rebate = 0;
    let speed = 1,
      counter = 0,
      day = 0;
    let soup=0, delivery=1;
    let inspector = false, perfect = true,
      conveyor = -1;
    let firstCustomer = -1;
    let wave: Round,
      hot = 0,
      chain = 0,
      freeze = 0,
      held = -1,
      arm = 0,
      served = -1,
      elapsed = 0,
      receipt = 0;
    const order = [0, 1, 2],
      qty = [1, 1, 1],
      x = new Float32Array(stock), y = new Float32Array(stock);
    let cursorMoved = false;
    let nextTray = -1,
      dropAt = -1;
    function request(i: number) {
      warning = false;
      nextTray = dropAt = -1;
      active = i;
      cursorMoved = false;
      asked = ctx.t;
      if (i < 0) {
        ctx.setPrompt({ say: "", sub: "✓" });
        return;
      }
      const w = wave.options[i];
      ctx.setPrompt({ say: w.es, es: w.es });
      ctx.say(w.es);
    }
    // Left/right follows the shelves from left to right, then the next row.
    function lower(k: number) {
      return k >= (order.length === 5 && level !== 8 ? 3 : 2);
    }
    function laneX(k: number) {
      const first = order.length === 5 && level !== 8 ? 3 : 2;
      const count = lower(k) ? order.length - first : first;
      return ((lower(k) ? k - first : k) + 0.5) * 720 / count;
    }
    function deal() {
      day++;
      if (day > 1) ctx.sfx(level === 3 ? "wave" : level === 6 ? "sleigh" : level === 7 ? "metal" : level === 8 ? "engine" : level === 9 ? "fire" : "bell", { vol: 0.44 });
      inspector = ctx.goal - ctx.progress <= 3;
      perfect = true;
      conveyor = -1;
      const round = ctx.round(stock, { speak: false });
      // Vary who calls first so a fixed service route cannot clear the market.
      const options = round.options.slice();
      const k = options.indexOf(round.target);
      if (k >= 3) [options[k], options[day % 3]] = [options[day % 3], options[k]];
      const target = options.indexOf(round.target);
      if (target === firstCustomer) {
        const other = (target + 1 + Math.floor(Math.random() * 2)) % 3;
        [options[target], options[other]] = [options[other], options[target]];
      }
      wave = { ...round, options };
      firstCustomer = options.indexOf(round.target);
      // Which plate lies where. A direction keeps its own side of the counter (sides.cjs).
      order.splice(0, order.length, ...shuffle(options.map((_, i) => i)));
      order.splice(0, order.length, ...placed(order, laneX, k => Number(lower(k)), options.map(w => w.es)));
      for (let i = 0; i < 3; i++) {
        qty[i] = level === 1 || inspector || isNumber(options[i]) /* "cuatro ×2" is two numbers at once */ ? 1 : Math.min(4, 1 + (i === 1 ? rank : 0) + ((i + day) % 3));
        timer[i] = 1;
      }
      for (let j = 0; j < order.length; j++) {
        x[j] = laneX(order[j]);
        y[j] = lower(order[j]) ? 775 : 556;
      }
      request(qty[firstCustomer] ? firstCustomer : qty.findIndex((n) => n > 0));
    }
    deal();
    onSurge(ctx, () => {
      freeze = 9;
      timer.fill(1);
    });
    function serve(i: number) {
      const j = held;
      held = -1;
      if (j < 0 || active < 0 || ctx.over) return;
      // The parcel is the vocabulary choice. A near miss on the counter
      // steers a correct parcel home without turning it into a wrong word.
      i = active;
      const aimed = dragY > 0 && dragY < 432 && Math.abs(dragX - bellX(i)) <= 74;
      if (j === active && qty[j] > 1) conveyor = j;
      if (j !== active) {
        soup=Math.min(3,soup+1);
        perfect = false;
        conveyor = -1;
        chain = 0;
        timer[i] = 1;
        ctx.answer(false, 120 + i * 240, 355, wave.options[active]);
        arm = 0.84 * ctx.speed;
        missed = j;
        dragX = dragY = 0;
        misfire = arm;
        ctx.fx.burst(x[j], y[j], "#ff583a", 42);
        return;
      }
      if (aimed && !tip) {
        tip = true;
        ctx.sfx("cowbell", { vol: 0.46, pan: (i - 1) * 0.55 });
        ctx.extraCoins += 2;
      }
      served = i;
      originX = dragX || x[j];
      originY = dragY || y[j];
      dragX = dragY = 0;
      cart = 1;
      delivery=speed*(soup===3?.72:1+Math.min(4,chain)*.08);
      if(soup===3)soup=0;
      arm = 0.86 / delivery;
      receipt = (timer[i] > 0.5 ? 3 : 1) * (hot > 0 ? 2 : 1) * (chain >= 4 ? 2 : 1);
      timer[i] = 1;
      if (tip) receipt += 2;
      if (level >= 7 && chain >= 2) receipt *= 2;
      counter += receipt;
      takings += receipt;
      if (--qty[i] === 0) {
        conveyor = -1;
        tip = false;
        chain++;
        if (inspector && perfect && !qty.some(Boolean)) {
          ctx.extraCoins += 5;
          ctx.fx.confetti(720);
          ctx.sfx("coins", { vol: 0.65 });
        }
        if ((ctx.progress + 1) % 6 === 0) {
          if (takings >= 18 && ctx.lives < maxHearts && ctx.progress + 1 < ctx.goal) {
            ctx.lives++;
            rebate = 1.1 * ctx.speed;
            ctx.sfx("power", { vol: 0.58 });
          }
          takings = 0;
        }
        ctx.answer(true, 120 + i * 240, 385, wave.options[i]);
        const waiting = [0, 1, 2].filter((k) => qty[k] > 0);
        request(waiting.length ? shuffle(waiting)[0] : -1);
        ctx.extraCoins += Math.floor(receipt / 3);
        if (chain % 4 === 0) freeze = 4;
        if (ctx.progress >= ctx.goal) {
          ctx.celebrating = true;
          parade = level === 10 ? 4 : level === 5 ? 3.4 : 2.65;
          ctx.sfx(level === 5 ? "train" : level === 10 ? "harp" : "cheer", { vol: 0.53 });
        }
      } else ctx.sfx("gear", { vol: 0.44, pan: (x[j] - 360) / 500 });
    }
    let lastTap = -1;
    function queueClick() {
      if (ctx.t - lastTap < 0.14) return;
      lastTap = ctx.t;
      ctx.sfx("tick", { vol: 0.38 });
    }
    function liftTray(j: number) {
      held = j;
      dragX = dragY = 0;
      ctx.sfx("flip", { vol: 0.52, pan: (x[j] - 360) / 500 });
    }
    return {
      update(dt) {
        rebate = Math.max(0, rebate - dt);
        perk = Math.max(0, perk - dt);
        misfire = Math.max(0, misfire - dt);
        const rolling = cart > 0;
        cart = Math.max(0, cart - (dt * delivery) / 0.86);
        if (rolling && !cart && served >= 0) ctx.sfx("coin", { vol: 0.46, pan: (served - 1) * 0.5 });
        if (parade > 0) {
          const old = parade;
          parade -= dt / ctx.speed;
          if (level === 10 && Math.floor(old / 0.8) !== Math.floor(parade / 0.8) && parade > 1 && parade < 3.9)
            ctx.sfx("sparkle", { vol: 0.38, pan: (3.2 - parade) * 0.75 - 0.6 });
          if (parade <= 0) ctx.finish(ctx.progress >= ctx.goal);
          return;
        }
        if (arm > 0) {
          if ((arm -= dt) <= 0) {
            // A miss cleared the question for the correction. Restore the
            // same order without restarting its timer or repeating its audio.
            if (served < 0 && active >= 0 && !ctx.over) {
              const w = wave.options[active];
              ctx.setPrompt({ say: w.es, es: w.es });
            }
            served = -1;
            if (!qty.some(Boolean) && ctx.progress < ctx.goal) deal();
          }
          return;
        }
        if (nextTray >= 0) {
          liftTray(nextTray);
          nextTray = -1;
          if (dropAt >= 0) {
            const lane = dropAt;
            dropAt = -1;
            serve(lane);
            return;
          }
        }
        if (conveyor >= 0 && qty[conveyor]) {
          held = conveyor;
          serve(conveyor);
          return;
        }
        elapsed += dt;
        const rush = level >= 8 ? elapsed % 19 > 9 : level >= 3 && elapsed % 35 > 20;
        if (!hot && rush) ctx.sfx("cowbell", { vol: 0.42 });
        hot = rush ? 1 : 0;
        freeze -= dt;
        if (active < 0 || freeze > 0) return;
        // A late delivery loses the rush tip, never its Spanish credit.
        // No hidden spoilage timer. Hold or replay for as long as needed.
        const age = ctx.t - asked;
        if (age >= 5 && held < 0) {
          timer[active] -= dt * ctx.calm * (inspector ? 2 : hot ? 1.5 : 1) / (24 - rank * 3);
          if (!warning && timer[active] < 0.25) {
            warning = true;
            ctx.sfx("clock", { vol: 0.5 });
          }
          if (timer[active] <= 0) {
            perfect = false;
            timer[active] = 1;
            chain = 0;
            warning = false;
            counter = Math.max(0, counter - 3);
            ctx.sfx("brake", { vol: 0.45 });
            ctx.fx.burst(120 + active * 240, 360, "#ff983e", 18);
          }
        }
        if (age < 4) return;
        const u = elapsed * ctx.calm, a = Math.min(1, (age - 4) * 1.4);
        for (let j = 0; j < order.length; j++) {
          if (held === j) continue;
          const k = order[j], bottom = lower(k);
          const crowded = order.length === 5 && (level === 8 ? bottom : !bottom);
          const wave = level === 1 ? Math.sin(u * 0.68) :
            level === 2 ? Math.cos(1.1 * u) :
            level === 3 ? Math.sin(u + day) :
            level === 4 ? Math.sin(1.3 * u) * Math.cos(0.4 * u) :
            level === 5 ? Math.tanh(2.3 * Math.sin(u)) :
            level === 6 ? Math.sin(1.6 * u) :
            level === 7 ? Math.cos(1.7 * u + day) :
            level === 8 ? Math.sin(u * 2 + day) :
            level === 9 ? Math.cos(u * 2.1) * Math.sin(u * 0.65) :
            Math.sin(u * 2 + day) * Math.cos(u * 0.7);
          const range = crowded ? 15 : bottom && order.length === 3 ? 196 : level === 1 ? 32 : 67;
          const target = laneX(k) + range * wave * (bottom ? -1 : 1);
          x[j] += (target - x[j]) * Math.min(1, dt * (level === 6 ? 2 : 7)) * a;
          y[j] = (bottom ? 775 : 556) + (level >= 3 ? Math.sin(u * 2 + k) * 9 * a : 0);
        }
      },
      draw(g) {
        const t = ctx.t, wide = stage.wide;
        scene(g, land, 0, { scroll: 8 * Math.sin(t * 0.35) });
        if (level === 1 || level === 4) {
          for (let i = 0; i < 4; i++) fill(g, "awning", 180 * i, 170, 181, 70);
        } else if (level === 5 || level === 8) {
          const engine = ((t * 85 + 370) % 1370) - 110;
          art(g, vehicle, engine, 260, 95, { at: 1 });
          for (let i = 1; i < 4; i++) art(g, "wagon", engine - i * 116, 260, 110, { at: 1, wide: true });
        } else {
          for (let k = 0; k < 2; k++) {
            const x0 = 235 + k * 250;
            art(g, vehicle, x0, 270 + Math.sin(t * 2 + k) * 4, 92, { at: 1, flip: k === 1 });
          }
        }
        for (let i = 0; i < 3; i++) {
          const X = 120 + i * 240;
          const live = i === active;
          const guest = GUESTS[(day * 3 + level + i * 5) % GUESTS.length];
          const base = 445;
          const bob = live ? 6 * Math.sin(t * 4) : 0;
          // Identity belongs to the ticket, never to the running balance.
          if (!who(g, guest, X, base - bob, 153, t + i, { glad: !qty[i] ? 1 : live ? 0.45 : 0 }))
            person(g, X, base - bob, 0.96, suit, t, { walk: 0 });
          if (live) {
            const zone = held >= 0 && dragY > 0 && dragY < 432 && Math.abs(dragX - bellX(i)) <= 74;
            card(g, X - 99, wide ? 184 : 204, 198, wide ? 104 : 84, { fill: zone ? "#ccfff2" : "#fff8c8", fill2: zone ? "#35e9b0" : "#ffbb49", r: 24, shadow: 0 });
            if (held >= 0) art(g, "bell", bellX(i), 246, zone ? 80 : 62, { rot: Math.sin(t * 7) * 0.14 });
            else {
              art(g, warning ? "e-hourglass" : "e-sound", X - 37, wide ? 236 : 246, (wide ? 82 : 55) + bob * 0.6);
              if (!isNumber(wave.options[i])) txt(g, "×" + qty[i], X + 47, wide ? 238 : 249, { size: wide ? 50 : 37, color: "#41252d" });
            }
            g.fillStyle = warning ? "#f54025" : "#10dfc0";
            g.fillRect(X - 90, 286, 180 * timer[i], 8);
          } else if (!qty[i]) art(g, "e-check", X, 251, 60);
          if (served === i && cart > 0 && cart < 0.45) {
            art(g, "coin", X - 60, 382 - (1 - cart) * 65, 45);
            txt(g, "+" + receipt, X + 48, 367 - (1 - cart) * 48, { size: 37, color: "#ffeb7d", stroke: "#34163d", sw: 6 });
          }
        }
        for (let i = 0; i < 2; i++) {
          const top = 452 + i * 219;
          card(g, 8, top, 704, 206, { fill: "#263955", fill2: "#0e162e", r: 20, shadow: 0 });
          ground(g, surface, 18, top + 10, 684, 184, { size: 330, ox: (elapsed * 92 % 3000) * (1 - 2 * i), dim: 0.19 });
          if (freeze > 0) {
            g.fillStyle = "#9ceeff55";
            g.fillRect(18, top + 10, 684, 184);
          }
        }
        // A visible till and two purchases, usable with either thumb.
        const baseline = wide ? 961 : 938;
        g.fillStyle = "#101b32ed";
        rr(g, 9, 887, 702, wide ? 152 : 102, 29);
        g.fill();
        for (let i = 0; i < 2; i++) {
          const x0 = i ? 519 : 15;
          const ready = i ? counter >= 9 : counter >= 15 && speed === 1;
          card(g, x0, 893, 186, wide ? 140 : 90, { fill: ready ? "#46e0c8" : "#344e70", fill2: "#0c233f", r: 27, shadow: 0 });
          art(g, i ? "ice" : "e-boots", x0 + 46, baseline, wide ? 103 : 50);
          if (i ? freeze > 0 : speed > 1) art(g, "e-check", x0 + 137, baseline, wide ? 68 : 48);
          else {
            art(g, "coin", x0 + 95, baseline, wide ? 51 : 26);
            txt(g, i ? "9" : "15", x0 + 144, baseline, { size: wide ? 49 : 33 });
          }
        }
        if (rebate <= 0) {
          art(g, inspector ? "r-manastar" : "coin", 242, baseline, wide ? 93 : 48);
          txt(g, String(counter), 319, baseline, { size: wide ? 50 : 34 });
        }
        if (!soup) art(g, hot ? "pbfire" : vehicle, 410, baseline, wide ? 86 : 45);
        else {
          // Keep the pot inside the till. The ice purchase begins at 514.
          const lip = baseline + (wide ? 2 : 5);
          plinth(g, 379, lip, 62, wide ? 24 : 14, soup === 3 ? 6 : 0, 7);
          for (let i = 0; i < soup; i++) token(g, 8, 393 + i * 17, lip - (wide ? 18 : 10), wide ? 32 : 24);
        }
        txt(g, "×" + (hot ? 2 : 1) * (chain >= 4 ? 2 : 1) * (level >= 7 && chain >= 2 ? 2 : 1), 481, baseline, { size: wide ? 40 : 28 });
        if (rebate > 0) {
          const u = rebate / (1.1 * ctx.speed);
          art(g, "e-sparkles", 287, baseline, 106 + 24 * Math.sin(u * Math.PI), { alpha: u });
          txt(g, "+1", 288, baseline - (1 - u) * 31, { size: 56, color: "#fffbd2", stroke: "#ae1939", sw: 6 });
        }
        if (perk > 0) {
          const f = 1 - perk;
          for (let i = 0; i < 7; i++) {
            art(g, purchase, 58 + i * 100, baseline - f * 520, 45 + f * 50, { rot: f * 4 + i, alpha: perk });
          }
        }
        // Put moving deliveries and the drag line under the remaining stock.
        if (held >= 0 || (served >= 0 && cart > 0)) {
          const j = held >= 0 ? held : served;
          const t = 1 - cart;
          const a = held >= 0 ? dragX || x[j] : originX + (120 + j * 240 - originX) * t;
          const b =
            held >= 0 ? dragY || y[j] : Math.max(291, originY + (416 - originY) * t - 98 * Math.sin(t * Math.PI));
          if (held >= 0) {
            g.strokeStyle = "#ffea9c";
            g.lineWidth = 6;
            g.beginPath();
            g.moveTo(a, b);
            g.lineTo(120 + 240 * active, 390);
            g.stroke();
          }
          fill(g, "tray", a - 84, b - (wide ? 54 : 23), 168, 118);
          const w = wave.options[j];
          ctx.item(g, w, w.emoji ? "w2p" : "w2e", a, b - 8, 100, { box: 122 });
          if (held < 0 && !token(g,5,a,b+53,96)) art(g, "wagon", a, b + 58, 100, { wide: true });
        }
        for (let j = 0; j < order.length; j++) {
          if (active < 0 || held === j) continue;
          const selected = order[j] === cursor && cursorMoved || nextTray === j;
          const shake = j === missed && misfire > 0 ? Math.sin(misfire * 21) * 7 : 0;
          const px = x[j] + shake, py = y[j];
          if (selected || shake) {
            g.strokeStyle = shake ? "#ff4920" : "#ffe14f";
            g.lineWidth = 7;
            rr(g, px - 103, py - 85, 206, 170, 24);
            g.stroke();
          }
          // Set the upper edge from the plate depth so goods sit ON the tray.
          const dish = level === 5 || level === 10;
          const lip = dish ? (wide ? 8 : 23) : wide ? -64 : -29;
          plinth(g,px-105,py+lip+10,210,dish?40:106,dish?5:0,19);
          fill(g, dish ? "bigplate" : "tray", px - 103, py + lip, 206, dish ? 60 : 132);
          const w = wave.options[j];
          ctx.item(g, w, w.emoji ? "w2p" : "w2e", px, py, 127, { box: 169, hl: ctx.hintOn && j === active ? 1 : 0 });
          if (level <= 2 && !cursorMoved && wave.options.some(o => /^(izquierda|derecha)$/.test(o.es)))
            txt(g, "👆", px+70, py+45, { size: 42 });
        }
        if (parade > 0) {
          const total = level === 10 ? 4 : level === 5 ? 3.4 : 2.65;
          const u = 1 - parade / total;
          const lead = -155 + u * 1530;
          if (level === 10) {
            for (let i = 0; i < 3; i++) {
              const f = clamp((u - i * 0.2) * 2.1, 0, 1);
              if (f <= 0 || f >= 1) continue;
              for (let k = 0; k < 10; k++) {
                const a = k * Math.PI * 0.2;
                art(g, k % 2 ? "star" : "e-sparkles", 155 + i * 200 + Math.cos(a) * f * 161, 578 + Math.sin(a) * f * 171, 56, { alpha: 1 - f });
              }
            }
          }
          art(g, level === 5 ? "loco" : level === 10 ? "cart" : "truck", lead, 703, 204, { wide: true });
          for (let j = 1; j <= 3; j++) {
            const pos = lead - 175 * j;
            art(g, "wagon", pos, 738, 170, { wide: true });
            art(g, perfect ? "chestopen" : "crate", pos, 673, 105);
          }
        }
      },
      down(p) {
        if (active < 0) return;
        if (p.y >= 882) {
          if (p.x < 206 && counter >= 15 && speed === 1) {
            speed = 1.35;
            purchase = "e-sparkles";
            perk = 1;
            counter -= 15;
            ctx.sfx("power");
          } else if (p.x >= 514 && counter >= 9 && freeze <= 0) {
            freeze = 8;
            purchase = "ice";
            perk = 1;
            counter -= 9;
            ctx.sfx("glass");
          } else if (p.x < 206 || p.x >= 514) queueClick();
          return;
        }
        if (p.y < 447) {
          if (Math.floor(p.x / 240) === active && conveyor < 0) ctx.say(wave.options[active].es);
          return;
        }
        const j = order.findIndex((_, k) => Math.abs(x[k] - p.x) < 107 && Math.abs(y[k] - p.y) < 94);
        if (j < 0) return;
        // Quantity is automatic. Do not charge the tail of a multi-tap
        // against a new ticket while the original tray is still in flight.
        if (arm > 0 && (served === j || (misfire > 0 && missed === j))) {
          queueClick();
          return;
        }
        if (arm > 0 || conveyor >= 0) {
          if (conveyor < 0) { nextTray = j; dropAt = -1; }
          queueClick();
          return;
        }
        liftTray(j);
      },
      move(p) {
        if (held >= 0) {
          dragX = clamp(p.x, 65, 655);
          dragY = clamp(p.y, 218, 862);
        }
      },
      cancel() { nextTray = dropAt = held = -1; dragX = dragY = 0; },
      up() {
        if (nextTray >= 0) {
          dropAt = active;
          return;
        }
        if (held >= 0) serve(active);
        dragX = dragY = 0;
      },
      act() {
        if (active < 0) return;
        if (arm > 0) {
          if (conveyor >= 0) {
            queueClick();
            return;
          }
          if (nextTray >= 0) dropAt = cursor;
          else nextTray = order.indexOf(cursor);
          queueClick();
          return;
        }
        if (held < 0) {
          const j = order.indexOf(cursor);
          liftTray(j);
        } else serve(cursor);
      },
      dir(d) {
        cursorMoved = true;
        if (d === "left" || d === "right") cursor = (cursor + (d === "left" ? order.length - 1 : 1)) % order.length;
      },
      dbg: () => ({ arm, held, order, qty, cursor, active, age: ctx.t - asked }),
      replay() {
        if (active >= 0) ctx.say(wave.options[active].es);
      },
      solve() {
        if (arm > 0 || ctx.t - asked < 4) return;
        // The in-page inspector calls solve directly, without a pointer
        // driver. Use the same two actions as picking up and dropping.
        if (active < 0) return;
        if (held < 0) liftTray(active);
        else serve(active);
      },
    };
  },
});

export { simon } from "./chimes";

export { frases } from "./train";

export { piedras } from "./rapids";

void clamp;
