// Independently exercise normal input listeners. Random play can end in defeat.
// Keep the page clock separate from the fixed-step game clock.
const { chromium } = require("playwright");
const levels = (process.env.LEVELS || "1,2,3,4,5,6,7,8,9,10").split(",").map(Number);
(async () => {
  const b = await chromium.launch();
  try {
    const page = await b.newPage({ viewport: { width: 1152, height: 760 } });
    page.on("pageerror", (e) => console.log("PAGE_ERROR", e.message));
    await page.goto(process.env.QUEST_URL || "http://127.0.0.1:8123/");
    await page.waitForFunction(() => window.__quest);
    const games = await page.evaluate(() => {
      const q = __quest;
      q.closeAll();
      cancelAnimationFrame(q.engine.raf);
      Object.assign(q.save(), { gender: "boy", stage: 2 });
      window.initial = JSON.stringify(q.save());
      return q.games;
    });
    const ids = process.argv.length > 2 ? process.argv.slice(2) : games;
    for (const id of ids)
      for (const level of levels) {
        try {
          const data = await page.evaluate(
            async ({ id, level }) => {
              const q = __quest,
                e = q.engine,
                canvas = e.canvas,
                g = e.g;
              q.closeAll();
              Object.assign(q.save(), JSON.parse(initial));
              const mode = ["gentle", "practice", "normal"][level % 3];
              document.body.dataset.palSpeed = mode;
              if (id === "aventura")
                q.pickLevel(Math.floor((level - 1) / 4), (level - 1) % 4);
              else q.play(id, undefined, undefined, level);
              const c = q.session(),
                s = c.scene;
              const paint = () => {
                g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
                s.draw(g);
                c.fx.draw(g);
              };
              paint();
              await new Promise(requestAnimationFrame);
              const realmLevel = id === "aventura" ? (level - 1) % 10 + 1 : level;
              if (s.realm().level !== realmLevel) throw Error("stage");
              const box = canvas.getBoundingClientRect();
              let k = 0,
                presses = 0,
                n = 6071 * level + id.length;
              const rand = () =>
                (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296;
              const keys = [
                "ArrowRight",
                "ArrowLeft",
                "ArrowUp",
                "ArrowDown",
                " ",
                "Enter",
              ];
              canvas.setPointerCapture = () => {};
              try {
                for (; k < 1080 && !c.over; k++) {
                  if (k % 31 === 0) {
                    const key = keys[Math.floor(rand() * keys.length)];
                    window.dispatchEvent(new KeyboardEvent("keydown", { key }));
                    const point = {
                      clientX: box.x + box.width * (0.07 + 0.86 * rand()),
                      clientY: box.y + box.height * (0.26 + 0.66 * rand()),
                      pointerId: 1,
                      pointerType: "mouse",
                      bubbles: true,
                    };
                    const fire = (kind) =>
                      canvas.dispatchEvent(
                        new PointerEvent("pointer" + kind, point),
                      );
                    fire("down");
                    point.clientX += rand() * 60 - 30;
                    point.clientY += rand() * 60 - 30;
                    fire("move");
                    fire(presses % 6 ? "up" : "cancel");
                    window.dispatchEvent(new KeyboardEvent("keyup", { key }));
                    presses++;
                    if (e.ptr.down || e.keys.has(key))
                      throw Error("stuck input");
                  }
                  c.tick(1 / 60);
                  s.update(1 / 60);
                  c.fx.update(1 / 60);
                  if (k % 120 === 0) paint();
                  if (
                    !Number.isFinite(
                      c.progress + c.lives + c.wrong + c.correct,
                    ) ||
                    c.progress < 0 ||
                    c.progress > c.goal ||
                    c.progress !== c.correct
                  )
                    throw Error(
                      "progress " +
                        c.progress +
                        "/" +
                        c.goal +
                        " correct " +
                        c.correct,
                    );
                }
                return [mode, presses, c.wrong, c.correct, c.lives, k, id === "aventura" ? s.dbg().level : ""];
              } finally {
                delete canvas.setPointerCapture;
              }
            },
            { id, level },
          );
          console.log("PASS", id, level, ...data);
        } catch (e) {
          console.log("FAIL", id, level, e.message.split("\n")[0]);
        }
      }
  } finally {
    await b.close();
  }
})();
