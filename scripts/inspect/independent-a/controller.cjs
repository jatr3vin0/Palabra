// Promise-valued waitForFunction predicates can resolve with false on
// Playwright 1.66. Await the value of each probe before deciding to stop.
async function until(page, test, arg, what, timeout = 20000) {
  const end = Date.now() + timeout;
  do {
    if (await page.evaluate(test, arg)) return true;
    await page.waitForTimeout(100);
  } while (Date.now() < end);
  throw Error("Did not observe " + what);
}

// Only the local test server adds this message handler. Checking the cache
// name alone can count an installation still controlled by the old worker.
const identify = script => Buffer.from(script.toString() +
  '\nself.addEventListener("message", e => { if (e.data === "recording-test") e.ports[0].postMessage(BUILD); });');
const buildId = script => script.toString().match(/const BUILD = "([^"]+)"/)[1];
const controlled = (page, build) => until(page, async expected => {
  const workers = navigator.serviceWorker, owner = workers.controller;
  if (owner?.state !== "activated") return false;
  const reg = await workers.getRegistration();
  if (reg?.active !== owner || reg.installing || reg.waiting) return false;
  const id = await new Promise(resolve => {
    const { port1, port2 } = new MessageChannel();
    const done = value => { clearTimeout(timer); port1.close(); resolve(value); };
    const timer = setTimeout(() => done(""), 1000);
    port1.onmessage = e => done(e.data);
    try { owner.postMessage("recording-test", [port2]); } catch { done(""); }
  });
  return id === expected && owner === workers.controller && (await caches.keys()).includes("shell-" + id);
}, build, "active controlling build " + build);
module.exports = { until, identify, controlled, buildId };
