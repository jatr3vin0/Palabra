// CONTRACT fixed: [parejas: card backs, name and recorded instructions]   swappable: [the target-memory pair and distractor pairs]
// CONTRACT fixed: [conecta: circuit terminals, wire and panel, name and recorded instructions]   swappable: [active terminal word and engine destination options]
// CONTRACT fixed: [deletrea: letter press, glyph guides, name and recorded instructions]   swappable: [the word to spell and letter choices derived from three engine words]
// CONTRACT fixed: [bandejas: market conveyor, crate, basket art, name and recorded instructions]   swappable: [basket labels and the active delivery order]
// CONTRACT fixed: [simon: console lamps, watch and turn instructions]   swappable: [the named pad and distractor pads]
// CONTRACT fixed: [frases: printing press, message tape, name and recorded instructions]   swappable: [spoken message words and incoming type tiles]
// CONTRACT fixed: [piedras: swamp, current, banks, pilgrim, name and recorded instructions]   swappable: [landing stones and active word]
import { T } from "../spoken";
import { backdrop, card, clamp, emoji, lin, shuffle, txt } from "../draw";
import type { GameDef } from "../engine";
import type { RoundWord as Word } from "./kit";

export const parejas: GameDef = {
  id: "parejas", mechanic: "memory-pairs", name: { es: "Parejas de la Memoria", en: "Memory Pairs" }, icon: "🃏",
  howto: { es: "Voltea dos cartas. Une cada palabra con su pareja.", en: "Flip two cards. Find the pair for the word you hear." },
  goal: 8, theme: "sunset", dpad: true,
  make(ctx) {
    type Pair = { word: Word; meaning: boolean; x: number; y: number };
    let rd = ctx.round(3);
    let cards: Pair[] = [];
    let first = -1, second = -1, focus = -1, preview = .9, hold = 0, streak = 0, matched = false;
    const deal = () => {
      cards = shuffle(rd.options.flatMap(word => [{ word, meaning: false }, { word, meaning: true }]))
        .map((card, i) => ({ ...card, x: 140 + i % 3 * 220, y: 390 + Math.floor(i / 3) * 242 }));
      first = second = focus = -1;
      preview = Math.max(.55, .9 - (ctx.level - 1) * .035);
    };
    deal();
    const flip = (i: number) => {
      if (i < 0 || i === first || ctx.over || hold || preview) return;
      const card = cards[i];
      if (!card) return;
      ctx.sfx("flip");
      ctx.say(card.word.es);
      if (first < 0) { first = i; return; }
      second = i;
      const open = cards[first];
      matched = card.word.id === rd.target.id && open.word.id === rd.target.id && open.meaning !== card.meaning;
      streak = matched ? streak + 1 : 0;
      ctx.answer(matched, card.x, card.y, rd.target);
      hold = .76;
      if (matched) {
        ctx.sfx("pop");
        ctx.fx.burst(card.x, card.y, "#ffbfe6", 36);
        ctx.fx.burst(open.x, open.y, "#ffe89b", 36);
        if ([3, 5, 10].includes(streak)) { ctx.sfx("win"); ctx.fx.confetti(ctx.W); }
      } else {
        ctx.sfx("bad"); ctx.sfx("tick");
        ctx.fx.burst(card.x, card.y, "#8456d4", 44);
        ctx.fx.burst(open.x, open.y, "#ff887e", 44);
      }
    };
    return {
      update(dt) {
        const scaled = dt * ctx.speed;
        preview = Math.max(0, preview - scaled);
        if (hold > 0) {
          hold = Math.max(0, hold - scaled);
          if (hold === 0 && !ctx.over) {
            rd = ctx.round(3);
            deal();
          }
        }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "sunset", ctx.t);
        for (const [i, c] of cards.entries()) {
          const up = preview > 0 || i === first || i === second;
          const hinted = ctx.hintOn && c.word.id === rd.target.id;
          const color = matched ? "#ffeabd" : "#ff939b";
          card(g, c.x - 100, c.y - 91, 200, 182, {
            fill: hold && up ? color : up ? "#ffffff" : "#8f7cff",
            fill2: up ? "#e6efff" : "#5844d0", r: 24,
            glow: hinted || i === focus ? "#ffe7a0" : undefined,
          });
          if (up) {
            const mode = c.meaning ? (c.word.emoji ? "w2p" : "w2e") : "p2w";
            ctx.item(g, c.word, mode, c.x, c.y, 82);
          } else txt(g, "?", c.x, c.y, { size: 70, color: "#fff" });
          if (hold && up) {
            g.strokeStyle = matched ? "#ffe394" : "#78175c";
            g.lineWidth = 5;
            g.beginPath(); g.moveTo(c.x - 83, c.y + hold * 30); g.lineTo(c.x, c.y - hold * 35);
            g.lineTo(c.x + 74, c.y + hold * 24); g.stroke();
          }
        }
      },
      down(p) { flip(cards.findIndex(c => Math.abs(p.x - c.x) <= 100 && Math.abs(p.y - c.y) <= 91)); },
      dir(d) {
        const shift = d === "left" ? -1 : d === "right" ? 1 : d === "up" ? -3 : 3;
        focus = focus < 0 ? 0 : (focus + shift + cards.length) % cards.length;
      },
      act() { flip(focus); },
      hint() { focus = cards.findIndex((c, i) => c.word.id === rd.target.id && i !== first); },
      solve() {
        const i = cards.findIndex((c, index) => c.word.id === rd.target.id && index !== first);
        if (!preview && !hold && i >= 0) return cards[i];
      },
    };
  },
};

