/** @jsxImportSource ~/quest/paint */
import { useEffect, useRef, useState } from "react";
import { GAME_BY_ID } from "./games";
import { stationGames } from "./kits";
import { winsAt } from "./loop";
import { route } from "./store";
import { STATION_COUNT, STATIONS } from "./stations";

/**
 * THE MAP OF THE WHOLE JOURNEY: 41 places on one winding road, almost no writing (a place says its own name when touched).
 * Pick a reached place, then ⚡ walk straight there, or 🏃 run the road that leads there (a road only ever leads forward, so it is the one before it).
 */
export function WorldMap({ at, wide, say, onGo, onClose, hero }: { at: number; wide: boolean; say: (t: string) => void; onGo: (i: number, run: boolean) => void; onClose: () => void; hero: React.ReactNode }) {
  const [pick, setPick] = useState(at), here = useRef<HTMLButtonElement>(null), rt = route();
  useEffect(() => { here.current?.scrollIntoView({ block: "center" }); }, []);
  const cols = wide ? 9 : 5, W = wide ? 1330 : 640, sx = W / cols, sy = 142, rows = Math.ceil(STATION_COUNT / cols);
  const pos = (i: number) => { const r = Math.floor(i / cols), c = i % cols; return { x: sx * ((r % 2 ? cols - 1 - c : c) + 0.5), y: sy * (r + 0.5) + (c % 2 ? 9 : -9) }; };
  const st = STATIONS[pick];
  return (
    <div data-page className="pointer-events-auto absolute inset-0 z-30 flex flex-col bg-gradient-to-b from-sky-900 to-emerald-950">
      <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">
        <div className="relative mx-auto" style={{ width: W, height: rows * sy }}>
          {Array.from({ length: rows }).map((_, r) => <div key={r} className="absolute inset-x-[-400px]" style={{ top: r * sy, height: sy, background: LAND[r % LAND.length] }} />)}
          <svg className="absolute inset-0" width={W} height={rows * sy} aria-hidden>
            {STATIONS.slice(1).map((_, k) => { const a = pos(k), b = pos(k + 1), done = k < rt; return <line key={k} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={done ? "#fcd34d" : "rgba(255,255,255,.22)"} strokeWidth={done ? 16 : 8} strokeLinecap="round" strokeDasharray={done ? undefined : "3 18"} />; })}
          </svg>
          {STATIONS.map((s, i) => {
            const p = pos(i), open = i <= rt, on = i === pick;
            return (
              <button key={s.id} ref={i === at ? here : undefined} aria-label={s.es} data-place={i} disabled={!open} onClick={() => { setPick(i); say(s.es); }}
                className={`absolute grid h-[104px] w-[104px] place-items-center rounded-full text-[52px] leading-none shadow-lg transition active:scale-95 ${on ? "bg-amber-300 ring-8 ring-white" : open ? "bg-white ring-4 ring-amber-300" : "bg-slate-900/55"}`}
                style={{ left: p.x - 52, top: p.y - 52 }}>
                {open ? s.icon : <><span className="opacity-80 brightness-50 grayscale">{s.icon}</span><span className="absolute -bottom-1 -right-1 text-[28px]">🔒</span></>}
                {i === at && <span className="absolute -right-3 -top-5 h-[62px] w-[62px]">{hero}</span>}
              </button>
            );
          })}
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-3 rounded-t-[32px] bg-white/97 p-4">
        <button aria-label="Escuchar" className="h-[88px] w-[88px] shrink-0 rounded-full bg-teal-500 text-[38px] text-white shadow-[0_4px_0_#0f766e]" onClick={() => say(st.es)}>🔊</button>
        <div className="min-w-0 flex-1 basis-[300px]">
          <div className="text-[30px] font-extrabold leading-tight text-indigo-700">{st.icon} {st.es}</div>
          <div className="flex items-center gap-2 text-[34px]">{stationGames(st).map((g) => <span key={g}>{GAME_BY_ID[g]?.icon}</span>)}<Wins n={winsAt(pick)} size={26} /></div>
        </div>
        <div className="flex flex-1 basis-[420px] justify-end gap-3">
          <button className={`${B} bg-amber-400 text-amber-950 shadow-[0_5px_0_#b7791f]`} onClick={() => onGo(pick, false)}>⚡ ¡Vamos!</button>
          {pick > 0 && <button className={`${B} bg-emerald-500 text-white shadow-[0_5px_0_#047857]`} onClick={() => onGo(pick, true)}>🏃 ¡Correr!</button>}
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
