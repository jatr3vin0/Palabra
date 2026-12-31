// Node checks on macOS lack /proc. A detached child can outlive its
// parent with both output pipes open. Track only this test process's
// own ChildProcess handles, including browsers launched by Playwright.
if (process.platform === "darwin" && process.env.QUALITY_SIGN) {
  const live = new Set();
  require("node:diagnostics_channel").channel("child_process").subscribe(({ process: child }) => {
    live.add(child);
    child.once("exit", () => live.delete(child));
    child.once("close", () => live.delete(child));
  });
  process.on("exit", () => {
    for (const child of live) {
      if (child.pid && child.exitCode === null && child.signalCode === null) {
        try { child.kill("SIGKILL"); } catch { /* already gone */ }
      }
    }
  });
}
