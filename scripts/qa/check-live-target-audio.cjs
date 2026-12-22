const assert = require("node:assert/strict");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");

function fingerprint(bytes) {
  let value = 2166136261;
  for (const byte of bytes) value = Math.imul(value ^ byte, 16777619);
  return value;
}
const narrator = JSON.parse(fs.readFileSync("dist-quest/voice-clips/manifest.json")).clips.narrator;
const hashFor = (text) => fingerprint(fs.readFileSync("dist-quest/voice-clips/" + narrator[text]));

async function run(browserType, testCase) {
  const browser = await browserType.launch();
  try {
    const mobile = browserType === webkit;
    const page = await browser.newPage(mobile
      ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }
      : { viewport: { width: 1200, height: 800 } });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.addInitScript(() => {
      const hashes = new WeakMap();
      window.audioEvents = [];
      window.delayHashes = [];
      window.finishDecode = null;
      const decode = AudioContext.prototype.decodeAudioData;
      AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
        let hash = 2166136261;
        for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
        const track = (promise) => {
          promise.then((buffer) => hashes.set(buffer, hash), () => {});
          return promise;
        };
        if (!window.delayHashes.includes(hash)) return track(decode.call(this, bytes, ...args));
        window.delayHashes = [];
        window.heldHash = hash;
        return track(new Promise((resolve, reject) => {
          window.finishDecode = (fail) => {
            if (fail) reject(new Error("isolated decode failure"));
            else decode.call(this, bytes, ...args).then(resolve, reject);
          };
        }));
      };
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        const hash = hashes.get(this.buffer);
        if (hash !== undefined) {
          audioEvents.push({ type: "start", hash });
          this.addEventListener("ended", () => audioEvents.push({ type: "end", hash }), { once: true });
        }
        return start.apply(this, args);
      };
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () {
        let hash;
        if (this.src.startsWith("data:")) {
          hash = 2166136261;
          const bytes = atob(this.src.slice(this.src.indexOf(",") + 1));
          for (let i = 0; i < bytes.length; i++) hash = Math.imul(hash ^ bytes.charCodeAt(i), 16777619);
        }
        audioEvents.push({ type: "backup", file: this.src.split("/").pop()?.slice(-44), hash });
        return play.call(this);
      };
    });
    const file = process.env.QUEST_FILE;
    const url = file ? pathToFileURL(file) : new URL(process.env.QUEST_URL || "http://127.0.0.1:8123/");
    if (file) url.search = "?game=aventura&level=1";
    await page.goto(url.href);
    if (file) await page.locator("#play").click();
    await page.waitForFunction(() => window.__quest);
    const words = await page.evaluate(() => {
      const q = window.__quest;
      q.closeAll();
      Object.assign(q.save(), { stage: 2, gender: "boy", muted: false, slow: false });
      q.play("parejas");
      cancelAnimationFrame(q.engine.raf);
      const c = q.session();
      const options = [];
      for (const word of c.pool().slice(20)) {
        if (!q.hasClip(word.es) || options.some((w) => w.es === word.es || w.en === word.en || (w.emoji && w.emoji === word.emoji))) continue;
        options.push(word);
        if (options.length === 4) break;
      }
      if (options.length < 4) throw Error("Cannot find four recorded starter words");
      window.optionsFixture = options;
      return options.map(w => w.es);
    });
    await page.evaluate(({ delayHashes }) => {
      const c = window.__quest.session(), options = window.optionsFixture;
      const button = document.createElement("button");
      button.textContent = "Start vocabulary test";
      button.style.cssText = "position:fixed;z-index:10000;left:25%;top:30%";
      button.onclick = () => {
        window.delayHashes = delayHashes;
        const first = c.round(2, { mode: "w2e", from: options.slice(0, 2) });
        window.firstWord = first.target.es;
        window.replaceWord = () => c.round(2, { mode: "w2e", from: options.slice(2) }).target.es;
        window.resolveWord = () => c.answer(true, 360, 500, first.target);
        window.retryWord = () => {
          c.answer(false, 360, 500, first.target);
          return c.round(2).target.es;
        };
      };
      document.body.append(button);
    }, { delayHashes: testCase === "already-playing" ? [] : words.slice(0, 2).map(hashFor) });
    await page.getByRole("button", { name: "Start vocabulary test" }).click();
    const oldWord = await page.evaluate(() => window.firstWord);
    const oldHash = hashFor(oldWord);
    if (testCase !== "already-playing") await page.waitForFunction((hash) => !!window.finishDecode && window.heldHash === hash, oldHash);
    else await page.waitForFunction((hash) => audioEvents.some((event) => event.type === "start" && event.hash === hash), oldHash);
    let nextWord = null;
    if (testCase === "solved") await page.evaluate(() => window.resolveWord());
    else if (testCase === "retry") {
      nextWord = await page.evaluate(() => window.retryWord());
      assert.equal(nextWord, oldWord);
    } else nextWord = await page.evaluate(() => window.replaceWord());
    const nextHash = nextWord && hashFor(nextWord);
    if (testCase !== "already-playing") await page.evaluate((fail) => window.finishDecode(fail), testCase === "decode-failed");
    if (nextHash) await page.waitForFunction((hash) => audioEvents.some((event) => event.type === "end" && event.hash === hash), nextHash);
    else await page.waitForTimeout(1600);
    const files = [narrator[oldWord].split("/").pop(), nextWord && narrator[nextWord].split("/").pop()];
    const events = (await page.evaluate(() => window.audioEvents))
      .filter((event) => [oldHash, nextHash].includes(event.hash) || (event.file && files.includes(event.file)));
    const expected = testCase === "already-playing"
      ? [{ type: "start", hash: oldHash }, { type: "end", hash: oldHash }, { type: "start", hash: nextHash }, { type: "end", hash: nextHash }]
      : nextHash ? [{ type: "start", hash: nextHash }, { type: "end", hash: nextHash }] : [];
    console.log(JSON.stringify({ browser: browserType.name(), testCase, oldWord, nextWord, events, expected, errors }));
    assert.deepEqual(errors, []);
    return JSON.stringify(events) === JSON.stringify(expected);
  } finally {
    await browser.close();
  }
}
(async () => {
  const failures = [];
  const modes = process.argv.length > 2 ? process.argv.slice(2) : ["replaced", "decode-failed", "already-playing", "solved", "retry"];
  for (const browser of [chromium, webkit])
    for (const mode of modes) if (!await run(browser, mode)) failures.push(browser.name() + ":" + mode);
  assert.deepEqual(failures, []);
})().catch(error => { console.error(error); process.exitCode = 1; });