export const conecta: GameDef = {
  id: "conecta", mechanic: "drag-match", name: { es: "Conecta y Aprende", en: "Connect & Learn" }, icon: "🔗",
  howto: { es: "Arrastra cada palabra hasta su dibujo.", en: "Wire the active terminal to its matching picture or meaning." },
  goal: 8, theme: "meadow", dpad: true,
  make(ctx) {
    const LX = 134, LY = 558, RX = 575;
    let rd = ctx.round(4);
    let drag = false, px = LX, py = LY, focus = -1, streak = 0;
    let trail = 0, last = 0, live = false;
    const yAt = (i: number) => 300 + i * 170;
    const delay = .72;
    const cycle = () => {
      rd = ctx.round(4);
      drag = false; focus = -1;
    };
    const attempt = (i: number) => {
      const chosen = rd.options[i];
      if (ctx.over || trail || !chosen) return;
      drag = false;
      live = chosen.id === rd.target.id;
      last = i; trail = delay;
      ctx.say(chosen.es);
      ctx.answer(live, RX, yAt(i), rd.target);
      streak = live ? streak + 1 : 0;
      ctx.sfx(live ? "flip" : "bad");
      ctx.sfx(live ? "good" : "tick");
      ctx.fx.burst(RX, yAt(i), live ? "#8bffe3" : "#fff5b7", 43);
      ctx.fx.burst(RX, yAt(i), live ? "#c9ff97" : "#ba9cff", 26);
      if (live && [3, 5, 10].includes(streak)) { ctx.sfx("win"); ctx.fx.confetti(ctx.W); }
    };
    return {
      update(dt) {
        if (trail <= 0) return;
        trail = Math.max(0, trail - dt * ctx.speed);
        if (!trail && !ctx.over) cycle();
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "meadow", ctx.t);
        card(g, 31, 248, 658, 658, { fill: "#2e5269", fill2: "#1b304b", r: 29 });
        g.lineWidth = 4;
        for (let i = 0; i < 5; i++) {
          g.strokeStyle = "#81abbd60"; g.beginPath();
          g.moveTo(70, 329 + i * 105); g.lineTo(291 + 24 * i, 329 + i * 105);
          g.lineTo(343 + 18 * i, 375 + i * 105); g.stroke();
        }
        const wire = (x: number, y: number, tint: string, width: number) => {
          g.strokeStyle = tint; g.lineWidth = width; g.beginPath();
          g.moveTo(LX, LY); g.bezierCurveTo(260, LY, 419, y, x, y); g.stroke();
        };
        if (drag) wire(px, py, "#8ff8cd", 9);
        if (trail) {
          wire(RX, yAt(last), live ? "#62eb9370" : "#b36fec85", 21);
          wire(RX, yAt(last), live ? "#d1ffe7" : "#fff1a5", 5);
        }
        ctx.item(g, rd.target, "p2w", LX, LY, 78);
        for (const [i, word] of rd.options.entries()) {
          const mode = word.emoji ? "w2p" : "w2e";
          card(g, RX - 100, yAt(i) - 55, 200, 110, {
            fill: "#58728a", fill2: "#324963", r: 20, glow: i === focus ? "#fee5a3" : undefined,
          });
          ctx.item(g, word, mode, RX, yAt(i), 79, { hl: ctx.hintOn && word.id === rd.target.id ? 1 : 0 });
        }
      },
      down(p) {
        if (!trail && !ctx.over && Math.abs(p.x - LX) < 105 && Math.abs(p.y - LY) < 65) {
          drag = true; px = p.x; py = p.y; ctx.say(rd.target.es); ctx.sfx("pop");
        }
      },
      move(p) { if (drag) { px = p.x; py = p.y; } },
      up(p) {
        if (!drag) return;
        drag = false;
        if (Math.abs(p.x - RX) < 110) attempt(rd.options.findIndex((_, i) => Math.abs(p.y - yAt(i)) < 66));
      },
      dir(d) {
        const n = rd.options.length;
        if (n) focus = focus < 0 ? 0 : (focus + (d === "left" || d === "up" ? n - 1 : 1)) % n;
      },
      act() { attempt(focus); },
      hint() { focus = rd.options.findIndex(w => w.id === rd.target.id); },
      solve() {
        const i = rd.options.findIndex(w => w.id === rd.target.id);
        if (!trail && i >= 0) return { x: LX, y: LY, to: { x: RX, y: yAt(i) } };
      },
    };
  },
};

