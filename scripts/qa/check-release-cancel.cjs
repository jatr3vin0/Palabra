// A cancelled release must leave every action and Spanish counter untouched.
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

async function verify({ id, level, interruption, screenshot, finale }) {
  const q = window.__quest, engine = q.engine, canvas = engine.canvas;
  q.closeAll();
  cancelAnimationFrame(engine.raf);
  const random = Math.random;
  let seed = 713 * 31 + level * 427 + id.length;
  Math.random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32);
  try {
    q.play(id, undefined, undefined, level);
    const c = q.session(), scene = c.scene, d = () => scene.dbg();
    const tick = frames => {
      for (let i = 0; i < frames; i++) {
        c.tick(1 / 60);
        scene.update(1 / 60);
        c.fx.update(1 / 60);
      }
    };
    if (finale) {
      if (scene.panelOpen?.()) scene.down({x: 360, y: 968});
      for (let frame = 0; frame < 13000 && !c.over && !scene.encounter(); frame++) {
        if (!scene.realm().active && frame % 8 === 0) {
          const point = scene.solve();
          if (point) {
            scene.down(point);
            if (point.to) scene.move(point.to);
            scene.up(point.to ?? point);
          }
        }
        tick(1);
      }
      if (!scene.encounter() || c.over || c.progress !== c.goal)
        throw Error("The native stage did not reach the " + id + " finale");
      if (id === "piedras") tick(75); // let the toad's opening landing cooldown expire
    }
    let from, to;
    switch (id) {
      case "honda":
        from = finale ? {x: scene.realm().slingX, y: 826} : { x: 163, y: 727 };
        to = {x: from.x - 71, y: from.y + 79};
        break;
      case "piedras":
        from = { x: 290, y: 685 }; to = { x: 420, y: 637 };
        break;
      case "carriles":
        from = finale ? { x: 90, y: 855 } : { x: 309, y: 690 };
        to = finale ? from : { x: 540, y: 695 };
        break;
      case "zona":
        from = { x: 390, y: 695 }; to = { x: 463, y: 714 };
        break;
      case "modulo":
        from = to = { x: 643, y: 930 };
        break;
      case "deletrea":
        if (d().echo >= 0) scene.down({ x: d().echo ? 540 : 170, y: 495 });
        from = to = { x: 385, y: 934 };
        break;
      case "frases":
      case "bandejas": {
        let play;
        for (let i = 0; i < 260 && !play?.to; i++) {
          play = scene.solve();
          if (!play?.to) tick(1);
        }
        if (!play?.to) throw Error("No opening drag for " + id);
        from = play;
        to = play.to;
        break;
      }
      default: throw Error("Unknown release scene " + id);
    }
    const paint = () => {
      const g = engine.g, scale = engine.scale * engine.dpr;
      g.setTransform(scale, 0, 0, scale, 0, 0);
      scene.draw(g);
    };
    paint();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    canvas.setPointerCapture = () => {};
    const fire = (type, point, pointerId) => {
      const rect = canvas.getBoundingClientRect();
      canvas.dispatchEvent(new PointerEvent(type, {
        pointerId, pointerType: "touch", bubbles: true,
        buttons: +(type === "pointerdown" || type === "pointermove"),
        clientX: rect.left + point.x * rect.width / 720,
        clientY: rect.top + point.y * rect.height / 1000,
      }));
    };
    const launchState = () => {
      const state = d();
      const realm = finale ? scene.realm() : null;
      const move = realm
        ? id === "honda" ? realm.slingShots
          : id === "piedras" ? realm.toadFlight
          : id === "carriles" ? realm.raceJump
          : id === "zona" ? realm.observatory.drops : realm.iron.shots
        : id === "honda" ? state.spent : id === "piedras" ? state.jumps
        : id === "carriles" ? state.aim : id === "deletrea" ? state.p.vy
        : id === "frases" ? state.placed : state.served;
      return { move, progress: c.progress, correct: c.correct, wrong: c.wrong, lives: c.lives };
    };
    const start = (pointerId) => {
      fire("pointerdown", from, pointerId);
      fire("pointermove", to, pointerId);
      if (id === "deletrea") tick(9);
    };
    const before = launchState();
    start(20);
    if (interruption === "rotate") {
      const session = q.session();
      await window.turnReleaseViewport();
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      if (q.session() !== session) throw Error("Rotation lost the active round");
    } else if (interruption === "pause") window.dispatchEvent(new Event("palabra:pause"));
    else fire(interruption, to, 20);
    const canceled = launchState(), pointerClear = !engine.ptr.down;
    let shot;
    if (screenshot) {
      paint();
      shot = canvas.toDataURL("image/png").split(",")[1];
    }
    fire("pointerup", to, 20);
    const late = launchState();
    start(21);
    fire("pointerup", to, 21);
    const deliberate = launchState();
    if (interruption === "rotate") {
      await window.turnReleaseViewport();
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    }
    return { before, canceled, late, deliberate, pointerClear, shot };
  } finally {
    delete canvas.setPointerCapture;
    Math.random = random;
  }
}

