const assert = require("node:assert/strict");
const { resolve, dirname } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");

function pilot(mode) {
  const quest = __quest, c = quest.session(), scene = c.scene;
  const engine = quest.engine, canvas = engine.canvas;
  cancelAnimationFrame(engine.raf);
  canvas.setPointerCapture = () => {};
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
  if (!scene.realm().active || c.progress !== c.goal) throw Error("The native course did not clear");

  const learned = [...c.practiced.values()].filter((entry) => entry.right > 0).map((entry) => entry.es);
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
  const r = () => scene.realm();
  const guide = () => scene.solve();
  const hop = () => aim(104, 854);
  const duck = () => aim(616, 854);
  const lane = (side) => aim(360 + side * 206, 743);
  function untilImpact(reason, drive) {
    const start = effects.length;
    until(() => effects.slice(start).includes("#ff8059"), 440, reason, drive);
  }
  function keys(dir) {
    for (const type of ["keydown", "keyup"])
      window.dispatchEvent(new KeyboardEvent(type, { key: dir, code: dir, bubbles: true }));
  }
  function passed(kind) {
    until(() => r().raceKind === kind, 240, "cross into the next road feature");
  }
  function reachPhase(phase, kind) {
    until(() => r().phase === phase && scene.encounter() && r().raceKind === kind, 6200,
      "reach the requested section of road", guide);
  }
  until(() => scene.encounter() && calls.length, 195, "hear the fork order");
  if (mode === "jump" || mode === "rotate") {
    until(() => r().raceDistance >= 255, 230, "advance to the jumping mark");
    hop();
    if (r().raceJump <= 0) throw Error("Touch Jump did not launch the runner");
    if (mode === "rotate") {
      for (let i = 0; i < 9; i++) tick();
      const before = r();
      window.continueRace = () => {
        const after = r();
        if (quest.session() !== c || after.raceJump !== before.raceJump ||
          after.raceDistance !== before.raceDistance) throw Error("Rotation reset the moving jump");
        passed("hazard");
      };
    } else passed("hazard");
  } else if (mode === "early") {
    hop();
    untilImpact("Jumping far before the gap still results in a crash");
    if (r().life !== 2 || r().raceKind !== "jump") throw Error("A bad jump paid boss damage or passed a gap");
  } else if (mode === "wrong") {
    reachPhase(0, "fork");
    lane(-r().raceRequested);
    untilImpact("the opposite fork collides");
    until(() => calls.length >= 2, 25, "replay the same Spanish fork");
    if (calls[0] !== calls[1] || r().raceFork >= 0 || r().life !== 2)
      throw Error("Wrong fork opened the checkpoint or replaced the word");
  } else if (mode === "keyboard") {
    keys("ArrowLeft");
    until(() => r().raceLane < -.8 && r().raceDistance >= 255, 260, "keyboard changes a real lane");
    keys("ArrowUp");
    passed("hazard");
  } else if (mode === "slide") {
    reachPhase(1, "slide");
    until(() => r().raceDistance >= 245, 250, "run to the low gate");
    duck();
    if (r().raceSlide <= 0 || r().raceJump) throw Error("The touch button did not duck");
    passed("beam");
  } else if (mode === "beam") {
    reachPhase(1, "slide");
    until(() => r().raceKind === "beam", 320, "clear the tunnel entrance", guide);
    lane(1);
    untilImpact("leaving the centered beam causes a fall");
    if (r().raceKind !== "beam" || r().life !== 2) throw Error("A missed beam counted as a win");
    until(() => r().raceKind === "fork", 480, "a centered retry crosses the same beam", guide);
  } else if (mode === "sweep") {
    reachPhase(2, "jump");
    until(() => r().raceKind === "sweep", 320, "clear the first ravine", guide);
    lane(1);
    untilImpact("the sweep reaches its visibly marked lane");
    if (r().raceKind !== "sweep" || r().life !== 3) throw Error("The sweep did not hold the same road segment");
  } else if (mode === "anchor") {
    reachPhase(2, "jump");
    until(() => r().raceFork >= 0, 500, "take the named route", guide);
    const word = r().raceWord;
    lane(0);
    untilImpact("the rival cuts through the middle lane");
    if (r().raceFork !== 2 || r().raceWord !== word || r().raceKind !== "rival" || r().raceDistance > 810)
      throw Error("A fall after the fork erased the checkpoint");
    until(() => r().life === 2, 560, "dodge and slide after the checkpoint retry", guide);
  } else if (mode === "pause") {
    const rect = canvas.getBoundingClientRect();
    function send(type) {
      canvas.dispatchEvent(new PointerEvent(type, {
        clientX: rect.x + rect.width * 104 / 720, clientY: rect.y + rect.height * .854,
        pointerId: 33, pointerType: "touch", bubbles: true, buttons: +(type !== "pointerup"),
      }));
    }
    send("pointerdown");
    window.dispatchEvent(new Event("palabra:pause"));
    send("pointerup");
    if (r().raceJump) throw Error("A stale release after pause jumped the runner");
    until(() => r().raceDistance >= 255, 240, "reach the jump mark after the pause");
    hop();
    passed("hazard");
  } else if (mode === "knockout") {
    until(() => c.over, 2500, "repeated road collisions stop the runner");
    if (c.endWin || c.lives !== 0) throw Error("Unexpected road knockout");
  } else if (mode === "voice") {
    window.nextForkOrder = () => {
      until(() => r().life === 1, 670, "complete the first named branch and finish the sector", guide);
      until(() => calls.length >= 2, 22, "announce the next fork");
      return calls.at(-1);
    };
  }
  engine.g.setTransform(engine.scale * engine.dpr, 0, 0, engine.scale * engine.dpr, 0, 0);
  scene.draw(engine.g);
  c.fx.draw(engine.g);
  return { before, progress: c.progress, correct: c.correct, wrong: c.wrong, calls, learned };
}

