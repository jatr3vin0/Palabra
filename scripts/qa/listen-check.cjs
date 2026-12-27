// Replay a first encounter on a 60 Hz clock. Never call solve or read scene state.
// Check idle survival and taps at the positions actually painted on screen.
const { play } = require("./game-contract.cjs");
const { chromium, devices } = require("playwright");
async function probe({ id, level, late, arrival, pulse, drag=false, recover=false }) {
  const q = __quest,
    engine = q.engine;
  if (!arrival) {
    q.closeAll();
    q.save().gender = "boy";
    q.unlockAll();
  }
  const answers = [],
    marks = new Map();
  let target,
    round,
    damage = 0,
    start = -1;
  let session = engine.session;
  Object.defineProperty(engine, "session", {
    configurable: true,
    get: () => session,
    set(s) {
      session = s;
      if (!s) return;
      const { round: ask, item, answer, hurt } = s;
      s.round = function (...args) {
        round = ask.apply(s, args);
        target = round.target;
        marks.clear();
        return round;
      };
      s.item = function (g, w, m, x, y, ...args) {
        item.call(s, g, w, m, x, y, ...args);
        if (!g.canvas.isConnected || !round) return;
        if (arrival && w.id === arrival) target = w;
        if (!arrival && !round.options.includes(w)) return;
        const t = g.getTransform();
        const box = g.canvas.getBoundingClientRect();
        marks.set(w, engine.toL({
          clientX: box.left + (t.a*x+t.c*y+t.e)*box.width/g.canvas.width,
          clientY: box.top + (t.b*x+t.d*y+t.f)*box.height/g.canvas.height,
        }));
      };
      s.answer = function (ok, ...args) {
        answers.push(ok);
        answer.call(s, ok, ...args);
      };
      s.hurt = function (...args) {
        if (start >= 0) {
          damage++;
          if (!tap) waitingDamage++;
        }
        hurt.apply(s, args);
      };
    },
  });
  if (arrival) {
    engine.session = session;
    round = { options: [] };
  } else if (id === "aventura") q.pickLevel(Math.floor((level - 1) / 4), (level - 1) % 4);
  else q.play(id, undefined, undefined, level);
  // Remove the launch observer before any later session. In particular a
  // previous arrival must never rewrite the engine's target on a new board.
  Object.defineProperty(engine, "session", { configurable: true, writable: true, value: session });
  const s = q.session(),
    scene = s.scene,
    g = engine.g;
  const draw = () => {
    marks.clear();
    g.setTransform(engine.scale * engine.dpr, 0, 0, engine.scale * engine.dpr, 0, 0);
    scene.draw(g);
  };
  draw();
  let waitingDamage = 0,
    seen = 0,
    tap = false,
    life = s.lives,
    eligible = false;
  const board = [
    "parejas",
    "conecta",
    "simon",
    "bandejas",
    "frases",
    "deletrea",
    "ahorcado",
    "adivina",
    "crucigrama",
  ].includes(id);
  for (let frame = 0; frame < 60 * 35 && !s.over; frame++) {
    s.tick(1 / 60);
    scene.update(1 / 60); engine.dpadHeld.seen();
    s.fx.update(1 / 60);
    if (frame % 6 === 0) {
      draw();
      const pos = recover ? Array.from(marks.entries()).find(([w])=>w!==target)?.[1] : marks.get(target);
      if (
        start < 0 &&
        ((board && frame >= 240) ||
          (pos && marks.size >= 3 && pos.y > 140 && pos.y < 985 && (id !== "simon" || frame >= 240)))
      ) {
        start = frame;
        life = s.lives;
      }
      if (start >= 0 && !tap) {
        seen++;
        if (answers.length || s.lives < life) break;
          if (pulse && id==="tuberias" && frame===start) scene.down({x:360,y:326});
        if (frame - start >= (late ? 720 : 6)) {
          if (board) break;
          eligible = true;
          if (pos) {
            if (drag) {
              // Slide from below the cards, cancel once as on rotation,
              // then release on the painted target. No fresh down on it.
              for (const cancel of [true, false]) {
                const origin = { x: 360, y: 740 };
                engine.ptr = { ...origin, down: true };
                scene.down(origin);
                scene.move(pos);
                engine.ptr.down = false;
                if (cancel) {
                  scene.cancel(pos);
                  if (answers.length) throw Error("Cancelled drag submitted an answer");
                } else scene.up(pos);
              }
            } else {
              scene.down?.(pos);
              scene.up?.(pos);
            }
            // A defensive pulse during a beam approach must preserve the chosen lens.
            if (pulse && id==="rayo") scene.dir("down");
            tap = true;
          }
        }
      }
      if (id === "calle" && tap && (frame - start) % 120 === 0 && pos) {
        scene.down(pos);
        scene.up(pos);
      }
      if (answers.length || (frame - start >= (late ? 1920 : 1200) && start >= 0)) break;
      if (frame === 300 && start < 0) {
        if (id === "buscaminas" || id === "serpiente" || id === "vuelo" || id === "ladrillos") scene.act?.();
        if (id === "escalada" || id === "aventura") scene.dir?.("right");
      }
    }
  }
  if (recover) {
    // After choosing a distractor the player may put the phone down to
    // study the correction. Movement must not inflict a second penalty.
    const remaining=s.lives;
    for(let frame=0;frame<300 && !s.over;frame++){
      s.tick(1/60);scene.update(1/60);engine.dpadHeld.seen();s.fx.update(1/60);
    }
    return {id,level,recover,answers,damage,pass:tap && answers.length===1 && answers[0]===false && damage===0 && remaining===s.lives};
  }
  const covered = start >= 0;
  const pass =
    covered && !waitingDamage && (id !== "bombas" || !damage) && !answers.includes(false) && (board ? s.lives >= life : tap && answers.includes(true));
  return { id, level, late, pulse, drag, seen, tap, eligible, answers, damage, waitingDamage, hp: s.lives - life, pass };
}
(async () => {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({ ...devices["iPhone 14 Pro"], deviceScaleFactor: 1 });
    await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8123/");
    await p.waitForFunction(() => !!window.__quest, null, { polling: 100, timeout: 45000 });
    const ids = process.argv.length > 2 ? process.argv.slice(2) : await p.evaluate(() => __quest.games);
    for (const id of ids)
      for (const level of (process.env.LEVELS || "1").split(",").map(Number))
        for (const late of [true, false])
        for (const drag of (["rayo", "escalada"].includes(id) ? [false, true] : [false])) {
          let arrival;
          if (["escalada", "vuelo", "aventura", "defensor"].includes(id)) {
            await p.evaluate(() => {
              const q = __quest;
              q.closeAll();
              q.save().gender = "boy";
              q.play("carriles");
              q.unlockAll();
              window.packs = { normal: q.session().pool().slice(0, 100) };
            });
            const route = await p.evaluate(play, { id, level, test: "approach", pack: "normal" });
            if (!route?.target) throw Error("No initial call for " + id);
            arrival = route.target;
          }
          if(id==="serpiente" && late){
            const result=await p.evaluate(probe,{id,level,late:false,recover:true});
            console.log(JSON.stringify(result));
            if(!result.pass)process.exitCode=1;
          }
          for (const pulse of id === "rayo" || id === "tuberias" ? [false, true] : [false]) {
            const result = await p.evaluate(probe, { id, level, late, arrival, pulse, drag });
            console.log(JSON.stringify(result));
            if (!result.pass) process.exitCode = 1;
          }
        }
  } finally {
    await browser.close();
  }
})();
