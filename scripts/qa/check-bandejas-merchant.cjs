const { chromium, webkit } = require("playwright");
const { resolve, dirname } = require("node:path");
const { pathToFileURL } = require("node:url");
const assert = require("node:assert/strict");

// The guide gets to the final encounter; the market routes below steer
// through the visible belts and docks without using the boss solver.
function scenario(mode) {
  const c = __quest.session(), scene = c.scene, engine = __quest.engine;
  const canvas = engine.canvas, words = new Set();
  cancelAnimationFrame(engine.raf);
  canvas.setPointerCapture = () => {};
  const answer = c.answer.bind(c);
  c.answer = (ok, x, y, word, soft) => {
    if (ok && word) words.add(word.es);
    answer(ok, x, y, word, soft);
  };
  function tick() {
    c.tick(1 / 60);
    scene.update(1 / 60);
    c.fx.update(1 / 60);
  }
  function aim(x, y) {
    const box = canvas.getBoundingClientRect();
    for (const e of ["pointerdown", "pointerup"])
      canvas.dispatchEvent(new PointerEvent(e, {
        clientX: box.left + x * box.width / 720, clientY: box.top + y * box.height / 1000,
        pointerType: "touch", pointerId: 33, buttons: +(e === "pointerdown"), bubbles: true,
      }));
  }
  for (let i = 0; i < 12500 && !scene.realm().active && !c.over; i++) {
    if (i % 8 === 0) {
      const p = scene.solve();
      if (p) {
        scene.down(p);
        if (p.to) scene.move(p.to);
        scene.up(p.to || p);
      }
    }
    tick();
  }
  if (!scene.realm().active || c.progress !== c.goal) throw Error("Native orders did not clear");
  const before = { progress: c.progress, correct: c.correct, wrong: c.wrong, coins: c.extraCoins };
  const calls = [], effects = [];
  const say = c.say.bind(c), burst = c.fx.burst.bind(c.fx);
  c.say = (s, ...args) => { calls.push(s); say(s, ...args); };
  c.fx.burst = (x, y, color, count) => { effects.push(color); burst(x, y, color, count); };
  function wait(test, max, name, drive) {
    for (let i = 0; i < max && !test() && !c.over; i++) {
      if (drive && i % 6 === 0) drive(scene.realm());
      tick();
    }
    if (!test()) throw Error(name + " " + JSON.stringify({ realm: scene.realm(), lives: c.lives, calls }));
  }
  const go = (x, y) => () => aim(x, y);
  const lanes = [592, 704, 816], rates = [129, 158, 183];
  const follow = (lane, order) => (r) => {
    const distance = (r.marketTime * rates[r.phase] + lane * 157 + order * 91) % 508;
    aim((r.phase + lane) % 2 ? 614 - distance : 106 + distance, lanes[lane]);
  };
  function pickup(lane, order) {
    wait(() => scene.encounter() && !scene.realm().listening, 185, "order release");
    wait(() => scene.realm().cargo === lane, 180, "pick from the named belt", follow(lane, order));
  }
  function dispatch(previous, goTo) {
    wait(() => scene.realm().phase > previous.phase || scene.realm().life < previous.life,
      260, "physical dispatch pays a hit", goTo);
  }
  wait(() => scene.encounter() && calls.length >= 2, 175, "opening order");
  if (mode === "reject") {
    wait(() => !scene.realm().listening, 160, "first release");
    wait(() => effects.includes("#ff7847"), 210, "wrong stock must make a visible return", follow(0, 1));
    if (scene.realm().cargo !== -1 || scene.realm().life !== 3) throw Error("Incorrect stock advanced");
    wait(() => calls.length >= 4, 24, "wrong crate repeats its order");
    if (calls[1] !== calls[3]) throw Error("A wrong choice replaced the order");
    pickup(1, 1);
    dispatch(scene.realm(), go(575, 885));
  } else if (mode === "knockout") {
    aim(55, 890);
    wait(() => c.over, 12500, "unserved orders can lose");
    if (c.endWin || c.lives !== 0) throw Error("Knockout was not a loss");
  } else if (mode === "rotate") {
    pickup(1, 1);
    window.marketAfterRotation = () => {
      if (__quest.session() !== c || scene.realm().cargo !== 1) throw Error("Rotation dropped the crate");
      dispatch(scene.realm(), go(575, 885));
      if (c.progress !== before.progress || c.wrong !== before.wrong) throw Error("Rotation changed credits");
    };
  } else if (mode === "finish") {
    let phases = 0, checked = false, blockedGate = false, held = false;
    for (let order = 1; order <= 12 && !c.over; order++) {
      wait(() => scene.encounter(), 175, "next trader phase");
      const r = scene.realm();
      phases |= 1 << r.phase;
      pickup(order % 3, order);
      const bay = order % 2 ? 575 : 145;
      if (r.phase === 1) {
        if (!checked) {
          aim(bay, 885);
          for (let i = 0; i < 60 && !c.over; i++) tick();
          if (scene.realm().scanning || scene.realm().life !== r.life)
            throw Error("The unscanned crate was accepted");
          checked = true;
        }
        wait(() => scene.realm().scanning, 165, "inspector scanner", go(720 - bay, 649));
        if (!blockedGate) {
          aim(bay, 823);
          for (let i = 0; i < 65 && !c.over; i++) tick();
          wait(() => !scene.realm().gated, 155, "inspection gate opens");
          wait(() => scene.realm().gated, 155, "inspection gate closes");
          aim(bay, 885);
          for (let i = 0; i < 24 && !c.over; i++) tick();
          if (!scene.realm().gated || scene.realm().life !== r.life ||
              scene.realm().cargo !== order % 3)
            throw Error("The shutter let a scanned crate through while closed");
          blockedGate = true;
        }
      }
      if (r.phase === 2) {
        wait(() => scene.realm().packed === 1, 170, "first ingredient staged", go(360, 881));
        if (scene.realm().life !== r.life) throw Error("One packed crate damaged the merchant");
        pickup((order % 3 + 1 + order % 2) % 3, order);
        wait(() => scene.realm().packed === 2, 170, "second ingredient staged", go(360, 881));
        held = true;
      }
      dispatch(r, r.phase === 2
        ? (state) => aim((order % 2 ? 508 : 212) + Math.sin(state.marketTime * 1.8) * 83, 525)
        : go(bay, 885));
      if (scene.realm().phase === 2 && scene.realm().life === 0) break;
    }
    wait(() => c.over, 145, "the whole market ended");
    if (!c.endWin || phases !== 7 || !checked || !blockedGate || !held || c.extraCoins < before.coins + 9)
      throw Error("The three clear rewards did not complete");
  }
  engine.g.setTransform(engine.scale * engine.dpr, 0, 0, engine.scale * engine.dpr, 0, 0);
  scene.draw(engine.g);
  c.fx.draw(engine.g);
  return { before, progress: c.progress, correct: c.correct, wrong: c.wrong, calls, won: c.endWin, words: [...words] };
}

