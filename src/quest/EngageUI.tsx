/** @jsxImportSource ~/quest/paint */
/**
 * Screens of the engagement layer (docs/DESIGN-ENGAGEMENT.md): card/chest reveals (cue first, then the reveal), the exit hook,
 * the word album, the weekly league, visitors, the golden-hour ribbon, and the PIN-gated parent panel.
 * Spanish text is fixed phrases (each gets a clip through the UI audit); numbers sit in their own elements so no sentence needs a clip per number.
 */
import { Fit } from "./Fit";
import { Card } from "./Card";
import { useEffect, useMemo, useRef, useState } from "react";
import { Art, Pic, Visitor } from "./PicView";
import { BY_ID } from "./words";
import { STATIONS } from "./stations";
import { S, resetAll } from "./store";
import { E, events, flushEngage, flushEvents, now, resetEngage, saveEngage, weekKey } from "./engage/state";
import { CFG } from "./engage/config";
import { STATES, rarityOf, stateIndex } from "./engage/mastery";
import { craft, goldenActive, milesToChest, type Grant } from "./engage/rewards";
import { setProgress, type Summary } from "./engage/director";
import { HOOK, RAR_ES, STATE_ES, VIS } from "./engage/lines";
import { subscribe } from "./engage/bridge";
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
export function Toasts({ items }: { items: Toast[] }) {
  return (
    <div className="pal-toast pointer-events-none absolute w-max left-1/2 top-[6px] z-20 origin-top -translate-x-1/2 scale-[.72]">{/* over the progress bar: the old spot (bottom left) covered answers and thumb buttons */}
      {items.slice(-1).map((t) => <ToastCard key={t.id} t={t} />)}
    </div>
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
  if (!open) return <div className="mt-[6px] w-fit [animation:palabra-pop_.5s_ease-out] drop-shadow-lg"><CardBack px={74} /></div>;      // the cue: anticipation is the reward
  return t.kind === "card" ? (
    <div className={`flex w-fit items-center gap-2 rounded-2xl px-3 py-2 shadow-xl ring-2 ring-white ${RAR[t.rarity ?? "common"]}`}>
      <Pic e={w.emoji} px={40} />
      <div className="leading-tight"><div className="text-[26px] font-extrabold">{w.es}</div><div className="text-[18px] font-bold">{t.dup ? "🪶 +1" : <CardBack px={24} />}</div></div>
    </div>
  ) : (
    <div className="flex w-fit items-center gap-2 rounded-2xl bg-emerald-100 px-3 py-2 text-emerald-900 shadow-xl">
      <span className="text-[28px]">{STATE_ICON[t.to ?? 3]}</span><div className="text-[24px] font-extrabold">{w.es}</div><div className="text-[18px] font-bold">{STATE_ES[t.to ?? 3]}</div>
    </div>
  );
}

// ---------------------------------------------------------------- golden hour ribbon
let seenHour = 0;
export function GoldenRibbon() {
  const [, tick] = useState(0), born = useRef(0);
  useEffect(() => { const h = window.setInterval(() => tick((x) => x + 1), 1000); return () => window.clearInterval(h); }, []);
  // In a game the star chip glows instead: a ribbon at the bottom lay over letters and buttons (25 Dec). It shows once, for the first seconds of the hour.
  const total = useRef(0), g = E().goldenUntil;
  if (!goldenActive()) return null;
  if (total.current !== g) { total.current = g; born.current = g !== seenHour ? now() : 0; seenHour = g; }
  if (now() - born.current > 3500) return null;
  const left = Math.max(0, Math.ceil((E().goldenUntil - now()) / 1000));
  return (
    <div className="pointer-events-none absolute bottom-[26px] left-1/2 z-20 -translate-x-1/2 animate-pulse rounded-full bg-amber-300 px-5 py-1 text-[26px] font-extrabold text-amber-900 shadow-xl ring-2 ring-white">
      ✨ ¡Hora dorada! <span className="tabular-nums">{left}</span>
    </div>
  );
}

// ---------------------------------------------------------------- chest
export function ChestReveal({ grant, onOpen, onClose }: { grant: Extract<Grant, { type: "chest" }>; onOpen: () => Grant[]; onClose: (contents: Grant[]) => void }) {
  const [contents, setContents] = useState<Grant[] | null>(null);
  const [shake, setShake] = useState(true);
  useEffect(() => { const h = window.setTimeout(() => setShake(false), 5000); return () => window.clearTimeout(h); }, []);
  const open = () => { if (!contents) setContents(onOpen()); };
  return (
    <Card dark>
      <div className="text-center text-white">
        {!contents ? (
          <>
            <div className="text-[40px] font-extrabold">{grant.kind === "camp" ? "¡Cofre del campamento!" : "¡Un cofre!"}</div>
            <button aria-label="Abrir" className="mx-auto my-5 block" onClick={open}><span className={`block ${shake ? "pal-rattle" : ""}`}><Art n="chest" px={210} e="🎁" /></span></button>
            <div className="text-[26px] font-bold">Tócalo para abrirlo</div>
          </>
        ) : (
          <>
            <div className="flex items-center justify-center gap-3 text-[44px] font-extrabold"><Art n="chestopen" px={120} e="🎁" />¡Mira!</div>
            <div className="mt-3 flex flex-col items-center gap-3">
              {contents.map((g, i) => <Reward key={i} g={g} />)}
            </div>
            <div className="mt-4"><button className={B1} onClick={() => onClose(contents)}>¡Genial! ▶</button></div>
          </>
        )}
      </div>
    </Card>
  );
}
function Reward({ g }: { g: Grant }) {
  if (g.type === "card") {
    const w = BY_ID[g.id];
    return w ? (
      <div className={`flex items-center gap-3 rounded-3xl px-5 py-3 shadow-xl ${RAR[g.rarity]}`}>
        <Pic e={w.emoji} px={64} />
        <div className="text-left leading-tight"><div data-own className="text-[36px] font-extrabold">{w.es}</div><Gl en={w.en} /><div className="text-[20px] font-bold">{RAR_ES[g.rarity]}</div></div>
        {g.dup && <div className="text-[24px] font-extrabold">🪶 +1</div>}
      </div>
    ) : null;
  }
  const rewards: Record<string, [string, string]> = { gear: ["🛡️", "¡Una pieza de armadura!"], golden: ["✨", "¡Momento dorado!"], ink: ["🪶", "Tinta"], craft: ["🎴", "Carta creada"], miles: ["🥾", "Millas"] };
  const [ic, es] = rewards[g.type] ?? ["🎁", "Regalo"];
  return <div className="rounded-3xl bg-white/90 px-6 py-3 text-[32px] font-extrabold text-indigo-900 shadow-xl">{ic} {es}{"n" in g ? <span> +{g.n}</span> : null}</div>;
}

// ---------------------------------------------------------------- exit hook + camp bar (result screen)
export function ExitHook({ summary }: { summary: Summary }) {
  const h = summary.nextHook, [ic, es] = HOOK[h.type], bar = CFG.miles.campBar, fill = Math.min(100, Math.round(((bar - milesToChest()) / bar) * 100));
  return (
    <div className="mx-auto mt-3 w-full rounded-3xl bg-indigo-50 p-3 text-center">
      <div className="flex items-center justify-center gap-3 text-[30px] font-extrabold text-indigo-800"><span>{ic}</span><span className="rounded-xl bg-white px-3 tabular-nums shadow">{h.n}</span><span className="text-[24px]">{es}</span></div>
      <div className="mx-auto mt-2 h-[16px] w-[82%] overflow-hidden rounded-full bg-white shadow-inner"><div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-orange-400" style={{ width: `${fill}%` }} /></div>
      <div className="mt-1 text-[18px] font-bold text-slate-500">🥾 {Math.round(E().miles)} / {bar}</div>
      {summary.nearMiss != null && summary.nearMiss > 0 && <div className="mt-1 text-[24px] font-extrabold text-orange-600">¡Casi! <span className="tabular-nums">{summary.nearMiss}</span> <span className="text-[20px]">más</span></div>}
      {summary.rankChange != null && summary.rankChange > 0 && <div className="mt-1 text-[24px] font-extrabold text-emerald-700">⬆ ¡Subiste! <span className="tabular-nums">+{summary.rankChange}</span></div>}
    </div>
  );
}

// ---------------------------------------------------------------- album
export function AlbumPanel({ route, onClose, say }: { route: number; onClose: () => void; say: (t: string) => void }) {
  const [st, setSt] = useState(Math.min(route, STATIONS.length - 1));
  const [, force] = useState(0);
  const e = E(), words = useMemo(() => stationWords(st), [st]), prog = setProgress(st);
  const cards = Object.values(e.words).filter((x) => x.col).length;
  const doCraft = (id: string) => { const g = craft(id); if (g) { force((x) => x + 1); say(BY_ID[id]?.es ?? ""); } };
  return (
    <Card list onClose={onClose} title={<div className="flex items-center gap-3"><div className="text-[44px]">📖</div><div className="flex-1"><div className="text-[36px] font-extrabold text-slate-800">Mi álbum</div><Gl en="My album" /></div>
        <div className="rounded-2xl bg-fuchsia-100 px-3 py-1 text-[26px] font-extrabold text-fuchsia-700"><CardBack px={30} /> {cards}</div>
        <div className="rounded-2xl bg-indigo-100 px-3 py-1 text-[26px] font-extrabold text-indigo-700">🪶 {e.ink}</div></div>}>
      <div className="mt-2 flex items-center gap-2">
        <button className={`${B2} !px-4 !py-1`} disabled={st <= 0} onClick={() => setSt(st - 1)}>◀</button>
        <div className="flex-1 text-center"><div className="text-[26px] font-extrabold text-slate-800">{STATIONS[st].es}</div><div className="text-[20px] font-bold text-slate-500">{prog.have}/{prog.total} · {STATIONS[st].band}</div></div>
        <button className={`${B2} !px-4 !py-1`} disabled={st >= route} onClick={() => setSt(st + 1)}>▶</button>
      </div>
      <div className="mt-3 grid grid-cols-5 gap-2 [[data-wide]_&]:grid-cols-10">
        {words.map((w) => {
          const x = e.words[w.id], got = !!x?.col, si = stateIndex(w.id), r = rarityOf(w.id), can = !got && r === "common" && e.ink >= CFG.ink.inkPerCard;
          return got ? (
            <button key={w.id} onClick={() => say(w.es)} className={`flex min-h-[92px] flex-col items-center rounded-xl p-1 shadow ${RAR[r]}`}><Pic e={w.emoji} px={34} /><Fit text={w.es} max={15} min={10} className="w-full text-center font-extrabold" /><div className="text-[14px]">{STATE_ICON[si]}</div></button>
          ) : (
            <button key={w.id} disabled={!can} onClick={() => doCraft(w.id)} aria-label="Carta vacía" className={`flex h-[92px] flex-col items-center justify-center rounded-xl bg-slate-200 text-slate-400 ${can ? "ring-2 ring-indigo-400" : ""}`}><div className="text-[26px] opacity-60">?</div>{can && <div className="text-[13px] font-bold text-indigo-600">🪶 10</div>}</button>
          );
        })}
      </div>
      <div className="mt-2 text-center text-[18px] font-semibold text-slate-500">{e.ink >= CFG.ink.inkPerCard ? "Toca una carta vacía para crearla con tinta." : "Las cartas repetidas se vuelven tinta."}</div>
      <Gl en={e.ink >= CFG.ink.inkPerCard ? "Tap an empty card to craft it with ink." : "Duplicate cards turn into ink."} className="!text-center" />
      <div className="mt-3 text-center"><button className={B1} onClick={onClose}>Volver</button></div>
    </Card>
  );
}

// ---------------------------------------------------------------- league
export function LeaguePanel({ onClose, say }: { onClose: () => void; say: (t: string) => void }) {
  const v = view(), e = E();
  const Row = ({ r, n }: { r: { name: string; pts: number; me: boolean }; n?: number }) => (
    <div className={`flex items-center gap-3 rounded-2xl px-4 py-2 ${r.me ? "bg-amber-200 ring-2 ring-amber-400" : "bg-slate-100"}`}>
      {n != null && <div className="w-8 text-[26px] font-extrabold text-slate-500">{n}</div>}
      <div className="flex-1 text-[26px] font-extrabold text-slate-800">{r.me ? "Tú" : r.name}</div>
      <div className="text-[26px] font-extrabold tabular-nums text-indigo-700">{r.pts}</div>
    </div>
  );
  return (
    <Card>
      <div className="text-center"><div className="text-[44px]">🏆</div><div className="text-[36px] font-extrabold text-slate-800">Liga {v.tier}</div><Gl en={`League ${v.tier}`} className="!text-center" /></div>
      {!e.parent.competition ? (
        <div className="mt-3 text-center text-[24px] font-bold text-slate-600">La liga está apagada.<Gl en="The league is off." className="!text-center" /></div>
      ) : (
        <>
          <div className="mt-3 flex flex-col gap-2">
            {v.podium.map((r, i) => <Row key={r.id} r={r} n={i + 1} />)}
            {v.ahead.length > 0 && <div className="text-center text-[20px] font-bold text-slate-400">· · ·</div>}
            {v.ahead.map((r) => <Row key={r.id} r={r} />)}
            {!v.podium.some((r) => r.me) && <Row r={v.me} n={v.rank ?? undefined} />}
            {v.behind && !v.podium.some((r) => r.id === v.behind!.id) && <Row r={v.behind} />}
          </div>
          {v.rival && (
            <div className="mt-3 rounded-2xl bg-indigo-50 p-3 text-center">
              <div className="text-[20px] font-bold text-indigo-600">Tu rival<Gl en="Your rival" className="!text-center" /></div>
              <div className="text-[30px] font-extrabold text-indigo-900">{v.rival.name}</div>
              <div className="text-[26px] font-extrabold text-indigo-800"><span className="tabular-nums">{v.rival.gap}</span> <span className="text-[20px]">{v.rival.ahead ? "puntos adelante" : "puntos atrás"}</span><Gl en={v.rival.ahead ? "points ahead" : "points behind"} className="!text-center" /></div>
              {v.toPass != null && v.toPass > 0 && <div className="mt-1 text-[22px] font-bold text-emerald-700">Una palabra dorada te pasa. <span className="tabular-nums">{v.toPass}</span> <span className="text-[18px]">puntos</span></div>}
            </div>
          )}
          {v.improve != null && <div className="mt-2 text-center text-[24px] font-extrabold text-emerald-700">📈 Mejoraste <span className="tabular-nums">{v.improve}%</span><Gl en="You improved" className="!text-center" /></div>}
          <div className="mt-1 text-center text-[18px] font-semibold text-slate-500">Los peregrinos fantasma caminan contigo. Nunca hay nadie real.<Gl en="Ghost pilgrims walk with you. They are never real people." className="!text-center" /></div>
          <Titles say={say} />
        </>
      )}
      <div className="mt-3 text-center"><button className={B1} onClick={onClose}>Volver</button></div>
    </Card>
  );
}
function Titles({ say }: { say: (t: string) => void }) {
  const e = E(), [, f] = useState(0), mine = TITLES.filter((t) => e.titles.includes(t.id));
  if (!mine.length) return null;
  return (
    <div className="mt-3 text-center"><div className="text-[20px] font-bold text-slate-500">Mis títulos<Gl en="My titles" className="!text-center" /></div>
      <div className="mt-1 flex flex-wrap justify-center gap-2">{mine.map((t) => (
        <button key={t.id} onClick={() => { say(t.es); setShelf([t.id, ...e.shelf.filter((x) => x !== t.id)]); f((x) => x + 1); }} className={`rounded-full px-3 py-1 text-[20px] font-extrabold shadow ${e.shelf.includes(t.id) ? "bg-amber-200 text-amber-900" : "bg-slate-100 text-slate-700"}`}>🎖️ {t.es}</button>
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
  return (
    <Card dark>
      <div className="text-center text-white"><div className="flex justify-center"><Visitor id={id} px={230} /></div><div className="text-[40px] font-extrabold">{v.es}</div>
        <div className="mt-1 text-[30px] font-bold">{v.line}</div><Gl en={v.en} className="!text-center !text-indigo-200" />
        <div className="mt-4 flex justify-center gap-3"><button className={B1} onClick={onGo}>{v.go}</button><button className={B2} onClick={onClose}>Luego</button></div></div>
    </Card>
  );
}
export function Letter({ onClose }: { onClose: () => void }) {
  const v = view(), e = E();
  return (
    <Card>
      <div className="text-center"><div className="text-[80px]">✉️</div>
        {v.rival && <div className="text-[28px] font-extrabold text-indigo-800">{v.rival.name} <span className="tabular-nums">{v.rival.gap}</span> <span className="text-[20px]">{v.rival.ahead ? "puntos adelante" : "puntos atrás"}</span></div>}
        <div className="mt-2 text-[26px] font-bold text-slate-700">Esta semana: <span className="tabular-nums">{e.weekPts.pts}</span> <span className="text-[20px]">puntos</span></div>
        <div className="mt-1 text-[26px] font-bold text-slate-700">🥾 <span className="tabular-nums">{Math.round(e.milesTotal)}</span> <span className="text-[20px]">millas</span></div>
        <div className="mt-4"><button className={B1} onClick={onClose}>¡Gracias! ▶</button></div></div>
    </Card>
  );
}

// ---------------------------------------------------------------- rest (parent session limit)
export function RestPanel({ onParent, onClose }: { onParent: () => void; onClose: () => void }) {
  return (
    <Card dark>
      <div className="text-center text-white"><div className="text-[96px]">🏕️</div><div className="text-[40px] font-extrabold">Es hora de descansar</div><Gl en="Time to rest" className="!text-center !text-indigo-200" />
        <div className="mt-2 text-[24px] font-semibold">Tu progreso está guardado.</div><Gl en="Your progress is saved." className="!text-center !text-indigo-200" />
        <div className="mt-4 flex justify-center gap-3"><button className={B1} onClick={onClose}>Descansar</button><button className={B2} onClick={onParent}>👪</button></div></div>
    </Card>
  );
}
/** Minutes played today, from the event log (session-end carries seconds). */
export function playedTodayMin(): number {
  const d0 = new Date(); d0.setHours(0, 0, 0, 0);
  let sec = 0; for (const ev of events()) if (ev.k === "session-end" && ev.t >= d0.getTime() && typeof ev.c === "number") sec += ev.c;
  return Math.round(sec / 60);
}
export const limitReached = (): boolean => { const l = E().parent.limitMin; return !!l && playedTodayMin() >= l; };

// ---------------------------------------------------------------- parent panel (PIN-gated)
export function ParentPanel({ onClose }: { onClose: () => void }) {
  const e = E(), [authed, setAuthed] = useState(false), [pin, setPin] = useState(""), [msg, setMsg] = useState(""), [, force] = useState(0), [confirm, setConfirm] = useState(false);
  const has = !!e.parent.pin;
  const key = (d: string) => {
    const p = (pin + d).slice(0, 4); setPin(p); setMsg("");
    if (p.length < 4) return;
    if (!has) { e.parent.pin = p; saveEngage(); setAuthed(true); setPin(""); }
    else if (p === e.parent.pin) { setAuthed(true); setPin(""); }
    else { setMsg("PIN incorrecto"); setPin(""); }
  };
  if (!authed) {
    return (
      <Card>
        <div className="text-center"><div className="text-[56px]">👪</div><div className="text-[34px] font-extrabold text-slate-800">{has ? "Para padres" : "Crea un PIN"}</div>
          <Gl en={has ? "For parents" : "Create a PIN"} className="!text-center" />
          <div className="my-3 text-[44px] font-extrabold tracking-[0.4em] text-slate-700">{"●".repeat(pin.length)}{"○".repeat(4 - pin.length)}</div>
          {msg && <div className="text-[22px] font-bold text-rose-600">{msg}</div>}
          <div className="mx-auto grid w-[260px] grid-cols-3 gap-2">{["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"].map((d, i) => d === "" ? <div key={i} /> : (
            <button key={i} className={`${B2} !px-0 !py-3`} onClick={() => (d === "⌫" ? setPin(pin.slice(0, -1)) : key(d))}>{d}</button>))}</div>
          <div className="mt-3"><button className={B2} onClick={onClose}>Volver</button></div></div>
      </Card>
    );
  }
  const wk = weekKey(), learned = e.weekMastered.week === wk ? e.weekMastered.ids : [];
  let sec = 0; const since = now() - 7 * 864e5; for (const ev of events()) if (ev.k === "session-end" && ev.t >= since && typeof ev.c === "number") sec += ev.c;
  const T = (on: boolean, f: () => void) => <button className={`${btn} ${on ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-600"} !px-5 !py-1`} onClick={() => { f(); saveEngage(); force((x) => x + 1); }}>{on ? "Sí" : "No"}</button>;
  const download = () => {
    flushEngage(); flushEvents();
    const blob = new Blob([JSON.stringify({ engage: E(), events: events(), mastery: JSON.parse(localStorage.getItem("palabra.quest.mastery.v1") ?? "{}") }, null, 1)], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "palabra-datos.json"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  return (
    <Card>
      <div className="text-center"><div className="text-[40px] font-extrabold text-slate-800">👪 Para padres</div><Gl en="For parents" className="!text-center" /></div>
      <div className="mt-3 rounded-2xl bg-slate-50 p-3"><div className="text-[24px] font-extrabold text-slate-800">Esta semana<Gl en="This week" /></div>
        <div className="text-[22px] font-semibold text-slate-700">🕒 <span className="tabular-nums">{Math.round(sec / 60)}</span> min · 🥾 <span className="tabular-nums">{Math.round(e.milesTotal)}</span> · 🎴 <span className="tabular-nums">{Object.values(e.words).filter((x) => x.col).length}</span> · 📅 <span className="tabular-nums">{e.days}</span> · 🔥 <span className="tabular-nums">{e.ws.n}</span></div>
        <div className="mt-1 text-[20px] font-bold text-slate-600">Palabras nuevas que ya conoce<Gl en="New words now known" /></div>
        <div className="mt-1 flex max-h-[150px] flex-wrap gap-1 overflow-y-auto">{learned.length ? learned.map((id) => { const w = BY_ID[id]; return w ? <span data-own key={id} className="rounded-full bg-emerald-100 px-3 py-0.5 text-[20px] font-bold text-emerald-800">{w.es}{S().immersion < 2 ? <span data-en className="ml-1 text-[14px] opacity-70">{w.en}</span> : null}</span> : null; }) : <span className="text-[20px] text-slate-400">—</span>}</div>
        <div className="mt-2 text-[20px] font-bold text-indigo-700">Usen estas palabras hoy en casa.<Gl en="Use these words at home today." /></div></div>
      <div className="mt-3 grid grid-cols-[1fr_auto] items-center gap-2 text-[24px] font-bold text-slate-700">
        <div>Liga y rivales<Gl en="League and rivals" /></div>{T(e.parent.competition, () => { e.parent.competition = !e.parent.competition; })}
        <div>Peregrinos fantasma<Gl en="Ghost pilgrims" /></div>{T(e.parent.ghosts, () => { e.parent.ghosts = !e.parent.ghosts; })}
        <div>Límite diario<Gl en="Daily limit" /></div>
        <button className={`${btn} bg-slate-100 text-slate-700 !px-4 !py-1`} onClick={() => { const o = [null, 20, 30, 45, 60], i = o.indexOf(e.parent.limitMin); e.parent.limitMin = o[(i + 1) % o.length]; saveEngage(); force((x) => x + 1); }}>{e.parent.limitMin ? `${e.parent.limitMin} min` : "—"}</button>
      </div>
      <div className="mt-1 text-[18px] font-semibold text-slate-500">Sin liga, el juego sigue completo. Sin notificaciones, nunca.<Gl en="Without the league the game is still complete. No notifications, ever." /></div>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        <button className={`${B2} !text-[22px]`} onClick={download}>⬇ Datos</button>
        {!confirm ? <button className={`${B2} !text-[22px] !text-rose-700`} onClick={() => setConfirm(true)}>🗑 Borrar todo</button>
          : <button className={`${btn} bg-rose-600 text-white !text-[22px]`} onClick={() => { resetAll(); resetEngage(); location.reload(); }}>¿Seguro? Borrar</button>}
        <button className={B1} onClick={onClose}>Listo</button>
      </div>
    </Card>
  );
}
export { STATES };
