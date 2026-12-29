/** @jsxImportSource ~/quest/paint */
/**
 * Screens of the engagement layer (docs/DESIGN-ENGAGEMENT.md): card/chest reveals (cue first, then the reveal), the exit hook,
 * the word album, the weekly league, visitors, the golden-hour ribbon, and the PIN-gated parent panel.
 * Spanish text is fixed phrases (each gets a clip through the UI audit); numbers sit in their own elements so no sentence needs a clip per number.
 */
import { phonePin, players, setPhonePin, who } from "./players";
import { Line } from "./Told";
import { T, sayAs } from "./spoken";
import { speakSpanish } from "~/lib/voice";
import { Fit } from "./Fit";
import { Card } from "./Card";
import { KeepPanel } from "./KeepPanel";
import { drop, lay, look as lookUp, settled } from "./box";
import { erase } from "./keep";
import { JourneyPanel, Meter } from "./JourneyPanel";
import { type ReactNode, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Art, GUEST, Pic } from "./PicView";
import { BY_ID } from "./words";
import { STATIONS } from "./stations";
import { armorComes, CHEST_COINS } from "./armor";
import { S, route } from "./store";
import { dayKey, E, events, now, rules, saveEngage, setRules, weekKey } from "./engage/state";
import { CFG } from "./engage/config";
import { STATES, rarityOf, stateIndex } from "./engage/mastery";
import { cardCount, craft, goldenActive, type Grant } from "./engage/rewards";
import { setProgress } from "./engage/director";
import { RAR_ES, STATE_ES, VIS } from "./engage/lines";
import { subscribe } from "./engage/bridge";
import { POSES } from "./hero";
import { landOf } from "./roadart";
import { Aside, Go, restAct, Row, Says, StagePage, Tag, withAct } from "./StagePage";
import { TITLES, setShelf, view } from "./engage/league";
import { stationWords } from "./stations";
import { THEME, type VisitorId } from "./engage/surprise";

const btn = "pointer-events-auto min-h-[88px] min-w-[88px] rounded-2xl px-6 py-3 text-[26px] font-extrabold shadow-[0_5px_0_rgba(0,0,0,.22)] active:translate-y-[3px] active:shadow-[0_2px_0_rgba(0,0,0,.22)] transition";
const B1 = `${btn} bg-emerald-500 text-white hover:bg-emerald-400`, B2 = `${btn} bg-white text-slate-700 hover:bg-slate-50`;
const Gl = ({ en, className = "" }: { en?: string; className?: string }) => (en && S().immersion < 2 ? <div data-en className={`text-[20px] font-semibold text-slate-500 ${className}`}>{en}</div> : null);
const RAR = { common: "bg-slate-100 text-slate-700", rare: "bg-sky-100 text-sky-800", golden: "bg-amber-200 text-amber-900" } as const;

const STATE_ICON = ["·", "👁️", "🌱", "✅", "🏅", "👑"];

