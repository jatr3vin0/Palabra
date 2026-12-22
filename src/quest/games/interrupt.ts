import type { GameCtx, Session } from "../engine";

// Changing orientation, pausing or switching pages can swallow input releases.
export function onInterrupt(reset: () => void, onBlur = reset) {
  if (typeof window === "undefined") return () => {};
  let wide = window.innerWidth > window.innerHeight;
  function resize() {
    const next = window.innerWidth > window.innerHeight;
    // Browser chrome can resize the viewport during a valid hold.
    if (next === wide) return;
    wide = next;
    reset();
  }
  window.addEventListener("blur", onBlur);
  window.addEventListener("resize", resize);
  window.addEventListener("palabra:pause", reset);
  document.addEventListener("visibilitychange", reset);
  return () => {
    window.removeEventListener("blur", onBlur);
    window.removeEventListener("resize", resize);
    window.removeEventListener("palabra:pause", reset);
    document.removeEventListener("visibilitychange", reset);
    reset();
  };
}

// These scenes commit on pointerup. Clear the pending gesture before the
// engine forwards a pointercancel to the release handler.
export function onBoardInterrupt(c: GameCtx, reset: () => void, shouldResetOnBlur?: () => boolean) {
  const canvas = (c as Partial<Session>).engine?.canvas;
  let owner: number | undefined;
  function clear() {
    owner = undefined;
    c.ptr.down = false;
    reset();
  }
  const blur = shouldResetOnBlur ? () => {
    if (shouldResetOnBlur()) clear();
  } : clear;
  if (!canvas) return onInterrupt(clear, blur);
  function start(event: PointerEvent) {
    owner = event.pointerId;
  }
  function end(event: PointerEvent) {
    if (owner === event.pointerId) owner = undefined;
  }
  function cancel(event: PointerEvent) {
    if (event.type === "pointercancel" || owner === event.pointerId) clear();
  }
  canvas.addEventListener("pointerdown", start, true);
  canvas.addEventListener("pointerup", end, true);
  canvas.addEventListener("pointercancel", cancel, true);
  canvas.addEventListener("lostpointercapture", cancel, true);
  const detach = onInterrupt(clear, blur);
  return () => {
    canvas.removeEventListener("pointerdown", start, true);
    canvas.removeEventListener("pointerup", end, true);
    canvas.removeEventListener("pointercancel", cancel, true);
    canvas.removeEventListener("lostpointercapture", cancel, true);
    detach();
  };
}
