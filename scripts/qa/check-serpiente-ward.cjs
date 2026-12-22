const assert = require("node:assert/strict");
const { resolve, dirname } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");

function pilot(mode) {
  const quest = __quest, c = quest.session(), scene = c.scene;
  const engine = quest.engine, canvas = engine.canvas;
  cancelAnimationFrame(engine.raf);
  canvas.setPointerCapture = () => {};
  const learned = new Set();
  const round = c.round.bind(c);
  let pending;
  c.round = (...args) => {
    const deal = round(...args);
    pending = deal.target;
    return deal;
  };
  const answer = c.answer.bind(c);
  c.answer = (ok, x, y, word, soft) => {
    if (ok && (word || pending)) learned.add((word || pending).es);
    answer(ok, x, y, word, soft);
  };
  function tick() {
    c.tick(1 / 60);
    scene.update(1 / 60);
    c.fx.update(1 / 60);
  }
  function aim(x, y) {
    const box = canvas.getBoundingClientRect();
    for (const type of ["pointerdown", "pointerup"])
      canvas.dispatchEvent(new PointerEvent(type, {
        clientX: box.x + x * box.width / 720, clientY: box.y + y * box.height / 1000,
        pointerId: 12, pointerType: "touch", buttons: +(type === "pointerdown"), bubbles: true,
      }));
  }
  for (let frame = 0; frame < 12500 && !c.over && !scene.realm().active; frame++) {
    if (frame % 8 === 0) {
      const p = scene.solve();
      if (p) {
        scene.down(p);
        if (p.to) scene.move(p.to);
        scene.up(p.to || p);
      }
    }
    tick();
  }
  if (!scene.realm().active || c.progress !== c.goal) throw Error("The native orchard did not clear");

  const before = { progress: c.progress, wrong: c.wrong, correct: c.correct, lives: c.lives };
  const calls = [], effects = [];
  const say = c.say.bind(c), burst = c.fx.burst.bind(c.fx);
  c.say = (word, ...args) => { calls.push(word); say(word, ...args); };
  c.fx.burst = (x, y, color, n) => { effects.push(color); burst(x, y, color, n); };
  function until(test, max, reason, drive) {
    for (let i = 0; i < max && !test() && !c.over; i++) {
      if (drive && i % 6 === 0) drive();
      tick();
    }
    if (!test()) throw Error(reason + " " + JSON.stringify({ progress: c.progress,
      lives: c.lives, calls, realm: scene.realm() }));
  }
  const realm = () => scene.realm();
  function tap(cell) { aim(54 + 55 * (cell % 12), 516 + 51 * Math.floor(cell / 12)); }
  function guide() {
    const p = scene.solve();
    if (p) aim(p.x, p.y);
  }
  function enter(cell) {
    tap(cell);
    until(() => realm().snakeCell === cell, 128, "move to grid cell " + cell, () => tap(cell));
  }
  function charge() {
    for (const cell of [77, 78, 79, 67, 55, 43]) enter(cell);
    const before = realm().snakeLength;
    enter(44);
    if (!realm().charged || realm().snakeLength >= before || realm().life !== 2)
      throw Error("Named antidote must shorten a grown tail without paying boss damage");
  }
  until(() => scene.encounter() && calls.length, 175, "hear the initial antidote");
  if (realm().fruitCell !== 44) throw Error("Unexpected first antidote cell");
  if (mode === "wrong") {
    for (const cell of [64, 52, 40]) enter(cell);
    tap(28);
    until(() => effects.includes("#ff7751"), 90, "wrong fruit erupts");
    until(() => calls.length >= 2, 25, "replay the same antidote");
    if (realm().life !== 2 || realm().charged || calls[0] !== calls[1])
      throw Error("Wrong fruit charged or replaced the order");
  } else if (mode === "charge") {
    charge();
    for (const cell of [45, 33, 21, 22]) enter(cell);
    if (realm().life !== 1 || realm().snakeCell !== 22)
      throw Error("The first bite must keep the player at the contact cell");
  } else if (mode === "rotate") {
    enter(77);
    for (let i = 0; i < 8; i++) tick();
    const position = realm();
    window.continueSnake = () => {
      if (quest.session() !== c || realm().snakeBeat !== position.snakeBeat || realm().snakeCell !== position.snakeCell)
        throw Error("Rotation altered the moving snake");
      enter(78);
      if (realm().snakeLength !== 6) throw Error("The moving snack was lost on rotation");
    };
  } else if (mode === "tail") {
    for (const cell of [77, 65, 64]) enter(cell);
    tap(76);
    until(() => effects.includes("#ff7751"), 100, "self-collision happens in the four-step square");
    if (realm().snakeCell !== 76 || realm().snakeLength !== 5 || realm().life !== 2)
      throw Error("Self-collision failed to recover the starting body");
  } else if (mode === "keyboard") {
    const arrow = (kind) => window.dispatchEvent(new KeyboardEvent(kind, {
      key: "ArrowUp", code: "ArrowUp", bubbles: true,
    }));
    arrow("keydown");
    until(() => realm().snakeCell === 64, 130, "up arrow turns the snake onto the next row");
    arrow("keyup");
    // Swipe right from the center of the screen to turn back onto a horizontal lane.
    const rect = canvas.getBoundingClientRect();
    for (const [type, x] of [["pointerdown", 300], ["pointermove", 380], ["pointerup", 380]])
      canvas.dispatchEvent(new PointerEvent(type, {
        clientX: rect.x + rect.width * x / 720, clientY: rect.y + rect.height * .78,
        pointerId: 20, pointerType: "touch", buttons: +(type !== "pointerup"), bubbles: true,
      }));
    until(() => realm().snakeCell === 65, 120, "swipe turns the same grid without resetting the body");
  } else if (mode === "queue") {
    enter(77);
    tap(65);
    const rect = canvas.getBoundingClientRect();
    for (const [type, x] of [["pointerdown", 350], ["pointermove", 270], ["pointerup", 270]])
      canvas.dispatchEvent(new PointerEvent(type, {
        clientX: rect.x + rect.width * x / 720, clientY: rect.y + rect.height * .8,
        pointerId: 27, pointerType: "touch", buttons: +(type !== "pointerup"), bubbles: true,
      }));
    until(() => realm().snakeCell === 65, 100, "the first buffered turn must execute");
    until(() => realm().snakeCell === 64, 100, "the second buffered turn must execute on the next cell");
  } else if (mode === "venom") {
    for (const cell of [77, 78, 79, 80, 81, 69, 57, 45, 33]) enter(cell);
    if (realm().snakeBeat !== 9) throw Error("The test missed the venom warning window");
    tap(32);
    until(() => effects.includes("#ff7751"), 100, "the warning lane lands a venom strike");
    if (realm().snakeBeat !== 10 || realm().snakeCell !== 76 || realm().life !== 2)
      throw Error("Venom failed to return the player to the same arena order");
    until(() => calls.length >= 2, 30, "the struck player hears the same recording again");
    if (calls[0] !== calls[1]) throw Error("The venom changed the lesson word");
  } else if (mode === "plate") {
    until(() => realm().phase === 1 && realm().charged, 5100, "enter and charge the pressure room", guide);
    if (realm().bound || realm().life !== 2) throw Error("Antidote alone opened the second guardian");
    until(() => realm().bound, 2000, "both pressure plates held by the same body", guide);
    if (realm().plates !== 2 || realm().life !== 2) throw Error("The second latch ignored the body footprint");
    until(() => realm().life === 1, 1500, "strike the exposed heart after both plates", guide);
  } else if (mode === "crown") {
    until(() => realm().phase === 2 && realm().charged, 8500, "charge the final room", guide);
    if (realm().sigils || realm().life !== 3) throw Error("The antidote skipped the two seals");
    until(() => realm().sigils === 3, 2600, "thread the moving venom and both seals", guide);
    if (realm().life !== 3) throw Error("The seals skipped the physical strike");
    // The successful impact resets the seals, so sample the entry that paid damage.
    until(() => realm().life === 2, 2000, "strike the exposed crown during its opening", guide);
    if (realm().snakeCell !== 18 || !realm().crown) throw Error("Incorrect crown hit");
  } else if (mode === "knockout") {
    until(() => c.over, 3500, "repeated hedge collisions end the run", () => tap(77));
    if (c.endWin || c.lives !== 0) throw Error("Unexpected knockout result");
  } else if (mode === "voice") {
    window.nextAntidote = () => {
      charge();
      for (const cell of [45, 33, 21, 22]) enter(cell);
      until(() => calls.length >= 2, 20, "name the next antidote after a hit");
      return calls.at(-1);
    };
  }
  engine.g.setTransform(engine.scale * engine.dpr, 0, 0, engine.scale * engine.dpr, 0, 0);
  scene.draw(engine.g);
  c.fx.draw(engine.g);
  return { before, progress: c.progress, correct: c.correct, wrong: c.wrong, calls, learned: [...learned] };
}