(async () => {
  const finale = process.env.FINALE === "1";
  const levels = process.env.LEVELS?.split(",").map(Number) ??
    (finale ? [10] : Array.from({length: 10}, (_, i) => i + 1));
  const games = process.argv.slice(2);
  if (!games.length) games.push("honda", "piedras", "carriles", ...(finale ? ["zona", "modulo"] : ["deletrea", "frases", "bandejas"]));
  const interruptions = process.env.INTERRUPTIONS?.split(",") ?? ["pointercancel", "lostpointercapture"];
  const problems = [];
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      for (const [width,height] of [[390,844],[844,390]]) {
        const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
        if (interruptions.includes("rotate")) await page.exposeFunction("turnReleaseViewport", async () => {
          const { width, height } = page.viewportSize();
          await page.setViewportSize({ width: height, height: width });
        });
        const errors = [];
        page.on("pageerror", error => errors.push(error.message));
        const file = process.env.QUEST_FILE;
        const url = file ? pathToFileURL(file) : new URL("http://127.0.0.1:8123/");
        if (file) url.search = "?game=honda&level=1";
        await page.goto(url.href);
        if (file) await page.locator("#play").tap();
        await page.waitForFunction(() => window.__quest);
        await page.evaluate(() => Object.assign(window.__quest.save(), { stage: 2, muted: true, gender: "boy" }));
        for (const id of games) for (const level of levels) {
          for (const interruption of interruptions) {
            const shotPath = process.env.SHOTS;
            const screenshot = !!shotPath && level === (finale ? 10 : 1) && interruption === "pointercancel";
            const { shot, ...d } = await page.evaluate(verify, { id, level, interruption, screenshot, finale });
            if (shot) {
              fs.mkdirSync(shotPath, { recursive: true });
              fs.writeFileSync(path.join(shotPath, [id, engine.name(), width].join("-") + ".png"), Buffer.from(shot, "base64"));
            }
            const equal = (a,b) => JSON.stringify(a) === JSON.stringify(b);
            const pass = d.pointerClear && equal(d.before, d.canceled) && equal(d.before, d.late) &&
              d.deliberate.move !== d.late.move &&
              d.deliberate.wrong === d.before.wrong && d.deliberate.lives === d.before.lives;
            if (!pass) problems.push({ id, level, interruption, browser: engine.name(), width, ...d });
            console.log(JSON.stringify({ id, level, interruption, browser: engine.name(), width, pass }));
          }
        }
        assert.deepEqual(errors, []);
        await page.close();
      }
    } finally { await browser.close(); }
  }
  if (problems.length) console.error(JSON.stringify(problems, null, 2));
  assert.equal(problems.length, 0);
})().catch(error => { console.error(error); process.exitCode = 1; });
