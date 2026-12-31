// An incoming call can interrupt the audio session without hiding the page.
// Listen before the first touch, including taps on a word or the pause screen.
export function recoverSound(ac: AudioContext | null, interrupt: (on: boolean) => void) {
  if (!ac) return () => {};
  let active = ac.state === "running",
    waiting = false,
    closed = false,
    cycling = false;
  let check: ReturnType<typeof setTimeout> | undefined, retry: ReturnType<typeof setTimeout> | undefined;
  const blocked = () => ac.state !== "running" && ac.state !== "closed";
  const wake = () => {
    if (!closed && !document.hidden && blocked()) void ac.resume().catch(() => {});
  };
  const reset = () => {
    if (cycling || closed || document.hidden || ac.state === "closed") return;
    cycling = true;
    void ac
      .suspend()
      .catch(() => {})
      .then(() => {
        cycling = false;
        wake();
      });
  };
  const change = () => {
    if (closed) return;
    if (ac.state === "running") active = true;
    if (!active) return; // the initial browser autoplay lock is normal
    if (blocked() === waiting) return;
    waiting = blocked();
    interrupt(waiting);
    clearTimeout(retry);
    if (waiting && !cycling) {
      wake();
      retry = setTimeout(() => {
        if (waiting) reset();
      }, 650);
    }
  };
  const checkReturn = () => {
    clearTimeout(check);
    if (document.hidden || closed) return;
    change();
    wake();
    // Occasionally the browser reports "running" while its clock is frozen.
    const start = ac.currentTime;
    check = setTimeout(() => {
      if (active && !document.hidden && ac.state === "running" && ac.currentTime === start) reset();
    }, 360);
  };
  const touches = ["pointerdown", "touchend", "keydown", "click"];
  for (const key of touches) window.addEventListener(key, wake, { capture: true, passive: true });
  ac.addEventListener("statechange", change);
  window.addEventListener("focus", checkReturn);
  window.addEventListener("pageshow", checkReturn);
  document.addEventListener("visibilitychange", checkReturn);
  return () => {
    closed = true;
    clearTimeout(check);
    clearTimeout(retry);
    ac.removeEventListener("statechange", change);
    window.removeEventListener("focus", checkReturn);
    window.removeEventListener("pageshow", checkReturn);
    document.removeEventListener("visibilitychange", checkReturn);
    for (const key of touches) window.removeEventListener(key, wake, true);
  };
}
