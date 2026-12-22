const assert = require("node:assert/strict");
const { resolve, dirname } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");

function pilot({ mode, pointer }) {
  const q = __quest, c = q.session(), scene = c.scene, canvas = q.engine.canvas;
  const realm = () => scene.realm(), state = () => realm().iron;
  cancelAnimationFrame(q.engine.raf);
  canvas.setPointerCapture = () => {};
  const calls = [], effects = [], orders = new Map();
  function tick() {
    c.tick(1 / 60);
    scene.update(1 / 60);
    c.fx.update(1 / 60);
  }
  function guide() {
    const p = scene.solve();
    if (!p) return;
    scene.down(p);
    if (p.to) scene.move(p.to);
    scene.up(p.to || p);
  }
  function until(test, max, reason, drive) {
    for (let i = 0; i < max && !test() && !c.over; i++) {
      if (drive && i % 6 === 0) drive();
      tick();
    }
    if (!test()) throw Error(reason + " " + JSON.stringify({ lives: c.lives, calls, state: state() }));
  }
  if (mode === "backlog") {
    const finish = c.finish.bind(c);
    c.finish = (won) => {
      if (won && !realm().active) for (let i = 0; i < 12; i++) c.say("mil", () => {});
      finish(won);
    };
  }
  until(() => realm().active, 18500, "finish the native campaign before the Iron Circle", guide);
  if (c.progress !== c.goal) throw Error("The Iron Circle opened before all earlier words");
  const before = { progress: c.progress, correct: c.correct, wrong: c.wrong, lives: c.lives };
  const learned = [...c.practiced.values()].filter(entry => entry.right > 0).map(entry => entry.es);
  const say = c.say.bind(c), burst = c.fx.burst.bind(c.fx);
  c.say = (word, ...args) => {
    calls.push(word);
    if (state()?.word === word && !orders.has(word)) {
      orders.set(word, realm().phase);
      if (orders.size === 1) window.ironFirstCue = performance.now();
    }
    if (mode !== "silent") say(word, ...args);
  };
  c.fx.burst = (x, y, paint, n) => { effects.push(paint); burst(x, y, paint, n); };
  function post(type, x, y, pointerId = 21) {
    const box = canvas.getBoundingClientRect();
    canvas.dispatchEvent(new PointerEvent(type, {
      clientX: box.x + x / 720 * box.width, clientY: box.y + y / 1000 * box.height,
      pointerId, pointerType: pointer, bubbles: true, buttons: +(type === "pointerdown" || type === "pointermove"),
    }));
  }
  function tap(x, y) { post("pointerdown", x, y); post("pointerup", x, y); }
  function key(type, key, code) { window.dispatchEvent(new KeyboardEvent(type, { key, code, bubbles:true })); }
  function ready() { until(() => state().ready, 400, "hear the live order or read the fallback"); }
  function enter(phase) {
    until(() => realm().phase === phase && state().time > .1, 6400, "enter phase " + phase, guide);
  }
  function approach(target, x = 270, lane = 0) {
    until(() => Math.abs(state().pilot.y - target().y) < 19 && Math.abs(state().pilot.x - x) < 25,
      260, "line up the correct flight lane " + lane, () => tap(x, target().y));
  }
  until(() => scene.encounter() && orders.size === 1, 310, "dispatch the first live order");
  if (mode === "rear") {
    key("keydown","ArrowLeft","ArrowLeft");
    until(() => state().pilot.x < 41, 200, "reach the fully usable rear edge");
    key("keyup","ArrowLeft","ArrowLeft");
    if (state().pod.x - state().pilot.x < 51) throw Error("The equipped module did not stay with the ship");
  } else if (mode === "dock" || mode === "rotate") {
    ready();
    tap(360,930); tick();
    if (state().side !== -1 || state().pilot.x - state().pod.x < 51) throw Error("Docking did not put the module behind the ship");
    key("keydown", " ", "Space"); key("keyup", " ", "Space");
    const launch = state();
    if (launch.podMode!==1 || launch.launchCount!==1) throw Error("Launch must start an independent physical flight");
    function continueFlight() {
      const later = state();
      if (q.session()!==c || later.time!==launch.time || later.pod.x!==launch.pod.x || later.side!==-1)
        throw Error("The same session and launched pod must survive the orientation change");
      until(() => state().pod.x > launch.pod.x + 70, 55, "the launched pod moves ahead of the ship");
      tap(120,930);
      until(() => state().podMode === 0, 190, "recall and dock the actual travelling module");
      if (state().pilot.x - state().pod.x < 51) throw Error("Recalled module lost its rear docking point");
    }
    if (mode==="rotate") window.continueIron = continueFlight;
    else continueFlight();
  } else if (mode === "wrong") {
    ready();
    const initial=state(), wrong=1-initial.named;
    const port=() => {
      const {time,pilot}=state(), next=time+(507-pilot.x-58)/635+.04;
      return {y:wrong?654+44*Math.cos(next*1.31):393+49*Math.sin(next*1.17)};
    };
    approach(port,270,wrong);
    tap(120,930);
    until(() => c.lives < before.lives, 210, "the other shutter intercepts the physical pod and costs a life");
    if (state().inner || state().word!==initial.word || c.lives!==before.lives-1 ||
      !effects.includes("#ff8874")) throw Error("Wrong lock altered the active word or qualified the shutter");
    enter(1);
    if (calls.filter(word=>word===initial.word).length < 2) throw Error("Wrong gate did not announce the same order again");
  } else if (mode === "kits") {
    enter(1); ready();
    const rack=() => {
      const s = state(), p=s.crates[s.orderKit];
      tap(p.x,p.y);
    };
    until(() => state().kit === 0, 260, "fly into the moving Guiado kit", rack);
    until(() => state().missiles.some(m => m.type===1), 130, "watch the guided missile launch");
    const initialRange=state().missiles.find(m=>m.type===1).y;
    until(() => state().missiles.some(m => m.type===1&&Math.abs(m.y-initialRange)>13), 155, "the guided weapon adjusts vertically");
    until(() => state().guided>0&&state().rack, 270, "guided impact powers the high relay");
    ready();
    until(() => state().kit===1, 300, "fly into the second called rack",rack);
    until(() => state().missiles.some(m=>m.type===2&&m.y>790), 220, "the terrain missile reaches the floor");
    if (state().vent || state().floor) throw Error("The floor circuit lit before the missile climbed to the vent");
    until(() => state().vent&&state().floor===1, 350, "ground missile climbs and hits the physical vent");
    enter(2);
  } else if (mode === "charge") {
    enter(2); ready();
    until(() => state().open > 0, 2100, "use the rear module on the named moving iris",guide);
    const initial=state();
    if (initial.side!==-1 || initial.shell<3) throw Error("Opening the iris caused damage without a charge");
    window.dispatchEvent(new Event("palabra:pause"));
    post("pointerdown",600,930);
    if (!state().holding || state().count) throw Error("Charge did not start fresh on pointer down");
    until(() => state().count === 3, 180, "hold the charge past the three tiers");
    const wind=state();
    post("pointerup",600,930);
    if (state().holding || state().shots!==wind.shots+1)
      throw Error("Releasing Charge did not emit exactly one powered projectile");
    until(() => state().missiles.some(m=>m.type===3), 75, "see the live charged projectile");
    until(() => state().exit, 4200, "land three charged hits to open the dock", guide);
    if (c.over || state().shell) throw Error("The first open dock was not a playable extraction");
    until(() => c.over && c.endWin, 1600, "fly the ship into the exit dock", guide);
  } else if (mode === "silent") {
    if (state().ready || state().shown || state().heard) throw Error("No listening window");
    ready();
    if (!state().shown || state().heard || state().time<1.43) throw Error("Silent play never received the written target");
    enter(1);
  } else if (mode === "retry") {
    until(() => c.over, 23500, "leave the ship in a live barrage until a loss");
    if (c.endWin || c.lives || !effects.includes("#ff8874")) throw Error("The active battle did not lose a life and end");
    window.oldIron = c;
  } else if (mode === "voice" || mode === "backlog" || mode === "countVoice") {
    window.ironVoiceState = () => ({ calls, state: state(), phase: realm().phase });
    window.nextIronOrder = (number) => {
      until(() => orders.size >= number, 7500, "announce the next physically enabled order", guide);
      return [...orders.keys()][number-1];
    };
    window.beginIronCharge = () => {
      window.dispatchEvent(new Event("palabra:pause"));
      post("pointerdown",600,930);
      q.engine.raf = 0;
      q.engine.start();
    };
  }
  const { g }=q.engine;
  g.setTransform(q.engine.scale*q.engine.dpr,0,0,q.engine.scale*q.engine.dpr,0,0);
  scene.draw(g); c.fx.draw(g);
  return { before, progress:c.progress, correct:c.correct, wrong:c.wrong, calls, learned, firstOrder:[...orders.keys()][0] };
}

