// Use browser pointer events against the actual canvas. Drive the controls directly. Finish, ladder and replay use solve() to play complete tournaments.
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
  let pack;
  if (mode === "small") {
    q.play("gemas", undefined, undefined, level);
    pack = q.session().pool().slice(0, 5);
    q.closeAll();
  }
  const key = "pal.crystal.calls";
  const saved = localStorage.getItem(key);
  if (mode === "recall") localStorage.setItem(key, "133");
  if (mode === "stomp") localStorage.setItem(key, String(1 << 8));
  if (mode === "normalPace" || mode === "slowPace")
    q.save().slow = mode === "slowPace";
  q.play("gemas", pack, undefined, level);
  if (mode === "recall" || mode === "stomp") {
    if (saved == null) localStorage.removeItem(key);
    else localStorage.setItem(key, saved);
  }
  const c = q.session(),
    s = c.scene,
    d = () => s.dbg(),
    shots = {},
    heard = [],
    say = c.say.bind(c);
  c.say = (t, ...args) => {
    heard.push(t);
    say(t, ...args);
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
    if ((mode !== "favor" && ![1, 5, 6, 10].includes(level)) || shots[id])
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

  const read = (right = true) =>
    tap((d().sideWord === 1) === right ? 419 : 301, 594);
  const drop = () => {
    const a = d();
    tap(630, 874);
    until(
      () =>
        c.over ||
        d().phase !== a.phase ||
        (!d().flight &&
          !d().release &&
          !d().pause &&
          (a.turn !== d().turn || !!a.tail !== !!d().tail)),
      420,
    );
  };
  const top = (j) => d().self.surface(j);
  if (mode === "seam") {
    const shade = 2;
    const lane = 2;
    const initial = d();
    reflectionBed(initial.self, shade);
    top(lane).k = shade;
    initial.self.fuse();
    initial.shots.push({ side: 0, shape: "stairs", n: 4, x: lane, k: shade, lock: 0, wait: .3, delay: .3 });
    until(() => d().seam === shade);
    check(!c.progress && c.lives === 3, "a physical reflection stores the seam without grading");
    snap("stored");
    const crystal = (k, crash = false) => ({ k, crash, ttl: 0, slab: 0, lock: 0, fire: false, fracture: false });
    const prep = (k) => {
      const v = d();
      v.self.a.fill(null);
      v.self.a[lane] = crystal(k);
      v.self.fuse();
      v.piece.diamond = false;
      v.piece.cells.splice(0, v.piece.cells.length, crystal(k, true));
      place(lane);
      check(d().x === lane, "breaker above the matching surface");
    };
    prep(shade);
    drop();
    check(d().seam === shade && !c.progress, "ordinary break leaves the seam");
    const word = d().rd.target.id;
    read(false);
    check(c.lives === 2 && c.wrong === 1 && d().rd.target.id === word && d().seam === shade, "wrong word keeps the seam");
    read();
    prep(1);
    drop();
    check(d().seam === shade && c.progress === 1, "an armed breaker of the wrong color leaves the seam");
    read();
    prep(shade);
    const turn = d().turn;
    tap(630, 874);
    until(() => d().turn > turn);
    check(c.progress === 2 && d().seam < 0, "charged matching break uses the stored seam");
    check(d().shots.some(q => q.side && q.shape === "tower" && q.n === 7 && q.x === 3 && q.k === shade),
      "the blast sends a real column of counters");
    snap("breach");
    return { shots, progress: c.progress, wrong: c.wrong, lives: c.lives };
  }
  if (
    mode === "favor" ||
    mode === "unarmed-favor" ||
    mode === "misread-favor"
  ) {
    const a = d();
    const { lane, favor } = a.arena;
    snap("arena");
    check(a.called === top(lane)?.k && !top(lane)?.ttl, "opening color");
    if (level >= 8) until(() => !d().waiting);
    tap(270, 875);
    place(lane);
    check(d().x === lane && d().r === 1, "vertical landing lane");
    if (mode === "unarmed-favor") {
      drop();
      check(
        !d().openingClaimed && !c.progress && !c.wrong,
        "a clear alone does not pay",
      );
      return { shots, lane, favor, progress: c.progress, lives: c.lives };
    }
    if (mode === "misread-favor") {
      const word = d().rd.target.id;
      read(false);
      check(
        c.lives === 2 &&
          c.wrong === 1 &&
          !d().armed &&
          !d().openingClaimed &&
          !c.progress &&
          d().rd.target.id === word,
        "wrong word costs one life and remains due",
      );
    }
    read();
    check(
      c.progress === 1 && d().armed && !d().openingClaimed,
      "word arms but does not pay",
    );
    const before = {
      meter: a.self.meter,
      shield: a.self.shield,
      ward: d().ward,
      rivalShield: a.cpu.shield,
    };
    drop();
    const end = d();
    check(
      end.openingClaimed &&
        c.progress === 1 &&
        c.wrong === Number(mode === "misread-favor"),
      "opening clear pays without extra credit",
    );
    if (favor === "charge")
      check(end.self.meter >= before.meter + 4, "charge favor");
    if (favor === "shield")
      check(end.self.shield >= before.shield + 3, "shield favor");
    if (favor === "rescue") check(end.ward === before.ward + 1, "rescue favor");
    if (favor === "fire")
      check(
        end.shots.some((s) => s.side === 1 && s.shape === "fire") ||
          end.cpu.a.some((tile) => tile?.fire) ||
          end.cpu.shield < before.rivalShield,
        "fire favor",
      );
    snap("earned");
    return { shots, lane, favor, progress: c.progress, lives: c.lives };
  }
  if (mode === "ward") {
    const well = d().self,
      sample = { ...top(0), ttl: 0, lock: 0, slab: 0 };
    well.a.fill(null);
    well.a[0] = { ...sample, k: d().called, slab: 0 };
    well.a[1] = { ...sample, ttl: 5, lock: 1, slab: 0 };
    place(0);
    drop();
    check(d().ward === 1, "earned ward");
    const fill = () => {
      for (let j = 5; j < 72; j += 6) well.a[j] = { ...sample, k: 2, slab: 0 };
    };
    fill();
    tick(3);
    check(d().phase === "rescue", "normal last chance first");
    for (let j = 0; j < 6; j++)
      if (top(j)?.k === d().called) {
        tap(26 + 38 * j, 360);
        break;
      }
    tap(630, 874);
    until(() => d().phase === "play" && !d().pause);
    check(d().ward === 1 && !d().save, "reserve");
    fill();
    tick(3);
    check(
      d().ward === 0 &&
        well.top(5) === 0 &&
        d().phase === "play" &&
        c.lives === 3,
      "automatic rescue",
    );
    snap("ward");
    return { shots, ward: true };
  }
  if (mode === "recall") {
    check(d().selected === 7, "last unlock");
    tap(507, 214);
    check(d().selected === 0, "wrap");
    tap(507, 214);
    const shield = d().self.shield;
    snap("selection");
    tap(434, 214);
    tap(434, 214);
    check(
      d().recallSlot === 2 && d().stun === 3 && d().self.shield === shield + 3,
      "single recall",
    );
    return { shots, slot: d().recallSlot };
  }
  if (mode === "stomp") {
    const { cpu } = d();
    cpu.a.fill(null);
    cpu.seed(4, 0);
    const next = d().next;
    const adjacent = cpu.a[4];
    tap(434, 214);
    check(
      d().recallSlot === 8 && d().side === 1 && d().march > 0 &&
        heard.includes("¡Voy por la derecha!"),
      "a recalled invasion announces the side it will hit",
    );
    snap("approach");
    until(() => d().march <= 0, 280);
    check(
      cpu.top(5) === 1 && cpu.a[5]?.ttl === 3 && cpu.a[4] === adjacent &&
        d().next === next && !c.wrong && !c.progress,
      "right-side stomp replaces only the warned column and keeps the next pair",
    );
    snap("stomp");
    return { shots, column: 5, height: cpu.top(5), call: "¡Voy por la derecha!" };
  }
  if (mode === "leftStomp" || mode === "rightStomp") {
    const { cpu, self, piece } = d();
    const right = mode === "rightStomp";
    const column = right ? 5 : 0;
    const other = right ? 0 : 5;
    const call = right ? "¡Voy por la derecha!" : "¡Voy por la izquierda!";
    cpu.meter = 8;
    self.a.fill(null);
    self.seed(4, 0);
    // Isolate the inbound stomp. A real breaker clear cancels an invasion.
    piece.cells[0].crash = false;
    const adjacent = self.a[other];
    const random = Math.random;
    try {
      Math.random = () => right ? 0.75 : 0.25;
      until(() => d().enemyMarch > 0, 450);
    } finally {
      Math.random = random;
    }
    check(d().enemySide === Number(right) && heard.includes(call), "the opponent names its own target");
    until(() => d().enemyMarch <= 0, 360);
    check(
      self.top(column) === 1 && self.a[column]?.ttl === 3 &&
        self.a[other] === adjacent && !c.wrong && !c.progress && c.lives === 3,
      "the rival stomps only the named edge with no Spanish debit",
    );
    return { shots, column, height: self.top(column), call };
  }
  if (mode === "normalPace" || mode === "slowPace") {
    const { enemy, foeRate, clock } = d();
    const pace = level < 8 ? 1 : 0.93 + (level - 7) * 0.03;
    const speed = level < 8 || mode === "normalPace" ? 1 : 0.8;
    until(() => d().enemy !== enemy, 540);
    const elapsed = d().clock - clock;
    check(
      Math.abs(elapsed - foeRate / (pace * speed)) < 0.075 &&
        !c.wrong && !c.progress,
      "real rival turns follow late speech pacing, with early rivals unchanged",
    );
    return { shots, elapsed, foeRate, pace, speed };
  }
  if (mode === "commands" || mode === "early") {
    const { called, direction, command } = d();
    let j = 0;
    while (
      j < 5 &&
      (top(j)?.k !== called || (direction && j < 3 !== direction < 0))
    )
      j++;
    check(j < 5 && called >= 0, "reachable");
    if (level >= 4 && level <= 7)
      check(
        direction && command.includes(direction < 0 ? "izquierda" : "derecha"),
        "side",
      );
    place(j);
    snap("call");
    if (level >= 8 && mode === "commands") {
      check(d().waiting, "count in");
      until(() => !d().waiting);
      check(d().command === "¡Ahora!", "timing");
      snap("now");
    }
    drop();
    check(
      d().perfect ===
        Number(level >= 4 && (level < 8 || mode === "commands")) && !c.progress,
      "bonus",
    );
    return { shots, command, direction, j, perfect: d().perfect };
  }
  if (mode === "pulse") {
    const { self, cpu } = d();
    // Force the rival's last defense, then test the final delivery clock.
    cpu.overflow = true;
    tick(1);
    cpu.overflow = true;
    tick(1);
    check(d().closing, "final delivery");
    tap(90, 866);
    self.a[54] = { ...self.a[0] };
    tick(1);
    check(d().second > 9.9 && heard.includes("¡Respira!"), "breathing cue");
    self.trim(3);
    tap(333, 444);
    check(!d().beats, "early input");
    for (let j = 1; j <= 5; j++) {
      until(() => Math.abs(d().beatAt + 0.8 - d().clock) < 0.07, 160);
      if (j === 2) snap("heartbeat");
      const before = d().second;
      tap(333, 444);
      tap(333, 444);
      check(d().beats === Math.min(4, j), "one tap per beat");
      check(
        Math.abs(d().second - before - (j <= 4 ? 1.25 : 0)) < 0.001,
        "extension",
      );
      if (j <= 4)
        check(heard.at(-1) === (j % 2 ? "uno" : "dos"), "spoken rhythm");
    }
    until(() => !d().second);
    check(d().clock >= 14.95 && d().clock < 15.3, "recovery expiry");
    self.a[54] = { ...self.a[0] };
    tick(1);
    check(!d().second && c.progress === 0, "once only, no credit");
    return { shots, seconds: d().clock, beats: d().beats };
  }
  if (mode === "red") {
    const { cpu } = d();
    cpu.meter = 12;
    until(() => d().mutation > 0);
    const start = d().clock;
    check(heard.includes("¡Ahora todo es rojo!"), "red cue");
    check(
      cpu.a.some((t) => t?.originalColor > 0) &&
        cpu.a.every((t) => !t || t.ttl || !t.k),
      "red well",
    );
    snap("red");
    const moved = cpu.a.find((t) => t?.originalColor > 0);
    const original = moved.originalColor;
    cpu.a.fill(null);
    cpu.a[6] = moved;
    cpu.fuse();
    cpu.settle();
    until(() => !d().mutation);
    check(
      Math.abs(d().clock - start - 3) < 0.1 && moved.k === original,
      "spell expiry",
    );
    return { shots, seconds: d().clock - start };
  }
  function reflectionBed(well, k) {
    // Give reflection its fixed two-row test bed. The ten campaign
    // formations no longer start with a flat set of exposed cells.
    well.a.fill(null);
    well.seed(2, (k + 1) % 4);
    for (let j = 0; j < 6; j++) well.surface(j).k = (k + 1) % 4;
    well.fuse();
  }
  if (mode === "intercept") {
    // Supply an ordinary pair and an incoming staircase. Use only the live
    // controls to charge and drop the pair under it before impact.
    const v = d(),
      k = level % 4;
    reflectionBed(v.self, k);
    v.piece.cells[0].crash = false;
    v.piece.cells[0].k = k;
    v.piece.cells[1].k = (k + 2) % 4;
    const count = v.self.count();
    v.shots.push({
      side: 0,
      shape: "stairs",
      n: 6,
      x: 0,
      k,
      lock: 0,
      wait: 2.15,
      delay: 2.15,
    });
    check(
      v.self.rebound(v.self.project("stairs", 6, 0), k) < 0,
      "not prepared",
    );
    read();
    place(0);
    snap("aim");
    drop();
    check(
      d().self.rebound(d().self.project("stairs", 6, 0), k) >= 0,
      "live drop prepares return",
    );
    snap("armed");
    until(() => d().shots.some((a) => a.returned));
    tick(12);
    snap("bounce");
    check(
      c.progress === 1 &&
        c.wrong === 0 &&
        d().self.count() === count + 2 &&
        d().self.shield > 0,
      "one Spanish credit and shield kept",
    );
    return { shots, progress: c.progress, shield: d().self.shield, k };
  }
  if (mode === "reflect" || mode === "unmatched") {
    // Inject only a known incoming pattern and surface. Let play resolve it.
    const v = d(),
      x = level % 4,
      shape = level % 2 ? "stairs" : "wall",
      k = level % 4;
    const armed = mode === "reflect";
    reflectionBed(v.self, k);
    if (armed) top(x).k = k;
    v.self.fuse();
    const count = v.self.count(),
      health = c.lives,
      charge = v.cpu.shield;
    v.shots.push({
      side: 0,
      shape,
      n: 6,
      x,
      k,
      lock: 0,
      wait: 0.8,
      delay: 0.8,
    });
    tick(14);
    snap("forecast");
    until(() => !d().shots.some((a) => !a.side));
    const r = d();
    check(c.progress === 0 && c.lives === health && !c.wrong, "no free word");
    if (armed) {
      check(
        r.self.count() === count &&
          r.shots.some(
            (a) => a.side && a.shape === shape && a.k === k && a.n === 6,
          ),
        "matching surface reflects incoming pattern",
      );
      tick(12);
      snap("returned");
      until(() => !d().shots.some((a) => a.side));
      check(
        d().cpu.shield < charge && d().score > v.score,
        "rival takes impact",
      );
    } else
      check(
        r.self.count() === count + 6 && !r.shots.some((a) => a.side),
        "unmatched formation lands",
      );
    return { shots, shape, k, reflected: armed };
  }
  if (mode === "finish") {
    const target = d().rd.target;
    d().cpu.overflow = true;
    tick(2);
    check(!d().rivalSave, "spent rival rescue");
    d().cpu.overflow = true;
    tick(2);
    snap("lock");
    check(d().phase === "play" && d().closing && !c.progress, "early knockout");
    read(false);
    tick(18);
    check(
      c.lives === 2 && c.wrong === 1 && d().rd.target === target && !c.progress,
      "retain order",
    );
    for (let i = 0; i < 2500 && !c.over && !s.encounter(); i++) {
      if (d().phase === "won") check(c.progress === c.goal, "short win");
      const pt = s.solve();
      if (pt) tap(pt.x, pt.y);
      tick(8);
    }
    check(s.encounter() && c.progress === c.goal && c.wrong === 1, "finish");
    return { shots, goal: c.goal, progress: c.progress, wrong: c.wrong };
  }
  if (mode === "risk") {
    const t = d().rd.target.es;
    read(false);
    tick(18);
    check(
      c.wrong === 1 &&
        c.lives === 2 &&
        d().rd.target.es === t &&
        !d().armed &&
        !c.progress,
      "wrong",
    );
    snap("miss");
    read();
    check(c.progress === 1 && d().armed && d().self.shield > 0, "retry");
    return { shots, progress: c.progress, wrong: c.wrong };
  }
  if (mode === "keys") {
    const key = (key) => {
      for (const k of ["keydown", "keyup"])
        window.dispatchEvent(new KeyboardEvent(k, { key, cancelable: true }));
    };
    key("ArrowLeft");
    key("ArrowUp");
    check(d().x === 1 && d().r === 1, "rotate");
    key(" ");
    until(() => d().turn === 1);
    check(!c.progress && !c.wrong, "key grade");
    return { shots, keys: true };
  }
  if (mode === "hold") {
    read();
    const n = d().self.count(),
      p = d().piece;
    tap(309, 455);
    check(
      d().spent && d().hold === p && d().self.count() === n + 1,
      "hold cost",
    );
    tap(309, 455);
    check(d().hold === p, "repeat");
    const i = d().self.a.findIndex((t) => t?.ttl === 5);
    check(i >= 0, "counter");
    snap("hold");
    drop();
    check(
      d().self.a.some((t) => t?.ttl === 4),
      "thaw",
    );
    return { shots, cost: d().counter };
  }
  if (mode === "split") {
    for (let i = 0; i < 4; i++) {
      place(i % 2 ? 0 : 4);
      drop();
    }
    check(d().piece.cells.length === 3, "triomino");
    tap(630, 874);
    tap(630, 874);
    check(
      d().split && d().tail?.cells.length === 2 && d().piece.cells.length === 1,
      "split",
    );
    place(1);
    snap("half");
    drop();
    place(4);
    check(d().x === 4 && d().turn === 4, "second");
    drop();
    check(d().turn === 5 && !c.progress, "placement");
    place(0);
    drop();
    check(d().piece.diamond, "diamond");
    const k = d().called;
    tap(90 + 180 * k, 782);
    check(d().declared === k, "declare");
    snap("diamond");
    drop();
    check(!d().self.a.some((t) => t?.k === k && !t.ttl), "declared clear");
    return { shots, split: true, diamond: k };
  }
  if (mode === "charge") {
    const j = Array.from({ length: 5 }, (_, i) => i).find(
      (j) => top(j)?.k === d().called,
    );
    check(j !== undefined, "start");
    place(j);
    drop();
    check(d().self.meter >= 2, "charge");
    const meter = d().self.meter;
    snap("charge");
    tap(358, 707);
    check(!d().self.meter && d().attackLevel > 0, "spend");
    tick(80);
    check(!c.progress && !c.wrong, "attack grade");
    return { shots, meter, tier: d().attackLevel };
  }
  if (mode === "rescue" || mode === "fail") {
    for (let m = 0; m < 36 && d().phase === "play"; m++) {
      if (d().second <= 0) tap(313, 451);
      if (d().piece.cells.length === 2) tap(271, 870);
      const a = d();
      let col = 0,
        best = -1e5;
      for (let j = 0; j < 5; j++) {
        const h = a.self.top(j) + (j === 0 ? 5 : 0),
          q =
            h -
            (a.called >= 0 &&
            (a.called === top(j)?.k || a.called === top(j + 1)?.k)
              ? 30
              : 0);
        if (q > best) {
          col = j;
          best = q;
        }
      }
      place(col);
      drop();
      if (d().second > 0 && !d().beats && d().phase === "play") {
        until(
          () =>
            Math.abs(d().beatAt + 0.8 - d().clock) < 0.07 ||
            d().phase !== "play",
          140,
        );
        if (d().phase === "play") {
          tap(332, 435);
          check(d().beats > 0, "rhythm");
        }
      }
    }
    check(d().phase === "rescue", "last chance");
    snap("rescue");
    const j = Array.from({ length: 6 }, (_, i) => i).find(
      (j) => (top(j)?.k === d().called) === (mode === "rescue"),
    );
    if (j === undefined) until(() => d().phase !== "rescue");
    else {
      tap(26 + 38 * j, 384);
      tap(629, 871);
    }
    check(
      d().phase === "play" &&
        c.lives === (mode === "rescue" ? 3 : 2) &&
        !c.wrong &&
        !c.progress,
      "recovery",
    );
    if (mode === "rescue") check(d().self.height() <= 6, "half");
    return { shots, lives: c.lives, beats: d().beats };
  }
  if (mode === "sprint") {
    tap(322, 216);
    check(d().phase === "sprint" && d().deadline === 30, "sprint");
    snap("rayo");
    let n = 0;
    while (d().phase === "sprint" && n++ < 70) {
      const j = Array.from({ length: 6 }, (_, i) => i).find(
        (j) => top(j)?.k === d().called,
      );
      if (j != null) place(j);
      drop();
    }
    check(
      d().phase === "play" &&
        d().match === 1 &&
        d().self.shield > 0 &&
        !c.progress &&
        !c.wrong,
      "speed reward",
    );
    return { shots, n, shield: d().self.shield };
  }
  if (mode === "ladder") tap(208, 213);
  const phases = new Set();
  const earnedCalls = new Set();
  for (let n = 0; n < 3000 && !c.over && !s.encounter(); n++) {
    const a = d();
    phases.add(a.match + "-" + a.phase);
    if (a.phase === "sprint") snap("intermission");
    if (a.phase === "won") snap("win");
    if (mode === "ladder" && (a.phase === "between" || a.phase === "won")) {
      const bit = 1 << a.level;
      check(
        (a.unlocked & bit) && (Number(localStorage.getItem(key)) & bit),
        "winning a match saves its power call",
      );
      earnedCalls.add(a.level);
    }
    if (a.march > 0) snap("invasion");
    const pt = s.solve();
    if (pt) tap(pt.x, pt.y);
    tick(8);
  }
  check(s.encounter() && c.progress === c.goal && !c.wrong, "win");
  if (mode === "ladder")
    check(
      phases.has("1-sprint") && phases.has("2-sprint") && d().match === 3 &&
        earnedCalls.size === 3,
      "ladder",
    );
  return {
    shots,
    progress: c.progress,
    goal: c.goal,
    placed: d().placed,
    phases: [...phases],
    earnedCalls: [...earnedCalls],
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
      "ward,commands,early,recall,stomp,leftStomp,rightStomp,normalPace,slowPace,red,pulse,intercept,reflect,unmatched,risk,keys,hold,charge,split,sprint,rescue,fail,ladder,replay,finish,seam"
      ).split(",")) {
        for (const level of (process.env.LEVELS || "1,2,3,4,5,6,7,8,9,10")
          .split(",")
          .map(Number)) {
          if (mode === "red" && level !== 5) continue;
          if (mode === "seam" && level !== 10) continue;
          if (mode === "stomp" && level > 5) continue;
          if (["leftStomp", "rightStomp"].includes(mode) && level !== 9) continue;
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
