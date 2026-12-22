// Exercise the market tickets, machines, staging and checkout without solve. Run against a fresh static build.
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
  localStorage.removeItem("pal.bandejas.stall.1");
  const pool =
    mode === "packing"
      ? ["ahora", "después", "antes", "ya", "tarde"].map((es, i) => ({
          id: "fixture" + i,
          es,
          en: ["now", "after", "before", "already", "late"][i],
          emoji: "",
          cat: "",
        }))
      : undefined;
  q.play("bandejas", pool, undefined, level);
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
      throw Error(
        level +
          " " +
          mode +
          " " +
          msg +
          " " +
          JSON.stringify({
            lives: c.lives,
            wrong: c.wrong,
            progress: c.progress,
            scene: d(),
          }),
      );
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
    if ((mode !== "local" && ![1, 6, 10].includes(level)) || shots[id]) return;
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

  const drag = (p, x, y) => {
    fire("down", p.x, p.y);
    fire("move", x, y);
    fire("up", x, y);
  };
  const parcel = (k) => d().parcels.find((p) => p.key === k && p.packed < 0);
  const ready = () =>
    until(() => d().stats || (d().arm <= 0 && d().waiting <= 0), 500);
  const serve = (i, k) => {
    ready();
    let p = parcel(k);
    check(p, "missing cargo " + k);
    if (p.age > 0.9) {
      drag(p, 45, 502);
      p = parcel(k);
    }
    drag(p, 120 + i * 240, 351);
    tick(2);
  };
  tick(75);
  snap("opening");
  let phases = 0,
    actions = 0,
    truck = 0,
    wedding = 0,
    recipes = 0,
    returned = false;
  const phaseTime = [];
  if (mode === "retry") {
    serve(0, 1);
    check(
      c.wrong === 1 &&
        c.lives === 2 &&
        !c.progress &&
        d().tickets[0].needs[0] &&
        parcel(1).back > 0,
      "wrong debit",
    );
    snap("complaint");
    serve(0, 0);
    check(c.progress === 1 && c.wrong === 1 && c.lives === 2, "retry");
  } else if (mode === "return") {
    const a = d(),
      p = a.parcels.find((p) => a.crates.some((b) => b.label !== p.tag));
    if (p) {
      const bad = a.crates.find((b) => b.label !== p.tag);
      drag(p, bad.x, 500);
      const x = p.x;
      const day = d().day;
      const patience = d().tickets[p.key].time;
      tick(20);
      check(
        !c.wrong &&
          !c.progress &&
          c.lives === 3 &&
          p.packed < 0 &&
          p.back > 0 &&
          p.x !== x &&
          d().day < day &&
          d().tickets[p.key].time < patience,
        "the returned parcel moves while the day and customer's patience run down",
      );
      snap("moving-return");
      const good = d().crates.find((b) => b.label === p.tag);
      drag(p, good.x, 500);
      check(p.packed >= 0, "staged");
      tap(good.x, 500);
      check(p.packed < 0, "return pickup");
      tap(120 + p.key * 240, 340);
      check(c.progress === 1, "return sale");
      returned = true;
    } else {
      serve(1, 1);
      check(c.progress === 1, "same category");
    }
  } else if (mode === "timeout") {
    until(() => c.lives < 3, 5400);
    check(
      !c.wrong && c.lives === 2 && d().misses === 1 && d().reputation === 92,
      "customer walked out",
    );
    snap("late");
  } else if (mode === "quality") {
    ready();
    const spoiled = parcel(0);
    const day = d().day;
    spoiled.age = 1.05;
    drag(spoiled, 120, 351);
    check(
      !c.progress && !c.wrong && c.lives === 2 && d().reputation === 80,
      "rotten goods harm trust without grading the word",
    );
    check(
      d().tickets[0].active &&
        d().tickets[0].needs[0] === 1 &&
        d().tickets[0].complained,
      "same customer still needs the item",
    );
    snap("spoiled");
    ready();
    const compost = parcel(1);
    compost.age = 0.82;
    const before = d().cash;
    drag(compost, 45, 503);
    check(
      d().cash === before + 2 &&
        d().reputation === 80 &&
        c.lives === 2 &&
        !c.wrong,
      "compost pays and protects reputation",
    );
    const receipts = d().cash;
    serve(0, 0);
    check(
      c.progress === 1 && d().cash === receipts + 3 && d().day < day,
      "lower trust changes the sale payout",
    );
    serve(1, 1);
    serve(2, 2);
    check(
      c.progress === 3 && d().reputation === 85 && c.lives >= 2 && !c.wrong,
      "clean sales recover trust without resetting the day",
    );
    snap("trust-recovered");
  } else if (mode === "local") {
    ready();
    const a = d();
    const p = parcel(0);
    const lane = a.route.featured;
    const x = p.x > 410 ? 280 : 540;
    const u = (x - 410) / 303;
    const y =
      a.route.y[lane] +
      u * a.route.slope[lane] +
      (1 - u * u) * a.route.bow[lane];
    drag(p, x, y);
    check(
      p.lane === lane && Math.abs(p.y - y) <= 0.1,
      "parcel reaches curved featured belt",
    );
    const crate = d().crates.find((r) => r.label === p.tag);
    drag(p, crate.x, 503);
    check(
      p.stamp && p.packed >= 0 && !d().paidRoute && !c.progress,
      "packing alone earns no credit",
    );
    snap("packed");
    tap(crate.x, 503);
    check(p.packed < 0 && p.stamp && !c.progress, "pickup retains route stamp");
    tap(120, 349);
    check(
      d().paidRoute &&
        c.progress === 1 &&
        !c.wrong &&
        d().notice === a.route.badge,
      "correct delivery pays the route reward",
    );
    snap("reward");
  } else if (mode === "routes") {
    const a = d();
    const belt = a.parcels.find((p) => p.lane === 0 && p.packed < 0);
    const x = belt.x;
    const turn = Math.sign(a.lanes[0].v);
    tap(45, 579);
    check(d().lanes[0].reverse > 0, "reverse");
    tick(13);
    check((belt.x - x) * turn < 0, "motion");
    tap(45, 648);
    check(d().lanes[0].lever === 0, "divert");
    tap(666, 948);
    check(d().dock, "fork");
    tap(563, 941);
    check(d().help > 0, "companion");
    until(() => d().lanes[0].reverse <= 0, 460);
    check(d().lanes[0].reverse <= 0 && !c.progress, "reset");
    snap("helper");
  } else {
    if (mode === "packing")
      check(
        d().goods.every((w) => pool.some((v) => v.es === w)),
        "focus leak",
      );
    for (let j = 0; j < 3; j++) serve(j, j);
    ready();
    check(d().wave === 2 && c.progress === 3, "first batch");
    snap("orders");
    if (mode === "machine") {
      tap(54, 948);
      check(d().shop === 0, "price");
      tap(181, 228);
      check(d().stall.tools === 1 && d().stall.credit === 2, "buy");
      check(
        JSON.parse(localStorage.getItem("pal.bandejas.stall.1")).tools === 1,
        "persist",
      );
    } else if (mode === "park") {
      serve(0, 2);
      ready();
      drag({ x: 122, y: 345 }, 132, 503);
      check(d().tickets[3].park && d().tickets[3].served === 1, "park partial");
      snap("park");
      tap(132, 503);
      check(!d().tickets[0].park && d().tickets[0].served === 1, "recover");
      tap(508, 229);
      check(d().bid === 6, "bargain");
    } else {
      for (let guard = 0; guard < 145 && !c.over; guard++) {
        ready();
        const a = d();
        if (a.stats) break;
        if (a.truck >= 0) {
          snap("truck");
          tap(120 + a.truck * 240, 341);
          truck++;
          continue;
        }
        phases |= 1 << a.phase;
        if (!phaseTime[a.phase]) phaseTime[a.phase] = a.day;
        snap("phase" + a.phase);
        const i = a.tickets.findIndex((t, n) => n < 3 && t.active),
          t = a.tickets[i];
        check(t, "empty");
        if (t.kind === "Boda") {
          wedding++;
          snap("wedding");
        }
        if (t.title) recipes++;
        let k = t.needs.findLastIndex((n) => n > 0);
        if (k < 0) k = t.primary;
        serve(i, k);
        actions++;
        check(!c.wrong, "wrong sale");
        if (a.sale > 0) snap("sale");
      }
      check(
        c.progress === c.goal &&
          d().stats &&
          d().stars &&
          phases === 7 &&
          120 > phaseTime[0] &&
          phaseTime[0] > phaseTime[1] &&
          phaseTime[1] > phaseTime[2] &&
          phaseTime[2] > d().day &&
          d().day > 0 &&
          d().buyers.slice().sort().join() ===
            d().singers.slice().sort().join() &&
          d().choir.length === d().favorites.length &&
          d().choir.slice().sort().join() ===
            d().favorites.slice().sort().join() &&
          d().stall.seals & (1 << (level - 1)),
        "results",
      );
      snap("choir");
    }
  }
  return {
    shots,
    level,
    mode,
    phases,
    phaseTime,
    day: d().day,
    reputation: d().reputation,
    actions,
    truck,
    wedding,
    recipes,
    returned,
    heard,
    progress: c.progress,
    goal: c.goal,
    wrong: c.wrong,
    lives: c.lives,
    stars: d().stars,
    misses: d().misses,
  };
}
(async () => {
  for (const lib of [chromium, webkit]) {
    const b = await lib.launch();
    try {
      const p = await b.newPage({
          viewport: process.env.WIDE
            ? { width: 844, height: 390 }
            : { width: 390, height: 844 },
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
        process.env.MODES ||
        "retry,return,routes,timeout,park,machine,quality,run,packing"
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
