// Controlled board setups, real landings and browser AudioNodes. Measure
// before the device mix. No microphone or external audio service required.
const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict");
async function install(p) {
  await p.addInitScript(() => {
    window.notes = [];
    window.voices = [];
    const rate = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer)
        window.voices.push({
          length: this.buffer.length,
          rate: this.playbackRate.value,
          cents: this.detune?.value || 0,
        });
      return rate.apply(this, args);
    };
    const tone = AudioParam.prototype.setValueAtTime;
    AudioParam.prototype.setValueAtTime = function (hz, ...args) {
      if ([293.66, 349.23, 440, 329.63, 466.16, 146.83, 116.54].includes(hz))
        window.notes.push(hz);
      return tone.call(this, hz, ...args);
    };
  });
  await p.goto("http://127.0.0.1:8123/");
  await p.waitForFunction(() => window.__quest);
  await p.evaluate(() => {
    const q = window.__quest;
    cancelAnimationFrame(q.engine.raf);
    q.closeAll();
    Object.assign(q.save(), {
      gender: "boy",
      stage: 2,
      muted: false,
      slow: false,
    });
    window.tick = (n) => {
      const c = q.session();
      while (n-- > 0 && !c.over) {
        c.tick(1 / 60);
        c.scene.update(1 / 60);
        c.fx.update(1 / 60);
      }
    };
    q.play("columnas", undefined, undefined, 1);
  });
  await p.keyboard.press("Shift");
}
async function score(p) {
  const data = await p.evaluate(() => {
    const q = __quest,
      c = q.session(),
      s = c.scene,
      d = () => s.dbg(),
      heard = [],
      say = c.say.bind(c);
    c.say = (t) => {
      heard.push(t);
      say(t);
    };
    s.down({ x: 90, y: 949 });
    s.up?.({ x: 90, y: 949 });
    const force = () => {
      const a = d().board;
      for (const col of a) col.length = 0;
      for (const k of [1, 2, 3, 4, 1, 2, 3, 4]) a[0].push({ k });
    };
    notes.length = 0;
    const times = [];
    for (let i = 0; i < 2000 && !d().forced; i++) {
      force();
      const before = d().beat;
      tick(1);
      if (d().beat > before) times.push(d().time);
    }
    const music = notes.splice(0);
    q.save().muted = true;
    for (let i = 0; i < 160; i++) {
      force();
      tick(1);
    }
    const muted = notes.splice(0);
    q.save().muted = false;
    for (let i = 0; i < 90; i++) {
      for (const col of d().board) col.length = 0;
      tick(1);
    }
    const calm = notes.splice(0);
    return { music, muted, calm, heard, forced: d().forced, times };
  });
  assert(
    data.heard.includes("¡Sube!") && data.forced >= 1,
    JSON.stringify(data),
  );
  assert(
    data.times.length > 16 &&
      data.times.at(-1) - data.times.at(-2) < data.times[1] - data.times[0],
  );
  assert.deepEqual(
    data.music.slice(0, 6),
    [293.66, 146.83, 349.23, 440, 146.83, 329.63],
  );
  assert.deepEqual(data.muted, []);
  assert.deepEqual(data.calm, []);
  return data.times.length;
}
async function cascade(p, n) {
  const text = ["", "", "¡Doble!", "¡Triple!", "¡Increíble!"][n];
  const result = await p.evaluate(
    ({ n, text }) => {
      const q = __quest;
      q.closeAll();
      q.save().slow = n === 3;
      q.play("gemas", undefined, undefined, 1);
      const c = q.session(),
        s = c.scene,
        d = () => s.dbg(),
        heard = [],
        say = c.say.bind(c);
      c.say = (t) => {
        heard.push(t);
        say(t);
      };
      const w = d().self;
      w.a.fill(null);
      w.powers.length = 0;
      const tile = (k, crash) => ({
        k,
        crash,
        ttl: 0,
        slab: 0,
        lock: 0,
        fire: false,
        fracture: false,
      });
      // Peel matching layers from the middle out on the next real lock.
      for (let i = 0; i < n; i++) {
        w.a[6 * i] = tile(i, false);
        w.a[6 * (2 * n - 1 - i)] = tile(i, true);
      }
      voices.length = 0;
      s.act();
      for (let k = 0; k < 400 && !heard.includes(text); k++) tick(1);
      tick(24);
      return { heard, combo: d().combo, progress: c.progress, wrong: c.wrong };
    },
    { n, text },
  );
  assert.equal(result.combo, n, JSON.stringify(result));
  assert(result.heard.includes(text), JSON.stringify(result));
  assert.equal(result.progress, 0);
  assert.equal(result.wrong, 0);
  await p.waitForTimeout(1200);
  console.log(result, await p.evaluate(() => voices));
  await p.waitForFunction(
    (n) =>
      voices.some(
        (v) =>
          Math.abs(
            v.rate * 2 ** (v.cents / 1200) -
              (n === 3 ? 0.8 : 1) * 2 ** ((n - 1) / 12),
          ) < 0.001,
      ),
    n,
    { timeout: 6500 },
  );
  return p.evaluate(() => voices);
}
(async () => {
  for (const lib of [chromium, webkit]) {
    const b = await lib.launch();
    try {
      const p = await b.newPage({
          viewport: { width: 390, height: 844 },
          isMobile: true,
          hasTouch: true,
        }),
        errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await install(p);
      console.log(lib.name(), "pressure", await score(p));
      for (const n of [2, 3, 4])
        console.log(lib.name(), n, JSON.stringify(await cascade(p, n)));
      assert.deepEqual(errors, []);
    } finally {
      await b.close();
    }
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
