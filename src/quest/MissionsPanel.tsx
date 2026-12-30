/** @jsxImportSource ~/quest/paint */
import { useState } from "react";
import { hasClip, speakSpanish } from "~/lib/voice";
import { examInfo } from "./games/exam";
import { JourneyPanel, Meter, PlayPicture } from "./JourneyPanel";
import { EXAMS, MISSIONS, OFFICIAL, missionLines, type Mission } from "./missions";
import { Art, Pic, Shape } from "./PicView";
import { T } from "./spoken";
import { S } from "./store";

const games = MISSIONS.filter(m => !m.pack);
const modes = [
  { art: "e-gamepad", line: T.missions, list: games },
  { art: "e-exam", line: "Repasos", list: EXAMS },
  { art: "e-gradcap", line: "Exámenes oficiales", list: OFFICIAL },
];
const stars = (m: Mission) => S().mstars?.[m.id] ?? 0;
const passed = (m: Mission) => m.official ? S().exams?.includes(m.exam!) : stars(m) > 0;
const suggest = (list: Mission[]) => list.find(m => !passed(m)) ?? list[0];
const topics = (m: Mission) => MISSIONS.filter(x => x.game === m.game);
const badge = (m: Mission, px: number) => m.exam ?
  <span className="flex items-center gap-2"><Art flat n={m.official ? passed(m) ? "e-gold" : "e-gradcap" : "e-exam"} px={px * .52} />{m.exam}</span>
  : <Art flat n={`icon-${m.game}`} px={px} />; // flat: many pictures on one page (see WorldMap.tsx)
function topicPicture(m: Mission, px: number) {
  if (!m.pack) return <Art n="ui-mapa" px={px} />;
  // A sample painting identifies the topic. The lesson engine still selects the words.
  const word = m.pack.words.find(w => w.emoji);
  return word ? <Pic e={word.emoji} px={px} /> : <Art n="bookpile" px={px} />;
}
function Stars({ mission }: { mission: Mission }) {
  return <span className="flex justify-center gap-1">{[1,2,3].map(i =>
    <span key={i} className={stars(mission) >= i ? "" : "opacity-50"}>{stars(mission) >= i ? <Art flat n="star" px={30} /> : <Shape n="star" px={30} />}</span>)}</span>;
}
const tile = "flex min-h-[90px] min-w-[88px] flex-col items-center justify-center rounded-3xl border-[5px] shadow-md active:scale-95";
const color = (selected: boolean) => selected ? "border-amber-300 bg-amber-50 text-indigo-950 ring-4 ring-amber-100" : "border-sky-100/40 bg-white/90 text-indigo-900";

