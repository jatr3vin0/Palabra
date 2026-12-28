// End-to-end real-time WebKit or Chromium. Observe board geometry and prompts, send only
// pointer contacts to the topmost rendered element, wait for real settlement.
// Uses learned words, board state and read-only trajectory planning. No artificial
// clock, scene input functions, answer calls or keyboard shortcuts. E.g.
// JOBS=2 LEVELS=1,5,10 VIEW=pl node scripts/qa/touch-levels.cjs aviones > fly.log
const browserName = process.env.BROWSER || "webkit";
const { webkit, chromium } = require("playwright"),
  fs = require("node:fs");
const { watchLabels, observe } = require("./touch-observe.cjs");
const { roster } = require("./game-contract.cjs");
const env = process.env,
  url = env.QUEST_URL || "http://127.0.0.1:8169/";
const ids = process.argv.length > 2 ? process.argv.slice(2) : roster;
const queue = env.CASES
  ? JSON.parse(fs.readFileSync(env.CASES))
  : ids.flatMap((id) =>
      (env.LEVELS
        ? env.LEVELS.split(",").map(Number)
        : Array.from({ length: 10 }, (_, n) => n + 1)
      ).flatMap((level) => [...(env.VIEW || "pl")].map((view) => ({ id, level, view }))),
    );
