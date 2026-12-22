const assert = require("node:assert/strict");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");

const manifest = JSON.parse(fs.readFileSync("dist-quest/voice-clips/manifest.json"));
const oldWord = "La zanahoria";
const nextWord = "pan";
const oldFile = manifest.clips.narrator[oldWord];
const nextFile = manifest.clips.narrator[nextWord];
const hash = (bytes) => {
  let value = 2166136261;
  for (const byte of bytes) value = Math.imul(value ^ byte, 16777619);
  return value;
};
const oldHash = hash(fs.readFileSync("dist-quest/voice-clips/" + oldFile));
const nextHash = hash(fs.readFileSync("dist-quest/voice-clips/" + nextFile));

async function audit(browserType, fallbackNext) {
  const browser = await browserType.launch();
  try {
    const mobile = browserType === webkit;
    const page = await browser.newPage(mobile
      ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
      : { viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript(({ oldHash, nextHash, oldFile, nextFile, fallbackNext }) => {
      const labels = new WeakMap();
      window.radioTrace = [];
      const failHashes = fallbackNext ? [oldHash, nextHash] : [oldHash];
      window.oldElement = null;
      const decode = AudioContext.prototype.decodeAudioData;
      AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
        let fingerprint = 2166136261;
        for (const byte of new Uint8Array(bytes)) fingerprint = Math.imul(fingerprint ^ byte, 16777619);
        if (failHashes.includes(fingerprint)) return Promise.reject(new Error("isolated decode failure"));
        const result = decode.call(this, bytes, ...args);
        result.then((buffer) => labels.set(buffer, fingerprint), () => {});
        return result;
      };
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (labels.get(this.buffer) === nextHash) window.radioTrace.push({
          route: "web-audio",
          overlaps: !!window.oldElement && !window.oldElement.ended && !window.oldElement.paused,
        });
        return start.apply(this, args);
      };
      const play = HTMLMediaElement.prototype.play;
      function matches(url, file, expectedHash) {
        if (!url.startsWith("data:")) return url.includes(file);
        const bytes = atob(url.slice(url.indexOf(",") + 1));
        let fingerprint = 2166136261;
        for (let i = 0; i < bytes.length; i++) {
          fingerprint = Math.imul(fingerprint ^ bytes.charCodeAt(i), 16777619);
        }
        return fingerprint === expectedHash;
      }
      HTMLMediaElement.prototype.play = function () {
        if (matches(this.src, oldFile, oldHash)) window.oldElement = this;
        const promise = play.call(this);
        if (matches(this.src, nextFile, nextHash)) promise.then(() => window.radioTrace.push({
          route: "backup",
          overlaps: window.oldElement !== this && !!window.oldElement &&
            !window.oldElement.ended && !window.oldElement.paused,
        }), () => {});
        return promise;
      };
    }, { oldHash, nextHash, oldFile, nextFile, fallbackNext });
    const file = process.env.QUEST_FILE;
    const url = file ? pathToFileURL(file) : new URL(process.env.QUEST_URL || "http://127.0.0.1:8123/");
    if (file) url.search = "?game=aventura&level=1";
    await page.goto(url.href);
    if (file) await page.locator("#play").click();
    await page.waitForFunction(() => window.__quest);
    await page.evaluate(({ oldWord, nextWord }) => {
      const q = window.__quest;
      const gesture = document.createElement("button");
      gesture.textContent = "Start audio test";
      gesture.style = "position:fixed;left:25%;top:30%;z-index:10000";
      gesture.onclick = () => {
        q.closeAll();
        Object.assign(q.save(), { stage: 2, gender: "boy", muted: false, slow: false });
        q.play("parejas");
        cancelAnimationFrame(q.engine.raf);
        q.session().say(oldWord);
      };
      document.body.append(gesture);
      window.switchGame = () => {
        q.play("parejas");
        q.session().say(nextWord);
        return { stopped: window.oldElement.paused || window.oldElement.ended,
          position: window.oldElement.currentTime, duration: window.oldElement.duration };
      };
    }, { oldWord, nextWord });
    await page.getByRole("button", { name: "Start audio test" }).click();
    await page.waitForFunction(() => window.oldElement?.currentTime >= 0.08 && !window.oldElement.paused);
    const switchState = await page.evaluate(() => window.switchGame());
    await page.waitForFunction(() => window.radioTrace.length);
    const trace = await page.evaluate(() => window.radioTrace);
    console.log(JSON.stringify({ browser: browserType.name(), fallbackNext, ...switchState, trace, errors }));
    assert.deepEqual(errors, []);
    assert.ok(switchState.position < switchState.duration, "Fallback already ended at restart");
    assert.ok(switchState.stopped, "Old fallback carried over to the new game");
    assert.equal(trace[0].route, fallbackNext ? "backup" : "web-audio");
    assert.equal(trace[0].overlaps, false);
  } finally {
    await browser.close();
  }
}
(async () => {
  for (const browser of [chromium, webkit])
    for (const fallbackNext of [false, true]) await audit(browser, fallbackNext);
})().catch((error) => { console.error(error); process.exitCode = 1; });
