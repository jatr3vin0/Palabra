const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const { dirname, resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

// Use the solver only to set up the arena. Each card selection in the
// encounter is a browser canvas event at an expected screen position.
function trial(mode) {
  const c = __quest.session(), scene = c.scene, engine = __quest.engine;
  const canvas = engine.canvas;
  cancelAnimationFrame(engine.raf);
  canvas.setPointerCapture = () => {};
  const earned = new Set(), trace = [];
  const answer = c.answer.bind(c);
  c.answer = (ok, x, y, word, soft) => {
    if (ok && word) earned.add(word.es);
    answer(ok, x, y, word, soft);
  };
  function tick() {
    c.tick(1 / 60);
    scene.update(1 / 60);
    c.fx.update(1 / 60);
  }
  function aim(x, y) {
    const box = canvas.getBoundingClientRect();
    const { phase, reflections, mirrorTime } = scene.realm();
    trace.push({ x, y, phase, reflections, mirrorTime });
    for (const type of ["pointerdown", "pointerup"])
      canvas.dispatchEvent(new PointerEvent(type, {
        clientX: box.x + x * box.width / 720,
        clientY: box.y + y * box.height / 1000,
        pointerId: 23, pointerType: "touch", buttons: +(type === "pointerdown"), bubbles: true,
      }));
  }
  for (let i = 0; i < 12000 && !c.over && !scene.realm().active; i++) {
    if (i % 8 === 0) {
      const point = scene.solve();
      if (point) {
        scene.down(point);
        if (point.to) scene.move(point.to);
        scene.up(point.to || point);
      }
    }
    tick();
  }
  if (!scene.realm().active || c.progress !== c.goal) throw Error("Native room did not clear");
  const before = { progress: c.progress, wrong: c.wrong, lives: c.lives, coins: c.extraCoins };
  const effects = [], cues = [];
  const burst = c.fx.burst.bind(c.fx), say = c.say.bind(c);
  c.fx.burst = (x, y, tint, count) => {
    effects.push(tint);
    burst(x, y, tint, count);
  };
  c.say = (text, ...args) => { cues.push(text); say(text, ...args); };
  function wait(check, frames, why) {
    for (let i = 0; i < frames && !check() && !c.over; i++) tick();
    if (!check()) throw Error(why + " " + JSON.stringify({ realm: scene.realm(), lives: c.lives, over: c.over, trace: trace.slice(-12) }));
  }
  const layouts = [[0, 4, 6, 7, 1, 3], [4, 0, 7, 3, 6, 1], [4, 8, 0, 6, 2, 5, 1, 7, 3]];
  const rows = [[619, 810], [619, 810], [585, 707, 829]];
  function placement(phase, deal, set) {
    const here = layouts[phase], ys = rows[phase];
    return here.map((_, i) => {
      const face = here[(i + deal) % here.length];
      const row = Math.floor(i / 3);
      const shift = phase && row === (deal + phase) % ys.length ? (deal % 2 ? 1 : 2) : 0;
      return { x: 157 + 203 * ((i + shift) % 3), y: ys[row], face };
    }).filter(({ face }) => Math.floor(face / 3) === set);
  }
  function observe() {
    wait(() => scene.encounter() && !scene.realm().observing, 205, "mirror preview ended");
  }
  function visit(point, expected) {
    aim(point.x, point.y);
    wait(() => scene.realm().reflections === expected, 90, "mirror selection " + expected);
  }
  function complete(deal, set = deal % 3) {
    const r = scene.realm(), cards = placement(r.phase, deal, set);
    for (let i = 0; i < cards.length - 1; i++) {
      visit(cards[i], i + 1);
      if (scene.realm().life !== r.life) throw Error("Twin took damage before the set was complete");
    }
    const last = cards.at(-1);
    aim(last.x, last.y);
    wait(() => scene.realm().phase !== r.phase || scene.realm().life < r.life,
      125, "full set hit the twin");
  }

  if (mode === "recover") {
    observe();
    const good = placement(0, 1, 1), decoy = placement(0, 1, 2)[0];
    const hp = scene.realm().life;
    visit(good[0], 1);
    aim(decoy.x, decoy.y);
    wait(() => effects.includes("#ff7846") && scene.realm().reflections === 0, 90, "wrong reflection cracked");
    if (scene.realm().life !== hp) throw Error("A mismatch damaged the twin");
    observe();
    complete(1, 1);
  } else if (mode === "keyboard") {
    observe();
    if (scene.realm().reflections) throw Error("Standing over a card preselected it");
    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    window.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter", bubbles: true }));
    wait(() => scene.realm().reflections === 1, 45, "Enter chooses the mirror under the player");
  } else if (mode === "ward") {
    if (!scene.realm().decoy) throw Error("The completed room did not grant its reflection");
    aim(360, 810);
    wait(() => effects.includes("#b6d1ff") && !scene.realm().decoy, 530, "a shard hit the earned reflection");
    if (c.lives !== before.lives) throw Error("The intercepted shard cost a heart");
  } else if (mode === "knockout") {
    aim(58, 894);
    wait(() => c.over, 10000, "the encounter times out and defeats an idle player");
    if (c.endWin || c.lives !== 0) throw Error("The knockout result was wrong");
  } else if (mode === "rotate") {
    observe();
    const pair = placement(0, 1, 1);
    visit(pair[0], 1);
    window.continueTwinsAfterRotation = () => {
      if (__quest.session() !== c || scene.realm().reflections !== 1) throw Error("Rotation lost the first mirror");
      aim(pair[1].x, pair[1].y);
      wait(() => scene.realm().life < 3, 130, "the second mirror after rotation");
      if (c.progress !== before.progress || c.wrong !== before.wrong)
        throw Error("Rotation changed Spanish credit");
    };
  } else if (mode === "voice") {
    observe();
    visit(placement(0, 1, 1)[0], 1);
    window.secondReflection = () => {
      const other = placement(0, 1, 1)[1];
      aim(other.x, other.y);
      wait(() => scene.realm().reflections === 0, 120, "second mirror releases the echo");
      observe();
      visit(placement(0, 2, 2)[0], 1);
      return cues.at(-1);
    };
  } else {
    let seen = 0;
    for (let deal = 1; deal <= 12 && !c.over; deal++) {
      observe();
      seen |= 1 << scene.realm().phase;
      complete(deal);
      if (scene.realm().phase === 2 && scene.realm().life === 0) break;
    }
    wait(() => c.over, 150, "final results");
    if (seen !== 7 || !c.endWin || !effects.includes("#8cffda") || c.extraCoins < before.coins + 9)
      throw Error("The full fight did not grant its three rewards");
  }
  engine.g.setTransform(engine.scale * engine.dpr, 0, 0, engine.scale * engine.dpr, 0, 0);
  scene.draw(engine.g);
  c.fx.draw(engine.g);
  return { before, progress: c.progress, wrong: c.wrong, won: c.endWin,
    phase: scene.realm().phase, first: cues[0], cues, seenWords: [...earned] };
}

(async () => {
  assert.ok(process.argv[2], "Pass the standalone HTML file");
  const file = resolve(process.argv[2]), url = pathToFileURL(file);
  url.search = "?game=parejas&level=10";
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of [[390, 844], [844, 390]])
        for (const mode of (process.env.MODES || "recover,keyboard,ward,knockout,finish,voice,rotate").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if (mode === "voice") await page.addInitScript(() => {
            window.echoClips = [];
            window.echoHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const buffers = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...opts) {
              const hash = echoHash(bytes), decoded = decode.call(this, bytes, ...opts);
              decoded?.then((buffer) => buffers.set(buffer, hash), () => {});
              return decoded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...opts) {
              if (buffers.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const time = this.context.currentTime;
                echoClips.push({ hash: buffers.get(this.buffer), time,
                  end: time + this.buffer.duration / this.playbackRate.value });
              }
              return start.apply(this, opts);
            };
          });
          await page.goto(url.href);
          await page.tap("#play");
          await page.waitForFunction(() => __quest?.session()?.level === 10);
          const result = await page.evaluate(trial, mode);
          assert.equal(result.progress, result.before.progress);
          assert.equal(result.wrong, result.before.wrong);
          assert.ok(result.cues.every((word) => result.seenWords.includes(word)));
          if (mode === "voice") {
            async function recording(word) {
              const hash = await page.evaluate(async (word) => {
                const lib = await window.__clipBoot;
                const clip = lib.manifest.clips.narrator[word];
                if (!clip) throw Error("Missing archived word " + word);
                return echoHash(await (await fetch(lib.url(clip))).arrayBuffer());
              }, word);
              const handle = await page.waitForFunction((hash) =>
                echoClips.find((clip) => clip.hash === hash), hash, { timeout: 4500 })
                .catch(async (error) => {
                  const clips = await page.evaluate(() => echoClips);
                  throw Error(word + " did not play in time: " + JSON.stringify(clips) + " " + error.message);
                });
              return handle.jsonValue();
            }
            const first = await recording(result.first), secondWord = await page.evaluate(() => secondReflection());
            assert.notEqual(result.first, secondWord);
            const second = await recording(secondWord);
            assert.ok(second.time >= first.end - .025, "the two archived voices overlap");
            result.recordings = [result.first, secondWord];
          }
          if (mode === "rotate") {
            await page.setViewportSize({ width: height, height: width });
            await page.waitForFunction(({ width, height }) =>
              innerWidth === height && innerHeight === width, { width, height });
            await page.evaluate(() => continueTwinsAfterRotation());
          }
          if (mode === "knockout") {
            await page.evaluate(() => { window.oldParejas = __quest.session(); });
            await page.getByRole("button", { name: "Retry", exact: true }).click();
            await page.waitForFunction(() => __quest.session() && __quest.session() !== oldParejas &&
              __quest.session().level === 10 && !__quest.session().scene.realm().active);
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
