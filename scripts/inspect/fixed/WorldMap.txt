/** @jsxImportSource ~/quest/paint */
import { useEffect, useRef, useState } from "react";
import { upgradable } from "./armor";
import { GAME_BY_ID } from "./games";
import { stationGames } from "./kits";
import { PALACE_STOP } from "./map";
import { lamps, nextStep, winsAt } from "./loop";
import { artSrc } from "./art";
import { cssUrl } from "./pictos";
import { Art, Grey } from "./PicView";
import { T } from "./spoken";
import { canTravelOn, route } from "./store";
import { STATION_COUNT, STATIONS } from "./stations";

/**
 * THE MAP OF THE WHOLE JOURNEY: 41 places on one winding road, almost no writing (a place says its own name when touched).
 * Between two places lies their road with its medal: green boot = walked (tap a place and 🏃 runs the road that leads there), lock = not yet. A place opens only when its road has been walked,
 * and that road opens when the three lamps of the place before it burn. A closed place can be touched too: the panel shows, in pictures, exactly what is missing, and the button goes and does it.
 * NO FILTERS HERE (soft shadow, grey, glow): the map had more than 300 of them, and the iPhone engine took up to 14 GB of memory to paint them (30 Dec 2026; scripts/inspect/page-memory.cjs).
 */