(async () => {
  assert.ok(process.argv[2], "Pass a standalone HTML file");
  const file = resolve(process.argv[2]), url = pathToFileURL(file);
  url.search = "?game=bandejas&level=10";
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of [[390, 844], [844, 390]])
        for (const mode of (process.env.MODES || "reject,finish,knockout,rotate,voice").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if (mode === "voice") await page.addInitScript(() => {
            window.marketClips = [];
            window.marketHash = (bytes) => {
              let hash = 2166136261;
              for (const v of new Uint8Array(bytes)) hash = Math.imul(hash ^ v, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = marketHash(bytes), decoded = decode.call(this, bytes, ...args);
              decoded?.then((buffer) => sources.set(buffer, hash), () => {});
              return decoded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                marketClips.push({ hash: sources.get(this.buffer),
                  from, until: from + this.buffer.duration / this.playbackRate.value });
              }
              return start.apply(this, args);
            };
          });
          await page.goto(url.href);
          await page.tap("#play");
          await page.waitForFunction(() => __quest?.session()?.level === 10);
          const result = await page.evaluate(scenario, mode);
          assert.equal(result.progress, result.before.progress);
          assert.equal(result.correct, result.before.correct);
          assert.equal(result.wrong, result.before.wrong);
          assert.ok(result.words.includes(result.calls[1]));
          if (mode === "voice") {
            const hashes = await page.evaluate(async (lines) => {
              const library = await window.__clipBoot;
              return Promise.all(lines.map(async (text) => {
                const file = library.manifest.clips.narrator[text];
                if (!file) throw Error("Missing archive order recording " + text);
                return marketHash(await (await fetch(library.url(file))).arrayBuffer());
              }));
            }, result.calls.slice(0, 2));
            const handle = await page.waitForFunction(([first, second]) => {
              const a = marketClips.find((clip) => clip.hash === first);
              const b = a && marketClips.find((clip) => clip.hash === second && clip.from >= a.from);
              return a && b ? [a, b] : null;
            }, hashes, { timeout: 7500 });
            const [prefix, item] = await handle.jsonValue();
            assert.ok(item.from >= prefix.until - .025, "Quiero overlaps the item");
            result.recordings = result.calls.slice(0, 2);
          }
          if (mode === "rotate") {
            await page.setViewportSize({ width: height, height: width });
            await page.waitForFunction(({ width, height }) =>
              innerWidth === height && innerHeight === width, { width, height });
            await page.evaluate(() => marketAfterRotation());
          }
          if (mode === "knockout") {
            await page.evaluate(() => { window.previousMarket = __quest.session(); });
            await page.getByRole("button", { name: "Retry", exact: true }).click();
            await page.waitForFunction(() => __quest.session() !== previousMarket &&
              __quest.session()?.level === 10 && !__quest.session().scene.realm().active);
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
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
