/**
 * The upper row of a game (hearts, shield, helmet, coins, the way to the flag) always fits beside the "?" button. With the whole armor on, a streak and "11/12" it was longer than its place, and the "?" lay on the
 * goal, on every phone held sideways (family year, 28 Dec 2026). The row is measured at full size and then drawn as much smaller as it needs: `--fit` (games/screen.ts).
 * Check: scripts/inspect/hud-full.cjs
 */
import { useCallback, useLayoutEffect, useRef } from "react";

function fit(row: HTMLElement): void {
  const goal = row.querySelector<HTMLElement>("[data-goal]"), last = row.lastElementChild as HTMLElement | null, first = row.firstElementChild as HTMLElement | null;
  if (!goal || !last || !first) return;
  const old = row.style.getPropertyValue("--fit");
  row.style.setProperty("--fit", "1"); goal.style.flex = "0 0 auto"; // the goal plate normally takes what is left: now its own size counts
  const need = last.offsetLeft + last.offsetWidth - first.offsetLeft, have = row.clientWidth;
  goal.style.flex = "";
  const k = have > 0 && need > have ? Math.max(0.6, have / need) : 1, now = k.toFixed(3);
  row.style.setProperty("--fit", now === old ? old : now);
}
export function useFitRow(): (el: HTMLDivElement | null) => void {
  const row = useRef<HTMLDivElement | null>(null), watch = useRef<ResizeObserver | null>(null);
  useLayoutEffect(() => { if (row.current) fit(row.current); }); // after every change of hearts, coins or goal
  return useCallback((el: HTMLDivElement | null) => {
    watch.current?.disconnect(); row.current = el;
    if (!el || typeof ResizeObserver === "undefined") return;
    let w = -1; // only a new width counts, not the one we set ourselves
    watch.current = new ResizeObserver(() => { const full = Math.round(el.clientWidth * Number(el.style.getPropertyValue("--fit") || 1)); if (Math.abs(full - w) > 1) { w = full; fit(el); } });
    watch.current.observe(el);
  }, []);
}