export function WorldMap({ at, wide, say, onGo, onNext, onPalace, onClose, hero }: { at: number; wide: boolean; say: (t: string) => void; onGo: (i: number, run: boolean) => void; onNext: () => void; onPalace: () => void; onClose: () => void; hero: React.ReactNode }) {
  const [pick, setPick] = useState(at), rt = route();
  const land = useRef<HTMLDivElement>(null);
  const center = (i: number) => {
    const el = land.current;
    if (el) el.scrollTop = Math.max(0, pos(i).y - el.clientHeight / 2);
  };
  useEffect(() => { center(pick); }, [wide]);
  const cols = wide ? 7 : 4, W = wide ? 1200 : 700, sx = W / cols, sy = wide ? 190 : 220, rows = Math.ceil(STATION_COUNT / cols), R = 55;
  const pos = (i: number) => { const r = Math.floor(i / cols), c = i % cols; return { x: sx * ((r % 2 ? cols - 1 - c : c) + 0.5), y: sy * (r + 0.5) + (c % 2 ? 8 : -20) }; };
  const st = STATIONS[pick], open = pick <= rt, ready = canTravelOn(rt), can = upgradable().length > 0;
  const next = nextStep(), game = next.kind === "game" ? GAME_BY_ID[next.game] : null;
  const choose = (i: number) => { setPick(i); say(i <= rt ? STATIONS[i].es : T.stationLocked); };
  return (
    <div data-page className="pointer-events-auto absolute inset-0 z-30 flex flex-col bg-gradient-to-b from-sky-900 to-emerald-950">
      <div data-lid className="flex shrink-0 items-center gap-4 bg-[#071936]/95 px-4 py-2 text-white">
        <button aria-label={STATIONS[at].es} className="h-[88px] w-[88px] shrink-0" onClick={() => { choose(at); center(at); }}>{hero}</button>
        <button aria-label={STATIONS[rt].es} data-progress={rt} className="flex min-h-[88px] min-w-0 flex-1 items-center gap-4" onClick={() => { choose(rt); center(rt); }}>
          <span className="text-[30px] font-black tabular-nums text-amber-200">{rt} / {STATION_COUNT - 1}</span>
          <span className="relative flex min-w-0 flex-1 gap-[2px]">{STATIONS.slice(1).map((s,i) =>
            <span key={s.id} className={`h-[22px] flex-1 rounded-full ${i < rt ? "bg-amber-300" : "bg-white/25"} ${i===rt ? "animate-pulse !bg-emerald-300" : ""}`} />)}</span>
          <Art n={`st${STATION_COUNT}`} px={76} />
        </button>
        <button aria-label="Volver" className={`${B} bg-white/15`} onClick={onClose}>✕</button>
      </div>
      <div ref={land} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        <div className="relative" style={{ background: `${cssUrl(artSrc(wide ? "worldmapwide" : "worldmap").replace("/art/", "/bg/"))} center / cover no-repeat` }}>
        {/* mist over the land he has not reached */}
        <div className="absolute inset-x-0 bottom-0" style={{ top: (Math.floor(rt / cols) + 0.55) * sy, background: `linear-gradient(180deg, rgba(70,84,140,0), rgba(70,84,140,.34) ${sy * 0.9}px, rgba(58,70,126,.38))` }} />
        <div className="relative mx-auto" style={{ width: W, height: rows * sy }}>
          <svg className="absolute inset-0" width={W} height={rows * sy} aria-hidden>
            {STATIONS.slice(1).map((_, k) => { const a = pos(k), b = pos(k + 1), done = k < rt; return <line key={k} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={done ? "#ffda76" : k === rt ? "#7dffcd" : "rgba(255,255,255,.65)"} strokeWidth={done ? 24 : 14} strokeLinecap="round" strokeDasharray={done ? undefined : "2 24"} />; })}
          </svg>
          {STATIONS.slice(1).map((_, k) => { const a = pos(k), b = pos(k + 1), done = k < rt, go = k === rt && ready, z = go ? 56 : 40, down = Math.abs(a.x - b.x) < 9, aside = down && !go ? (a.x < W / 2 ? 46 : -46) : 0; return <span key={k} data-road={done ? "done" : go ? "next" : "shut"} className={`absolute ${go ? "animate-bounce rounded-full shadow-[0_0_12px_4px_#86efac]" : done ? "" : "opacity-75"}`} style={{ left: (a.x + b.x) / 2 - z / 2 + aside, top: (a.y + b.y) / 2 - z / 2 }}><Art flat n={done || go ? "mdrun" : "mdlock"} px={z} /></span>; })}
          {STATIONS.map((s, i) => {
            const p = pos(i), seen = i <= rt, on = i === pick;
            return (
              <button key={s.id} aria-label={s.es} data-place={i} aria-pressed={on} onClick={() => choose(i)}
                className={`absolute grid place-items-center rounded-full leading-none transition active:scale-95 ${on ? "bg-amber-300 shadow-[0_0_26px_#fde68a] ring-8 ring-white" : seen ? "bg-white shadow-lg ring-4 ring-amber-300" : "bg-slate-900/60 ring-4 ring-white/10"}`}
                style={{ left: p.x - R, top: p.y - R, width: R * 2, height: R * 2 }}>
                <span className={seen ? "" : i===rt+1 ? "opacity-90" : "opacity-65"}>{seen || i === rt + 1 ? <Art flat n={`st${i + 1}`} px={98} /> : <Grey n={`st${i + 1}`} px={98} />}</span>
                {seen && i > 0 && i < STATION_COUNT - 1 && <span className="absolute -bottom-6 rounded-full bg-slate-900/75 px-2 py-1"><Wins n={winsAt(i)} size={20} /></span>}
                {i === at && <span className="absolute z-10 -right-3 -top-8 h-[66px] w-[66px]">{hero}</span>}
                {i === rt && <span className="pointer-events-none absolute -inset-2 animate-pulse rounded-full ring-[7px] ring-emerald-300" />}

              </button>
            );
          })}
        </div>
        </div>
      </div>
      <div data-lid className="flex shrink-0 flex-wrap items-center gap-3 rounded-t-[32px] bg-[#071936] p-4 text-white">
        <button className="flex min-h-[92px] min-w-0 flex-1 basis-[405px] items-center gap-3 text-left text-[28px] font-black leading-tight" onClick={() => say(st.es)}>
          <Art n={`st${pick+1}`} px={94} />
          <span className="min-w-0">{st.es}</span>
          {!open && <span data-missing><Art n="mdlock" px={58} /></span>}
        </button>
        {rt >= PALACE_STOP && <button aria-label={T.palaceP} className={`${B} relative bg-orange-100 !px-2`} onClick={onPalace}><Art n="pbcastle" px={78} />{can && <span className="absolute -right-2 -top-3 animate-bounce"><Art n="mkhammer" px={44} /></span>}</button>}
        <div className="flex min-w-0 flex-1 basis-full items-center justify-center gap-3 [[data-wide]_&]:basis-[600px]">
          {open && pick > 0 && <button aria-label="¡Correr!" className={`${B} bg-white/15 !px-2`} onClick={() => onGo(pick,true)}><Art n="mdrun" px={72} /></button>}
          {open && <button aria-label="¡Vamos!" className={`${B} flex items-center justify-center !px-3 ${pick !== rt ? "bg-emerald-700 ring-4 ring-white" : "bg-white/15"}`} onClick={() => onGo(pick,false)}>
            {pick !== rt && <span className="text-[32px]">▶</span>}{stationGames(st).map(g=><Art key={g} n={`icon-${g}`} px={48} />)}
          </button>}
          <button data-map-next={next.kind} aria-label={game?.name.es ?? "¡Correr!"} className={`${B} ${pick === rt ? "pal-next" : "opacity-95"} flex min-w-0 flex-1 items-center justify-center gap-3 !px-2 text-[34px] text-slate-950 ${pick !== rt ? "bg-slate-200" : game ? "bg-amber-300" : "bg-emerald-300"}`} onClick={onNext}>
            <Art n={game ? `icon-${game.id}` : "gateopen"} px={78} />
            {game ? (lamps() ? <Wins n={winsAt(rt)} size={28} /> : <Art n={`st${next.kind === "game" ? next.i + 1 : 1}`} px={76} />) : <Art n={`st${Math.min(STATION_COUNT, rt + 2)}`} px={76} />}
            <span>▶</span>
          </button>
        </div>
      </div>
    </div>
  );
}
/** The country the road crosses, one strip of land per row. */
const B = "min-h-[88px] min-w-[88px] rounded-3xl px-5 text-[28px] font-extrabold active:translate-y-[3px]";

/** Three lamps: one lights with each game won at a stop. */
export function Wins({ n, size = 30, of = 3 }: { n: number; size?: number; of?: number }) {
  return <span className="inline-flex items-center rounded-full bg-[#0a1433]/90 px-1 align-middle" data-wins={n}>
    {Array.from({ length: of }, (_, i) => <span key={i} className="rounded-full" style={i < n ? { background: "radial-gradient(circle, rgba(255,200,70,.75) 25%, transparent 72%)" } : undefined}>
      {i < n ? <Art flat n="lamp" px={size} /> : <Grey n="lamp" px={size} ground="#64748b" />}
    </span>)}
  </span>;
}