(async () => {
  assert.ok(process.argv[2], "Pass the standalone HTML file");
  const file = resolve(process.argv[2]), url = pathToFileURL(file);
  url.search = "?game=carriles&level=10";
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of [[390, 844], [844, 390]])
        for (const mode of (process.env.MODES || "jump,early,wrong,rotate,keyboard,slide,beam,sweep,anchor,pause,voice,knockout").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if (mode === "voice") await page.addInitScript(() => {
            window.raceClips = [];
            window.raceHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = raceHash(bytes), recorded = decode.call(this, bytes, ...args);
              recorded?.then((buffer) => sources.set(buffer, hash), () => {});
              return recorded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                raceClips.push({ hash: sources.get(this.buffer), from,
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
            await page.evaluate(() => continueRace());
          }
          if (mode === "knockout") {
            await page.evaluate(() => { window.oldRoad = __quest.session(); });
            await page.getByRole("button", { name: "Retry", exact: true }).click();
            await page.waitForFunction(() => __quest.session() !== oldRoad &&
              __quest.session()?.level === 10 && !__quest.session().scene.realm().active);
          }
          if (mode === "voice") {
            await page.getByText(result.calls[0], { exact: true }).waitFor({ timeout: 4500 });
            async function recording(word, after = 0) {
              const hash = await page.evaluate(async (word) => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator[word];
                if (!file) throw Error("Missing archived road word " + word);
                return raceHash(await (await fetch(library.url(file))).arrayBuffer());
              }, word);
              const handle = await page.waitForFunction(({ hash, after }) =>
                raceClips.find((clip) => clip.hash === hash && clip.from >= after), { hash, after }, { timeout: 7000 });
              return handle.jsonValue();
            }
            const first = await recording(result.calls[0]);
            const next = await page.evaluate(() => nextForkOrder());
            assert.notEqual(next, result.calls[0]);
            assert.ok(result.learned.includes(next));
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
