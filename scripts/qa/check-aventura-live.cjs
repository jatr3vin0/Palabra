// node scripts/qa/check-aventura-live.cjs <standalone arcade preview URL>
// Real frame timing. React to the decoded cue instead of reading highCue to choose when to jump.
// Alto and ¡Alto! share audio bytes. Identify that recording by its data URL.
const assert = require("node:assert/strict");
const preview = new URL(process.argv[2]);
const { webkit, chromium } = require("playwright");
(async () => {
  for (const lib of [chromium, webkit]) {
    const b = await lib.launch();
    try {
      for (const level of [1, 32]) {
        const p = await b.newPage({
          viewport: { width: 390, height: 844 },
          hasTouch: true,
          isMobile: true,
        });
        const errors = [];
        p.on("pageerror", (e) => errors.push(e.message));
        await p.addInitScript(() => {
          window.events = [];
          const buffers = new WeakMap(),
            decode = AudioContext.prototype.decodeAudioData,
            response = Response.prototype.arrayBuffer,
            start = AudioBufferSourceNode.prototype.start;
          Response.prototype.arrayBuffer = async function (...args) {
            const r = await response.apply(this, args);
            if (this.url.startsWith("data:audio")) buffers.set(r, this.url);
            return r;
          };
          AudioContext.prototype.decodeAudioData = async function (
            raw,
            ...args
          ) {
            const value = await decode.call(this, raw, ...args),
              url = buffers.get(raw);
            if (url) buffers.set(value, url);
            return value;
          };
          function observe(node, url) {
            function record(ev) {
              const time = Math.round(performance.now());
              __clipBoot.then((boot) => {
                const clips = boot.manifest.clips.narrator;
                const name =
                  boot.url(clips["¡Alto!"]) === url
                    ? "¡Alto!"
                    : Object.keys(clips).find(
                        (text) => boot.url(clips[text]) === url,
                      );
                events.push([name, ev, time]);
              });
            }
            record("start");
            node.addEventListener(
              "ended",
              () => {
                if (!("src" in node) || node.src === url) record("end");
              },
              { once: true },
            );
          }
          AudioBufferSourceNode.prototype.start = function (...args) {
            const url = buffers.get(this.buffer);
            if (url) observe(this, url);
            return start.apply(this, args);
          };
          const play = HTMLMediaElement.prototype.play;
          HTMLMediaElement.prototype.play = function (...args) {
            observe(this, this.src);
            return play.apply(this, args);
          };
        });
        preview.searchParams.set("game", "aventura");
        preview.searchParams.set("level", String(level));
        await p.goto(preview.href);
        await p.locator("#play").tap();
        await p.waitForFunction(() => __quest.session()?.scene?.dbg()?.road);
        const result = await p.evaluate(async () => {
          const s = __quest.session().scene,
            d = () => s.dbg();
          const k = (key, on) =>
            window.dispatchEvent(
              new KeyboardEvent(on ? "keydown" : "keyup", {
                key,
                bubbles: true,
                cancelable: true,
              }),
            );
          let moving = 0;
          const run = (v) => {
            if (moving === v) return;
            if (moving) k(moving > 0 ? "ArrowRight" : "ArrowLeft", false);
            moving = v;
            if (v) k(v > 0 ? "ArrowRight" : "ArrowLeft", true);
          };
          const started = performance.now();
          async function until(fn) {
            while (!fn()) {
              if (performance.now() - started > 35000)
                throw Error("route timeout at " + d().x);
              await new Promise(requestAnimationFrame);
            }
            return true;
          }
          s.down({ x: 360 - d().road.short * 192, y: 493 });
          await until(() => !d().navigating);
          run(1);
          await until(() => d().x >= 1345);
          run(0);
          await new Promise((r) => setTimeout(r, 220));
          k("ArrowDown", true);
          k("ArrowDown", false);
          let jumped = 0;
          await until(() => {
            if (!d().practice || d().chain === 5) return true;
            const dx = d().practiceX - d().x;
            run(Math.abs(dx) < 19 ? 0 : Math.sign(dx));
            const n = events.find((e) => e[0] === "¡Alto!" && e[1] === "start");
            if (!jumped && n && performance.now() - n[2] >= 240) {
              jumped = performance.now();
              s.down({ x: 371, y: 329 });
            }
            return false;
          });
          const hit = performance.now();
          run(1);
          await until(() => d().skyTaken === 12 || !d().sky);
          run(0);
          await new Promise((r) => setTimeout(r, 1200));
          return {
            speed: __quest.session().speed,
            chain: d().chain,
            coins: d().skyTaken,
            x: d().x,
            hit,
            jumped,
            events,
          };
        });
        if (level === 32) {
          await p.waitForFunction(() =>
            events.some(([word, action]) => word === "pájaro" && action === "end"),
          );
          const observed = await p.evaluate(() => events);
          const bird = observed.find(([word, action]) => word === "pájaro" && action === "start");
          const end = observed.find(([word, action]) => word === "pájaro" && action === "end");
          assert(bird && end && bird[2] < end[2]);
          assert(!observed.some(([word, action, time]) =>
            word !== "pájaro" && action === "start" && time > bird[2] + 10 && time < end[2] - 10,
          ), "the bird warning shares its voice lane");
          result.events = observed;
        }
        console.log(JSON.stringify({ browser: lib.name(), level, ...result }));
        assert.deepEqual(errors, []);
        assert.equal(result.coins, 12);
        const order = ["uno", "dos", "tres", "cuatro", "¡Alto!", "cinco"];
        assert.deepEqual(
          result.events
            .filter(([name, ev]) => ev === "end" && order.includes(name))
            .map((x) => x[0]),
          order,
        );
        const start = result.events.find(
          ([name, ev]) => name === "¡Alto!" && ev === "start",
        );
        assert(result.jumped - start[2] >= 240 && result.jumped < result.hit);
        await p.close();
      }
    } finally {
      await b.close();
    }
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
