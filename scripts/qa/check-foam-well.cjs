// Finish the original portal, then aim using an independent ray probe.
// Each bank, moving aperture and roof approach uses ordinary canvas input.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium, webkit } = require("playwright");

async function scenario(mode) {
  const q = window.__quest;
  const e = q.engine;
  const canvas = e.canvas;
  const shots = {};
  const cues = [];
  const audio = mode === "audio";
  const random = Math.random;
  let seed = 713 * 31 + 10 * 427 + "burbujas".length;
  Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  q.play("burbujas", undefined, undefined, 10);
  const c = q.session();
  const s = c.scene;
  const state = () => s.realm().foam;
  if (audio) {
    const say = c.say.bind(c);
    c.say = (word, ...args) => {
      if (state() && typeof args[2] === "function") {
        const cue = { word, version: state().version, start: -1, end: -1 };
        const [ended, , started] = args;
        args[2] = () => { cue.start = performance.now(); started(); };
        args[0] = () => { cue.end = performance.now(); ended(); };
        cues.push(cue);
      }
      say(word, ...args);
    };
  }

  function check(ok, msg) {
    if (!ok) throw Error(msg + " " + JSON.stringify({
      foam: state(), realm: state() ? undefined : s.realm(),
      native: state() ? undefined : s.dbg(), progress: c.progress, lives: c.lives, cues,
    }));
  }
  function tick(n) {
    for (let i = 0; i < n && !c.over; i++) {
      c.tick(1 / 60);
      s.update(1 / 60);
      c.fx.update(1 / 60);
    }
  }
  function until(condition, message, frames = 1600) {
    for (let i = 0; i < frames && !condition() && !c.over; i++) tick(1);
    check(condition(), message);
  }
  function snap(id) {
    const g = e.g;
    g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
    s.draw(g);
    if (id) shots[id] = canvas.toDataURL("image/jpeg", 0.89).split(",")[1];
  }
  function pointer(type, x, y) {
    const b = canvas.getBoundingClientRect();
    const clientX = b.left + (x * b.width) / 720;
    const clientY = b.top + (y * b.height) / 1000;
    if (type === "pointerdown")
      check(document.elementFromPoint(clientX, clientY) === canvas, "input at " + x + "," + y + " obstructed by " + document.elementFromPoint(clientX, clientY)?.outerHTML.slice(0, 150));
    canvas.dispatchEvent(new PointerEvent(type, {
      clientX, clientY, pointerId: 1,
      pointerType: "touch", buttons: type === "pointerup" || type === "pointercancel" ? 0 : 1,
      bubbles: true, cancelable: true,
    }));
  }
  function tap(x, y) {
    pointer("pointerdown", x, y);
    pointer("pointerup", x, y);
  }
  function chooseRay(expect = true) {
    const a = state(), earned = s.realm().earned;
    const wind = a.phase === 1 ? 38 : a.phase === 2 && !earned ? -57 : 0;
    for (let k = 0; k < 225; k++) {
      const theta = -0.135 - k * 0.0127;
      const cos = Math.cos(theta), sin = Math.sin(theta);
      const edge = cos >= 0 ? (680 - a.player) / cos : (40 - a.player) / cos;
      const reach = Math.min(edge, (765 - 235) / -sin);
      const point = { x: a.player + reach * cos, y: 765 + reach * sin };
      if (reach <= 0 || point.y > 714) continue;
      let x = a.player, y = 765, vx = cos * 1450, vy = sin * 1450;
      let bank = 0, roof = false, thread = false;
      for (let frame = 1; frame <= 526; frame++) {
        const now = a.time + frame / 240;
        vx += wind / 240;
        x += vx / 240;
        const prevY = y;
        y += vy / 240;
        if (x < 30 || x > 690) {
          x = x < 30 ? 60 - x : 1380 - x;
          vx = -vx;
          bank++;
        }
        if (a.phase === 1 && !thread && prevY > 509 && y <= 509) {
          if (Math.abs(x - (360 + 118 * Math.sin(now * 1.07))) > 57) break;
          thread = true;
        }
        const swing = a.phase === 2 ? 38 * Math.sin(now * 1.18) : 0;
        if (a.phase === 2) {
          if (!roof && prevY > 433 && y <= 433 && Math.abs(x - (360 + swing)) < 132) break;
          if (!roof && y < 224) {
            y = 448 - y;
            vy = -vy;
            roof = true;
          }
        }
        const hit = a.cells.find((cell) => {
          const xx = 96 + 60 * cell.c + (cell.r & 1) * 30 + swing;
          const yy = (a.phase === 2 ? 282 : 267) + 53 * cell.r + a.depths +
            (a.phase === 2 && !cell.r ? 11 * Math.sin(now * 1.6) : 0);
          return (x - xx) ** 2 + (y - yy) ** 2 <= 2500;
        });
        if (hit) {
          const qualified = a.phase === 0 ? bank > 0 : a.phase === 1 ? thread : bank > 0 && roof && vy > 0;
          if (hit.owner === a.socket && qualified === expect) return point;
          break;
        }
        if ((a.phase !== 2 && y < 224) || y > 785) break;
      }
    }
  }
  function shoot(correct, expect = true) {
    if ((state().loaded === state().hue) !== correct) tap(75, 861);
    check((state().loaded === state().hue) === correct, "swap physically loads the required ammo");
    let p = chooseRay(expect);
    for (const x of [150, 566, 309, 452, 100, 618, 358]) {
      if (p) break;
      pointer("pointerdown", x, 785);
      pointer("pointerup", x, 785);
      p = chooseRay(expect);
    }
    check(p, "independent aim locates a meaningful shot from an accessible point");
    tap(p.x, p.y);
    check(state().live, "only releasing the aim actually launches");
  }
  async function hear() {
    if (!audio) return;
    const token = state().version;
    const start = performance.now();
    while (performance.now() - start < 7500 &&
      !cues.some((cue) => cue.version === token && cue.end >= 0)) {
      tick(1);
      await new Promise((resolve) => setTimeout(resolve, 16));
    }
    check(cues.some((cue) => cue.version === token &&
      cue.word === state().word && cue.end > cue.start), "the current Spanish material played through");
  }

  snap();
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  for (let i = 0; i < 20000 && !state() && !c.over; i += 7) {
    const prize = s.solve();
    if (prize) {
      s.down(prize);
      if (prize.to) s.move(prize.to);
      s.up(prize.to || prize);
    }
    tick(7);
  }
  Math.random = random;
  check(state() && c.progress === c.goal && s.dbg().won, "the native reef and rear portal end with full Spanish credit");
  const grade = c.progress, before = c.wrong, hearts = c.lives;
  let wrong = false, attack = false, direct = false;
  for (let i = 0; i < 6; i++) {
    const phase = Math.floor(i / 2);
    until(() => state()?.phase === phase && state()?.opened === i &&
      s.encounter() && state().rest <= 0, "next live Leviathan cluster");
    if (!i) {
      const deadline = performance.now() + 1200;
      const bounds = canvas.getBoundingClientRect();
      while (performance.now() < deadline &&
        document.elementFromPoint(bounds.left + bounds.width / 2, bounds.top + bounds.height * 0.86) !== canvas)
        await new Promise((r) => requestAnimationFrame(r));
    }
    snap("reef-" + i);
    const a = state();
    if (!i && mode === "wrong") {
      shoot(false);
      until(() => c.lives === hearts - 1 && state().wrong === 1, "wrong hue spends one heart on contact");
      check(a.word === state().word && c.wrong === before &&
        JSON.stringify(a.cells) === JSON.stringify(state().cells), "the same colored anchors survive");
      snap("wrong");
      until(() => state().rest <= 0, "the ammo is available again");
      wrong = true;
    }
    if (!i && mode === "attack") {
      until(() => state().warning > 0, "painted rail warns before enemy bank");
      snap("warning");
      until(() => a.armor ? !state().armor : c.lives === hearts - 1, "staying on the warning path takes an impact");
      check(c.lives === hearts - Number(!a.armor) && state().word === a.word &&
        state().wrong === 0, "collision spends armor or life, never Spanish credit");
      snap("attack");
      until(() => !state().attack && state().failed <= 0, "ready again after the rebound");
      tick(45);
      attack = true;
    }
    if (!i && mode === "clear") {
      pointer("pointerdown", 326, 454);
      pointer("pointermove", 382, 396);
      pointer("pointercancel", 382, 396);
      check(!state().live, "an interrupted canvas aim never fires");
      shoot(true, false);
      until(() => !state().live && state().blocked > a.blocked, "direct contact cannot break the wall anchor");
      check(state().opened === 0 && c.lives === hearts, "trajectory alone cannot change grades or cost a heart");
      until(() => state().rest <= 0, "release the next angle");
      direct = true;
    }
    await hear();
    shoot(true);
    until(() => state().opened === i + 1, "qualified live match cuts the cluster");
    check(state().pops === (i + 1) * 3, "real attached match of three clears");
    if (phase === 0) check(state().shot.bank > 0 && state().cuts > a.cuts, "a real wall bounce drops unsupported foam");
    if (phase === 1) check(state().shot.thread, "the bubble traverses the moving aperture");
    if (phase === 2) check(state().shot.bank > 0 && state().shot.roof &&
      state().shot.vy > 0, "the crown yields only to a descending rear shot");
    snap("cut-" + i);
  }
  until(() => c.endWin, "the last crown anchor releases the Leviathan");
  check(c.progress === grade && c.wrong === before, "the finale preserves the native Spanish quota");
  if (audio) check(cues.length === 6 &&
    cues.every((cue, i) => cue.end > cue.start && (!i || cues[i - 1].end <= cue.start)),
    "the six decoded Spanish color cues play through without overlap");
  snap("victory");
  return { shots, grade, matches: state().opened, dropped: state().cuts, lives: c.lives, wrong, attack, direct, cues };
}