export const deletrea: GameDef = {
  id: "deletrea", mechanic: "spell", name: { es: "Deletrea la Palabra", en: "Spell the Word" }, icon: "🔤",
  howto: { es: "Escucha la palabra. Toca las letras en orden.", en: "Listen to the word. Tap the letters in order." },
  goal: 8, theme: "castle", dpad: true,
  make(ctx) {
    const slots = [135, 360, 585];
    let rd = ctx.round(3, { speak: false });
    type Tile = { word: Word; glyph: string | undefined; correct: boolean };
    let text: string[] = [], cursor = 0, tiles: Tile[] = [], focus = -1, streak = 0;
    let pause = 0, clock = 0, impact = -1, jam = false;
    const fade = .65;
    const letter = /\p{L}/u;
    const layout = () => {
      while (cursor < text.length && !letter.test(text[cursor])) cursor++;
      const glyph = text[cursor];
      const used = new Set([glyph]);
      tiles = shuffle(rd.options.map(word => {
        if (word.id === rd.target.id) return { word, glyph, correct: true };
        const other = Array.from(word.es.normalize("NFC")).find(ch => letter.test(ch) && !used.has(ch));
        if (other) used.add(other);
        return { word, glyph: other, correct: false };
      }));
      focus = -1;
    };
    const display = () => {
      text = Array.from(rd.target.es.normalize("NFC")); cursor = 0; clock = 0;
      ctx.setPrompt({ say: rd.target.es, emoji: rd.target.emoji, sub: rd.target.emoji ? undefined : rd.target.en });
      ctx.say(rd.target.es);
      layout();
    };
    display();
    const finish = (ok: boolean, i: number) => {
      pause = fade; impact = i; jam = !ok;
      ctx.answer(ok, slots[i], 795, rd.target);
      streak = ok ? streak + 1 : 0;
      ctx.sfx(ok ? "jump" : "bad");
      ctx.sfx(ok ? "good" : "flip");
      ctx.fx.burst(slots[i], 795, ok ? "#70e3cb" : "#e87be7", 46);
      ctx.fx.burst(360, 530, ok ? "#fff0a5" : "#49234f", 24);
      if (ok && [3, 5, 10].includes(streak)) { ctx.sfx("win"); ctx.fx.confetti(ctx.W); }
    };
    const choose = (i: number) => {
      if (ctx.over || pause || !tiles[i]) return;
      if (!tiles[i].correct) { finish(false, i); return; }
      cursor++;
      ctx.sfx("pop");
      layout();
      if (cursor === text.length) finish(true, i);
    };
    return {
      update(dt) {
        const scaled = dt * ctx.speed;
        if (pause > 0) {
          pause = Math.max(0, pause - scaled);
          if (!pause && !ctx.over) { rd = ctx.round(3, { speak: false }); display(); }
        } else if (!ctx.over) {
          clock += scaled;
          if (clock > 8 + text.length * 1.3) {
            streak = 0; jam = true; pause = fade; impact = 1;
            ctx.hurt(360, 796); ctx.sfx("flip"); ctx.fx.burst(360, 796, "#a34a92", 52);
          }
        }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "castle", ctx.t);
        card(g, 210, 215, 300, 208, { fill: "#ffffff", fill2: "#e8efff", r: 40 });
        ctx.item(g, rd.target, rd.target.emoji ? "w2p" : "w2e", 360, 316, 126);
        const columns = Math.min(12, text.length);
        const cell = Math.min(73, 606 / Math.max(1, columns));
        for (const [i, ch] of text.entries()) {
          const row = Math.floor(i / columns);
          const count = Math.min(columns, text.length - row * columns);
          const x = 360 + (i % columns - (count - 1) / 2) * cell;
          const y = 486 + row * 66;
          const shown = i < cursor || !letter.test(ch);
          card(g, x - cell * .45, y - 26, cell * .9, 54, { fill: shown ? "#bde8ca" : "#ffffff", fill2: jam ? "#eab0d9" : "#c7dcf2", r: 12 });
          if (shown) txt(g, ch, x, y, { size: cell * .65, color: "#213345" });
        }
        for (const [i, tile] of tiles.entries()) {
          const x = slots[i];
          const shaking = jam && pause > 0 && i === impact ? Math.sin(pause * 60) * 12 : 0;
          card(g, x - 94 + shaking, 739, 188, 108, { fill: jam && i === impact && pause ? "#d188d1" : "#ffe9a8", fill2: "#ffc94d", r: 22, glow: i === focus || (ctx.hintOn && tile.correct) ? "#fffa9f" : undefined });
          if (tile.glyph) txt(g, tile.glyph, x + shaking, 794, { size: 63, color: "#5a3a00" });
          else ctx.item(g, tile.word, "p2w", x + shaking, 794, 72);
        }
      },
      down(p) { if (p.y >= 739 && p.y <= 847) choose(slots.findIndex(x => Math.abs(p.x - x) <= 95)); },
      dir(d) {
        const n = tiles.length;
        if (n) focus = focus < 0 ? 0 : (focus + (d === "left" || d === "up" ? n - 1 : 1)) % n;
      },
      act() { choose(focus); },
      hint() { focus = tiles.findIndex(t => t.correct); },
      solve() {
        const i = tiles.findIndex(t => t.correct);
        if (!pause && i >= 0) return { x: slots[i], y: 794 };
      },
    };
  },
};

