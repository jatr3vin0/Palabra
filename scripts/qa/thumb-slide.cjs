// Use WebKit's real capture for the moving pointer, plus a second touch
// held on the other thumb. Capture keeps delivering moves to the first button.
const { webkit } = require("playwright");
const { observe } = require("./touch-observe.cjs");
const { roster } = require("./game-contract.cjs");
const assert = require("node:assert/strict");
async function check(p) {
  const points = await p.evaluate(() => {
    const points = {};
    for (const b of document.querySelectorAll("#arcade-controls [data-dir]")) {
      const r = b.getBoundingClientRect();
      points[b.dataset.dir] = [r.x + r.width / 2, r.y + r.height / 2];
    }
    return points;
  });
  if (!points.left) return false;
  const held = () =>
    p.evaluate(() =>
      [...document.querySelectorAll("#arcade-controls [data-held]")]
        .map((b) => b.dataset.dir)
        .sort(),
    );
  const touch = (kind) =>
    p.evaluate((kind) => {
      const b = document.querySelector('#arcade-controls [data-dir="up"]');
      b.dispatchEvent(
        new PointerEvent("pointer" + kind, {
          bubbles: true,
          pointerId: 107,
          pointerType: "touch",
        }),
      );
    }, kind);
  await p.mouse.move(...points.left);
  await p.mouse.down();
  try {
    assert.deepEqual(await held(), ["left"]);
    await p.mouse.move(...points.right, { steps: 6 });
    assert.deepEqual(await held(), ["right"]);
    await touch("down");
    assert.deepEqual(await held(), ["right", "up"]);
    await p.mouse.move(...points.left, { steps: 6 });
    assert.deepEqual(await held(), ["left", "up"]);
    await touch("cancel");
    assert.deepEqual(await held(), ["left"]);
  } finally {
    await p.mouse.up();
  }
  assert.deepEqual(await held(), []);
  await p.evaluate(
    () =>
      new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
  );
  assert.deepEqual(await p.evaluate(() => [...__quest.engine.dpadHeld]), []);
  // A real touch remains targeted at its capture owner. Exercise the
  // touch path separately from the trusted mouse capture above.
  for (const event of ["resize", "palabra:pause"]) {
    const result = await p.evaluate(
      ({ points, event }) => {
        const b = document.querySelector('#arcade-controls [data-dir="left"]');
        function send(kind, [clientX, clientY]) {
          b.dispatchEvent(
            new PointerEvent("pointer" + kind, {
              pointerId: 113,
              pointerType: "touch",
              clientX,
              clientY,
              bubbles: true,
            }),
          );
        }
        send("down", points.left);
        send("move", points.right);
        const e = __quest.engine;
        const reversed = e.dpadHeld.still("right") && !e.dpadHeld.still("left");
        window.dispatchEvent(new Event(event));
        send("move", points.left);
        const held = document.querySelector("#arcade-controls [data-held]");
        send("cancel", points.left);
        return (
          reversed &&
          !held &&
          !e.dpadHeld.still("right") &&
          !e.dpadHeld.still("left")
        );
      },
      { points, event },
    );
    assert(result, "Touch reversal or interruption failed on " + event);
  }
  return true;
}
async function main() {
  const ids = process.argv.length > 2 ? process.argv.slice(2) : roster;
  const b = await require("./browser.cjs").launch();
  try {
    for (const view of ["p", "l"]) {
      const p = await b.newPage({
        viewport:
          view === "p"
            ? { width: 393, height: 668 }
            : { width: 741, height: 323 },
        hasTouch: true,
        isMobile: true,
        serviceWorkers: "block",
      });
      await p.goto(process.env.QUEST_URL || "http://127.0.0.1:8169/");
      await p.waitForFunction(() => window.__quest);
      for (const id of ids) {
        try {
          await p.evaluate(observe, { id, level: 1, gender: "boy" });
          await p.waitForFunction(
            () => !__quest.engine.gate && __quest.session().t > 0.12,
          );
          if (await p.locator("#arcade-controls[data-demo]").count())
            await p.touchscreen.tap(
              ...(view === "p" ? [204, 395] : [364, 209]),
            );
          console.log(id, view, (await check(p)) ? "PASS" : "no arrows");
        } catch (e) {
          console.error(id, view, e.message);
          process.exitCode = 1;
        }
      }
      await p.close();
    }
  } finally {
    await b.close();
  }
}
if (require.main === module)
  main().catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
