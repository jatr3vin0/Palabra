// Usage: node scripts/qa/check-burbujas-whisper-audio.cjs /path/to/Palabra-Arcade.html
const { chromium, webkit } = require("playwright"),
  assert = require("node:assert/strict"),
  path = require("node:path"),
  { pathToFileURL } = require("node:url");
assert(process.argv[2], "Pass the path to the standalone arcade preview");
(async () => {
  const levels = (process.env.LEVELS || "1").split(",").map(Number);
  const profiles = [
    [chromium, 1280, 840],
    [webkit, 390, 844],
    [webkit, 844, 390],
  ];
  for (const [lib, w, h, level] of profiles.flatMap(
    (profile) => levels.map((level) => [...profile, level]),
  )) {
    const b = await lib.launch();
    try {
      const mobile = lib === webkit,
        p = await b.newPage({
          viewport: { width: w, height: h },
          hasTouch: mobile,
          isMobile: mobile,
        });
      p.setDefaultTimeout(18000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      await p.addInitScript(() => {
        window.breath = [];
        const create = AudioContext.prototype.createBuffer;
        const derived = new WeakSet();
        AudioContext.prototype.createBuffer = function (...args) {
          const buffer = create.apply(this, args);
          derived.add(buffer);
          return buffer;
        };
        const start = AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start = function (...args) {
          if (derived.has(this.buffer)) {
            const buf = this.buffer;
            let energy = 0;
            for (const x of buf.getChannelData(0)) energy += x * x;
            breath.push({
              length: buf.length,
              sampleRate: buf.sampleRate,
              energy,
            });
          }
          return start.apply(this, args);
        };
      });
      const url = pathToFileURL(path.resolve(process.argv[2]));
      url.searchParams.set("game", "burbujas");
      url.searchParams.set("level", level);
      await p.goto(url.href);
      await p.click("#play");
      await p.waitForFunction(
        (level) => __quest.session()?.level === level &&
          __quest.session().scene.dbg().board?.length > 0,
        level,
      );
      const expected = await p.evaluate(async () => {
        const lib = await window.__clipBoot;
        const bytes = await (
          await fetch(lib.url(lib.manifest.clips.narrator["Otra vez"]))
        ).arrayBuffer();
        const decode = new AudioContext();
        const buffer = await decode.decodeAudioData(bytes);
        const size = buffer.length;
        let energy = 0;
        for (const x of buffer.getChannelData(0)) energy += x * x;
        await decode.close();
        return { size, energy };
      });
      const pt = await p.evaluate(async () => {
        const scene = __quest.session().scene,
          { board, loaded } = scene.dbg();
        const base = {
          ...board[0],
          r: 0,
          v: -1,
          prison: false,
          chain: 0,
          k: loaded,
          armor: 2,
        };
        board.length = 0;
        board.push(...[3, 4, 5].map((c) => ({ ...base, c })));
        await new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(r)),
        );
        const canvas = __quest.engine.canvas.getBoundingClientRect();
        return [
          canvas.x + (canvas.width * board[1].x) / 720,
          canvas.y + (canvas.height * board[1].y) / 1000,
        ];
      });
      if (mobile) await p.touchscreen.tap(...pt);
      else await p.mouse.click(...pt);
      await p.waitForFunction(
        () =>
          __quest
            .session()
            .scene.dbg()
            .board.filter((b) => b.armor === 1).length === 3,
      );
      await p.waitForFunction(
        (size) => breath.some((x) => Math.abs(x.length - size) < 4),
        expected.size,
      );
      const voice = await p.evaluate(
        (size) => breath.find((x) => Math.abs(x.length - size) < 4),
        expected.size,
      );
      assert(
        voice.energy > expected.energy * 0.003 &&
          voice.energy < expected.energy * 0.35,
        JSON.stringify({ voice, expected }),
      );
      assert.deepEqual(errors, []);
      console.log(
        w,
        level,
        "crack cue played",
        (voice.energy / expected.energy).toFixed(3),
      );
    } finally {
      await b.close();
    }
  }
})();