// ---------------------------------------------------------------- card toasts (cue first, then reveal)
export type Toast = { id: number; kind: "card" | "up"; word: string; dup?: boolean; rarity?: "common" | "rare" | "golden"; to?: number };
export function useToasts(): Toast[] {
  const [items, setItems] = useState<Toast[]>([]);
  useEffect(() => {
    let n = 0;
    return subscribe((grants, change) => {
      const add: Toast[] = [];
      for (const g of grants) if (g.type === "card") add.push({ id: ++n + Math.random(), kind: "card", word: g.id, dup: g.dup, rarity: g.rarity });
      if (change && change.to >= 3) add.push({ id: ++n + Math.random(), kind: "up", word: change.id, to: change.to });
      if (!add.length) return;
      setItems((a) => [...a, ...add].slice(-3));
      // silent on purpose: the word was heard a moment ago, and saying it again could push out the next word the game is calling
      for (const t of add) window.setTimeout(() => setItems((a) => a.filter((x) => x.id !== t.id)), 3200);
    });
  }, []);
  return items;
}
// The play HUD measures its children together. Mount the reward there so
// neither long card names nor a new golden hour cover the next choice.
function ArcadeNotice({ children, fallback = null }: { children: ReactNode; fallback?: ReactNode }) {
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  useLayoutEffect(() => { setSlot(document.querySelector<HTMLElement>("[data-arcade-notices]")); }, []);
  return slot ? createPortal(children, slot) : fallback;
}
export function Toasts({ items }: { items: Toast[] }) {
  if (!items.length) return null;
  const t = items[items.length - 1];
  const long = BY_ID[t.word]?.es.length > 12;
  return (
    <ArcadeNotice>
      {/* Reserve the reveal width from the first frame. The card back is
          narrower than the word, so sizing to it can push the goal under Help. */}
      <div className={`pal-toast grid grid-cols-1 h-[52px] place-items-center ${long ? "w-[158px]" : "w-[124px]"}`}><ToastCard key={t.id} t={t} /></div>
    </ArcadeNotice>
  );
}
/** our own card, seen from the back: the same on every phone (a phone's 🎴 is a Japanese flower card) */
export const CardBack = ({ px = 40 }: { px?: number }) => (
  <svg width={px * 0.74} height={px} viewBox="0 0 74 100" className="inline-block shrink-0 align-middle" aria-hidden>
    <defs><linearGradient id="cbk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#6d5bd0" /><stop offset="1" stopColor="#2b2168" /></linearGradient></defs>
    <rect x="3" y="3" width="68" height="94" rx="11" fill="url(#cbk)" stroke="#1b1446" strokeWidth="5" /><rect x="10" y="10" width="54" height="80" rx="7" fill="none" stroke="#ffd447" strokeWidth="4" />
    <path d="M37 26l7.2 15 16.300 2.200-11.900 11.400 2.900 16.300L37 63l-14.500 7.900 2.900-16.300-11.900-11.400 16.300-2.200z" fill="#ffd447" stroke="#b57a00" strokeWidth="2.500" strokeLinejoin="round" />
  </svg>
);
function ToastCard({ t }: { t: Toast }) {
  const [open, setOpen] = useState(false);
  useEffect(() => { const h = window.setTimeout(() => setOpen(true), 550); return () => window.clearTimeout(h); }, []);
  const w = BY_ID[t.word];
  if (!w) return null;
  if (!open) return <div className="[animation:palabra-pop_.5s_ease-out] drop-shadow-lg"><CardBack px={46} /></div>;
  const card = t.kind === "card";
  return (
    <div className={`flex h-full w-full items-center gap-1 rounded-xl px-1 shadow-lg ${card ? RAR[t.rarity ?? "common"] + " ring-2 ring-white" : "bg-emerald-100 text-emerald-900"}`}>
      {card ? <Pic e={w.emoji} px={30} /> : <span className="text-[22px]">{STATE_ICON[t.to ?? 3]}</span>}
      <div className="min-w-0 flex-1 text-center font-extrabold leading-none">
        <Fit text={w.es} own max={20} min={10} className="[overflow-wrap:anywhere]" />
        <div className="text-[14px]">{card ? t.dup ? "🪶 +1" : <CardBack px={16} /> : STATE_ES[t.to ?? 3]}</div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- golden hour ribbon
let seenHour = 0;
export function GoldenRibbon({ road = false }: { road?: boolean }) {
  const [, tick] = useState(0), born = useRef(0);
  useEffect(() => { const h = window.setInterval(() => tick((x) => x + 1), 1000); return () => window.clearInterval(h); }, []);
  // Show the timed announcement once. The star chip continues to glow.
  const total = useRef(0), g = E().goldenUntil;
  if (!goldenActive()) return null;
  if (total.current !== g) { total.current = g; born.current = g !== seenHour ? now() : 0; seenHour = g; }
  if (now() - born.current > 3500) return null;
  const left = Math.max(0, Math.ceil((E().goldenUntil - now()) / 1000));
  // Roads have no arcade star chip. Keep the timer on the HUD rather
  // than over the stage, including the treasure immediately after a fire.
  if (road) return <span data-golden aria-label="Hora dorada" className="pointer-events-none shrink-0 rounded-full bg-amber-300 px-1 text-xs font-black tabular-nums text-amber-950">✨ {left}</span>;
  return (
    <ArcadeNotice fallback={
        <div className="pointer-events-none absolute bottom-[262px] left-1/2 z-20 [[data-wide]_&]:bottom-[26px] -translate-x-1/2 animate-pulse rounded-full bg-amber-300 px-5 py-1 text-[26px] font-extrabold text-amber-900 shadow-xl ring-2 ring-white">
          ✨ ¡Hora dorada! <span className="tabular-nums">{left}</span>
        </div>
    }>
      <div className="rounded-xl bg-amber-300 px-2 text-center text-[16px] font-extrabold leading-tight text-amber-950">
        ¡Hora dorada!<br />✨ <span className="tabular-nums">{left}</span>
      </div>
    </ArcadeNotice>
  );
}

// ---------------------------------------------------------------- chest
export function ChestReveal({ grant, revealed, onOpen, onClose }: { revealed?: Grant[]; grant: Extract<Grant, { type: "chest" }>; onOpen: () => Grant[]; onClose: (contents: Grant[]) => void }) {
  const [contents, setContents] = useState<Grant[] | null>(revealed ?? null);
  const opened = useRef(!!revealed), closed = useRef(false);
  const [shake, setShake] = useState(true);
  useEffect(() => { const h = window.setTimeout(() => setShake(false), 5000); return () => window.clearTimeout(h); }, []);
  const open = () => { if (!opened.current) { opened.current = true; setContents(onOpen()); } };
  const act = useMemo(() => withAct({ art: contents ? "chestopen" : "chest" }, contents ? undefined : POSES.point), [contents]);
  return (
    <StagePage name="chest" roomy bg={landOf(Math.min(39, route()))} rays party={!!contents} act={act} over={!contents && <button aria-label="Abrir" className={`absolute bottom-0 left-1/2 h-[62%] w-[46%] ${shake ? "pal-rattle" : ""}`} onClick={open} />}>
      {!contents ? (
        <><div className="text-center text-[38px] font-extrabold leading-tight">{grant.kind === "camp" ? "¡Cofre del campamento!" : <Line t={T.chestFound} wide={innerWidth > innerHeight} />}</div><Row><Go amber es="Abrir" art="key" e="🗝️" go={open} /></Row></>
      ) : (
        <><div className="flex flex-wrap items-center justify-center gap-3">{contents.map((g, i) => <Reward key={i} g={g} />)}</div><Row><Go es="¡Genial!" go={() => { if (!closed.current) { closed.current = true; onClose(contents); } }} /></Row></>
      )}
    </StagePage>
  );
}
function Reward({ g }: { g: Grant }) {
  if (g.type === "card") {
    const w = BY_ID[g.id];
    return w ? (
      <div className={`flex items-center gap-3 rounded-3xl px-5 py-3 shadow-xl ${RAR[g.rarity]}`}>
        <Pic e={w.emoji} px={102} />
        <div className="min-w-0 text-left leading-tight"><div data-own className="text-[36px] font-extrabold">{w.es}</div><Gl en={w.en} /><div className="text-[20px] font-bold">{RAR_ES[g.rarity]}</div></div>
        {g.dup && <div className="text-[24px] font-extrabold">🪶 +1</div>}
      </div>
    ) : null;
  }
  // What is really given, as a picture: no word that he cannot hear. (Before: "¡Una pieza de armadura!", written only, also before the Cross, where no armor is given yet and fifteen coins came.)
  const plate = "flex items-center gap-3 rounded-3xl bg-white/95 px-6 py-2 text-[38px] font-extrabold text-indigo-950 shadow-xl", n = "n" in g ? <span>+{g.n}</span> : null;
  if (g.type === "ink") return <div data-ink-grant className={plate}><Art n="r-inkpurple" px={84} />{n}<span>→</span><Art n="cardback" px={72} /></div>;
  if (g.type === "gear") return armorComes() ? <div data-gift="gear" className={plate}><Art n="bigshield" px={112} /></div> : <div data-gift="coins" className={plate}><Art n="coin" px={92} /><span>+{CHEST_COINS}</span></div>;
  const pics: Record<string, string> = { golden: "✨", craft: "🎴", miles: "🥾" };
  return <div data-gift={g.type} className={plate}><Pic e={pics[g.type] ?? "🎁"} px={92} />{n}</div>;
}

// ---------------------------------------------------------------- album
export function AlbumPanel({ route, onClose, say, play, wide }: { play: ReactNode; wide: boolean; route: number; onClose: () => void; say: (t: string) => void }) {
  const last = Math.min(route, STATIONS.length - 1);
  const [st, setSt] = useState(() => {
    for (let i = last; i >= 0; i--) if (setProgress(i).have) return i;
    return last;
  });
  const [listening, listen] = useState("");
  const [offset, setOffset] = useState(0);
  const turn = (i: number) => { setOffset(0); listen(""); setSt(i); speakSpanish(STATIONS[i].es); };
  const [, force] = useState(0);
  const e = E(), words = useMemo(() => stationWords(st), [st]), prog = setProgress(st);
  const canCraft = e.ink >= CFG.ink.inkPerCard;
  // Keep the original slot under the finger when a card is made.
  const slots = useMemo(() => words.slice().sort((a, b) => Number(!!e.words[b.id]?.col) - Number(!!e.words[a.id]?.col)), [words, e]);
  const cards = cardCount();
  const available = slots.filter(w=>e.words[w.id]?.col || (canCraft && rarityOf(w.id)==="common"));
  const perPage = wide ? 4 : 6;
  const start = Math.floor(Math.min(offset,Math.max(0,available.length-1))/perPage)*perPage;
  const page = available.slice(start,start+perPage);
  const selected = page.find(w => w.id === listening) ?? page.find(w => e.words[w.id]?.col);
  const doCraft = (id: string) => { if (craft(id)) { force(x => x + 1); listen(id); say(BY_ID[id].es); } };
  const ink = <Art n="r-inkpurple" px={62} />;
  return (
    <JourneyPanel page="album" line="Mi álbum" scene={`r${String(Math.min(st,39)).padStart(2,"0")}`} emblem={<Art n="bookpile" px={58} />}
      onClose={onClose} action={play} tools={<div className="ml-auto flex items-center gap-2 rounded-full bg-indigo-950/90 px-4 py-1 text-[28px]"><CardBack px={44} />{cards}{ink}{e.ink}</div>}>
      <div className="grid h-full grid-rows-[auto_1fr_1fr] gap-5 [[data-wide]_&]:grid-cols-[.8fr_1fr] [[data-wide]_&]:grid-rows-[auto_1fr]">
        <div className="flex items-center gap-3 rounded-full bg-indigo-950/85 p-2 [[data-wide]_&]:col-start-2">
          <button className={B2} disabled={st <= 0} data-album-prev onClick={() => turn(st - 1)}>◀</button>
          <button className="min-w-0 flex-1" data-line={STATIONS[st].es} onClick={()=>say(STATIONS[st].es)}>
            <Fit text={STATIONS[st].es} max={31} min={22} className="font-black leading-tight" />
            <div className="mt-1 flex items-center gap-3 text-[24px]"><Meter value={prog.have} total={prog.total} />{prog.have}/{prog.total}</div>
          </button>
          <button className={B2} data-album-next disabled={st >= last} onClick={() => turn(st + 1)}>▶</button>
        </div>
        <div className="flex min-h-0 min-w-0 items-center justify-center [[data-wide]_&]:col-start-1 [[data-wide]_&]:row-span-2 [[data-wide]_&]:row-start-1">
          {selected ? (
            <button key={selected.id} data-preview data-line={selected.es} onClick={()=>say(selected.es)}
              className={`relative flex h-full w-[86%] flex-col items-center justify-center rounded-[52px] border-[10px] border-amber-300 px-5 shadow-2xl [animation:palabra-pop_.4s_ease-out] active:scale-95 ${RAR[rarityOf(selected.id)]}`}>
              <span className="absolute left-5 top-5 text-[52px]">{STATE_ICON[stateIndex(selected.id)]}</span>
              <span className="absolute right-5 top-5"><Art n="e-sound" px={65} /></span>
              <Pic e={selected.emoji} px={wide?184:284} />
              <Fit own text={selected.es} max={52} min={25} className="w-full leading-tight" />
              {S().immersion<2 && <span data-en className="w-full"><Fit text={selected.en.split(/[;(]/)[0].trim()} max={29} min={19} className="leading-tight" /></span>}
            </button>
          ) : (
            <div key={st} className="flex items-center justify-center drop-shadow-xl">
              <span className="-mr-14 -rotate-12"><CardBack px={195} /></span>
              <span className="pal-rattle z-10"><Art n="chestopen" px={385} /></span>
              <span className="-ml-14 rotate-12"><CardBack px={195} /></span>
            </div>
          )}
        </div>
        {!page.length ? (
          <button data-ink className="flex items-center justify-center gap-5 self-center rounded-[48px] bg-indigo-950/90 py-7 text-[54px] shadow-lg active:scale-95"
            onClick={()=>say("Las cartas repetidas se vuelven tinta.")}>
            <span className="-rotate-12"><CardBack px={145} /></span><span className="-ml-16 rotate-12"><CardBack px={145} /></span>
            <span className="text-amber-300 [animation:pal-bob_2s_infinite]">➜</span><Art n="r-inkpurple" px={154} /><Art n="e-sound" px={60} />
          </button>
        ) : (
          <div className="flex min-h-0 items-center gap-3 rounded-[36px] bg-indigo-950/80 p-4">
            <div key={st+":"+start} className="grid h-full min-w-0 flex-1 grid-cols-3 grid-rows-2 gap-4 [[data-wide]_&]:grid-cols-4 [[data-wide]_&]:grid-rows-1">
            {page.map(w => {
              const got = !!e.words[w.id]?.col, r = rarityOf(w.id);
              return got ? (
                <button data-collected key={w.id} data-line={w.es} onClick={() => { listen(w.id); say(w.es); }}
                  className={`flex min-h-0 min-w-0 flex-col items-center justify-center rounded-3xl p-2 shadow-md active:scale-95 ${RAR[r]} ${selected?.id===w.id ? "ring-[7px] ring-amber-300" : ""}`}>
                  <Pic e={w.emoji} px={108} />
                  <Fit own text={w.es} max={28} min={17} className="w-full leading-tight" />
                </button>
              ) : (
                <button data-craft key={w.id} onClick={()=>doCraft(w.id)} aria-label="Carta vacía" className="flex min-h-0 flex-col items-center justify-center rounded-3xl bg-indigo-100 text-[29px] text-indigo-900 active:scale-95">
                  <CardBack px={95} /><span className="flex items-center">{ink}{CFG.ink.inkPerCard}</span>
                </button>
              );
            })}
            </div>
            {available.length>perPage && <button data-more-cards className="flex h-full w-[90px] flex-col items-center justify-center gap-4 rounded-3xl bg-indigo-800 text-[28px] active:scale-95"
              onClick={()=>{ const next=start+perPage<available.length ? start+perPage : 0; setOffset(next); listen(""); const card=available[next]; say(e.words[card.id]?.col ? card.es : "Cambio tinta por cartas."); }}>
              <span className="text-[43px]">▶</span>{1+start/perPage}/{Math.ceil(available.length/perPage)}
            </button>}
          </div>
        )}
      </div>
    </JourneyPanel>
  );
}

// ---------------------------------------------------------------- league
export function LeaguePanel({ onClose, play, hero, wide, say }: { onClose: () => void; play: ReactNode; hero: () => ReactNode; wide: boolean; say: (t: string) => void }) {
  const [detail, setDetail] = useState(false);
  const v = view(), enabled = rules().competition;
  const medal = ["e-gold", "e-silver", "e-bronze"];
  const tier = ["e-bronze", "e-silver", "e-gold", "gemblue", "e-sparkles"][CFG.league.tiers.indexOf(v.tier)];
  const near = [...v.podium, ...v.ahead, v.me, ...(v.behind ? [v.behind] : [])].filter((r, i, all) => all.findIndex(t => t.id === r.id) === i);
  const target = v.me.pts + (v.toPass ?? 0);
  const ghost = (look: number, px: number) => <span className="inline-flex" style={{ animation: "pal-bob 2.4s infinite ease-in-out", animationDelay: -look / 3 + "s", filter: `hue-rotate(${look * 49}deg)` }}><Art n="e-ghost" px={px} /></span>;
  return (
    <JourneyPanel page="league" scene="peaks" onClose={onClose} line={enabled ? T.league : "La liga está apagada."} how={enabled ? T.leagueHow : undefined} emblem={<Art n={tier} px={70} />}
      tools={enabled && <button data-standing aria-pressed={detail} aria-label="Peregrinos fantasma" onClick={() => { setDetail(!detail); speakSpanish(detail ? T.league : "Peregrinos fantasma"); }}
        className="ml-auto flex h-[90px] min-w-[98px] items-center justify-center rounded-3xl bg-indigo-950/85 px-3 text-[46px] active:scale-95"><Art n={detail ? "e-gold" : "e-ghost"} px={70} />{detail ? "‹" : "≡"}</button>}
      action={enabled ? play : undefined}>
      {!enabled ? <div className="grid h-full place-items-center"><Art n="mdlock" px={230} /></div> : detail ? (
        <div className="mx-auto h-full max-w-[1160px] overflow-y-auto rounded-[44px] bg-indigo-950/90 p-5">
          <div className="grid gap-3 [[data-wide]_&]:grid-cols-2">
            {near.map((r,i) => <div key={r.id} className={`flex min-h-[96px] items-center gap-4 rounded-3xl px-4 text-[30px] ${r.me ? "bg-amber-300 text-indigo-950" : "bg-white/10"}`}>
              {i < 3 && <Art n={medal[i]} px={62} />}
              {r.me ? <span className="h-[78px] w-[78px]">{hero()}</span> : ghost(r.look, 70)}
              <span data-name className="flex-1">{r.me ? v.rank && "#" + v.rank : r.name}</span>
              {v.rival?.name === r.name && <Art n="e-finish" px={52} />}
              <span>{r.pts}</span><Art n="mdstar" px={52} />
            </div>)}
          </div>
          <Titles say={say} />
        </div>
      ) : (
        <div className={`mx-auto flex h-full max-w-[1420px] items-center justify-center gap-7 ${wide ? "" : "flex-col"}`}>
          <div className="flex h-full max-h-[584px] min-h-0 w-full flex-1 items-end justify-center gap-2">
            {[1,0,2].map(i => {
              const row = v.podium[i], size = wide ? 112 : 158;
              return <div key={row.id} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end">
                <div className="mb-2 grid place-items-center" style={{ width: size, height: size }}>{row.me ? hero() : ghost(row.look, size)}</div>
                <div className={`flex w-full flex-col items-center justify-center rounded-t-[38px] border-4 border-b-0 border-white/70 bg-gradient-to-b text-indigo-950 shadow-lg ${["from-amber-100 to-amber-400","from-sky-50 to-slate-300","from-orange-100 to-orange-400"][i]}`} style={{ height: ["64%","53%","45%"][i] }}>
                  <div className="flex items-center gap-1 text-[46px] leading-none"><Art n={medal[i]} px={wide ? 70 : 92} />{i+1}</div>
                  <div className="mt-2 flex items-center gap-1 text-[34px] leading-none"><Art n="mdstar" px={44} />{row.pts}</div>
                </div>
              </div>;
            })}
          </div>
          <div data-my-score className={`flex w-full flex-col justify-center gap-5 rounded-[42px] border-4 border-amber-200 bg-indigo-950/95 p-7 shadow-xl ${wide ? "max-w-[596px]" : ""}`}>
            <div className="flex items-center gap-4">
              <div className="h-[126px] w-[126px] shrink-0">{hero()}</div>
              {v.rank != null && <span data-rank className="text-[42px] text-amber-200">#{v.rank}</span>}
              <div className="ml-auto flex items-center gap-2 text-[58px] leading-none"><Art n="mdstar" px={72} />{v.me.pts}</div>
            </div>
            <Meter value={v.me.pts} total={target || 1} />
            <div className="flex items-center justify-between gap-3 text-[36px]">
              {v.improve != null && <span>{v.improve >= 0 ? "↗" : "↘"} {Math.abs(v.improve)}%</span>}
              <span className="ml-auto flex items-center gap-3 text-amber-200">
                {v.toPass == null ? <Art n="e-gold" px={74} /> : <>+{v.toPass} <Art n="mdstar" px={56} /> ➜ {ghost(0, 72)}</>}
              </span>
            </div>
          </div>
        </div>
      )}
    </JourneyPanel>
  );
}
function Titles({ say }: { say: (t: string) => void }) {
  const e = E(), [, f] = useState(0), mine = TITLES.filter((t) => e.titles.includes(t.id));
  if (!mine.length) return null;
  return (
    <div className="mt-3 text-center"><div className="flex justify-center"><Art n="e-scroll" px={68} /></div>
      <div className="mt-1 flex flex-wrap justify-center gap-2">{mine.map((t) => (
        <button key={t.id} onClick={() => { say(t.es); setShelf([t.id, ...e.shelf.filter((x) => x !== t.id)]); f((x) => x + 1); }} className={`min-h-[90px] rounded-full px-5 py-1 text-[27px] font-extrabold shadow ${e.shelf.includes(t.id) ? "bg-amber-200 text-amber-900" : "bg-slate-100 text-slate-700"}`} data-line={t.es}><Art n="e-gold" px={58} /> {t.es}</button>
      ))}</div></div>
  );
}

// ---------------------------------------------------------------- visitors
/** Words for a themed visitor: matched by English meaning against the live word list (so it grows with the vocabulary). */
export function themedWords(kind: "tormenta" | "perdido", all: { id: string; en: string }[]): string[] {
  const want = new Set(THEME[kind]);
  return all.filter((w) => want.has(w.en.toLowerCase())).slice(0, 12).map((w) => w.id);
}
export function VisitorPanel({ id, onGo, onClose, say }: { id: VisitorId; onGo: () => void; onClose: () => void; say: (t: string) => void }) {
  const v = VIS[id];
  useEffect(() => { const h = window.setTimeout(() => say(`${v.es}. ${v.line}`), 300); return () => window.clearTimeout(h); }, [id, say, v]);
  const act = useMemo(() => withAct(GUEST[id][1] ? { cast: GUEST[id][0] } : { art: GUEST[id][0] }), [id]);
  return (
    <StagePage name="guest" roomy bg={landOf(Math.min(39, route()))} act={act}>
      <Says t={`${v.es}. ${v.line}`} />
      <Row><Go es={v.go} go={onGo} /><Aside es="Luego" go={onClose} /></Row>
    </StagePage>
  );
}
const LETTER = withAct({ cast: "pregonero" });
export function Letter({ onClose }: { onClose: () => void }) {
  const v = view(), e = E();
  return (
    <StagePage name="letter" roomy bg={landOf(Math.min(39, route()))} act={LETTER}>
      {v.rival && <div className="text-center text-[30px] font-extrabold">{v.rival.name} <span className="tabular-nums">{v.rival.gap}</span> <span className="text-[22px]">{v.rival.ahead ? "puntos adelante" : "puntos atrás"}</span></div>}
      <Row><Tag><Art n="star" px={50} e="⭐" />{e.weekPts.pts}</Tag><Tag>🥾 {Math.round(e.milesTotal)}</Tag></Row>
      <Row><Go es="¡Gracias!" go={onClose} /></Row>
    </StagePage>
  );
}

// ---------------------------------------------------------------- rest (parent session limit)
export function RestPanel({ onParent, onClose }: { onParent: () => void; onClose: () => void }) {
  return (
    <StagePage name="rest" roomy bg="camp" light="none" act={restAct}>
      <Says t="Es hora de descansar" /><div className="text-center text-[24px] font-semibold text-cyan-100">Tu progreso está guardado.</div>
      <Row><Go es="Descansar" art="e-tent" e="⛺" go={onClose} /><Aside e="👪" label="Para padres" go={onParent} /></Row>
    </StagePage>
  );
}
/** Minutes this player has played today: counted while he plays (engage/director.ts), or, for the hours before an update, from the event log. */
export function playedTodayMin(): number {
  const d0 = new Date(); d0.setHours(0, 0, 0, 0);
  let sec = 0; for (const ev of events()) if (ev.k === "session-end" && ev.t >= d0.getTime() && typeof ev.c === "number") sec += ev.c;
  const t = E().time; return Math.round(Math.max(sec, t?.day === dayKey() ? t.sec : 0) / 60);
}
export const limitReached = (): boolean => { const l = rules().limitMin; return !!l && playedTodayMin() >= l; };

/** Confirmation opens away from the first tap and blocks the controls underneath. */
export function EraseButton({ all = false }: { all?: boolean }) {
  const prompt = useRef<HTMLDialogElement>(null), busy = useRef(false);
  const question = all ? "¿Seguro? Borrar" : "¿Borrar todo el progreso?";
  const sign = players().find(p => p.id === who())?.sign;
  const [asking, ask] = useState(false);
  useEffect(() => {
    const d = prompt.current;
    if (!d || d.open) return;
    d.showModal();
    speakSpanish(sayAs(question));
    const timer = window.setTimeout(() => d.close(), 15000);
    return () => window.clearTimeout(timer);
  }, [asking, question]);
  const accept = () => {
    if (!prompt.current?.open || busy.current) return;
    busy.current = true;
    void erase(all).then(settled).finally(() => location.reload());
  };
  if (!asking) return <button className={`${btn} !text-[20px] bg-rose-100 text-rose-700`} onClick={() => ask(true)}>{all ? "Borrar todo" : "Borrar progreso"}</button>;
  return (
    <dialog aria-labelledby="erase-scope" aria-describedby="erase-impact" ref={prompt} onClose={() => ask(false)} className="fixed inset-x-0 bottom-auto top-[10vh] mx-auto my-0 max-w-[94vw] rounded-3xl bg-white p-4 shadow-2xl backdrop:bg-slate-950/80">
      <div className="flex max-w-sm flex-col gap-3 text-center font-bold leading-tight text-slate-900">
        <div id="erase-scope" data-own>¿Borrar el progreso de {sign || "este jugador"}?</div>
        <div id="erase-impact" data-own>
          {all ? "Se borran también sus copias en este dispositivo." : "Se conservan sus copias en este dispositivo."}
          <div lang="en" className="mt-1 text-sm text-slate-700">{all ? "Delete this player’s progress and local backups." : "Reset this player’s progress. Keep local backups."}</div>
        </div>
        <button autoFocus className="min-h-14 rounded-2xl bg-emerald-600 px-6 font-extrabold text-white" onClick={() => prompt.current?.close()}>Volver</button>
        <button className="min-h-14 rounded-2xl bg-rose-700 px-6 font-extrabold text-white" onClick={accept} data-own>{all ? "Borrar progreso y copias" : "Borrar solo el progreso"}</button>
      </div>
    </dialog>
  );
}

// ---------------------------------------------------------------- parent panel (PIN-gated)
/** A question a small child cannot answer: it stands before a new PIN, and it is the way back in when the PIN was forgotten (or a child made one up). */
const sum = () => { const a = 12 + Math.floor(Math.random() * 8), b = 3 + Math.floor(Math.random() * 7); return { a, b, is: String(a * b) }; };
/** Whoever guesses may guess five times; then the keys rest for a minute, also when the page is opened again. (All 10,000 numbers could be tried one after the other.) */
const TRIES = "familia.tries", REST = 60;
const tries = (): [number, number] => { const [n, t] = (lookUp(TRIES) ?? "").split("|").map(Number); return [n || 0, t || 0]; };
const waitPin = (): number => { const [n, t] = tries(), gone = (Date.now() - t) / 1000; return n && n % 5 === 0 && gone >= 0 && gone < REST ? Math.ceil(REST - gone) : 0; };
const wrongPin = (): void => { lay(TRIES, `${tries()[0] + 1}|${Date.now()}`); };
const rightPin = (): void => { drop(TRIES); };
export function ParentPanel({ onClose }: { onClose: () => void }) {
  const e = E(), old = phonePin(e.parent.pin), [authed, setAuthed] = useState(false), [pin, setPin] = useState(""), [msg, setMsg] = useState(""), [, force] = useState(0), [keep, setKeep] = useState(false);
  const [step, go] = useState<"pin" | "sum" | "new">(old ? "pin" : "sum"), [q, ask] = useState(sum);
  useEffect(() => { speakSpanish(step === "new" ? "Crea un PIN" : "Para padres"); }, [step]);
  const long = step === "sum" ? q.is.length : 4;
  const [, look] = useState(0), left = waitPin();
  useEffect(() => { if (!left) return; const h = window.setInterval(() => look((x) => x + 1), 500); return () => window.clearInterval(h); }, [!left]);
  const key = (d: string) => {
    if (waitPin()) return;
    const p = (pin + d).slice(0, long); setPin(p); setMsg("");
    if (p.length < long) return;
    setPin("");
    if (step === "sum") { if (p === q.is) { rightPin(); go("new"); } else { wrongPin(); ask(sum()); setMsg(`✕ ${q.a} × ${q.b} ≠ ${p}`); } }
    else if (step === "new") { setPhonePin(p); setAuthed(true); }
    else if (p === old) { rightPin(); setAuthed(true); }
    else { wrongPin(); speakSpanish(sayAs("PIN incorrecto")); setMsg("PIN incorrecto"); }
  };
  if (!authed) {
    return (
      <Card>
        <div className="text-center"><div className="text-[56px]">👪</div><div className="text-[34px] font-extrabold text-slate-800">{step === "new" ? "Crea un PIN" : "Para padres"}</div>
          {step === "sum" && <div data-sum className="mt-1 text-[44px] font-extrabold tabular-nums text-indigo-800">{q.a} × {q.b} =</div>}
          <div className="my-3 text-[44px] font-extrabold tracking-[0.4em] text-slate-700">{step === "sum" ? pin.padEnd(long, "_") : "●".repeat(pin.length) + "○".repeat(4 - pin.length)}</div>
          {msg && <div role="alert" className="text-[26px] font-bold text-rose-700">{msg}</div>}
          {left > 0 && <div data-pin-wait className="mb-2 text-[30px] font-extrabold tabular-nums text-slate-700">⏳ {left}</div>}
          <div className="mx-auto grid w-[260px] grid-cols-3 gap-2">{["1", "2", "3", "4", "5", "6", "7", "8", "9", step === "pin" ? "?" : "", "0", "⌫"].map((d, i) => d === "" ? <div key={i} /> : (
            <button key={i} data-key={d} className={`${B2} !px-0 !py-3`} onClick={() => { if (d === "⌫") setPin(pin.slice(0, -1)); else if (d === "?") { setPin(""); setMsg(""); go("sum"); } else key(d); }}>{d}</button>))}</div>
          <div className="mt-3"><button className={B2} onClick={onClose}>Volver</button></div></div>
      </Card>
    );
  }
  if (keep) return <KeepPanel onClose={() => setKeep(false)} />;
  const r = rules(), wk = weekKey(), learned = e.weekMastered.week === wk ? e.weekMastered.ids : [];
  let sec = 0; const since = now() - 7 * 864e5; for (const ev of events()) if (ev.k === "session-end" && ev.t >= since && typeof ev.c === "number") sec += ev.c;
  const T = (on: boolean, f: () => void) => <button className={`${btn} ${on ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-600"} !px-5 !py-1`} onClick={() => { f(); saveEngage(); force((x) => x + 1); }}>{on ? "Sí" : "No"}</button>;
  return (
    <Card>
      <div className="text-center"><div className="text-[40px] font-extrabold text-slate-800">👪 Para padres</div></div>
      <div className="mt-3 rounded-2xl bg-slate-50 p-3"><div className="text-[24px] font-extrabold text-slate-800">Esta semana</div>
        <div className="text-[22px] font-semibold text-slate-700">🕒 <span className="tabular-nums">{Math.round(sec / 60)}</span> min · 🥾 <span className="tabular-nums">{Math.round(e.milesTotal)}</span> · 🎴 <span className="tabular-nums">{Object.values(e.words).filter((x) => x.col).length}</span> · 📅 <span className="tabular-nums">{e.days}</span> · 🔥 <span className="tabular-nums">{e.ws.n}</span></div>
        <div className="mt-1 text-[20px] font-bold text-slate-600">Palabras nuevas que ya conoce</div>
        <div className="mt-1 flex max-h-[150px] flex-wrap gap-1 overflow-y-auto">{learned.length ? learned.map((id) => { const w = BY_ID[id]; return w ? <span data-own key={id} className="rounded-full bg-emerald-100 px-3 py-0.5 text-[20px] font-bold text-emerald-800">{w.es}{S().immersion < 2 ? <span data-en className="ml-1 text-[14px] opacity-70">{w.en}</span> : null}</span> : null; }) : <span className="text-[20px] text-slate-400">—</span>}</div>
        <div className="mt-2 text-[20px] font-bold text-indigo-700">Usen estas palabras hoy en casa.</div></div>
      <div className="mt-3 grid grid-cols-[1fr_auto] items-center gap-2 text-[24px] font-bold text-slate-700">
        <div>Liga y rivales</div>{T(r.competition, () => setRules({ competition: !r.competition }))}
        <div>Peregrinos fantasma</div>{T(r.ghosts, () => setRules({ ghosts: !r.ghosts }))}
        <div>Límite diario</div>
        <button className={`${btn} bg-slate-100 text-slate-700 !px-4 !py-1`} onClick={() => { const o = [null, 20, 30, 45, 60], i = o.indexOf(r.limitMin); setRules({ limitMin: o[(i + 1) % o.length] }); force((x) => x + 1); }}>{r.limitMin ? `${r.limitMin} min` : "—"}</button>
      </div>
      <div className="mt-1 text-[18px] font-semibold text-slate-500">Sin liga, el juego sigue completo. Sin notificaciones, nunca.</div>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <button data-keep="page" className={`${B2} !text-[22px]`} onClick={() => setKeep(true)}>🧳 Copias</button>
        <EraseButton />
        <EraseButton all />
        <button className={B1} onClick={onClose}>Listo</button>
      </div>
    </Card>
  );
}
export { STATES };
