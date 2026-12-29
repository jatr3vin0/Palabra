// Check both matching screens in real time. A shake hidden by the answer is a miss.
module.exports = async function checkMiss(page, wrong, right, file) {
  const red = page.locator(".meet-no");
  await page.waitForFunction(() => document.querySelector(".meet-no"), null, { timeout: 5000 });
  const start = await red.evaluate(b => {
    const r = b.getBoundingClientRect();
    if (!b.contains(document.elementFromPoint(r.x + r.width/2, r.y + r.height/2)) ||
        document.querySelector(".meet-yes,[data-correction]") ||
        !getComputedStyle(b).boxShadow.includes("255, 52, 85")) throw Error("Wrong card hidden or missing red ring");
    return { word: b.dataset.match ?? b.dataset.find, time: performance.now() };
  });
  if (start.word !== wrong || wrong === right) throw Error("Wrong card indicated");
  await page.screenshot({ path: file + "-red.jpg", quality: 85 });
  const answer = page.locator(".meet-yes,[data-correction]");
  await page.waitForFunction(() => document.querySelector(".meet-yes,[data-correction]"), null, { timeout: 2500 });
  const result = await answer.evaluate(b => ({
    word: b.dataset.correction ?? b.dataset.find,
    time: performance.now(),
    red: !!document.querySelector(".meet-no"),
  }));
  if (result.red || result.word !== right || result.time - start.time < 350)
    throw Error("Correction too early or wrong picture " + JSON.stringify({start, result}));
  if (await answer.getAttribute("data-correction")) await page.waitForTimeout(310);
  await page.screenshot({ path: file + "-wrong.jpg", quality: 85 });
  // In the word round the lesson waits for him: he touches the right card, where the hand points, and only then it goes on.
  const card = page.locator(`[data-match="${right}"]`);
  if (await card.count()) { const step = await page.locator("[data-meet=recap]").getAttribute("data-step"); const r = await card.first().evaluate((b) => { const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await page.touchscreen.tap(...r);
    await page.waitForFunction((s) => document.querySelector("[data-meet=recap]")?.dataset.step !== s, step, { timeout: 4000 }); }
};
