// This adventure mounts outside QuestApp. Keep its two-thumb gestures local
// and fit the whole stage even when the host browser has already zoomed.
export function fitGame(stage: HTMLElement) {
  const view = window.visualViewport;
  const fit = () => {
    if (!view || !view.width || !view.height || !view.scale) return;
    const { width, height, scale, offsetLeft, offsetTop } = view;
    // Size in unzoomed pixels first, so button sizes and the GPU budget stay
    // the same. Only the outer stage follows the browser's visible rectangle.
    stage.style.width = Math.round(width * scale) + "px";
    stage.style.height = Math.round(height * scale) + "px";
    stage.style.transform =
      scale === 1 && !offsetLeft && !offsetTop
        ? ""
        : `translate(${offsetLeft}px, ${offsetTop}px) scale(${1 / scale})`;
  };
  const gestures = ["gesturestart", "gesturechange", "gestureend", "dblclick", "touchmove"];
  const preventZoom = (event: Event) => {
    if (event.type === "touchmove" && (event as TouchEvent).touches.length < 2) return;
    if (event.cancelable) event.preventDefault();
  };
  for (const type of gestures) document.addEventListener(type, preventZoom, { capture: true, passive: false });
  view?.addEventListener("resize", fit);
  view?.addEventListener("scroll", fit);
  window.addEventListener("resize", fit);
  window.addEventListener("pageshow", fit);
  fit();
  return () => {
    for (const type of gestures) document.removeEventListener(type, preventZoom, true);
    view?.removeEventListener("resize", fit);
    view?.removeEventListener("scroll", fit);
    window.removeEventListener("resize", fit);
    window.removeEventListener("pageshow", fit);
  };
}

// Pointer coordinates and DOM rectangles use the same space. Map both to
// the canvas layout once per press rather than reading layout on every drag.
export function pointerSpace(canvas: HTMLCanvasElement) {
  const box = canvas.getBoundingClientRect();
  const width = canvas.clientWidth,
    height = canvas.clientHeight;
  return {
    short: Math.min(width, height),
    x: (client: number) => ((client - box.left) * width) / box.width,
    y: (client: number) => ((client - box.top) * height) / box.height,
  };
}
