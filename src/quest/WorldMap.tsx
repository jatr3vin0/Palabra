/** @jsxImportSource ~/quest/paint */
import { useEffect, useRef, useState } from "react";
import { upgradable } from "./armor";
import { GAME_BY_ID } from "./games";
import { stationGames } from "./kits";
import { winsAt } from "./loop";
import { Art } from "./PicView";
import { T } from "./spoken";
import { canTravelOn, route } from "./store";
import { STATION_COUNT, STATIONS } from "./stations";

/**
 * THE MAP OF THE WHOLE JOURNEY: 41 places on one winding road, almost no writing (a place says its own name when touched).
 * Between two places lies their road with its medal: green boot = walked (tap a place and 🏃 runs the road that leads there), lock = not yet. A place opens only when its road has been walked,
 * and that road opens when the three lamps of the place before it burn. A closed place can be touched too: the panel shows, in pictures, exactly what is missing, and the button goes and does it.
 */
export function WorldMap({ at, wide, say, onGo, onPalace, onClose, hero }: { at: number; wide: boolean; say: (t: string) => void; onGo: (i: number, run: boolean) => void; onPalace: () => void; onClose: () => void; hero: React.ReactNode }) {
  const [pick, setPick] = useState(at), here = useRef<HTMLButtonElement>(null), rt = route();
  useEffect(() => { here.current?.scrollIntoView({ block: "center" }); }, []);
  const cols = wide ? 8 : 4, W = wide ? 1380 : 700, sx = W / cols, sy = 186, rows = Math.ceil(STATION_COUNT / cols), R = 58;
  const pos = (i: number) => { const r = Math.floor(i / cols), c = i % cols; return { x: sx * ((r % 2 ? cols - 1 - c : c) + 0.5), y: sy * (r + 0.5) + (c % 2 ? 8 : -20) }; };
  const st = STATIONS[pick], open = pick <= rt, ready = canTravelOn(rt), can = upgradable().length > 0;
  return (
    <div data-page className="pointer-events-auto absolute inset-0 z-30 flex flex-col bg-gradient-to-b from-sky-900 to-emerald-950">
      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        <div className="relative mx-auto" style={{ width: W, height: rows * sy }}>
          {Array.from({ length: rows }).map((_, r) => <div key={r} className="absolute inset-x-[-400px]" style={{ top: r * sy, height: sy, background: LAND[r % LAND.length] }} />)}
          <svg className="absolute inset-0" width={W} height={rows * sy} aria-hidden>
            {STATIONS.slice(1).map((_, k) => { const a = pos(k), b = pos(k + 1), done = k < rt; return <line key={k} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={done ? "#e8c98f" : "rgba(255,255,255,.25)"} strokeWidth={done ? 26 : 12} strokeLinecap="round" strokeDasharray={done ? undefined : "2 24"} />; })}
          </svg>
          {STATIONS.slice(1).map((_, k) => { const a = pos(k), b = pos(k + 1), done = k < rt, go = k === rt && ready, z = go ? 74 : 46, down = Math.abs(a.x - b.x) < 9, aside = down && !go ? (a.x < W / 2 ? 46 : -46) : 0; return <span key={k} data-road={done ? "done" : go ? "next" : "shut"} className={`absolute ${go ? "animate-bounce drop-shadow-[0_0_12px_#86efac]" : done ? "" : "opacity-75"}`} style={{ left: (a.x + b.x) / 2 - z / 2 + aside, top: (a.y + b.y) / 2 - z / 2 }}><Art n={done || go ? "mdrun" : "mdlock"} px={z} e={done || go ? "🏃" : "🔒"} /></span>; })}
          {STATIONS.map((s, i) => {
            const p = pos(i), seen = i <= rt, on = i === pick;
            return (
              <button key={s.id} ref={i === at ? here : undefined} aria-label={s.es} data-place={i} onClick={() => { setPick(i); say(seen ? s.es : T.stationLocked); }}
                className={`absolute grid place-items-center rounded-full leading-none transition active:scale-95 ${on ? "bg-amber-300 shadow-[0_0_26px_#fde68a] ring-8 ring-white" : seen ? "bg-white shadow-lg ring-4 ring-amber-300" : "bg-slate-900/60 ring-4 ring-white/10"}`}
                style={{ left: p.x - R, top: p.y - R, width: R * 2, height: R * 2 }}>
                <span className={seen ? "" : "opacity-60 brightness-50 grayscale"}><Art n={`st${i + 1}`} px={100} e={s.icon} /></span>
                {seen && i > 0 && i < STATION_COUNT - 1 && <span className="absolute -bottom-6 rounded-full bg-slate-900/75 px-2 py-1"><Wins n={winsAt(i)} size={20} /></span>}
                {i === at && <span className="absolute -right-6 -top-6 h-[74px] w-[74px]">{hero}</span>}
                {i === rt && rt > 0 && i !== at && <span className="absolute -right-5 -top-5"><Art n="pbcastle" px={66} e="🏰" /></span>}
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-3 rounded-t-[32px] bg-white/97 p-4">
        <span className={open ? "" : "brightness-50 grayscale"}><Art n={`st${pick + 1}`} px={104} e={st.icon} /></span>
        <div className="min-w-0 flex-1 basis-[260px]">
          <button className="min-h-[82px] text-left text-[29px] font-extrabold leading-tight text-indigo-700" onClick={() => say(st.es)}>{st.es}</button>
          {open ? <div className="flex items-center gap-2 text-[34px]">{stationGames(st).map((g) => <Art key={g} n={`icon-${g}`} px={50} e={GAME_BY_ID[g]?.icon} />)}{pick > 0 && pick < STATION_COUNT - 1 && <Wins n={winsAt(pick)} size={26} />}</div>
            : <div data-missing className="flex items-center gap-2 text-[30px] font-extrabold text-slate-500">{rt > 0 && <Wins n={ready ? 3 : winsAt(rt)} size={28} />}<span>▶</span><Art n={ready ? "mdrun" : "mdlock"} px={56} e="🏃" /><span>▶</span><Art n={`st${pick + 1}`} px={56} e={st.icon} /></div>}
        </div>
        <div className="flex flex-1 basis-[420px] justify-end gap-3">
          {rt > 0 && <button aria-label={T.palaceP} className={`${B} relative bg-orange-100 !px-2 shadow-[0_5px_0_#c2773a]`} onClick={onPalace}><Art n="pbcastle" px={78} e="🏰" />{can && <span className="absolute -right-2 -top-3 animate-bounce"><Art n="mkhammer" px={44} e="🔨" /></span>}</button>}
          {open ? <>
            <button className={`${B} bg-amber-400 text-amber-950 shadow-[0_5px_0_#b7791f]`} onClick={() => onGo(pick, false)}>🎮 ¡Vamos!</button>
            {pick > 0 && <button aria-label="¡Correr!" className={`${B} bg-emerald-500 !px-3 text-white shadow-[0_5px_0_#047857]`} onClick={() => onGo(pick, true)}><Art n="mdrun" px={72} e="🏃" /></button>}
          </> : ready ? <button className={`${B} animate-pulse bg-emerald-500 text-white shadow-[0_5px_0_#047857]`} onClick={() => onGo(rt + 1, true)}>🏃 ¡Correr!</button>
            : <button className={`${B} animate-pulse bg-amber-400 text-amber-950 shadow-[0_5px_0_#b7791f]`} onClick={() => onGo(rt, false)}>🎮 ¡Vamos!</button>}
          <button aria-label="Volver" className={`${B} bg-slate-200 text-slate-700`} onClick={onClose}>✕</button>
        </div>
      </div>
    </div>
  );
}
/** The country the road crosses, one strip of land per row. */
const LAND = ["linear-gradient(#5b2a3c,#7a3f3a)", "linear-gradient(#7a3f3a,#3f7a4f)", "linear-gradient(#3f7a4f,#2f7f7a)", "linear-gradient(#2f7f7a,#33508a)", "linear-gradient(#33508a,#3a3166)", "linear-gradient(#3a3166,#6a4a2e)", "linear-gradient(#6a4a2e,#3f7d63)", "linear-gradient(#3f7d63,#3f86b5)", "linear-gradient(#3f86b5,#e0a93a)"];
const B = "min-h-[88px] min-w-[88px] rounded-3xl px-5 text-[28px] font-extrabold active:translate-y-[3px]";

/** Three lamps: one lights with each game won at a stop. */
export function Wins({ n, size = 30, of = 3 }: { n: number; size?: number; of?: number }) {
  return <span className="inline-flex gap-1.5 align-middle" data-wins={n}>{Array.from({ length: of }).map((_, i) => <span key={i} className={`rounded-full border-4 ${i < n ? "border-amber-500 bg-amber-300 shadow-[0_0_12px_#fcd34d]" : "border-slate-400 bg-slate-200/60"}`} style={{ width: size, height: size }} />)}</span>;
}
