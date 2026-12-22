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
  if (!scene.realm().active || c.progress !== c.goal) throw Error("The native Aventura course did not clear");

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
  const realm = () => scene.realm();
  function post(type, x, y) {
    const box = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new PointerEvent(type, {
      clientX: box.x + x * box.width / 720, clientY: box.y + y * box.height / 1000,
      pointerId: 14, pointerType: "touch", bubbles: true, buttons: +(type !== "pointerup"),
    }));
  }
  function tap(x, y) {
    post("pointerdown", x, y);
    post("pointerup", x, y);
  }
  function guide() { scene.solve(); }
  function jumpTo(x) {
    const button = document.querySelector("#pal-thumbs.apolion button");
    if (button) {
      button.setPointerCapture = () => {};
      for (const type of ["pointerdown", "pointerup"])
        button.dispatchEvent(new PointerEvent(type, { pointerType: "touch", pointerId: 87, bubbles: true }));
    } else tap(613, 886);
    tap(x, 752);
    if (realm().apolionVY >= 0 || realm().apolionShelf >= 0) throw Error("Jump did not leave the shelf");
  }
  function ward(which) { return which ? 509 : 211; }

  until(() => scene.encounter() && calls.length, 195, "hear the named ward");
  if (mode === "jump" || mode === "rotate") {
    const initial = realm(), goal = ward(initial.apolionNamed);
    jumpTo(goal);
    until(() => realm().apolionY < 731 && realm().apolionVY < 0, 50, "pass into the high shelf on ascent");
    if (realm().apolionWard || realm().apolionShelf >= 0) throw Error("Ward powered up on ascent");
    const airborne = realm();
    const land = () => until(() => realm().apolionWard && realm().apolionShelf === 3 + initial.apolionNamed,
      80, "descend onto the named ward");
    if (mode === "rotate") {
      window.continueApolion = () => {
        if (quest.session() !== c || realm().apolionY !== airborne.apolionY || realm().apolionVY !== airborne.apolionVY)
          throw Error("Rotation reset the jump");
        land();
      };
    } else land();
  } else if (mode === "wrong") {
    jumpTo(ward(1 - realm().apolionNamed));
    until(() => calls.length >= 2, 140, "replay the word after a wrong landing");
    if (calls[0] !== calls[1] || realm().apolionWard ||
      (c.lives >= before.lives && !effects.includes("#72fcff")) || !effects.includes("#ff7958"))
      throw Error("Wrong ward did not spend protection and repeat the order");
  } else if (mode === "gap") {
    tap(251, 783);
    until(() => realm().apolionY > 881 && realm().apolionVY > 0, 140, "drop from a ledge into the gap");
    until(() => realm().apolionShelf === 1, 100, "recover on the checkpoint");
    if (!effects.includes("#ff7958") || realm().apolionWard)
      throw Error("Falling did not debit protection or moved the checkpoint");
  } else if (mode === "double") {
    until(() => realm().phase === 1 && realm().apolionWard, 2500, "reach the bridge ward", guide);
    jumpTo(360);
    let top = Infinity;
    for (let frame = 0; frame < 110 && !c.over; frame++) {
      tick();
      top = Math.min(top, realm().apolionY);
    }
    if (realm().phase !== 1 || top <= 534 || realm().apolionDoubles) throw Error("A plain jump reached the second core");
    until(() => realm().phase === 2, 2400, "a second jump reaches the bridge core", guide);
  } else if (mode === "latches") {
    until(() => realm().phase === 2 && realm().apolionWard, 4300, "arm the last ward", guide);
    until(() => realm().apolionLatches !== 0, 1100, "stomp the first hinge", guide);
    if (realm().apolionLatches === 3 || realm().life !== 1) throw Error("One latch took out the heart");
    until(() => realm().apolionLatches === 3, 1100, "land on the other hinge", guide);
    until(() => realm().life === 0, 1900, "stomp the moving heart while it is open", guide);
    if (!realm().apolionOpen || realm().apolionVY <= 0 || !realm().apolionDoubles)
      throw Error("The finish ignored the descending strike or the shutter");
  } else if (mode === "closed") {
    until(() => realm().phase === 2 && realm().apolionLatches === 3, 6100, "break both latches before trying the shutter", guide);
    until(() => {
      const predicted = (realm().apolionTime + .81) % 3.5;
      return predicted > 2.45 && predicted < 2.92;
    }, 320, "wait for a jump that will reach the closed heart");
    const where = 360 + 58 * Math.sin((realm().apolionTime + .81) * 1.56);
    jumpTo(where);
    until(() => effects.includes("#ffbd78"), 115, "a descending hit visibly bounces off the closed heart");
    if (realm().life !== 1 || !realm().apolionLatches)
      throw Error("The closed heart accepted the stomp or erased progress");
  } else if (mode === "retry") {
    for (let attempt = 0; attempt < 7 && !c.over; attempt++) {
      tap(251, 783);
      for (let i = 0; i < 170 && !c.over; i++) tick();
    }
    if (!c.over || c.endWin || c.lives !== 0) throw Error("Repeated falls did not end the run");
    window.oldApolion = c;
  } else if (mode === "thumbs") {
    const stick = document.getElementById("pal-stick"), pad = document.getElementById("pal-thumbs");
    const button = pad.querySelector("button");
    if (pad.hidden || !pad.classList.contains("apolion") ||
      [...pad.querySelectorAll("button")].filter(el => el.getClientRects().length).length !== 1)
      throw Error("The mobile joystick or jump control was hidden in the finale");
    function contact(el, type, id, right = false) {
      el.setPointerCapture = () => {};
      const b = el.getBoundingClientRect();
      el.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: "touch",
        clientX: b.x + b.width * (right ? .85 : .5), clientY: b.y + b.height / 2, bubbles: true }));
    }
    contact(stick, "pointerdown", 19, true);
    contact(button, "pointerdown", 23);
    const x = realm().apolionX;
    for (let i = 0; i < 18; i++) tick();
    if (realm().apolionY >= 858 || realm().apolionX < x + 40 || !c.held("right"))
      throw Error("Two independent contacts did not steer during the jump");
    contact(button, "pointerup", 23);
    if (!c.held("right")) throw Error("Releasing jump canceled the other thumb");
    contact(stick, "pointercancel", 19);
    if (c.held("right")) throw Error("Canceled steering contact remained held");
  } else if (mode === "native-touch") {
    window.apolionTouch = () => {
      for (let i = 0; i < 18; i++) tick();
      const r = realm();
      return { x: r.apolionX, y: r.apolionY, held: c.held("right") };
    };
  } else if (mode === "voice") {
    window.nextApolionOrder = () => {
      until(() => calls.length >= 2, 3300, "announce the next named ward", guide);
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
  url.search = "?game=aventura&level=10";
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of [[390, 844], [844, 390]])
        for (const mode of (process.env.MODES || "jump,wrong,gap,rotate,double,latches,closed,retry,thumbs,voice").split(",")) {
          if (mode === "native-touch" && lib !== chromium) continue;
          const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          if (mode === "voice") await page.addInitScript(() => {
            window.apolionClips = [];
            window.apolionHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = apolionHash(bytes), recorded = decode.call(this, bytes, ...args);
              recorded?.then((buffer) => sources.set(buffer, hash), () => {});
              return recorded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                apolionClips.push({ hash: sources.get(this.buffer), from,
                  until: from + this.buffer.duration / this.playbackRate.value });
              }
              return start.apply(this, args);
            };
          });
          await page.goto(url.href);
          await page.tap("#play");
          await page.waitForFunction(() => __quest?.session()?.scene.realm().level === 10);
          const result = await page.evaluate(pilot, mode);
          assert.equal(result.progress, result.before.progress);
          assert.equal(result.correct, result.before.correct);
          assert.equal(result.wrong, result.before.wrong);
          assert.ok(result.calls.every((word) => result.learned.includes(word)), JSON.stringify(result));
          if (mode === "rotate") {
            await page.setViewportSize({ width: height, height: width });
            await page.waitForFunction(({ width, height }) =>
              innerWidth === height && innerHeight === width, { width, height });
            await page.evaluate(() => continueApolion());
          }
          if (mode === "native-touch") {
            const cdp = await page.context().newCDPSession(page);
            const stick = await page.locator("#pal-stick").boundingBox();
            const jump = await page.locator("#pal-thumbs button").first().boundingBox();
            assert.ok(stick && jump);
            const right = { x: stick.x + stick.width * .84, y: stick.y + stick.height * .5, id: 11 };
            const up = { x: jump.x + jump.width * .5, y: jump.y + jump.height * .5, id: 13 };
            await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [right] });
            await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [right, up] });
            const flying = await page.evaluate(() => apolionTouch());
            assert.ok(flying.held && flying.x > 400 && flying.y < 858, JSON.stringify(flying));
            await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
            assert.ok(!(await page.evaluate(() => apolionTouch())).held);
          }
          if (mode === "retry") {
            await page.getByRole("button", { name: "Retry", exact: true }).last().click();
            await page.waitForFunction(() => __quest.session() !== oldApolion &&
              __quest.session()?.scene.realm().level === 10 && !__quest.session().scene.realm().active);
          }
          if (mode === "voice") {
            await page.getByText(result.calls[0], { exact: true }).waitFor({ timeout: 4500 });
            async function recording(word, after = 0) {
              const hash = await page.evaluate(async (word) => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator[word];
                if (!file) throw Error("Missing archived ward word " + word);
                return apolionHash(await (await fetch(library.url(file))).arrayBuffer());
              }, word);
              const handle = await page.waitForFunction(({ hash, after }) =>
                apolionClips.find((clip) => clip.hash === hash && clip.from >= after), { hash, after }, { timeout: 7000 });
              return handle.jsonValue();
            }
            const first = await recording(result.calls[0]);
            const next = await page.evaluate(() => nextApolionOrder());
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
