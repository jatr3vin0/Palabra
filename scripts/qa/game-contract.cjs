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
  "carrera",
  "barriles",
  "tuberias",
  "comando",
  "piramide",
  "justa",
  "excava",
  "hamburguesa",
  "arcoiris",
  "pompas",
  "nieve",
  "selva",
  "empuja",
  "piedras",
  "honda",
  "ladrillos",
  "buscaminas",
  "bombas",
  "flipper",
  "misiles",
  "laberinto",
  "calle",
  "serpiente",
  "comecocos",
  "defensor",
  "aviones",
  "capsulas",
  "modulo",
  "campanas",
  "rayo",
  "tunel",
  "ciempies",
  "meteoros",
  "neon",
  "escuadron",
];
const games = process.argv.length > 2 ? process.argv.slice(2) : roster;
if (require.main === module && games.some((id) => !roster.includes(id))) throw Error("Missing game driver");

async function play({ stepSeconds = 1/60, profile, id, level, test, pack, lane = 1, floor, sameSocket = false, mazeRoute, realtime = false, replay = false, fresh = false, lesson = false, captureMiss = false, captureRun = false, inspectObjects = false }) {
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
    engine.pollPad(stepSeconds);
    pad.buttons[index].pressed = false;
    engine.pollPad(stepSeconds);
  }
  const dir = (d) => button({ up: 12, down: 13, left: 14, right: 15 }[d]);
  const pool = window.packs?.[pack];
  const proto = window.sessionPrototype ?? Object.getPrototypeOf(q.session());
  const round = proto.round;
  let target, fixed = 0,
    asked, // the word itself: a game may seat its answers anew right after the question ("derecha" to the right), then the number changes and the word does not
    choices = 0,
    rounds = 0,
    options;
  const schedule = [], calls = [], hitTimes = [];
  const windows=[];
  let interval = 0, playTime = 0, protectedState;
  const shown = new Set(), found = new Set();
  // Frases teaches the individual words, then calls the recorded sentence.
  // Require every spoken token including articles, never just a line id.
  function introduced(w) {
    const parts=q.pack()?.forms.get(w?.es);
    return !!parts?.length && parts.every(t=>shown.has(t.es));
  }
  let heard = [];
  let freeAt = 0, longestPlay = 0, asking = false;
  proto.round = function (...args) {
    if (this.cruising) throw Error("Question during play interval "+this.progress+" "+this.playLeft);
    const r = round.apply(this, args);
    schedule.push(+(this.t).toFixed(2));
    if (!asking) longestPlay = Math.max(longestPlay, this.t - freeAt);
    asking = true;
    if (
      (!fresh && this.curStage === 0) ||
      ((profile || lesson) && id==="frases" ? !this.pack?.sentences.some(s=>s.line===r.target && s.parts.length>=3) : ["ahorcado", "adivina", "crucigrama"].includes(id) ? r.options.length !== 1 : r.options.length < 3) ||
      (pool && !pool.includes(r.target))
    )
      throw Error("Invalid learned fixture or options");
    if (lesson && [r.target,...r.options].some(w=>!introduced(w))) throw Error("Untaught round "+JSON.stringify([r.options.map(w=>w.es),...shown]));
    // Replay placements only. The engine still chooses all words and the
    // driver still has to steer and win through both halves of the maze.
    if (mazeRoute) {
      const slot = Number(mazeRoute[rounds % 4]);
      const i = r.options.indexOf(r.target);
      [r.options[i], r.options[slot]] = [r.options[slot], r.options[i]];
    }
    if (sameSocket) {
      if (r.sides) fixed++; // "derecha" lies on this board: it keeps its own side, so this question may be answered on the same spot a third time
      // Worst possible shuffle for the extra fixed-station probes. Preserve
      // the engine's target and distractors, only change the incoming order.
      const i = r.options.indexOf(r.target);
      [r.options[i], r.options[floor]] = [r.options[floor], r.options[i]];
    }
    options = r.options;
    heard = [];
    target = r.options.indexOf(r.target);
    asked = r.target;
    choices = r.options.length;
    rounds++;
    return r;
  };
  try {
    if (window.family) { // scripts/inspect/family-year.cjs: the game was opened by hand, through the app's own buttons
      await window.family.open();
    } else if(profile) {
      await window.openPack({profile,id,level});
    } else if (lesson) {
      q.fresh(0);
      q.setRoute(level < 6 ? 0 : 39);
      q.save().muted=true;
      window.study=true;
      const old=q.session();
      if(id==="aventura") q.pickLevel(Math.floor((level-1)/4),(level-1)%4,undefined,false);
      else q.launch(id,undefined,undefined,level);
      const until=performance.now()+13000;
      while(q.session()===old && performance.now()<until) {
        await new Promise(r=>setTimeout(r,300));
        const card=document.querySelector("[data-word]");
        if(card){shown.add(card.dataset.word);card.click();}
        const ask=document.querySelector("[data-now]")?.dataset.now;
        const pick=[...document.querySelectorAll("[data-find]")].find(b=>b.dataset.find===ask);
        if(pick){found.add(ask);pick.click();}
        document.querySelector("[data-skip]")?.click();
      }
      window.study=false;
      if(!shown.size || shown.size>4 || found.size!==shown.size || q.session()===old) throw Error("Lesson failed "+JSON.stringify([[...shown],[...found]]));
    } else if (replay) {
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
    // The family opens its games by hand: the question on the glass is read from the running game, whenever a new one stands there.
    let seenBoard;
    const lookAt = () => { const b = c.cur && c.boards.get(c.cur); if (b && b !== seenBoard && b.options.includes(c.cur)) { seenBoard = b; options = b.options; target = options.indexOf(c.cur); choices = options.length; rounds++; } };
    if (lesson) {
      if (!c.taught?.length || c.taught.some(w => !introduced(w))) throw Error("Lesson bank contains a stranger");
      const item = c.item;
      c.item = function(g,w,...rest) {
        if (!introduced(w)) throw Error("Untaught picture "+w.es);
        return item.call(this,g,w,...rest);
      };
    }
    const debug = () => scene.dbg();
    const draw = () => {
      if (inspectObjects) window.objectFrame();
      const k = engine.scale * engine.dpr;
      engine.g.setTransform(k, 0, 0, k, 0, 0); // as the engine does before every picture: without it a board held sideways grew with every picture, up to 74,000 points wide (30 Dec 2026)
      scene.draw(engine.g);
      if (inspectObjects) window.objectPainted();
    };
    if (inspectObjects) await window.objectSetup();
    // Simulated sessions stop the engine's RAF. Advance the real loading
    // cover too, before pressing keys. Let pending pictures arrive. The
    // family simulator owns its clock, including setTimeout and RAF.
    for (let n = 0; engine.gate && !engine.gate.open; n++) {
      if (n > 2000 || q.session() !== c) throw Error("Game did not finish loading " + id);
      if (realtime) await new Promise(requestAnimationFrame);
      else {
        engine.paint(performance.now());
        if (engine.gate && !engine.gate.open && engine.gate.frames >= 3) {
          if (window.fam?.run) await window.fam.run(32);
          else await new Promise(resolve => setTimeout(resolve, 16));
        }
      }
    }
    // The train first shows and says its sentence on a card (Meet.tsx, SentenceCard). No key counts until it closes by itself.
    for (let n = 0; !realtime && !window.fam?.run && document.body.dataset.palHelp === "sentence"; n++) {
      if (n > 300) throw Error("The sentence card never closes " + id);
      await new Promise(resolve => setTimeout(resolve, 50));
    }
    draw();
    let expected;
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
      if (text === this.cur?.es) calls.push([+(this.t).toFixed(2),this.progress,rounds]);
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
    const evidence = [];
    const attempted = new Map();
    c.answer = function (...args) {
      if (inspectObjects) window.objectAnswer(args[3] ?? this.cur);
      if (lesson && !introduced(args[3] ?? this.cur)) throw Error("Untaught answer");
      if (!args[0]) expected = (args[3] ?? this.cur).es;
      if (lesson) {
        const w = args[3] ?? this.cur;
        const counts = attempted.get(w.es) ?? [0,0];
        counts[args[0] ? 0 : 1]++;
        attempted.set(w.es, counts);
      }
      const hp = this.lives + this.shield + this.revive;
      // One miss on a word that is still new to him is free, once in a game: the same question the game asks (coach.ts: stageOf(word) === 0; in a backpack the ROUND already says stage 1).
      const unseen = this.curStage === 0, card = q.card((args[3] ?? this.cur)?.id), forgiven = fresh && this.freeMiss && (unseen || !!card && (card.refresh === "waiting" || card.refresh === "retry" || (!card.s && card.right + card.wrong === 0)));
      // While the right answer is being shown the engine takes no second answer (two missiles in the same moment): it costs nothing and teaches nothing.
      if (this.correcting || this.over) { (window.ignored ??= []).push([id, level, args[0], !!this.correcting]); return answer.apply(this, args); }
      // A fixed board can have fewer live choices than it had when drawn.
      // One last remaining match is legitimate. Missing evidence is not.
      const offered = args[5] ?? this.boards.get(args[3] ?? this.cur)?.options.length;
      if (!Number.isInteger(offered) || offered < 1) throw Error("Missing choice count " + id + " level " + level);
      evidence.push(offered);
      resolved = true;
      hitTimes.push(+(this.t).toFixed(2));
      answer.apply(this, args);
      freeAt = this.t;
      asking = false;
      if (!args[0]) {
        if (forgiven) {
          if (hp !== this.lives + this.shield + this.revive) throw Error("First meeting cost a life");
          window.freeTry = true;
          return;
        }
        if (hp <= this.lives + this.shield + this.revive) throw Error("Unpenalized wrong word " + JSON.stringify({ word: (args[3] ?? this.cur)?.es, stage: this.curStage, mode: this.curMode, correcting: !!this.correcting, over: this.over, inPack: this.pack ? this.pack.targets.some((x) => x.es === (args[3] ?? this.cur)?.es) : null, hp, lives: this.lives, shield: this.shield, revive: this.revive, args: args.slice(4) }));
        penalties++;
      }
    };
    const falling = ["bloques", "columnas", "gemas", "pildoras"].includes(id);
    let plan,
      pieceId = -1;
    const pointerBoard = [
      "carrera",
      "barriles",
      "tuberias",
      "comando",
      "piramide",
      "justa",
      "excava",
      "hamburguesa",
      "arcoiris",
      "pompas",
      "nieve",
      "selva",
      "empuja",
      "piedras",
      "honda",
      "ladrillos",
      "buscaminas",
      "bombas",
      "flipper",
      "misiles",
      "laberinto",
      "calle",
      "serpiente",
      "comecocos",
      "defensor",
      "aviones",
      "capsulas",
      "modulo",
      "campanas",
      "rayo",
      "tunel",
      "ciempies",
      "meteoros",
      "neon",
      "escuadron",
      "deletrea",
      "parejas",
      "conecta",
      "bandejas",
      "frases",
    ].includes(id);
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
      if ([...debug().need].some((k) => !debug().tiles.some((q) => q.k === k))) throw Error("Letter missing from wheel");
    } else if (controller && id === "adivina") {
      if (debug().dials.some((d) => d.want < 0)) throw Error("Impossible dial");
    } else if (controller && id === "ahorcado") {
      if (new Set(debug().keys).size !== debug().keys.length) throw Error("Repeated letter");
    } else if (controller && (id === "aventura" || id === "escalada" || id === "burbujas" || falling)) button(9);
    else if (controller) {
      const before = JSON.stringify(debug());
      scene.update(0.25); engine.dpadHeld.seen();
      if (before !== JSON.stringify(debug())) throw Error("Controller ready state missing");
      button(9);
      scene.update(0.3);
      if (before === JSON.stringify(debug())) throw Error("Start ignored");
    }
    let snakeMove = -1, paintedRound = -1;
    const blind = test === "C",
      wrong = test === "D";
    const pick = () => { const seat = options?.indexOf(asked) ?? -1; if (!window.family && seat >= 0) target = seat; return window.family ? window.family.pick(target, options, c) : (wrong || (test === "recover" && c.progress === 2 && !c.wrong) ? (target + 1) % choices : target); };
    // Keep the 300-second deadline on both 60 Hz and 120 Hz displays.
    const deadline = performance.now() + 300_000;
    for (; !c.over && (realtime ? performance.now() < deadline : frames < 60 * (window.family ? 480 : 300)); frames++) { // (a player who errs a lot, in full armor, is still playing after five minutes and not stuck)
      if (window.family?.voiceFrame) {
        if (window.loadingDuration) {
          await window.loadingDuration;
          window.loadingDuration = null;
        }
        window.family.voiceFrame(stepSeconds);
      }
      if (!realtime && c.correcting) {
        if (captureMiss) {
          draw();
          c.fx.draw(engine.g);
          c.advanceCorrection(.4);
          return {expected, penalties};
        }
        c.advanceCorrection(stepSeconds);
        continue;
      }
      if (scene.runDraw || scene !== c.scene) throw Error("World swapped during level");
      if (protectedState && (c.lives < protectedState.lives || c.progress !== protectedState.progress ||
          c.correct !== protectedState.correct || c.wrong !== protectedState.wrong ||
          c.score !== protectedState.score || (c.cruising && rounds !== protectedState.rounds && !(window.family && !protectedState.rounds))))
        throw Error("Free play changed Spanish credit or cost a heart "+JSON.stringify([protectedState,c.lives,c.score,c.progress,c.correct,c.wrong,c.playLeft,c.t,rounds]));
      if (c.cruising) {
        if (c.displayed) throw Error("Question during active play "+c.displayed);
        if (!protectedState) {
          protectedState = { lives:c.lives, progress:c.progress, correct:c.correct, wrong:c.wrong, score:c.score, rounds };
          interval = c.t;
          windows.push(c.playLeft);
        }
        if (captureRun && c.t - interval >= 3) { draw(); return {free:c.t - interval}; }
        if (!realtime) playTime += stepSeconds;
      } else protectedState = undefined;
      // A separate pointer test takes over at the first announcement.
      if (test === "approach" && rounds > 0) {
        engine.dpadHeld.clear();
        return { target: options[target].id };
      }
      // Staying in a lane or waiting on a moving platform is an explicit
      // decision now. Use the same neutral start input available to players.
      if (scene.listening?.()) {
        if (controller) button(9);
        else {
          window.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
          window.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter" }));
        }
        if (scene.listening()) throw Error("Neutral resume ignored");
      }
      if (window.family) lookAt();
      const state = debug();
      if (realtime && ((fresh && window.freeTry) || (replay && c.progress >= Math.ceil(c.goal / 2)))) {
        return { pass: !c.over, progress: c.progress, goal: c.goal, seconds: c.t, free: window.freeTry };
      }
      if (!realtime && (frames % (inspectObjects ? 30 : 120) === 0 || (inspectObjects && rounds !== paintedRound))) {
        draw();
        paintedRound = rounds;
      }
      function hold(ax, ay, act = false) {
        if (window.family) [ax, ay, act] = window.family.thumb(ax, ay, act);
        const held = [ay < 0, ay > 0, ax < 0, ax > 0];
        for (let i = 0; i < 4; i++) {
          const d = ["up", "down", "left", "right"][i];
          if (controller) pad.buttons[12 + i].pressed = held[i];
          else if (held[i]) {
            if (!engine.dpadHeld.has(d)) scene.dir(d);
            engine.dpadHeld.add(d);
          } else engine.dpadHeld.delete(d);
        }
        if (controller) {
          pad.buttons[0].pressed = act;
          engine.pollPad(stepSeconds);
        } else if (act) scene.act();
        if (act || ax || ay) actions++;
      }
      function input(d) {
        if (window.family?.numb()) return;
        if (controller) d ? dir(d) : button(0);
        else d ? scene.dir(d) : scene.act();
        actions++;
      }
      if (id === "carrera") {
        if (state.gap <= 0 && state.finish <= 0) {
          let desired = blind ? lane : state.fuelLanes.indexOf(options[pick()]);
          if (state.barY < 750) {
            if (state.second >= 0) desired = 3 - state.block - state.second;
            else if (state.split % 3 === 1) desired = state.block === 0 ? 2 : 0;
            else if (desired === state.block) desired = (desired + 1) % 3;
          }
          if (state.aim !== desired) input(desired < state.aim ? "left" : "right");
        }
      } else if (id === "barriles") {
        const { read, wait, prizes, LAD, lad, rank, barrels, hammer, inv, L, x, clim, vy, saved } = state;
        let ax = 0,
          ay = 0,
          act = false;
        if (!read && wait <= 0 && !saved) {
          const goal = c.progress >= c.goal ? { L: 4, x: 639 }
            // The introductory scaffold has three live floors. Keep the
            // fourth camper moving toward the highest available winch.
            : blind && floor ? prizes.find(q => q.L === Math.min(prizes.length, floor))
            : prizes[blind ? 0 : pick()];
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
          if (controller) pad.buttons[4].pressed = danger;
          else if (danger) document.getElementById("pal-power")?.click();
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
          // The valve order now changes. Blind play still camps the physical left pipe.
          const t = blind ? state.foes.reduce((a,b)=>a.x<b.x?a:b) : state.foes[pick()];
          const dx = t.x - state.x,
            near = Math.abs(dx) < 45;
          const danger = state.flame > state.x && state.flame - state.x < Math.max(65, (198 + state.v) * 0.33);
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
          if (!state.boss && state.rb.length && state.focus !== (blind ? 0 : (pick() + state.shift) % choices)) input("right");
          else if (!state.read && state.wait <= 0 && state.cool <= 0) input();
        }
      } else if (id === "piramide") {
        const d = scene.plan(state.target < 0 ? -1 : state.marks[blind ? 0 : pick()]);
        if (d != null && d >= 0) input(["left", "up", "down", "right"][d]);
      } else if (id === "justa") {
        // Keep the no-answer flight and also try camping each of the three thermals.
        const p = scene.plan(state.target < 0 ? -1 : blind ? (floor ?? -1) : pick());
        hold(p?.ax ?? 0, p?.down ? 1 : 0, p?.up && frames % 2 === 0);
      } else if (id === "excava") {
        const d = scene.plan(state.kit ? blind ? state.bins.find(j => j % 9 === 0) : state.bins[pick()] : -1);
        if (d != null) {
          input(["left", "up", "down", "right"][d % 4]);
          if (d >= 4) input();
        }
      } else if (id === "hamburguesa") {
        const d = scene.plan(state.call ? (blind ? 0 : state.plates[pick()]) : -1);
        if (d != null) input(["left", "up", "down", "right"][d]);
      } else if (id === "arcoiris") {
        if (state.stone >= 0 && state.footing !== state.stone) throw Error("Guidance skipped the landing");
        // Read the rotated rack for word play. Blind play camps the physical left.
        const p = scene.plan(state.cache && !blind ? (pick() + state.shift) % 3 : 0);
        hold(p?.dx ?? 0, p?.dy ?? 0, !!p?.cast);
      } else if (id === "pompas") {
        for (const a of state.beasts)
          if (a.trapped && !a.gone && !state.bubbles.some(b => !b.gone && b.caught === a))
            throw Error("Trapped creature without a live bubble in room " + state.room);
        const p = scene.plan(state.signal && !blind ? pick() : 0);
        hold(p?.dx ?? 0, p?.dy ?? 0, !!p?.fire);
      } else if (id === "nieve") {
        if (!state.shield && !state.read && document.getElementById("pal-power")?.matches(":enabled")) {
          if (controller) button(4);
          else document.getElementById("pal-power").click();
        }
        // Nieve places the engine options on physical posts. Blind play
        // always goes to the leftmost visible post, regardless of word order.
        const left = state.boxes.reduce((best, b, i) => b.x < state.boxes[best].x ? i : best, 0);
        const p = scene.plan(state.supply && !blind ? pick() : left);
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
          if (pits.some(b => hero.x >= b.x && hero.x <= b.end))
            throw Error("Supply stop over pit");
          hold(0, 0);
          if (!read) input(focus === (blind ? (floor ?? 0) : (pick() + state.shift) % choices) ? undefined : "up");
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
            else if (gates.some((a) => !a.done && a.time > 0 && a.time < 0.45 && Math.abs(a.x - hero.x) < 326)) dy = 1;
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
          // Blind play always takes the second connection. Map the chosen
          // picture to its painted position for correct and wrong play.
          const slot = blind ? 1 : (pick() + state.offset) % choices;
          if (!state.read && frames % 10 === 0) input(["left","up","down","right"][state.sockets[slot]]);
        } else if (!state.clock && !state.clear) {
          const n = scene.next();
          if (n != null) input(["left", "up", "down", "right"][n]);
        }
      } else if (id === "piedras") {
        // During a surge all strategies steer toward the visible gold pearl.
        // Only the jump from the bank requires choosing a vocabulary item.
        if(state.ride) {
          if(state.lane!==state.pearl)input(state.lane<state.pearl?"right":"left");
        } else if (!state.wet && !state.flight && state.marked) {
          // Follow the picture to its displayed column. Blind play still jumps left.
          const dest = blind ? 0 : (pick() + state.shift) % choices;
          input(dest === state.lane ? undefined : dest > state.lane ? "right" : "left");
        }
      } else if (id === "honda") {
        if (state.ready && !state.read) {
          const dest = state.marked && !blind ? pick() : state.lane;
          if (state.lane !== dest) input("right");
          else if (state.threat || !state.marked || !state.blocked[dest]) input();
        }
      } else if (id === "ladrillos") {
        if (state.ready) {
          if (state.want >= 0 || state.boss) {
            const aim = state.boss ? state.angleTo(0) : blind ? 0 : state.angleTo(pick());
            if (Math.abs(state.angle - aim) > 0.12 && !blind) input(aim > state.angle ? "right" : "left");
            else input();
          }
        } else if (state.landing) {
          const dest = state.boss ? 0 : state.want >= 0 && !blind ? pick() : -1;
          const aim = blind ? state.landing.x : state.steer(dest >= 0 && state.shuttered[dest] ? -1 : dest);
          const off = Math.abs(state.x - aim);
          // Match the same thumb speed at 24 and 60 Hz. Each step is eight units.
          const steps = Math.min(Math.round(off / 8), Math.round(180 * stepSeconds));
          for (let k = off > 60 ? steps : off > 4 ? 1 : 0; k > 0; k--) input(aim > state.x ? "right" : "left");
        }
      } else if (id === "buscaminas") {
        if (!state.retry && !state.clear && !state.read) {
          const d = state.deduction;
          const flag = state.started && !state.scanning && d < 0;
          let dest = !state.started
            ? state.lead
            : state.scanning
              ? state.report
                ? state.markers[blind ? 0 : (pick() + state.shift) % 3]
                : -1
              : Math.abs(d) - 1;
          const i = state.cursor;
          if (dest >= 0) {
            if (flag !== state.mark) input("down");
            else if (i === dest) input();
            else input(i % 6 !== dest % 6 ? (i % 6 > dest % 6 ? "left" : "right") : i > dest ? "up" : "down");
          }
        }
      } else if (id === "bombas") {
        if (!state.read && !state.walk && !state.retry && !state.clear) {
          const d = scene.plan(state.call ? state.slots[blind ? 0 : pick()] : -1);
          if (d != null) input(["left", "up", "down", "right"][d]);
        }
      } else if (id === "flipper") {
        const flip = () => input(state.side ? "right" : "left");
        if (state.ready) input();
        else if (state.mode === "roll" && !state.burn) {
          const hit = blind ? state.u > 0.5 : state.want >= 0 && state.lock === (pick() + state.shift) % 3;
          if ((hit && (blind || state.clear)) || state.u > 0.96) flip();
        }
      } else if (id === "misiles") {
        if (!state.read && !state.clear) {
          const p = scene.track(state.call && !blind ? pick() : -1);
          if (p) input(state.chosen === p.pad ? "up" : (state.chosen + 1) % 3 === p.pad ? "right" : "left");
        }
      } else if (id === "laberinto") {
        if (!state.cool && !state.wait && state.read <= 0) {
          // Chests balance the positions after dealing. Follow the actual
          // displayed order for play, and camp a fixed slot for blind runs.
          if (!blind && state.chests.length) target = options.indexOf(c.cur);
          const d = scene.plan(state.chests[blind ? (floor ?? 0) : pick()]);
          if (d) input(d);
        }
      } else if (id === "calle") {
        if (!state.delay && !state.cool) {
          const d = scene.plan(blind ? -1 : state.stops[pick()]);
          if (d) input(d);
        }
      } else if (id === "serpiente") {
        if (!state.turns.length && state.read <= 0 && (state.moves !== snakeMove || state.ready)) {
          snakeMove = state.moves;
          const d = scene.plan(!blind && state.spots.length ? state.spots[pick()] : state.food);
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
          if (controller) button(4);
          else document.getElementById("pal-power").click();
        }
        if (state.read <= 0 && state.want < 0) {
          const d = scene.plan(!blind && state.fruit.length ? state.fruit[pick()] : -1);
          if (d) input(d);
        }
      } else if (id === "defensor") {
        const { x, y, vx, vy, width, hubs, heights, people, raiders, burst, live, face, landing } = state;
        const diff = (a) => ((a - x + width * 1.5) % width) - width / 2;
        const carrying = people.some((p) => p.status === "aboard");
        const person = people
          .filter((p) => p.status === "ground" || p.status === "fall")
          .sort((a, b) => Math.abs(diff(a.x)) - Math.abs(diff(b.x)))[0];
        const nearby = raiders.slice().sort((a, b) => Math.abs(diff(a.x)) - Math.abs(diff(b.x)));
        const falling = people.find((p) => p.status === "fall");
        const foe = nearby.find((a) => a.mode === "lifting") ?? nearby.find((a) => a.mode === "seeking") ?? nearby[0];
        if (burst && nearby.some((a) => Math.abs(diff(a.x)) < 360)) input();
        let dx = 0,
          dy = 0,
          turn = 0;
        if (carrying && state.target >= 0 && !blind) {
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
        if (controller) {
          pad.axes = [ax, ay];
          engine.pollPad(stepSeconds);
        } else {
          engine.dpadHeld.clear();
          if (ax) engine.dpadHeld.add(ax > 0 ? "right" : "left");
          if (ay) engine.dpadHeld.add(ay > 0 ? "down" : "up");
        }
        actions++;
      } else if (id === "aviones") {
        const { t, tx, ty, x, y, drop, read, finalTime, landing, carrier, deck, sweep, flyers, rain } = state;
        let dest = 360,
          h = 735;
        if (landing) {
          dest = carrier;
          h = deck && !blind ? 474 + 141 * pick() : 831;
        } else if (drop && read > 1.56) {
          dest = blind ? 242 : 125 + 235 * pick();
          h = 661;
        } else {
          if (sweep > 0 && sweep < y && y - sweep < 312) input();
          if (t >= finalTime) dest = 360 + 193 * Math.sin((t - finalTime + 0.42) * 1.18);
          else {
            const a = flyers.find((b) => b.time > -0.35 && b.y < 721);
            if (a) {
              const q = a.time + 0.31,
                b = (a.id + level) % 3;
              dest = b === 0 ? 360 + 249 * Math.sin(q * 1.1) : b === 1 ? 123 + q * 102 : 591 - q * 105;
            }
          }
          for (const s of rain)
            if (s.y > y - 113 && s.y < y && Math.abs(s.x - dest) < 55) dest += dest > 360 ? -102 : 102;
        }
        if (Math.abs(tx - dest) > 12) input(tx > dest ? "left" : "right");
        if (Math.abs(ty - h) > 12) input(ty > h ? "up" : "down");
      } else if (id === "capsulas") {
        const { x, y, tx, ty, approach, distance, end, bossY, centre, gate, gateY, bank, couriers, cycle, bolts } =
          state;
        let dest = distance === end ? bossY + Math.cos(cycle * 0.96) * 58 : centre;
        if (Math.abs(gate - 148) < 127) dest = centre + (gateY > centre ? -105 : 105);
        if (bolts.some((b) => b.bad && b.x > x && b.x < x + 106 && Math.abs(b.y - dest) < 41))
          dest += dest < centre ? 72 : -72;
        if (couriers.length && approach > 2.8) {
          dest = blind ? couriers[0].y + 76 : couriers[pick()].y;
          // Align the hull, then press the same dash key as the player.
          if (!blind && Math.abs(y - dest) < 34) input();
        }
        if (Math.abs(tx - 140) > 9) input(tx > 140 ? "left" : "right");
        if (Math.abs(ty - dest) > 9) input(ty > dest ? "up" : "down");
        if ((!couriers.length || blind) && (
          (bank === 2 && !state.missile) ||
          (bank === 3 && !state.spread) ||
          (bank === 4 && !state.beam) ||
          (bank === 5 && state.escort < 2) ||
          bank === 6
        ))
          input();
      } else if (id === "modulo") {
        const { tx, ty, x, y, stage, total, age, gap, flight, open, live, listen, phase } = state;
        const boss = stage === total;
        const dest = boss ? 510 + 156 * Math.sin((age + 0.35) * 1.37) : live && !blind ? 337 + 180 * pick() : gap;
        if (Math.abs(dest - ty) > 12) input(dest > ty ? "down" : "up");
        const a = boss ? 274 : 154;
        if (Math.abs(a - tx) > 11) input(a > tx ? "right" : "left");
        if (boss && open > 0 && (state.charge === 0 || state.charge >= 0.94)) input();
        else if (boss && open <= 0 && state.charge > 0) input();
        else if (!flight && (boss ? !phase && open <= 0 : live && !blind && listen > 3.2 && Math.abs(dest - y) < 18))
          input();
      } else if (id === "campanas") {
        const { tx, t, cloud, bell, bx, turns, cycle, sparks, read, live, x, y, shift, tapped, focused } = state;
        let dest = 360 + 232 * Math.sin(t * 1.1);
        if (cloud || bell) {
          dest = bx;
          // Follow every bell. Also test bombing without choosing and committing each fixed face.
          if (live && tapped < 0 && cycle <= 0 && read > 1) {
            const station = blind ? floor : (pick() + shift) % 3;
            if (station !== undefined && (!focused || turns % 3 !== station)) input("up");
            else if (read > 4) input("down");
          }
        } else if (sparks.some((b) => Math.hypot(b.x - x, b.y - y) < 90)) dest = x + (x > 360 ? -135 : 135);
        if (Math.abs(tx - dest) > 15) input(dest > tx ? "right" : "left");
        if (frames % 137 === 0 && (!live || (blind && floor === undefined))) input("down");
      } else if (id === "rayo") {
        const { x, y, t, tx, k, live, age, beam, boss, arrival, charges, bolts } = state;
        // Align the visible lens cursor, then explicitly fire. Steering never submits.
        if (live && !blind && age > 3.3 && state.tapped < 0) {
          if (state.focus === pick()) input();
          else input((state.focus + 1) % 3 === pick() ? "right" : "left");
        }
        if ((!live || blind) && beam !== (t >= arrival)) input("up");
        let dest =
          t >= arrival
            ? boss + Math.cos((t - arrival) * (k === 2 ? 1.24 : 0.75)) * (k === 2 ? 52 : 33)
            : 360 + 202 * Math.sin(t);
        if (bolts.some((b) => Math.hypot(b.x - x, b.y - y) < 105)) {
          if (charges && t >= arrival) input("down");
          else dest = x + (x > 365 ? -133 : 133);
        }
        if ((!live || blind) && Math.abs(dest - tx) > 14) input(dest > tx ? "right" : "left");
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
        if (charges && !dive && (!live || blind) && bugs.some((m) => m.d > 0.78)) input();
        if (live && !blind && wait > 1.28) {
          to = ports[pick()];
          if (state.target === to && state.tapped < 0 && Math.abs(diff(to)) < 0.15 && wait >= 3.7) input();
        }
        if (dive) to = spikes.findIndex((s) => !s);
        if (Math.abs(diff(to)) > 0.42) input(diff(to) > 0 ? "right" : "left");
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
        if (live && !blind && warn > 1.1) {
          dest = 48 + 52 * (marked[pick()] % 13);
          h = 842;
          if (Math.abs(dest - tx) <= 13) { input(); h = ty; }
        }
        if (Math.abs(dest - tx) > 13) input(dest > tx ? "right" : "left");
        if (Math.abs(h - ty) > 12) input(h > ty ? "down" : "up");
      } else if (id === "meteoros") {
        const { ship, rocks, angle, bolts, immune, warp, live, warm, crystals, clear, dead } = state;
        const wrap = (n, w) => n - w * Math.round(n / w);
        const delta = (a) => wrap(a - angle, Math.PI * 2);
        const distance = (r) => Math.hypot(wrap(r.x - ship.x, 720), wrap(r.y - ship.y, state.height));
        let aim = angle,
          best = Infinity;
        for (const r of rocks) {
          const d = distance(r),
            lead = d / 531;
          const a = Math.atan2(
            wrap(r.y - ship.y, state.height) + (r.vy - ship.vy) * lead,
            wrap(r.x - ship.x, 720) + (r.vx - ship.vx) * lead,
          );
          const cost = d - [19, 35, 57][r.size] + 28 * Math.abs(delta(a));
          if (cost < best) {
            best = cost;
            aim = a;
          }
        }
        if (!blind && live && warm < 1.6) {
          const p = crystals[pick()];
          aim = Math.atan2(p.y - ship.y, p.x - ship.x);
        }
        if (!clear && !dead && !state.finale) {
          if (!blind && live && warm < 1.6 && state.selected === pick() && state.chosen < 0) input();
          else if (
            immune < 0.3 &&
            warp &&
            (rocks.some((r) => distance(r) < [19, 35, 57][r.size] + 58) ||
              bolts.some((s) => s.hostile && distance(s) < 75))
          )
            input("down");
          else if (Math.abs(delta(aim)) > 0.065) input(delta(aim) > 0 ? "right" : "left");
        }
      } else if (id === "neon") {
        const { x, y, wells, gate, live, unlocked, targets, immune, t } = state;
        if (!blind && live) target = options.indexOf(c.cur);
        const dest = unlocked
          ? gate
          : state.relay
            ? state.relay
            : live && (!blind || floor !== undefined)
              ? wells[blind ? floor : pick()]
              : { x: 360 + 200 * Math.cos(t), y: 430 + 120 * Math.sin(t) };
        if (targets.some((f) => f.age > 0 && Math.hypot(f.x - x, f.y - y) < 105) && !immune) input();
        if (frames % 3 === 0) {
          if (Math.abs(x - dest.x) > 8) input(dest.x > x ? "right" : "left");
          if (Math.abs(y - dest.y) > 8) input(dest.y > y ? "down" : "up");
        }
      } else if (id === "escuadron") {
        const { ship, shots, units, railClock, railX, age, tx, ty, approach, boss, correction } = state;
        let x = boss
            ? 360 + Math.sin((age + 0.39) * (0.95 + level * 0.018)) * 203
            : units.reduce((a, u) => (Math.abs(u.x - ship.x) < Math.abs(a - ship.x) ? u.x : a), 1100),
          y = 790;
        const hazard = shots.find((s) => s.enemy && s.y > ship.y - 160 && s.y < ship.y && Math.abs(s.x - ship.x) < 65);
        if (hazard) x = ship.x + (ship.x > 360 ? -130 : 130);
        if (railClock < 1.6 && railX && Math.abs(x - railX) < 85) x = railX + (railX > 360 ? -115 : 115);
        if (state.target >= 0 && correction <= 0 && approach > 1.5) {
          // Keep the between-lane drift probe and also commit each fixed station.
          const station = blind ? floor : (pick() + state.shift) % choices;
          x = station === undefined ? 240 : 120 + 240 * station;
          y = 701;
          if (station !== undefined && state.targetLane < 0 && approach >= 4 && Math.abs(tx - x) < 22) input();
        }
        if (Math.abs(x - tx) > 15) input(x > tx ? "right" : "left");
        if (Math.abs(y - ty) > 15) input(y > ty ? "down" : "up");
        if (state.target < 0 && state.focus >= 4 && hazard) input();
      } else if (id === "frases") {
        const { age, words, tiles, cursor, filled, wait, cooling } = state;
        if (wait <= 0 && cooling <= 0 && frames % 4 === 0) {
          if (age >= 4) {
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
          const k = live >= 0 ? live : blind ? (lane === 2 ? paid.findLastIndex((x) => !x) : paid.findIndex((x) => !x)) : wrong ? (request + 1) % route.length : request;
          if (k >= 0) {
            const j = route[k][live < 0 ? 0 : paths[k].length];
            // The long street runs down the screen when the phone turns.
            const across = cursor % size !== j % size;
            const vertical = state.turned ? across : !across;
            const forward = across ? cursor % size < j % size : cursor < j;
            input(cursor === j ? null : vertical ? (forward ? "down" : "up") : (forward ? "right" : "left"));
          }
        }
      } else if (id === "crucigrama") {
        const { tiles, trace, need, cursor, next, wait } = state;
        if (!wait && next <= 0 && frames % 3 === 0) {
          const open = tiles.map((q, i) => ({ ...q, i })).filter((q) => !q.on);
          const right = open.find((q) => q.k === need[trace.length]);
          const pickTile = blind ? open[0] : wrong ? (open.find((q) => q.k !== need[trace.length]) ?? open[0]) : right;
          if (pickTile && pickTile.hot <= 0) {
            const d = pickTile.i === cursor ? null : "right";
            if (controller) d ? dir(d) : button(0);
            else d ? scene.dir(d) : scene.act();
            actions++;
          }
        }
      } else if (id === "adivina") {
        const { dials, cursor, slot, next, wait } = state;
        if (!wait && next <= 0 && frames % 3 === 0) {
          const send = (d) => {
            if (controller) d ? dir(d) : button(0);
            else d ? scene.dir(d) : scene.act();
            actions++;
          };
          const i = blind || wrong ? -1 : dials.findIndex((d) => !d.fixed && (d.at !== d.want || d.spin));
          if (i < 0) send();
          else if (i !== cursor) send("right");
          else if (!slot || !dials[i].spin || dials[i].at === dials[i].want) send("down");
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
              index % state.cols !== cursor % state.cols
                ? index % state.cols > cursor % state.cols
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
          // Choose the painted lane and confirm the descent with the
          // visible action button. Blind climbers camp each lane in turn.
          const dest = state.landing(state.kit && !blind ? (pick() + state.offset) % choices : lane);
          if (state.kit && !state.committed && state.age >= 4 && Math.abs(dest - state.aim) <= 22.5) input();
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
            turn = (blind ? 1 : (pick() + state.shift) % 3) - state.rail;
            if (!turn && state.age < 4) turn = null;
          } else {
            const shot = state.plan();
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
            const aim = blind ? lane : (pick() + state.railShift) % choices;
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
        if (!gate && foe && state.inv < 0.25 && document.getElementById("pal-power")?.matches(":enabled")) {
          if (controller) button(4);
          else document.getElementById("pal-power").click();
        }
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
        if (controller) engine.pollPad(stepSeconds);
        actions++;
      } else if (id === "zona") {
        const { plane, dest, signal, relays, drift, guard, scroll, cycle } = state;
        // Move to the tower showing the chosen engine item, even after a layout shuffle.
        const tower = signal && relays[blind ? lane : signal.options.indexOf(options[pick()])];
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
          const lane = blind ? 0 : (pick() + state.shift) % 3 - 1;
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
          // Like Neón, an exhausted shelter can move a new delivery before
          // the first frame. Follow the actual positions only in sighted play.
          if (!blind) target = options.indexOf(c.cur);
          // Keep firing and weaving between the depots when ignoring calls.
          const aim = blind
            ? floor === undefined ? 245 + 24 * Math.sin(frames / 23) : 133 + 227 * floor
            : 133 + 227 * pick();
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
        c.tick(stepSeconds);
        scene.update(stepSeconds); engine.dpadHeld.seen(); engine.keys.seen();
        c.fx.update(stepSeconds);
        if (window.family?.step(c)) return { left: true, progress: c.progress, goal: c.goal, seconds: Math.round(frames * stepSeconds) };
      }
    }
    if (c.def.action && (!window.family || window.family.voiceFrame)) {
      for (let i=1; i<schedule.length; i++) {
        const gap = schedule[i]-hitTimes[i-1];
        if (!(gap >= 14.99)) throw Error("Interrupted play "+id+" "+level+" after answer "+i+" at "+gap+"s");
      }
    }
    if (window.family) return { win: c.endWin === true, ended: c.over, progress: c.progress, goal: c.goal, right: c.correct, wrong: c.wrong, rounds, seconds: Math.round(frames * stepSeconds), ...(!c.over && { state: JSON.stringify(debug()).slice(0, 900) }) };
    if (id === "invasores" && blind && floor === undefined) {
      if (speech.length < 2 || speech.some((s, i) => i && Math.abs(s.time - speech[i - 1].time - 6) > 0.05))
        throw Error("Expected unanswered reminders every six seconds");
    }
    if (lesson) {
      if (!c.pack || c.pack.outside.length || c.pack.words.some(w=>!c.pack.asked.has(w.es))) throw Error("Word list not covered");
      if (attempted.size !== c.practiced.size) throw Error("Mismatch between result cards and attempted words");
      for (const [es, [right, wrong]] of attempted) {
        const word = c.practiced.get(es);
        if (word?.right !== right || word.wrong !== wrong) throw Error("Incorrect result history: " + es);
      }
    }
    if (c.def.action && c.endWin) {
      if (rounds !== c.correct+c.wrong || c.correct !== c.goal)
        throw Error("Extra or missing question "+JSON.stringify([id,level,rounds,c.correct,c.wrong,c.goal]));
      if (id === "aviones" && (c.goal !== 8 || calls.length !== rounds))
        throw Error("Pacific call count "+JSON.stringify([rounds,calls]));
    }
    const win = c.endWin === true;
    const pass = test === "recover"
      ? win && c.over && c.progress === c.goal && c.wrong === 1 && penalties === 1
      : controller
      ? actions > 0 && win && c.over && c.progress >= c.goal && c.wrong === 0
      : blind
        ? !win && rounds > 0 && frames > 0 && (!sameSocket || (c.correct <= 2 + fixed && penalties > 0))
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
      ...(lesson && {shown:[...shown],schedule,hitTimes,calls}),
      bonus: +playTime.toFixed(2), windows,
      longestPlay: +longestPlay.toFixed(2),
      qpm: +(60 * rounds / (c.t)).toFixed(2),
      evidence,
      seconds: Math.round(realtime ? c.t : frames * stepSeconds),
      ...(!pass && { state: debug() }),
    };
  } finally {
    engine.dpadHeld.clear();
    pad.axes = [0, 0];
    for (const b of pad.buttons) b.pressed = false;
    engine.pollPad(stepSeconds);
    proto.round = round;
  }
}

