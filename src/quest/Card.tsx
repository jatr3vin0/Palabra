/** @jsxImportSource ~/quest/paint */
import { useEffect, useLayoutEffect, useReducer, useRef, type ReactNode } from "react";

/**
 * The one card every menu of the app sits on, upright and sideways.
 * Upright it is as wide as the glass. Sideways it measures itself: narrow and centred when its contents fit, two balanced columns when they do not.
 * `list` = a long list: it takes the whole width (its own grids get more columns, see `[[data-wide]_&]:`) and scrolls.
 * `onClose` = a ✕ that stays in the corner while the list scrolls, so the way out is always in reach.
 */
export function Card({ children, dark, list, onClose }: { children: ReactNode; dark?: boolean; list?: boolean; onClose?: () => void }) {
  const card = useRef<HTMLDivElement>(null), flow = useRef<HTMLDivElement>(null);
  const [, again] = useReducer((n: number) => n + 1, 0);
  useEffect(() => { window.addEventListener("resize", again); return () => window.removeEventListener("resize", again); }, []);
  useLayoutEffect(() => {
    const c = card.current, f = flow.current;
    if (!c || !f) return;
    c.style.maxWidth = ""; f.dataset.cols = "1";
    if (list || !c.closest("[data-wide]")) return;
    c.style.maxWidth = "800px";
    if (c.scrollHeight > c.clientHeight + 2) { c.style.maxWidth = "1380px"; f.dataset.cols = "2"; }
  });
  return (
    <div className="pal-veil pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-slate-900/50 p-4">
      <div ref={card} className={`pal-card relative max-h-full w-full overflow-y-auto rounded-[32px] p-6 shadow-2xl ${dark ? "bg-indigo-900/95" : "bg-white/97"}`}>
        {onClose && <button aria-label="Volver" className="pointer-events-auto sticky right-0 top-0 z-10 float-right ml-3 h-[88px] w-[88px] rounded-full bg-white text-[34px] font-black text-slate-700 shadow-[0_4px_0_rgba(0,0,0,.22)] ring-2 ring-slate-200 active:translate-y-[2px]" onClick={onClose}>✕</button>}
        <div ref={flow} className="pal-flow">{children}</div>
      </div>
    </div>
  );
}