export const bandejas: GameDef = {
  id: "bandejas", mechanic: "market-delivery", name: { es: "Ordena el Mercado", en: "Sort the Market" }, icon: "🧺",
  howto: { es: "Arrastra cada cosa a su cesta, o toca la cesta.", en: "Drag each delivery to its matching basket, or tap the basket." },
  goal: 8, theme: "sunset", dpad: true,
  make(ctx) {
    const baskets = [130, 360, 590];
    const beltY = 452;
    let rd = ctx.round(3);
    let belt = 0, crateX = 117, crateY = beltY, focus = -1, streak = 0;
    let held = false, stop = 0, impactX = 360, success = false;
    const delay = .72;
    const startOrder = () => {
      rd = ctx.round(3);
      crateX = 117; crateY = beltY;
      held = false; focus = -1;
    };
    const effect = (x: number, right: boolean) => {
      impactX = x; success = right; stop = delay;
      const bonus = right && [3, 5, 10].includes(streak);
      ctx.sfx(right ? "flip" : "bad");
      ctx.sfx(right ? (bonus ? "win" : "pop") : "jump");
      ctx.fx.burst(x, 789, right ? "#ffd15e" : "#ff8148", bonus ? 66 : 36);
      ctx.fx.burst(x, 794, right ? "#fff6be" : "#875143", right ? 19 : 34);
      if (bonus) ctx.fx.confetti(ctx.W);
    };
    const deliver = (i: number) => {
      const word = rd.options[i];
      if (ctx.over || stop > 0 || !word) return;
      held = false;
      const right = word.id === rd.target.id;
      ctx.say(word.es);
      ctx.answer(right, baskets[i], 789, rd.target);
      streak = right ? streak + 1 : 0;
      effect(baskets[i], right);
    };
    const binAt = (x: number, y: number) => y >= 700 && y <= 916 ? baskets.findIndex(b => Math.abs(x - b) <= 106) : -1;
    return {
      update(dt) {
        const scaled = dt * ctx.speed;
        if (stop > 0) {
          stop = Math.max(0, stop - scaled);
          if (!stop && !ctx.over) startOrder();
          return;
        }
        if (ctx.over) return;
        const rate = 62 + ctx.level * 4;
        belt += scaled * rate;
        if (!held) {
          crateX += scaled * rate;
          crateY += (beltY - crateY) * Math.min(1, scaled * 12);
        }
        if (crateX > 650 && !held) {
          streak = 0;
          ctx.hurt(crateX, beltY);
          effect(baskets[2], false);
        }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "sunset", ctx.t);
        card(g, 26, beltY - 57, 668, 114, { fill: "#6d523c", fill2: "#2b2230", r: 22 });
        g.fillStyle = "#ffe6b3a0";
        for (let i = 0; i < 12; i++) g.fillRect(42 + (belt + i * 54) % 632, beltY + 38, 24, 5);
        if (!stop) {
          card(g, crateX - 62, crateY - 48, 124, 96, { fill: "#efb36a", fill2: "#a75b38", border: "#f7d6a0", r: 12 });
          g.strokeStyle = "#79402d"; g.lineWidth = 8;
          g.beginPath(); g.moveTo(crateX - 44, crateY - 26); g.lineTo(crateX + 44, crateY + 26); g.stroke();
        }
        for (const [i, w] of rd.options.entries()) {
          const x = baskets[i];
          const focused = focus === i;
          card(g, x - 101, 710, 202, 190, { fill: "#c98f45", fill2: "#8a5a2c", border: "#e8c68e", r: 34, glow: focused ? "#fff2b0" : undefined });
          ctx.item(g, w, rd.mode, x, 787, 82, { hl: ctx.hintOn && w.id === rd.target.id ? 1 : 0 });
        }
        if (stop) {
          const fade = stop / delay;
          g.save(); g.globalAlpha = fade;
          for (let i = 0; i < 9; i++) {
            const angle = i * Math.PI * 2 / 9 + 1.4 * (1 - fade);
            const radius = 24 + (1 - fade) * 123;
            const x = impactX + Math.cos(angle) * radius;
            const y = 790 + Math.sin(angle) * radius;
            g.translate(x, y); g.rotate(angle);
            g.fillStyle = success ? "#ffe58c" : "#712d2d";
            g.fillRect(-10, -5, 20, 10);
            g.rotate(-angle); g.translate(-x, -y);
          }
          g.restore();
        }
      },
      down(p) {
        if (stop || ctx.over) return;
        const i = binAt(p.x, p.y);
        if (i >= 0) deliver(i);
        else if (Math.abs(p.x - crateX) <= 64 && Math.abs(p.y - crateY) <= 55) held = true;
      },
      move(p) {
        if (held) {
          crateX = clamp(p.x, 30, 690);
          crateY = clamp(p.y - 40, 237, 850);
        }
      },
      up(p) {
        if (!held) return;
        held = false;
        const i = binAt(p.x, p.y);
        if (i >= 0) deliver(i);
        else crateY = beltY;
      },
      dir(d) {
        const count = rd.options.length;
        if (count) focus = focus < 0 ? 0 : (focus + (d === "left" || d === "up" ? count - 1 : 1)) % count;
      },
      act() { if (focus >= 0) deliver(focus); },
      hint() { focus = rd.options.findIndex(w => w.id === rd.target.id); },
      solve() {
        const i = rd.options.findIndex(w => w.id === rd.target.id);
        return stop || i < 0 ? undefined : { x: baskets[i], y: 790 };
      },
    };
  },
};

