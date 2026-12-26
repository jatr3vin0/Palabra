/** @jsxImportSource ~/quest/paint */
// A word is never cut off ("muchas gr…"): the text shrinks until it fits its line; a long sentence goes onto two small lines of the same height.
import { useLayoutEffect, useRef } from "react";
export function Fit({ text, max, min = 24, className = "" }: { text: string; max: number; min?: number; className?: string }) {
  const r = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = r.current; if (!el) return; let w = -1;
    const fit = () => { if (el.clientWidth === w) return; w = el.clientWidth; const s = el.style; s.whiteSpace = "nowrap"; s.lineHeight = ""; s.fontSize = `${max}px`; if (el.scrollWidth <= w) return; s.fontSize = `${Math.max(min, Math.floor(max * w / el.scrollWidth))}px`; if (el.scrollWidth <= w) return; s.whiteSpace = "normal"; s.lineHeight = "1.02"; };
    fit(); const o = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit); o?.observe(el); return () => o?.disconnect();
  }, [text, max, min]);
  return <div ref={r} data-fit className={`overflow-hidden ${className}`} style={{ fontSize: max, paddingBottom: ".16em", marginBottom: "-.16em" /* the tails of g, j, p, q, y stay whole */ }}>{text}</div>;
}