(async () => {
  assert.ok(process.argv[2], "Pass the standalone HTML file");
  const file = resolve(process.argv[2]), url = pathToFileURL(file);
  url.search = "?game=serpiente&level=10";
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of [[390, 844], [844, 390]])
        for (const mode of (process.env.MODES || "wrong,charge,rotate,tail,keyboard,queue,venom,plate,crown,voice,knockout").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if (mode === "voice") await page.addInitScript(() => {
            window.serpentClips = [];
            window.serpentHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = serpentHash(bytes), recorded = decode.call(this, bytes, ...args);
              recorded?.then((buffer) => sources.set(buffer, hash), () => {});
              return recorded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                serpentClips.push({ hash: sources.get(this.buffer), from,
                  until: from + this.buffer.duration / this.playbackRate.value });
              }
              return start.apply(this, args);
            };
          });
          await page.goto(url.href);
          await page.tap("#play");
          await page.waitForFunction(() => __quest?.session()?.level === 10);
          const result = await page.evaluate(pilot, mode);
          assert.equal(result.progress, result.before.progress);
          assert.equal(result.correct, result.before.correct);
          assert.equal(result.wrong, result.before.wrong);
          assert.ok(result.calls.every((word) => result.learned.includes(word)), JSON.stringify(result));
          if (mode === "rotate") {
            await page.setViewportSize({ width: height, height: width });
            await page.waitForFunction(({ width, height }) =>
              innerWidth === height && innerHeight === width, { width, height });
            await page.evaluate(() => continueSnake());
          }
          if (mode === "knockout") {
            await page.evaluate(() => { window.oldOrchard = __quest.session(); });
            await page.getByRole("button", { name: "Retry", exact: true }).click();
            await page.waitForFunction(() => __quest.session() !== oldOrchard &&
              __quest.session()?.level === 10 && !__quest.session().scene.realm().active);
          }
          if (mode === "voice") {
            await page.getByText(result.calls[0], { exact: true }).waitFor({ timeout: 4500 });
            async function recording(word, after = 0) {
              const hash = await page.evaluate(async (word) => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator[word];
                if (!file) throw Error("Missing archived antidote word " + word);
                return serpentHash(await (await fetch(library.url(file))).arrayBuffer());
              }, word);
              const handle = await page.waitForFunction(({ hash, after }) =>
                serpentClips.find((clip) => clip.hash === hash && clip.from >= after), { hash, after }, { timeout: 7000 });
              return handle.jsonValue();
            }
            const first = await recording(result.calls[0]);
            const next = await page.evaluate(() => nextAntidote());
            assert.notEqual(next, result.calls[0]);
            await page.getByText(next, { exact: true }).waitFor({ timeout: 4500 });
            await recording(next, first.until - .025);
            result.recordings = [result.calls[0], next];
          }
          assert.deepEqual(errors, []);
          if (process.env.SHOTS) await page.screenshot({
            path: resolve(dirname(file), lib.name() + "-" + width + "-" + mode + ".jpg"),
          });
          console.log("PASS", lib.name(), width, mode, JSON.stringify(result));
          await page.context().close();
        }
    } finally {
      await browser.close();
    }
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