export const simon: GameDef = {
  id: "simon", mechanic: "sequence-memory", name: { es: "Simón Dice", en: "Simon Says" }, icon: "🧠",
  howto: { es: "Mira y escucha. Luego toca los dibujos en el mismo orden.", en: "Watch and listen. Remember the pad before the console lights go out." },
  goal: 8, theme: "night", dpad: true,
  make(ctx) {
    const positions = [133, 360, 587];
    let rd = ctx.round(3, { speak: false });
    let phase: "show" | "play" | "reset" = "show";
    let clock = 0, focus = -1, tapped = -1, streak = 0, success = false;
    const showAt = () => Math.max(.68, 1.03 - ctx.level * .026);
    const reveal = () => {
      phase = "show"; clock = 0; focus = -1; tapped = -1;
      ctx.setPrompt({ say: rd.target.es });
      ctx.say(rd.target.es);
    };
    reveal();
    const result = (i: number, correct: boolean, timedOut = false) => {
      tapped = i; success = correct; phase = "reset"; clock = 0;
      if (!timedOut) ctx.answer(correct, positions[i], 586, rd.target);
      else ctx.hurt(positions[i], 586);
      streak = correct ? streak + 1 : 0;
      ctx.sfx(correct ? "flip" : "bad"); ctx.sfx(correct ? "good" : "tick");
      ctx.fx.burst(positions[i], 586, correct ? "#a0edfa" : "#8246e8", 49);
      ctx.fx.burst(positions[i], 586, correct ? "#d4ffe6" : "#d994ff", 26);
      if (correct && [3, 5, 10].includes(streak)) { ctx.sfx("win"); ctx.fx.confetti(ctx.W); }
    };
    const select = (i: number) => {
      const choice = rd.options[i];
      if (ctx.over || phase !== "play" || !choice) return;
      ctx.say(choice.es);
      result(i, choice.id === rd.target.id);
    };
    return {
      update(dt) {
        if (ctx.over) return;
        clock += dt * ctx.speed;
        if (phase === "show" && clock >= showAt()) {
          phase = "play"; clock = 0;
          ctx.setPrompt({ say: T.yourTurn, es: T.yourTurn, en: "Your turn" });
          ctx.say(T.yourTurn);
        } else if (phase === "play" && clock >= 6) {
          result(1, false, true);
        } else if (phase === "reset" && clock >= .68) {
          rd = ctx.round(3, { speak: false });
          reveal();
        }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "night", ctx.t);
        card(g, 24, 345, 672, 395, { fill: "#374265", fill2: "#17223e", r: 37, border: "#697da8" });
        for (let track = 0; track < 4; track++) {
          g.fillStyle = track % 2 ? "#aecde94d" : "#8b73b06e";
          g.fillRect(54, 396 + track * 17, 612, 3);
        }
        for (const [i, w] of rd.options.entries()) {
          const x = positions[i];
          const lit = phase === "show" && w.id === rd.target.id || phase === "reset" && i === tapped;
          const hit = phase === "reset" && i === tapped;
          const tint = hit && !success ? "#5a2270" : lit ? "#347e91" : "#24284b";
          card(g, x - 100, 482, 200, 208, { fill: tint, fill2: "#1b2943", r: 22, glow: lit || i === focus ? "#9be7fd" : undefined });
          ctx.item(g, w, w.emoji ? "w2p" : "w2e", x, 586, 82, { hl: lit || ctx.hintOn && w.id === rd.target.id ? 1 : 0 });
          if (hit) {
            const r = 56 + clock * 42;
            g.strokeStyle = success ? "#95ffe2" : "#d98af9"; g.lineWidth = 5;
            g.beginPath(); g.arc(x, 586, r, 0, Math.PI * 2); g.stroke();
          }
        }
        const fraction = phase === "show" ? clock / showAt() : phase === "play" ? 1 - clock / 6 : 0;
        g.fillStyle = "#202742"; g.fillRect(64, 710, 592, 8);
        g.fillStyle = "#91f7e0"; g.fillRect(64, 710, Math.max(0, fraction) * 592, 8);
      },
      down(p) {
        if (p.y > 482 && p.y < 690) select(positions.findIndex(x => Math.abs(p.x - x) < 100));
      },
      dir(d) {
        const n = rd.options.length;
        if (n) focus = focus < 0 ? 0 : (focus + (d === "left" || d === "up" ? n - 1 : 1)) % n;
      },
      act() { select(focus); },
      hint() { focus = rd.options.findIndex(w => w.id === rd.target.id); },
      solve() {
        const i = rd.options.findIndex(w => w.id === rd.target.id);
        if (phase === "play" && i >= 0) return { x: positions[i], y: 586 };
      },
    };
  },
};

