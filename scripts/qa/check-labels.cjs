// Check the actual canvas transforms used to paint text and its outline.
const { webkit, chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  for (const lib of [webkit, chromium]) {
    const b = await lib.launch();
    try {
      for (const width of [844, 390]) {
        const p = await b.newPage({
          viewport: { width, height: width === 844 ? 390 : 844 },
          hasTouch: true,
          isMobile: true,
        });
        const errors = [];
        p.on("pageerror", (e) => errors.push(e.message));
        await p.goto("http://127.0.0.1:8123/");
        await p.waitForFunction(() => window.__quest);
        const ids = await p.evaluate(() => {
          const q = __quest;
          q.closeAll();
          cancelAnimationFrame(q.engine.raf);
          Object.assign(q.save(), { stage: 2, gender: "boy" });
          const g = q.engine.g;
          let prev;
          for (const method of ["strokeText", "fillText"]) {
            const orig = g[method];
            g[method] = function (t, x, y, max) {
              const m = this.getTransform(),
                info = [
                  m.a,
                  m.b,
                  m.c,
                  m.d,
                  m.e + m.a * x + m.c * y,
                  m.f + m.b * x + m.d * y,
                  max ?? 0,
                ];
              if (method === "strokeText") prev = { t, info };
              else {
                if (prev && prev.t === t && window.sample) {
                  sample.pairs++;
                  if (prev.info.some((v, i) => Math.abs(v - info[i]) > 0.001)) {
                    sample.bad++;
                    sample.first ??= t;
                  }
                }
                prev = undefined;
              }
              return orig.apply(this, arguments);
            };
          }
          return q.games;
        });
        assert.equal(new Set(ids).size, 55);
        for (const id of ids) {
          const v = await p.evaluate(async (id) => {
            const q = __quest,
              e = q.engine,
              g = e.g;
            q.closeAll();
            if (id === "aventura") q.pickLevel(0, 0);
            else q.play(id, undefined, undefined, 1);
            const c = q.session(),
              s = c.scene;
            window.sample = { pairs: 0, bad: 0 };
            for (let i = 0; i < 3; i++) {
              for (let k = 0; k < 12; k++) {
                c.tick(1 / 60);
                s.update(1 / 60);
              }
              g.setTransform(e.scale * e.dpr, 0, 0, e.scale * e.dpr, 0, 0);
              s.draw(g);
              await new Promise((r) => requestAnimationFrame(r));
            }
            const rect = e.canvas.getBoundingClientRect();
            return {
              ...sample,
              w: Math.round(rect.width),
              h: Math.round(rect.height),
            };
          }, id);
          assert.deepEqual(errors, []);
          assert(v.w > 0 && v.h > 0);
          console.log(JSON.stringify({ browser: lib.name(), width, id, ...v }));
          if (v.bad) process.exitCode = 1;
        }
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
