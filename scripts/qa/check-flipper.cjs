// Touch inputs on an isolated page. No scene.solve or session writes during play.
const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
async function scenario({ level, mode }) {
  const q = window.__quest,
    e = q.engine,
    canvas = e.canvas,
    g = e.g;
  q.closeAll();
  Object.assign(q.save(), { gender: "boy", stage: 2 });
  q.play("flipper", undefined, undefined, level);
  const c = q.session(),
    s = c.scene,
    d = () => s.dbg(),
    shots = {},
    heard = [],
    say = c.say.bind(c),
    round = c.round.bind(c),
    calls = [];
  c.round = (...args) => {
    const r = round(...args);
    calls.push(r.target.es);
    return r;
  };
  c.say = (t) => {
    heard.push(t);
    say(t);
  };
  const check = (b, msg) => {
    if (!b)
      throw Error(level + " " + mode + " " + msg + " " + JSON.stringify(d()));
  };
  g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
  s.draw(g);
  await new Promise((r) =>
    requestAnimationFrame(() => requestAnimationFrame(r)),
  );
  for (
    let t = 0;
    t < 60 &&
    document.elementFromPoint(innerWidth / 2, innerHeight / 2) !== canvas;
    t++
  )
    await new Promise((r) => requestAnimationFrame(r));
  canvas.setPointerCapture = () => {};
  function snap(id) {
    if (![1, 6, 10].includes(level) || shots[id]) return;
    g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
    s.draw(g);
    shots[id] = canvas.toDataURL("image/jpeg", 0.87).split(",")[1];
  }
  function tick(frames) {
    for (let f = 0; f < frames && !c.over; f++) {
      c.tick(1 / 60);
      s.update(1 / 60);
      c.fx.update(1 / 60);
    }
  }
  function until(fn, k = 7200) {
    for (let i = 0; i < k; i += 3) {
      if (fn()) return;
      tick(3);
    }
    check(fn(), "timeout");
  }
  function fire(type, x, y, id = 1) {
    const box = canvas.getBoundingClientRect();
    const clientX = box.x + (x * box.width) / 720,
      clientY = box.y + (y * box.height) / 1000;
    check(
      document.elementFromPoint(clientX, clientY) === canvas,
      "obstructed " +
        x +
        "," +
        y +
        " by " +
        document.elementFromPoint(clientX, clientY)?.outerHTML.slice(0, 80),
    );
    canvas.dispatchEvent(
      new PointerEvent("pointer" + type, {
        clientX,
        clientY,
        pointerId: id,
        pointerType: "touch",
        buttons: type === "up" ? 0 : 1,
        bubbles: true,
        cancelable: true,
      }),
    );
  }
  function tap(x, y) {
    fire("down", x, y);
    fire("up", x, y);
  }

  tick(9);
  snap("start");
  tap(360,926);tick(2);check(!d().parked&&d().launches===1,"launch")
  if(mode==="left"||mode==="right"){tap(mode==="left"?107:610,932);tick(6);check(d().bats[mode==="left"?0:1].angle<0,"flip")}
  if(mode==="nudge"){until(()=>!d().rail);tap(360,930);tick(2);check(d().shake>0,"nudge")}
  if(mode==="grab"){until(()=>!d().rail&&d().b.y>596&&!d().delay,1600);tap(555,818);tick(1);check(!d().magnet,"grab")}
  if (mode === "two-finger") {
    fire("down", 107, 932, 3);
    fire("down", 610, 932, 7);
    tick(20);
    check(d().bats.every(bat => bat.hold && bat.angle < 0), "both bats held");
    fire("up", 107, 932, 3);
    tick(9);
    check(!d().bats[0].hold && d().bats[1].hold, "left release only");
    fire("cancel", 610, 932, 7);
    tick(9);
    check(d().bats.every(bat => !bat.hold), "right cancelled");
  }
  if (mode === "miss" || mode === "claim") {
    const expected = d().call.target.id;
    let ready = false;
    for (let frame = 0; frame < 4800 && !c.over; frame += 4) {
      const state = d(), ball = state.b;
      if (state.charge > 0 && !state.delay && state.call?.target.id === expected &&
          Boolean(state.call.options[state.lit]?.id === expected) === (mode === "claim")) {
        tap(360, 931);
        ready = true;
        snap("contact");
        break;
      }
      if (state.parked || (!state.rail && !state.delay && ball.vy > 0 && ball.y > 690 && ball.y < 840)) {
        tap(ball.x < 360 ? 112 : 610, 929);
      } else if (state.magnet && ball.y > 610 && ball.y < 800 && !state.delay && !state.rail) {
        tap(555, 818);
      }
      tick(4);
    }
    check(ready, "a real bumper can light");
    if (mode === "miss") {
      check(c.progress === 0 && c.wrong === 1 && c.lives === 2 && d().favorLamp < 0, "miss has one penalty");
      until(() => d().call?.target.id === expected, 520);
    } else {
      check(c.progress === 1 && !c.wrong && d().favorLamp >= 0, "correct bumper arms physical favor");
    }
  }
  snap("result");
  return {
    shots,
    heard,
    calls,
    progress: c.progress,
    wrong: c.wrong,
    lives: c.lives,
  };
}
(async () => {
  for (const lib of [chromium, webkit]) {
    const b = await lib.launch();
    try {
      const p = await b.newPage({
          viewport: process.env.WIDE ? { width: 844, height: 390 } : { width: 390, height: 844 },
          isMobile: true,
          hasTouch: true,
        }),
        errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto("http://127.0.0.1:8123/");
      await p.waitForFunction(() => window.__quest);
      await p.evaluate(() => {
        __quest.closeAll();
        cancelAnimationFrame(__quest.engine.raf);
        Object.assign(__quest.save(), { stage: 2, gender: "boy" });
      });
      for (const mode of (
        process.env.MODES || "left,right,launch,nudge,grab,two-finger"
      ).split(",")) {
        for (let level = 1; level <= 10; level++) {
          const { shots, ...result } = await p.evaluate(scenario, {
            level,
            mode,
          });
          if (process.env.SHOTS)
            for (const [id, data] of Object.entries(shots)) {
              fs.mkdirSync(process.env.SHOTS, { recursive: true });
              fs.writeFileSync(
                process.env.SHOTS +
                  "/" +
                  [lib.name(), mode, level, id].join("-") +
                  ".jpg",
                Buffer.from(data, "base64"),
              );
            }
          assert.deepEqual(errors, []);
          console.log(
            JSON.stringify({ browser: lib.name(), level, mode, ...result }),
          );
        }
      }
    } finally {
      await b.close();
    }
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
