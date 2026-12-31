// Optional local instrumentation for a phone test. One counter per active
// session. Use the real frame times before the simulation limits a large dt.
export function boardMeter() {
  if (typeof location === "undefined" || new URLSearchParams(location.search).get("fps") !== "1") return;
  const badge = document.createElement("span");
  badge.id = "board-fps";
  badge.setAttribute("aria-hidden", "true");
  badge.style.cssText =
    "position:fixed;z-index:1110;top:env(safe-area-inset-top,0px);left:50%;transform:translateX(-50%);font:700 11px/14px monospace;white-space:nowrap;color:#bdffdf;background:#061a2cde;border-radius:3px;padding:0 4px;pointer-events:none";
  let before = 0,
    count = 0,
    sum = 0,
    recent = 0,
    frames = 0,
    worst = 0,
    slow = 0,
    ended = false;
  return {
    hide() {
      badge.remove();
      before = 0;
    },
    reset() {
      this.hide();
      count = sum = recent = frames = worst = slow = 0;
      ended = false;
    },
    tick(now: number, active: boolean, over: boolean) {
      if (ended) return;
      if (over) {
        ended = true;
        if (count)
          badge.textContent =
            Math.round(sum / 1000) +
            "s · " +
            ((1000 * count) / sum).toFixed(1) +
            " FPS · >50 ms ×" +
            slow +
            " · max " +
            Math.round(worst) +
            " ms";
        return;
      }
      if (!active || document.hidden) {
        before = 0;
        return;
      }
      if (!before) {
        before = now;
        return;
      }
      const elapsed = now - before;
      before = now;
      if (elapsed <= 0) return;
      count++;
      frames++;
      recent += elapsed;
      sum += elapsed;
      if (elapsed > 50) slow++;
      worst = Math.max(worst, elapsed);
      if (recent >= 1000) {
        badge.textContent = ((frames * 1000) / recent).toFixed(1) + " FPS";
        if (!badge.isConnected) document.body.append(badge);
        frames = recent = 0;
      }
    },
  };
}