(async () => {
  for (const library of [chromium, webkit]) {
    if (process.env.BROWSER && process.env.BROWSER !== library.name()) continue;
    const browser = await library.launch();
    try {
      for (const mode of (process.env.MODES || "clear,wrong,attack").split(",")) {
        const page = await browser.newPage({
          viewport: process.env.WIDE ? { width: 844, height: 390 } : { width: 390, height: 844 },
          isMobile: true, hasTouch: true,
        });
        const errors = [];
        page.on("pageerror", (error) => errors.push(error.message));
        await page.goto(process.env.PLAY_URL || "http://127.0.0.1:8123/", { waitUntil: "domcontentloaded" });
        await page.waitForFunction(() => window.__quest, null, { timeout: 60000 });
        if (process.env.PLAY_URL) await page.tap("#play");
        await page.evaluate(() => {
          __quest.closeAll();
          cancelAnimationFrame(__quest.engine.raf);
          Object.assign(__quest.save(), { stage: 2, gender: "boy" });
          __quest.engine.canvas.setPointerCapture = () => {};
        });
        const { shots, ...result } = await page.evaluate(scenario, mode);
        assert.deepEqual(errors, []);
        if (process.env.SHOTS) {
          fs.mkdirSync(process.env.SHOTS, { recursive: true });
          for (const [name, image] of Object.entries(shots))
            fs.writeFileSync(`${process.env.SHOTS}/${library.name()}-${mode}-${name}.jpg`, Buffer.from(image, "base64"));
        }
        console.log(JSON.stringify({ status: "PASS", browser: library.name(), mode, ...result }));
        await page.close();
      }
    } finally {
      await browser.close();
    }
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
