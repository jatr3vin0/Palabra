/**
 * The upper row of a game (hearts, shield, helmet, coins, the way to the flag) always fits beside the "?" button. With the whole armor on, a streak and "11/12" it was longer than its place, and the "?" lay on the
 * goal, on every phone held sideways (family year, 28 Dec 2026). The row is measured at full size and then drawn as much smaller as it needs: `--fit` (games/screen.ts).
 * Check: scripts/inspect/hud-full.cjs
 */
import { useCallback, useLayoutEffect, useRef } from "react";
import { observeSize } from "./observeSize";

function fit(row: HTMLElement): void {
  const goal = row.querySelector<HTMLElement>("[data-goal]"), last = row.lastElementChild as HTMLElement | null, first = row.firstElementChild as HTMLElement | null;
  if (!goal || !last || !first) return;
  const old = row.style.getPropertyValue("--fit");
  row.style.setProperty("--fit", "1"); goal.style.flex = "0 0 auto"; // the goal plate normally takes what is left: now its own size counts
  const need = last.offsetLeft + last.offsetWidth - first.offsetLeft, have = row.clientWidth;
  goal.style.flex = "";
  // Leave a real 38px touch target even when armor and a long score
  // squeeze the other plates. Only the surplus width can be shrunk.
  const exit = parseFloat(getComputedStyle(row).getPropertyValue("--h1-exit")) || 0;
  let k = have > 0 && need > have ? have / need : 1;
  if (k * first.offsetWidth < exit && need > first.offsetWidth)
    k = (have - exit) / (need - first.offsetWidth);
  const now = Math.max(0.5, k).toFixed(3);
  row.style.setProperty("--fit", now === old ? old : now);
}
export function useFitRow(): (el: HTMLDivElement | null) => void {
  const row = useRef<HTMLDivElement | null>(null), stop = useRef<() => void>(() => {});
  useLayoutEffect(() => { if (row.current) fit(row.current); }); // after every change of hearts, coins or goal
  return useCallback((el: HTMLDivElement | null) => {
    stop.current(); stop.current = () => {}; row.current = el; if (!el) return;
    // the row itself (the phone is turned, the "?" arrives) and its plates (the picture of the shield is loaded a moment later than the row is drawn)
    const again = () => { if (row.current === el) fit(el); }, offs = [el, ...Array.from(el.children)].map((e) => observeSize(e, again));
    el.addEventListener("load", again, true); // pictures inside
    // Three things change the row from another part of the page: the screen gives it its place and size (class "pal-display" and `--h1-…` on .pal-shell; on a busy phone that comes AFTER the row, 30 Dec 2026), the "?" arrives, and a notice ("¡Hora dorada!") steps into it. All are told here before the
    // picture is painted. The size alone is only told a frame later, and while the first game loads that was a third of a second in which the row reached far over the edge (29 Dec 2026).
    const came = typeof MutationObserver === "undefined" ? null : new MutationObserver(again), shell = el.closest(".pal-shell");
    came?.observe(el, { childList: true, subtree: true }); if (shell) came?.observe(shell, { attributes: true, attributeFilter: ["style", "class"] });
    came?.observe(document.body, { childList: true, attributes: true, attributeFilter: ["data-screen"] }); // the "?" that takes a piece of the row, and the word "play" that gives the row its place
    stop.current = () => { offs.forEach((off) => off()); came?.disconnect(); el.removeEventListener("load", again, true); };
  }, []);
}
