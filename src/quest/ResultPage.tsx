/** @jsxImportSource ~/quest/paint */
import { useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { CFG } from "./engage/config";
import { milesToChest } from "./engage/rewards";
import { E } from "./engage/state";
import { HOOK } from "./engage/lines";
import type { Summary } from "./engage/director";
import type { Practiced } from "./engine";
import { Fit } from "./Fit";
import { Art, Pic } from "./PicView";
import { landOf } from "./roadart";
import { StagePage, starsAct } from "./StagePage";
import { route, S } from "./store";
import { winLine } from "./spoken";
import { hasClip } from "~/lib/voice";
import { Line } from "./Told";

/**
 * THE PAGE AFTER EVERY GAME AND EVERY ROAD (owner: "more pictures than words"). Not a card but a place: the land he is in, his own hero as he is dressed now, cheering or catching his
 * breath, three big stars that land one after the other, and on the dark glass what he won, the words he met as pictures (a touch says them again) and where he can go. All of it fits
 * on one glass both ways; only the row of words can be pushed sideways. The big button is always there.
 */
export type Door = { es: string; art?: string; e?: string; pic?: string; go: () => void };
/** How far it was to the goal, or to the next chest: a bar between two pictures. */
function Bar({ from, to, share, n, colour }: { from: ReactNode; to: ReactNode; share: number; n: string; colour: string }) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2">
      {from}
      <div className="relative h-[34px] min-w-[90px] flex-1 overflow-hidden rounded-full border-2 border-cyan-100/50 bg-[#050d2e]"><div className={`h-full rounded-full ${colour}`} style={{ width: `${Math.max(4, Math.min(100, share * 100))}%` }} /><span className="absolute inset-0 text-center text-[22px] font-extrabold leading-[30px] tabular-nums text-white [text-shadow:0_1px_3px_#000]">{n}</span></div>
      {to}
    </div>
  );
}

export function ResultPage({ r, wide, said, summary, extra, main, doors, say }: { wide: boolean; r: { win: boolean; stars: number; coins: number; goal?: number; progress?: number; practiced: Practiced[] }; said: string; summary: Summary | null; /** a smith's or a guest's button */ extra?: ReactNode; main: ReactNode; doors: Door[]; say: (t: string) => void }) {
  const act = useMemo(() => starsAct(r.stars, r.win), [r.stars, r.win]), row = useRef<HTMLDivElement>(null), help = S().immersion < 2, bar = CFG.miles.campBar, h = summary?.nextHook;
  const words = [...r.practiced].sort((a, b) => b.wrong - a.wrong), short = !r.win && (r.goal ?? 0) > 0;
  useLayoutEffect(() => { const e = row.current; if (e) e.scrollLeft = 0; }, []);
  return (
    <StagePage name="result" bg={landOf(Math.min(39, route()))} light={r.win ? "gold" : "blue"} rays={r.win} party={r.win} act={act}>
        <Line key={said} t={said} wide={wide} />
        <div className="flex items-center gap-3 text-white">
          <button disabled={!r.win || !hasClip(winLine(r.coins))} data-coins onClick={() => say(winLine(r.coins))} className="flex min-h-[90px] shrink-0 items-center gap-1 rounded-full bg-amber-300 py-1 pl-2 pr-4 text-[32px] font-extrabold tabular-nums text-amber-950 shadow active:scale-95"><Art n="coin" px={52} e="🪙" />+{r.coins}</button>
          {short ? <Bar from={null} to={<Art n="star" px={46} e="⭐" />} share={(r.progress ?? 0) / r.goal!} n={`${r.progress ?? 0} / ${r.goal}`} colour="bg-gradient-to-r from-amber-300 to-orange-400" />
            : <Bar from={null} to={<Art n="chest" px={52} e="🎁" />} share={(bar - milesToChest()) / bar} n={`${Math.round(E().miles)} / ${bar}`} colour="bg-gradient-to-r from-emerald-300 to-teal-400" />}
          {h && h.type === "rival_close" && <button aria-label={HOOK[h.type][1]} onClick={() => say(HOOK[h.type][1])} className="flex min-h-[84px] shrink-0 items-center gap-1 rounded-full border-2 border-cyan-100/50 bg-[#10204f] pl-2 pr-4 text-[28px] font-extrabold tabular-nums"><Art n="e-finish" px={44} e="🏁" />{h.n}</button>}
          {summary?.rankChange != null && summary.rankChange > 0 && <div className="shrink-0 rounded-full bg-emerald-400 px-3 py-1 text-[28px] font-extrabold tabular-nums text-emerald-950">⬆ {summary.rankChange}</div>}
        </div>
        {words.length > 0 && (
          <div ref={row} className={`-mx-4 grid auto-cols-[158px] grid-flow-col [justify-content:safe_center] gap-2.5 overflow-x-auto px-4 pb-2 pt-1 [scrollbar-width:none] [[data-wide]_&]:auto-cols-[214px] ${words.length > 4 && !(wide && doors.length >= 4) ? "grid-rows-2" : ""}`}>
            {words.map((w) => (
              <button data-own key={w.id} onClick={() => say(w.es)} className={`relative flex min-h-[88px] flex-col items-center justify-center rounded-[22px] bg-white px-1.5 pb-1.5 pt-2 shadow-[0_4px_0_rgba(0,0,0,.35)] ring-4 active:scale-95 [[data-wide]_&]:flex-row [[data-wide]_&]:gap-2 [[data-wide]_&]:px-2 [[data-wide]_&]:py-1 ${w.wrong ? "ring-orange-400" : "ring-emerald-400"}`}>
                <Pic e={w.emoji} px={wide ? 66 : 76} />
                <span className="w-full min-w-0 [[data-wide]_&]:flex-1"><Fit own text={w.es} max={27} min={18} className="text-center font-extrabold leading-[1.1] text-slate-800 [[data-wide]_&]:text-left" />{help && <span data-en className="block"><Fit text={w.en.split(/[;(]/)[0].trim()} max={20} min={17} className="text-center font-semibold leading-[1.1] text-slate-500 [[data-wide]_&]:text-left" /></span>}</span>
              </button>
            ))}
          </div>
        )}
        <div className={`flex flex-wrap items-center justify-center gap-3 ${doors.length < 4 ? "[[data-wide]_&]:flex-nowrap" : ""}`}>
          {extra}{main}
          <div className={`flex justify-center gap-3 ${main && doors.length < 4 ? "w-full [[data-wide]_&]:w-auto" : "w-full"}`}>
            {doors.map((d) => <button key={d.es} onClick={d.go} className="flex min-h-[96px] min-w-[120px] max-w-[210px] flex-1 flex-col items-center justify-center gap-0.5 rounded-[24px] bg-white px-2 py-1.5 text-center text-[22px] font-extrabold leading-[1.05] text-slate-800 shadow-[0_5px_0_rgba(0,0,0,.35)] active:translate-y-[3px]">{d.pic ? <Pic e={d.pic} px={52} /> : <Art n={d.art ?? ""} px={52} e={d.e} />}<span>{d.es}</span></button>)}
          </div>
        </div>
    </StagePage>
  );
}