export const frases: GameDef = {
  id: "frases", mechanic: "word-press", name: { es: "Arma la Frase", en: "Build the Sentence" }, icon: "💬",
  howto: { es: "Escucha la frase. Toca las palabras en orden.", en: "Listen to each part of the message. Catch its word in the press." },
  goal: 8, theme: "meadow", dpad: true,
  make(ctx) {
    const lanes = [135, 360, 585];
    const sheet: Word[] = [];
    const slotY = 370;
    let rd = ctx.round(3);
    let scroll = 0, phase = 0, focus = -1, streak = 0;
    let recovery = 0, impact = 0, printed = false, power = false;
    const rest = .52;
    const yAt = (i: number) => 535 + scroll + Math.sin(phase * 2 + i) * 12;
    const advance = () => {
      rd = ctx.round(3);
      scroll = 0; focus = -1;
    };
    const feedback = (x: number, y: number, ok: boolean) => {
      impact = x; printed = ok; recovery = rest;
      power = ok && [3, 5, 10].includes(streak);
      ctx.sfx(ok ? "flip" : "bad");
      ctx.sfx(ok ? (power ? "win" : "tick") : "pop");
      ctx.fx.burst(x, y, ok ? "#f2d782" : "#8e61ba", power ? 63 : 37);
      ctx.fx.burst(x, y, ok ? "#b9ffcd" : "#3c2656", ok ? 19 : 32);
      if (power) ctx.fx.confetti(ctx.W);
    };
    const press = (i: number) => {
      const tile = rd.options[i];
      if (!tile || ctx.over || recovery > 0) return;
      const correct = tile.id === rd.target.id;
      ctx.say(tile.es);
      ctx.answer(correct, lanes[i], yAt(i), rd.target);
      streak = correct ? streak + 1 : 0;
      if (correct) {
        if (sheet.length === 3) sheet.shift();
        sheet.push(tile);
      }
      feedback(lanes[i], yAt(i), correct);
    };
    return {
      update(dt) {
        const scaled = dt * ctx.speed;
        phase += scaled;
        if (recovery > 0) {
          recovery = Math.max(0, recovery - scaled);
          if (recovery === 0 && !ctx.over) advance();
          return;
        }
        if (ctx.over) return;
        scroll += scaled * (51 + ctx.level * 3);
        if (scroll > 340) {
          streak = 0;
          ctx.hurt(360, 900);
          feedback(360, 900, false);
        }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "meadow", ctx.t);
        card(g, 24, 257, 672, 194, { fill: "#344759", fill2: "#202b43", r: 24 });
        card(g, 38, 332, 644, 83, { fill: "#fff4d6", fill2: "#e6ca9b", r: 10 });
        for (const [i, w] of sheet.entries()) ctx.item(g, w, "p2w", lanes[i], slotY, 68);
        for (let i = 0; i < ctx.goal; i++) {
          const width = 588 / ctx.goal;
          g.fillStyle = i < ctx.progress ? "#79dda3" : "#586075";
          g.fillRect(66 + i * width, 296, Math.max(3, width - 4), 8);
        }
        for (const [i, w] of rd.options.entries()) {
          const x = lanes[i], y = yAt(i);
          card(g, x - 103, 486, 206, 418, { fill: "#505d65", fill2: "#25364b", r: 20 });
          if (!recovery) {
            card(g, x - 94, y - 47, 188, 94, { fill: "#fee7af", fill2: "#cba676", r: 14, glow: i === focus ? "#fff09e" : undefined });
            ctx.item(g, w, rd.mode, x, y, 78, { hl: ctx.hintOn && w.id === rd.target.id ? 1 : 0 });
          }
        }
        if (recovery > 0) {
          const age = 1 - recovery / rest;
          const y = printed ? 478 - age * 94 : 602 + age * 134;
          const colors = printed ? "#ffe9ae" : "#be91ef";
          g.strokeStyle = colors; g.lineWidth = (power ? 9 : 6) * (1 - age);
          for (let i = 0; i < 5; i++) {
            const x = impact + (i - 2) * age * 20;
            g.beginPath(); g.moveTo(x, y - 17 - i * 4); g.lineTo(x + (i - 2) * age * 12, y + 16 + i * 6); g.stroke();
          }
        }
      },
      down(p) {
        const i = rd.options.findIndex((_, index) => Math.abs(p.x - lanes[index]) <= 100 && Math.abs(p.y - yAt(index)) <= 52);
        if (i >= 0) press(i);
      },
      dir(d) {
        const count = rd.options.length;
        if (count) focus = focus < 0 ? 0 : (focus + (d === "left" || d === "up" ? count - 1 : 1)) % count;
      },
      act() { if (focus >= 0) press(focus); },
      hint() { focus = rd.options.findIndex(w => w.id === rd.target.id); },
      solve() {
        const i = rd.options.findIndex(w => w.id === rd.target.id);
        return recovery || i < 0 ? undefined : { x: lanes[i], y: yAt(i) };
      },
    };
  },
};

