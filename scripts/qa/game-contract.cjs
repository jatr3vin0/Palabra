// Run against a fresh static build. QUEST_URL defaults to the local QA server.
// Each case uses a real Session and real engine scoring. Only the frame clock
// and the controller hardware are simulated.
const { chromium } = require("playwright");
const games = ["carriles", "invasores", "simon"];

function play({ id, level, test, pack }) {
  const q = window.__quest;
  const engine = q.engine;
  const pad = { connected: true, axes: [0, 0], buttons: Array.from({length: 16}, () => ({pressed: false})) };
  const controller = test === "E";
  Object.defineProperty(navigator, "getGamepads", { configurable: true, value: () => controller ? [pad] : [] });
  function button(index) {
    pad.buttons[index].pressed = true;
    engine.pollPad(1/60);
    pad.buttons[index].pressed = false;
    engine.pollPad(1/60);
  }
  const dir = d => button({up:12, down:13, left:14, right:15}[d]);
  const pool = window.packs[pack];
  const proto = Object.getPrototypeOf(q.session());
  const round = proto.round;
  let target, choices = 0, rounds = 0;
  proto.round = function(...args) {
    const r = round.apply(this, args);
    if (this.curStage === 0 || r.options.length < 3 || !pool.includes(r.target)) throw Error("Invalid learned fixture or options");
    target = r.options.indexOf(r.target);
    choices = r.options.length;
    rounds++;
    return r;
  };
  try {
    q.play(id, pool, undefined, level);
    const c = q.session(), scene = c.scene;
    if (c.level !== level || c.def.id !== id || c.goal < 8) throw Error("Incorrect launch");
    const debug = () => scene.dbg();
    const draw = () => scene.draw(engine.g);
    draw();
    if (controller) {
      const before = JSON.stringify(debug());
      scene.update(0.25);
      if (before !== JSON.stringify(debug())) throw Error("Controller ready state missing");
      button(9);
      scene.update(0.05);
      if (before === JSON.stringify(debug())) throw Error("Start ignored");
    }
    let penalties = 0, actions = 0, frames = 0;
    const answer = c.answer;
    c.answer = function(...args) {
      const hp = this.lives + this.shield + this.revive;
      answer.apply(this, args);
      if (!args[0]) {
        if (hp <= this.lives + this.shield + this.revive) throw Error("Unpenalized wrong word");
        penalties++;
      }
    };
    const blind = test === "C", wrong = test === "D";
    const pick = () => wrong ? (target + 1) % choices : target;
    for (; frames < 60 * 300 && !c.over; frames++) {
      const state = debug();
      if (frames % 120 === 0) draw();
      if (id === "carriles") {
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
            scene.down({x: aim, y: 900});
            scene.up();
          }
          actions++;
        } else if (controller) button(0);
        else scene.solve();
      } else if (state.phase === "echo") {
        const pos = state.reverse ? state.seq.length - state.index - 1 : state.index;
        const solo = pos === state.solo;
        if (!solo || !blind) {
          const padIndex = solo ? pick() : state.seq[pos];
          const d = ["up", "left", "right", "down"][padIndex];
          if (controller) dir(d);
          else scene.dir(d);
          actions++;
        }
      }
      c.tick(1/60);
      scene.update(1/60);
      c.fx.update(1/60);
      if (controller && c.progress > 0 && (id !== "invasores" || debug().shots > 0)) break;
    }
    const win = c.endWin === true;
    const pass = controller ? actions > 0 && c.progress > 0 && c.wrong === 0 :
      blind ? !win && rounds > 0 && frames > 0 :
      wrong ? !win && c.over && penalties > 0 && c.progress === 0 :
      win && c.over && c.progress >= c.goal && c.progress === c.correct && c.wrong === 0;
    return {pass, win, ended:c.over, progress:c.progress, goal:c.goal, wrong:c.wrong, penalties, rounds,
      seconds:Math.round(frames/60), ...(!pass && {state:debug()})};
  } finally {
    proto.round = round;
  }
}

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: {width: 430, height: 900} });
    const errors = [];
    page.on("pageerror", err => errors.push(err.message));
    await page.goto(process.env.QUEST_URL || "http://127.0.0.1:8123/");
    await page.waitForFunction(() => window.__quest);
    await page.evaluate(() => {
      const q = window.__quest;
      if (q.games.length !== 55 || new Set(q.games).size !== 55) throw Error("Roster mismatch");
      Object.assign(q.save(), {gender:"boy", stage:2, muted:true});
      q.closeAll();
      q.play("carriles");
      cancelAnimationFrame(q.engine.raf);
      q.unlockAll();
      const bank = q.session().pool();
      const letters = w => Array.from(w.es.replace(/[^\p{L}]/gu,"")).length;
      window.packs = {
        normal: bank.slice(0, 100),
        long: bank.filter(w => letters(w) >= 16 && w.es.length <= 22).slice(0, 25),
        short: bank.filter(w => letters(w) <= 2).slice(0, 25),
        text: bank.filter(w => !w.emoji).slice(0, 25),
      };
      for (const pool of Object.values(window.packs)) if (pool.length < 5) throw Error("Undersized fixture");
    });
    const cases = [];
    for (const id of games) {
      for (let level = 1; level <= 10; level++) {
        cases.push({id, level, test:"A", pack:"normal"});
        if ([1,5,10].includes(level)) {
          for (const pack of ["long","short","text"]) cases.push({id, level, test:"B", pack});
          for (const test of ["C","D","E"]) cases.push({id, level, test, pack:"normal"});
        }
      }
    }
    for (const spec of cases) {
      const result = await page.evaluate(play, spec);
      console.log(JSON.stringify({...spec, ...result}));
      if (!result.pass) process.exitCode = 1;
    }
    if (errors.length) throw Error(errors.join("\n"));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
