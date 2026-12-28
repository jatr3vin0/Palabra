// Production lesson through the actual course exit. Use the worker's paired
// movement tapes, drive picture forks after the call, inspect only actual answers.
// No host.report, goal edits, injected wins or skipped questions.
const { chromium } = require("playwright"),
  fs = require("node:fs"),
  z = require("node:zlib"),
  { install, evidence } = require("./backpack.cjs");
const root = process.env.PATHS + "/road-game/camino/";
const names = {};
for (const set of Object.values(require("../../public/voice-clips/manifest.json").clips))
  for (const [line, file] of Object.entries(set)) names[file] = line;
function clock() {
  let now = 1000,
    callbacks = new Map(),
    n = 0;
  window.__pathSeed = 1;
  performance.now = () => now;
  window.requestAnimationFrame = (cb) => {
    callbacks.set(++n, cb);
    return n;
  };
  window.cancelAnimationFrame = (i) => callbacks.delete(i);
  window.tick = () => {
    now += 33;
    const frames = callbacks;
    callbacks = new Map();
    for (const f of frames.values()) f(now);
  };
}
async function drive([main, controls]) {
  const { run, link } = __path,
    d = run.debug(),
    host = link.config.host,
    make = host.pair;
  d.script(main, controls);
  d.blind(true);
  let desired = 0,
    at = 0,
    wait = false;
  const requests = [];
  host.pair = (es, ...args) => {
    const opts = make(es, ...args);
    requests.push(es);
    desired = opts[0]?.right ? -1 : 1;
    at = performance.now() + 1850;
    return opts;
  };
  let frames = 0;
  while (frames++ < 18000 && !d.s.done && d.s.lives > 0) {
    if (window.loadingDuration) {
      await window.loadingDuration;
      window.loadingDuration = null;
    }
    const po = d.portal(),
      s = run.state();
    if (po?.s.phase === "fly") po.pointer(120 + 240 * (po.solve() + 1), 700, false);
    if (s.picking && desired && performance.now() > at) {
      run.steer(desired);
      at = performance.now() + 330;
    }
    const moving = s.waiting && !s.picking;
    if (wait !== moving) {
      wait = moving;
      dispatchEvent(new KeyboardEvent(wait ? "keydown" : "keyup", { key: "ArrowRight" }));
    }
    advanceVoice();
    tick();
    await Promise.resolve();
    if (!d.playing() && !d.s.done) break;
    if (frames % 300 === 0) await new Promise((r) => setTimeout(r, 0));
  }
  return {
    win: d.s.done && d.s.lives > 0,
    lives: d.s.lives,
    task: run.state().task,
    seconds: Math.round(frames * 0.033),
    requests,
    calls: timeline.filter((r) => r[1] === "start").map((r) => r[2]),
    overlaps: timeline.filter((r) => r[1] === "overlap"),
  };
}
(async () => {
  const b = await chromium.launch();
  try {
    const controls = JSON.parse(fs.readFileSync(root + "journeys/controls.json"));
    for (const profile of (process.env.PROFILES || "new,good,struggling,month").split(",")) {
      for (const number of process.env.NUMBERS?.split(",").map(Number) ?? Array.from({ length: 40 }, (_, k) => k + 1)) {
        const k = number - 1,
          spec = { profile, id: "camino-" + number, level: 1, k };
        const errors = [];
        const p = await b.newPage({
          viewport: k % 2 ? { width: 741, height: 323 } : { width: 393, height: 750 },
          hasTouch: true,
          serviceWorkers: "block",
        });
        try {
          p.on("pageerror", (e) => errors.push(e.message));
          await p.addInitScript(require("./course-layout.cjs"));
          await p.addInitScript(clock);
          await p.goto(process.env.QUEST_URL);
          await p.waitForFunction(() => window.__quest, null, { polling: 50 });
          await p.evaluate(install);
          await p.evaluate((spec) => window.openPack(spec), spec);
          await p.evaluate(require("../inspect/road-ear.cjs").install, names);
          const paired = root + "replays/paired/" + k + ".gz";
          const rows = JSON.parse(
            z.gunzipSync(fs.readFileSync(fs.existsSync(paired) ? paired : root + "replays/" + k + ".gz")),
          );
          const result = await p.evaluate(drive, [rows, controls[k]]);
          const data = await p.evaluate(evidence);
          const pass =
            !!result.win &&
            !errors.length &&
            !data.outside.length &&
            !data.unused.length &&
            !data.missing.length &&
            !data.untaught.length &&
            data.new + data.old === data.mini.length &&
            data.mini.length === data.asked.length &&
            data.asked.every((w) => result.calls.includes(w)) &&
            result.requests.every((w) => data.mini.includes(w)) &&
            (profile !== "month" || !data.new);
          console.log(JSON.stringify({ ...spec, pass, ...data, ...result, errors }));
          if (!pass) process.exitCode = 1;
        } catch (e) {
          console.log(JSON.stringify({ ...spec, pass: false, error: e.message.slice(0, 280), errors }));
          process.exitCode = 1;
        } finally {
          await p.close();
        }
      }
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