export const piedras: GameDef = {
  id: "piedras", mechanic: "current-crossing", name: { es: "Las Piedras del Pantano", en: "Swamp Stepping Stones" }, icon: "🪨",
  howto: { es: "Mueve el dedo para guiar al peregrino. Salta a la piedra con la palabra correcta.", en: "Steer the pilgrim to the stone that matches the word." },
  goal: 12, theme: "water", dpad: true,
  make(ctx) {
    ctx.manualEnd = true;
    const lanes = [135, 360, 585];
    const stepY = 520;
    const colors = ["#b0fbf0", "#ffd479", "#fff2b5"];
    let rd = ctx.round(3);
    let clock = 0, current = 0, scroll = 0, focus = -1, streak = 0;
    let hero = { x: 360, y: 882 };
    let crossing: { x: number; y: number; age: number; right: boolean } | undefined;
    let splash = 0, splashX = 360, splashY = stepY, surge = false;
    const pace = () => ctx.speed;
    const drift = (i: number) => Math.sin(current * (.9 + ctx.level * .1) + i * 1.9) * (14 + ctx.level * 2);
    const xAt = (i: number) => lanes[i] + drift(i);
    const yAt = (i: number) => stepY + (i % 2 ? 64 : 0);
    const passed = () => ctx.progress >= ctx.goal;
    const next = () => {
      if (ctx.over) return;
      rd = ctx.round(3);
      clock = 0;
      focus = -1;
    };
    const strike = (x: number, y: number, right: boolean) => {
      splash = 1;
      splashX = x; splashY = y;
      surge = right && [3, 5, 10].includes(streak);
      ctx.sfx(right ? "jump" : "bad");
      ctx.sfx(right ? (surge ? "win" : "pop") : "flip");
      ctx.fx.burst(x, y, right ? "#8ff8e7" : "#7997ba", right ? 36 : 44);
      ctx.fx.burst(x, y, right ? "#ffe892" : "#c5efff", surge ? 48 : 23);
      if (surge) ctx.fx.confetti(ctx.W);
    };
    const choose = (i: number) => {
      if (ctx.over || crossing || !rd.options[i]) return;
      const selected = rd.options[i], x = xAt(i), y = yAt(i);
      const right = selected.id === rd.target.id;
      ctx.say(selected.es);
      ctx.answer(right, x, y, rd.target);
      streak = right ? streak + 1 : 0;
      strike(x, y, right);
      crossing = { x, y, age: 0, right };
    };
    return {
      update(dt) {
        const scaled = dt * pace();
        current += scaled;
        splash = Math.max(0, splash - scaled * 2.2);
        if (ctx.over) return;
        if (crossing) {
          crossing.age += scaled;
          if (crossing.age >= .56) {
            if (crossing.right) {
              hero = { x: crossing.x, y: 882 };
              scroll += 36;
            }
            crossing = undefined;
            if (passed()) ctx.finish(true);
            else next();
          }
          return;
        }
        clock += scaled;
        if (clock > 9 - .26 * ctx.level) {
          streak = 0;
          ctx.hurt(hero.x, hero.y);
          strike(hero.x, hero.y, false);
          if (!ctx.over) next();
        }
      },
      draw(g) {
        backdrop(g, ctx.W, ctx.H, "water", ctx.t);
        g.fillStyle = lin(g, 0, 220, 0, 1000, [[0, "#196c78"], [1, "#092c54"]]);
        g.fillRect(0, 220, 720, 780);
        for (let i = 0; i < 14; i++) {
          const y = 235 + (i * 55 + scroll + current * 37) % 760;
          g.fillStyle = i % 2 ? "#8bdef357" : "#51c1d066";
          g.beginPath(); g.ellipse((i * 137 + current * 25) % 720, y, 52, 3, 0, 0, 6.283); g.fill();
        }
        g.fillStyle = "#14353b"; g.fillRect(0, 905, 720, 95);
        for (let i = 0; i < ctx.goal; i++) {
          g.fillStyle = i < ctx.progress ? "#b3f49c" : "#395764";
          const step = 560 / ctx.goal;
          g.fillRect(80 + i * step, 937, Math.max(5, step - 4), 9);
        }
        for (const [i, word] of rd.options.entries()) {
          const x = xAt(i), y = yAt(i);
          g.fillStyle = "#091b39a0";
          g.beginPath(); g.ellipse(x, y + 24, 104, 48, 0, 0, 6.283); g.fill();
          g.fillStyle = lin(g, 0, y - 35, 0, y + 49, [[0, "#aad3d1"], [1, "#254461"]]);
          g.beginPath(); g.ellipse(x, y, 102, 50, 0, 0, 6.283); g.fill();
          if (focus === i) {
            g.lineWidth = 5; g.strokeStyle = colors[1]; g.stroke();
          }
          ctx.item(g, word, rd.mode, x, y, 78, { hl: ctx.hintOn && word.id === rd.target.id ? 1 : 0 });
        }
        if (splash > 0) {
          const age = 1 - splash;
          for (let i = 0; i < 3; i++) {
            const radius = 14 + age * 112 + i * 13;
            g.beginPath(); g.ellipse(splashX, splashY, radius, radius * .36, 0, 0, 6.283);
            g.lineWidth = (surge ? 8 : 5) * splash;
            g.strokeStyle = crossing?.right ? colors[i] : "#9fdcff";
            g.stroke();
          }
        }
        const t = crossing ? Math.min(1, crossing.age / .56) : 0;
        const x = crossing ? hero.x + (crossing.x - hero.x) * t : hero.x;
        const y = crossing ? hero.y + (crossing.y - hero.y) * t - Math.sin(t * Math.PI) * 86 : hero.y;
        emoji(g, "🚶", x, y - 30, 66);
      },
      down(p) {
        const i = rd.options.findIndex((_, index) => Math.abs(p.x - xAt(index)) <= 105 && Math.abs(p.y - yAt(index)) <= 65);
        if (i >= 0) choose(i);
      },
      dir(d) {
        if (!rd.options.length) return;
        const count = rd.options.length;
        focus = focus < 0 ? 0 : (focus + (d === "left" || d === "up" ? count - 1 : 1)) % count;
      },
      act() { if (focus >= 0) choose(focus); },
      hint() { focus = rd.options.findIndex(w => w.id === rd.target.id); },
      solve() {
        if (crossing || ctx.over) return;
        const i = rd.options.findIndex(w => w.id === rd.target.id);
        return i < 0 ? undefined : { x: xAt(i), y: yAt(i) };
      },
    };
  },
};
