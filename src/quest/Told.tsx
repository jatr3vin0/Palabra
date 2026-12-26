/** @jsxImportSource ~/quest/paint */
import { useEffect, useRef, useState } from "react";
import { hasClip, speakSpanish } from "~/lib/voice";
import { heardLine, help, pieces } from "./gloss";
import { Strip } from "./Strip";
import type { Tile } from "./paths/link";

/**
 * WHAT THE APP SAYS OUTSIDE THE GAMES (map, castle, chests, results): a line with something in it that this player cannot know yet stands there for as long as it is spoken, in
 * pieces, each with its picture and its English; what he has heard a few times loses the English, then the picture (gloss.ts). In the games: games/caption.ts; on the roads: PathGame.
 */
let show: (t: string) => void = () => {};
/** The app's narrator. */
export const say = (t: string, then?: () => void): void => { show(t); speakSpanish(t, undefined, then); };
const plain = (t: string) => t.toLowerCase().replace(/[^\p{L}\d]+/gu, " ").trim();
/** Is every sentence of the line on the glass already, and one of them with its English? Then it needs no second one. */
const written = (t: string): boolean => {
  if ([...document.querySelectorAll<HTMLElement>("[data-line]")].some((e) => e.dataset.line === t)) return true;
  const near = [...document.querySelectorAll("[data-en]")].filter((e) => e.getClientRects().length && !e.closest("[data-told]")).map((e) => plain(e.parentElement?.parentElement?.textContent ?? "")), all = plain(document.body.innerText);
  const parts = t.split(/(?<=[.!?])\s+/).map(plain).filter(Boolean);
  return parts.some((k) => near.some((x) => x.includes(k))) && parts.every((k) => all.includes(k));
};

/** Long lines in rows of a few pieces, never tiny. */
function rowsOf(tiles: Tile[], wide: boolean): Tile[][] {
  const max = wide ? 6 : 4, rows: Tile[][] = [];
  for (const x of tiles) { const r = rows[rows.length - 1]; if (!r || r.length >= max || r.reduce((s, q) => s + Math.max(q.es.length, q.help === 2 ? q.en.length * 0.75 : 0) + 2, 0) + x.es.length > (wide ? 58 : 34)) rows.push([x]); else r.push(x); }
  return rows;
}
/** A spoken line that has its place on a card (the result): the same pieces, and they stay. Sizes in the card's own pixels. */
export function Line({ t }: { t: string }) {
  const [tiles] = useState(() => { const ps = pieces(t), out = ps.map((p) => ({ ...p, help: help(p) })); heardLine(ps); return out; });
  return (
    <button data-line={t} onClick={() => speakSpanish(t)} className="pointer-events-auto mx-auto my-1 flex max-w-full flex-col items-center gap-1 rounded-[30px] bg-[#0b1747] px-5 py-2">
      {rowsOf(tiles, false).map((r, i) => <span key={i} className="flex justify-center" style={{ width: "max-content", maxWidth: 560 }}><Strip tiles={r} wide={false} size={1.55} /></span>)}
    </button>
  );
}

export function Told({ quiet }: { /** a game, a road or a lesson is on: they explain themselves */ quiet: boolean }) {
  const [now, setNow] = useState<{ t: string; tiles: Tile[]; n: number } | null>(null);
  const still = useRef(quiet); still.current = quiet; // looked at when the panel is there: a result is spoken while the game is still closing
  useEffect(() => {
    let id = 0, soon = 0, n = 0;
    show = (t) => {
      window.clearTimeout(soon); window.clearTimeout(id); setNow(null);
      soon = window.setTimeout(() => { // the panel that belongs to the line is on the glass by now
        const ps = pieces(t), tiles = ps.map((p) => ({ ...p, help: help(p) }));
        if (still.current || !hasClip(t) || !tiles.some((x) => x.help === 2) || written(t)) return;
        heardLine(ps); setNow({ t, tiles, n: ++n }); id = window.setTimeout(() => setNow(null), 1700 + t.length * 75);
      }, 140);
    };
    return () => { show = () => {}; window.clearTimeout(id); window.clearTimeout(soon); };
  }, []);
  useEffect(() => { if (quiet) setNow(null); }, [quiet]);
  if (!now || quiet) return null;
  const wide = innerWidth > innerHeight, rows = rowsOf(now.tiles, wide);
  return (
    <div key={now.n} data-told={now.t} className="pointer-events-none fixed left-1/2 z-[70] flex max-w-[96vw] -translate-x-1/2 flex-col items-center gap-1 rounded-[22px] border-2 border-cyan-100/70 bg-[#0b1747]/90 px-4 py-2 shadow-[0_6px_30px_rgba(0,0,0,.45)]" style={{ bottom: "max(10px, env(safe-area-inset-bottom))", fontFamily: '"Baloo 2","Nunito","Trebuchet MS",system-ui,sans-serif' }}>
      {rows.map((r, i) => <span key={i} className="flex max-w-full justify-center" style={{ width: "max-content", maxWidth: "calc(96vw - 36px)" }}><Strip tiles={r} wide={wide} size={wide ? 0.9 : 0.86} /></span>)}
    </div>
  );
}
