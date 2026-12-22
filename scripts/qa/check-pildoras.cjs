// Use browser pointer events against the actual canvas. Read the clinic
// plan, but never call solve(), write lesson state or skip a room transition.
const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
async function scenario({ level, mode, audio }) {
  const q = window.__quest,
    e = q.engine,
    canvas = e.canvas,
    g = e.g;
  q.closeAll();
  Object.assign(q.save(), { gender: "boy", stage: 2 });
  let pack;
  if (mode === "small") {
    q.play("pildoras", undefined, undefined, level);
    pack = q.session().pool().slice(0, 5);
    q.closeAll();
  }
  // These cases isolate clinic actions. A carried festival can otherwise
  // trigger a free Remedy against the single germ planted by a fixture.
  const profile = Number(localStorage.getItem("pal.caravan.player")) || 0;
  localStorage.setItem("pal.caravan.pildoras." + profile + ".event", "600");
  q.play("pildoras", pack, undefined, level);
  const c = q.session(),
    s = c.scene,
    d = () => s.dbg(),
    shots = {},
    heard = [],
    started = [],
    startClock = new Map(),
    say = c.say.bind(c);
  c.say = (t, ...args) => {
    heard.push(t);
    if (mode === "stalledVoice" && typeof args[4] === "function") return;
    if (
      !audio &&
      ["moving", "blocked"].includes(mode) &&
      typeof args[4] === "function"
    ) {
      // These fixed-step checks isolate the overlap rules without an audio clock.
      args[4]();
      return;
    }
    if (audio && typeof args[0] === "function") {
      const onStart = args[2];
      args[2] = () => {
        started.push(t);
        startClock.set(t, d().clock);
        onStart?.();
      };
    }
    say(t, ...args);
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
            over: c.over,
            lives: c.lives,
            wrong: c.wrong,
            progress: c.progress,
            goal: c.goal,
          }) +
          " " +
          JSON.stringify(d()),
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

  const place = (x) => {
    for (let i = 0; i < 9 && d().x !== x; i++) {
      const prev = d().x;
      tap(d().x < x ? 444 : 86, 870);
      if (prev === d().x) break;
    }
  };
  const drop = () => {
    tap(625, 870);
    check(d().dropTime > 0, "drop");
    until(() => c.over || d().won || (d().delay <= 0 && !d().dropTime));
  };
  const read = (right = true) =>
    tap((d().side === 1) === right ? 635 : 81, 620);
  if (mode === "coreReward") {
    check(level === 10, "final king");
    tap(480, 220);
    const { b, dose, activity } = d();
    check(d().room === 2 && b.hp === 3, "third ward");
    b.a.fill(null);
    b.hp = 0;
    b.crown(3, 3, 10);
    b.hp = 1;
    for (const t of b.a) if (t?.kind === "core") t.k = 1;
    b.a[116] = { k: 2, kind: "germ", armor: 0, link: 0, infected: 0, ice: 0 };
    dose.colors = [1, 1];
    place(3);
    drop();
    check(!b.hp && b.remaining() === 1, "last core broken");
    check(d().serum === 4 && activity[2].time > 7 && !activity[2].pending, "crown recovery");
    check(!c.progress && !c.wrong, "physical recovery does not grade Spanish");
    snap("containment");
    return { shots, heard, progress: c.progress, lives: c.lives };
  }
  if (mode === "treatment") {
    const initial = d();
    const palette = [0, 2, 1, 2, 0, 2, 0, 1, 1, 2];
    const kind = palette[level - 1];
    check(initial.treatmentColor === kind && !initial.treatment, "local color");
    snap("opening");
    const germ = (k) => ({ k, kind: "germ", link: 0, ice: 0, infected: 0, armor: 0 });
    const clear = (k, icy = false) => {
      const { b, dose, x } = d();
      b.hp = 0;
      b.a.fill(null);
      const other = (x + 3) % b.width;
      b.a[110 + other] = germ((k + 1) % 3);
      if (icy) b.a[100 + other] = { ...germ((k + 2) % 3), kind: "dose", ice: 3 };
      for (let row = 9; row < 12; row++) b.a[row * 10 + x] = germ(k);
      const target = b.a[90 + x];
      dose.colors = [k, (k + 1) % 3];
      dose.spot = dose.super = false;
      drop();
      check(!b.a.includes(target), "physical drop clears the targeted virus");
    };
    const life = c.lives;
    clear(kind);
    check(!d().treatment && c.progress === 0 && c.extraCoins === 0, "unprescribed treatment does not pay");
    read(false);
    check(c.lives === life - 1 && c.progress === 0 && !d().armed, "wrong prescription does not arm");
    tick(90);
    read();
    check(c.progress === 1 && d().armed && !d().treatment, "correct word arms the dose");
    const beforeOffColor = c.extraCoins;
    clear((kind + 1) % 3);
    check(!d().treatment && c.extraCoins === beforeOffColor, "only the marked virus color qualifies");
    read();
    check(c.progress === 2 && d().armed, "next prescription");
    const beforeTreatment = c.extraCoins;
    clear(kind, level === 6);
    check(d().treatment && c.extraCoins === beforeTreatment + (level === 1 ? 4 : 1) && c.progress === 2, "physical cure pays once");
    if (level === 3 || level === 10) check(d().serum === 4, "filled serum");
    if (level === 4) check(d().preview === 3, "forecast improved");
    if (level === 5) check(d().dose.super, "next dose supercharged");
    if (level === 6) check(d().b.a.every(item => !item?.ice), "deicing reaches the other lane");
    if (level === 7) check(d().dose.colors.includes(3), "wild antibody delivered");
    if (level === 8) check(d().balanceTime === 6, "longer reversal");
    if (level === 9) check(d().tri, "three-color dosing enabled");
    if (level === 10) check(d().outbreak < .01, "cure lowers the outbreak clock");
    snap("treatment");
    read();
    const coins = c.extraCoins;
    clear(kind);
    check(c.extraCoins === coins && c.progress === 3, "the same treatment does not pay twice");
    return { shots, heard, progress: c.progress, lives: c.lives };
  }
  if (
    ["hop", "clone", "freeze", "offscreen", "moving", "blocked", "stalledVoice"].includes(mode)
  ) {
    if (mode === "offscreen" && level !== 10) tap(313, 219);
    const i = mode === "offscreen" ? 1 : d().room;
    const bottle = d().rooms[i];
    const k = mode === "freeze" ? 2 : mode === "clone" ? 1 : 0;
    const source = 110;
    const parent = { kind: "germ", k, ice: 0, armor: 0, infected: 0, link: 0 };
    const target = { ...parent, kind: "dose", k: 1 };
    bottle.hp = 0;
    bottle.a.fill(null);
    bottle.a[source] = parent;
    if (k === 2) bottle.a[source - 10] = target;
    if (level % 2 === 0) bottle.flip();
    const sourceTurn = d().turn;
    snap("still");
    const acted = () =>
      k === 0
        ? bottle.a.indexOf(parent) !== source
        : k === 1
          ? bottle.remaining() > 1
          : target.ice > 0;
    async function observe(done, frames) {
      for (let f = 0; f < frames && !done(); f += 3) {
        tick(3);
        if (audio) await new Promise((resolve) => setTimeout(resolve, 50));
      }
      check(done(), "timed activity");
    }
    if (d().activity) {
      await observe(() => d().activity[i].pending, 360);
      const pending = d().activity[i].pending;
      check(
        pending.source === source && pending.parent === parent && !acted(),
        "telegraph first",
      );
      snap("warning");
      if (mode === "stalledVoice") {
        const scheduled = d().clock;
        await observe(acted, 460);
        const elapsed = d().clock - scheduled;
        check(
          elapsed >= 4.2 && elapsed <= 4.55 && d().turn === sourceTurn &&
            !c.progress && !c.wrong && c.lives === 3,
          "a stalled warning has a bounded visual fallback",
        );
        return { shots, elapsed };
      }
      if (mode === "moving" || mode === "blocked") {
        const lane = mode === "blocked" ? source % 10 : bottle.width - 2;
        place(lane);
        check(d().x === lane, "select drop lane");
        until(() => d().activity[i].time <= 0.16, 120);
        tap(625, 870);
        until(() => !d().activity[i].pending, 30);
        check(
          d().dropTime > 0 && d().turn === sourceTurn,
          "clock runs in flight",
        );
        const moved = acted();
        check(
          moved === (mode === "moving"),
          "only an overlapping drop stops the hop",
        );
        snap("in-flight");
        until(() => d().turn === sourceTurn + 1, 60);
        check(!c.progress && !c.wrong && c.lives === 3, "clean lock");
        return { shots, lane, moved, turn: sourceTurn };
      }
      await observe(acted, 460);
      check(
        bottle.a[pending.cell] && d().activity[i].completed === pending,
        "same target",
      );
    } else until(acted, 390);
    check(
      d().turn === sourceTurn && !d().dropTime,
      "activity before the first drop",
    );
    check(
      !c.wrong && !c.progress && c.lives === 3,
      "activity never grades a word or hurts",
    );
    if (mode === "offscreen") check(d().room !== i, "stayed in the first room");
    else {
      until(() => heard.includes(d().verbs[k]), 220);
      check(heard.includes(d().verbs[k]), "Spanish behavior cue");
      if (audio)
        check(
          started.includes(d().verbs[k]) &&
            d().clock - startClock.get(d().verbs[k]) >= 0.46 * c.speed,
          "voice leaves time to react before the action " +
            JSON.stringify({ heard, started, cueAt: startClock.get(d().verbs[k]) }),
        );
    }
    snap("resolved");
    return {
      shots,
      room: i,
      cue: d().verbs[k],
      turn: sourceTurn,
      clock: d().clock,
      started,
    };
  }
  if (["triage", "ignore", "queue", "antidote", "rotation"].includes(mode)) {
    if (level !== 10) tap(313, 219);
    if (mode === "rotation") {
      tap(478, 218);
      check(d().room === 2, "king start");
    }
    const part = ["¡La garganta!", "¡El estómago!", "¡El oído!"];
    until(() => d().alertSpoken && !d().delay && !d().dropTime, 2000);
    const initial = d(),
      j = initial.threatened,
      { cell, source, parent } = initial.exposure;
    const chart = initial.rooms[j],
      before = c.progress,
      lives = c.lives;
    check(
      initial.mode === "ward" && j !== initial.room && heard.includes(part[j]),
      "body warning",
    );
    check(
      !chart.a[cell] && chart.a[source] === parent && 13 - initial.spread > 4,
      "preview",
    );
    check(
      Math.abs((cell % 10) - (source % 10)) +
        Math.abs(Math.floor(cell / 10) - Math.floor(source / 10)) ===
        1,
      "adjacent",
    );
    if (mode === "rotation")
      check(j === 0 || level % 2 === 0, "cycle with active king");
    snap("warning");
    if (mode === "ignore") {
      until(() => d().infections, 1200);
      check(
        chart.a[cell]?.kind === "germ" &&
          chart.a[cell].k === parent.k &&
          chart.a[source] === parent,
        "same color",
      );
      check(c.lives === lives && !d().contained, "ungraded spread");
      snap("spread");
    } else {
      until(() => d().y >= 3 && !d().dropTime && !d().delay, 400);
      const original = d().room,
        xx = 92 + 184 * j;
      tap(xx, 218);
      check(d().queuedRoom === j && d().room === original, "buffer request");
      if (mode === "queue") {
        tap(xx, 218);
        check(d().queuedRoom === -1, "cancel");
        tap(xx, 218);
      }
      snap("queued");
      drop();
      check(
        d().room === j && d().queuedRoom === -1 && d().threatened === j,
        "inlet switch",
      );
      snap("arrive");
      if (mode === "antidote") {
        // Isolate the bonus color. The actual drop, contact and payout run in the scene.
        d().dose.colors[0] = parent.k;
      }
      const matching = d().dose.colors.some((k) => k === 3 || k === parent.k),
        coins = c.extraCoins,
        serum = d().serum,
        startTurn = d().turn;
      tap(625, 870);
      check(d().dropTime > 0, "treatment launched");
      let beforeLock = serum;
      while (d().turn === startTurn && d().dropTime > 0 && !c.over) {
        beforeLock = d().serum;
        tick(1);
      }
      check(
        d().contained === 1 && !d().infections && d().threatened === -1,
        "quarantine",
      );
      check(
        d().quarantine === Number(matching) &&
          c.extraCoins >= coins + Number(matching) &&
          d().serum === Math.min(4, beforeLock + 1 + Number(matching)),
        "reward " +
          [
            matching,
            coins,
            c.extraCoins,
            serum,
            beforeLock,
            d().serum,
            d().quarantine,
          ],
      );
      snap("protected");
    }
    check(!c.wrong && c.progress === before, "triage has no word credit");
    return {
      shots,
      j,
      cell,
      source,
      contained: d().contained,
      infections: d().infections,
      quarantine: d().quarantine,
      heard,
    };
  }
  if (mode === "inlet") {
    const a = d(),
      lives = c.lives;
    a.b.a.fill(null);
    const germ = { kind: "germ", k: 1, ice: 0, armor: 0, infected: 0, link: 0 };
    a.b.a[110 + a.b.width - 1] = { ...germ };
    place(0);
    const center = Math.floor(a.b.width / 2) - 1;
    // Obstruct the normal entry with a supported column. The other
    // side of the neck still has room for the entire next dose.
    for (let row = 1; row <= 11; row++)
      a.b.a[row * 10 + center] = { ...germ, k: row % 3 };
    drop();
    check(
      !c.over &&
        c.lives === lives &&
        d().x !== center &&
        !c.wrong &&
        !c.progress,
      "open inlet",
    );
    snap("inlet");
    return { shots, lives, shifted: true };
  }
  if (mode === "sprint" || mode === "wait") {
    // Isolate the two antibody hits on a known floor. Earn serum by
    // placing real doses. Retain live gravity, scoring and color speech.
    const b = d().b;
    const germ = (k) => ({
      k,
      kind: "germ",
      armor: 0,
      ice: 0,
      link: 0,
      infected: 0,
    });
    const floor = () => {
      b.a.fill(null);
      for (let j = 0; j < 4; j++) b.a[110 + j] = germ(j % 3);
    };
    for (let turn = 0; turn < 4; turn++) {
      floor();
      d().dose.colors.splice(0, d().dose.colors.length, 1, 2);
      place(b.width - 2);
      drop();
    }
    floor();
    check(d().serum === 4 && !d().charge, "reserve");
    const pick = (n) =>
      tap(360 + (n + 0.5 - b.width / 2) * 37, 288 + 11.5 * 37);
    tap(360, 750);
    pick(0);
    check(
      d().notice.toLowerCase() === "rojo" &&
        heard.at(-1) === d().notice &&
        d().serum === 4 &&
        !d().inspect &&
        b.a[110],
      "inspect",
    );
    snap("red");
    pick(0);
    check(d().charge === 1 && d().feverTime > 0, "one cure");
    if (mode === "wait") {
      // Leave the entire active dose above empty lanes while the timer runs.
      // The bank can make this a three-part dose in a later suite.
      const now = d();
      place(b.width - now.dose.colors.length);
      until(() => d().feverTime <= 0);
      check(d().turn === now.turn && d().charge === 1, "wait preserves the earned charge");
    }
    pick(1);
    const fast = mode === "sprint";
    check(
      d().rapid === Number(fast) && d().charge === (fast ? 3 : 2),
      "fever bonus",
    );
    place(b.width - 2);
    drop();
    check(d().dose.super === fast && !c.progress && !c.wrong, "next dose");
    snap("fever");
    return {
      shots,
      fast,
      progress: c.progress,
      rapid: d().rapid,
      super: d().dose.super,
    };
  }
  if (mode === "risk") {
    const a = d();
    read(false);
    tick(12);
    check(
      !c.progress &&
        c.wrong === 1 &&
        c.lives === 2 &&
        !d().armed &&
        d().side === a.side,
      "wrong dose",
    );
    snap("wrong");
    read();
    check(c.progress === 1 && d().shield, "retry");
    drop();
    check(d().turn === 1 && c.progress === 1, "after wrong");
    return { shots, wrong: c.wrong, progress: c.progress };
  }
  if (mode === "split") {
    const orig = d().dose.colors.join();
    tap(82, 343);
    check(d().hold.colors.join() === orig, "hold");
    const next = d().dose.colors.slice().reverse();
    tap(632, 465);
    check(d().dose.colors.join() === next.join(), "swap");
    tap(83, 469);
    check(d().split && d().tail === next[1], "split");
    place(1);
    const a = d().x;
    drop();
    check(!d().turn && d().dose.colors.length === 1, "second");
    place(d().b.width - 2);
    const z = d().x;
    check(z - a >= 3, "independent");
    snap("halves");
    drop();
    check(d().turn === 1 && !c.progress && !c.wrong, "physical credit");
    return { shots, columns: [a, z] };
  }
  const early = mode === "dispatch" || mode === "bank";
  const quota = c.goal - (early ? 2 : 0);
  function deliver() {
    const before = c.progress,
      lives = c.lives,
      wrong = c.wrong;
    check(
      d().dispatch && !d().won && !s.encounter() && before === quota,
      "early guardian",
    );
    snap("delivery");
    const order = heard.at(-1);
    const barrier = mode === "bank";
    if (barrier) {
      until(() => d().ready && d().bay === -1);
      s.act();
      check(!d().ready, "keyboard launch");
      until(() => d().ready || c.over);
      check(
        c.lives === lives - 1 &&
          c.wrong === wrong &&
          c.progress === before &&
          heard.at(-1) === order,
        "physical miss replays prescription",
      );
    }
    function release(right) {
      until(() => d().ready && d().bay === (right ? d().side : 1 - d().side));
      tap(360, 882);
      check(!d().ready, "in flight");
      tick(12);
      snap("air");
      until(() => d().ready || d().won || c.over);
    }
    check(
      lives > 1 + Number(barrier),
      "too few lives for recovery after physical cure",
    );
    release(false);
    check(
      c.lives === lives - 1 - Number(barrier) &&
        c.wrong === wrong + 1 &&
        c.progress === before &&
        heard.at(-1) === order,
      "wrong delivery",
    );
    release(true);
    check(
      c.progress === before + 1 && !d().won && !s.encounter(),
      "one delivery",
    );
    release(true);
    check(
      c.progress === c.goal && d().won && c.wrong === wrong + 1,
      "deliveries complete",
    );
    until(() => s.encounter());
    return {
      shots,
      progress: c.progress,
      wrong: c.wrong,
      goal: c.goal,
      deliveries: 2,
      barrier,
    };
  }
  if (mode === "bank") tap(507, 219);
  if (mode === "duel" || mode === "endless" || mode === "ward") {
    if (level !== 10)
      tap(mode === "duel" ? 104 : mode === "ward" ? 313 : 507, 219);
    check(d().mode === mode, "mode");
  }
  if (mode === "ward") {
    tap(508, 218);
    check(d().room === 2 && d().b.hp === 3, "king ward");
    snap("king");
    until(() => d().spun);
    check(d().rot !== 0, "king twist");
    drop();
    tap(110, 218);
    check(d().room === 0, "switch");
  }
  if (mode === "duel") {
    read();
    snap("rival");
    const { enemy, b } = d();
    // With two exposed matching cultures, the rival's next pair has a
    // physical double cure. The authored relief can also produce singles.
    enemy.a.fill(null);
    for (const i of [110, 111, 116])
      enemy.a[i] = { kind: "germ", k: 2, armor: 0, ice: 0, infected: 0, link: 0 };
    const before = b.a.filter(t => t?.kind === "junk").length;
    const turns = enemy.turns;
    until(() => enemy.turns > turns);
    check(
      enemy.remaining() === 1 && b.a.filter(t => t?.kind === "junk").length > before,
      "incoming junk",
    );
    return { shots, attack: true };
  }
  if (mode === "endless" || mode === "bank") {
    for (let m = 0; m < c.goal && !c.over; m++) {
      if (c.progress < quota) read();
      place(1 + (m % (d().b.width - 2)));
      drop();
    }
    check(!c.over && c.progress === quota && d().turn === c.goal, "endless");
    tap(346, 222);
    if (early) return deliver();
    until(() => s.encounter());
    return { shots, progress: c.progress };
  }
  if (mode === "keys") {
    const key = (key) => {
      for (const k of ["keydown", "keyup"])
        window.dispatchEvent(new KeyboardEvent(k, { key, cancelable: true }));
    };
    const x = d().x;
    key("ArrowLeft");
    check(d().x === x - 1, "left");
    key("ArrowUp");
    check(d().rot === 1, "rotate");
    key(" ");
    check(d().dropTime > 0, "space");
    until(() => d().turn === 1);
    return { shots, keys: true };
  }
  let used = 0,
    up = false,
    spot = false,
    king = false;
  for (let m = 0; m < 95 && !d().won && !d().dispatch && !c.over; m++) {
    const a = d();
    if (!a.armed && c.progress < quota) read();
    if (a.dose.spot) spot = true;
    if (a.b.up) {
      up = true;
      snap("up");
    }
    if (a.b.hp) king = true;
    if (
      a.serum >= 2 &&
      (c.progress === quota ||
        a.rooms.reduce(
          (n, r) => n + r.a.filter((t) => t?.kind === "germ").length + r.hp,
          0,
        ) >
          2 * (quota - c.progress) + 1)
    ) {
      const i = a.b.a.findLastIndex((t) => t?.kind === "germ");
      if (i >= 0) {
        tap(
          360 + ((i % 10) + 0.5 - a.b.width / 2) * 37,
          288 +
            ((a.b.up ? 11 - Math.floor(i / 10) : Math.floor(i / 10)) + 0.5) *
              37,
        );
        check(d().serum === a.serum - 2, "antibody");
        used++;
        if (d().won || d().dispatch) break;
        if (d().delay > 0) {
          until(() => d().delay <= 0);
          continue;
        }
      }
    }
    const b = d().b;
    // Choose from visible landing surfaces. Split when only one half fits.
    function steer() {
      const a = d(),
        g = a.b;
      const top = (j) => {
        let i = g.a.findIndex((t, i) => i % 10 === j && t);
        return i < 0 ? 12 : Math.floor(i / 10);
      };
      let best = -Infinity,
        dest = a.x,
        rev = false;
      for (let j = 0; j < g.width; j++) {
        const h = top(j),
          u = g.a[h * 10 + j];
        if (h <= 2 || u?.kind === "wall") continue;
        const ok = (k) => u && (u.k === k || k === 3);
        const front = ok(a.dose.colors[0]),
          back = ok(a.dose.colors.at(-1));
        const score =
          h * 3 +
          (u?.kind === "core"
            ? front || back
              ? 160
              : -500
            : u?.kind === "germ" && (front || back) && h >= 5
              ? 95
              : u?.kind === "junk"
                ? 60
                : 0);
        if (score > best) {
          best = score;
          dest = j;
          rev = !front && back;
        }
      }
      if (rev) tap(632, 461);
      place(dest);
    }
    if (a.dose.colors.length === 2) {
      tap(82, 456);
      steer();
      drop();
      if (c.over || d().won || d().dispatch) break;
      if (!d().split) continue;
    }
    steer();
    drop();
  }
  if (early) return deliver();
  check(
    d().won > 0 && !c.over && d().rooms.every((a) => a.sealed),
    "physical win",
  );
  check(c.progress === c.goal && !c.wrong, "Spanish");
  if (mode === "ward") check(up && king && d().rooms.length === 3, "all rooms");
  snap("won");
  const r = {
    shots,
    used,
    up,
    spot,
    king,
    turn: d().turn,
    grade: d().won,
    progress: c.progress,
    goal: c.goal,
  };
  until(() => s.encounter(), 960);
  return r;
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
      await p.goto(process.env.PLAY_URL || "http://127.0.0.1:8123/");
      await p.waitForFunction(() => window.__quest);
      const audio = !!process.env.BEHAVIOR_AUDIO;
      if (audio) {
        await p.waitForFunction(() => window.__quest?.hasClip("¡Congela!"));
        if (process.env.PLAY_URL) await p.tap("#play");
        else await p.tap("canvas", { force: true });
      }
      await p.evaluate(() => {
        __quest.closeAll();
        cancelAnimationFrame(__quest.engine.raf);
        Object.assign(__quest.save(), { stage: 2, gender: "boy" });
      });
      for (const mode of (
        process.env.MODES ||
        "dispatch,bank,risk,split,keys,duel,endless,clean,ward,small,sprint,wait,inlet,triage,ignore,queue,antidote,rotation,treatment,stalledVoice"
      ).split(",")) {
        for (const level of (process.env.LEVELS || "1,2,3,4,5,6,7,8,9,10")
          .split(",")
          .map(Number)) {
          if (level === 10 && ["duel", "endless", "bank"].includes(mode))
            continue;
          // These fixtures isolate one color. Yellow and blue join the
          // timed mutation rotation in chapters three and four.
          if (mode === "clone" && level < 3) continue;
          if (mode === "freeze" && level < 4) continue;
          const { shots, ...result } = await p.evaluate(scenario, {
            level,
            mode,
            audio,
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
