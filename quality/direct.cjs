/**
 * Loaded before every test (NODE_OPTIONS, run.mjs) except the ones about the start page: the game opens as it did before 30 Dec 2026, without asking for a name first (players.ts, `direct`).
 * Without this every one of some hundred tests would have to write a name before it may look at what it is about. The start page itself is tested the way a family meets it: scripts/inspect/names.cjs ("names").
 * By hand:  node -r ./quality/direct.cjs scripts/inspect/<test>.cjs
 */
const Module = require("node:module"), load = Module._load, done = new WeakSet();
// Darwin has no /proc sweep. Keep only child handles owned by this test.
// Detached helpers can hold the test output open even after Node exits.
if (process.platform === "darwin" && process.env.QUALITY_SIGN) {
  const helpers = new Set();
  require("node:diagnostics_channel").subscribe("child_process", ({ process: child }) => {
    child.once("spawn", () => helpers.add(child));
    child.once("exit", () => helpers.delete(child));
  });
  process.once("exit", () => {
    for (const child of helpers)
      if (child.exitCode === null && child.signalCode === null) {
        try { child.kill("SIGKILL"); } catch { /* already closed */ }
      }
  });
}
const mark = () => { window.__palDirect ??= 1; }; // a test that wants the real start for one of its scenes sets it to 0 itself
const wrap = (proto, name, after) => { const was = proto?.[name]; if (typeof was !== "function" || was.direct) return; const now = async function (...a) { const r = await was.apply(this, a); await after(r); return r; }; now.direct = true; proto[name] = now; };
function patch(pw) {
  for (const n of ["chromium", "webkit", "firefox"]) {
    let type; try { type = pw[n]; } catch { continue; } if (!type || done.has(type)) continue; done.add(type);
    // A few older checks still specify the Linux binary. Use the very same
    // Chromium found by the runner on macOS. Preserve all other launch options.
    if (n === "chromium" && process.platform === "darwin" && process.env.CHROME) {
      const launch = type.launch;
      type.launch = function(options, ...args) {
        if (options?.executablePath === "/usr/bin/chromium")
          options = { ...options, executablePath: process.env.CHROME };
        return launch.call(this, options, ...args);
      };
    }
    wrap(type, "launchPersistentContext", (c) => c.addInitScript(mark));
    wrap(type, "launch", (b) => { wrap(b, "newContext", (c) => c.addInitScript(mark)); });
  }
}
Module._load = function (id, ...rest) { const m = load.call(this, id, ...rest); if (id === "playwright" || id === "playwright-core" || id === "@playwright/test") patch(m); return m; };
