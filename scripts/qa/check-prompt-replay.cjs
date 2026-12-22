const assert = require("node:assert/strict");
const fs = require("node:fs");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");

const root = "dist-quest/voice-clips/";
const narrator = JSON.parse(fs.readFileSync(root + "manifest.json")).clips.narrator;
function hash(text) {
  let value = 2166136261;
  for (const byte of fs.readFileSync(root + narrator[text])) value = Math.imul(value ^ byte, 16777619);
  return value;
}

async function check(browser, type, mode) {
  const page = await browser.newPage(type === webkit
    ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }
    : { viewport: { width: 1280, height: 820 } });
  const fallback = mode === "backup";
  const faults = [];
  page.on("pageerror", (error) => faults.push(error.message));
  try {
    await page.addInitScript(() => {
      const buffers = new WeakMap();
      const decode = AudioContext.prototype.decodeAudioData;
      window.speechTrace = [];
      window.mediaTrace = new Map();
      let sourceId = 0;
      AudioContext.prototype.decodeAudioData = function (data, ...args) {
        let value = 2166136261;
        for (const byte of new Uint8Array(data)) value = Math.imul(value ^ byte, 16777619);
        if (window.failReplayDecoding || window.failBriefingHash === value) return Promise.reject(Error("controlled decoder failure"));
        const audio = decode.call(this, data, ...args);
        audio.then((buffer) => buffers.set(buffer, value), () => {});
        return audio;
      };
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        const hash = buffers.get(this.buffer);
        if (hash !== undefined) {
          const id = ++sourceId;
          const time = this.context.currentTime;
          const until = time + this.buffer.duration / this.playbackRate.value;
          const previous = mediaTrace.get(window.shellFixture);
          speechTrace.push({ kind: "start", hash, id, time, until, rate: this.playbackRate.value, wall: performance.now(),
            ...(previous && { overlapsShell: !previous.paused && !previous.ended }) });
          this.addEventListener("ended", () => {
            speechTrace.push({ kind: "end", hash, id, time: this.context.currentTime });
          }, { once: true });
        }
        return start.apply(this, args);
      };
      const play = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function (...args) {
        let identity = this.src.split("/").at(-1);
        if (this.src.startsWith("data:")) {
          const data = atob(this.src.slice(this.src.indexOf(",") + 1));
          identity = 2166136261;
          for (let i = 0; i < data.length; i++) identity = Math.imul(identity ^ data.charCodeAt(i), 16777619);
        }
        const id = ++sourceId;
        speechTrace.push({ kind: "backup", identity, id });
        mediaTrace.set(identity, this);
        this.addEventListener("ended", () => {
          speechTrace.push({ kind: "backup-end", identity, id, time: performance.now() });
        }, { once: true });
        const result = play.apply(this, args);
        if (result) result.then(() => {
          speechTrace.push({ kind: "backup-playing", identity, id, time: performance.now() });
        }, () => {});
        return result;
      };
    });
    const file = process.env.QUEST_FILE;
    const url = file ? pathToFileURL(file) : new URL("http://127.0.0.1:8123/");
    if (file) url.search = "?game=parejas&level=1";
    await page.goto(url.href);
    if (file) await page.locator("#play").click();
    await page.waitForFunction(() => window.__quest);
    if (mode.startsWith("coins-")) {
      const [, total, playback] = mode.split("-");
      const coins = Number(total);
      const line = `¡Muy bien! Ganaste ${coins} monedas.`;
      await page.evaluate(({ coins, slow }) => {
        const q = window.__quest;
        q.closeAll();
        const save = q.save();
        Object.assign(save, { stage: 2, gender: "boy", muted: false, slow });
        const multiplier = coins >= 60 ? 2 : 1;
        save.gear = { sword: multiplier === 2 ? 8 : 0 };
        save.stars.parejas = 3;
        const finish = document.createElement("button");
        finish.textContent = "Finish with coins";
        finish.style.cssText = "position:fixed;z-index:10000;top:90px;left:5px";
        finish.onclick = () => {
          finish.remove();
          q.play("parejas", undefined, undefined, 1);
          cancelAnimationFrame(q.engine.raf);
          const c = q.session();
          c.correct = coins > 64 ? 5 : coins >= 60 ? 3 : 1;
          c.wrong = coins > 64 ? 0 : coins >= 60 ? 1 : 2;
          const base = coins > 64 ? 15 : coins >= 60 ? 12 : 9;
          c.extraCoins = coins - base * multiplier;
          c.end(true);
          // The fixture bypasses the random chest so the result calls the amount.
          const random = Math.random;
          try {
            Math.random = () => .9;
            c.tick(.65);
          } finally {
            Math.random = random;
          }
        };
        document.body.append(finish);
      }, { coins, slow: playback === "slow" });
      await page.getByRole("button", { name: "Finish with coins" }).click();
      await page.getByText(`+${coins} 🪙 monedas`, { exact: true }).waitFor();
      const recorded = await page.evaluate(line => window.__quest.hasClip(line), line);
      if (!recorded) {
        console.log(JSON.stringify({ browser: type.name(), mode, line, recorded, pass: false }));
        return false;
      }
      const audio = hash(line);
      await page.waitForFunction(audio => speechTrace.some(e => e.kind === "end" && e.hash === audio), audio);
      const events = (await page.evaluate(() => speechTrace)).filter(e => e.hash === audio);
      const [start, end] = events;
      const pass = events.length === 2 && start.kind === "start" && end.kind === "end" &&
        Math.abs(start.rate - (playback === "slow" ? .8 : 1)) < .001 &&
        end.id === start.id && end.time >= start.until - .03;
      assert.deepEqual(faults, []);
      console.log(JSON.stringify({ browser: type.name(), mode, line, events, pass }));
      return pass;
    }
    if (mode === "mission") {
      const title = "Ladrillos de Palabras: todo";
      await page.evaluate(() => {
        const q = window.__quest;
        q.closeAll();
        Object.assign(q.save(), { stage: 2, gender: "boy", muted: true, slow: true });
        q.hub();
      });
      await page.getByRole("button", { name: "Misiones", exact: true }).click();
      await page.getByRole("button", { name: new RegExp(title) }).click();
      const target = await page.evaluate(() => {
        const c = window.__quest.session();
        if (c.def.id !== "ladrillos") throw Error("Wrong game launched from Misiones");
        const words = c.pool().filter(w => window.__quest.hasClip(w.es));
        return c.round(2, { mode: "w2e", from: words.slice(22, 26) }).target.es;
      });
      const a = hash(title), b = hash(target);
      await page.waitForFunction(b => speechTrace.some(e => e.kind === "end" && e.hash === b), b);
      const events = (await page.evaluate(() => speechTrace)).filter(e => e.hash === a || e.hash === b);
      const starts = events.filter(e => e.kind === "start");
      const pass = starts.length === 2 && starts[0].hash === a && starts[1].hash === b &&
        events.some(e => e.kind === "end" && e.hash === a) && starts[1].time >= starts[0].until - .03;
      assert.deepEqual(faults, []);
      console.log(JSON.stringify({ browser: type.name(), mode, title, target, events, pass }));
      return pass;
    }
    if (mode === "entry" || mode === "briefing" || mode === "briefing-backup") {
      const old = "¡Casi! Inténtalo otra vez.";
      const title = "La casa";
      const titleHash = hash(title);
      const titleIdentity = file ? titleHash : narrator[title].split("/").at(-1);
      const fingerprint = hash(old);
      const identity = file ? fingerprint : narrator[old].split("/").at(-1);
      await page.evaluate(({ old, title, titleHash, identity, mode }) => {
        const q = window.__quest;
        q.closeAll();
        Object.assign(q.save(), { stage: 2, gender: "boy", muted: false, slow: true });
        q.hub();
        window.shellFixture = identity;
        const label = document.createElement("span");
        label.textContent = old;
        label.dataset.say = old;
        label.style.cssText = "position:fixed;z-index:10000;top:90px;left:5px;background:white";
        document.querySelector("#root > div").append(label);
        const launch = document.createElement("button");
        launch.textContent = "Enter playfield";
        launch.style.cssText = "position:fixed;z-index:10000;top:116px;left:5px";
        launch.onclick = () => {
          label.remove();
          launch.remove();
          if (mode === "briefing-backup") window.failBriefingHash = titleHash;
          q.play("parejas", undefined, undefined, 1, mode === "entry" ? undefined : title);
          const c = q.session();
          const words = c.pool().filter(w => w.es !== old && w.es !== title && q.hasClip(w.es));
          window.entryTarget = c.round(2, { mode: "w2e", from: words.slice(22, 26) }).target.es;
        };
        document.body.append(launch);
      }, { old, title, titleHash, identity, mode });
      await page.locator(`[data-say="${old}"]`).click();
      await page.waitForFunction(identity => {
        const audio = mediaTrace.get(identity);
        return audio && !audio.paused && audio.currentTime > .05;
      }, identity);
      await page.getByRole("button", { name: "Enter playfield" }).click();
      const stopped = await page.evaluate(identity => mediaTrace.get(identity)?.paused, identity);
      const first = await page.evaluate(() => entryTarget);
      const a = hash(first);
      await page.waitForFunction(a => speechTrace.some(e => e.kind === "end" && e.hash === a), a);
      const events = (await page.evaluate(() => speechTrace)).filter(
        e => e.hash === a || e.hash === titleHash || e.identity === identity || e.identity === titleIdentity);
      const words = events.filter(e => e.kind === "start");
      let sequence;
      if (mode === "briefing") {
        sequence = words.length === 2 && words[0].hash === titleHash && words[1].hash === a &&
          words[1].time >= words[0].until - .03;
      } else {
        sequence = words.length === 1 && words[0].hash === a;
        if (sequence && mode === "briefing-backup") {
          sequence = events.some(e => e.kind === "backup-end" && e.identity === titleIdentity && words[0].wall >= e.time);
        }
      }
      const pass = stopped && words.every(e => !e.overlapsShell) && sequence;
      assert.deepEqual(faults, []);
      console.log(JSON.stringify({ browser: type.name(), mode, first, stopped, events, pass }));
      return pass;
    }

    await page.evaluate(async (fallback) => {
      const q = window.__quest;
      q.closeAll();
      Object.assign(q.save(), { stage: 2, gender: "boy", muted: false, slow: true });
      q.play("parejas", undefined, undefined, 1);
      // Let the mobile canvas position its HUD under the preview toolbar.
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      cancelAnimationFrame(q.engine.raf);
      const c = q.session();
      const words = [];
      for (const item of c.pool().slice(20)) {
        if (!q.hasClip(item.es) || words.some(w => w.es === item.es || w.en === item.en || (w.emoji && w.emoji === item.emoji))) continue;
        words.push(item);
        if (words.length === 4) break;
      }
      if (words.length < 4) throw Error("Missing recorded words");
      const start = document.createElement("button");
      start.textContent = "Present the first target";
      start.style.cssText = "position:fixed;z-index:10000;top:1px;right:1px";
      start.onclick = () => {
        start.remove();
        // The backup player must keep the replay lane until its clip ends.
        if (fallback) window.failReplayDecoding = true;
        const first = c.round(2, { mode: "w2e", from: words.slice(0, 2) });
        window.replayFirst = first.target.es;
        window.finishReplayFixture = () => c.answer(true, 360, 687, first.target);
        window.advanceReplayFixture = () => {
          window.finishReplayFixture();
          return c.round(2, { mode: "w2e", from: words.slice(2) }).target.es;
        };
        window.showReplayResult = (withWord) => {
          if (withWord) window.finishReplayFixture();
          c.end(false);
          c.tick(0.65);
        };
        window.replayFromScene = () => {
          for (let i = 0; i < 110; i++) {
            c.tick(1 / 60);
            c.scene.update(1 / 60);
          }
          c.say(first.target.es);
        };
      };
      document.body.append(start);
    }, fallback);
    await page.getByRole("button", { name: "Present the first target" }).click();
    const first = await page.evaluate(() => window.replayFirst);
    const a = hash(first);
    const identity = file ? a : narrator[first].split("/").at(-1);
    if (fallback) await page.waitForFunction(identity =>
      speechTrace.some(e => e.kind === "backup-playing" && e.identity === identity), identity);
    else await page.waitForFunction(a => speechTrace.some(e => e.kind === "start" && e.hash === a), a);
    if (mode === "result" || mode === "result-word") {
      const word = mode === "result-word";
      await page.evaluate(word => showReplayResult(word), word);
      await page.getByText("Palabras que practicaste:", { exact: true }).waitFor();
      if (word) await page.getByRole("button", { name: new RegExp(first) }).click();
      const result = hash("¡Casi! Inténtalo otra vez.");
      const expected = word ? [a, result, a] : [a, result];
      try {
        await page.waitForFunction(({ a, result, count }) =>
          speechTrace.filter(e => e.kind === "end" && (e.hash === a || e.hash === result)).length >= count,
        { a, result, count: expected.length }, { timeout: 7500 });
      } catch (error) {
        if (error.name !== "TimeoutError") throw error;
      }
      const events = (await page.evaluate(() => speechTrace)).filter(
        e => e.kind === "backup" || e.hash === a || e.hash === result);
      const starts = events.filter(e => e.kind === "start");
      const ends = events.filter(e => e.kind === "end");
      const pass = !events.some(e => e.kind === "backup") &&
        JSON.stringify(starts.map(e => e.hash)) === JSON.stringify(expected) &&
        ends.length === expected.length && starts.every((e, i) =>
          ends.some(done => done.id === e.id && done.time >= e.until - .03) &&
          (i === 0 || e.time >= starts[i - 1].until - .03));
      assert.deepEqual(faults, []);
      console.log(JSON.stringify({ browser: type.name(), mode, first, events, pass }));
      return pass;
    }
    const speaker = page.getByRole("button", { name: "Escuchar", exact: true });
    if (mode === "text") await speaker.locator("..").getByText(first, { exact: true }).click();
    else if (mode === "direct-solved") await page.evaluate(() => replayFromScene());
    else {
      await speaker.click();
      if (mode === "repeat") await speaker.click();
    }
    if (fallback) {
      await page.waitForFunction(identity =>
        speechTrace.filter(e => e.kind === "backup-end" && e.identity === identity).length === 2, identity);
      const events = await page.evaluate(() => speechTrace);
      const starts = events.filter(e => e.kind === "backup-playing" && e.identity === identity);
      const ends = events.filter(e => e.kind === "backup-end" && e.identity === identity);
      const pass = starts.length === 2 && ends.length === 2 && ends[0].id === starts[0].id &&
        ends[1].id === starts[1].id && starts[1].time >= ends[0].time - 25;
      assert.deepEqual(faults, []);
      console.log(JSON.stringify({ browser: type.name(), mode, first, starts, ends, pass }));
      return pass;
    }
    const solved = mode === "solved" || mode === "direct-solved";
    if (solved) await page.evaluate(() => finishReplayFixture());
    const next = mode === "stale" ? await page.evaluate(() => advanceReplayFixture()) : first;
    const b = hash(next);
    const finished = mode === "stale" || solved ? 1 : 2;
    try {
      await page.waitForFunction(({ b, finished }) =>
        speechTrace.filter(e => e.kind === "end" && e.hash === b).length === finished, { b, finished }, { timeout: 8000 });
    } catch (error) {
      if (error.name !== "TimeoutError") throw error;
    }
    // Allow a queued old replay enough time to begin if the guard failed.
    if (solved) await page.waitForTimeout(350);
    const trace = await page.evaluate(() => speechTrace);
    const events = trace.filter(e => e.kind === "backup" || e.hash === a || e.hash === b);
    const expected = solved ? [a] : [a, b];
    const starts = events.filter(e => e.kind === "start");
    const ends = events.filter(e => e.kind === "end");
    assert.deepEqual(faults, []);
    // WebKit and Chromium can deliver the previous "ended" observer after
    // the radio schedules the next node. Compare the audio clock instead.
    const pass = !events.some(e => e.kind === "backup") &&
      JSON.stringify(starts.map(e => e.hash)) === JSON.stringify(expected) &&
      ends.length === expected.length && starts.every((e, i) =>
        ends.some(done => done.id === e.id && done.time >= e.until - .03) &&
        (i === 0 || e.time >= starts[i - 1].until - .03));
    console.log(JSON.stringify({ browser: type.name(), mode, first, next, events, pass }));
    return pass;
  } finally {
    await page.close();
  }
}
(async () => {
  const modes = process.argv.length > 2 ? process.argv.slice(2) :
    ["button", "text", "stale", "repeat", "solved", "direct-solved", "backup", "result", "result-word",
      "entry", "briefing", "briefing-backup", "coins-11-fast", "coins-60-slow", "coins-70-slow"];
  let failed = 0;
  for (const type of [chromium, webkit]) {
    const browser = await type.launch();
    try {
      for (const mode of modes) {
        if (!await check(browser, type, mode)) failed++;
      }
    } finally {
      await browser.close();
    }
  }
  assert.equal(failed, 0);
})().catch(error => { console.error(error); process.exitCode = 1; });
