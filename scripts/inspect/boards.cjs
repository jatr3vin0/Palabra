// Exercise the normal game code at short and long frame intervals. This
// measures what runs and where it draws, never the GPU speed of a phone.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const { play } = require("../qa/game-contract.cjs");
const ids =
  "ladrillos serpiente empuja bandejas escalada invasores comecocos vuelo burbujas barriles tuberias rayo campanas modulo ciempies justa piramide excava hamburguesa pompas arcoiris nieve misiles bombas".split(
    " ",
  );
const plan = require("../../src/quest/data/gameart.json");
async function check() {
  const browser = await chromium.launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 375, height: 548 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    // Repeatable trajectories for the projection check. The main game
    // contract separately exercises shuffled packs and random opponents.
    await p.addInitScript(() => {
      let seed = 3347;
      Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    });
    await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8123/");
    await p.waitForFunction(() => window.__quest);
    await p.evaluate(() => {
      const q = window.__quest;
      Object.assign(q.save(), { gender: "boy", stage: 2, muted: true });
      q.closeAll();
      q.play("carriles");
      cancelAnimationFrame(q.engine.raf);
      q.unlockAll();
      window.packs = { normal: q.session().pool().slice(0, 100) };
      const proto = CanvasRenderingContext2D.prototype;
      const draw = proto.drawImage,
        save = proto.save;
      let board;
      proto.save = function () {
        if (window.checkTill && this === q.engine.g) board = this.getTransform();
        return save.call(this);
      };
      proto.drawImage = function (image, ...args) {
        if (image.src?.endsWith("/hero/art/board-cast-v1.webp") && this === q.engine.g) {
          const [x, y, w, h, u, v, a, b] = args,
            m = this.getTransform();
          const center = m.transformPoint({ x: u + a / 2, y: v + b / 2 });
          // The till runs between purchase buttons at 206 and 514.
          if (window.checkTill && x === 1 && y === 193) {
            const pos = board.inverse().transformPoint(center);
            if (pos.y >= 882) {
              window.marks++;
              if (pos.x <= 220 || pos.x >= 500) throw Error("A market penalty covers the store at " + pos.x);
            }
          }
          if (
            center.x >= 0 &&
            center.x < this.canvas.width &&
            center.y >= 0 &&
            center.y < this.canvas.height &&
            this.globalAlpha > 0.4
          ) {
            if (!(
              a > 0 &&
              b > 0 &&
              Math.abs((a * Math.hypot(m.a, m.b)) / b / Math.hypot(m.c, m.d) - 1) < 0.04 &&
              w > 0 &&
              h > 0 &&
              x >= 0 &&
              y >= 0 &&
              x + w <= image.naturalWidth &&
              y + h <= image.naturalHeight
            ))
              throw Error("A cropped or distorted model");
            window.models++;
          }
        }
        return draw.call(this, image, ...args);
      };
    });
    let bad = 0;
    for (const level of [1, 3, 5, 7, 9, 2, 4, 6, 8, 10]) {
      if (level === 2) await p.setViewportSize({ width: 667, height: 320 });
      for (const id of ids) {
        assert(plan[id].includes("art/board-cast-v1"));
        const low = level % 2 === 0;
        await p.evaluate((low) => {
          window.__quest.sharpness(low ? 2 : 0);
          window.models = 0;
        }, low);
        try {
          const r = await p.evaluate(play, {
            id,
            level,
            pack: "normal",
            test: "A",
            stepSeconds: low ? 1 / 24 : 1 / 60,
          });
          const count = await p.evaluate(() => window.models);
          if (level <= 2) {
            const exit = await p.locator('button[aria-label="Salir"]').boundingBox({ timeout: 1500 });
            assert(exit && Math.min(exit.width, exit.height) >= 36, "small exit " + JSON.stringify(exit));
          }
          assert(r.pass && r.win, "win " + JSON.stringify(r).slice(0, 205));
          assert(count > 0, "no visible models");
          if (!["empuja", "bandejas", "burbujas"].includes(id)) {
            // Both complete windows, checked independently of the implementation.
            const seconds =
              id === "campanas"
                ? 10
                : ["invasores", "rayo", "modulo", "tuberias", "ciempies", "misiles"].includes(id)
                  ? 12
                  : ["ladrillos", "pompas", "justa", "bombas", "vuelo"].includes(id)
                    ? 15
                    : 18;
            assert.equal(r.windows.length, 2, id + " missing play windows");
            for (const time of r.windows) assert(Math.abs(time - seconds) < 0.12, id + " wrong interval " + time);
            assert(Math.abs(r.bonus - 2 * seconds) < 0.21, "wrong play duration " + r.bonus);
          }
          console.log("ok", id, level, count);
        } catch (e) {
          bad++;
          console.error("BAD", id, level, e.message.slice(0, 190));
        }
      }
    }
    // These direction placements left the player trapped on the way to
    // word seven after clearing the second maze. Keep the full chase.
    await p.setViewportSize({ width: 741, height: 323 });
    await p.evaluate(() => {
      window.packs.sides = ["derecha", "izquierda", "salta", "casa", "pan"].map((es) =>
        __quest.words.find((w) => w.es === es),
      );
    });
    for (const mazeRoute of ["0001", "1002", "1020", "1100", "1201", "2001", "2101", "2201"]) {
      await p.evaluate(() => {
        let seed = 3347;
        Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
      });
      const run = await p.evaluate(play, { id: "comecocos", test: "A", level: 9, pack: "sides", mazeRoute });
      assert(
        run.win && run.pass && !run.wrong,
        "maze return " + mazeRoute + " " + JSON.stringify(run).slice(0, 350),
      );
    }
    await p.setViewportSize({ width: 375, height: 548 });
    await p.evaluate(() => {
      window.checkTill = true;
      window.marks = 0;
    });
    const miss = await p.evaluate(play, { id: "bandejas", level: 4, pack: "normal", test: "D" });
    assert(miss.pass && (await p.evaluate(() => window.marks > 0)), "market penalty");
    assert.deepEqual(errors, []);
    assert.equal(bad, 0);
    console.log("boards complete");
  } finally {
    await browser.close();
  }
}
check().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