export function MissionsPanel({ wide, onClose, onGo }: { wide: boolean; onClose: () => void; onGo: (m: Mission) => void }) {
  const [tab,setTab] = useState(0), [pick,setPick] = useState(() => suggest(MISSIONS));
  const mode = modes[tab], packs = tab === 0 ? topics(pick) : [];
  const scores = pick.official ? S().examResults?.[pick.exam!] : undefined;
  const details = pick.official ? examInfo(pick.exam!) : null;
  const page = tab ? 0 : Math.floor(games.findIndex(m => m.game === pick.game) / 12);
  const pageCount = Math.ceil(mode.list.length / 12);
  const turn = (step: number) => {
    const start = ((page + step + pageCount) % pageCount) * 12;
    setPick(suggest(games.slice(start,start+12).flatMap(topics)));
  };
  const select = (m: Mission, topic = false) => {
    setPick(m);
    const name = missionLines(m)[topic ? 1 : 0];
    speakSpanish(name && hasClip(name) ? name : mode.line);
  };
  const tabs = <div className="ml-auto flex gap-3">
    {modes.map((x,i) => <button key={x.art} aria-label={x.line} data-mode={i} aria-pressed={tab===i} className={`${tile} ${color(tab===i)}`}
      onClick={() => { if(tab!==i){ setTab(i); setPick(suggest(i===0 ? MISSIONS : x.list)); } speakSpanish(x.line); }}>
      <Art n={x.art} px={68} />
    </button>)}
  </div>;
  return <JourneyPanel page="missions" scene="castle" line={T.missions} how={T.missionsHow} emblem={null} tools={tabs} onClose={onClose}>
    <div className={`mx-auto flex h-full max-w-[1460px] gap-6 pb-1 ${wide ? "" : "flex-col"}`}>
      <div className={`flex shrink-0 flex-col items-center justify-evenly rounded-[48px] border-4 border-amber-100/75 bg-indigo-950/85 px-6 py-4 shadow-xl ${wide ? "w-[43%]" : "h-[48%]"}`}>
        <button data-preview={pick.id} aria-label={pick.es} className="flex min-h-[98px] items-center justify-center gap-6 text-[62px] leading-none active:scale-95"
          onClick={() => select(pick)}>
          <span key={pick.id} className="inline-flex" style={{ animation:"pal-bob 2s infinite ease-in-out" }}>{badge(pick,wide?160:194)}</span>
          {pick.pack && <span className="flex items-center gap-3 rounded-3xl bg-white/95 px-4 py-2 text-[36px] text-indigo-950">{topicPicture(pick,72)}<span className="text-[25px] leading-tight">Palabras<br/>{pick.pack.words.length}</span></span>}
        </button>
        {details ? <button aria-label="Sin ayudas ni armadura." className="flex min-h-[106px] w-full items-center gap-5 text-[34px]" onClick={() => speakSpanish("Sin ayudas ni armadura.")}>
          <span className="relative"><Art n="bigshield" px={76} /><span className="absolute inset-x-0 top-1/2 h-[9px] -rotate-45 bg-rose-500" /></span>
          <span className="flex flex-1 flex-col items-center"><span className="flex items-center gap-3"><Art n="e-check" px={54} />{details.pass} / {details.n}</span><Meter value={details.pass} total={details.n} /></span>
          {scores ? <span className="text-[26px] leading-snug">
            {scores.first != null && <span className="block">① {scores.first}/{details.n}</span>}
            {scores.count>1 && <span className="block">🔁 {scores.last}/{details.n}</span>}
          </span> : <Art n="e-gold" px={74} />}
        </button> : packs.length>1 ? <div className="flex w-full justify-center gap-4">
          {packs.map(m => <button key={m.id} aria-label={missionLines(m)[1]} data-topic={m.id} aria-pressed={m===pick} className={`${tile} ${color(m===pick)} min-w-0 flex-1 gap-1 py-2`} onClick={() => select(m,true)}>
            {topicPicture(m,wide?68:92)}<Stars mission={m} />
          </button>)}
        </div> : <Stars mission={pick} />}
        <PlayPicture image={<Art n={mode.art} px={78} />} onGo={() => onGo(pick)} />
      </div>
      <div className="flex min-h-0 flex-1 flex-col rounded-[42px] bg-indigo-950/75 p-5">
        <div className={`grid min-h-0 flex-1 gap-3 ${tab===2 ? "grid-cols-6 grid-rows-2" : tab===1 ? "grid-cols-6 grid-rows-3" : wide ? "grid-cols-6 grid-rows-2" : "grid-cols-4 grid-rows-3"}`}>
          {mode.list.slice(page*12,page*12+12).map((m,i) => {
            const current = tab ? pick===m : pick.game===m.game;
            return <button data-mission={m.id} key={m.id} aria-pressed={current} aria-label={missionLines(m)[0]}
              className={`${tile} ${color(current)} ${tab ? "col-span-2" : ""} ${tab===2 && i===3 ? "col-start-2" : tab===1 && i===6 ? "col-start-3" : ""} min-h-0 gap-1 overflow-hidden px-1 py-1 text-[34px]`} onClick={() => select(tab ? m : suggest(topics(m)))}>
              {badge(m,tab===2 ? 162 : tab===1 ? 116 : wide ? 88 : 110)}
              {tab===0 ? <Meter value={topics(m).filter(passed).length} total={topics(m).length} /> : tab===1 ? <Stars mission={m} /> : null}
            </button>;
          })}
        </div>
        {pageCount>1 && <div className="mt-3 flex shrink-0 items-center justify-between gap-3">
          <button data-mission-prev className="h-[90px] w-[112px] rounded-3xl bg-white/20 text-[58px] leading-none active:scale-90" onClick={() => turn(-1)}>‹</button>
          {Array.from({length:pageCount},(_,i)=><span key={i} className={`h-5 rounded-full transition-all ${i===page?"w-14 bg-amber-300":"w-5 bg-white/50"}`} />)}
          <button data-mission-next className="h-[90px] w-[112px] rounded-3xl bg-white/20 text-[58px] leading-none active:scale-90" onClick={() => turn(1)}>›</button>
        </div>}
      </div>
    </div>
  </JourneyPanel>;
}
