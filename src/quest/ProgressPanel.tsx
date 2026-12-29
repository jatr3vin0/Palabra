/** @jsxImportSource ~/quest/paint */
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { hasClip, speakSpanish } from "~/lib/voice";
import { JourneyPanel, Meter } from "./JourneyPanel";
import { Art, Pic } from "./PicView";
import { Fit } from "./Fit";
import { T } from "./spoken";
import { STATION_COUNT } from "./stations";
import { cefrNow, currentUnit, ladder, LEVEL_FROM, metCount, route, S, unlockedCount, weakWords } from "./store";
import { ALL_WORDS } from "./words";

const cell = "flex min-h-[92px] w-full items-center gap-4 rounded-3xl bg-indigo-950/90 px-4 py-2 text-[34px] shadow-lg active:scale-95";
const places = [[11,80],[32,53],[53,65],[69,31],[89,23]];
const trail = "M11 80 C24 80 18 53 32 53 S41 65 53 65 S55 31 69 31 S80 23 89 23";

// Keep the language ladder and the forty-road journey separate. They advance at different speeds.
export function ProgressPanel({ wide, hero, play, onClose }: { wide: boolean; hero: ReactNode; play: ReactNode; onClose: () => void }) {
  const [page, setPage] = useState<"climb"|"units"|"review">("climb");
  const current = useRef<HTMLButtonElement>(null);
  const { rows, weak, now, met, active } = useMemo(() => {
    const unlocked = unlockedCount();
    return { now: cefrNow(), weak: weakWords(8), met: metCount(), active: currentUnit().id,
      rows: ladder().filter(r => r.total).map(r => {
        const first = ALL_WORDS.findIndex(w => w.u === r.unit.id);
        const picture = ALL_WORDS.find(w => w.u===r.unit.id && w.emoji)?.emoji;
        return { ...r, open: first < unlocked || r.done > 0, picture };
      }) };
  }, []);
  const at = LEVEL_FROM.findIndex(([b]) => b===now.cefr), goal = LEVEL_FROM[at+1]?.[1] ?? ALL_WORDS.length;
  const back = () => { if(page==="climb") onClose(); else setPage("climb"); };
  useLayoutEffect(() => {
    if(page==="units")current.current?.scrollIntoView({block:"center"});
  }, [page,wide]);
  return <JourneyPanel key={page} page="progress" scene="castle" onClose={back} action={play}
    line={page==="climb" ? T.path : page==="units" ? "Niveles" : "Palabras difíciles"} how={page==="climb" ? T.pathHow : undefined}
    emblem={<Art n={page==="review"?"e-rewind":page==="units"?"bookpile":"r-hillflag"} px={72} />}>
    {page==="climb" ? <div className={`mx-auto flex h-full max-w-[1460px] items-center justify-center gap-5 ${wide ? "" : "flex-col"}`}>
      <div data-climb className="relative min-h-0 w-full flex-1">
        <div className={`relative w-full ${wide ? "h-[368px]" : "h-full"}`}>
          <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
            <path fill="none" d={trail} stroke="#272346" strokeWidth="5" />
            <path fill="none" d={trail} stroke="#ffdf80" strokeWidth="2.4" strokeDasharray="2 1" />
          </svg>
          {LEVEL_FROM.map(([b],i)=>{
            const [x,y]=places[i], here=i===at;
            return <div key={b} data-band={b} aria-current={here?"step":undefined}
              className="absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center" style={{left:x+"%",top:y+"%"}}>
              <div className={`grid h-[104px] w-[104px] place-items-center rounded-full border-[6px] shadow-xl ${here?"border-amber-200 bg-amber-400":"border-white bg-indigo-950"}`}>
                {here ? <div className="h-[92px] w-[92px] rounded-full" style={{animation:"pal-bob 2s infinite ease-in-out"}}>{hero}</div>
                  : <Art n={i<at?"e-check":i===4?"pbcastle":"mdlock"} px={68} />}
              </div>
              <span className={`rounded-full px-3 text-[30px] leading-tight ${here?"bg-amber-200 text-indigo-950":"bg-indigo-950"}`}>{b}</span>
              {here && <span className="absolute -bottom-9 rounded-full bg-indigo-950 px-3 text-[25px] text-amber-200">{now.share(b)}%</span>}
              {S().exams?.includes(b) && <span className="absolute -right-3 top-0"><Art n="e-gold" px={54} /></span>}
            </div>;
          })}
        </div>
      </div>
      <div className={`flex shrink-0 flex-col justify-center gap-4 ${wide ? "w-[44%]" : "w-full"}`}>
        <button data-units className={cell} onClick={()=>setPage("units")} aria-label="Niveles">
          <Art n="bookpile" px={92} />
          <span className="flex min-w-0 flex-1 flex-col gap-2 pb-2">
            <span className="flex justify-between"><span className="text-amber-200">🎮 {now.cefr} · Palabras</span><span>{now.learned} / {goal}</span></span>
            <Meter value={now.learned} total={goal} />
          </span>
          <span>›</span>
        </button>
        <button className={cell} aria-label="Caminos recorridos" onClick={()=>speakSpanish("Caminos recorridos")}>
          <Art n="gateopen" px={92} />
          <span className="flex min-w-0 flex-1 flex-col gap-2 pb-2">Camino · {route()} / {STATION_COUNT-1}<Meter value={route()} total={STATION_COUNT-1} /></span>
          <Art n="pbcastle" px={82} />
        </button>
        <div className="flex gap-4">
          <button className={cell} aria-label="Palabras que practicaste" onClick={()=>speakSpanish("Palabras que practicaste")}><Art n="cardback" px={76} /><span className="text-[24px]">Práctica<br/>{met}</span></button>
          <button data-practice aria-label="Palabras difíciles" className={cell} onClick={()=>setPage("review")}><Art n="e-rewind" px={78} /><span className="text-[24px]">Repasar<br/>{weak.length}</span><span className="ml-auto">›</span></button>
        </div>
      </div>
    </div> : page==="units" ? <div data-units-list className="mx-auto grid h-full max-w-[1440px] grid-cols-1 content-start gap-3 overflow-y-auto rounded-[40px] bg-sky-950/70 p-5 [[data-wide]_&]:grid-cols-2">
      {rows.map(({unit,picture,done,total,open})=>
        <div key={unit.id} className={`flex items-center gap-2 rounded-3xl px-3 py-2 text-indigo-950 ${unit.id===active?"bg-amber-200":"bg-white/95"}`}>
          <button ref={unit.id===active?current:null} data-unit={unit.id} aria-label={unit.title} className="flex min-h-[108px] min-w-0 flex-1 items-center gap-4 active:scale-95"
            onClick={()=>speakSpanish(hasClip(unit.title)?unit.title:"Niveles")}>
            {open && picture ? <Pic e={picture} px={82} /> : <Art n={open?"bookpile":"mdlock"} px={76} />}
            <span className="flex min-w-0 flex-1 flex-col gap-2 text-[30px]">
              <span className="block truncate text-left text-[25px] leading-tight">{unit.title}</span>
              <span className="flex justify-between"><span>{unit.cefr}</span><span>{done} / {total}</span></span>
              <Meter value={done} total={total} />
            </span>
            <Art n="e-sound" px={48} />
          </button>
          {unit.id===active && unit.verse && hasClip(unit.verse.text) && <button aria-label={unit.verse.ref} className="grid h-[96px] w-[96px] place-items-center rounded-2xl bg-white active:scale-95" onClick={()=>speakSpanish(unit.verse!.text)}><Art n="e-scroll" px={80} /></button>}
        </div>)}
    </div> : weak.length===0 ? <button aria-label="¡Ninguna todavía!" className="mx-auto flex h-full items-center gap-6 text-[80px] active:scale-95" onClick={()=>speakSpanish("¡Ninguna todavía!")}>
      <Art n="e-rewind" px={156} /><span className="rounded-full bg-indigo-950/90 px-9">0</span><Art n="e-check" px={144} />
    </button> : <div className="grid h-full grid-cols-2 grid-rows-4 gap-3 [[data-wide]_&]:grid-cols-4 [[data-wide]_&]:grid-rows-2">
      {weak.map(w=><button key={w.id} data-line={w.es} className="flex min-w-0 flex-col items-center justify-center rounded-[32px] bg-white/95 px-3 text-indigo-950 active:scale-95" onClick={()=>speakSpanish(w.es)}>
        {w.emoji?<Pic e={w.emoji} px={wide?107:145}/>:<Art n="e-sound" px={96} />}
        <Fit text={w.es} max={32} min={21} className="w-full leading-tight" />
      </button>)}
    </div>}
  </JourneyPanel>;
}
