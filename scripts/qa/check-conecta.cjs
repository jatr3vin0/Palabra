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
  if (mode === "tide" || mode === "voltage" || mode === "cool") {
    q.play("conecta", [], undefined, level);
    pack = q
      .session()
      .pool()
      .filter((w) => ["pan", "casa", "agua", "gato", "oveja"].includes(w.es));
    if (pack.length !== 5)
      throw Error("missing category fixture: " + pack.map((w) => w.es));
    q.closeAll();
  }
  if (
    [
      "narrow",
      "thick",
      "faults",
      "crew",
      "rail",
      "mixedRail",
      "portable",
      "cross",
    ].includes(mode)
  ) {
    q.play("conecta", [], undefined, level);
    const words = q.session().pool();
    const long = words.filter((w) => w.es.length >= 7);
    const short = words.filter((w) => w.es.length < 7);
    pack =
      mode === "mixedRail"
        ? [...long.slice(0, 1), ...short.slice(0, 4)]
        : mode === "faults"
          ? [...long.slice(0, 2), ...short.slice(0, 3)]
          : (mode === "thick" ? long : short).slice(0, 5);
    if (pack.length !== 5)
      throw Error("width fixture " + long.length + " / " + short.length);
    q.closeAll();
  }
  if (mode === "small") {
    q.play("conecta", [], undefined, level);
    pack = q.session().pool().slice(0, 5);
    q.closeAll();
  }
  q.play("conecta", pack ?? [], undefined, level);
  const c = q.session(),
    s = c.scene,
    d = () => s.dbg(),
    shots = {},
    heard = [],
    deadlines = new Map(),
    say = c.say.bind(c);
  c.say = (t, ...args) => {
    heard.push(t);
    if (typeof args[1] === "function") deadlines.set(t, args[1]);
    say(t, ...args);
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
    const n = d().n,
      u = 640 / n;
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
      seen = new Set([from]),
      offset = v.offsets[v.ends[from]] || 0;
    while (q.length) {
      const a = q.shift(),
        k = a.at(-1);
      const n = v.n;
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
          v.bridgeCells.includes(j) ||
          v.gates.some(([gate]) => gate === j)
        )
          continue;
        if (offset) {
          const second = j + offset;
          if (
            Math.abs((second % n) - (j % n)) +
              Math.abs(Math.floor(second / n) - Math.floor(j / n)) !==
              1 ||
            v.owners[second] !== -1 ||
            v.ends[second] >= 0 ||
            a.includes(second) ||
            a.includes(j - offset)
          )
            continue;
        }
        q.push(a.concat(j));
        seen.add(j);
      }
    }
  }
  if (mode === "festival") {
    // Let the real countdown persist across losses, without seeding storage.
    for (let run = 1; run <= 8; run++) {
      const session = q.session(),
        scene = session.scene;
      for (let frame = 0; frame < 60 * 270 && !session.over; frame++) {
        session.tick(1 / 60);
        scene.update(1 / 60);
        session.fx.update(1 / 60);
        if (scene.dbg().reveal > 0) {
          const v = scene.dbg();
          check(
            v.reveal > 11.9 && v.freeze === v.reveal && v.night === 0,
            "festival stabilizer",
          );
          check(!session.wrong && !session.progress, "festival credit");
          return { shots, run, reveal: v.reveal };
        }
      }
      check(
        session.over && !session.lives && !session.wrong,
        "natural flood loss",
      );
      q.closeAll();
      q.play("conecta", [], undefined, level);
    }
    throw Error("festival never arrived");
  }
  if (mode === "cool") {
    // Repeat one line to build load without triggering the three-line prize.
    const v = d(),
      food = v.groups.indexOf(0),
      animal = v.groups.indexOf(1);
    for (let k = 0; k < 2; k++) for (const j of v.route[food]) tap(j);
    const a = v.route[animal];
    tap(a[0]);
    check(d().overload, "hot");
    until(() => !d().overload);
    check(d().live === animal && d().heat > 0, "cool in place");
    for (const j of a.slice(1)) tap(j);
    check(
      d().paths[animal].length === a.length && c.correct === 2 && !c.wrong,
      "cooled before connection",
    );
    return { shots, progress: c.progress, cooled: true };
  }
  if (mode === "voltage") {
    const v = d();
    const expected = { pan: 0, agua: 0, gato: 1, oveja: 1, casa: 2 };
    const food = v.groups.indexOf(0),
      animal = v.groups.indexOf(1);
    check(
      food >= 0 &&
        animal >= 0 &&
        v.words.every((w, i) => expected[w] === v.groups[i]),
      "category colors",
    );
    for (let k = 0; k < 2; k++) for (const j of v.route[food]) tap(j);
    check(d().heat === 2 && d().limit === 4, "same family keeps full load");
    const a = v.route[animal];
    tap(a[0]);
    check(d().limit === 3 && d().overload, "mixed preview");
    snap("preview");
    for (const j of a.slice(1)) tap(j);
    check(
      !d().paths[animal].length &&
        d().heat === 0 &&
        c.progress === 2 &&
        !c.wrong &&
        c.lives === 3,
      "mixed overload",
    );
    snap("trip");
    wire(animal);
    check(c.correct === 2 && c.progress === 2, "no repeat credit");
    return { shots, progress: c.progress, colors: v.groups, recovered: true };
  }
  if (mode === "tide") {
    let hits = 0,
      restored = 0;
    const hurt = c.hurt.bind(c),
      grade = c.answer.bind(c);
    c.hurt = (...args) => {
      hits++;
      return hurt(...args);
    };
    c.answer = (...args) => {
      const before = c.lives;
      const result = grade(...args);
      restored += c.lives - before;
      return result;
    };
    const marks = [];
    for (let row = 1; row < n; row++) {
      until(() => d().night >= row / n);
      check(d().rows === row, "row " + row);
      marks.push(d().rows);
    }
    check(
      heard.filter((t) => t === "¡Sube el agua!").length === 3,
      "three warnings",
    );
    const v = d(),
      i = v.route.findIndex((a) => a.length >= 4);
    tap(v.route[i][0]);
    const item = c.item.bind(c),
      marksDrawn = [];
    c.item = (...args) => {
      if (
        args[2] === "w2p" &&
        args[1].es === v.words[i] &&
        v.route[i]
          .slice(1, -1)
          .includes(
            Math.floor((args[4] - 260) / u) * n +
              Math.floor((args[3] - 40) / u),
          )
      )
        marksDrawn.push(args[1].es);
      return item(...args);
    };
    s.draw(g);
    c.item = item;
    check(marksDrawn.length > 0, "picture on active route");
    snap("high");
    until(() => c.lives === 2);
    check(
      d().rows === 0 && c.wrong === 0 && c.progress === 0,
      "flood is physical",
    );
    for (let k = 0; k < 4; k++) wire(k);
    check(
      d().night === 0 &&
        c.progress === 4 &&
        hits === 1 &&
        c.lives === 2 + restored &&
        !c.wrong,
      "drained",
    );
    return {
      shots,
      marks,
      pictures: marksDrawn.length,
      hits,
      restored,
      progress: c.progress,
    };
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
    const choices = v.route.map((path) =>
      path.findIndex(
        (j) =>
          Math.abs((j % v.n) - (v.decoy % v.n)) +
            Math.abs(Math.floor(j / v.n) - Math.floor(v.decoy / v.n)) ===
          1,
      ),
    );
    const lead = choices.findIndex((index) => index >= 0);
    check(lead >= 0, "reachable decoy");
    drag([...v.route[lead].slice(0, choices[lead] + 1), v.decoy]);
    check(
      c.wrong === 1 && c.lives === 2 && c.progress === 12 && !d().paid[lead],
      "decoy penalty",
    );
    snap("decoy");
    wire(lead);
    check(c.correct === 13 && c.progress === 13 && d().paid[lead], "recover");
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
  if (mode === "bridgeRepair") {
    for (let i = 0; i < 4; i++) wire(i);
    until(() => d().board === 2);
    const { bridge, bridgeCells, route, offsets } = d();
    check(bridge >= 0 && bridgeCells.length > 0, "fixed bridge");
    const [upper, lower] = route;
    wire(1);
    wire(0);
    const lives = c.lives;
    const credit = c.progress;
    const stillLower = () =>
      d().paths[1].join() === lower.join() &&
      bridgeCells.every((j) => d().owners[j] === 1);
    check(
      d().bridgeLatched && d().upper === 0 && stillLower(),
      "folded over intact underpass",
    );
    tap(-2);
    check(
      d().bridgeLatched && d().upper === 0 && d().span < 0,
      "bridge control cannot reopen an occupied span",
    );
    snap("folded");
    tap(upper[0]);
    check(
      !d().bridgeLatched &&
        d().upper < 0 &&
        d().paths[0].length === 1 &&
        stillLower(),
      "source clears only its own upper cable before reopening",
    );
    wire(0);
    check(
      d().bridgeLatched &&
        d().upper === 0 &&
        stillLower() &&
        c.progress === credit &&
        c.lives === lives &&
        !c.wrong,
      "replacement folds with no duplicate credit or lost lower cable",
    );
    for (let i = 2; i < 4; i++) wire(i);
    check(
      c.progress === 8 && d().spare === 0 && d().span < 0,
      "one bridge at completion",
    );
    return {
      shots,
      progress: c.progress,
      upperWidth: offsets[0] ? 2 : 1,
      lowerWidth: offsets[1] ? 2 : 1,
    };
  }
  if (mode === "portable" || mode === "cross") {
    const v = d();
    check(!v.spare && v.bridge < 0, "street with no built-in bridge");
    for (let h = 0; h < 4; h++) {
      if (mode === "cross" && h !== v.lamp) continue;
      for (let i = 0; i < 4; i++) {
        if (i === h) continue;
        const a = v.route[i],
          fake = { ...v, owners: v.owners.slice() };
        if (mode === "portable") {
          for (let k = 0; k < 4; k++)
            if (k !== h) for (const j of v.route[k]) fake.owners[j] = k;
        } else for (const j of a) fake.owners[j] = i;
        for (let k = 1; k + 1 < a.length; k++) {
          const j = a[k],
            step = a[k + 1] - j;
          if (j - a[k - 1] !== step) continue;
          const path = approach(
            fake,
            v.route[h][0],
            j,
            (prev) => Math.abs(j - prev) !== Math.abs(step),
          );
          if (!path) continue;
          if (mode === "portable") {
            for (let k = 0; k < 4; k++) if (k !== h) wire(k);
            check(d().spare === 1, "spare earned without leaving town");
          } else {
            wire(i);
            tap(-2);
          }
          drag(path);
          check(
            d().span === j &&
              d().owners[j] === i &&
              d().paths[h].includes(j) &&
              !d().spare,
            "crossing",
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
    throw Error("No legal optional crossing on level " + level);
  }
  if (mode === "crew") {
    for (let board = 1; board <= 2; board++) {
      for (let i = 0; i < 4; i++) wire(i);
      until(() => d().board === board + 1);
    }
    const v = d(),
      [a, b] = v.route;
    drag([a[0], a[1], a[0]]);
    drag([b[0], b[1], b[0]]);
    check(
      d().scars[a[1]] === 0 && d().scars[b[1]] === 1,
      "separate scorch marks",
    );
    tap(a[0]);
    check(
      d().scars[a[1]] === 0 && d().scars[b[1]] === 1,
      "starting a lead must not repair a street",
    );
    check(d().crew === 1, "crew targets newest damage");
    snap("crew");
    tap(a[1]);
    check(
      c.wrong === 1 &&
        c.lives === 2 &&
        c.progress === 8 &&
        d().crew === 1 &&
        heard.at(-1) === v.words[1],
      "wrong address",
    );
    tap(b[1]);
    check(
      d().scars[b[1]] < 0 &&
        d().scars[a[1]] === 0 &&
        d().crew === 0 &&
        heard.at(-1) === v.words[0],
      "one job only",
    );
    tick(16);
    snap("travelling");
    tap(a[1]);
    check(
      d().scars[a[1]] < 0 &&
        d().crew === -1 &&
        d().paths[0][1] === a[1] &&
        c.progress === 8,
      "recover without duplicate credit",
    );
    for (const j of a.slice(2)) tap(j);
    for (let i = 1; i < 4; i++) wire(i);
    check(
      c.progress === 12 && c.wrong === 1 && c.lives === 2 && d().wait > 0,
      "resume",
    );
    return { shots, progress: c.progress, wrong: c.wrong, lives: c.lives };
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
    const k = trunk.length === 3 ? 1 : 2;
    check(w.offsets[0] !== 0, "double-width repair");
    drag([...trunk.slice(0, k + 1), trunk[k - 1]]);
    check(
      d().scars[trunk[k]] === 0 &&
        d().owners[trunk[k] + w.offsets[0]] === -1 &&
        !c.wrong,
      "scorch and undo",
    );
    snap("scorch");
    tap(trunk[k]);
    check(
      d().scars[trunk[k]] === -1 && d().count === 2 * (k + 1),
      "repair both lanes",
    );
    drag(trunk.slice(k + 1));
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
  if (mode === "mixedRail") {
    const before = d();
    check(before.offsets.some(Boolean), "mixed rail with a wide route");
    until(() => d().transfers > 0);
    const a = d();
    check(
      !a.offsets[a.train] && !a.offsets[a.train + 1],
      "both sides retain their width",
    );
    for (let i = 0; i < a.lines; i++) wire(i);
    check(d().wait > 0 && c.progress === 4, "mixed rail full grid");
    return { shots, transfers: d().transfers, progress: c.progress };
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
  if (mode === "block") {
    tap(-1);
    const v = d();
    let path;
    for (const j of v.route[0].slice(1, -1)) {
      for (let i = 1; i < 4; i++) {
        path = approach(v, v.route[i][0], j, () => true);
        if (path) break;
      }
      if (path) break;
    }
    check(path, "reachable junction");
    for (const j of path) tap(j);
    until(() => d().jam >= 0);
    const jam = d().jam,
      step = d().rivalStep;
    tick(240);
    check(
      d().jam === jam && d().rivalStep === step && !c.progress && !c.wrong,
      "rival waits",
    );
    snap("block");
    tap(path[0]);
    until(() => d().rivalStep > step);
    check(d().jam < 0, "rival resumes");
    wire(0);
    check(d().won === 1 && !d().lost && c.progress === 1, "steal");
    return { shots, jam, step, progress: c.progress };
  }
  if (mode === "detour" || mode === "late") {
    tap(-1);
    let districts = 0;
    while (c.progress < c.goal) {
      const v = d();
      const target =
        mode === "late" ? (v.lines === 8 ? 7 : 1 + (districts % 3)) : 0;
      for (let i = 0; i < target; i++) wire(i);
      const start = c.progress;
      check(
        v.duel && d().racer === target && heard.includes(v.words[target]),
        "shared call",
      );
      until(() => {
        const r = d();
        if (r.charged >= 0 && !r.shielded) tap(r.route[r.charged][0]);
        return r.claimed;
      });
      const [from, to] = v.route[target];
      drag([from, to]);
      check(
        d().paths[target].length === 1 && d().claimed && c.progress === start,
        "claimed edge must stay closed",
      );
      const [a, b] = d().bypass;
      tick(90);
      snap("blocked" + v.board);
      tap(a);
      check(d().bypassStep === 1 && !c.wrong, "bridge ascent");
      tap(b);
      check(d().bypassStep === 2 && c.progress === start, "bridge traverse");
      tap(to);
      check(d().paths[target][1] === to && !c.wrong, "bridge descent");
      for (const j of v.route[target].slice(2)) tap(j);
      check(
        c.progress === start + 1 &&
          d().lost === districts + 1 &&
          d().racer === (target + 1 === v.lines ? -1 : target + 1),
        "detour credit",
      );
      snap("bypass" + v.board);
      for (let i = target + 1; i < v.lines; i++) wire(i);
      check(d().count === v.needed && d().wait > 0, "coverage");
      districts++;
      if (c.progress < c.goal) until(() => d().board !== v.board);
    }
    until(() => s.encounter());
    check(
      c.correct === 28 && !c.wrong && d().won + districts === 28,
      "race to guardian",
    );
    return {
      shots,
      districts,
      progress: c.progress,
      won: d().won,
      lost: d().lost,
    };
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
    const v = d();
    drag([v.route[0][0], ...v.bypass, ...v.route[0].slice(1)]);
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
    const water = deadlines.get("¡Sube el agua!");
    check(water?.(1.2), "the rising water has time for the warning");
    snap("dark");
    tap(dark[0]);
    check(d().words.includes(heard.at(-1)), "repair voice");
    until(() => c.lives === 2);
    check(!c.wrong && !c.progress, "flood did not grade");
    check(!water?.(), "the flood invalidates its old recording");
    const map = d();
    let wrongRoute;
    for (let i = 0; i < map.lines && !wrongRoute; i++)
      for (let j = 0; j < map.lines && !wrongRoute; j++)
        if (i !== j)
          wrongRoute = approach(
            map,
            map.route[i][0],
            map.route[j].at(-1),
            () => true,
          );
    check(wrongRoute, "reachable wrong endpoint");
    drag(wrongRoute);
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
        check(!used.has(j) || v.bridgeCells.includes(j), "unique");
        used.add(j);
        if (v.offsets[i]) {
          check(
            !used.has(j + v.offsets[i]) ||
              v.bridgeCells.includes(j + v.offsets[i]),
            "reserved lane",
          );
          used.add(j + v.offsets[i]);
        }
      }
    check(
      used.size + v.owners.filter((x) => x === -2).length === v.n * v.n,
      "cover",
    );
    if (v.lines === 8)
      check(
        v.n === 9 && v.bridge >= 0 && (mode !== "small" || v.split),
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
        const warning = heard.at(-1);
        check(warning.startsWith("¡Cuidado"), "alert");
        const deadline = deadlines.get(warning);
        check(deadline?.(0.8) && !deadline(30), "the strike warning has a bounded audio window");
        snap("storm");
        if (level % 2 === 0) {
          tap(v.route[i][1]);
          check(d().shielded, "shield");
          check(!deadline?.(), "shielding the wire cancels delayed warning audio");
          shields++;
        }
        until(() => d().charged < 0);
        check(!deadline?.(), "the warning expires when the strike hits");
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
      const thick =
        (v.words[i].normalize("NFC").match(/\p{L}/gu)?.length ?? 0) >= 7;
      check(!!v.offsets[i] === thick, "width follows spelling");
      if (v.offsets[i]) {
        wide++;
        for (const j of v.route[i]) {
          const side = j + v.offsets[i];
          check(
            (i === 0 && v.bridgeCells.includes(side)) || d().owners[side] === i,
            "width",
          );
        }
        snap("trunk");
      }
    }
    if (v.bridge >= 0) {
      decks++;
      check(
        v.bridgeCells.every((j) => d().owners[j] === 1) &&
          d().upper === 0 &&
          d().bridgeLatched &&
          d().span < 0,
        "both decks",
      );
      snap("decks" + towns);
    }
    check(d().count === v.needed && d().wait > 0, "completion");
    if (!d().cut) {
      check(d().spare === Number(v.bridge < 0), "district bridge limit");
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
      (mode !== "narrow" || wide === 0) &&
      (mode !== "thick" || wide === c.goal),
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
  const completed = process.env.RESUME
    ? new Set(
        fs
          .readFileSync(process.env.RESUME, "utf8")
          .trim()
          .split("\n")
          .filter(Boolean)
          .map((line) => JSON.parse(line))
          .map((x) => [x.browser, x.mode, x.level].join("/")),
      )
    : new Set();
  for (const lib of [chromium, webkit]) {
    if (process.env.BROWSER && process.env.BROWSER !== lib.name()) continue;
    for (const mode of (
      process.env.MODES ||
      "festival,tide,voltage,cool,risk,clean,duo,race,detour,late,block,narrow,thick,crew,small,faults,rail,mixedRail,load,portable,lamp,snap,bridgeRepair,cross"
    ).split(",")) {
      const b = await lib.launch();
      try {
        for (
          let level =
            mode === "small"
              ? 10
              : mode === "rail" || mode === "mixedRail"
                ? 4
                : mode === "duo"
                  ? 6
                  : 1;
          level <= (mode === "festival" ? 1 : 10);
          level++
        ) {
          if (completed.has([lib.name(), mode, level].join("/"))) continue;
          // The caravan festival persists its countdown across sessions. A new
          // context isolates the unassisted cases while keeping power tests real.
          const p = await b.newPage({
              viewport: { width: 390, height: 844 },
              isMobile: true,
              hasTouch: true,
            }),
            errors = [];
          p.on("pageerror", (e) => errors.push(e.message));
          await p.goto("http://127.0.0.1:8123/", {
            waitUntil: "domcontentloaded",
            timeout: 60000,
          });
          await p.waitForFunction(() => window.__quest);
          await p.evaluate(() => {
            __quest.closeAll();
            cancelAnimationFrame(__quest.engine.raf);
            Object.assign(__quest.save(), { stage: 2, gender: "boy" });
          });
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
          await p.context().close();
          assert.deepEqual(errors, []);
          console.log(
            JSON.stringify({ browser: lib.name(), level, mode, ...result }),
          );
        }
      } finally {
        await b.close();
      }
    }
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
