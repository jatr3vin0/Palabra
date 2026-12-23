// Run against a fresh static build. QUEST_URL defaults to the local QA server.
// Each case uses a real Session and real engine scoring. Only the frame clock
// and the controller hardware are simulated.
const { chromium } = require("playwright");
const roster = [
  "carriles",
  "invasores",
  "simon",
  "zona",
  "aventura",
  "bloques",
  "columnas",
  "pildoras",
  "gemas",
  "burbujas",
  "vuelo",
  "escalada",
  "ahorcado",
  "adivina",
  "crucigrama",
  "deletrea",
  "parejas",
  "conecta",
  "bandejas",
  "frases",
];
const games = process.argv.length > 2 ? process.argv.slice(2) : roster;
if (require.main === module && games.some((id) => !roster.includes(id))) throw Error("Missing game driver");

async function play({ id, level, test, pack, realtime = false, replay = false, fresh = false }) {
  const q = window.__quest;
  const engine = q.engine;
  const pad = {
    connected: true,
    axes: [0, 0],
    buttons: Array.from({ length: 16 }, () => ({ pressed: false })),
  };
  const controller = test === "E";
  Object.defineProperty(navigator, "getGamepads", {
    configurable: true,
    value: () => (controller ? [pad] : []),
  });
  function button(index) {
    pad.buttons[index].pressed = true;
    engine.pollPad(1 / 60);
    pad.buttons[index].pressed = false;
    engine.pollPad(1 / 60);
  }
  const dir = (d) => button({ up: 12, down: 13, left: 14, right: 15 }[d]);
  const pool = window.packs?.[pack];
  const proto = window.sessionPrototype ?? Object.getPrototypeOf(q.session());
  const round = proto.round;
  let target,
    choices = 0,
    rounds = 0,
    options;
  let heard = [];
  proto.round = function (...args) {
    const r = round.apply(this, args);
    if (
      (!fresh && this.curStage === 0) ||
      (["ahorcado", "adivina", "crucigrama"].includes(id) ? r.options.length !== 1 : r.options.length < 3) ||
      (pool && !pool.includes(r.target))
    )
      throw Error("Invalid learned fixture or options");
    options = r.options;
    heard = [];
    target = r.options.indexOf(r.target);
    choices = r.options.length;
    rounds++;
    return r;
  };
  try {
    if (replay) {
      const prev = q.session();
      const retry = [...document.querySelectorAll("button")].find((b) => b.textContent.includes("Otra vez"));
      if (!retry) throw Error("Missing replay");
      retry.click();
      if (prev === q.session()) throw Error("Replay did not restart");
    } else if (id === "aventura") q.pickLevel(Math.floor((level - 1) / 4), (level - 1) % 4, pool);
    else q.play(id, pool, undefined, level);
    const c = q.session(),
      scene = c.scene;
    if (c.level !== level || c.def.id !== id || c.goal < 8) throw Error("Incorrect launch");
    const debug = () => scene.dbg();
    const draw = () => scene.draw(engine.g);
    draw();
    let penalties = 0,
      actions = 0,
      frames = 0;
    // Observe dispatches in simulation. The phone suite also checks delayed corrections in real time.
    const speech = [];
    let resolved = false;
    const say = c.say,
      ask = c.round;
    c.say = function (text) {
      if (id === "invasores" && (resolved || text !== this.cur.es)) throw Error("Stale callout " + text);
      speech.push({ time: this.t, text });
      if (id === "simon") {
        const pad = options.findIndex((w) => w.es === text);
        if (pad < 0) throw Error("Unrecognized call " + text);
        heard.push(pad);
      }
      say.call(this, text);
    };
    c.round = function (...args) {
      resolved = false;
      return ask.apply(this, args);
    };
    const answer = c.answer;
    c.answer = function (...args) {
      const hp = this.lives + this.shield + this.revive;
      const unseen = this.curStage === 0;
      resolved = true;
      answer.apply(this, args);
      if (!args[0]) {
        if (fresh && unseen) {
          if (hp !== this.lives + this.shield + this.revive) throw Error("First meeting cost a life");
          window.freeTry = true;
          return;
        }
        if (hp <= this.lives + this.shield + this.revive) throw Error("Unpenalized wrong word");
        penalties++;
      }
    };
    const falling = ["bloques", "columnas", "gemas", "pildoras"].includes(id);
    let plan,
      pieceId = -1;
    const pointerBoard = ["deletrea", "parejas", "conecta", "bandejas", "frases"].includes(id);
    if (
      !controller &&
      !pointerBoard &&
      id !== "aventura" &&
      id !== "ahorcado" &&
      id !== "adivina" &&
      id !== "crucigrama" &&
      id !== "burbujas" &&
      !falling
    )
      scene.act();
    if (controller && pointerBoard) {
      if (!scene.act || !scene.dir) throw Error("Missing gamepad controls");
    } else if (controller && id === "crucigrama") {
      if (new Set(debug().alphabet).size !== 27) throw Error("Incomplete alphabet");
    } else if (controller && id === "adivina") {
      if (debug().letters.length !== 27 || new Set(debug().letters).size !== 27) throw Error("Incomplete alphabet");
    } else if (controller && id === "ahorcado") {
      if (debug().keys.length !== 27 || new Set(debug().keys).size !== 27) throw Error("Incomplete alphabet");
    } else if (controller && (id === "aventura" || id === "escalada" || id === "burbujas" || falling)) button(9);
    else if (controller) {
      const before = JSON.stringify(debug());
      scene.update(0.25);
      if (before !== JSON.stringify(debug())) throw Error("Controller ready state missing");
      button(9);
      scene.update(0.3);
      if (before === JSON.stringify(debug())) throw Error("Start ignored");
    }
    const blind = test === "C",
      wrong = test === "D";
    const pick = () => (wrong ? (target + 1) % choices : target);
    for (; frames < 60 * 300 && !c.over; frames++) {
      const state = debug();
      if (realtime && ((fresh && window.freeTry) || (replay && c.progress >= Math.ceil(c.goal / 2)))) {
        return { pass: !c.over, progress: c.progress, goal: c.goal, seconds: c.t, free: window.freeTry };
      }
      if (!realtime && frames % 120 === 0) draw();
      function input(d) {
        if (controller) d ? dir(d) : button(0);
        else d ? scene.dir(d) : scene.act();
        actions++;
      }
      if (id === "frases") {
        const { age, words, tiles, cursor, filled, wait, cooling, dial, channel, tuned } = state;
        if (wait <= 0 && cooling <= 0 && frames % 4 === 0) {
          if (!tuned) input(channel > dial ? "up" : "down");
          else if (age >= 4) {
            const i = tiles.findIndex((t) => !t.used && (blind || (t.s === words[filled]) !== wrong));
            input(i === cursor ? null : i > cursor ? "right" : "left");
          }
        }
      } else if (id === "bandejas") {
        const { arm, cursor, order, active, held, age, qty } = state;
        if (arm <= 0 && active >= 0 && frames % 5 === 0 && age >= 4) {
          const customer = blind ? qty.findIndex((n) => n > 0) : active;
          const i = held < 0 ? order[wrong ? (customer + 1) % 3 : customer] : customer;
          input(i === cursor ? null : i > cursor ? "right" : "left");
        }
      } else if (id === "deletrea") {
        const { tiles, cursor, word, filled, target, cooling, wait, trap, flame, light, age } = state;
        if (!target && cooling <= 0 && wait <= 0 && age >= 4 && frames % 2 === 0) {
          const i = tiles.findIndex((t) => !t.used && (blind || (t.ch === word[filled]) !== wrong));
          if (i !== cursor) input(i > cursor ? "right" : "left");
          else if (i === flame && trap > 2.1 && light <= 0) input("up");
          else input();
        }
      } else if (id === "parejas") {
        const { preview, lock, first, cards, cursor } = state;
        if (preview <= 0 && lock <= 0 && frames % 5 === 0) {
          const dest = cards.find(
            (a, i) => !a.done && first !== i && (first < 0 || blind || (a.w.id === cards[first].w.id) !== wrong),
          );
          const a = cards[cursor];
          if (dest)
            input(
              a.y > dest.y
                ? "up"
                : a.x !== dest.x
                  ? dest.x > a.x
                    ? "right"
                    : "left"
                  : a.y !== dest.y
                    ? dest.y > a.y
                      ? "down"
                      : "up"
                    : null,
            );
        }
      } else if (id === "conecta") {
        const { cursor, request, live, route, paths, paid, wait, size, age } = state;
        if (wait <= 0 && frames % 3 === 0 && age >= 4) {
          const k = live >= 0 ? live : blind ? paid.findIndex((x) => !x) : wrong ? (request + 1) % 4 : request;
          if (k >= 0) {
            const j = route[k][live < 0 ? 0 : paths[k].length];
            input(
              cursor % size !== j % size
                ? cursor % size < j % size
                  ? "right"
                  : "left"
                : cursor !== j
                  ? cursor < j
                    ? "down"
                    : "up"
                  : null,
            );
          }
        }
      } else if (id === "crucigrama") {
        const { index, focus, alphabet, next, wait } = state;
        if (!wait && next <= 0 && frames % 2 === 0) {
          const code = options[0].es
            .toUpperCase()
            .normalize("NFC")
            .replace(/[ÁÉÍÓÚÜ]/g, (k) => "AEIOUU"["ÁÉÍÓÚÜ".indexOf(k)])
            .replace(/[^A-ZÑ]/g, "");
          const i = blind ? 0 : (alphabet.indexOf(code[index]) + Number(wrong)) % 27;
          if (i === focus) controller ? button(0) : scene.act();
          else {
            const d = focus % 7 !== i % 7 ? (focus % 7 < i % 7 ? "right" : "left") : focus < i ? "down" : "up";
            if (controller) dir(d);
            else scene.dir(d);
          }
          actions++;
        }
      } else if (id === "adivina") {
        const { letters, focus, next, rows, entry, length, wait } = state;
        if (!wait && next <= 0 && frames % 2 === 0) {
          const code = options[0].es
            .toUpperCase()
            .normalize("NFC")
            .replace(/[ÁÉÍÓÚÜ]/g, (k) => "AEIOUU"["ÁÉÍÓÚÜ".indexOf(k)])
            .replace(/[^A-ZÑ]/g, "");
          const guess = blind
            ? letters[rows.length]
            : wrong
              ? [...letters].filter((k) => k !== code[0])[rows.length]
              : null;
          const i = entry.length === length ? 27 : letters.indexOf(guess ?? code[entry.length]);
          if (i === focus) controller ? button(0) : scene.act();
          else {
            const d =
              focus < 0
                ? "right"
                : focus % 7 !== i % 7
                  ? focus % 7 < i % 7
                    ? "right"
                    : "left"
                  : focus < i
                    ? "down"
                    : "up";
            if (controller) dir(d);
            else scene.dir(d);
          }
          actions++;
        }
      } else if (id === "ahorcado") {
        const { keys, cursor, used, wait, jump, coins, pace } = state;
        if (!wait && !jump && pace <= 0 && frames % 3 === 0) {
          const code = options[0].es
            .toUpperCase()
            .normalize("NFC")
            .replace(/[ÁÉÍÓÚÜ]/g, (k) => "AEIOUU"["ÁÉÍÓÚÜ".indexOf(k)]);
          const candidates = keys.filter((k) => !used.includes(k) && (blind || code.includes(k) !== wrong));
          const k = candidates.find((k) => !"AEIOU".includes(k)) ?? candidates[0];
          if (k) {
            const index = keys.indexOf(k);
            const d =
              index % 7 !== cursor % 7
                ? index % 7 > cursor % 7
                  ? "right"
                  : "left"
                : index !== cursor
                  ? index > cursor
                    ? "down"
                    : "up"
                  : null;
            if (controller) d ? dir(d) : button(0);
            else d ? scene.dir(d) : scene.act();
            actions++;
          }
        }
      } else if (id === "escalada") {
        if (!state.death) {
          const dest = state.landing(state.kit && !blind ? pick() : 1);
          if (state.ready || state.danger) controller ? button(0) : scene.act();
          if (Math.abs(dest - state.aim) > 22.5) {
            const d = dest > state.aim ? "right" : "left";
            if (controller) dir(d);
            else scene.dir(d);
            actions++;
          }
        }
      } else if (id === "vuelo") {
        const { feather, gap, y, v, ready, targetY, dead } = state;
        const altitude = targetY + (feather && !blind ? (pick() - 1) * gap : 0);
        if (!dead && (ready || (y > altitude + 27 && v >= 0))) {
          if (controller) button(0);
          else scene.act();
          actions++;
        }
      } else if (id === "burbujas") {
        if (state.phase === "aim" && state.reload <= 0 && frames % 3 === 0) {
          let turn = 0;
          if (!state.charge) {
            turn = (blind ? 1 : pick()) - state.rail;
            if (!turn && state.age < 4) turn = null;
          } else {
            const shot = scene.solve();
            const theta = Math.max(-2.95, Math.min(-0.19, Math.atan2(Math.min(-60, shot.y - 700), shot.x - 360)));
            if (Math.abs(theta - state.angle) > 0.028) turn = theta - state.angle;
          }
          if (turn !== null) {
            const d = turn < 0 ? "left" : turn > 0 ? "right" : "up";
            if (controller) dir(d);
            else scene.dir(d);
            actions++;
          }
        }
      } else if (falling) {
        const press = (d) => {
          actions++;
          if (controller) dir(d);
          else scene.dir(d);
        };
        if (state.phase === "place" && state.piece && !state.dropping && frames % 4 === 0) {
          if (!state.charged) {
            const aim = blind ? 1 : pick();
            if (aim !== state.rail) press(aim > state.rail ? "right" : "left");
            else if (state.age >= 4) press("down");
          } else if (state.jam <= 0) {
            if (pieceId !== state.pid) {
              plan = state.plan();
              pieceId = state.pid;
            }
            if (plan.rot > 0) {
              press("up");
              plan.rot--;
            } else if (plan.c === state.piece.c) press("down");
            else {
              press(plan.c > state.piece.c ? "right" : "left");
              if (debug().piece.c === state.piece.c) plan = debug().plan();
            }
          }
        }
      } else if (id === "aventura") {
        const { gate, x, vx, vy, age, on, wall, edge, foe, positions, guardian, lair, attack, dodges, throwV } = state;
        let run = 1,
          jump = on ? wall || edge || foe : vy < 0,
          use = false;
        if (gate) {
          const dx = positions[blind ? 0 : pick()] - x;
          const error = dx - (vx * Math.abs(vx)) / 6400;
          run = Math.abs(error) < 5 ? 0 : Math.sign(error);
          if (on) jump = !blind && age >= 4 && Math.abs(dx) < (gate === "bichos" ? 50 : 16) && Math.abs(vx) < 100;
        } else if (guardian && x >= lair - 260) {
          if (on) jump = attack > 0.74 && dodges < 3;
          use = on && x >= lair - 50 && dodges >= 3 && !throwV && frames % 8 === 0;
        }
        const held = [jump, use, run < 0, run > 0];
        for (let i = 0; i < 4; i++) {
          const d = ["up", "down", "left", "right"][i];
          if (controller) pad.buttons[12 + i].pressed = held[i];
          else if (held[i]) {
            if (!engine.dpadHeld.has(d)) scene.dir(d);
            engine.dpadHeld.add(d);
          } else engine.dpadHeld.delete(d);
        }
        if (controller) engine.pollPad(1 / 60);
        actions++;
      } else if (id === "zona") {
        const { plane, dest, signal, relays, drift, guard, scroll, cycle } = state;
        const tower = signal && relays[blind ? 1 : pick()];
        const aim = tower ? tower.x - drift : 360;
        if (Math.abs(plane.x - aim) > 32 && Math.abs(dest.x - plane.x) < 6) {
          const d = aim > plane.x ? "right" : "left";
          if (controller) dir(d);
          else scene.dir(d);
          actions++;
        }
        if ((tower && state.armed && Math.abs(plane.x - aim) < 39) || (guard && scroll > 1930 && cycle >= 1.2)) {
          if (controller) button(0);
          else scene.act();
          actions++;
        }
      } else if (id === "carriles") {
        const event = state.event;
        if (event?.kind === "turn") {
          const lane = blind ? 0 : pick() - 1;
          if (state.aim !== lane) {
            const d = lane > state.aim ? "right" : "left";
            if (controller) dir(d);
            else scene.dir(d);
            actions++;
          }
        } else if (controller && event) {
          if (event.kind === "gap" || event.kind === "coin") {
            if (state.aim !== event.lane) dir(event.lane > state.aim ? "right" : "left");
          } else if (event.z - state.z < 37 && !state.jump && !state.slide)
            dir(event.kind === "branch" ? "down" : "up");
          actions++;
        } else scene.solve();
      } else if (id === "invasores") {
        if (state.loading) {
          // Keep firing and weaving between the depots when ignoring calls.
          const aim = blind ? 245 + 24 * Math.sin(frames / 23) : 133 + 227 * pick();
          if (controller) {
            if (Math.abs(aim - state.x) > 32 && Math.abs(state.aim - state.x) < 5)
              dir(aim > state.x ? "right" : "left");
            button(0);
          } else {
            scene.down({ x: aim, y: 900 });
            scene.up();
          }
          actions++;
        } else if (controller && state.live) {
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
          if (Math.abs(aim - state.x) > 26 && Math.abs(state.x - state.aim) < 5) dir(aim > state.x ? "right" : "left");
          if (Math.abs(aim - state.x) <= 26) button(0);
          actions++;
        } else if (controller) button(0);
        else scene.solve();
      } else if (state.phase === "echo") {
        if (frames % 20 === 0) {
          if (heard.length !== state.seq.length || heard.some((pad, i) => pad !== state.seq[i]))
            throw Error("Spoken sequence disagrees with the board");
          const padIndex = blind ? 0 : (heard[state.index] + Number(wrong)) % 4;
          const d = ["up", "left", "right", "down"][padIndex];
          if (controller) dir(d);
          else scene.dir(d);
          actions++;
        }
      }
      if (id === "zona" && resolved) {
        const towers = debug().relays;
        if (towers.length && towers.some((a) => a.off) && towers.filter((a) => a.verdict === "✓").length !== 1)
          throw Error("Ambiguous tower verdict");
      }
      if (realtime) await new Promise(requestAnimationFrame);
      else {
        c.tick(1 / 60);
        scene.update(1 / 60);
        c.fx.update(1 / 60);
      }
    }
    if (id === "invasores" && blind) {
      if (speech.length < 2 || speech.some((s, i) => i && Math.abs(s.time - speech[i - 1].time - 6) > 0.05))
        throw Error("Expected unanswered reminders every six seconds");
    }
    const win = c.endWin === true;
    const pass = controller
      ? actions > 0 && win && c.over && c.progress >= c.goal && c.wrong === 0
      : blind
        ? !win && rounds > 0 && frames > 0
        : wrong
          ? !win && c.over && penalties > 0 && c.progress === 0
          : win && c.over && c.progress >= c.goal && c.progress === c.correct && c.wrong === 0;
    return {
      pass,
      win,
      ended: c.over,
      progress: c.progress,
      goal: c.goal,
      wrong: c.wrong,
      penalties,
      rounds,
      seconds: Math.round(realtime ? c.t : frames / 60),
      ...(!pass && { state: debug() }),
    };
  } finally {
    engine.dpadHeld.clear();
    for (const b of pad.buttons) b.pressed = false;
    engine.pollPad(1 / 60);
    proto.round = round;
  }
}

