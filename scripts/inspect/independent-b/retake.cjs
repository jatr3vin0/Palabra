// Black-box chooser. Its only inputs are what Canvas prints on answer buttons
// BEFORE the tap, and pixels from the green panel AFTER it. No bank or solver.
const { chromium } = require("playwright"),
  fs = require("node:fs");
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || (fs.existsSync("/usr/bin/chromium") ? "/usr/bin/chromium" : undefined) });
  const out = process.env.LEARNING_OUTPUT || "docs/independent-b-evidence/";
  try {
    const p = await b.newPage({ viewport: { width: 393, height: 750 }, hasTouch: true, isMobile: true });
    await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8218/");
    await p.waitForFunction(() => window.__quest);
    await p.waitForTimeout(900);
    const results = [],
      greenOnly = process.argv.includes("--green-only"),
      overlap = process.argv.includes("--overlap");
    for (const band of ["B2", "A2", "B1"]) {
      const mem = {};
      for (let attempt = 1; attempt <= 2; attempt++) {
        await p.evaluate((band) => {
          const q = __quest;
          q.closeAll();
          q.play("examen_" + band.toLowerCase(), [], { id: "oficial:" + band, official: true, exam: band });
        }, band);
        await p.waitForFunction(
          () => __quest.session()?.def?.exam && document.body.dataset.screen === "play",
        );
        await p.waitForTimeout(350);
        const row = await p.evaluate(
          ({ band, attempt, mem, greenOnly, overlap }) => {
            const q = __quest,
              c = q.session(),
              scene = c.scene,
              canvas = q.engine.canvas;
            const g = canvas.getContext("2d");
            const draw = () => {
              g.resetTransform();
              scene.draw(g);
            };
            const print = g.fillText.bind(g);
            const history = [];
            const greensSeen = new Set(Object.values(mem).map((v) => v.green));
            let visible,
              recognized = 0,
              positions = 0,
              sample = null,
              keys = [];
            g.fillText = (s, x, y, ...a) => {
              const xy = new DOMPoint(x, y).matrixTransform(g.getTransform());
              xy.y *= 1000 / canvas.height;
              if (xy.y >= 575 && xy.y < 920) visible[Math.floor((xy.y - 575) / 115)]?.push(String(s));
              print(s, x, y, ...a);
            };
            for (let i = 0; i < 40; i++) {
              visible = [[], [], []];
              draw();
              const labels = visible.map((t) => t.join(" "));
              if (new Set(labels).size !== 3 || labels.includes("")) throw Error(JSON.stringify(labels));
              const k = JSON.stringify([...labels].sort());
              keys.push(k);
              // Infer the next answer from intersecting triples of printed buttons.
              // History is private to this sitting. Unknown ties use the first seat.
              const infer = () => {
                const remaining = labels.filter(x => !history.some(h => h.green === x));
                const possible = new Set(remaining);
                for (const h of history) {
                  const common = labels.filter(x => h.labels.includes(x));
                  if (common.includes(h.green)) {
                    if (common.length === 2) common.forEach(x => possible.delete(x));
                  } else if (common.length) {
                    for (const x of labels) if (!common.includes(x)) possible.delete(x);
                  }
                }
                return labels.indexOf([...possible][0] ?? remaining[0] ?? labels[0]);
              };
              const old = mem[k],
                slot = overlap ? infer() :
                  attempt === 2
                    ? greenOnly
                      ? labels.findIndex((t) => greensSeen.has(t))
                      : labels.indexOf(old?.green)
                    : 0;
              if (!overlap && slot >= 0 && attempt === 2) {
                recognized++;
                positions += +(old != null && slot !== old.slot);
              }
              scene.down({ x: 360, y: 627 + Math.max(0, slot) * 115 });
              visible = [[], [], []];
              draw();
              const greens = labels.map((_, j) => {
                const [r, v, b] = g.getImageData(
                  canvas.width * 0.11,
                  ((627 + j * 115) * canvas.height) / 1000,
                  1,
                  1,
                ).data;
                return v - r > 15 && v - b > 15;
              });
              if (greens.filter(Boolean).length !== 1)
                throw Error("No distinct feedback " + labels + " " + greens);
              const at = greens.indexOf(true);
              history.push({ labels, green: labels[at] });
              if (attempt === 1) mem[k] = { green: labels[at], slot: at };
              if (!i) sample = { labels, selected: labels[slot], feedback: labels[at] };
              scene.update(10);
            }
            delete g.fillText;
            const { total, report } = scene.dbg();
            scene.update(13);
            c.tick(1);
            return {
              band,
              attempt,
              total,
              report,
              recognized,
              positions,
              sample,
              mem,
              keys,
              passed: q.save().exams?.includes(band) ?? false,
            };
          },
          { band, attempt, mem, greenOnly, overlap },
        );
        Object.assign(mem, row.mem);
        delete row.mem;
        if (attempt === 2) row.orderChanged = row.keys.filter((k, i) => k !== results.at(-1).keys[i]).length;
        results.push(row);
        console.log(band, attempt, row.total, row.passed, row.orderChanged);
        await p.waitForTimeout(500);
      }
    }
    fs.writeFileSync(
      out + (overlap ? "overlap.json" : greenOnly ? "green.json" : "retake.json"),
      JSON.stringify(
        results.map(({ keys, ...r }) => r),
        null,
        2,
      ) + "\n",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
