// A page switch or pause can swallow keyup and pointerup, especially on mobile.
export function onInterrupt(reset: () => void) {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("blur", reset);
  window.addEventListener("palabra:pause", reset);
  document.addEventListener("visibilitychange", reset);
  return () => {
    window.removeEventListener("blur", reset);
    window.removeEventListener("palabra:pause", reset);
    document.removeEventListener("visibilitychange", reset);
    reset();
  };
}
