// Use browser pointer events against the actual canvas. Read the construction
// plan, but never call solve(), write lesson state or skip a town transition.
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
    q.play("conecta", undefined, undefined, level);
    pack = q.session().pool().slice(0, 5);
    q.closeAll();
  }
  q.play("conecta", pack, undefined, level);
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
  // Expedition streaks can also pay coins inside the wrapped answer.
  let lessonBonus = 0;
  const answer = c.answer.bind(c);
  c.answer = (...args) => {
    const before = c.extraCoins;
    const result = answer(...args);
    lessonBonus += c.extraCoins - before;
    return result;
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
  const box = canvas.getBoundingClientRect(),
    n = d().n,
    u = 640 / n;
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
  function fire(type, j, id = 1) {
    const x = j === -2 ? 575 : j < 0 ? 120 : 40 + ((j % n) + 0.5) * u,
      y = j === -2 ? 951 : j < 0 ? 207 : 260 + (Math.floor(j / n) + 0.5) * u;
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
  function tap(j) {
    fire("down", j);
    fire("up", j);
  }
  function drag(a) {
    fire("down", a[0]);
    for (const j of a.slice(1)) {
      fire("move", j);
      tick(7);
    }
    fire("up", a.at(-1));
  }
  function wire(i) {
    const v = d(),
      p = c.progress;
    const a = v.route[i];
    drag(a);
    check(
      d().paths[i].at(-1) === a.at(-1) &&
        c.progress === p + (v.paid[i] ? 0 : 1),
      "wire " + i,
    );
    tick(28);
  }
  // Search only empty neighboring streets to reach a fault from the outside.
  function approach(v, from, goal, accept) {
    const q = [[from]],
      seen = new Set([from]);
    while (q.length) {
      const a = q.shift(),
        k = a.at(-1);
      for (const j of [k + 1, k - 1, k - n, k + n]) {
        if (
          j < 0 ||
          j >= n * n ||
          Math.abs((k % n) - (j % n)) > 1 ||
          seen.has(j)
        )
          continue;
        if (j === goal) {
          if (accept(k)) return a.concat(j);
          continue;
        }
        if (
          v.owners[j] !== -1 ||
          v.ends[j] >= 0 ||
          j === v.river ||
          j === v.bridge ||
          v.gates.some(([gate]) => gate === j)
        )
          continue;
        q.push(a.concat(j));
        seen.add(j);
      }
    }
  }
  if (mode === "load") {
    const a = d().route[0];
    for (let k = 1; k <= 4; k++) {
      for (const j of a) tap(j);
      check(
        d().heat === k % 4 && c.progress === 1 && c.correct === 1,
        "load without duplicate credit",
      );
    }
    check(!d().count && !c.wrong && c.lives === 3, "overload releases cable");
    snap("overload");
    for (let i = 0; i < 4; i++) wire(i);
    until(() => d().board === 2);
    for (let i = 0; i < 4; i++) wire(i);
    until(() => d().board === 3);
    for (let i = 0; i < 4; i++) wire(i);
    until(() => d().board === 4);
    const v = d();
    check(v.decoy >= 0, "decoy");
    tap(v.route[0][0]);
    tap(v.decoy);
    check(
      c.wrong === 1 && c.lives === 2 && c.progress === 12 && !d().paid[0],
      "decoy penalty",
    );
    snap("decoy");
    wire(0);
    check(c.correct === 13 && c.progress === 13 && d().paid[0], "recover");
    return { shots, progress: c.progress, wrong: c.wrong, overload: true };
  }
  if (mode === "snap") {
    const v = d();
    tap(-2);
    check(d().armed && heard.at(-1) === v.words[v.lamp], "bridge call");
    tap(v.route[(v.lamp + 1) % 4][0]);
    check(
      d().spent &&
        !d().armed &&
        !d().count &&
        !c.progress &&
        !c.wrong &&
        c.lives === 3,
      "single bridge loss",
    );
    tick(12);
    snap("collapsed");
    tap(-2);
    check(!d().armed, "spent");
    for (let i = 0; i < 4; i++) wire(i);
    until(() => d().board === 2);
    check(c.progress === 4, "reroute");
    return { shots, progress: c.progress };
  }
  if (mode === "portable" || mode === "cross") {
    if (mode === "portable") {
      for (let i = 0; i < 4; i++) wire(i);
      until(() => d().board === 2);
    }
    const v = d();
    check(v.spare === Number(mode === "portable"), "spare earned");
    for (let i = 0; i < 4; i++) {
      const a = v.route[i],
        fake = { ...v, owners: v.owners.slice() };
      for (const tile of a) fake.owners[tile] = i;
      for (let h = 0; h < 4; h++)
        if (h !== i && (mode !== "cross" || h === v.lamp)) {
          for (let k = 1; k + 1 < a.length; k++) {
            const j = a[k],
              step = j - a[k - 1];
            if (a[k + 1] - j !== step || j === v.bridge || j === v.river)
              continue;
            const path = approach(
              fake,
              v.route[h][0],
              j,
              (prev) => Math.abs(j - prev) !== Math.abs(step),
            );
            if (!path) continue;
            wire(i);
            if (mode === "cross") tap(-2);
            drag(path);
            check(
              d().span === j &&
                d().owners[j] === i &&
                d().paths[h].includes(j) &&
                !d().spare,
              "second crossing",
            );
            if (mode === "cross") check(d().spent && !d().armed, "cross spent");
            snap("spare");
            tap(path.at(-2));
            check(
              d().span === -1 && d().needed === v.needed && d().owners[j] === i,
              "spare release",
            );
            return { shots, portable: true, progress: c.progress };
          }
        }
    }
    throw Error("No legal second crossing on level " + level);
  }
  if (mode === "faults") {
    const flags = [];
    // Deliberately join two separate wires on an ordinary street.
    outer: for (let i = 0; i < 4; i++) {
      const v = d();
      for (let h = 0; h < 4; h++)
        if (h !== i)
          for (const j of v.route[i].slice(1, -1)) {
            const fake = { ...v, owners: v.owners.slice() };
            for (const tile of v.route[i]) fake.owners[tile] = i;
            const a = approach(fake, v.route[h][0], j, () => true);
            if (!a) continue;
            wire(i);
            drag(a);
            check(
              !d().paths[i].length &&
                !d().paths[h].length &&
                c.correct === 1 &&
                c.lives === 3 &&
                !c.wrong,
              "short",
            );
            flags.push("short");
            snap("short");
            break outer;
          }
    }
    for (let i = 0; i < 4; i++) wire(i);
    until(() => d().board === 2);
    const b = d();
    for (const a of b.route.slice(2)) {
      const path = approach(b, a[0], b.bridge, () => true);
      if (!path) continue;
      drag(path);
      check(
        d().live === -1 &&
          d().broken &&
          d().upper < 0 &&
          d().owners[b.bridge] < 0 &&
          !c.wrong &&
          c.progress === 4,
        "wrong deck",
      );
      tick(10);
      snap("fallenDeck");
      flags.push("deck");
      break;
    }
    for (let i = 0; i < 4; i++) wire(i);
    check(!d().broken, "fixed deck repaired");
    until(() => d().board === 3);
    const w = d(),
      trunk = w.route[0];
    drag(trunk.slice(0, 3));
    tap(trunk[1]);
    check(
      d().scars[trunk[2]] === 0 &&
        d().owners[trunk[2] + w.offsets[0]] === -1 &&
        !c.wrong,
      "scorch and undo",
    );
    snap("scorch");
    tap(trunk[2]);
    check(d().scars[trunk[2]] === -1 && d().count === 6, "repair both lanes");
    drag(trunk.slice(3));
    check(c.correct === 9, "repair credit");
    flags.push("scorch");
    const sample = d();
    outer: for (const [j, prev] of sample.gates) {
      for (let h = 1; h < 4; h++) {
        if (w.offsets[h]) continue;
        const path = approach(sample, w.route[h][0], j, (k) => k !== prev);
        if (!path) continue;
        drag(path);
        check(
          d().paths[h].at(-1) === path.at(-2) &&
            ["derecha", "izquierda", "arriba", "abajo"].includes(heard.at(-1)),
          "one way",
        );
        flags.push("gate");
        break outer;
      }
    }
    check(
      c.wrong === 0 && c.lives === 3 && c.progress === 9,
      "faults are not lesson errors",
    );
    return { shots, progress: c.progress, flags };
  }
  if (mode === "rail") {
    const before = d(),
      a = before.route[0].slice();
    drag(a.slice(0, 2));
    until(() => d().transfers === 1);
    const shifted = d();
    check(
      shifted.train === 0 &&
        shifted.route[0].at(-1) !== a.at(-1) &&
        heard.at(-1) === before.words[0],
      "moving house",
    );
    check(
      shifted.paths[0].join() === a.slice(0, 2).join() && !c.wrong,
      "protected wire",
    );
    snap("moving");
    for (const j of shifted.route[0].slice(2)) tap(j);
    check(c.progress === 1, "catch house");
    until(() => d().transfers === 2);
    check(
      d().train === 2 && d().paths[0].length === shifted.route[0].length,
      "second rail",
    );
    for (let i = 1; i < 4; i++) wire(i);
    check(d().wait > 0 && c.progress === 4, "rail full grid");
    return { shots, transfers: d().transfers, progress: c.progress };
  }
  if (mode === "race") {
    tap(-1);
    check(d().duel && d().racer === 0, "duel");
    until(() => d().rivalStep >= 2);
    snap("race");
    until(() => d().claimed);
    check(
      d().lost === 1 && !c.wrong && !c.progress && !c.correct,
      "rival cannot grade",
    );
    wire(0);
    wire(1);
    check(c.progress === 2 && d().won === 1 && d().lost === 1, "reclaim");
    return { shots, progress: c.progress, won: d().won, lost: d().lost };
  }
  if (mode === "duo") {
    const [a, b] = d().route;
    fire("down", a[0], 10);
    fire("down", b[0], 12);
    check(d().held === 2, "dual capture");
    for (let i = 1; i < Math.max(a.length, b.length); i++) {
      if (i < a.length) fire("move", a[i], 10);
      if (i < b.length) fire("move", b[i], 12);
      tick(14);
      if (i === 3) snap("duo");
    }
    check(
      d().twin === 1 && c.progress === 2 && heard.includes(d().words[1]),
      "simultaneous pair",
    );
    fire("up", a.at(-1), 10);
    fire("up", b.at(-1), 12);
    check(!d().held, "release");
    return { shots, twin: d().twin, progress: c.progress };
  }
  const hazards = mode === "risk";
  if (hazards) {
    until(() => d().night > 0.46);
    const dark = d().locked;
    check(dark.length && heard.includes("¡Sube el agua!"), "dark");
    snap("dark");
    tap(dark[0]);
    check(d().words.includes(heard.at(-1)), "repair voice");
    until(() => c.lives === 2);
    check(!c.wrong && !c.progress, "flood did not grade");
    const a = d().route;
    tap(a[1][0]);
    tap(a[0].at(-1));
    check(c.lives === 1 && c.wrong === 1 && !c.progress, "wrong endpoint");
  }
  let towns = 0,
    decks = 0,
    wide = 0,
    shields = 0,
    repairs = 0,
    parades = 0;
  while (c.progress < c.goal && towns < 8) {
    const v = d();
    towns++;
    check(
      v.board === towns &&
        v.count === (towns === 4 ? v.needed : 0) &&
        !v.reveal,
      "new town",
    );
    if (towns === 4)
      check(
        v.installed.filter(Boolean).length === 4 && !v.paid.some(Boolean),
        "physical repair",
      );
    const used = new Set();
    for (let i = 0; i < v.lines; i++)
      for (const j of v.route[i]) {
        check(!used.has(j) || j === v.bridge, "unique");
        used.add(j);
        if (v.offsets[i]) {
          check(!used.has(j + v.offsets[i]), "reserved lane");
          used.add(j + v.offsets[i]);
        }
      }
    check(
      used.size + v.owners.filter((x) => x === -2).length === n * n,
      "cover",
    );
    if (v.lines === 8)
      check(
        n === 9 && v.bridge >= 0 && (mode !== "small" || v.split),
        "finale",
      );
    if (v.split) {
      check(
        new Set(v.words.slice(0, 4)).size === 4 &&
          new Set(v.words.slice(4, 8)).size === 4,
        "two distinct districts",
      );
    }
    snap("town" + towns);
    const indices = Array.from({ length: v.lines }, (_, i) => i);
    const detective = towns === 4 && (mode === "clean" || mode === "risk");
    const initial = c.extraCoins - lessonBonus;
    if (detective) {
      const faults = indices.filter((i) => v.feeds[i] !== i);
      check(
        faults.length === 2 &&
          v.feeds[faults[0]] === faults[1] &&
          v.feeds[faults[1]] === faults[0],
        "crossed pair",
      );
      const order = mode === "clean" ? -1 : 1;
      indices.sort(
        (a, b) =>
          order * (Number(faults.includes(a)) - Number(faults.includes(b))),
      );
    }
    if (v.bridge >= 0 && level % 2 === 0) indices.reverse();
    if (mode === "lamp") {
      tap(-2);
      check(heard.at(-1) === v.words[v.lamp], "named crossing");
      if (v.bridge < 0) {
        check(d().armed && !d().spent, "fresh deck");
        indices.splice(indices.indexOf(v.lamp), 1);
        indices.unshift(v.lamp);
      }
    }
    for (const i of indices) {
      wire(i);
      if (detective && i === indices[1]) {
        const accurate = mode === "clean";
        check(
          d().repairs === (accurate ? 2 : 0) && d().accurate === accurate,
          "fault order",
        );
        check(
          c.extraCoins - lessonBonus === initial + (accurate ? 3 : 0),
          "detective reward",
        );
        check(
          d().feeds.filter((k, n) => k !== n).length === (accurate ? 0 : 2),
          "remaining errors",
        );
        snap("diagnosis");
      }
      if (mode === "lamp" && v.bridge < 0 && i === v.lamp) {
        check(
          d().spent && !d().armed && d().sheltered >= 0 && d().heat === 0,
          "insulation",
        );
        snap("insulation" + towns);
      }
      if (hazards && towns === 2 && i === indices[0]) {
        until(() => d().charged >= 0);
        check(heard.at(-1).startsWith("¡Cuidado"), "alert");
        snap("storm");
        if (level % 2 === 0) {
          tap(v.route[i][1]);
          check(d().shielded, "shield");
          shields++;
        }
        until(() => d().charged < 0);
        if (level % 2 === 1) {
          check(!d().paths[i].length, "strike");
          wire(i);
          repairs++;
        } else check(d().paths[i].length > 0, "shield kept wire");
        check(c.correct === 5 && c.wrong === 1, "reconnect credit");
        if (level === 1) {
          until(() => d().charged >= 0);
          tap(v.route[i][1]);
          until(() => d().strikes === 2);
          check(
            d().paths[i].length === v.route[i].length && c.correct === 5,
            "second storm",
          );
        }
      }
      if (v.offsets[i]) {
        wide++;
        for (const j of v.route[i])
          check(d().owners[j + v.offsets[i]] === i, "width");
        snap("trunk");
      }
    }
    if (v.bridge >= 0) {
      decks++;
      check(d().owners[v.bridge] === 1 && d().upper === 0, "both decks");
      snap("decks" + towns);
    }
    check(d().count === v.needed && d().wait > 0, "completion");
    if (!d().cut) {
      check(d().spare === 1, "bonus");
      until(() => d().parade === v.lines - 1);
      check(
        heard.slice(-v.lines).join() === v.words.slice(0, v.lines).join(),
        "lamp calls",
      );
      parades++;
      snap("parade" + towns);
    }
    if (c.progress < c.goal) until(() => d().board !== towns);
  }
  check(
    c.progress === c.goal &&
      c.correct === c.goal &&
      c.wrong === Number(hazards) &&
      decks >= 2 &&
      wide >= 1,
    "clear",
  );
  until(() => s.encounter());
  return {
    shots,
    towns,
    decks,
    wide,
    shields,
    repairs,
    parades,
    goal: c.goal,
    progress: c.progress,
    wrong: c.wrong,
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
        process.env.MODES ||
        "risk,clean,duo,race,small,faults,rail,load,portable,lamp,snap,cross"
      ).split(",")) {
        for (
          let level =
            mode === "small"
              ? 10
              : mode === "rail"
                ? 4
                : mode === "duo"
                  ? 6
                  : 1;
          level <= 10;
          level++
        ) {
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