module.exports = { play, roster };
if (require.main === module)
  (async () => {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({
        viewport: { width: 430, height: 900 },
      });
      const errors = [];
      page.on("pageerror", (err) => errors.push(err.message));
      await page.goto(process.env.QUEST_URL || "http://127.0.0.1:8123/");
      await page.waitForFunction(() => window.__quest);
      await page.evaluate(() => {
        const q = window.__quest;
        if (q.games.length !== 55 || new Set(q.games).size !== 55) throw Error("Roster mismatch");
        Object.assign(q.save(), { gender: "boy", stage: 2, muted: true });
        q.closeAll();
        q.play("carriles");
        cancelAnimationFrame(q.engine.raf);
        q.unlockAll();
        const bank = q.session().pool();
        const letters = (w) => Array.from(w.es.replace(/[^\p{L}]/gu, "")).length;
        window.packs = {
          normal: bank.slice(0, 100),
          long: bank.filter((w) => letters(w) >= 16 && w.es.length <= 22).slice(0, 25),
          short: bank.filter((w) => letters(w) <= 2).slice(0, 25),
          text: bank.filter((w) => !w.emoji).slice(0, 25),
        };
        for (const pool of Object.values(window.packs)) if (pool.length < 5) throw Error("Undersized fixture");
      });
      const cases = [];
      for (const id of games) {
        for (let level = 1; level <= 10; level++) {
          cases.push({ id, level, test: "A", pack: "normal" });
          if ([1, 5, 10].includes(level)) {
            for (const pack of ["long", "short", "text"]) cases.push({ id, level, test: "B", pack });
            for (const test of ["C", "D", "E"]) cases.push({ id, level, test, pack: "normal" });
          }
        }
      }
      for (const spec of cases) {
        const result = await page.evaluate(play, spec);
        console.log(JSON.stringify({ ...spec, ...result }));
        if (!result.pass) process.exitCode = 1;
      }
      if (errors.length) throw Error(errors.join("\n"));
    } finally {
      await browser.close();
    }
  })().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