module.exports = { play, roster };
if (require.main === module)
  (async () => {
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({
        // VIEW=p upright, VIEW=l sideways: the owner's real phone inside the Claude app (393x750, 741x323)
        viewport: { p: { width: 393, height: 750 }, l: { width: 741, height: 323 } }[process.env.VIEW] || { width: 430, height: 900 },
      });
      const errors = [];
      page.on("pageerror", (err) => errors.push(err.message));
      // ART=<file>: every painting this game really asked for (compare with src/quest/data/gameart.json: what is not listed there comes late on a slow line and is missing without signal)
      if (process.env.ART) page.on("request", (r) => { const m = /\/hero\/((?:art|cast|bg|road|pose|items)\/[^?]+)\.webp/.exec(r.url()); if (m) require("node:fs").appendFileSync(process.env.ART, m[1] + "\n"); });
      await page.goto(process.env.QUEST_URL || "http://127.0.0.1:8123/");
      await page.waitForFunction(() => window.__quest);
      // GENDER=girl plays as the girl, ARMOR=1 with the full armor
      await page.evaluate(([g, armor]) => {
        const q = window.__quest;
        if (q.games.length !== 55 || new Set(q.games).size !== 55) throw Error("Roster mismatch");
        Object.assign(q.save(), { gender: g || "boy", stage: 2, muted: true }, armor ? { gear: Object.fromEntries(["belt", "shoes", "breastplate", "shield", "helmet", "sword"].map((k) => [k, 8])) } : {});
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
      }, [process.env.GENDER, !!process.env.ARMOR]);
      const cases = [];
      for (const id of games) {
        for (let level = 1; level <= 10; level++) {
          cases.push({ id, level, test: "A", pack: "normal" });
          if (id === "comecocos" && level === 9) {
            // 1222 stranded the route helper twice at the same junction.
            const routes = process.env.MAZE_ROUTES === "all"
              ? Array.from({length:81},(_,i)=>i.toString(3).padStart(4,"0")) : ["1222"];
            for (const mazeRoute of routes) cases.push({ id, level, test:"A", pack:"normal", mazeRoute });
          }
          // Full release sweep also exercises stress, blind, wrong and gamepad play between milestones.
          if (process.env.LEVELS === "1-10" || [1, 5, 10].includes(level)) {
            for (const pack of ["long", "short", "text"]) cases.push({ id, level, test: "B", pack });
            // Keep the existing blind probes and camp each thermal or winch floor.
            if (id === "justa" || id === "invasores" || id === "neon" || id === "campanas" || id === "escuadron")
              for (const floor of [0, 1, 2]) cases.push({ id, level, test: "C", pack: "normal", floor });
            if (id === "neon" || id === "invasores") for (const floor of [0, 1, 2])
              cases.push({ id, level, test: "C", pack: "normal", floor, sameSocket: true });
            if (id === "laberinto") for (const floor of [1, 2]) cases.push({ id, level, test: "C", pack: "normal", floor });
            if (id === "selva") for (const floor of [1, 2]) cases.push({ id, level, test: "C", pack: "normal", floor });
            if (id === "barriles")
              for (const floor of [1, 2, 3, 4]) cases.push({ id, level, test: "C", pack: "normal", floor });
            if (id === "conecta") cases.push({ id, level, test: "C", pack: "normal", lane: 2 });
            if (id === "zona" || id === "carrera" || id === "escalada" || id === "bloques" || id === "columnas" || id === "pildoras" || id === "gemas")
              for (const lane of [0, 2]) cases.push({ id, level, test: "C", pack: "normal", lane });
            for (const test of ["C", "D", "E"]) cases.push({ id, level, test, pack: "normal" });
          }
        }
      }
      // CASE='{"id":"barriles","level":2,"test":"C","pack":"normal"}' TIMES=60 : one case many times, to tell luck from a fault
      if (process.env.CASE) cases.splice(0, cases.length, ...Array(+process.env.TIMES || 1).fill(JSON.parse(process.env.CASE)));
      for (const spec of cases) {
        const result = await page.evaluate(play, spec);
        // A guesser wins about 1 game in 1,000 by luck (3 hearts, one back after 3 in a row). One win is played
        // again 40 times: two or more wins there are a fault of the game, not luck. The first win stays in the log.
        if (spec.test === "C" && !result.pass && result.win && !process.env.CASE) {
          let wins = 0;
          for (let i = 0; i < 40; i++) wins += (await page.evaluate(play, spec)).win ? 1 : 0;
          result.luckyWin = true; result.winsIn40More = wins;
          if (wins < 2) result.pass = true;
        }
        // Hunters may catch even a player who answers everything rightly: Comecocos, level 8, about 1 game in 120 (30 Dec 2026). Such a loss, without one wrong answer, is played
        // again 40 times: 3 or more losses there are a fault of the game, not bad luck. The first loss stays in the log.
        if ("ABE".includes(spec.test) && !result.pass && result.ended && !result.win && result.wrong === 0 && !process.env.CASE) {
          let losses = 0;
          for (let i = 0; i < 40; i++) losses += (await page.evaluate(play, spec)).win ? 0 : 1;
          result.unluckyLoss = true; result.lossesIn40More = losses;
          if (losses < 3) result.pass = true;
        }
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
