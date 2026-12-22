// Use actual recorded-buffer starts and the playback clock.
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");

async function probe(browser, name, level, mode, wide) {
  const page = await browser.newPage({
    viewport: wide ? { width: 844, height: 390 } : { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  try {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto(process.env.PLAY_URL || "http://127.0.0.1:8123/");
    await page.waitForFunction(() => window.__quest?.hasClip("rojo"));
    if (process.env.PLAY_URL) await page.tap("#play");
    else await page.tap("canvas", { force: true });
    const urls = await page.evaluate(async () => {
      const catalog = await (window.__clipBoot ??
        fetch("/voice-clips/manifest.json").then(async (response) => ({
          manifest: await response.json(),
          url: (file) => "/voice-clips/" + file,
        })));
      const cues = Object.entries(catalog.manifest.clips.narrator).filter(
        ([t]) =>
          /^(rojo|verde|azul|amarillo|¡Ahora!|¡(Rojo|Verde|Azul|Amarillo), (izquierda|derecha|espera)!)$/.test(
            t,
          ),
      );
      const ac = new AudioContext();
      function fingerprint(buffer) {
        const pcm = new Uint32Array(buffer.getChannelData(0).buffer);
        let hash = pcm.length;
        for (let i = 0; i < pcm.length; i += 17)
          hash = Math.imul(hash ^ pcm[i], 16777619);
        return hash;
      }
      const expected = new Map();
      for (const [text, file] of cues) {
        const bytes = await (await fetch(catalog.url(file))).arrayBuffer();
        expected.set(fingerprint(await ac.decodeAudioData(bytes)), text);
      }
      await ac.close();
      window.crashStarts = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.buffer) {
          const text = expected.get(fingerprint(this.buffer));
          if (text)
            window.crashStarts.push({
              text,
              at: performance.now(),
              rate: this.playbackRate.value,
            });
        }
        return start.apply(this, args);
      };
      return cues.map(([, file]) => file);
    });
    if (!process.env.PLAY_URL) {
      await page.route("**/voice-clips/**/*.mp3", async (route) => {
        if (!urls.some((file) => route.request().url().endsWith(file))) {
          await route.continue();
          return;
        }
        if (mode === "missing") await route.abort();
        else {
          await new Promise((resolve) =>
            setTimeout(resolve, mode === "late" ? 3400 : 1260),
          );
          await route.continue();
        }
      });
    }
    const outcome = await page.evaluate(
      async ({ level, mode }) => {
        const q = __quest;
        Object.assign(q.save(), {
          gender: "boy",
          stage: 2,
          slow: level === 10,
        });
        q.closeAll();
        q.play("gemas", undefined, undefined, level);
        const c = q.session(),
          scene = c.scene;
        const state = () => scene.dbg();
        const frame = () =>
          new Promise((resolve) => requestAnimationFrame(resolve));
        if (mode === "sprint") scene.down({ x: 320, y: 210 });
        const opening = state().command;
        if (mode === "now") {
          const until = performance.now() + 6500;
          while (state().command !== "¡Ahora!" && performance.now() < until)
            await frame();
        }
        if (mode === "replaced") scene.down({ x: 310, y: 445 });
        const command = state().command;
        const turn = state().turn;
        const steering = mode === "steer";
        const blocking = mode === "airBlock";
        if (blocking) scene.dir("up");
        const well = state().self;
        const startingLane = state().x;
        const targetLane = startingLane + 1;
        const tile = (k) => ({
          k, crash: false, ttl: 0, slab: 0, lock: 0, fire: false, fracture: false,
        });
        const target = tile(state().called);
        const sentinel = tile((state().called + 1) % 4);
        if (steering || blocking) {
          well.a.fill(null);
          well.a[startingLane] = sentinel;
          well.a[targetLane] = target;
          if (blocking)
            for (let row = 1; row < 6; row++)
              well.a[row * 6 + targetLane] = tile(row % 4);
        }
        const input = performance.now();
        scene.act();
        await frame();
        const image = q.engine.canvas.toDataURL("image/jpeg").split(",")[1];
        let steered = false;
        let clearedTarget = false;
        let slider;
        if (steering || blocking) {
          while (!state().flight && state().turn === turn && performance.now() - input < 4800)
            await frame();
          while (blocking && state().flight && state().fallingRow >= well.top(targetLane))
            await frame();
          const before = state().fallingRow;
          const left = state().flight;
          const canvas = q.engine.canvas;
          const bounds = canvas.getBoundingClientRect();
          const point = {
            clientX: bounds.x + bounds.width * 444 / 720,
            clientY: bounds.y + bounds.height * 870 / 1000,
            pointerType: "touch",
            pointerId: 7,
            bubbles: true,
          };
          const capture = canvas.setPointerCapture;
          canvas.setPointerCapture = () => {};
          try {
            for (const type of ["pointerdown", "pointerup"])
              canvas.dispatchEvent(new PointerEvent(type, point));
          } finally {
            canvas.setPointerCapture = capture;
          }
          steered =
            left > 0 && state().flight === left &&
            state().x === (blocking ? startingLane : targetLane) &&
            Math.abs(state().fallingRow - before) < 0.00001;
          slider = { before, left, lane: state().x, expected: blocking ? startingLane : targetLane };
        }
        while (state().turn === turn && performance.now() - input < 6000)
          await frame();
        const land = performance.now();
        const placed = state().turn !== turn;
        if (steering || blocking)
          clearedTarget =
            well.a.includes(target) === blocking && well.a[startingLane] === sentinel;
        if (mode === "late" || mode === "missing" || mode === "replaced")
          await new Promise((resolve) =>
            setTimeout(resolve, mode === "late" ? 1600 : 650),
          );
        return {
          opening,
          command,
          input,
          land,
          placed,
          starts: window.crashStarts.slice(),
          phase: state().phase,
          wrong: c.wrong,
          progress: c.progress,
          steered,
          clearedTarget,
          slider,
          image,
        };
      },
      { level, mode },
    );
    const { image, ...result } = outcome;
    if (process.env.SHOTS) {
      fs.mkdirSync(process.env.SHOTS, { recursive: true });
      fs.writeFileSync(
        process.env.SHOTS + "/" + [name, level, mode, wide].join("-") + ".jpg",
        Buffer.from(image, "base64"),
      );
    }
    console.log(JSON.stringify({ name, level, mode, wide, ...result }));
    assert(outcome.placed && outcome.progress === 0 && outcome.wrong === 0);
    if (mode === "steer")
      assert(outcome.steered && outcome.clearedTarget, "a live cue leads to a steerable impact in the called color");
    if (mode === "airBlock")
      assert(outcome.steered && outcome.clearedTarget, "a raised stack blocks a late slide");
    assert.deepEqual(errors, []);
    if (mode === "missing" || mode === "late" || mode === "replaced") {
      assert.equal(outcome.starts.length, 0);
      assert(outcome.land - outcome.input < 4100);
    } else {
      if (mode === "now") assert.equal(outcome.command, "¡Ahora!");
      const heard = outcome.starts.find((cue) => cue.text === outcome.command);
      assert(
        heard && outcome.land - heard.at >= 400,
        "current cue must start before impact",
      );
    }
  } finally {
    await page.close();
  }
}

(async () => {
  for (const library of [chromium, webkit]) {
    const browser = await library.launch();
    try {
      for (const level of (process.env.LEVELS || "1,5,10")
        .split(",")
        .map(Number))
        for (const mode of (process.env.MODES || "fast").split(","))
          await probe(browser, library.name(), level, mode, !!process.env.WIDE);
    } finally {
      await browser.close();
    }
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
