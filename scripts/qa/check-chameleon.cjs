// Solve the native vault with its guide. Complete the finale with actual
// letter-key and grid inputs using a visible-map route, without the finale guide.
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
async function play(mode) {
  const q = window.__quest,
    e = q.engine,
    canvas = e.canvas,
    g = e.g;
  let seed = 713 * 31 + 10 * 427 + "adivina".length;
  const original = Math.random;
  Math.random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  q.closeAll();
  q.play("adivina", undefined, undefined, 10);
  const c = q.session(),
    s = c.scene;
  const room = () => s.realm().chameleon;
  const shots = {},
    cues = [];
  if (mode === "audio") {
    const say = c.say.bind(c);
    c.say = (word, ...args) => {
      if (room() && typeof args[2] === "function") {
        const cue = { word, token: room().version, start: -1, end: -1 };
        const played = args[0],
          started = args[2];
        args[0] = () => {
          cue.end = performance.now();
          played();
        };
        args[2] = () => {
          cue.start = performance.now();
          started();
        };
        cues.push(cue);
      }
      say(word, ...args);
    };
  }
  function check(ok, msg) {
    if (!ok)
      throw Error(
        msg +
          " " +
          JSON.stringify({
            room: room(),
            native: room() ? undefined : s.dbg(),
            lives: c.lives,
            progress: c.progress,
          }),
      );
  }
  function tick(n) {
    for (let i = 0; i < n && !c.over; i++) {
      c.tick(1 / 60);
      s.update(1 / 60);
      c.fx.update(1 / 60);
    }
  }
  function snapshot(name) {
    g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
    s.draw(g);
    if (name) shots[name] = canvas.toDataURL("image/jpeg", 0.87).split(",")[1];
  }
  function tap(x, y) {
    const b = canvas.getBoundingClientRect();
    const clientX = b.left + (x * b.width) / 720,
      clientY = b.top + (y * b.height) / 1000;
    const hit = document.elementFromPoint(clientX, clientY);
    check(
      hit === canvas,
      "covered control at " +
        x +
        "," +
        y +
        " by " +
        hit?.textContent?.slice(0, 100),
    );
    for (const k of ["pointerdown", "pointerup"])
      canvas.dispatchEvent(
        new PointerEvent(k, {
          clientX,
          clientY,
          pointerType: "touch",
          pointerId: 1,
          buttons: k === "pointerdown" ? 1 : 0,
          bubbles: true,
          cancelable: true,
        }),
      );
  }
  const point = (i) => tap(72 + (i % 7) * 96, 270 + Math.floor(i / 7) * 73);
  function wait(ok, max = 1600, where = "timed state") {
    for (let i = 0; i < max && !ok() && !c.over; i++) tick(1);
    check(ok(), where);
  }
  const alphabet = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
  function enter(text) {
    for (const letter of text) {
      const i = alphabet.indexOf(letter);
      check(i >= 0, "letter is on the touch keyboard");
      tap(53 + (i % 9) * 76, 817 + Math.floor(i / 9) * 46);
    }
    tap(321, 958);
    tick(3);
  }
  snapshot();
  await new Promise((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(resolve)),
  );
  for (let f = 0; f < 14400 && !c.over && !room(); f += 7) {
    const input = s.solve();
    if (input) {
      s.down(input);
      if (input.to) s.move(input.to);
      s.up(input.to || input);
    }
    tick(7);
  }
  Math.random = original;
  check(
    room()?.phase === 0 && c.progress === c.goal,
    "native vault reaches the Chameleon",
  );
  const credit = c.progress,
    wrong = c.wrong;
  tick(122);
  let partial = false,
    shutter = false,
    pursuit = false,
    loss = false;
  function nextRoute(z, goal, cautious) {
    const queue = [[z.x]];
    const seen = new Set([z.x]);
    for (const path of queue) {
      const where = path.at(-1);
      if (where === goal) return path[1];
      for (const n of [where - 7, where + 7, where - 1, where + 1]) {
        const r = Math.floor(n / 7),
          column = n % 7;
        const rowBefore = Math.floor(where / 7),
          colBefore = where % 7;
        if (
          seen.has(n) ||
          !z.grid[n] ||
          z.grid[n] === "#" ||
          Math.abs(r - rowBefore) + Math.abs(column - colBefore) !== 1
        )
          continue;
        if (n === z.exit && !(z.seals === 7 && z.solved)) continue;
        const seal = z.gates.indexOf(n);
        if (seal >= 0 && !z.known[z.positions[seal]]) continue;
        if (
          cautious &&
          (z.shutters.some((door) => door.i === n && !door.open) ||
            (z.warning >= 0 &&
              (z.axis ? column : r) === z.warning &&
              n !== z.start))
        )
          continue;
        seen.add(n);
        queue.push([...path, n]);
      }
    }
  }
  function reach(goal) {
    for (let i = 0; i < 480 && !c.over && room().x !== goal; i++) {
      const z = room();
      if (z.walk > 0) {
        tick(7);
        continue;
      }
      const next = nextRoute(z, goal, true);
      if (next !== undefined) point(next);
      tick(7);
    }
    check(room().x === goal, "physical path reaches tile " + goal);
    wait(() => room().walk === 0 || c.over, 65, "arrival");
  }
  for (let phase = 0; phase < 3; phase++) {
    const initial = room();
    check(initial.phase === phase, "deduction chamber reached");
    snapshot("room-" + phase);
    if (mode === "audio") {
      const clock = performance.now();
      while (
        !cues.some((cue) => cue.token === initial.version && cue.end >= 0) &&
        performance.now() - clock < 7600
      ) {
        tick(1);
        await new Promise((resolve) => setTimeout(resolve, 16));
      }
      check(
        cues.some(
          (cue) =>
            cue.word === room().word &&
            cue.token === initial.version &&
            cue.end >= 0,
        ),
        "expected code recording actually played",
      );
    }
    if (phase === 0) {
      const near = initial.start + 1;
      reach(near);
      point(initial.gates[0]);
      tick(20);
      check(
        room().x === near && room().seals === 0,
        "closed arch cannot be clicked past",
      );
      const wrongChar = initial.secret[1] === "Q" ? "Z" : "Q";
      enter(initial.secret[0] + wrongChar.repeat(initial.secret.length - 1));
      check(
        !room().solved && room().known[0],
        "partial green confirms the first slot",
      );
      reach(initial.gates[0]);
      check(
        room().seals === 1 && !room().solved,
        "the partial deduction pays a physical seal",
      );
      partial = true;
      snapshot("unlocked-by-green");
      if (mode === "wrong") {
        const hearts = c.lives;
        const remaining = room().charges;
        const chars = [..."KXYZWFVGH"].filter(
          (value) => !initial.secret.includes(value),
        );
        for (let i = 0; i < remaining; i++)
          enter(chars[i].repeat(initial.secret.length));
        check(
          c.lives === hearts - 1 &&
            room().secret === initial.secret &&
            room().seals === 1 &&
            c.progress === credit &&
            c.wrong === wrong,
          "bad probes spend one heart and preserve code, seal and Spanish score",
        );
        loss = true;
        snapshot("false-probes");
        wait(() => !room().recover, 240);
      }
    }
    enter(initial.secret);
    check(room().solved, "correct code was entered through the real keyboard");
    if (phase === 1 && mode === "shutter") {
      const gate = initial.start - 7;
      wait(() => room().shutters.some((g) => g.i === gate && !g.open), 500);
      point(gate);
      tick(3);
      check(
        room().x === initial.start,
        "closed shutter physically stops travel",
      );
      snapshot("shutter-closed");
      wait(() => room().shutters.some((g) => g.i === gate && g.open), 500);
      point(gate);
      wait(() => room().x === gate, 100);
      check(room().x === gate, "the same shutter opens a real tile");
      shutter = true;
      snapshot("shutter-open");
    }
    for (const n of initial.gates) {
      if (!(room().seals & (1 << initial.gates.indexOf(n)))) reach(n);
    }
    check(room().seals === 7, "three seals need real visits");
    if (phase === 2) {
      wait(() => room().escaped && room().animal >= 0, 500);
      const animal = room().animal;
      wait(() => room().animal !== animal, 450);
      pursuit = true;
      snapshot("chase");
    }
    reach(initial.exit);
    if (phase < 2) {
      wait(() => room().phase === phase + 1, 520);
      tick(87);
    } else wait(() => c.over, 300);
  }
  check(
    c.endWin &&
      room().done &&
      c.progress === credit &&
      c.wrong === wrong &&
      partial &&
      pursuit,
    "clear with real deduction, keyed path and physical exit",
  );
  if (mode === "audio")
    check(
      cues.length === 3 &&
        cues.every(
          (cue, i) =>
            cue.end > cue.start && (!i || cues[i - 1].end <= cue.start),
        ),
      "three audio cues without overlap",
    );
  if (mode === "wrong") check(loss, "bad-probe path ran");
  if (mode === "shutter") check(shutter, "timed shutter path ran");
  snapshot("victory");
  return {
    credit,
    lives: c.lives,
    partial,
    pursuit,
    shutter,
    loss,
    cues,
    shots,
  };
}
(async () => {
  for (const lib of [chromium, webkit]) {
    if (process.env.BROWSER && lib.name() !== process.env.BROWSER) continue;
    const browser = await lib.launch();
    try {
      for (const mode of (process.env.MODES || "clear,wrong,shutter").split(
        ",",
      )) {
        const page = await browser.newPage({
          viewport: process.env.WIDE
            ? { width: 844, height: 390 }
            : { width: 390, height: 844 },
          hasTouch: true,
          isMobile: true,
        });
        const errors = [];
        page.on("pageerror", (error) => errors.push(error.message));
        await page.goto(process.env.PLAY_URL || "http://127.0.0.1:8123/", {
          waitUntil: "domcontentloaded",
          timeout: 60000,
        });
        await page.waitForFunction(() => window.__quest, null, {
          timeout: 60000,
        });
        if (process.env.PLAY_URL) await page.tap("#play");
        await page.evaluate(() => {
          __quest.closeAll();
          cancelAnimationFrame(__quest.engine.raf);
          Object.assign(__quest.save(), { stage: 2, gender: "boy" });
          __quest.engine.canvas.setPointerCapture = () => {};
        });
        const { shots, ...result } = await page.evaluate(play, mode);
        assert.deepEqual(errors, []);
        if (process.env.SHOTS) {
          fs.mkdirSync(process.env.SHOTS, { recursive: true });
          for (const [label, base64] of Object.entries(shots)) {
            fs.writeFileSync(
              process.env.SHOTS +
                "/" +
                [lib.name(), mode, label].join("-") +
                ".jpg",
              Buffer.from(base64, "base64"),
            );
          }
        }
        console.log(
          JSON.stringify({
            status: "PASS",
            browser: lib.name(),
            mode,
            ...result,
          }),
        );
        await page.close();
      }
    } finally {
      await browser.close();
    }
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
