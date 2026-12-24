import { setPiece } from "./scenery";
import { mission, onSurge, tier } from "./review";
import { person, pilgrimLook, card, clamp, rr, shuffle, txt } from "../draw";
import type { GameDef, Round } from "../engine";
import { S } from "../store";
import { PHRASES, type Word } from "../words";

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
    const scenery = setPiece("parejas");
    type Cd = {
      hazard: number;
      seenBy: number;
      w: Word;
      pic: boolean;
      x: number;
      y: number;
      open: number;
      done: boolean;
      flash: number;
    };
    const rank = tier(ctx);
    let duel = false,
      player = 1,
      mist = 0,
      board = 0,
      clock = 0;
    const scores = [0, 0, 0];
    const signs = ["", "❄", "☀", "◷", "≋"];
    const depth = Math.floor((((ctx as typeof ctx & { level: number }).level ?? 1) - 1) / 2);
    const water = ["#125e74", "#285797", "#43368c", "#0b7067", "#451d61"][depth];
    let sonar = 0,
      ox = 0,
      oy = 0,
      sinking = 0;
    function ping(c: Cd) {
      sonar = 1.25;
      ox = c.x + 95;
      oy = c.y + 75;
      let best: Cd | undefined,
        dist = Infinity;
      for (const z of cards) {
        if (z.done || z === c) continue;
        const dx = Math.abs(z.x - c.x),
          dy = Math.abs(z.y - c.y);
        const n = dx + dy;
        if (n < dist) {
          best = z;
          dist = n;
        }
        if (
          (depth === 0 && n <= 215) ||
          (depth === 1 && !dy) ||
          (depth === 2 && !dx) ||
          (depth === 3 && dx === 215 && dy === 164) ||
          (depth === 4 && n > 430)
        )
          z.flash = 1.6;
      }
      if (best) best.flash = 1.55;
      ctx.sfx("good");
    }
    let flips = 0,
      run = 0,
      loot = 0,
      shuffleIn = 30,
      rival = 0,
      ice = 0,
      eyes = 1;
    const chest = new Set<string>();
    let cards: Cd[] = [],
      preview = 0,
      lock = 0,
      first: Cd | null = null;
    onSurge(ctx, () => {
      preview = 2;
    });
    let cursor = 0;
    const pairs = 3 + rank;
    ctx.goal = Math.ceil(ctx.goal / pairs) * pairs;
    function deal() {
      cursor = 0;
      board++;
      clock = 0;
      mist = 0;
      preview = 3.25;
      const rd = ctx.round(pairs, { speak: false });
      ctx.setPrompt({ say: "", sub: "◆   ↔   ◆" });
      const raw = shuffle(
        rd.options.flatMap((w) => [
          { w, pic: false },
          { w, pic: true },
        ]),
      );
      cards = raw.map((c, i) => ({
        ...c,
        seenBy: 0,
        hazard:
          (i + board + Number((ctx as { level?: number }).level)) % raw.length === 0 && rank
            ? 1
            : i === 4
              ? 2
              : i === 5
                ? 3
                : 0,
        x: 40 + (i % 3) * 215,
        y: 226 + Math.floor(i / 3) * 164,
        open: 0,
        done: false,
        flash: 0,
      }));
    }
    deal();
    const W = 190,
      H = 150;
    const buffered: Cd[] = [];
    const flip = (c: Cd) => {
      if (ctx.over || c.done || c === first) return;
      if (preview > 0) preview = 0;
      cursor = cards.indexOf(c);
      if ((preview > 0 || lock > 0) && !ctx.over && !c.done && c !== first && !buffered.includes(c)) {
        if (buffered.length < 2) buffered.push(c);
        ctx.sfx("tick");
        return;
      }
      if (ctx.over || preview > 0 || lock > 0 || c.done || c.open > 0.5 || c === first) return;
      if (c.hazard === 1) {
        c.hazard = 0;
        ctx.fx.burst(c.x + 94, c.y + 85, "#91eafd", 22);
        ctx.sfx("tick");
        ice = 2;
      }
      if (c.hazard === 2) {
        for (const a of cards) if (a !== c && !a.done && Math.abs(a.x - c.x) + Math.abs(a.y - c.y) < 225) a.flash = 1.3;
        ctx.fx.burst(c.x + 94, c.y + 85, "#ff8222", 25);
      }
      if (c.hazard === 3) ice = 7;
      c.hazard = 0;
      flips++;
      c.open = 0.5;
      ctx.sfx("flip");
      if (!first) {
        ctx.say(c.w.es);
        ctx.setPrompt({ say: c.w.es, sub: "♫" });
        lock = 0.42;
        first = c;
        return;
      }
      ctx.setPrompt({ say: "", sub: "◆   ↔   ◆" });
      if (first.w.id === c.w.id) {
        const a = first;
        first = null;
        if (duel) {
          const steal = c.seenBy === 3 - player || a.seenBy === 3 - player;
          scores[player] += steal ? 2 : 1;
          if (steal) ctx.fx.popup(360, 488, "¡mío! ×2", "#ffe44b");
        }
        chest.add(c.w.id);
        run++;
        loot += Math.min(5, run);
        rival = Math.max(0, rival - 0.05);
        if (run % 3 === 0) {
          eyes++;
          ctx.extraCoins += 3;
          ctx.fx.popup(360, 480, "¡racha! +3", "#fff290");
        }
        if (run % 2 === 0) ice = 5;
        a.done = c.done = true;
        lock = 0.94;
        ping(c);
        if (cards.every((a) => a.done)) {
          ctx.fx.confetti(720);
          ctx.sfx("win");
        }
        rival = Math.max(0, rival - 0.08);
        ctx.answer(true, c.x + W / 2, c.y + H / 2, c.w);
      } else {
        const a = first;
        first = null;
        if (duel) {
          a.seenBy = c.seenBy = player;
          player = 3 - player;
        }
        lock = 1;
        run = 0;
        sinking = 0.75;
        ctx.fx.burst(c.x + 95, c.y + 75, "#ff705e", 32);
        rival = Math.min(0.85, rival + 0.1);
        shuffleIn -= 5;
        ctx.answer(false, c.x + W / 2, c.y + H / 2, a.w);
      }
    };
    return {
      update(dt) {
        sonar = Math.max(0, sonar - dt);
        sinking = Math.max(0, sinking - dt);
        clock += dt;
        mist -= dt;
        if (rank === 3 && board > 1 && clock > 12) {
          mist = 3;
          clock = 0;
          ctx.sfx("tick");
        }
        preview -= dt;
        if (preview <= 0 && lock <= 0 && buffered.length) {
          const card = buffered.shift()!;
          if (cards.includes(card)) flip(card);
        }
        ice -= dt;
        if (preview <= 0 && ice <= 0 && !first && flips && lock <= 0) {
          rival += dt / (75 - 10 * rank);
          if (rival >= 1) {
            ctx.hurt(360, 260);
            rival = 0.25;
          }
          if ((shuffleIn -= dt) <= 0 && !first && lock <= 0) {
            shuffleIn = 30 - rank * 5;
            const active = cards.filter((c) => !c.done);
            if (active.length > 1) {
              const a = active[0],
                b = active[active.length - 1];
              [a.x, b.x] = [b.x, a.x];
              [a.y, b.y] = [b.y, a.y];
              a.flash = b.flash = 1;
              ctx.sfx("tick");
            }
          }
        }
        if (lock > 0 && (lock -= dt) <= 0 && !first) {
          for (const c of cards) if (!c.done) c.open = 0;
          if (cards.every((c) => c.done) && !ctx.over && ctx.progress < ctx.goal) {
            buffered.length = 0;
            deal();
          }
        }
        for (const c of cards) {
          c.flash = Math.max(0, c.flash - dt);
          if (c.open > 0 && c.open < 1) c.open = Math.min(1, c.open + dt * 7);
        }
      },
      draw(g) {
        scenery(g, ctx.t);
        g.fillStyle = water + "aa";
        g.fillRect(0, 145, 720, 855);
        for (let i = 0; i < 14; i++) {
          const y = 1000 - ((ctx.t * 36 + i * 47) % 800);
          g.lineWidth = 2;
          g.strokeStyle = "#91eeff77";
          g.beginPath();
          g.arc(i % 2 ? 694 : 22, y, 5 + (i % 7), 0, 6.29);
          g.stroke();
        }
        if (rank < 2)
          txt(
            g,
            duel ? "① " + scores[1] + "  ② " + scores[2] + " → " + player : !flips ? "① ⇄ ②" : "✦ " + loot,
            360,
            816,
            { size: 36, color: "#b7ffee" },
          );
        g.fillStyle = "#07182f";
        rr(g, 34, 180, 643, 35, 12);
        g.fill();
        txt(g, "◆ " + chest.size, 103, 196, { size: 26, color: "#ffd980" });
        g.fillStyle = ice > 0 ? "#77e3ff" : "#ff634d";
        g.fillRect(188, 191, 296 * rival, 11);
        g.fillStyle = "#54e7bb";
        g.fillRect(188 + 296 * rival, 191, 296 * (1 - rival), 11);
        txt(g, "◉ ×" + eyes, 580, 196, { size: 28, color: "#aaffff" });
        if (sinking > 0) {
          g.fillStyle = "#ff482855";
          g.fillRect(0, 1000 - sinking * 420, 720, 420);
        }
        for (const c of cards) {
          const up = preview > 0 || c.done || c.open > 0.5 || c.flash > 0;
          g.save();
          g.translate(c.x + W / 2, c.y + H / 2);
          const k = c.done ? 1 : c.open > 0 && c.open < 1 ? Math.abs(Math.cos(c.open * Math.PI)) : 1;
          g.scale(Math.max(0.05, k), 1);
          if (mist > 0 && c.y === 390 && !up && !ctx.hintOn) {
            card(g, -W / 2, -H / 2, W, H, { fill: "#91a2b7", fill2: "#546d90", r: 23 });
            txt(g, signs[4], 0, 0, { size: 23, color: "#fff" });
          } else if (up) {
            card(g, -W / 2, -H / 2, W, H, {
              fill: "#ffffff",
              fill2: c.done ? "#c8f3d2" : "#e6efff",
              r: 24,
              glow: c.flash > 0 ? "#ffd93d" : undefined,
            });
            ctx.item(g, c.w, c.pic ? (c.w.emoji ? "w2p" : "w2e") : "p2w", 0, 0, 99, { box: W - 12 });
          } else {
            card(g, -W / 2, -H / 2, W, H, { fill: water, fill2: "#0a1732", r: 24 });
            g.rotate(Math.PI / 4);
            g.strokeStyle = "#b6deff";
            g.lineWidth = 4;
            g.strokeRect(-39, -39, 78, 78);
            g.fillStyle = "#ffda7a";
            g.fillRect(-19, -19, 38, 38);
          }
          g.restore();
          if (buffered.includes(c)) {
            g.strokeStyle = "#95ffce";
            g.lineWidth = 7;
            g.strokeRect(c.x + 7, c.y + 7, W - 14, H - 14);
          }
          if (cards[cursor] === c && !c.done) {
            g.strokeStyle = "#ffdc5a";
            g.lineWidth = 6;
            rr(g, c.x, c.y, W, H, 24);
            g.stroke();
          }
          if (c.hazard > 0 && !up) txt(g, signs[c.hazard], c.x + 164, c.y + 29, { size: 35, color: "#fff" });
        }
        if (sonar > 0) {
          g.save();
          g.lineWidth = 5;
          g.strokeStyle = "#92ffff";
          g.globalAlpha = sonar * 0.55;
          for (let j = 0; j < 2; j++) {
            g.beginPath();
            g.arc(ox, oy, 6 + j * 62 + (1.25 - sonar) * 436, 0, 6.29);
            g.stroke();
          }
          g.restore();
        }
      },
      dir(d) {
        const at = cards[cursor];
        const dx = d === "left" ? -215 : d === "right" ? 215 : 0,
          dy = d === "up" ? -164 : d === "down" ? 164 : 0;
        const i = cards.findIndex((a) => a.x === at.x + dx && a.y === at.y + dy);
        if (i >= 0) cursor = i;
      },
      act() {
        flip(cards[cursor]);
      },
      replay() {
        if (first) ctx.say(first.w.es);
      },
      dbg: () => ({ cards, cursor, first: cards.indexOf(first!), lock, preview }),
      down(p) {
        if (rank < 2 && p.y >= 790 && !flips) {
          duel = !duel;
          ctx.sfx("flip");
          return;
        }
        if (p.y < 225 && p.y > 160 && p.x > 476 && eyes > 0) {
          eyes--;
          preview = 1.6;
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
    const rank = tier(ctx),
      size = 5 + rank,
      unit = 640 / size,
      N = size * size;
    const X = (i: number) => 40 + ((i % size) + 0.5) * unit,
      Y = (i: number) => 260 + (Math.floor(i / size) + 0.5) * unit;
    const cell = (x: number, y: number) =>
      x < 40 || x >= 680 || y < 260 || y >= 900
        ? -1
        : Math.floor((x - 40) / unit) + size * Math.floor((y - 260) / unit);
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
      freeze = 0,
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
      paid = new Uint8Array(4);
    const last = (a: number[]) => a[a.length - 1];
    let cursor = 0,
      request = 0,
      asked = 0;
    const level = Number((ctx as { level?: number }).level);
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
      armed = -1;
      asked = ctx.t;
      if (request < 0) {
        ctx.setPrompt({ say: "", sub: "⚡" });
        return;
      }
      const w = rd.options[request];
      ctx.setPrompt({ say: w.es, sub: w.es });
      ctx.say(w.es);
    }
    function start() {
      rd = ctx.round(board >= 2 ? 5 : 4, { speak: false });
      // A fifth decoy may never take the actual target off the playable board.
      if (rd.options.indexOf(rd.target) === 4) {
        const options = rd.options.slice();
        [options[0], options[4]] = [options[4], options[0]];
        rd = { ...rd, options };
      }
      request = rd.options.indexOf(rd.target);
      pulse = guide = -1;
      train = 0;
      announce();
      cursor = 0;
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
        if ((district + board) % 2 === 0) [x, y] = [y, x];
        if ((level + board) % 2) x = size - 1 - x;
        if ((district + board) % 3 === 0) y = size - 1 - y;
        order.push(y * size + x);
      }
      for (let l = 0, r = size - 1; l <= r; l++, r--) {
        for (let x = l; x <= r; x++) block(x, l);
        for (let y = l + 1; y <= r; y++) block(r, y);
        for (let x = r - 1; x >= l; x--) block(x, r);
        for (let y = r - 1; y > l; y--) block(l, y);
      }
      barriers.clear();
      valves.clear();
      load = count = surge = 0;
      if ((level + board) % 3 === 0) order.reverse();
      if (board % 3 === 2)
        for (let k = 0; k < N; k++) order[k] = Math.floor(order[k] / size) * size + size - 1 - (order[k] % size);
      if (board > 1) {
        barriers.add(order.shift()!);
        barriers.add(order.pop()!);
        for (const j of barriers) owner[j] = -2;
      }
      repair = board % 3 === 1 && board > 1;
      decoy = rd.options.length > 4 ? (barriers.values().next().value ?? -1) : -1;

      paths = [];
      route = [];
      for (let i = 0; i < 4; i++) {
        const a = order.slice(Math.floor((i * order.length) / 4), Math.floor(((i + 1) * order.length) / 4));
        if ((board >= 3 || district >= 2) && a.length > 3) valves.set(a[2], a[1]);
        const w = rd.options[i];
        tint[i] = power[(i + district) % 4];
        widths[i] = Math.min(20, 6 + w.es.length * 1.4);
        route.push(a);
        paths.push([]);
        ends[a[0]] = i;
        ends[last(a)] = i + 4;
      }
    }
    ctx.goal = Math.ceil(ctx.goal / 4) * 4;
    start();
    ctx.manualEnd = true;
    onSurge(ctx, () => {
      freeze = 12;
      night = 0;
    });
    function clear(i: number) {
      for (const j of paths[i]) {
        owner[j] = -1;
        count--;
      }
      paths[i].length = 0;
    }
    function trace(j: number) {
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
        cut = true;
        return;
      }
      if (Math.abs((j % size) - (k % size)) + Math.abs(Math.floor(j / size) - Math.floor(k / size)) !== 1) return;
      if (owner[j] >= 0) return;
      if (valves.has(j) && valves.get(j) !== k) {
        ctx.fx.burst(X(j), Y(j), "#ffac48", 12);
        ctx.sfx("tick");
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
      if (ends[j] === i + 4) {
        if (!paid[i]) {
          if (++load === 3 && !cut) {
            freeze = 4;
            bonus++;
            ctx.extraCoins++;
            ctx.fx.burst(360, 545, "#ffd85a", 34);
          }
          if (load >= 4 && surge > 0 && cut) night += 0.12;
          surge = 2;
          ctx.answer(true, X(j), Y(j), rd.options[i]);
          pulse = i;
          train = 1.55;
          ctx.sfx("good");
          paid[i] = 1;
          request = -1;
          // Route power to the opposite feeder first so a sweep along
          // the streets cannot complete a board by following the last wire.
          const side = (district + board) % 2 ? 3 : 1;
          for (const shift of [2, side, 4 - side]) {
            const next = (i + shift) % 4;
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
          if (!cut) {
            bonus += 3;
            ctx.extraCoins += 3;
            ctx.fx.burst(360, 520, "#ffd85a", 42);
          }
          wait = 1.25;
          ctx.fx.confetti(720);
        } else if (request < 0 && paths.every((p, h) => last(p) === last(route[h]))) {
          // A shortcut can strand dark blocks. Keep every earned answer,
          // reopen only the cables that need rerouting and show the detour.
          for (let h = 0; h < 4; h++)
            if (paths[h].length !== route[h].length || paths[h].some((v, j) => v !== route[h][j])) clear(h);
          freeze = 6;
          guide = paths.findIndex((p) => !p.length);
        }
      }
    }
    function cableLine(g: CanvasRenderingContext2D, a: number[]) {
      if (a.length < 2) return;
      for (let h = 0; h < a.length; h++) {
        const j = a[h],
          k = ends[j] < 0 ? j : a[h === 0 ? 1 : h - 1];
        g.lineTo(X(j) + (X(k) - X(j)) * 0.44, Y(j) + (Y(k) - Y(j)) * 0.44);
      }
    }
    function short(j: number, i: number) {
      if (paid[i]) return;
      ctx.answer(false, X(j), Y(j), rd.options[i]);
      ctx.sfx("bad");
      for (const a of paths[i]) ctx.fx.burst(X(a), Y(a), "#ff7150", 7);
      ctx.fx.burst(X(j), Y(j), "#ff675a", 22);
      tracing = false;
      armed = -1;
      load = 0;
    }
    function begin(j: number) {
      if (j < 0 || wait > 0) return;
      tracing = true;
      const i = ends[j];
      if (i >= 0 && i < 4) {
        if (!paid[i] && i !== request && request >= 0) {
          short(j, request);
          return;
        }
        if (live >= 0 && live !== i) clear(live);
        if (paths[i].length) cut = true;
        clear(i);
        live = i;
        paths[i].push(j);
        owner[j] = i;
        count++;
      } else trace(j);
    }
    // A destination tap sends current as far as the next bend. Manual
    // dragging, backtracking and the directional cursor remain free-form.
    function contact(j: number) {
      if (j < 0 || wait > 0) return;
      const k = ends[j] - 4;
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
      const n = paths[k].length,
        inc = r[n] - r[n - 1];
      for (let h = n; h < r.length && live === k && r[h] - r[h - 1] === inc; h++) trace(r[h]);
      if (live === k) {
        armed = k;
        cursor = last(paths[k]);
        ctx.sfx("tick");
      }
    }
    return {
      update(dt) {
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
        if (tracing && freeze <= 0) night += dt / (50 + rank * 5);
        if (night >= 1) {
          night = 0;
          ctx.hurt(360, 490);
        }
      },
      draw(g) {
        g.fillStyle = "#0b162e";
        g.fillRect(0, 0, 720, 1000);
        const lit = count / (N - barriers.size);
        for (let i = 0; i < 22; i++) {
          const h = 15 + ((i * 43 + level * 17) % 52),
            x = 43 + 29 * i;
          g.fillStyle = i / 22 < lit ? "#3196bf" : "#25375d";
          g.fillRect(x, 248 - h, 25, h);
          g.fillStyle = i / 22 < lit ? "#fff3a8" : "#486286";
          for (let y = 241; y > 252 - h; y -= 10) g.fillRect(x + 6, y, 12, 4);
        }
        for (let j = 0; j < N; j++) {
          const x = X(j),
            y = Y(j),
            e = ends[j];
          g.fillStyle = owner[j] >= 0 ? "#275b6f" : night > j / N ? "#101b31" : roofs[district];
          rr(g, x - unit / 2 + 2, y - unit / 2 + 2, unit - 4, unit - 4, 11);
          g.fill();
          if (j === decoy) {
            g.fillStyle = "#b3c2d7";
            rr(g, x - unit * 0.46, y - unit * 0.46, unit * 0.92, unit * 0.92, 14);
            g.fill();
            const w = rd.options[4];
            ctx.item(g, w, w.emoji ? "w2p" : "w2e", x, y, unit * 0.84, { box: unit * 0.9 });
            continue;
          }
          if (owner[j] === -2) {
            g.fillStyle = "#748392";
            g.fillRect(x - 25, y - 26, 50, 48);
            g.fillStyle = "#0e2134";
            g.fillRect(x - 11, y, 22, 22);
            continue;
          }
          if (valves.has(j)) {
            const d = j - valves.get(j)!;
            txt(g, d === 1 ? "→" : d === -1 ? "←" : d > 0 ? "↓" : "↑", x, y, { size: 32, color: "#f4dd7b" });
          }
          if (e >= 0) {
            if (e === request || (request < 0 && e === guide)) {
              g.strokeStyle = "#4bf9e1";
              g.lineWidth = 6 + 2 * Math.sin(ctx.t * 7);
              rr(g, x - unit * 0.48, y - unit * 0.48, unit * 0.96, unit * 0.96, 15);
              g.stroke();
            }
            g.fillStyle = e < 4 ? (request === e ? "#86ffe6" : "#ffdc8c") : "#e2f4ff";
            rr(g, x - unit * 0.46, y - unit * 0.46, unit * 0.92, unit * 0.92, 14);
            g.fill();
            const w = rd.options[e % 4];
            ctx.item(g, w, e < 4 ? "p2w" : w.emoji ? "w2p" : "w2e", x, y, unit * 0.84, { box: unit * 0.9 });
          }
        }
        for (let i = 0; i < 4; i++) {
          const a = ctx.hintOn || freeze > 0 ? route[i] : paths[i];
          if (a.length > 1) {
            g.strokeStyle = "#060e23";
            g.lineWidth = widths[i] + 8;
            g.beginPath();
            cableLine(g, a);
            g.stroke();
          }
          if (repair && !paths[i].length && !ctx.hintOn && freeze <= 0) {
            const wire = route[i];
            g.strokeStyle = i < 2 ? "#fc754d" : "#466c84";
            g.lineWidth = 6;
            g.beginPath();
            for (let h = 1; h < wire.length - 1; h++) {
              if (i < 2 && h === Math.floor(wire.length / 2)) g.moveTo(X(wire[h]), Y(wire[h]));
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
        }
        if (train > 0 && pulse >= 0 && paths[pulse].length) {
          const cable = paths[pulse];
          for (let k = 0; k < 4; k++) {
            const a = cable[Math.floor((1 - train / 1.55) * cable.length) - k];
            if (a == null || ends[a] >= 0) continue;
            g.fillStyle = k ? tint[pulse] : "#fff";
            g.beginPath();
            g.arc(X(a), Y(a), 13 - 2 * k, 0, Math.PI * 2);
            g.fill();
          }
        }
        if (armed >= 0 && live === armed) {
          const v = last(paths[live]),
            end = last(route[live]);
          g.strokeStyle = tint[live];
          g.lineWidth = 6;
          rr(g, X(end) - unit * 0.47, Y(end) - unit * 0.47, unit * 0.94, unit * 0.94, 13);
          g.stroke();
          g.strokeStyle = "#fff";
          g.lineWidth = 4;
          g.beginPath();
          g.arc(X(v), Y(v), 14 + Math.sin(ctx.t * 7) * 4, 0, 7);
          g.stroke();
        }
        g.lineWidth = 4;
        g.strokeStyle = "#ffcb42";
        rr(g, X(cursor) - unit * 0.47, Y(cursor) - unit * 0.47, unit * 0.94, unit * 0.94, 11);
        g.stroke();
        txt(g, "⚡ " + count + " / " + (N - barriers.size) + "    ★ " + bonus, 159, 964, {
          size: 29,
          color: "#96fff2",
        });
        g.fillStyle = "#fc784d";
        g.fillRect(40, 928, night * 640, 10);
      },
      dir(d) {
        const j = cursor + { up: -size, down: size, left: -1, right: 1 }[d];
        if (j < 0 || j >= N || Math.abs((j % size) - (cursor % size)) > 1) return;
        cursor = j;
        if (live >= 0) trace(cursor);
      },
      act() {
        if (live >= 0) {
          clear(live);
          live = -1;
        } else begin(cursor);
      },
      replay() {
        if (request >= 0) ctx.say(rd.options[request].es);
      },
      dbg: () => ({ cursor, request, live, route, paths, paid: Array.from(paid), wait, size, age: ctx.t - asked }),
      down(p) {
        contact(cell(p.x, p.y));
      },
      move(p) {
        if (ctx.ptr.down && live >= 0) {
          const j = cell(p.x, p.y),
            k = last(paths[live]);
          if (j >= 0 && j !== k && (j % size === k % size || Math.floor(j / size) === Math.floor(k / size))) {
            const inc = (j % size === k % size ? size : 1) * Math.sign(j - k);
            for (let h = k + inc; h !== j + inc && live >= 0; h += inc) {
              trace(h);
              if (live >= 0 && last(paths[live]) !== h) break;
            }
          }
        }
      },
      up(p) {
        trace(cell(p.x, p.y));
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
    const scenery = setPiece("deletrea");
    type Tile = { ch: string; x: number; y: number; used: boolean; shake: number };
    let rd!: Round,
      word: string[] = [],
      filled = 0,
      tiles: Tile[] = [],
      wr = 0,
      wait = 0,
      reveal = false;
    const rank = tier(ctx);
    const shaft = Math.min(4, Math.floor(((ctx as typeof ctx & { level: number }).level - 1) / 2));
    const ink = ["#ffcb68", "#65e7ff", "#cba6ff", "#abff96", "#ff7174"][shaft];
    const suit = uniform();
    let step = 0,
      lift = 0,
      crack = 0;
    const side = () => (shaft === 2 || shaft === 4 ? (filled % 2 ? 599 : 121) : 121);
    const height = () => 430 - (123 * filled) / word.length;
    const queue: Tile[] = [];
    const hot = (tile: Tile) =>
      tiles[flame] === tile || (shaft >= 3 && tiles[(flame + Math.floor(tiles.length / 2)) % tiles.length] === tile);
    let relay = false,
      mimic: Tile | undefined,
      flooded = false,
      glow = false,
      finalRoom = false;
    const vowel = (ch: string) => "aeiouáéíóúü".includes(ch);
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
      relics = 0,
      guard = 0;
    onSurge(ctx, () => {
      boost = 7;
      stone = 0;
    });

    function selectTile(tile: Tile) {
      if (tile.used || wait > 0 || tile === target || reveal) return;
      if (target || cooling > 0) {
        if (!queue.includes(tile)) queue.push(tile);
        ctx.sfx("tick");
        return;
      }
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
      ctx.setPrompt({ say: rd.target.es, sub: "♫" });
      ctx.say(rd.target.es);
      mimic = undefined;
      finalRoom = ctx.progress === ctx.goal - 1;
      word = Array.from(rd.target.es.replace(/\s/g, ""));
      flooded = shaft === 1 || (ctx.progress + rank) % 4 === 2;
      trap = 0;
      flame = 0;
      light = 0;
      stone = 0;
      queue.length = 0;
      lift = step = crack = 0;
      runner = 121;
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
      filled = 0;
      wr = 0;
      reveal = false;
      const per = Math.min(keys.length, Math.max(5, Math.ceil(keys.length / 3))),
        rows = Math.ceil(word.length / per);
      tiles = shuffle(keys.map((ch, i) => ({ ch, i }))).map((o, k) => {
        const row = Math.floor(k / per),
          inRow = Math.min(per, keys.length - row * per),
          col = k % per;
        return {
          ch: o.ch,
          x: 360 + (col - (inRow - 1) / 2) * Math.min(112, 676 / per),
          y: 636 + row * 110,
          used: false,
          shake: 0,
        };
      });
      void rows;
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
        ctx.fx.burst(runner, feet, ink, 12);
        if (filled % 3 === 0) {
          light = 2.5;
          stone = Math.max(0, stone - 0.13);
          ctx.sfx("jump");
        }
        ctx.sfx("pop");
        if (filled >= word.length) {
          flooded = shaft === 1 || (ctx.progress + rank) % 4 === 2;
          glow = ctx.combo >= 2;
          if (guard > 0) {
            ctx.extraCoins += 2;
            ctx.fx.burst(61 + stone * 508, 830, "#fff2a2", 24);
          }
          ctx.answer(true, 360, 495);
          lift = 1.2;
          ctx.sfx("win");
          if (finalRoom) ctx.fx.confetti(720);
          ctx.setPrompt({ say: "", es: rd.target.es });
          if (stone < 0.55) {
            relics++;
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
        wr++;
        ctx.sfx("bad");
        ctx.answer(false, t.x, t.y);
        cooling = 0.6;
        wait = 1.7;
        crack = 1.7;
        reveal = true;
        queue.length = 0;
        ctx.fx.burst(121, 410, "#ff5831", 35);
        ctx.setPrompt({ say: "", es: rd.target.es });
      }
    };
    return {
      update(dt) {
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
        if (wait <= 0 && boost <= 0 && filled > 0) {
          trap += dt;
          if (trap >= 3.8) {
            trap = 0;
            flame = (flame + [1, 2, 1, 3, 5][shaft]) % tiles.length;
            ctx.sfx("tick");
          }
        }
        veil -= dt;
        boost -= dt;
        if (wait <= 0 && boost <= 0 && filled > 0) {
          if (ctx.t - called >= 4)
            stone += (dt * (guard > 0 ? 1.6 : 1)) / (17 + Math.max(0, word.length - 7) * 1.6 - rank * 2);
          if (stone >= 1) {
            ctx.hurt(runner, feet - 50);
            stone = 0;
            guard = 0;
          }
          if (rank > 0 && veil <= 0 && stone > 0.3 && stone < 0.34) {
            veil = 5;
            ctx.sfx("tick");
          }
        }
        if (target) {
          const u = (travel = Math.min(
            1,
            travel + dt * Math.max(1.65, word.length / 9) * (boost > 0 ? 4 : flooded ? 2.1 : cargo ? 2.55 : 3.3),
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
              ctx.fx.burst(runner, feet, "#ff6837", 18);
            }
            if (cargo) {
              const tile = cargo;
              cargo = target = undefined;
              tap(tile);
            } else {
              cargo = target;
              move(cargo);
              ctx.sfx("flip");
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
        scenery(g, ctx.t);
        g.fillStyle = "#100d28cc";
        g.fillRect(0, 143, 720, 857);
        for (const x of [121, 599]) {
          g.fillStyle = ink;
          g.fillRect(x - 3, 187, 6, 248);
          for (let k = 0; k < 7; k++) {
            const y = 430 - k * 20.5;
            g.fillStyle = k <= (6 * filled) / word.length ? ink : "#423b51";
            rr(g, x - 43 + Math.sin(k + shaft) * 14, y, 86, 12, 5);
            g.fill();
          }
        }
        if (lift > 0) {
          g.fillStyle = ink;
          g.fillRect(runner - 54, Math.max(294, feet - lift * (1.2 - lift) * 65), 108, 12);
        }
        if (!target)
          person(
            g,
            runner,
            Math.max(294, feet - Math.sin(step * 8) * 26 - lift * (1.2 - lift) * 65 + crack * (1.7 - crack) * 70),
            0.74,
            suit,
            ctx.t * 3,
            { walk: step > 0 ? 1 : 0, face: runner < 360 ? 1 : -1 },
          );
        card(g, 210, 215, 300, 230, { fill: "#ffffff", fill2: "#e8efff", r: 40 });
        ctx.item(g, rd.target, rd.target.emoji ? "w2p" : "w2e", 360, 330, 142);
        g.fillStyle = "#291832";
        g.fillRect(0, 898, 720, 102);
        g.fillStyle = flooded ? "#09bcde" : "#ff6228";
        for (let i = 0; i < 24; i++) {
          const h = 20 + stone * 49 + 14 * Math.sin(i * 3 + ctx.t * 6);
          g.fillRect(30 * i, 998 - h, 31, h);
        }
        if (relay || (!ctx.progress && !filled))
          txt(g, relay ? (vowel(word[filled] || "") ? "①" : "②") : "⇄", 47, 315, { size: 34, color: ink });
        if (mimic) txt(g, "✹", 52, 409, { size: 39, color: "#ff8b65" });
        if (finalRoom) {
          g.strokeStyle = ink;
          g.lineWidth = 6;
          rr(g, 202, 207, 316, 246, 46);
          g.stroke();
        }
        const bx = 38 + 640 * stone;
        g.fillStyle = "#331d21";
        g.beginPath();
        g.arc(bx, 924, 35, 0, 6.29);
        g.fill();
        g.save();
        g.translate(bx, 924);
        g.rotate(stone * 26);
        g.strokeStyle = "#e1aa6d";
        g.lineWidth = 7;
        g.strokeRect(-18, -18, 36, 36);
        g.restore();
        txt(g, "✦ " + relics, 585, 936, { size: 30, color: ink });
        g.strokeStyle = "#32d6c5";
        g.lineWidth = 10;
        g.beginPath();
        g.arc(360, 332, 101, -1.57, (6.28 * filled) / word.length - 1.57);
        g.stroke();
        const gap = 5,
          sw = Math.min(76, 690 / word.length - gap),
          tot = word.length * (sw + gap) - gap;
        word.forEach((ch, i) => {
          const x = 360 - tot / 2 + i * (sw + gap);
          card(g, x, 467, sw, 96, {
            fill: i < filled ? "#d6f5dc" : "#ffffff",
            fill2: i < filled ? "#8fdca0" : "#dbe5f7",
            r: 18,
            shadow: 4,
          });
          if (i < filled || reveal)
            txt(g, ch, x + sw / 2, 516, { size: Math.min(58, sw), color: reveal ? "#c0392b" : "#1f6b3a" });
        });
        const next = tiles.find((t) => !t.used && t.ch === word[filled]);
        g.strokeStyle = "#bc8746";
        g.lineWidth = 7;
        g.beginPath();
        g.moveTo(0, 622);
        g.quadraticCurveTo(360, cargo ? 777 : 702, 720, 622);
        g.stroke();
        for (const t of tiles) {
          g.fillStyle = "#5b3631";
          g.fillRect(t.x - 50, t.y + 44, 100, 19);
          g.fillStyle = "#ce8654";
          g.fillRect(t.x - 50, t.y + 44, 100, 6);
          if (t.used || t === cargo) continue;
          const sx = t.shake > 0 ? Math.sin(t.shake * 60) * 8 : 0;
          card(g, t.x - 46 + sx, t.y - 46, 92, 92, {
            fill: "#ffe9a8",
            fill2: "#ffc94d",
            r: 22,
            glow: ctx.hintOn && t === next ? "#ffd93d" : tiles[cursor] === t ? "#25faff" : undefined,
          });
          if (hot(t) && trap > 1.8 && boost <= 0) {
            g.fillStyle = trap < 2.65 ? "#ffdc68" : "#ff6325";
            g.fillRect(t.x - 45, t.y + 35, 90, 9);
          }
          txt(g, t.ch, t.x + sx, t.y + 3, { size: 60, color: "#5a3a00" });
          if (queue.includes(t)) {
            g.strokeStyle = ink;
            g.lineWidth = 6;
            rr(g, t.x - 46, t.y - 46, 92, 92, 22);
            g.stroke();
          }
          if (veil > 4 && !glow) {
            g.fillStyle = ink + "44";
            g.fillRect(t.x - 38, t.y + 33, 76, 5);
          }
        }
        txt(g, boostJump <= 0 ? "⇈" : String(Math.ceil(boostJump)), 675, 361, {
          size: 42,
          color: light > 0 ? "#fff" : ink,
        });
        if (mimic) {
          const hop = Math.abs(Math.sin(ctx.t * 15)) * 10;
          card(g, 45 - 28, 415 - 63 - hop, 56, 54, { fill: "#ff8760", fill2: "#bc3437", r: 9 });
          txt(g, mimic.ch, 45, 415 - 35 - hop, { size: 33, color: "#fff" });
          g.fillStyle = "#48242f";
          g.fillRect(45 - 20, 415 - 11 - hop, 11, 10 + hop);
          g.fillRect(45 + 10, 415 - 11 - hop, 11, 18 - hop);
        }
        if (target) {
          // Move the grapnel, keeping the clue and the assembled word readable.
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
        }
      },
      dir(d) {
        if (d === "up") {
          if (boostJump <= 0) {
            leap = true;
            light = 3;
            boostJump = 4;
            ctx.sfx("jump");
          }
          return;
        }
        if (d === "down") {
          selectTile(tiles[cursor]);
          return;
        }
        cursor = (cursor + (d === "left" ? -1 : 1) + tiles.length) % tiles.length;
      },
      act() {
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
        age: ctx.t - called,
      }),
      down(p) {
        if (p.x < 190 && p.y < 360 && !ctx.progress && !filled && !target) {
          relay = !relay;
          ctx.sfx("flip");
          return;
        }
        if (mimic && p.x < 190 && p.y > 365 && p.y < 460) {
          mimic = undefined;
          guard = 0;
          ctx.extraCoins++;
          ctx.fx.popup(108, 408, "+1", "#ffe790");
          ctx.sfx("pop");
          return;
        }
        if (p.y < 470 && p.x > 507 && boostJump <= 0) {
          leap = true;
          light = 3;
          boostJump = 4;
          ctx.sfx("jump");
          return;
        }
        const t = tiles.find((q) => !q.used && Math.abs(p.x - q.x) < 46 && Math.abs(p.y - q.y) < 46);
        if (t) selectTile(t);
      },
      solve() {
        if (ctx.t - called < 4) return;
        const t = tiles.find((x) => !x.used && x.ch === word[filled]);
        if (!target && t === tiles[flame] && trap > 2.15 && light <= 0 && boost <= 0) return;
        return !target && t && cooling <= 0 && !reveal && wait <= 0 ? { x: t.x, y: t.y } : undefined;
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
    const scenery = setPiece("bandejas");
    const rank = tier(ctx),
      timer = [0, 0, 0],
      suit = uniform();
    ctx.goal = Math.ceil(ctx.goal / 3) * 3;
    let cursor = 0,
      active = 0,
      asked = 0;
    const level = Number((ctx as { level?: number }).level);
    const market = Math.floor((level - 1) / 2);
    const awning = ["#c84a37", "#00898e", "#7462be", "#23764c", "#ad3660"][market];
    const coats = ["#ffbc42", "#89f2ff", "#fa97cd"];
    let dragX = 0,
      dragY = 0;
    let originX = 0,
      originY = 0,
      cart = 0,
      misfire = 0;
    let speed = 1,
      counter = 0,
      blocked = -1,
      day = 0;
    let inspector = false,
      perfect = true,
      offer = -1,
      bargain = 0,
      conveyor = -1;
    let firstCustomer = -1;
    let wave: Round,
      hot = 0,
      chain = 0,
      cash = 0,
      freeze = 0,
      held = -1,
      arm = 0,
      served = -1,
      elapsed = 0,
      receipt = 0;
    const order = [0, 1, 2],
      qty = [1, 1, 1],
      x = [0, 0, 0],
      y = [0, 0, 0],
      age = [0, 0, 0];
    let serving = false,
      cursorMoved = false;
    let nextTray = -1,
      dropAt = -1;
    function request(i: number) {
      serving = false;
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
    function deal() {
      day++;
      inspector = ctx.goal - ctx.progress <= 3;
      if (inspector) {
        blocked = -1;
        perfect = true;
      }
      offer = inspector || day % 2 ? -1 : 1;
      bargain = 0;
      conveyor = -1;
      blocked = !inspector && day % 3 === 0 ? 1 : -1;
      const round = ctx.round(3, { speak: false });
      // Vary who calls first so a fixed service route cannot clear the market.
      const options = round.options.slice();
      const target = options.indexOf(round.target);
      if (target === firstCustomer) {
        const other = (target + 1 + Math.floor(Math.random() * 2)) % 3;
        [options[target], options[other]] = [options[other], options[target]];
      }
      wave = { ...round, options };
      firstCustomer = options.indexOf(round.target);
      order.splice(0, 3, ...shuffle([0, 1, 2]));
      for (let i = 0; i < 3; i++) {
        qty[i] =
          i >= ctx.goal - ctx.progress ? 0 : inspector ? 1 : Math.min(4, 1 + (i === 1 ? rank : 0) + ((i + day) % 3));
        timer[i] = 1;
        age[i] = 0;
      }
      for (let i = 0; i < 3; i++) {
        x[i] = [175, 360, 545][order[i]];
        y[i] = order[i] === 1 ? 820 : 606;
      }
      // On a short final wave only some counters have stock.
      request(qty[firstCustomer] ? firstCustomer : qty.findIndex((n) => n > 0));
    }
    deal();
    onSurge(ctx, () => {
      freeze = 9;
      timer.fill(1);
      age.fill(0);
    });
    function serve(i: number) {
      const j = held;
      held = -1;
      if (j < 0 || active < 0 || ctx.over) return;
      // The parcel is the vocabulary choice. A near miss on the counter
      // steers a correct parcel home without turning it into a wrong word.
      i = active;
      if (j === active && qty[j] > 1) conveyor = j;
      if (i === blocked) {
        blocked = -1;
        ctx.fx.burst(360, 380, "#ffb142", 26);
        ctx.sfx("pop");
      }
      if (j !== active) {
        perfect = false;
        conveyor = -1;
        chain = 0;
        timer[i] = 1;
        ctx.answer(false, 120 + i * 240, 355, wave.options[active]);
        arm = 0.5;
        dragX = dragY = 0;
        misfire = 0.5;
        ctx.fx.burst(x[j], y[j], "#ff583a", 42);
        return;
      }
      if (age[j] > 1) {
        perfect = false;
        conveyor = -1;
        ctx.hurt(x[j], y[j]);
        age[j] = 0;
        chain = 0;
        return;
      }
      age[j] = 0;
      served = i;
      originX = dragX || x[j];
      originY = dragY || y[j];
      dragX = dragY = 0;
      cart = 1;
      arm = 0.76 / speed;
      receipt = (timer[i] > 0.5 ? 3 : 1) * (hot > 0 ? 2 : 1) * (chain >= 4 ? 2 : 1);
      timer[i] = 1;
      if (i === offer) {
        receipt += bargain || 3;
        offer = -1;
      }
      cash += receipt;
      counter += receipt;
      if (--qty[i] === 0) {
        conveyor = -1;
        chain++;
        if (inspector && perfect && !qty.some(Boolean)) {
          ctx.extraCoins += 5;
          ctx.fx.confetti(720);
          ctx.sfx("win");
        }
        ctx.answer(true, 120 + i * 240, 385, wave.options[i]);
        const waiting = [0, 1, 2].filter((k) => qty[k] > 0);
        request(waiting.length ? shuffle(waiting)[0] : -1);
        ctx.extraCoins += Math.floor(receipt / 3);
        if (chain % 4 === 0) freeze = 4;
      } else ctx.sfx("good");
    }
    return {
      update(dt) {
        misfire = Math.max(0, misfire - dt);
        cart = Math.max(0, cart - (dt * speed) / 0.76);
        if (arm > 0) {
          if ((arm -= dt) <= 0) {
            served = -1;
            if (!qty.some(Boolean) && ctx.progress < ctx.goal) deal();
          }
          return;
        }
        if (nextTray >= 0) {
          held = nextTray;
          serving = true;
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
        hot = elapsed % 35 > 20 ? 1 : 0;
        freeze -= dt;
        for (let j = 0; j < 3; j++)
          if (active >= 0) {
            if (serving && freeze <= 0 && j === active && ctx.t - asked >= 4) {
              age[j] += dt / (22 - rank * 3);
              if (age[j] > 1.1) age[j] = 0;
              timer[j] -= (dt * (inspector ? 2 : hot ? 1.5 : 1)) / (27 - rank * 3);
              if (timer[j] <= 0) {
                perfect = false;
                chain = 0;
                timer.fill(1);
                age.fill(0);
                ctx.hurt(120 + j * 240, 390);
                break;
              }
            }
            if (j !== held && freeze <= 0 && ctx.t - asked >= 4) {
              const k = order[j];
              const u = elapsed * (1 + market * 0.08);
              const moving = ctx.t - asked > 4 && freeze <= 0;
              const sway =
                market === 1
                  ? Math.cos(u)
                  : market === 2
                    ? Math.sin(u * 2)
                    : market === 3
                      ? Math.sin(u) * Math.cos(u)
                      : market === 4
                        ? Math.sin(u + day) * Math.cos(0.7 * u)
                        : Math.sin(u);
              x[j] =
                k === 1
                  ? 360 - (moving ? 218 * (market === 4 ? sway : Math.sin(0.65 * u + level)) : 0)
                  : (k === 0 ? 175 : 545) + (moving ? 76 * sway : 0);
              y[j] = k === 1 ? 820 : 606;
            }
          }
      },
      draw(g) {
        scenery(g, ctx.t);
        for (let i = 0; i < 12; i++) {
          g.fillStyle = i % 2 ? "#fff4d7" : awning;
          g.fillRect(i * 60, 188, 60, 61);
        }
        txt(g, (inspector ? "♛" : hot ? "✦×2" : freeze > 0 ? "❄" : "◆") + " " + cash + "   ×" + chain, 360, 220, {
          size: 31,
          color: "#fff",
          stroke: "#24172a",
          sw: 7,
        });
        for (let i = 0; i < 3; i++) {
          const X = 120 + i * 240;
          if (qty[i]) {
            const live = i === active;
            const lift = live ? Math.abs(Math.sin(ctx.t * 5)) * 13 : 0;
            person(g, X, 497 - lift, 0.86 + i * 0.045, suit, ctx.t, { walk: live ? 1 : 0 });
            g.fillStyle = coats[i];
            rr(g, X - 24, 437 - lift, 48, 26, 8);
            g.fill();
            card(g, X - 100, 260, 200, 123, {
              fill: live ? "#fffdd6" : "#304963",
              fill2: live ? "#ffbb49" : "#10223e",
              r: 24,
              glow: live ? "#fff5a2" : undefined,
            });
            if (live) {
              txt(g, "🔊", X, 303, { size: 54 });
              txt(g, "×" + qty[i], X, 357, { size: 29, color: "#432932" });
              for (let n = 0; n < 2; n++) txt(g, "⌃", X + 62, 361 - n * 27 - lift, { size: 32, color: "#774522" });
            } else txt(g, "•••", X, 320, { size: 39, color: coats[i] });
            g.fillStyle = timer[i] < 0.3 ? "#ff4f55" : "#21ce98";
            g.fillRect(X - 95, 385, 190 * timer[i], 9);
          }
          if (served === i) txt(g, "+" + receipt, X, 414, { size: 42, color: "#ffdb62", stroke: "#34163d", sw: 6 });
        }
        if (offer >= 0 && blocked < 0)
          txt(g, bargain ? "✦5" : "✦3→5", 440, 464, { size: 24, color: "#ffec84", stroke: "#291d3c", sw: 5 });
        if (blocked >= 0) txt(g, "⛓", 430, 463, { size: 37, color: "#fff" });
        txt(g, speed === 1 ? "↟ 15" : "↟↟", 98, 960, { size: 30, color: counter >= 15 ? "#ffff83" : "#a9b9d3" });
        txt(g, "❄ 9", 624, 960, { size: 30, color: counter >= 9 ? "#83ffff" : "#a9b9d3" });
        if (!chain) txt(g, "◆ " + counter, 360, 955, { size: 32, color: "#fff" });
        for (let i = 0; i < 2; i++) {
          card(g, 8, 510 + i * 215, 704, 190, { fill: "#384965", fill2: "#101825", r: 28 });
          for (let j = 0; j < 10; j++) {
            g.fillStyle = "#64859a";
            g.fillRect(22 + j * 67 + ((elapsed * 105) % 42) * (1 - 2 * i) + 22 * i, 538 + i * 215, 5, 135);
          }
        }
        for (let j = 0; j < 3; j++)
          if (active >= 0 && held !== j) {
            if (order[j] === cursor && held < 0 && cursorMoved)
              txt(g, "▼", x[j], y[j] - 92, { size: 29, color: "#ffe64e", stroke: "#2d2641", sw: 4 });
            const w = wave.options[j];
            card(g, x[j] - 87, y[j] - 79, 174, 158, { fill: "#fff", fill2: age[j] > 1 ? "#ff6758" : "#fac884", r: 22 });
            ctx.item(g, w, w.emoji ? "w2p" : "w2e", x[j], y[j] - 12, 84, { hl: ctx.hintOn && j === active ? 1 : 0 });
            g.fillStyle = age[j] > 0.6 ? "#fb5536" : awning;
            rr(g, x[j] - 57, y[j] + 52, 114 * Math.max(0.02, 1 - age[j]), 9, 4);
            g.fill();
          }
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
          card(g, a - 61, b - 60, 122, 112, { fill: "#fff", fill2: "#ffbd58", r: 20 });
          const w = wave.options[j];
          ctx.item(g, w, w.emoji ? "w2p" : "w2e", a, b - 8, 74);
          for (const u of [-34, 34]) {
            g.fillStyle = "#151e40";
            g.beginPath();
            g.arc(a + u, b + 56, 15, 0, 6.29);
            g.fill();
          }
        }
        if (misfire > 0) {
          g.fillStyle = "#e8433844";
          g.fillRect(0, 510, 720, 400);
        }
      },
      down(p) {
        if (active < 0) return;
        if (arm > 0) {
          if (conveyor >= 0) {
            ctx.sfx("tick");
            return;
          }
          nextTray = qty.findIndex((_, j) => Math.abs(x[j] - p.x) < 92 && Math.abs(y[j] - p.y) < 84);
          dropAt = -1;
          ctx.sfx("tick");
          return;
        }
        if (p.y >= 914) {
          if (p.x < 192 && counter >= 15 && speed === 1) {
            speed = 1.35;
            counter -= 15;
            ctx.sfx("good");
          } else if (p.x >= 524 && counter >= 9) {
            freeze = 8;
            counter -= 9;
            ctx.sfx("good");
          }
          return;
        }
        if (offer >= 0 && !bargain && p.x > 256 && p.x < 464 && p.y > 412 && p.y < 488 && blocked < 0) {
          bargain = 5;
          timer[offer] *= 0.55;
          ctx.sfx("tick");
          return;
        }
        if (p.y < 505) {
          const i = Math.floor(p.x / 240);
          if (i === blocked) {
            blocked = -1;
            ctx.sfx("pop");
          } else if (held >= 0) serve(i);
          else if (i === active) ctx.say(wave.options[i].es);
          return;
        }
        for (let i = 0; i < 3; i++)
          if (Math.abs(x[i] - p.x) < 92 && Math.abs(y[i] - p.y) < 84) {
            held = i;
            serving = true;
            ctx.sfx("flip");
            break;
          }
      },
      move(p) {
        if (held >= 0) {
          dragX = clamp(p.x, 65, 655);
          dragY = clamp(p.y, 290, 888);
        }
      },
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
            ctx.sfx("tick");
            return;
          }
          if (nextTray >= 0) dropAt = cursor;
          else nextTray = order.indexOf(cursor);
          ctx.sfx("tick");
          return;
        }
        serving = true;
        if (held < 0) {
          const j = order.indexOf(cursor);
          held = j;
        } else serve(cursor);
      },
      dir(d) {
        cursorMoved = true;
        if (d === "left" || d === "right") cursor = (cursor + (d === "left" ? 2 : 1)) % 3;
      },
      dbg: () => ({ arm, held, order, qty, cursor, active, age: ctx.t - asked }),
      replay() {
        if (active >= 0) ctx.say(wave.options[active].es);
      },
      solve() {
        if (arm > 0 || ctx.t - asked < 4) return;
        if (blocked >= 0) return { x: 360, y: 380 };
        const i = active;
        if (i >= 0) return { x: x[i], y: y[i], to: { x: 120 + i * 240, y: 340 } };
      },
    };
  },
});

export { simon } from "./chimes";

/* 17 ─ FRASES: put the words of a sentence in order ──────────────────────── */
export const frases: GameDef = mission({
  id: "frases",
  mechanic: "sentence-builder",
  name: { es: "Arma la Frase", en: "Build the Sentence" },
  icon: "💬",
  howto: { es: "Escucha la frase. Toca las palabras en orden.", en: "Listen to the sentence. Tap the words in order." },
  goal: 8,
  theme: "meadow",
  make(ctx) {
    const scenery = setPiece("frases");
    type T = { s: string; x: number; y: number; used: boolean; shake: number };
    const rank = tier(ctx);
    const codes = new Set<string>();
    let channel = 0,
      dial = 0,
      tuned = false,
      chasing = 0,
      armor = 0,
      trace = 0;
    let message = "",
      intel = 0,
      alarm = 0,
      signal = 0,
      cloak = 0,
      chain = 0,
      agents = 0,
      step = 0,
      swap = 0;
    const suit = uniform();
    onSurge(ctx, () => {
      cloak = 7;
      alarm = 0;
    });
    const phrases = PHRASES.map((p) => ({ ...p, emoji: "", cat: "phrase" }));
    let cooling = 0,
      cursor = 0,
      called = 0;
    let pendingPiece: T | undefined;
    let ph: Word = phrases[0],
      words: string[] = [],
      filled = 0,
      tiles: T[] = [],
      wr = 0,
      wait = 0,
      reveal = false;
    const spawn = () => {
      const list = phrases.filter((p) => p.es.split(" ").length <= 3 + rank + Math.floor(ctx.progress / 3));
      const focus = (ctx as unknown as { focus?: Word[] }).focus;
      const rd = ctx.round(3, {
        from: focus?.length && focus.length >= 5 ? ctx.pool() : list.length >= 6 ? list : phrases,
        speak: false,
      });
      called = ctx.t;
      cursor = 0;
      ph = rd.target;
      channel = 100 + ((agents * 133 + ph.es.length * 21) % 520);
      dial = 65;
      tuned = false;
      trace = 0;
      message = "";
      signal = 0;
      swap = 6;
      step = 0;
      words = ph.es.split(" ");
      if (words.length === 1 && ph.es.length > 2)
        words = ph.es.match(new RegExp(".{1," + Math.ceil(ph.es.length / 3) + "}", "gu"))!;
      while (words.length > 5) words.splice(4, 2, words[4] + " " + words[5]);
      filled = 0;
      wr = 0;
      reveal = false;
      ctx.setPrompt({ say: ph.es, en: ph.en, es: undefined });
      ctx.say(ph.es);
      const transmitted = words.slice();
      const decoy = rd.options
        .find((w) => w.id !== ph.id)
        ?.es.split(" ")
        .find((w) => !words.includes(w));
      if (decoy) transmitted.push(decoy);
      for (const w of rd.options)
        if (transmitted.length < 3 && w !== ph && !transmitted.includes(w.es)) transmitted.push(w.es);
      const order = shuffle(transmitted.map((s, i) => ({ s, i })));
      const per = 3;
      tiles = order.map((o, k) => {
        const row = Math.floor(k / per),
          inRow = Math.min(per, order.length - row * per),
          col = k % per;
        return { s: o.s, x: 360 + (col - (inRow - 1) / 2) * 215, y: 700 + row * 110, used: false, shake: 0 };
      });
    };
    spawn();
    const done = (ok: boolean) => {
      ctx.answer(ok, 360, 480, ph);
      if (ok) {
        agents++;
        if (!codes.has(ph.id)) {
          codes.add(ph.id);
          if (codes.size % 3 === 0) {
            armor++;
            ctx.extraCoins += 2;
          }
        }
        // Dispatch the reward from the approved phrase ID only.
        if (ph.id === "ph-tengo-agua") {
          alarm = 0;
          chasing = 0;
        }
        if (ph.id === "ph-tengo-pan") armor++;
        if (ph.id === "ph-luz-buena") cloak = 8;
        if (ph.id === "ph-casa-blanca") chasing = 0;
        if (ph.id === "ph-camino-largo") ctx.extraCoins += 3;

        chain++;
        alarm = Math.max(0, alarm - 0.25);
        if (chain % 2 === 0) {
          cloak = 6;
          ctx.extraCoins += 2;
          ctx.fx.popup(360, 490, "+2 camuflaje", "#adffba");
        }
      } else {
        chain = 0;
        alarm = 0.6;
        swap = 2;
      }
      wait = ok ? 2.45 : 1.6;
      ctx.setPrompt({ say: "", es: ph.es });
    };
    function tune(x: number) {
      if (tuned || wait > 0) return;
      dial = clamp(x, 60, 660);
      if (Math.abs(dial - channel) <= 34) {
        tuned = true;
        cloak = Math.max(cloak, 2.3);
        chasing = 0;
        ctx.sfx("good");
      }
    }
    function submitPiece(t: T) {
      if (cooling > 0) {
        pendingPiece = t;
        ctx.sfx("tick");
        return;
      }
      if (t.s === words[filled]) {
        if (cloak <= 0 && Math.abs(360 + 290 * Math.sin(signal * 1.5) - (70 + (550 * step) / words.length)) < 66) {
          alarm += 0.23;
          ctx.sfx("tick");
        } else {
          alarm = Math.max(0, alarm - 0.08);
          intel++;
          if (intel % 6 === 0) ctx.extraCoins++;
        }
        message += (filled ? " " : "") + t.s;
        cooling = 0.48;
        t.used = true;
        filled++;
        ctx.sfx("pop");
        if (filled >= words.length) done(true);
      } else {
        t.shake = 0.4;
        wr++;
        ctx.sfx("bad");
        cooling = 0.65;
        done(false);
      }
    }
    return {
      move(p) {
        if (ctx.ptr.down && p.y > 889) tune(p.x);
      },
      update(dt) {
        cooling -= dt;
        if (pendingPiece && cooling <= 0) {
          const piece = pendingPiece;
          pendingPiece = undefined;
          if (tiles.includes(piece) && !piece.used && wait <= 0) submitPiece(piece);
        }
        cloak -= dt;
        if (wait > 0) chasing = 0;
        if (!tuned && rank) trace += dt;
        step += (filled - step) * Math.min(1, dt * 9);
        if (wait <= 0 && cloak <= 0) {
          signal += dt;
          alarm += dt * (0.045 + rank * 0.012 + ctx.progress * 0.002);
          if (alarm >= 1) {
            alarm = 0;
            chain = 0;
            chasing = 5;
            ctx.sfx("tick");
          }
          if (chasing > 0) {
            chasing -= dt;
            if (chasing <= 0) {
              if (armor) armor--;
              else ctx.hurt(360, 420);
            }
          }
          if (rank > 0 && (swap -= dt) <= 0) {
            swap = 5;
            const rest = tiles.filter((t) => !t.used);
            if (rest.length > 1) {
              const a = rest[0],
                b = rest[1];
              [a.x, b.x] = [b.x, a.x];
              [a.y, b.y] = [b.y, a.y];
              ctx.sfx("tick");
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
        scenery(g, ctx.t);
        g.fillStyle = "#10223a50";
        g.fillRect(0, 200, 720, 800);
        for (let i = 0; i < 15; i++) {
          g.fillStyle = "#74cdff14";
          g.fillRect(i * 50, 225, 2, 359);
          g.fillRect(0, 225 + 25 * i, 720, 1);
        }
        const x = 70 + (550 * step) / words.length,
          scan = 360 + 290 * Math.sin(signal * 1.5);
        g.fillStyle = cloak > 0 ? "#49deba33" : "#ff554d55";
        g.beginPath();
        g.moveTo(360, 298);
        g.lineTo(scan - 58, 510);
        g.lineTo(scan + 58, 510);
        g.fill();
        g.fillStyle = "#508690";
        g.fillRect(42, 498, 636, 14);
        for (let i = 0; i < words.length; i++) {
          g.fillStyle = i < filled ? "#33e8a5" : "#b9c8d9";
          g.fillRect(69 + ((i + 1) * 550) / words.length, 493, 8, i < filled ? 15 : -76);
        }
        if (chasing > 0) {
          person(g, Math.max(25, x - chasing * 55), 498, 0.8, suit, ctx.t * 7, { walk: 1 });
          txt(g, "¡corre! " + Math.ceil(chasing), 135, 378, { size: 24, color: "#ff9898" });
        }
        if (agents >= ctx.goal - 5) {
          g.fillStyle = "#183756";
          rr(g, x - 61, 459, 124, 39, 10);
          g.fill();
          for (let j = -1; j <= 1; j += 2) {
            g.fillStyle = "#050b22";
            g.beginPath();
            g.arc(x + j * 38, 486, 14, 0, 6.29);
            g.fill();
            g.fillStyle = "#f8af4c";
            g.fillRect(x + j * 38 - 5, 481, 10, 10);
          }
        }
        person(g, x, 498, 0.74, suit, ctx.t * 4, { walk: filled - step > 0.05 ? 1 : 0, glow: cloak > 0 });
        txt(g, "RESCATE  " + agents + " / " + ctx.goal + "     ×" + chain, 360, 229, { size: 26, color: "#83fadd" });
        g.fillStyle = "#f95d54";
        g.fillRect(40, 532, 640 * alarm, 10);
        txt(g, message + " …", 360, 585, { size: 24, color: "#fbd077" });
        txt(g, cloak > 0 ? "invisible" : Math.abs(scan - x) < 66 ? "¡alto!" : "adelante", 360, 346, {
          size: 24,
          color: "#fff",
        });
        txt(g, "códigos " + codes.size + "   ◈ " + armor, 360, 873, { size: 19, color: "#adffe5" });
        g.fillStyle = "#111d39";
        g.fillRect(40, 894, 640, 83);
        for (let k = 0; k < 54; k++) {
          const h = 5 + Math.abs(Math.sin(k * 77 + ctx.t * 5)) * 11;
          g.fillStyle = "#6887b3";
          g.fillRect(63 + k * 11, 932 - h, 3, h * 2);
        }
        g.fillStyle = "#59ffca";
        g.fillRect(channel - 34, 913, 68, 39);
        g.fillStyle = "#fff";
        g.fillRect(dial - 4, 902, 8, 55);
        txt(g, tuned ? "señal ✓" : "radio →", 360, 966, { size: 19, color: "#abddff" });
        const next = tiles.find((t) => !t.used && t.s === words[filled]);
        for (const t of tiles) {
          if (t.used) continue;
          const sx = t.shake > 0 ? Math.sin(t.shake * 60) * 8 : 0;
          card(g, t.x - 98 + sx, t.y - 40, 196, 80, {
            fill: "#ffe9a8",
            fill2: "#ffc94d",
            r: 22,
            glow: ctx.hintOn && t === next ? "#ffd93d" : tiles[cursor] === t ? "#25faff" : undefined,
          });
          g.font = "800 40px sans-serif";
          const fs = Math.min(40, (170 / Math.max(1, g.measureText(t.s).width)) * 40);
          txt(g, t.s, t.x + sx, t.y + 2, {
            size: fs,
            color: "#5a3a00",
          });
        }
      },
      dir(d) {
        if (d === "up" || d === "down") tune(dial + (d === "up" ? 40 : -40));
        else cursor = (cursor + (d === "left" ? -1 : 1) + tiles.length) % tiles.length;
      },
      act() {
        this.down?.(tiles[cursor]);
      },
      dbg: () => ({ cursor, words, tiles, filled, wait, cooling, dial, channel, tuned, age: ctx.t - called }),
      replay() {
        if (wait <= 0) ctx.say(ph.es);
      },
      down(p) {
        if (ctx.over || wait > 0 || reveal) return;
        if (p.y > 889) {
          tune(p.x);
          return;
        }
        const t = tiles.find((q) => !q.used && Math.abs(p.x - q.x) < 98 && Math.abs(p.y - q.y) < 40);
        if (!t) return;
        submitPiece(t);
      },
      solve() {
        if (ctx.t - called < 4) return;
        const t = tiles.find((x) => !x.used && x.s === words[filled]);
        return t && cooling <= 0 && wait <= 0 && !reveal ? { x: t.x, y: t.y } : undefined;
      },
    };
  },
});

export { piedras } from "./rapids";

void clamp;
