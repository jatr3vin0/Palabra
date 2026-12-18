// Touch inputs on an isolated page. No scene.solve or session writes during racing.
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
  // Each scenario starts with an isolated racing record.
  localStorage.removeItem("pal.carrera.garage.1");
  q.play("carrera", undefined, undefined, level);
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
  let framesElapsed = 0;
  const merges = [],
    clearedBeforeMerge = new Set(),
    directions = [];
  c.say = (t) => {
    if (t === "Izquierda" || t === "Derecha")
      directions.push({ split: d().split, frame: framesElapsed, word: t });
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
  const box = canvas.getBoundingClientRect();
  canvas.setPointerCapture = () => {};
  function snap(id) {
    if (![1, 6, 10].includes(level) || shots[id]) return;
    g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
    s.draw(g);
    shots[id] = canvas.toDataURL("image/jpeg", 0.87).split(",")[1];
  }
  function tick(frames) {
    for (let f = 0; f < frames && !c.over; f++) {
      framesElapsed++;
      c.tick(1 / 60);
      s.update(1 / 60);
      c.fx.update(1 / 60);
      if (mode === "run") {
        const a = d();
        // A festival can sweep a signaling car away before it moves.
        if (a.traffic.some((t) => t.kind === 2 && t.cleared && t.x === t.start))
          clearedBeforeMerge.add(a.split);
        const v = a.traffic.find(
          (t) => t.kind === 2 && t.signal && t.x !== t.start,
        );
        if (v && merges.at(-1)?.split !== a.split) {
          const word = v.to < v.start ? "Izquierda" : "Derecha";
          const cue = directions.find(
            (t) => t.split === a.split && t.word === word,
          );
          merges.push({
            split: a.split,
            word,
            lead: cue ? framesElapsed - cue.frame : -1,
          });
          snap("merge" + a.split);
        }
      }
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
  const lane = (i) => 154 + 206 * i;
  if (mode === "garage") {
    tap(360, 923);
    check(d().garageOpen, "showroom");
    const t = d().countdown;
    tap(513, 536);
    tick(10);
    check(!d().garage.model && d().countdown === t, "no locked vehicle");
    tap(115, 700);
    check(!d().garage.parts && !d().garage.credit, "no credit");
    snap("garage");
    tap(360, 890);
    check(!d().garageOpen, "return");
  } else if (mode === "sweep") {
    fire("down", 95, 738);
    fire("move", 631, 740);
    check(d().aim > 550, "drag");
    fire("up", 631, 740);
    until(() => d().p > 255);
    snap("traffic");
    const btn = document.querySelector("#pal-power");
    btn.click();
    check(d().boost > 0 && d().traffic.every((v) => v.cleared), "clear road");
  } else {
    let wrong = false,
      dropped = false,
      phase = -1;
    const features = new Set();
    until(() => d().countdown <= 0);
    for (let frame = 0; frame < 12000 && !c.over && !d().ended; frame += 5) {
      const a = d(),
        p = a.p;
      let dest = 360;
      if (a.final) {
        if (p > 445 && mode === "bridge" && !dropped) dest = 620;
        else dest = 360;
        if (p > 310 && p < 570) snap("sprint");
        if (a.air > 0) snap("jump");
        if (a.fall > 0) {
          dropped = true;
          snap("drop");
          check(!c.wrong && c.goal === c.progress, "physical miss");
        }
      } else if (p >= 783) {
        let i = a.words.indexOf(a.target);
        if (mode === "retry" && !wrong) {
          i = (i + 1) % a.words.length;
        }
        dest = lane(i);
        if (p > 954) snap("words");
      } else if (a.bridge) dest = lane(a.rampLane);
      else if (a.section === 1 || a.section === 5) dest = 567;
      else {
        const o = a.traffic
          .filter((v) => !v.passed && !v.cleared)
          .sort((a, b) => a.dy - b.dy)[0];
        if (o)
          dest =
            o.kind === 5 ? (o.x === 154 ? 566 : 154) : o.x < 360 ? 566 : 154;
        else if (a.section === 3) dest = a.traffic[0].x === 154 ? 566 : 154;
      }
      if (a.nitro === 1 && p < 100) tap(360, 909);
      if (a.p > 330 && a.p < 470) {
        features.add(a.section);
        if (a.section === 1) snap("fork");
        if (a.section === 3) snap("bus");
        if (a.section === 4) snap("freight");
      }
      if (a.split !== phase) phase = a.split;
      tap(dest, 727);
      tick(5);
      if (c.wrong && !wrong) {
        wrong = true;
        check(
          mode === "retry" &&
            c.wrong === 1 &&
            c.progress === 0 &&
            c.lives === 2 &&
            d().target === a.target,
          "retained",
        );
        snap("wrong");
      }
      if (mode === "retry" && c.progress) break;
      if (mode === "bridge" && dropped && d().fall <= 0) {
        check(d().p < 60 && d().final, "rollback");
        break;
      }
    }
    if (mode === "run") {
      snap("finish");
      check(
        d().cleanPasses > 0 && d().cleanPasses <= merges.length,
        "clean pass reward",
      );
      const count =
        1 +
        Array.from({ length: c.goal }, (_, i) => (i + level - 1) % 8).filter(
          (s) => s === 1 || s === 5,
        ).length;
      check(
        merges.length + clearedBeforeMerge.size === count &&
          merges.every((m) => m.lead >= 60),
        "early indicators " + JSON.stringify(merges),
      );
      check(
        c.progress === c.goal &&
          !c.wrong &&
          d().won &&
          d().garage.wins === 1 &&
          features.size === 8,
        "race",
      );
      const s = JSON.parse(localStorage.getItem("pal.carrera.garage.1"));
      check(s.wins === 1 && s.credit >= 20, "record");
      check(calls.length === c.goal, "one word per sector");
      const end = heard
        .slice(heard.lastIndexOf("¡Inundación!"))
        .filter((w) => ["Cinco", "Cuatro", "Tres", "Dos", "Uno"].includes(w));
      check(
        end.join() === "Cinco,Cuatro,Tres,Dos,Uno",
        "spoken countdown " + end,
      );
    }
    if (mode === "retry") check(c.wrong === 1 && c.progress === 1, "retry");
    if (mode === "bridge") check(dropped, "bridge");
  }
  return {
    shots,
    merges,
    clearedBeforeMerge: [...clearedBeforeMerge],
    directions,
    heard,
    calls,
    progress: c.progress,
    goal: c.goal,
    lives: c.lives,
    wrong: c.wrong,
    cleanPasses: d().cleanPasses,
    won: d().won,
    time: d().time,
    place: d().place,
    section: d().section,
    fall: d().fall,
  };
}
(async () => {
  for (const lib of [chromium, webkit]) {
    const b = await lib.launch();
    try {
      const p = await b.newPage({
          viewport: { width: 390, height: 844 },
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
        process.env.MODES || "garage,sweep,retry,bridge,run"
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