async function play({ id, level, view }) {
  const c = __quest.session(),
    engine = __quest.engine,
    scene = c.scene;
  const start = performance.now(),
    contacts = new Map(),
    hits = [],
    delays = [];
  let now = start,
    frames = 0,
    downs = 0,
    moves = 0,
    changed = start,
    last = 0,
    reason,
    blocked = 0,
    prev = 0,
    longest = 0,
    longestAt = 0;
  // Playwright round trips can span several frames. Keep the original
  // controller timing checks and measure rendering independently as well.
  let animation = 0, lastFrame = 0, renderGap = 0, tapWait = 0;
  function sample() {
    const stamp = performance.now();
    if (lastFrame) renderGap = Math.max(renderGap, stamp - lastFrame);
    lastFrame = stamp;
    animation = requestAnimationFrame(sample);
  }
  const screenTap = async (x, y) => {
    const before = performance.now();
    await nativeTap(x, y);
    tapWait = Math.max(tapWait, performance.now() - before);
  };
  const pos = (x, y) => {
    const a = engine.toL({ clientX: 0, clientY: 0 }),
      b = engine.toL({ clientX: 1, clientY: 1 });
    return [(x - a.x) / (b.x - a.x), (y - a.y) / (b.y - a.y)];
  };
  const send = (kind, pt, pointer = 31) => {
    if (kind === "down") {
      if (contacts.has(pointer)) throw Error("Duplicate contact");
      const hit = document.elementFromPoint(...pt);
      if (hit !== engine.canvas && !hit?.closest("#arcade-controls button")) {
        blocked++;
        return false;
      }
      contacts.set(pointer, { hit, pt });
      downs++;
    }
    const contact = contacts.get(pointer);
    if (!contact) return false;
    if (kind === "move") moves++;
    if (pt) contact.pt = pt;
    const [clientX, clientY] = contact.pt;
    contact.hit.dispatchEvent(
      new PointerEvent("pointer" + kind, {
        clientX,
        clientY,
        pointerId: pointer,
        isPrimary: pointer === 31,
        pointerType: "touch",
        buttons: kind === "up" || kind === "cancel" ? 0 : 1,
        bubbles: true,
        cancelable: true,
      }),
    );
    if (kind === "cancel" || kind === "up") contacts.delete(pointer);
    return true;
  };
  const tap = (pt, finger = 31) => {
    if (pt && send("down", pt, finger)) {
      send("up", null, finger);
      last = now;
      return true;
    }
    return false;
  };
  const key = (d) => {
    const b = document.querySelector('#arcade-controls [data-dir="' + d + '"]');
    if (!b) throw Error("No button " + d);
    const r = b.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };
  const pic = (word = id === "laberinto" ? c.cur?.id : W.t) => {
    const p = W.pos[word];
    return p && now - p.at < 120 ? [p.x, p.y] : null;
  };

  let crossing,
    testedCarry = false;
  let snakeMove = -1,
    lastPower = 0;
  const lift = () => {
    if (contacts.has(31)) send("up");
  };
  const targetTap = () => {
    lift();
    if (now - last > 320) tap(pic());
  };
  const power = async () => {
    const el = document.querySelector("#pal-power:enabled");
    if (!el || now - lastPower < 340) return;
    const r = el.getBoundingClientRect(),
      x = r.left + r.width / 2,
      y = r.top + r.height / 2;
    if (!el.contains(document.elementFromPoint(x, y))) return;
    lastPower = now;
    downs++;
    await screenTap(x, y);
  };
  const guide = (x, y) => {
    const pt = pos(x, y);
    if (!contacts.has(31)) {
      if (document.elementFromPoint(...pt) === engine.canvas) send("down", pt);
    } else if (pt[0] > 0 && pt[0] < innerWidth && pt[1] > 0 && pt[1] < innerHeight) send("move", pt);
  };
  const input = (d) => {
    // A second thumb can fire without lifting the steering contact.
    if (d) return tap(key(d), 32);
    if (id === "defensor") return tap(pos(470, 831));
    if (id === "modulo") return tap(pos(360, 820));
    if (id === "capsulas") return tap(pic() || pos(360, 810));
    if (id === "escuadron") return tap(pic() || pos(360, 837));
    if (id === "ciempies" || id === "meteoros") return tap(pic());
    return tap(
      key(
        id === "comando"
          ? "down"
          : ["zona", "invasores", "escalada", "tunel", "rayo", "justa"].includes(id)
            ? "up"
            : "act",
      ),
    );
  };
  const hold = (ax, ay, act = false) => {
    [ax < 0, ax > 0, ay < 0, ay > 0].forEach((on, i) => {
      if (!on && contacts.has(40 + i)) send("up", null, 40 + i);
      if (on && !contacts.has(40 + i)) send("down", key(["left", "right", "up", "down"][i]), 40 + i);
    });
    if (act && now - last > 95) input();
  };
  const board = (x, y) => W.board && tap([W.board[0] + W.board[2] * x, W.board[1] + W.board[3] * y]);
  // Laberinto and Neón balance positions after the deal. Follow the visible order.
  const pick = () =>
    id === "laberinto" || id === "neon" ? W.cards?.indexOf(c.cur) ?? -1 : W.opts?.indexOf(W.t) ?? -1;
  let drag,
    first = true,
    plan,
    pid;
  const swipe = (from, to) => {
    if (!from || !send("down", from)) return;
    drag = { from, to, at: now };
    last = now;
  };
  try {
    animation = requestAnimationFrame(sample);
    while (!c.done) {
      await new Promise(requestAnimationFrame);
      now = performance.now();
      frames++;
      if (now - start > 360000 || now - changed > 70000) {
        reason = "timeout";
        break;
      }
      if (prev) {
        delays.push(now - prev);
        if (now - prev > longest) {
          longest = now - prev;
          longestAt = c.t;
        }
      }
      prev = now;
      if (c.progress !== hits.length) {
        hits.push(+c.t.toFixed(2));
        changed = now;
      }
      if (c.over || c.correcting || engine.gate || c.t < 0.12) continue;
      const s = scene.dbg(),
        gap = now - last,
        state = s,
        options = W.cards ?? [],
        choices = options.length,
        lane = 1;
      if (drag) {
        const k = Math.min(1, (now - drag.at) / 185);
        send(
          "move",
          drag.from.map((v, i) => v + (drag.to[i] - v) * k),
        );
        if (k === 1) {
          send("up");
          drag = null;
          last = now;
        }
        continue;
      }
      if (first) {
        first = false;
        if (document.querySelector("#arcade-controls[data-demo]")) {
          const [x, y] = pos(360, 605);
          if (document.elementFromPoint(x, y) !== engine.canvas) throw Error("Demo covered");
          await screenTap(x, y);
          downs++;
          continue;
        }
      }
      if (
        scene.listening?.() &&
        pic() &&
        [
          "barriles",
          "tuberias",
          "comando",
          "selva",
          "pompas",
          "nieve",
          "arcoiris",
          "justa",
          "escalada",
          "piramide",
          "excava",
          "bombas",
          "comecocos",
          "serpiente",
          "hamburguesa",
          "laberinto",
          "misiles",
          "empuja",
          "carrera",
          "invasores",
          "zona",
          "tunel",
          "meteoros",
          "aventura",
        ].includes(id)
      ) {
        hold(0, 0);
        targetTap();
        continue;
      }
      if (id === "conecta") {
        if (s.wait <= 0 && s.request >= 0 && c.t > 0.45 && gap > 230) {
          const a = pic(W.cards.find((w) => w.es === c.displayed)?.id);
          if (a) swipe(a, [a[0] + 7, a[1] + 3]);
        }
      } else if (id === "simon") {
        if (s.phase === "echo" && gap > 380) tap(pic(W.sequence[s.index]));
      } else if (id === "parejas") {
        if (c.t > 0.6 && s.lock <= 0 && gap > 310) {
          const a = s.cards.find(
            (v, i) => !v.done && i !== s.first && (s.first < 0 || v.w.id === s.cards[s.first].w.id),
          );
          if (a) tap(pos(a.x + s.W / 2, a.y + s.H / 2));
        }
      } else if (id === "bandejas") {
        if (s.arm <= 0 && s.active >= 0 && c.t > 0.55 && gap > 310)
          swipe(
            pic(W.cards.find((w) => w.es === c.displayed)?.id ?? W.t),
            pos(120 + s.active * 240, 330),
          );
      } else if (id === "piedras") {
        if (s.marked && gap > 350) tap(pic());
        if (s.ride && s.lane !== s.pearl && gap > 120) tap(pos(140 + 220 * s.pearl, 640));
      } else if (id === "carriles") {
        const a = s.event;
        if (s.fork) {
          if (gap > 480 && s.locked == null) tap(pic());
        } else if (a && gap > 120) {
          if (a.kind === "gap" || a.kind === "coin") {
            if (a.lane !== s.aim) tap(key(a.lane > s.aim ? "right" : "left"));
          } else if (a.z - s.z < 37 && !s.jump && !s.slide)
            tap(key(a.kind === "branch" ? "down" : "up"));
        }
      } else if (id === "frases") {
        if (s.wait <= 0 && s.cooling <= 0 && gap > 240 && c.t > 0.5)
          tap(paintedLabels.get(s.words[s.filled]));
      } else if (id === "ahorcado") {
        if (!s.wait && !s.jump && s.pace <= 0 && gap > 245) {
          const text = W.cards[0].es
            .toUpperCase()
            .normalize("NFC")
            .replace(/[ÁÉÍÓÚÜ]/g, (k) => "AEIOUU"["ÁÉÍÓÚÜ".indexOf(k)]);
          const letters = s.keys.filter((k) => !s.used.includes(k) && text.includes(k));
          const k = letters.find((k) => !"AEIOU".includes(k)) ?? letters[0];
          if (k) tap(paintedLabels.get(k));
        }
      } else if (id === "adivina") {
        if (!s.wait && s.next <= 0 && gap > 160 && W.board) {
          const d = s.dials.find((d) => !d.fixed && (d.at !== d.want || d.spin));
          if (!d) board(360, 880);
          else if (!d.spin || d.at === d.want) board(d.x, d.y);
        }
      } else if (id === "crucigrama") {
        const tile = s.tiles.find((t) => t.k === s.need[s.trace.length] && !t.on && !t.hot);
        if (tile && gap > 350) board(tile.x, tile.y);
      } else if (id === "deletrea") {
        if (s.wait <= 0 && !s.target && s.cooling <= 0 && gap > 205) {
          const a = s.tiles.find((t) => !t.used && t.ch === s.word[s.filled]);
          if (a) board(a.x, a.y);
        }
      } else if (["pildoras", "columnas", "gemas", "bloques"].includes(id)) {
        if (s.phase === "place" && s.piece && !s.dropping && gap > 108) {
          if (!s.charged && gap > 340) tap(pic());
          else if (s.charged && s.jam <= 0) {
            if (!plan || pid !== s.pid) {
              plan = { ...s.plan() };
              pid = s.pid;
            }
            if (plan.rot > 0) {
              input("up");
              plan.rot--;
            } else if (plan.c === s.piece.c) input("down");
            else {
              const col = s.piece.c;
              input(plan.c > col ? "right" : "left");
              if (scene.dbg().piece.c === col) plan = undefined;
            }
          }
        }
      } else if (id === "burbujas") {
        if (s.phase === "aim" && (!s.charge || s.reload <= 0) && gap > 285) {
          if (!s.charge) tap(pic());
          else {
            const a = s.plan();
            swipe(pos(360, 692), pos(a.x, Math.min(630, a.y)));
          }
        }
      } else if (id === "buscaminas") {
        if (!s.retry && !s.clear && !s.read && gap > 235) {
          const flag = s.started && !s.scanning && s.deduction < 0;
          const dest = !s.started
            ? s.lead
            : s.scanning
              ? s.report
                ? s.markers[(pick() + s.shift) % 3]
                : -1
              : Math.abs(s.deduction) - 1;
          if (dest >= 0) {
            if (flag !== s.mark)
              tap(view === "p" ? pos(395, 851) : pos(engine.toL({ clientX: 0, clientY: 0 }).x / 2, 290));
            else tap(pos(95 + (dest % 6) * 106, 268 + 90 * Math.floor(dest / 6)));
          }
        }
      } else if (id === "flipper") {
        if (s.ready && gap > 250) tap(pos(360, 624));
        else if (
          s.mode === "roll" &&
          !s.burn &&
          gap > 110 &&
          ((s.want >= 0 && s.lock === (pick() + s.shift) % 3 && s.clear) || s.u > 0.96)
        )
          tap(pos(s.side ? 531 : 189, 669));
      } else if (id === "honda") {
        if (s.ready && gap > 180) {
          if (s.phase === "final") tap(pos(s.brow.x, s.brow.y));
          else if (s.marked) tap(pic());
          else tap(pos(360, 377));
        }
      } else if (id === "ladrillos") {
        if (s.ready) {
          lift();
          if (gap > 220) {
            if (s.boss) tap(pos(s.b.x + Math.tan(s.angleTo(0)) * 90, 704));
            else if (s.want >= 0) tap(pic());
          }
        } else if (s.landing) {
          const i = s.boss ? 0 : s.want >= 0 ? pick() : -1;
          const x = s.steer(i >= 0 && s.shuttered[i] ? -1 : i);
          // The finger must remain inside the screen even on corner returns.
          const edge = Math.min(x, 720 - x);
          const px = edge >= 144 ? x : 144 - ((144 - edge) * 126) / 174;
          guide(edge < 144 && x > 360 ? 720 - px : px, 662);
        } else lift();
      } else if (id === "vuelo") {
        if (s.feather) {
          if (scene.listening?.() || gap > 1200) targetTap();
          continue;
        }
        const h = s.targetY;
        if (!s.dead && gap > 100 && (s.ready || (s.y > h + 27 && s.v >= 0))) tap(pos(280, 658));
      } else if (id === "calle") {
        if (s.berthed && gap > 210) tap(pos(s.p.x, 428));
        else if (s.requested >= 0 && s.route < 0 && !s.delay && gap > 280) tap(pic());
      } else if (id === "carrera") {
        if (state.gap <= 0 && state.finish <= 0) {
          let desired = state.fuelLanes.indexOf(options[pick()]);
          if (state.barY < 750) {
            if (state.second >= 0) desired = 3 - state.block - state.second;
            else if (state.split % 3 === 1) desired = state.block === 0 ? 2 : 0;
            else if (desired === state.block) desired = (desired + 1) % 3;
          }
          if (state.aim === desired && scene.listening?.()) tap(pic());
          else if (state.aim !== desired) input(desired < state.aim ? "left" : "right");
        }
      } else if (id === "barriles") {
        const { read, wait, prizes, LAD, lad, rank, barrels, hammer, inv, L, x, clim, vy, saved } =
          state;
        let ax = 0,
          ay = 0,
          act = false;
        if (!read && wait <= 0 && !saved) {
          const goal = c.progress >= c.goal ? { L: 4, x: 639 } : prizes[pick()];
          if (clim) ay = lad < goal.L ? -1 : 1;
          else if (L !== goal.L) {
            const tx = LAD[L < goal.L ? L : L - 1];
            if (Math.abs(x - tx) > 20) ax = Math.sign(tx - x);
            else ay = L < goal.L ? -1 : 1;
          } else if (Math.abs(x - goal.x) > 42) ax = Math.sign(goal.x - x);
          else if (c.progress < c.goal) act = true;
          // Use the earned shockwave against incoming barrels or a live ladder.
          const danger =
            !clim &&
            inv < 0.35 &&
            hammer < 0.35 &&
            (barrels.some((b) => b.L === L && Math.abs(b.x - x) < 158) ||
              (rank >= 2 && Math.abs(state.spark - L) < 0.4 && Math.abs(x - LAD[L]) < 86));
          if (danger) await power();
          // Wait outside the energized ladder until the spark clears the landing.
          if (!clim && ax && L < 4 && rank >= 2 && c.progress < c.goal && inv < 0.25 && hammer < 0.25) {
            const until = ((L - state.spark + 6.4) % 6) - 0.4;
            const distance = ax * (LAD[L] - x);
            if (until >= -0.33 && until < 0.14 && distance >= 34 && distance < 64) ax = 0;
          }
          if (
            !clim &&
            !ay &&
            hammer <= 0 &&
            inv <= 0 &&
            vy === 0 &&
            barrels.some((b) => {
              const t = (x - b.x) / (b.dir * (125 + rank * 10 + b.style * 13) - ax * 240);
              return b.L === L && t > 0 && t < (rank === 2 && b.style === 1 ? 0.38 : 0.3);
            })
          ) {
            // Up grabs a nearby ladder. Jump with the action key when the floor has no loot nearby.
            if (!prizes.some((q) => !q.got && q.L === L && Math.abs(q.x - x) < 120)) act = true;
            else ay = -1;
          }
        }
        hold(ax, ay, act);
      } else if (id === "tuberias") {
        if (state.read || state.wait > 0) hold(0, 0);
        else if (state.bonusTime > 0) hold(state.coins & 1 ? 1 : -1, 0);
        else {
          const t = state.foes[pick()];
          const dx = t.x - state.x,
            near = Math.abs(dx) < 45;
          const danger =
            state.flame > state.x && state.flame - state.x < Math.max(65, (198 + state.v) * 0.33);
          const jump = !state.vy && (danger || (near && t.stun <= 0));
          hold(Math.abs(dx) > 17 ? Math.sign(dx) : 0, jump ? -1 : 0);
        }
      } else if (id === "comando") {
        if (!state.fin && !state.read) {
          const jump = state.boss
            ? state.warning < 0.36
            : (state.sentry > state.x && state.sentry - state.x < 89) ||
              (state.boltY > 850 && state.bolt > state.x && state.bolt - state.x < 117);
          if (!state.vy && jump) input("up");
          if (!state.boss && state.rb.length && state.focus !== (pick() + state.shift) % choices)
            input("right");
          else if (!state.read && state.wait <= 0 && state.cool <= 0) input();
        }
      } else if (id === "piramide") {
        const d = scene.plan(state.target < 0 ? -1 : state.marks[pick()]);
        if (d != null && d >= 0) input(["left", "up", "down", "right"][d]);
      } else if (id === "justa") {
        const p = scene.plan(state.target < 0 ? -1 : pick());
        hold(p?.ax ?? 0, p?.down ? 1 : 0, p?.up && frames % 2 === 0);
      } else if (id === "excava") {
        const d = scene.plan(state.kit ? state.bins[pick()] : -1);
        if (d != null) {
          input(["left", "up", "down", "right"][d % 4]);
          if (d >= 4) input();
        }
      } else if (id === "hamburguesa") {
        const d = scene.plan(state.call ? state.plates[pick()] : -1);
        if (d != null && gap > 90) input(["left", "up", "down", "right"][d]);
      } else if (id === "arcoiris") {
        if (state.stone >= 0 && state.footing !== state.stone)
          throw Error("Guidance skipped the landing");

        const p = scene.plan(state.cache ? (pick() + state.shift) % 3 : 0);
        hold(p?.dx ?? 0, p?.dy ?? 0, !!p?.cast);
      } else if (id === "pompas") {
        const p = scene.plan(state.signal ? pick() : 0);
        hold(p?.dx ?? 0, p?.dy ?? 0, !!p?.fire);
      } else if (id === "nieve") {
        if (!state.shield && !state.read && document.getElementById("pal-power")?.matches(":enabled")) {
          await power();
        }

        const left = state.boxes.reduce((best, b, i) => (b.x < state.boxes[best].x ? i : best), 0);
        const p = scene.plan(state.supply ? pick() : left);
        hold(p?.dx ?? 0, p?.dy ?? 0, !!p?.fire);
      } else if (id === "selva") {
        const {
          hero,
          zone,
          ground,
          clear,
          drops,
          end,
          ledgeX,
          read,
          focus,
          retry,
          room,
          px,
          age,
          foot,
          climb,
          pits,
          gates,
          signal,
        } = state;
        if (signal) {
          // No supply stop on a crumbling bridge, including the automatic post-answer dash.
          if (pits.some((b) => hero.x >= b.x && hero.x <= b.end)) throw Error("Supply stop over pit");
          hold(0, 0);
          if (!read) input(focus === (pick() + state.shift) % choices ? undefined : "up");
        } else if (zone) {
          const delta = (zone === 1 ? ledgeX : 150 + 210 * ((room + level) % 3)) - px;
          hold(
            Math.abs(delta) > 35 ? Math.sign(delta) : 0,
            zone === 1 && climb === foot * 130 ? -1 : zone === 2 && age > 1.6 && age < 2.3 ? 1 : 0,
          );
        } else if (!retry && !clear) {
          let dy = 0;
          if (ground > 0) {
            if (pits.some((b) => b.x - hero.x < 48 && b.x - hero.x > -20)) dy = -1;
            else if (
              gates.some((a) => !a.done && a.time > 0 && a.time < 0.45 && Math.abs(a.x - hero.x) < 326)
            )
              dy = 1;
            else if (!pits.some((a) => a.x > hero.x - 10 && a.x < hero.x + 340))
              for (const p of drops) {
                if (p.dx < 0 && p.x - hero.x < 112 && p.x > hero.x - 30 && p.y > hero.y - 98)
                  dy = p.y < hero.y - 45 && Math.abs(p.dy) < 25 ? 1 : -1;
              }
          }
          hold(hero.x < end - 393 ? 1 : 0, dy);
        }
      } else if (id === "empuja") {
        if (state.dock) {
          // The coupler is on the adjacent tile, so steer in its actual direction.

          const slot = (pick() + state.offset) % choices;
          if (!state.read && frames % 10 === 0)
            input(["left", "up", "down", "right"][state.sockets[slot]]);
        } else if (!state.clock && !state.clear) {
          const n = scene.next();
          // Undo, restart and swapping the two workers are painted on the board.
          if (n != null && n >= 4) tap(pos([124, 514, 320][n - 4], 803));
          else if (n != null) input(["left", "up", "down", "right"][n]);
        }
      } else if (id === "bombas") {
        if (!state.read && !state.walk && !state.retry && !state.clear) {
          const d = scene.plan(state.call ? state.slots[pick()] : -1);
          if (d != null && gap > 90) input(["left", "up", "down", "right"][d]);
        }
      } else if (id === "misiles") {
        if (!state.read && !state.clear) {
          const p = scene.track(state.call ? pick() : -1);
          if (p)
            input(state.chosen === p.pad ? "up" : (state.chosen + 1) % 3 === p.pad ? "right" : "left");
        }
      } else if (id === "laberinto") {
        if (!state.cool && !state.wait && state.read <= 0) {
          const d = scene.plan(state.chests[pick()]);
          if (d) input(d);
        }
      } else if (id === "serpiente") {
        if (!state.turns.length && state.read <= 0 && (state.moves !== snakeMove || state.ready)) {
          snakeMove = state.moves;
          const d = scene.plan(state.spots.length ? state.spots[pick()] : state.food);
          if (d) input(d);
        }
      } else if (id === "comecocos") {
        // Spend a stored fright charge before entering the next unprotected corridor.
        if (
          !state.wait &&
          state.read <= 0 &&
          state.fright < 0.4 &&
          state.steps > 0 &&
          document.getElementById("pal-power")?.matches(":enabled")
        ) {
          await power();
        }
        if (state.read <= 0 && state.want < 0) {
          const d = scene.plan(state.fruit.length ? state.fruit[pick()] : -1);
          if (d) input(d);
        }
      } else if (id === "defensor") {
        const { x, y, vx, vy, width, hubs, heights, people, raiders, burst, live, face, landing } =
          state;
        const diff = (a) => ((a - x + width * 1.5) % width) - width / 2;
        const carrying = people.some((p) => p.status === "aboard");
        const person = people
          .filter((p) => p.status === "ground" || p.status === "fall")
          .sort((a, b) => Math.abs(diff(a.x)) - Math.abs(diff(b.x)))[0];
        const nearby = raiders.slice().sort((a, b) => Math.abs(diff(a.x)) - Math.abs(diff(b.x)));
        const falling = people.find((p) => p.status === "fall");
        const foe =
          nearby.find((a) => a.mode === "lifting") ??
          nearby.find((a) => a.mode === "seeking") ??
          nearby[0];
        // Keep the steering finger down as a rescue turns into a delivery.
        // Reverse thrust before choosing the port. An old contact must work
        // just like a fresh touch while the word is on screen.
        if (s.target >= 0) {
          if (!testedCarry && contacts.has(31)) {
            crossing ??= { at: c.t, dir: vx > 0 ? -1 : 1 };
            guide(360 + crossing.dir * 171, 664);
            if (c.t - crossing.at < 0.73) continue;
            if (crossing.dir * vx < 100) throw Error("Steering lost on pickup: " + vx);
            testedCarry = true;
          }
          targetTap();
          continue;
        }
        if (burst && gap > 560 && nearby.some((a) => Math.abs(diff(a.x)) < 325)) {
          lift();
          input();
          continue;
        }
        let dx = 0,
          dy = 0,
          turn = 0;
        if (carrying && state.target >= 0) {
          const i = pick();
          dx = diff(hubs[i]);
          dy = (Math.abs(dx) > 140 ? 515 : heights[i] - 55) - y;
        } else if (falling && !carrying) {
          dx = diff(falling.x);
          dy = falling.y + 35 - y;
        } else if (foe) {
          const d = diff(foe.x);
          turn = Math.sign(d);
          dx = d - turn * 160;
          dy = foe.y - y;
          // Keep the nose pointing at a closing scout instead of continually turning away.
          if (foe.mode === "scout" && Math.abs(d) < 270 && Math.abs(d) > 88) dx = turn * 19;
        } else if (!carrying && person) {
          dx = diff(person.x);
          dy = person.y - y;
        } else {
          dx = diff(hubs[0]);
          dy = 507 - y;
        }
        const h = dx - vx * 0.115,
          v = dy - vy * 0.08;
        const ax = Math.abs(h) > 14 ? Math.sign(h) : turn && turn !== face ? turn : 0;
        const ay = Math.abs(v) > 9 ? Math.sign(v) : 0;
        guide(360 + ax * 149, Math.max(320, Math.min(790, y + 52 + ay * 120)));
      } else if (id === "aviones") {
        const { t, tx, ty, x, y, drop, read, finalTime, landing, carrier, deck, sweep, flyers, rain } =
          state;
        let dest = 360,
          h = 735;

        if (drop || deck) {
          targetTap();
        } else {
          dest =
            t >= finalTime
              ? 360 + 193 * Math.sin((t - finalTime + 0.18) * 1.18)
              : 360 + 184 * Math.sin(t * 1.8);
          guide(dest, 782);
        }
      } else if (id === "capsulas") {
        const {
          x,
          y,
          tx,
          ty,
          approach,
          distance,
          end,
          bossY,
          centre,
          gate,
          gateY,
          bank,
          couriers,
          cycle,
          bolts,
        } = state;
        let dest = distance === end ? bossY + Math.cos(cycle * 0.96) * 58 : centre;
        if (Math.abs(gate - 148) < 127) dest = centre + (gateY > centre ? -105 : 105);
        if (bolts.some((b) => b.bad && b.x > x && b.x < x + 106 && Math.abs(b.y - dest) < 41))
          dest += dest < centre ? 72 : -72;
        if (couriers.length) targetTap();
        else if (
          (bank === 2 && !s.missile) ||
          (bank === 3 && !s.spread) ||
          (bank === 4 && !s.beam) ||
          (bank === 5 && s.escort < 2) ||
          bank === 6
        ) {
          lift();
          if (gap > 150) tap(pos(360, 810));
        } else guide(140, dest + 55);
      } else if (id === "modulo") {
        const { tx, ty, x, y, stage, total, age, gap, flight, open, live, listen, phase } = state;
        const boss = stage === total;
        const dest = boss ? 510 + 156 * Math.sin((age + 0.35) * 1.37) : live ? 337 + 180 * pick() : gap;
        if (boss) {
          lift();
          if (now - last > 245) tap(pos(580, dest));
        } else if (live) targetTap();
        else guide(154, dest);
      } else if (id === "campanas") {
        const {
          tx,
          t,
          cloud,
          bell,
          bx,
          turns,
          cycle,
          sparks,
          read,
          live,
          x,
          y,
          shift,
          tapped,
          focused,
        } = state;
        let dest = 360 + 232 * Math.sin(t * 1.1);
        if (live) targetTap();
        else {
          if (cloud || bell) dest = bx;
          else if (sparks.some((b) => Math.hypot(b.x - x, b.y - y) < 90))
            dest = x + (x > 360 ? -135 : 135);
          guide(dest, 700);
          if (frames % 137 === 0) input("down");
        }
      } else if (id === "rayo") {
        const { x, y, t, tx, k, live, age, beam, boss, arrival, charges, bolts } = state;
        if (live) {
          lift();
          if (gap > 410 && pic() && s.tapped < 0) swipe(pos(360, 740), pic());
          continue;
        }
        if (beam !== t >= arrival) input("up");
        let dest =
          t >= arrival
            ? boss + Math.cos((t - arrival) * (k === 2 ? 1.24 : 0.75)) * (k === 2 ? 52 : 33)
            : 360 + 202 * Math.sin(t);
        if (bolts.some((b) => Math.hypot(b.x - x, b.y - y) < 105)) {
          if (charges && t >= arrival) input("down");
          else dest = x + (x > 365 ? -133 : 133);
        }
        guide(dest, 700);
      } else if (id === "tunel") {
        const { live, wait, lane, ports, n, open, spikes, dive, bugs, charges } = state;
        const diff = (a) => (open ? a - lane : ((a - lane + 1.5 * n) % n) - n / 2);
        let to = lane,
          score = -Infinity;
        for (const b of bugs) {
          const priority = b.d - Math.abs(diff(b.a)) * 0.05;
          if (priority > score) {
            score = priority;
            to = Math.round(b.a);
          }
        }
        if (live) {
          hold(0, 0);
          if (s.tapped < 0 && gap > 430) targetTap();
        } else {
          if (charges && !dive && bugs.some((m) => m.d > 0.78) && gap > 260) input("up");
          if (dive) to = spikes.findIndex((s) => !s);
          const off = diff(to);
          hold(Math.abs(off) > 0.45 ? Math.sign(off) : 0, 0);
        }
      } else if (id === "ciempies") {
        const { x, y, tx, ty, live, marked, warn, chains, spiders } = state;
        let dest = x,
          h = 806,
          best = -Infinity;
        for (const a of chains)
          for (const j of a.body) {
            const col = 48 + 52 * (j % 13),
              row = 223 + 52 * Math.floor(j / 13);
            const z = row - 0.43 * Math.abs(col - x);
            if (z > best) {
              dest = col;
              best = z;
            }
            if (row > 700 && Math.abs(col - x) < 81) h = row > 841 ? 749 : 940;
          }
        for (const a of spiders) if (Math.abs(a.x - x) < 176) h = a.y > 835 ? 750 : 937;
        if (live) targetTap();
        else guide(dest, Math.min(790, h));
      } else if (id === "meteoros") {
        const { ship, rocks, angle, bolts, immune, warp, live, warm, crystals, clear, dead } = state;
        const wrap = (n, w) => n - w * Math.round(n / w);
        const delta = (a) => wrap(a - angle, Math.PI * 2);
        const span =
          engine.toL({ clientX: innerWidth, clientY: 0 }).x - engine.toL({ clientX: 0, clientY: 0 }).x;
        const distance = (r) => Math.hypot(wrap(r.x - ship.x, span), wrap(r.y - ship.y, state.height));
        let aim = angle,
          best = Infinity;
        for (const r of rocks) {
          const d = distance(r),
            lead = d / 531;
          const a = Math.atan2(
            wrap(r.y - ship.y, state.height) + (r.vy - ship.vy) * lead,
            wrap(r.x - ship.x, span) + (r.vx - ship.vx) * lead,
          );
          const cost = d - [19, 35, 57][r.size] + 28 * Math.abs(delta(a));
          if (cost < best) {
            best = cost;
            aim = a;
          }
        }
        if (live) {
          if (state.chosen < 0) targetTap();
          continue;
        }
        if (!clear && !dead && !state.finale) {
          if (
            immune < 0.3 &&
            warp &&
            (rocks.some((r) => distance(r) < [19, 35, 57][r.size] + 58) ||
              bolts.some((s) => s.hostile && distance(s) < 75))
          )
            input("down");
          else guide(ship.x + 104 * Math.cos(aim), 208 + ship.y + 104 * Math.sin(aim));
        }
      } else if (id === "neon") {
        const { x, y, wells, gate, live, unlocked, relay, t } = s;
        const dest = unlocked
          ? gate
          : relay || (live ? wells[pick()] : { x: 360 + 200 * Math.cos(t), y: 430 + 120 * Math.sin(t) });
        if (live && pic()) targetTap();
        else guide(dest.x, dest.y);
      } else if (id === "escuadron") {
        const { ship, shots, units, railClock, railX, age, tx, ty, approach, boss, correction } = state;
        let x = boss
            ? 360 + Math.sin((age + 0.39) * (0.95 + level * 0.018)) * 203
            : units.reduce((a, u) => (Math.abs(u.x - ship.x) < Math.abs(a - ship.x) ? u.x : a), 1100),
          y = 790;
        const hazard = shots.find(
          (s) => s.enemy && s.y > ship.y - 160 && s.y < ship.y && Math.abs(s.x - ship.x) < 65,
        );
        if (hazard) x = ship.x + (ship.x > 360 ? -130 : 130);
        if (railClock < 1.6 && railX && Math.abs(x - railX) < 85) x = railX + (railX > 360 ? -115 : 115);
        if (state.target >= 0) targetTap();
        else if (s.focus >= 4 && hazard && gap > 250) {
          lift();
          tap(pos(360, 837));
        } else guide(Math.max(50, Math.min(670, x)), 746);
      } else if (id === "escalada") {
        if (s.death || s.finale) lift();
        else if (s.kit) {
          lift();
          if (!s.committed && pic() && gap > 400) swipe(pos(360, 740), pic());
        } else {
          if (s.ready) {
            lift();
            if (gap > 170) input("up");
          } else guide(s.landing(0), 665);
          if (s.danger && gap > 230) input("up");
        }
      } else if (id === "aventura") {
        const {
          gate,
          x,
          vx,
          vy,
          age,
          on,
          wall,
          edge,
          foe,
          positions,
          guardian,
          lair,
          attack,
          dodges,
          throwV,
        } = state;
        if (
          !gate &&
          foe &&
          state.inv < 0.25 &&
          document.getElementById("pal-power")?.matches(":enabled")
        ) {
          await power();
        }
        let run = 1,
          jump = on ? wall || edge || foe : vy < 0,
          use = false;
        if (gate) {
          const dx = positions[pick()] - x;
          const error = dx - (vx * Math.abs(vx)) / 6400;
          run = Math.abs(error) < 5 ? 0 : Math.sign(error);
          if (on) jump = age >= 4 && Math.abs(dx) < (gate === "bichos" ? 50 : 16) && Math.abs(vx) < 100;
        } else if (guardian && x >= lair - 260) {
          if (on) jump = attack > 0.74 && dodges < 3;
          use = on && x >= lair - 50 && dodges >= 3 && !throwV && frames % 8 === 0;
        }
        hold(run, jump ? -1 : use ? 1 : 0);
      } else if (id === "zona") {
        if (s.signal) targetTap();
        else if (s.guard && s.scroll > 1930) {
          lift();
          if (gap > 380 && s.cycle >= 1.2) tap(pos(360, 410));
        } else guide(360 + 76 * Math.sin(c.t), 680);
      } else if (id === "invasores") {
        if (s.loading) {
          targetTap();
        } else if (s.live) {
          const left = Math.min(...state.fleet.map((a) => a.x));
          const right = Math.max(...state.fleet.map((a) => a.x));
          let cost = Infinity,
            aim = state.x;
          for (const drone of state.fleet) {
            const travel = (state.pace * (832 - drone.y)) / 1120;
            const edge = state.dx > 0 ? 673 - right : left - 47;
            const u = drone.x + state.dx * (travel > edge ? 2 * edge - travel : travel);
            const distance = Math.abs(state.x - u) - drone.row * 166 + drone.col * 14;
            if (distance < cost) {
              aim = u;
              cost = distance;
            }
          }
          const threat = state.rain.find((p) => p.y > 744 && p.y < 916 && Math.abs(p.x - state.x) < 75);
          if (threat && !state.shield) aim = threat.x + (threat.x < 360 ? 98 : -98);
          guide(Math.max(32, Math.min(688, aim)), 739);
        } else {
          lift();
          if (gap > 350) input("up");
        }
      } else throw Error("Missing touch strategy " + id);
    }
  } catch (e) {
    reason = e.message + " " + e.stack?.split("\n")[0];
  } finally {
    cancelAnimationFrame(animation);
    for (const i of contacts.keys()) send("cancel", null, i);
  }
  const state = scene.dbg?.() || {};
  const pass = !!(
    c.done &&
    c.over &&
    c.endWin &&
    c.progress >= c.goal &&
    c.correct >= c.goal &&
    !c.wrong &&
    !blocked &&
    (id !== "defensor" || testedCarry) &&
    downs &&
    !c.ptr.down &&
    !engine.dpadHeld.size &&
    !reason
  );
  delays.sort((a, b) => a - b);
  return {
    pass,
    ...(id === "defensor" ? { testedCarry } : {}),
    reason,
    done: c.done,
    win: c.endWin,
    goal: c.goal,
    progress: c.progress,
    correct: c.correct,
    wrong: c.wrong,
    lives: c.lives,
    seconds: +c.t.toFixed(2),
    wall: +((now - start) / 1000).toFixed(2),
    frames,
    renderGapMs: Math.ceil(renderGap),
    nativeTapMs: Math.ceil(tapWait),
    maxGapMs: Math.round(longest),
    maxGapAt: +longestAt.toFixed(2),
    stalls: delays.filter((n) => n > 100).length,
    p95: Math.round(delays[Math.floor(delays.length * 0.95)]),
    downs,
    moves,
    blocked,
    hits,
    ...(!pass && { debug: JSON.stringify(state).slice(0, 900) }),
  };
}
const deferred = new Map();
async function worker(browser) {
  while (queue.length) {
    const spec = queue.shift(),
      { id, level, view } = spec;
    if ((deferred.get(id) || 0) >= 3) {
      console.error("Deferred", id, level, view);
      continue;
    }
    const errors = [];
    let p, result;
    try {
      p = await browser.newPage({
        viewport: view === "p" ? { width: 393, height: 668 } : { width: 741, height: 323 },
        hasTouch: true,
        isMobile: true,
        deviceScaleFactor: 1,
        serviceWorkers: "block",
      });
      p.on("pageerror", (e) => errors.push(e.message));
      if (id === "frases" || id === "ahorcado") await p.addInitScript(watchLabels);
      await p.exposeFunction("nativeTap", (x, y) => p.touchscreen.tap(x, y));
      await p.goto(url, { waitUntil: "domcontentloaded" });
      await p.waitForFunction(() => window.__quest);
      await p.evaluate(observe, { ...spec, gender: "boy" });
      await p.waitForFunction(() => !__quest.engine.gate && __quest.session().t > 0);
      result = await p.evaluate(play, spec);
      if (result.done) await p.waitForTimeout(850);
    } catch (e) {
      result = { pass: false, reason: e.message.split("\n")[0] };
    }
    if (errors.length) result.pass = false;
    if (!result.pass) process.exitCode = 1;
    deferred.set(id, result.pass ? 0 : (deferred.get(id) || 0) + 1);
    console.log(JSON.stringify({ ...spec, ...result, errors, browser: browserName }));
    if (p && env.SHOTS && (!result.pass || [1, 5, 10].includes(level)))
      await p
        .screenshot({ path: env.SHOTS + "/" + id + level + view + ".jpg", timeout: 3000 })
        .catch(() => {});
    await p?.close().catch(() => {});
    if (!browser.isConnected()) throw Error("Browser exited");
  }
}
(async () => {
  const jobs = Math.min(4, queue.length, Math.max(1, Number(env.JOBS || 1)));
  const browser = await { webkit, chromium }[browserName].launch();
  try {
    await Promise.all(Array.from({ length: jobs }, () => worker(browser)));
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
