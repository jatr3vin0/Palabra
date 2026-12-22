// Drive the canvas with pointer events. Portal and full local games consult solve().
const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
async function scenario({ level, mode, desktop }) {
  const q = window.__quest,
    e = q.engine,
    canvas = e.canvas,
    g = e.g;
  q.closeAll();
  Object.assign(q.save(), { gender: "boy", stage: 2 });
  // A festival can drop a harmless group before a duel's real volley.
  // Keep these isolated fixtures away from that bonus timer.
  const profile = Number(localStorage.getItem("pal.caravan.player")) || 0;
  localStorage.setItem("pal.caravan.burbujas." + profile + ".event", "600");
  let pack;
  if (mode === "small") {
    q.play("burbujas", undefined, undefined, level);
    pack = q.session().pool().slice(0, 5);
    q.closeAll();
  }
  q.play("burbujas", pack, undefined, level);
  // Use a fresh yellow opening for the left support cut, before any input.
  if (mode.startsWith("wild")) {
    for (let i = 0; i < 80 && q.session().scene.dbg().loaded !== 1; i++) {
      q.closeAll();
      q.play("burbujas", pack, undefined, level);
    }
  }
  const c = q.session(),
    s = c.scene,
    d = () => s.dbg(),
    shots = {},
    heard = [],
    say = c.say.bind(c);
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
  const box = canvas.getBoundingClientRect();
  canvas.setPointerCapture = () => {};
  function snap(id) {
    if (
      (mode !== "fuse" &&
        !mode.startsWith("wild") &&
        ![1, 6, 10].includes(level)) ||
      shots[id]
    )
      return;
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
        pointerType: desktop ? "mouse" : "touch",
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

  const shoot = (x, y) => {
    until(() => d().reload <= 0);
    tap(x, y);
    until(() => d().phase === "aim");
  };
  const a = d(),
    l = c.lives;
  if (mode === "routePower") {
    const fixture = () => {
      const v = d();
      const bubble = { ...v.board[0], r: 0, k: v.loaded, armor: 0, v: -1, prison: false, chain: 0 };
      v.board.length = 0;
      if (level === 2) {
        v.board.push(...[0, 1, 2].map(c => ({ ...bubble, c })));
        v.board.push({ ...bubble, r: 1, c: 2, k: (v.loaded + 1) % 3 });
        v.board.push(...[3, 4, 5].map(c => ({ ...bubble, r: 2, c, k: (v.loaded + 1) % 3 })));
        tap(153, 713);
        return [165, 263];
      }
      v.board.push(...Array.from({ length: 9 }, (_, c) => ({ ...bubble, c })));
      if (level === 3) {
        const ring = 120 + ((v.shots * 5 + v.stage) % 9) * 60;
        tap(ring, 713);
        return [ring, 420];
      }
      return [685, 668];
    };
    let point = fixture();
    tick(3);
    shoot(...point);
    check(!d().favor && !c.progress, "ordinary shot gives no well reward");
    const word = d().target;
    tap(d().answer ? 150 : 570, 851);
    check(c.lives === l - 1 && !c.progress && d().target === word, "wrong word keeps the trajectory reward");
    tap(d().answer ? 570 : 150, 851);
    check(c.progress === 1 && !d().favor, "correct word still needs the physical shot");
    point = fixture();
    tick(3);
    shoot(...point);
    check(d().favor && c.progress === 1, "charged trajectory earns the favor");
    if (level === 1) check(d().bank > 0, "actual wall bank");
    if (level === 2) check(d().loose >= 3, "actual unsupported drop");
    if (level === 3) check(d().thread, "actual ring crossing");
    snap("well-favor");
  } else if (mode === "touch") {
    fire("down", 200, 712, 1);
    fire("move", 430, 712, 1);
    check(Math.abs(d().x - 430) < 1, "owner steers the cannon");
    fire("down", 570, 851, 2);
    fire("move", 650, 712, 2);
    fire("up", 650, 712, 2);
    check(Math.abs(d().x - 430) < 1 && !d().shots && !c.progress, "other finger cannot steer or grade");
    fire("cancel", 430, 712, 1);
    fire("down", 350, 485, 3);
    fire("cancel", 350, 485, 3);
    check(!d().shots, "canceling an aim does not shoot");
    fire("down", 350, 485, 4);
    fire("down", 600, 490, 5);
    fire("up", 600, 490, 5);
    check(!d().shots, "other finger cannot release a shot");
    fire("up", 350, 485, 4);
    until(() => d().shots === 1);
    snap("owned-shot");
  } else if (mode === "armor") {
    const { board, loaded } = d();
    const base = {
      ...board[0],
      r: 0,
      v: -1,
      prison: false,
      chain: 0,
      k: loaded,
    };
    board.length = 0;
    const anchors = [3, 4, 5].map((c) => ({ ...base, c, armor: 2 }));
    board.push(...anchors);
    tick(2);
    const { x, y } = anchors[1];
    shoot(x, y);
    check(
      anchors.every((b) => b.armor === 1 && board.includes(b)),
      "cracked anchors survive",
    );
    until(() => heard.includes("Otra vez"), 360);
    check(
      heard.filter((s) => s === "Otra vez").length === 1,
      "one whispered warning per match",
    );
    check(
      c.progress === 0 && c.wrong === 0 && c.lives === l,
      "crack does not grade Spanish",
    );
    snap("cracked");
    for (const anchor of anchors) anchor.k = d().loaded;
    shoot(x, y);
    check(
      anchors.every((b) => !d().board.includes(b)),
      "already cracked anchors break",
    );
    snap("broken");
  } else if (mode === "seam" || mode === "offCenter") {
    tap(656, 956);
    // One horizontal match supports a slab of twenty cells on its right.
    const { board, loaded } = d(),
      base = { ...board[0], prison: false, v: -1, chain: 0, armor: 0 };
    board.length = 0;
    for (let col = 0; col < 9; col++)
      board.push({ ...base, r: 0, c: col, k: loaded });
    for (let row = 1; row <= 4; row++)
      for (let col = 3; col < 8; col++)
        board.push({ ...base, r: row, c: col, k: (loaded + 1) % 3 });
    tick(2);
    tap(154, 710);
    shoot(154, 270);
    until(() => d().passing);
    check(d().challenge, "avalanche wall");
    tap(360, 601);
    until(() => !d().defending);
    check(d().wall >= 0 && heard.includes("¡Viene la pared!"), "named wall");
    snap("seam");
    const depth = d().depth;
    if (d().loaded !== d().wall) tap(62, 710);
    check(d().loaded === d().wall, "reserve color");
    shoot(mode === "seam" ? 360 : 92, 560);
    check(d().wall < 0 && d().reflect === (mode === "seam"), "seam result");
    if (mode === "offCenter")
      check(d().depth === depth + 1, "failed wall pressure");
    until(() => d().passing);
    const before = d().depth;
    tap(360, 601);
    check(
      d().depth === before + Number(mode === "seam") && c.progress === 0,
      "return pressure without credit",
    );
    return { shots, returned: d().returned, progress: c.progress };
  } else if (mode === "local" || mode === "versus") {
    tap(656, 956);
    check(d().mode === "local" && !d().player, "two participants");
    if (mode === "local") {
      const initial = d(),
        k = initial.loaded;
      const original = initial.board.map((b) => [b.r, b.c, b.k]);
      snap("opening");
      tap(d().answer ? 150 : 570, 851);
      tick(60);
      check(
        c.lives === l - 1 && c.progress === 0 && d().target === initial.target,
        "one life, retry",
      );
      tap(d().answer ? 570 : 150, 851);
      check(c.progress === 1 && d().charge === 2, "charge");
      // Prepare a full-width group. Player two must retain the untouched layout.
      for (const b of d().board) {
        b.k = k;
        b.armor = b.chain = 0;
        b.v = -1;
        b.prison = false;
      }
      shoot(360, 270);
      const saved = d().board;
      until(() => d().passing);
      check(
        d().player === 1 && d().volley > 0 && d().charge === 0,
        "attacker and reserve",
      );
      check(
        JSON.stringify(original) ===
          JSON.stringify(d().board.map((b) => [b.r, b.c, b.k])),
        "other formation",
      );
      snap("pass");
      const paused = d().clock;
      tick(300);
      tap(150, 850);
      check(
        d().clock === paused && c.progress === 1 && d().passing,
        "handoff freeze",
      );
      const n = d().volley;
      tap(360, 601);
      check(d().defending && d().incoming === n, "defend");
      tap(180, 710);
      tick(22);
      snap("rain");
      until(() => !d().defending);
      check(
        d().canceled >= 1 && d().points[0] === 1 + n - d().canceled,
        "catch scoring",
      );
      check(
        d().depth === Number(n > d().canceled) && c.progress === 1,
        "miss pressure",
      );
      shoot(362, 265);
      until(() => d().passing);
      check(
        !d().player && d().board === saved && d().charge === 1,
        "charge and board preserved",
      );
      return {
        shots,
        n,
        blocked: d().canceled,
        points: d().points,
        progress: c.progress,
      };
    }
    let turns = 0;
    while (d().winner < 0 && turns < 28 && !c.over) {
      if (d().passing) tap(360, 601);
      until(() => !d().defending);
      if (d().winner >= 0) break;
      const prior = d().shots;
      for (let j = 0; j < 10 && d().shots === prior; j++) {
        const p = s.solve();
        if (p) tap(p.x, p.y);
        tick(3);
      }
      check(d().shots === prior + 1, "one turn");
      until(() => d().passing || c.over);
      turns++;
    }
    check(
      d().winner >= 0 && turns % 2 === 0 && d().player === 0,
      "balanced result",
    );
    snap("result");
    until(() => s.encounter() || c.over);
    check(s.encounter() && c.progress > 0, "shared guardian");
    return {
      shots,
      turns,
      points: d().points,
      winner: d().winner,
      progress: c.progress,
    };
  } else if (mode === "fuse") {
    check(a.loaded === 0 && a.next === 2, "initial pair");
    const ignite = (i) => {
      const target = d().board.find(
        (b) => b.chain === i && b.c === (i === 1 ? 1 : 7),
      );
      check(target, "marked target");
      until(() => d().reload <= 0);
      tap(target.x, target.y);
      until(() => d().phase === "fuse" || d().phase === "aim", 240);
      check(d().phase === "fuse", "start spark");
      const size = d().rows;
      tick(4);
      check(d().rows === size, "no instant pop");
      snap("lit" + i);
      until(() => d().burning > 0 || d().phase === "aim");
      check(d().phase === "fuse" && d().rows < size, "travelling front");
      snap("hop" + i);
      until(() => d().phase === "aim");
    };
    ignite(1);
    until(() => heard.includes("azul"));
    check(
      heard.indexOf("Primero rojo, después azul") >= 0 &&
        heard.indexOf("Primero rojo, después azul") < heard.indexOf("azul"),
      "order before blue",
    );
    check(
      d().fuse === 1 && d().loaded === 2 && heard.includes("azul"),
      "blue cue",
    );
    const coins = c.extraCoins;
    ignite(2);
    check(c.extraCoins >= coins + 3 && d().stage > a.stage, "detonate");
    check(!c.progress && c.lives === l, "ungraded");
    snap("cascade");
  } else if (mode === "charge" || mode.startsWith("wild")) {
    tap(a.answer ? 150 : 570, 851);
    check(
      c.lives === l - 1 &&
        d().target === a.target &&
        !c.progress &&
        !d().charge,
      "penalty",
    );
    tick(95);
    tap(a.answer ? 570 : 150, 851);
    check(c.progress === 1 && d().charge === 2, "word");
    const after = heard.length;
    shoot(360, 510);
    check(d().charge === 1, "shot");
    const active = d().wild >= 0 ? d().wild : d().loaded;
    const expected = ["rojo", "amarillo", "azul", "verde", "morado"][active];
    until(() => heard.slice(after).includes(expected), 360);
    if (mode.startsWith("wild")) {
      check(d().wild >= 0, "wild active");
      const color = d().wild;
      snap("choice");
      tap(360, 789);
      check(d().wild === color, "ignore tap outside cards");
      if (mode === "wildTimeout") until(() => d().wild < 0);
      else tap((((color + Number(mode === "wildMiss")) % 4) + 0.5) * 180, 875);
      check(
        d().loaded === (mode === "wildHit" ? color : 7) && d().wild < 0,
        "wild shot",
      );
      check(c.progress === 1 && d().charge === 1, "wild credit");
    }
    snap("charged");
  } else if (mode === "swap") {
    tap(62, 710);
    tap(62, 710);
    check(d().loaded === a.spare && d().spare === a.loaded, "held");
    fire("down", 320, 714);
    fire("move", 548, 712);
    fire("up", 548, 712);
    check(Math.abs(d().x - 548) < 1 && !d().shots, "slide");
  } else if (mode === "guide") {
    fire("down", 360, 420);
    fire("move", 360, 420);
    s.draw(g);
    const guide = d().guide;
    fire("up", 360, 420);
    until(() => d().phase === "aim");
    const b = d();
    if (![3, 8, 9].includes(level))
      check(
        Math.hypot(guide.x - b.impact.x, guide.y - b.impact.y) < 8,
        "forecast",
      );
  } else if (mode === "five") {
    tap(600, 956);
    snap("start");
    for (const i of [0, 1, 2, 3, 4]) {
      const target = d().board.find(
        (b) => b.r === 1 && b.c === (i === 4 ? 7 : i * 2),
      );
      check(target, "pair");
      shoot(target.x, target.y);
    }
    until(() => s.encounter());
    check(
      [
        "Quedan cinco",
        "Quedan cuatro",
        "Quedan tres",
        "Quedan dos",
        "Queda uno",
      ].every((t) => heard.includes(t)),
      "counts",
    );
    check(s.encounter() && d().shots === 5 && !c.progress, "star");
  } else if (mode === "tower") {
    tap(360, 956);
    until(() => d().minute >= 1, 12500);
    check(!c.over && d().minute >= 1, "minute");
    snap("tower");
  } else if (mode === "duel") {
    tap(120, 956);
    until(() => d().drops > 0);
    tap(360, 715);
    until(() => d().caught);
    check(d().rival >= 1, "counter");
    snap("duel");
  } else if (mode === "rescue" || mode === "miss") {
    until(() => d().gold, 22000);
    check(c.lives === l, "early loss");
    snap("danger");
    if (mode === "rescue") {
      tap(d().answer ? 570 : 150, 851);
      const b = d().board.reduce((p, v) => (v.y > p.y ? v : p));
      shoot(b.x, b.y);
    } else shoot(360, 565);
    check(d().shots === 1 && c.lives >= l - 1, "gold shot");
  } else if (mode === "bank") {
    shoot(685, 668);
    check(d().bank > 0, "ricochet");
    snap("bank");
  } else {
    for (let j = 0; j < 1300 && !c.over && !s.encounter(); j++) {
      if (d().boss) snap("ring" + d().core);
      const p = s.solve();
      if (p) tap(p.x, p.y);
      tick(8);
    }
    check(d().won && d().roof && s.encounter(), "rear strike");
    check(
      heard.filter((v) =>
        ["rojo", "amarillo", "azul", "verde", "morado"].includes(v),
      ).length >= 39,
      "rapid ammo calls",
    );
  }
  return {
    shots,
    heard,
    progress: c.progress,
    lives: c.lives,
    bank: d().bank,
    gold: d().gold,
    core: d().core,
    won: d().won,
  };
}
(async () => {
  for (const lib of [chromium, webkit]) {
    const b = await lib.launch();
    try {
      const desktop = !!process.env.DESKTOP;
      const p = await b.newPage({
          viewport: desktop
            ? { width: 1280, height: 800 }
            : process.env.WIDE
              ? { width: 844, height: 390 }
              : { width: 390, height: 844 },
          isMobile: !desktop,
          hasTouch: !desktop,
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
        process.env.MODES ||
        "armor,seam,offCenter,local,versus,charge,guide,swap,five,tower,duel,rescue,miss,bank,portal,fuse,wildHit,wildMiss,wildTimeout,touch,routePower"
      ).split(",")) {
        for (let level = 1; level <= 10; level++) {
          if (["seam", "offCenter"].includes(mode) && level !== 1) continue;
          if (mode === "portal" && level !== 10) continue;
          if (mode.startsWith("wild") && level !== 4) continue;
          if (mode === "fuse" && level !== 2) continue;
          if (mode === "routePower" && level > 3) continue;
          const { shots, ...result } = await p.evaluate(scenario, {
            level,
            mode,
            desktop,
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
