// Changing orientation, pausing or switching pages can swallow input releases.
export function onInterrupt(reset: () => void) {
  if (typeof window === "undefined") return () => {};
  let wide = window.innerWidth > window.innerHeight;
  function resize() {
    const next = window.innerWidth > window.innerHeight;
    // Browser chrome can resize the viewport during a valid hold.
    if (next === wide) return;
    wide = next;
    reset();
  }
  window.addEventListener("blur", reset);
  window.addEventListener("resize", resize);
  window.addEventListener("palabra:pause", reset);
  document.addEventListener("visibilitychange", reset);
  return () => {
    window.removeEventListener("blur", reset);
    window.removeEventListener("resize", resize);
    window.removeEventListener("palabra:pause", reset);
    document.removeEventListener("visibilitychange", reset);
    reset();
  };
}
