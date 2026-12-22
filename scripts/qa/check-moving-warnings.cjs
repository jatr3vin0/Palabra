// Run against the exact standalone preview. Match the decoded recording
// that actually starts playing to the moving obstacle's remaining time.
const assert = require("node:assert/strict");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");

const archive = process.argv[2];
assert(archive, "Pass the path to the standalone arcade preview");
const start = pathToFileURL(resolve(archive));
start.search = "?game=carriles&level=1";
const cues = ["¡Salta!", "¡Agáchate!", "¡Arriba!", "¡Abajo!"];

function instrument() {
  const decoded = new WeakMap();
  const fingerprint = (bytes) => {
    let hash = 2166136261;
    for (const byte of new Uint8Array(bytes)) hash = Math.imul(hash ^ byte, 16777619);
    return hash;
  };
  window.warningFingerprint = fingerprint;
  window.warningAudio = [];
  const decode = AudioContext.prototype.decodeAudioData;
  AudioContext.prototype.decodeAudioData = function (bytes, ...args) {
    const hash = fingerprint(bytes);
    const answer = decode.call(this, bytes, ...args);
    answer?.then(buffer => decoded.set(buffer, hash), () => {});
    return answer;
  };
  const play = AudioBufferSourceNode.prototype.start;
  const stop = AudioBufferSourceNode.prototype.stop;
  const sources = new WeakMap();
  AudioBufferSourceNode.prototype.start = function (...args) {
    if (decoded.has(this.buffer)) {
      const from = this.context.currentTime;
      const cue = {
        hash: decoded.get(this.buffer),
        from,
        until: from + this.buffer.duration / this.playbackRate.value,
        state: window.__quest?.session()?.scene.dbg?.(),
        rate: this.playbackRate.value,
      };
      warningAudio.push(cue);
      sources.set(this, cue);
    }
    return play.apply(this, args);
  };
  AudioBufferSourceNode.prototype.stop = function (at = 0) {
    const cue = sources.get(this);
    if (cue) cue.until = Math.min(cue.until, Math.max(at, this.context.currentTime));
    return stop.call(this, at);
  };
}

async function fresh(page, { game, level, slow, freeze }) {
  await page.evaluate(({ game, level, slow, freeze }) => {
    const q = __quest;
    q.closeAll();
    cancelAnimationFrame(q.engine.raf);
    q.engine.raf = 0;
    warningAudio.length = 0;
    Object.assign(q.save(), { stage: 2, gender: "boy", slow, muted: false });
    q.play(game, undefined, undefined, level);
    const c = q.session();
    const s = c.scene;
    const say = c.say.bind(c);
    window.warningRequests = [];
    c.say = (word, ...args) => {
      warningRequests.push({ word, state: s.dbg(), timed: typeof args[1] === "function" });
      say(word, ...args);
    };
    if (freeze) {
      cancelAnimationFrame(q.engine.raf);
      window.advanceCourse = () => {
        c.tick(1 / 60);
        s.update(1 / 60);
        c.fx.update(1 / 60);
      };
    } else q.engine.start();
  }, { game, level, slow, freeze });
}

async function incoming(page, level, game, slow, names) {
  await fresh(page, { game, level, slow, freeze: false });
  const hashes = [...names.values()];
  const match = await page.waitForFunction(({ hashes, game }) => warningAudio.find(clip =>
    hashes.includes(clip.hash) && (game === "carriles" ? clip.state?.next === 0 : clip.state?.distance != null)
  ), { hashes, game }, { timeout: 12500 });
  const clip = await match.jsonValue();
  const word = [...names].find(([, hash]) => hash === clip.hash)[0];
  const lead = clip.state.spokenLead;
  if (game === "carriles") {
    assert.equal(word, "¡Salta!");
    assert.ok(clip.state.hazardTime <= 1.96, JSON.stringify(clip));
  } else {
    assert.equal(word, level % 2 ? "¡Arriba!" : "¡Abajo!");
    assert.ok(clip.state.ventClearance > 0 && clip.state.ventClearance <= 381, JSON.stringify(clip));
  }
  assert.ok(Math.abs(clip.rate - (slow ? .8 : 1)) < 0.001);
  const margin = lead - (clip.until - clip.from);
  assert.ok(margin >= 0.29, JSON.stringify({ word, margin, lead }));
  const calls = await page.evaluate(item => warningAudio.filter(row =>
    row.hash !== item.hash && row.from < item.until - 0.055 && row.until > item.from + 0.055
  ).length, clip);
  assert.equal(calls, 0, "other lines overlap the warning");
  return { game, level, slow, word, lead, margin, rate: clip.rate };
}

