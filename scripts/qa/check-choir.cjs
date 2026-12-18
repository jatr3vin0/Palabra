// Advance the real session to each musical cue, then wait for actual audio
// playback. Observe buffers coming out of the in-game radio, before device mix.
const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
async function inspect(lib, slow) {
  const browser = await lib.launch();
  try {
    const p = await browser.newPage({
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        isMobile: true,
      }),
      errors = [];
    p.on("pageerror", (e) => errors.push(String(e)));
    await p.addInitScript(() => {
      window.clips = [];
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...a) {
        const b = this.buffer;
        if (b)
          clips.push({
            b,
            cents: this.detune?.value || 0,
            rate: this.playbackRate.value,
          });
        return start.apply(this, a);
      };
    });
    await p.goto("http://127.0.0.1:8123/");
    await p.waitForFunction(() => window.__quest);
    await p.evaluate((slow) => {
      const q = __quest;
      cancelAnimationFrame(q.engine.raf);
      q.closeAll();
      Object.assign(q.save(), { gender: "boy", stage: 2, muted: false, slow });
      q.play("simon", undefined, undefined, 1);
      const c = q.session(),
        s = c.scene;
      window.d = () => s.dbg();
      window.until = (check) => {
        for (let n = 0; n < 10000 && !c.over; n++) {
          if (check(d())) return;
          if (n % 4 === 0) s.solve();
          c.tick(1 / 60);
          s.update(1 / 60);
          c.fx.update(1 / 60);
        }
        throw Error("phase " + JSON.stringify(d()));
      };
    }, slow);
    await p.keyboard.press("Shift");
    await p.evaluate(() =>
      until(
        (x) =>
          x.duet &&
          x.phase === "listen" &&
          x.spoken &&
          x.index === x.voiceIndex + 1,
      ),
    );
    await p.waitForFunction(() => clips.some((x) => x.cents === -300), null, {
      timeout: 7500,
    });
    const duet = await p.evaluate(() => {
      const v = clips.find((x) => x.cents === -300);
      return {
        word: d().spoken,
        rate: v.rate,
        cents: v.cents,
        flash: d().flash,
      };
    });
    assert(
      duet.word &&
        duet.flash >= 0 &&
        Math.abs(duet.rate - (slow ? 0.8 : 1)) < 0.001,
    );
    console.log(lib.name(), "duet", JSON.stringify(duet));
    await p.evaluate(() => until((x) => x.phase === "coda"));
    await p.waitForTimeout(3200);
    for (let n = 1; n <= 5; n++) {
      await p.evaluate((n) => {
        clips.length = 0;
        until((x) => x.remix === n);
      }, n);
      await p.waitForFunction(
        () => clips.some((x) => x.b.numberOfChannels === 2),
        null,
        { timeout: 4500 },
      );
      const note = await p.evaluate((capture) => {
        const { b, rate } = clips.find((x) => x.b.numberOfChannels === 2);
        const a = b.getChannelData(0),
          right = b.getChannelData(1),
          f = [392, 261.63, 329.63, 440][d().flash];
        let e = 0,
          peak = 0,
          stereo = 0;
        for (let i = 0; i < a.length; i++) {
          peak = Math.max(peak, Math.abs(a[i]), Math.abs(right[i]));
          e += a[i] * a[i];
          stereo += Math.abs(a[i] - right[i]);
        }
        // Inspect several harmonics so a vowel with a weak fundamental still counts.
        function power(freq) {
          let total = 0;
          for (let h = 1; h <= 3; h++) {
            let x = 0,
              y = 0;
            for (let i = 0; i < a.length; i += 3) {
              const phase =
                (2 * Math.PI * h * freq * i) / (rate * b.sampleRate);
              x += a[i] * Math.cos(phase);
              y += a[i] * Math.sin(phase);
            }
            total += x * x + y * y;
          }
          return total;
        }
        const pcm = [];
        if (capture)
          for (let i = 0; i < a.length; i++)
            pcm.push(Math.round(15000 * (a[i] + right[i])));
        return {
          word: d().spoken,
          f,
          hz: b.sampleRate,
          rate,
          peak,
          rms: Math.sqrt(e / a.length),
          stereo: stereo / a.length,
          fundamental: power(f) / Math.max(1, power(f * 1.033)),
          harmony: power(f * 0.75) / Math.max(1, power(f * 0.784)),
          pcm,
        };
      }, !!process.env.CAPTURE);
      const { pcm, ...metrics } = note;
      console.log(lib.name(), n, JSON.stringify(metrics));
      assert(
        note.word &&
          note.peak <= 0.99 &&
          note.rms > 0.002 &&
          note.stereo > 0.0005,
      );
      assert(Math.abs(note.rate - (slow ? 0.8 : 1)) < 0.001);
      assert(note.fundamental > 2 && note.harmony > 1.5, "vocal tuning");
      if (pcm.length)
        fs.writeFileSync(
          process.env.CAPTURE + "/" + lib.name() + n + "-" + note.hz + ".pcm",
          Buffer.from(Int16Array.from(pcm).buffer),
        );
    }
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
(async () => {
  await inspect(chromium, false);
  await inspect(webkit, true);
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
