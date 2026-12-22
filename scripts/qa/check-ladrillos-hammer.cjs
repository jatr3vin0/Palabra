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
  function aim(x) {
    const box = canvas.getBoundingClientRect();
    for (const type of ["pointerdown", "pointerup"])
      canvas.dispatchEvent(new PointerEvent(type, {
        clientX: box.x + x * box.width / 720, clientY: box.y + 844 * box.height / 1000,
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
  if (!scene.realm().active || c.progress !== c.goal) throw Error("The native walls did not clear");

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
  function center() { aim(360); }
  function hitFirstBrick() {
    center();
    until(() => scene.realm().ballVY < 0, 185, "the ball must actually rebound off the paddle");
    if (scene.realm().life !== 2) throw Error("Paddle contact dealt boss damage");
    until(() => scene.realm().life === 1, 125, "the centered rebound must hit the named brick");
  }
  until(() => scene.encounter() && calls.length, 175, "hear the order at the new court");
  const realm = scene.realm();
  if (realm.brickLane !== 360) throw Error("The first named brick must be in the center");
  if (mode === "wrong") {
    // From the centered opening drop, 29 units off-center sends the ball to the right brick.
    aim(331);
    until(() => effects.includes("#ff7437"), 255, "wrong brick must erupt");
    if (scene.realm().life !== 2 || scene.realm().brickWord !== realm.brickWord)
      throw Error("Wrong brick damaged the Hammer or removed the order");
    until(() => calls.length === 2, 20, "wrong delivery repeats the same Spanish order");
    if (calls[0] !== calls[1]) throw Error("The rebound played a different word");
  } else if (mode === "rally") {
    hitFirstBrick();
    until(() => calls.length === 2, 20, "announce next brick after the strike");
    if (scene.realm().ballY > 570 || scene.realm().ballVY < 0)
      throw Error("A successful strike reset the rally");
  } else if (mode === "rotate") {
    center();
    until(() => scene.realm().ballVY < 0, 185, "launch the ball before rotating");
    const bus = scene.realm();
    window.continueRally = () => {
      const after = scene.realm();
      if (quest.session() !== c || after.ballX !== bus.ballX || after.ballY !== bus.ballY ||
          after.ballVY !== bus.ballVY) throw Error("Rotation reset the rebound");
      until(() => scene.realm().life === 1, 125, "the strike wins after rotating");
    };
  } else if (mode === "knockout") {
    aim(650);
    until(() => c.over, 1200, "unattended center returns must knock out the player");
    if (c.endWin || c.lives !== 0) throw Error("Wrong knockout result");
  } else if (mode === "bank") {
    const guide = () => aim(scene.solve().x);
    until(() => scene.realm().phase === 2 && scene.realm().charged, 2600, "reach and charge the third phase", guide);
    const beforeHP = scene.realm().life;
    const deflections = () => effects.filter((color) => color === "#ffaa75").length;
    const beforeDeflections = deflections();
    const fold = (x) => 48 + Math.min(((x - 48) % 1248 + 1248) % 1248, ((48 - x) % 1248 + 1248) % 1248);
    const shootStraightAtCore = () => {
      const r = scene.realm();
      if (r.ballVY < 0) return;
      const duration = (824 - r.ballY) / r.ballVY;
      const landing = fold(r.ballX + Math.max(0, duration) * r.ballVX);
      const moment = r.courtTime + duration + (824 - 521) / 374;
      const core = 360 + 90 * Math.sin(moment * 1.8);
      const radius = r.earned ? 86 : 65;
      aim(Math.max(62, Math.min(658, landing - (core - landing) * radius / (2.38 * (824 - 521)))));
    };
    until(() => deflections() > beforeDeflections, 550, "unbanked shot must be rejected by the core", shootStraightAtCore);
    if (scene.realm().life !== beforeHP || !scene.realm().charged)
      throw Error("A straight shot dealt damage or destroyed the charged ball");
    let observedBank = false;
    until(() => scene.realm().life < beforeHP, 750, "bank an actual shot into the open core", () => {
      const r = scene.realm();
      observedBank ||= r.banked && r.ballVY < 0;
      guide();
    });
    if (!observedBank) throw Error("Boss lost health without an observed rising wall bank");
  } else if (mode === "keyboard") {
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", code: "ArrowLeft", bubbles: true }));
    for (let frame = 0; frame < 6; frame++) tick();
    window.dispatchEvent(new KeyboardEvent("keyup", { key: "ArrowLeft", code: "ArrowLeft", bubbles: true }));
    if (scene.realm().courtX > 290) throw Error("Arrow key did not move the paddle");
    hitFirstBrick();
  } else if (mode === "voice") {
    window.nextBrickOrder = () => {
      hitFirstBrick();
      until(() => calls.length === 2, 20, "announce the next brick");
      return calls[1];
    };
  }
  engine.g.setTransform(engine.scale * engine.dpr, 0, 0, engine.scale * engine.dpr, 0, 0);
  scene.draw(engine.g);
  c.fx.draw(engine.g);
  return { before, progress: c.progress, correct: c.correct, wrong: c.wrong, calls,
    learned: [...learned] };
}

(async () => {
  assert.ok(process.argv[2], "Pass the standalone HTML file");
  const file = resolve(process.argv[2]), url = pathToFileURL(file);
  url.search = "?game=ladrillos&level=10";
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of [[390, 844], [844, 390]])
        for (const mode of (process.env.MODES || "wrong,rally,rotate,knockout,voice,bank,keyboard").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if (mode === "voice") await page.addInitScript(() => {
            window.hammerClips = [];
            window.hammerHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = hammerHash(bytes), recorded = decode.call(this, bytes, ...args);
              recorded?.then((buffer) => sources.set(buffer, hash), () => {});
              return recorded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                hammerClips.push({ hash: sources.get(this.buffer), from,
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
          if (mode === "rally") {
            const nextWord = await page.evaluate(() => __quest.session().scene.realm().brickWord);
            await page.getByText(nextWord, { exact: true }).waitFor({ timeout: 4500 });
          }
          if (mode === "rotate") {
            await page.setViewportSize({ width: height, height: width });
            await page.waitForFunction(({ width, height }) =>
              innerWidth === height && innerHeight === width, { width, height });
            await page.evaluate(() => continueRally());
          }
          if (mode === "knockout") {
            await page.evaluate(() => { window.oldCourt = __quest.session(); });
            await page.getByRole("button", { name: "Retry", exact: true }).click();
            await page.waitForFunction(() => __quest.session() !== oldCourt &&
              __quest.session()?.level === 10 && !__quest.session().scene.realm().active);
          }
          if (mode === "voice") {
            await page.getByText(result.calls[0], { exact: true }).waitFor({ timeout: 4500 });
            async function recording(word, after = 0) {
              const hash = await page.evaluate(async (word) => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator[word];
                if (!file) throw Error("Missing archived brick word " + word);
                return hammerHash(await (await fetch(library.url(file))).arrayBuffer());
              }, word);
              const handle = await page.waitForFunction(({ hash, after }) =>
                hammerClips.find((clip) => clip.hash === hash && clip.from >= after), { hash, after }, { timeout: 7000 });
              return handle.jsonValue();
            }
            const first = await recording(result.calls[0]);
            const next = await page.evaluate(() => nextBrickOrder());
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