async function expiresBeforePlayback(page, names, game, stillAhead) {
  await fresh(page, { game, level: 1, slow: true, freeze: true });
  const line = game === "carriles"
    ? "Salta, deslízate y gira hacia la señal nombrada."
    : "Recoge la carga indicada, equípate y ataca el núcleo abierto.";
  const backlog = await page.evaluate(async line => {
    const library = await window.__clipBoot;
    const file = library.manifest.clips.narrator[line];
    return warningFingerprint(await (await fetch(library.url(file))).arrayBuffer());
  }, line);
  await page.evaluate(line => __quest.session().say(line, () => {}), line);
  await page.waitForFunction(hash => warningAudio.find(event => event.hash === hash),
    backlog, { timeout: 7000 });
  const observed = await page.evaluate(({ game, cues, stillAhead }) => {
    const c = __quest.session(), scene = c.scene;
    for (let i = 0; i < 640; i++) {
      const state = scene.dbg();
      if (game === "carriles" && state.next === 0 && state.hazardTime < 0.45) scene.dir("up");
      advanceCourse();
      const updated = scene.dbg();
      if (stillAhead) {
        if (updated.spokenLead < 0.55) break;
      } else if (game === "carriles" ? updated.next > 0 : updated.ventClearance < 0) break;
    }
    return { requests: warningRequests.filter(r => cues.includes(r.word)), state: scene.dbg() };
  }, { game, cues, stillAhead });
  const guard = observed.requests.find(item => game === "carriles"
    ? item.word === "¡Salta!"
    : ["¡Arriba!", "¡Abajo!"].includes(item.word));
  assert.ok(guard?.timed, "warning needs a deadline: " + JSON.stringify(observed.requests));
  if (stillAhead) {
    assert.ok(observed.state.spokenLead > 0.3 && observed.state.spokenLead < 0.55);
    if (game === "carriles") assert.equal(observed.state.next, 0);
    else assert.ok(observed.state.ventClearance > 0);
  } else if (game === "carriles") assert.ok(observed.state.next > 0 && observed.state.vaults === 1);
  else assert.ok(observed.state.ventClearance < 0);
  // Hold the current position while the last narration drains. A cue that
  // missed its deadline should stay silent even if audio becomes free.
  await page.waitForTimeout(6100);
  const clips = await page.evaluate(() => warningAudio.slice());
  assert.ok(!clips.some(clip => clip.hash === names.get(guard.word)), "stale warning started");
  return { game, word: guard.word, stillAhead, dropped: true };
}

async function duckAfterJump(page, names) {
  await fresh(page, { game: "carriles", level: 1, slow: true, freeze: false });
  const result = await page.waitForFunction(hash => {
    const c = __quest.session(), scene = c.scene, state = scene.dbg();
    if (state.next === 0 && !state.jump && state.hazardTime < 0.47) scene.dir("up");
    if (state.next === 1 && !state.slide && state.hazardTime < 0.45) scene.dir("down");
    return state.next === 2 && { ducks: state.ducks, vaults: state.vaults,
      cue: warningAudio.find(row => row.hash === hash && row.state?.next === 1) };
  }, names.get("¡Agáchate!"), { timeout: 11500 });
  const out = await result.jsonValue();
  assert.equal(out.vaults, 1);
  assert.equal(out.ducks, 1);
  assert.ok(out.cue, "the branch needs its duck warning");
  const margin = out.cue.state.spokenLead - (out.cue.until - out.cue.from);
  assert.ok(margin >= 0.29);
  return { game: "carriles", level: 1, slow: true, word: "¡Agáchate!", margin };
}

(async () => {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      const wide = engine === webkit;
      const page = await browser.newPage({
        viewport: wide ? { width: 844, height: 390 } : { width: 390, height: 844 },
        hasTouch: true, isMobile: true,
      });
      const errors = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.addInitScript(instrument);
      await page.goto(start.href);
      await page.locator("#play").click();
      await page.waitForFunction(() => __quest?.session());
      const names = new Map(await page.evaluate(async cues => {
        const lib = await window.__clipBoot;
        return Promise.all(cues.map(async word => {
          const response = await fetch(lib.url(lib.manifest.clips.narrator[word]));
          return [word, warningFingerprint(await response.arrayBuffer())];
        }));
      }, cues));
      for (const game of ["carriles", "capsulas"]) {
        for (const level of [1, 5, 10]) {
          for (const slow of [false, true]) {
            const out = await incoming(page, level, game, slow, names);
            console.log(JSON.stringify({ browser: engine.name(), ...out }));
          }
        }
        if (game === "carriles") {
          const duck = await duckAfterJump(page, names);
          console.log(JSON.stringify({ browser: engine.name(), ...duck }));
        }
        for (const stillAhead of [true, false]) {
          const late = await expiresBeforePlayback(page, names, game, stillAhead);
          console.log(JSON.stringify({ browser: engine.name(), ...late }));
        }
      }
      assert.deepEqual(errors, []);
    } finally {
      await browser.close();
    }
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
