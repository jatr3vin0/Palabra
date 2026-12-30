/** @jsxImportSource ~/quest/paint */
import { wordEn } from "./english";
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { observeSize } from "./observeSize";
import { CFG } from "./engage/config";
import { milesToChest } from "./engage/rewards";
import { E } from "./engage/state";
import { HOOK } from "./engage/lines";
import type { Summary } from "./engage/director";
import type { Practiced } from "./engine";
import { pathOf } from "./paths/link";
import { Fit } from "./Fit";
import { Art, Pic } from "./PicView";
import { landOf } from "./roadart";
import { StagePage, starsAct } from "./StagePage";
import { route } from "./store";
import { winLine } from "./spoken";
import { hasClip } from "~/lib/voice";
import { Line } from "./Told";

/**
 * THE PAGE AFTER EVERY GAME AND EVERY ROAD (owner: "more pictures than words"). Not a card but a place: the land he is in, his own hero as he is dressed now, cheering or catching his
 * breath, three big stars that land one after the other, and on the dark glass what he won, the words he met as pictures (a touch says them again) and where he can go. All of it fits
 * on one glass both ways, including every answered word. The big button is always there.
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

/** Reserve the navigation and praise first, then fit every picture into the remaining space. */
function Review({ answers, wide, say }: { answers: Practiced[]; wide: boolean; say: (s: string) => void }) {
  const grid = useRef<HTMLDivElement>(null);
  const words = useMemo(() => {
    const seen = new Map<string, Practiced>();
    for (const w of answers) {
      if (!(w.right || w.wrong)) continue;
      const old = seen.get(w.es);
      if (old) { old.right += w.right; old.wrong += w.wrong; old.hadHelp ||= w.hadHelp; }
      else seen.set(w.es, { ...w });
    }
    return [...seen.values()].sort((a,b) => b.wrong - a.wrong);
  }, [answers]);
  const count = words.length;
  const cols = Math.min(count, wide
    ? (count <= 4 ? 4 : count <= 12 ? Math.ceil(count / 2) : Math.max(6, Math.ceil(count / Math.max(3, Math.ceil(count / 8)))))
    : (count === 4 ? 2 : count === 8 ? 4 : Math.max(3, Math.ceil(Math.sqrt(count)))));
  const rows = cols ? Math.ceil(count / cols) : 0;
  const [cell, setCell] = useState({ w: 120, h: 90 });
  useLayoutEffect(() => {
    const e = grid.current;
    if (!e) return;
    const measure = () => setCell({ w: Math.floor((e.clientWidth + 10) / cols) - 10, h: Math.floor((e.clientHeight + 10) / rows) - 10 });
    measure();
    return observeSize(e, measure);
  }, [rows, cols]);
  if (!count) return null;
  const side = wide && cell.w >= 156 && cell.h < 128;
  const help = wordEn() && cell.w >= 145 && cell.h >= (side ? 72 : 132);
  const px = Math.max(18, Math.min(side ? 66 : 91, side ? cell.w * .36 : cell.w - 14, cell.h - (side ? 12 : help ? 68 : 40)));
  return (
    <div data-review ref={grid} className="mx-auto grid min-h-0 w-full gap-[10px]" style={{
      maxWidth: cols * (wide ? 222 : 208), height: rows * (wide ? 110 : 164),
      gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${rows}, minmax(0, 1fr))`
    }}>
      {words.map(w => (
        <button data-own data-result-word={w.es} key={w.es} onClick={() => say(w.es)}
          className={`relative flex min-h-0 min-w-0 items-center justify-center rounded-[18px] bg-white px-1.5 shadow ring-4 active:scale-95 ${side ? "gap-1" : "flex-col"} ${w.wrong ? "ring-orange-400" : "ring-emerald-400"}`}>
          {w.hadHelp && <span aria-label="Práctica con ayuda" className="absolute -left-1 -top-1 grid h-8 w-8 place-items-center rounded-full bg-indigo-900 text-[21px] text-white">👁️</span>}
          {w.wrong > 0 && <span aria-label="Repasar" className="absolute -right-1 -top-1 grid h-8 w-8 place-items-center rounded-full bg-orange-800 text-[22px] font-bold text-white">↻</span>}
          <Pic e={w.emoji} px={px} />
          <span className={`w-full min-w-0 ${side ? "flex-1" : ""}`}>
            <Fit own text={w.es} max={cell.h < 85 ? 21 : 27} min={10} className="text-center font-extrabold leading-[1.1] text-slate-800" />
            {help && <span data-en className="block"><Fit text={w.en.split(/[;(]/)[0].trim()} max={20} min={13} className="text-center font-semibold leading-[1.1] text-slate-500" /></span>}
          </span>
        </button>
      ))}
    </div>
  );
}

export function ResultPage({ r, wide, said, summary, extra, main, doors, say }: { wide: boolean; r: { gameId: string; correct: number; wrong: number; win: boolean; stars: number; coins: number; goal?: number; progress?: number; practiced: Practiced[] }; said: string; summary: Summary | null; /** a smith's or a guest's button */ extra?: ReactNode; main: ReactNode; doors: Door[]; say: (t: string) => void }) {
  const act = useMemo(() => starsAct(r.stars, r.win), [r.stars, r.win]), bar = CFG.miles.campBar, h = summary?.nextHook;
  const road = pathOf(r.gameId) != null, exam = r.gameId.startsWith("examen_");
  const [details, expand] = useState(false);
  const short = !r.win && (r.goal ?? 0) > 0;
  const praise = <Line key={said} t={said} wide={wide} />;
  const belowStars = wide && said.length < 18;
  return (
    <StagePage name="result" over={belowStars ? <div data-praise className="absolute inset-x-0 top-full flex justify-center">{praise}</div> : undefined} bg={landOf(Math.min(39, route()))} light={r.win ? "gold" : "blue"} rays={r.win} party={r.win} act={act}>
        {!belowStars && praise}
        <div className="flex items-center gap-3 text-white">
          <button data-coins onClick={() => say(r.win && r.stars >= 2 && hasClip(winLine(r.coins)) ? winLine(r.coins) : said)} className="flex min-h-[90px] shrink-0 items-center gap-1 rounded-full bg-amber-300 py-1 pl-2 pr-4 text-[32px] font-extrabold tabular-nums text-amber-950 shadow active:scale-95"><Art n="coin" px={52} e="🪙" />+{r.coins}</button>
          {!r.win && (road || exam) ?
            <span data-attempts className="flex flex-1 justify-center gap-4 rounded-full bg-indigo-950 px-3 text-[31px] font-bold tabular-nums text-white">
              <span aria-label="Aciertos">✓ {r.correct}</span><span aria-label="Errores">✕ {r.wrong}</span>
            </span> : short ? <Bar from={null} to={<Art n="star" px={46} e="⭐" />} share={(r.progress ?? 0) / r.goal!} n={`${r.progress ?? 0} / ${r.goal}`} colour="bg-gradient-to-r from-amber-300 to-orange-400" />
            : <Bar from={null} to={<Art n="chest" px={52} e="🎁" />} share={(bar - milesToChest()) / bar} n={`${Math.round(E().miles)} / ${bar}`} colour="bg-gradient-to-r from-emerald-300 to-teal-400" />}
          {h && h.type === "rival_close" && !details && <button aria-label="Liga" className="min-h-[90px] min-w-[90px] rounded-full bg-indigo-950 text-[34px]" onClick={() => expand(true)}>🏁</button>}
          {details && h && h.type === "rival_close" && <button aria-label={HOOK[h.type][1]} onClick={() => { say(HOOK[h.type][1]); expand(false); }} className="flex min-h-[84px] shrink-0 items-center gap-1 rounded-full border-2 border-cyan-100/50 bg-[#10204f] pl-2 pr-4 text-[28px] font-extrabold tabular-nums"><Art n="e-finish" px={44} e="🏁" />{h.n}</button>}
          {summary?.rankChange != null && summary.rankChange > 0 && <div className="shrink-0 rounded-full bg-emerald-400 px-3 py-1 text-[28px] font-extrabold tabular-nums text-emerald-950">⬆ {summary.rankChange}</div>}
        </div>
        <Review answers={r.practiced} wide={wide} say={say} />
        <div className="flex flex-wrap items-center justify-center gap-4">
          <div className="flex flex-wrap items-center justify-center gap-3">
            {extra}
            {doors.map((d) => <button key={d.es} aria-label={d.es} onClick={d.go} className="grid h-[90px] w-[90px] place-items-center rounded-full border-2 border-cyan-100/50 bg-[#10204f] shadow active:scale-95">{d.pic ? <Pic e={d.pic} px={62} /> : <Art n={d.art ?? ""} px={62} e={d.e} />}</button>)}
          </div>
          {main}
        </div>
    </StagePage>
  );
}
