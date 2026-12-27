/** Resize delivery happens during layout. Write sizes in the next frame,
 * outside that delivery, so an ancestor and a fitted child can both settle. */
export function observeSize(el: Element, fit: () => void) {
  if (typeof ResizeObserver === "undefined") return () => {};
  let frame = 0;
  const observer = new ResizeObserver(() => {
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; fit(); });
  });
  observer.observe(el);
  return () => { observer.disconnect(); cancelAnimationFrame(frame); };
}
