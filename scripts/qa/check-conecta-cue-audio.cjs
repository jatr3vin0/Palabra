// A moving-town call must not replace the vocabulary cue of a selected wire.
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");

async function check(browser, engine, url, width, height) {
  const mobile = width < 1000;
  const paired = mobile && engine === "chromium";
  const page = await browser.newPage({
    viewport: { width, height },
    isMobile: mobile,
    hasTouch: mobile,
  });
  try {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript(() => {
      window.circuitClips = [];
      const sources = new WeakMap();
      window.fingerprint = (buffer) => {
        let hash = 2166136261;
        for (const byte of new Uint8Array(buffer))
          hash = Math.imul(hash ^ byte, 16777619);
        return hash;
      };
      const decode = AudioContext.prototype.decodeAudioData;
      AudioContext.prototype.decodeAudioData = function (bytes, ...options) {
        const hash = fingerprint(bytes);
        const decoded = decode.call(this, bytes, ...options);
        decoded?.then((buffer) => sources.set(buffer, hash), () => {});
        return decoded;
      };
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...time) {
        if (sources.has(this.buffer)) {
          const from = this.context.currentTime;
          circuitClips.push({
            hash: sources.get(this.buffer),
            from,
            until: from + this.buffer.duration / this.playbackRate.value,
          });
        }
        return start.apply(this, time);
      };
    });
    url.search = "?game=conecta&level=6";
    await page.goto(url.href);
    await page.click("#play");
    await page.waitForFunction(() => __quest?.session()?.scene.dbg?.().route);
    const { words, hashes } = await page.evaluate(async () => {
      const words = __quest.session().scene.dbg().words.slice(0, 3);
      const { manifest, url } = await window.__clipBoot;
      const hashes = await Promise.all(words.map(async (word) => {
        const file = manifest.clips.narrator[word];
        if (!file) throw Error("Missing cue fixture for " + word);
        return fingerprint(await (await fetch(url(file))).arrayBuffer());
      }));
      circuitClips.length = 0;
      return { words, hashes };
    });
    const session = paired ? await page.context().newCDPSession(page) : null;
    async function select(i) {
      // The rail can move a source between gestures.
      const point = await page.evaluate((i) => {
        const { n, route } = __quest.session().scene.dbg();
        const box = __quest.engine.canvas.getBoundingClientRect();
        const cell = route[i][0];
        return {
          x: box.x + (40 + ((cell % n) + 0.5) * 640 / n) * box.width / 720,
          y: box.y + (260 + (Math.floor(cell / n) + 0.5) * 640 / n) * box.height / 1000,
        };
      }, i);
      if (session)
        await session.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [{ ...point, id: i }],
        });
      else if (mobile) await page.touchscreen.tap(point.x, point.y);
      else await page.mouse.click(point.x, point.y);
    }
    await select(0);
    await page.waitForFunction((hash) => circuitClips.some((c) => c.hash === hash), hashes[0]);
    await select(1);
    if (paired) assert.equal(await page.evaluate(() => __quest.session().scene.dbg().held), 2);
    // Queue the same kind of announcement made by a moving street while
    // the first cue still plays. Keep the selected wires and real recording path.
    await page.evaluate((text) => __quest.session().say(text), words[2]);
    await page.waitForFunction(
      (hashes) => hashes.every((hash) => circuitClips.some((c) => c.hash === hash)),
      hashes,
      { timeout: 3500 },
    );
    const clips = await page.evaluate((hashes) =>
      hashes.map((hash) => circuitClips.find((clip) => clip.hash === hash)), hashes);
    for (let i = 1; i < clips.length; i++)
      assert.ok(clips[i].from >= clips[i - 1].until - 0.026, JSON.stringify(clips));
    assert.deepEqual(errors, []);
    console.log("PASS", engine, width, height, paired ? "two contacts" : "separate contacts",
      Math.round((clips[1].from - clips[0].from) * 1000) + " ms between cable cues");
  } finally {
    await page.context().close();
  }
}

(async () => {
  assert.ok(process.argv[2], "Pass the standalone HTML file");
  const url = pathToFileURL(resolve(process.argv[2]));
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      for (const [width, height] of [[390, 844], [844, 390], [1280, 900]]) {
        try {
          await check(browser, engine.name(), url, width, height);
        } catch (error) {
          console.error("FAIL", engine.name(), width, height, error);
          process.exitCode = 1;
        }
      }
    } finally {
      await browser.close();
    }
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
