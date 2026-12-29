// Scripted touchscreen walkthrough, real clocks. This is an observation, not a naive-player model.
const { chromium } = require("playwright"),
  fs = require("node:fs");
const out = process.env.LEARNING_OUTPUT || "docs/independent-b-evidence/";
(async () => {
  const b = await chromium.launch({
    executablePath: process.env.CHROME || "/usr/bin/chromium",
    args: ["--disable-dev-shm-usage"],
  });
  try {
    const p = await b.newPage({ viewport: { width: 393, height: 750 }, hasTouch: true, isMobile: true });
    p.setDefaultTimeout(+(process.env.DRIVER_TIMEOUT||12000));
    p.on("pageerror", (e) => console.error(e.message.slice(0, 100)));
    await p.goto("http://127.0.0.1:8218/");
    const clock = Date.now(),
      at = () => +((Date.now() - clock) / 1000).toFixed(1);
    const compare = process.argv[2];
    const shot = async (name) =>
      !compare && p.screenshot({ path: out + name + ".jpg", type: "jpeg", quality: 75 });
    await p.locator("[data-pilgrim=girl]").tap();
    await p.locator(".pal-start .pal-next").tap();
    let log = [],
      last = "",
      start = 0,
      wrong = false,
      fired = false,
      seen = false;
    for (let i = 0; i < 255; i++) {
      await p.waitForTimeout(290);
      const x = await p.evaluate(() => {
        const m =
          document.querySelector('[data-meet][data-now]:not([data-now=""])') ||
          document.querySelector("[data-meet]");
        return {
          phase: m?.dataset.meet,
          word: m?.dataset.now,
          step: m?.dataset.step,
          options: [...document.querySelectorAll("[data-find],[data-match]")].map(
            (b) => b.dataset.find || b.dataset.match,
          ),
          text: document.body.innerText.replace(/\s+/g, " ").slice(0, 95),
          path: !!document.querySelector("[data-path]"),
          written: !!document.querySelector("[data-written]"),
        };
      });
      const key = x.phase + "/" + x.word + "/" + x.step;
      if (key !== last) {
        log.push([at(), x]);
        console.log(at(), key, x.options.join(","), x.text);
        last = key;
        start = at();
        fired = false;
      }
      if (x.path) {
        await p.waitForTimeout(2800);
        await shot("road");
        break;
      }
      if (x.phase === "basics" && x.word && at() - start > 0.6 && !fired) {
        if (x.word === "derecha") await shot("steps");
        const button = p.locator('[data-meet] [aria-label="' + x.word + '"]').first(),
          pos = await button.boundingBox();
        if (pos) {
          await p.mouse.move(pos.x + pos.width / 2, pos.y + pos.height / 2);
          await p.mouse.down();
          await p.waitForTimeout(620);
          await p.mouse.up();
          fired = true;
        }
      }
      if (x.phase === "see" && at() - start > 1 && !fired) {
        if (!seen) {
          await shot("teach");
          seen = true;
        }
        await p.locator("[data-word]").first().tap({ force: true });
        fired = true;
      }
      if (x.phase === "find" && x.options.length && at() - start > 1.6 && !fired) {
        const option = wrong ? x.word : x.options.find((o) => o !== x.word);
        if (!wrong) await shot("find");
        await p.locator('[data-find="' + option + '"]').tap({ force: true });
        fired = true;
        if (!wrong) {
          wrong = true;
          await p.waitForTimeout(900);
          await shot("correction");
        }
      }
      if (x.phase === "recap" && at() - start > 1.5 && !fired) {
        await p.locator('[data-match="' + x.word + '"]').tap({ force: true });
        fired = true;
      }
      if (at() - start > 9) {
        await shot("stop");
        break;
      }
    }
    if (compare) {
      const direction = await p.evaluate(() =>
        performance
          .getEntriesByType("resource")
          .filter((r) => r.name.includes("/narrator/0e83d08") || r.name.includes("/narrator/3fe2ae9"))
          .map((r) => r.name.split("/").pop()),
      );
      fs.writeFileSync(
        out + "comparison.json",
        JSON.stringify({ ref: compare, direction, log }, null, 2) + "\n",
      );
      return;
    }
    fs.writeFileSync(out + "opening.json", JSON.stringify(log, null, 2) + "\n");
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
