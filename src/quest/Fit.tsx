/** @jsxImportSource ~/quest/paint */
// A word is never cut off ("muchas gr…"): the text shrinks until it fits its line; a long sentence goes onto two small lines of the same height.
import { useLayoutEffect, useRef } from "react";
/** `own`: a word of the lessons, its English (if any) stands beside it already: the app must not add another one */
export function Fit({ text, max, min = 24, className = "", own }: { text: string; max: number; min?: number; className?: string; own?: boolean }) {
  const r = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = r.current; if (!el) return; let w = -1;
    const fit = () => { if (el.clientWidth === w) return; w = el.clientWidth; const s = el.style; s.whiteSpace = "nowrap"; s.lineHeight = ""; s.fontSize = `${max}px`; if (el.scrollWidth <= w) return; s.fontSize = `${Math.max(min, Math.floor(max * w / el.scrollWidth))}px`; if (el.scrollWidth <= w) return; s.whiteSpace = "normal"; s.lineHeight = "1.02"; };
    fit(); const o = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit); o?.observe(el); return () => o?.disconnect();
  }, [text, max, min]);
  return <div ref={r} data-fit data-own={own || undefined} className={`overflow-hidden ${className}`} style={{ fontSize: max, paddingBottom: ".16em", marginBottom: "-.16em" /* the tails of g, j, p, q, y stay whole */ }}>{text}</div>;
}
/**
 * THE WORD BAR of all 55 games: the Spanish on top and biggest, its English small under it, never a cut word, never higher than its place
 * (what is said about the last answer stands right under it). First one line each; only a long line is broken in two.
 * `asked`: the meaning is the question itself (a word no picture can say), so it stands in orange.
 */
export function Ask({ es, en, asked, wide }: { es?: string; en?: string; asked?: boolean; wide: boolean }) {
  const r = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = r.current; if (!el) return; let w = -1;
    const fit = () => {
      if (el.clientWidth === w || !el.clientWidth) return; w = el.clientWidth;
      const rows = [...el.children] as HTMLElement[], H = wide ? 62 : 72, two = rows.length === 2;
      const ok = (size: number, wrap: boolean) => {
        rows.forEach((x, i) => { const s = x.style; s.whiteSpace = wrap ? "normal" : "nowrap"; s.fontSize = `${i ? Math.max(17, Math.min(24, Math.round(size * 0.62))) : size}px`; });
        return rows.every((x) => x.scrollWidth <= w + 1) && el.scrollHeight <= H;
      };
      for (let k = two ? 37 : 40; k >= 25; k--) if (ok(k, false)) return;
      for (let k = 32; k >= 15; k--) if (ok(k, true)) return;
    };
    fit(); const o = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit); o?.observe(el); return () => o?.disconnect();
  }, [es, en, wide]);
  return (
    <div ref={r} data-ask className="min-w-0 flex-1 leading-[1.06] [text-wrap:balance]">
      {es && <div data-own="" className="font-extrabold text-slate-800">{es}</div>}
      {en && <div data-en data-own="" className={es ? `font-bold leading-[1.1] ${asked ? "text-orange-700" : "text-slate-500"}` : "font-extrabold text-orange-700"}>{en}</div>}
    </div>
  );
}
