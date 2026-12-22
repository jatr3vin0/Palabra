const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium, webkit } = require("playwright");

async function test(page, id, level, interruption, capture) {
  return page.evaluate(async ({ id, level, interruption, capture }) => {
    const q = window.__quest, e = q.engine, canvas = e.canvas;
    q.closeAll();
    const seedBefore = Math.random;
    let seed = 713 * 31 + level * 427 + id.length;
    Math.random = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2**32);
    try {
      q.play(id, undefined, undefined, level);
      const c = q.session(), s = c.scene;
      const paint = () => {
        e.g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
        s.draw(e.g);
      };
      paint();
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      // The late Gemas chapters hold the first piece until their opener finishes.
      if (id === "gemas") for (let i=0; i<360 && s.dbg().waiting; i++) {
        c.tick(1/60);
        s.update(1/60);
      }
      const rect = canvas.getBoundingClientRect();
      const initial = s.dbg();
      const blockLane = initial.reverse > 0 ? 7 - initial.x : initial.x;
      const blockDrop = 184 + (blockLane + 0.5) * 44;
      const [x,y] = id === "gemas" ? [111, 340] : [
        id === "bloques" ? (blockDrop > 320 ? 248 : 470) : 327, 397,
      ];
      const checkState = () => {
        const d = s.dbg();
        return { turn: d.turn ?? d.drops ?? 0, progress: c.progress, wrong: c.wrong, lives: c.lives,
          action: id === "bloques" ? d.angle : id === "columnas" ? d.phase
            : id === "pildoras" ? d.rot : d.r };
      };
      const before = checkState();
      canvas.setPointerCapture = () => {};
      const fire = (type, x, y, pointerId) => {
        canvas.dispatchEvent(new PointerEvent(type, { pointerId, pointerType: "touch", bubbles: true,
          buttons: type === "pointerdown" || type === "pointermove" ? 1 : 0,
          clientX: rect.x + rect.width * x/720, clientY: rect.y + rect.height * y/1000 }));
      };
      const endX = id === "bloques" ? blockDrop : id === "columnas" ? 445 : x;
      fire("pointerdown", x, y, 21);
      if (x !== endX) fire("pointermove", endX, y, 21);
      fire(interruption, endX, y, 21);
      const cleared = !e.ptr.down;
      const canceled = checkState();
      let image;
      if (capture) {
        paint();
        image = canvas.toDataURL("image/png").split(",")[1];
      }
      fire("pointerup", endX, y, 21);
      const late = checkState();
      fire("pointerdown", x, y, 22);
      if (x !== endX) fire("pointermove", endX, y, 22);
      fire("lostpointercapture", endX, y, 23);
      fire("pointerup", endX, y, 22);
      const intentional = checkState();
      return { before, canceled, late, intentional, cleared, image };
    } finally {
      delete canvas.setPointerCapture;
      Math.random = seedBefore;
    }
  }, { id, level, interruption, capture });
}
(async () => {
  const ids = process.argv.length > 2 ? process.argv.slice(2) : ["bloques","columnas","pildoras","gemas"];
  const failures = [];
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch();
    try {
      for (const [width,height] of [[390,844],[844,390]]) {
        const page = await browser.newPage({ viewport: {width,height}, isMobile: true, hasTouch: true });
        const errors = [];
        page.on("pageerror", error => errors.push(error.message));
        const file = process.env.QUEST_FILE;
        const url = file ? pathToFileURL(file) : new URL(process.env.QUEST_URL || "http://127.0.0.1:8123/");
        if (file) url.search = "?game=aventura&level=1";
        await page.goto(url.href);
        if (file) await page.locator("#play").tap();
        await page.waitForFunction(() => !!window.__quest);
        await page.evaluate(() => {
          const q = __quest;
          cancelAnimationFrame(q.engine.raf);
          q.closeAll();
          Object.assign(q.save(), { stage: 2, gender: "boy", muted: true });
        });
        for (const id of ids) {
          for (const level of (process.env.LEVELS || "1,2,3,4,5,6,7,8,9,10").split(",").map(Number)) {
            for (const interruption of ["pointercancel", "lostpointercapture"]) {
              const capture = !!process.env.SHOTS && level === 1 && interruption === "pointercancel";
              const { image, ...state } = await test(page, id, level, interruption, capture);
              if (image) {
                fs.mkdirSync(process.env.SHOTS, { recursive: true });
                fs.writeFileSync(path.join(process.env.SHOTS, engine.name() + "-" + width + "-" + id + ".png"),
                  Buffer.from(image, "base64"));
              }
              const cancelIgnored = JSON.stringify(state.before) === JSON.stringify(state.canceled);
              const lateIgnored = JSON.stringify(state.before) === JSON.stringify(state.late);
              const actionWorks = JSON.stringify(state.before) !== JSON.stringify(state.intentional);
              const record = { browser: engine.name(), id, level, width, height, interruption,
                cancelIgnored, lateIgnored, actionWorks, ...state };
              console.log(JSON.stringify(record));
              if (!(cancelIgnored && lateIgnored && actionWorks && state.cleared)) failures.push(record);
            }
          }
        }
        assert.deepEqual(errors,[]);
        await page.close();
      }
    } finally {
      await browser.close();
    }
  }
  assert.deepEqual(failures, []);
})().catch(error => { console.error(error); process.exitCode = 1; });
