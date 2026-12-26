/** @jsxImportSource ~/quest/paint */
import { useEffect, useLayoutEffect, useReducer, useRef, type ReactNode } from "react";
import { sound } from "./sound";

/**
 * The one card every menu of the app sits on, upright and sideways.
 * Upright it is as wide as the glass. Sideways it measures itself: narrow and centred when its contents fit, two balanced columns when they do not.
 * `list` = a long list: it takes the whole width (its own grids get more columns, see `[[data-wide]_&]:`) and scrolls.
 * `onClose` = a ✕ in its own strip at the top: the contents scroll UNDER that strip, so it can never lie on a word (owner, 26 Dec: it covered a title on the iPhone). `title` = what stands beside the ✕.
 */
export function Card({ children, dark, list, onClose, title }: { children: ReactNode; dark?: boolean; list?: boolean; onClose?: () => void; title?: ReactNode }) {
  const card = useRef<HTMLDivElement>(null), flow = useRef<HTMLDivElement>(null);
  useEffect(() => { sound("page", { vol: 0.6 }); }, []); // it opens with the turn of a page
  const [, again] = useReducer((n: number) => n + 1, 0);
  useEffect(() => { window.addEventListener("resize", again); return () => window.removeEventListener("resize", again); }, []);
  useLayoutEffect(() => {
    const c = card.current, f = flow.current, outer = c?.parentElement;
    if (!c || !f || !outer) return;
    outer.style.maxWidth = ""; f.dataset.cols = "1";
    if (list || !c.closest("[data-wide]")) return;
    outer.style.maxWidth = "800px";
    if (c.scrollHeight > c.clientHeight + 2) { outer.style.maxWidth = "1380px"; f.dataset.cols = "2"; }
  });
  return (
    <div className="pal-veil pointer-events-auto absolute inset-0 z-30 flex items-center justify-center bg-slate-900/50 p-4">
      <div className={`flex max-h-full w-full flex-col overflow-hidden rounded-[32px] shadow-2xl ${dark ? "bg-indigo-900/95" : "bg-white/97"}`}>
        {onClose && (
          <div data-strip className="flex shrink-0 items-center gap-3 pl-6 pr-4 pt-4">
            <div className="min-w-0 flex-1">{title}</div>
            <button aria-label="Volver" data-close className="pointer-events-auto h-[88px] w-[88px] shrink-0 rounded-full bg-white text-[34px] font-black text-slate-700 shadow-[0_4px_0_rgba(0,0,0,.22)] ring-2 ring-slate-200 active:translate-y-[2px]" onClick={onClose}>✕</button>
          </div>
        )}
        <div ref={card} className={`pal-card min-h-0 overflow-y-auto p-6 ${onClose ? "pt-3" : ""}`}><div ref={flow} className="pal-flow">{children}</div></div>
      </div>
    </div>
  );
}