(async () => {
  assert.ok(process.argv[2], "Pass the standalone HTML file");
  const file = resolve(process.argv[2]), url = pathToFileURL(file);
  url.search = "?game=modulo&level=10";
  const desktop = process.env.DESKTOP === "1";
  const sizes = desktop ? [[1280, 800]] : [[390, 844], [844, 390]];
  for (const lib of [chromium, webkit]) {
    const browser = await lib.launch();
    try {
      for (const [width, height] of sizes)
        for (const mode of (process.env.MODES || "rotate,rear,dock,wrong,kits,charge,retry,silent,voice").split(",")) {
          const page = await browser.newPage({ viewport: { width, height }, isMobile: !desktop, hasTouch: !desktop });
          const errors = [];
          page.on("pageerror", (error) => errors.push(error.message));
          const verifyVoice = ["voice", "backlog", "countVoice"].includes(mode);
          if (verifyVoice) await page.addInitScript(() => {
            window.ironClips = [];
            window.ironHash = (bytes) => {
              let hash = 2166136261;
              for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
              return hash;
            };
            const sources = new WeakMap(), decode = AudioContext.prototype.decodeAudioData;
            AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
              const hash = ironHash(bytes), recorded = decode.call(this, bytes, ...args);
              recorded?.then((buffer) => sources.set(buffer, hash), () => {});
              return recorded;
            };
            const start = AudioBufferSourceNode.prototype.start;
            AudioBufferSourceNode.prototype.start = function (...args) {
              if (sources.has(this.buffer) && window.__quest?.session()?.scene.realm?.()?.active) {
                const from = this.context.currentTime;
                window.ironClock = this.context;
                ironClips.push({ hash: sources.get(this.buffer), from, at: performance.now(),
                  until: from + this.buffer.duration / this.playbackRate.value });
              }
              return start.apply(this, args);
            };
          });
          await page.goto(url.href);
          if (desktop) await page.click("#play");
          else await page.tap("#play");
          await page.waitForFunction(() => __quest?.session()?.level === 10);
          if (process.env.PACE) {
            assert.ok(["practice", "gentle"].includes(process.env.PACE));
            await page.evaluate(pace => { document.body.dataset.palSpeed = pace; }, process.env.PACE);
          }
          const result = await page.evaluate(pilot, { mode, pointer: desktop ? "mouse" : "touch" });
          assert.equal(result.progress, result.before.progress);
          assert.equal(result.correct, result.before.correct);
          assert.equal(result.wrong, result.before.wrong);
          assert.ok(result.calls.every((word) => ["Guiado","Terrestre","Uno","Dos","Tres"].includes(word) || result.learned.includes(word)), JSON.stringify(result));
          if (mode === "rotate") {
            await page.setViewportSize({ width: height, height: width });
            await page.waitForFunction(({ width, height }) =>
              innerWidth === height && innerHeight === width, { width, height });
            await page.evaluate(() => continueIron());
          }
          if (mode === "retry") {
            await page.getByRole("button", { name: "Retry", exact: true }).last().click();
            await page.waitForFunction(() => __quest.session() !== oldIron &&
              __quest.session()?.level === 10 && !__quest.session().scene.realm().active);
          }
          if (verifyVoice) {
            async function recording(word, after = 0) {
              const hash = await page.evaluate(async (word) => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator[word];
                if (!file) throw Error("Missing archived module word " + word);
                return ironHash(await (await fetch(library.url(file))).arrayBuffer());
              }, word);
              try {
                const handle = await page.waitForFunction(({ hash, after }) =>
                  ironClips.find((clip) => clip.hash === hash && clip.from >= after), { hash, after }, { timeout: 11000 });
                return handle.jsonValue();
              } catch (cause) {
                throw Error("Missing or overlapping " + word + " at " + after + ", hash " + hash +
                  ". Evidence " + JSON.stringify(await page.evaluate(() => ({ clips: ironClips, scene: ironVoiceState() }))), { cause });
              }
            }
            result.recordings = [result.firstOrder];
            let last = await recording(result.firstOrder);
            const first = last;
            if (mode === "backlog") {
              const live = await page.evaluate(() => ({ at: ironFirstCue, heard: ironVoiceState().state.heard }));
              result.firstCueDelay = Math.round(last.at - live.at);
              assert.ok(live.heard && result.firstCueDelay >= 0 && result.firstCueDelay < 2500,
                "queued native score calls delayed the guardian " + result.firstCueDelay + "ms");
            }
            for (let count = 2; count <= 4; count++) {
              const next = await page.evaluate(count => nextIronOrder(count), count);
              assert.ok(!result.recordings.includes(next), "each chapter calls a different word");
              assert.ok(result.learned.includes(next) || next === "Guiado" || next === "Terrestre");
              last = await recording(next, last.until - .025);
              result.recordings.push(next);
            }
            if (mode === "countVoice") {
              await page.waitForFunction(end => ironClock.currentTime >= end, last.until);
              await page.evaluate(() => beginIronCharge());
              result.counts = [];
              for (const number of ["Uno", "Dos", "Tres"]) {
                last = await recording(number, last.until - .025);
                result.counts.push(number);
              }
            }
            if (mode === "backlog") {
              const scoreAfterStart = await page.evaluate(async first => {
                const library = await window.__clipBoot;
                const file = library.manifest.clips.narrator.mil;
                const hash = ironHash(await (await fetch(library.url(file))).arrayBuffer());
                return ironClips.some(clip => clip.hash === hash && clip.from > first);
              }, first.from);
              assert.equal(scoreAfterStart, false, "a native score clip leaked after the guardian's first order");
            }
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
