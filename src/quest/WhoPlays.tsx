/** @jsxImportSource ~/quest/paint */
/**
 * "¿QUIÉN JUEGA?" Several players on one phone (players.ts). One round face each: his animal, his name below it (owner, 30 Dec 2026, after the start page of a piano game).
 *  - It comes at EVERY start, after a longer pause when more than one plays here, and from the map and the settings. One touch on the own face, no reading needed: the animal says its name.
 *  - A new phone, and "+": first the name ("¿Cómo te llamas?"), then the animal, then the pilgrim. Whoever played before there were names is asked once.
 *  - "Editar" (another name, another animal) lies behind the parents' PIN. Erasing stays in the parents' page.
 * Names are written by people, so no recording can say them; everything else on these pages can be heard. Real pixels, not the board's: never scrolling, upright and sideways.
 * Check: scripts/inspect/names.cjs, players.cjs
 */
import { type FormEvent, useLayoutEffect, useRef, useState } from "react";
import { stopSpeaking } from "~/lib/voice";
import { observeSize } from "./observeSize";
import { settled } from "./box";
import { useGate } from "./gate";
import { Art, Pic } from "./PicView";
import { become, cleanName, direct, freeSigns, MOST, NAME_MAX, nameOf, namedOnce, newPlayer, phonePin, players, setName, setSign, signOf, who, type Player } from "./players";
import { sound } from "./sound";
import { T } from "./spoken";
import { say } from "./Told";
import { pictureOf } from "./words";

function Animal({ sign }: { sign: string }) {
  const slot = useRef<HTMLSpanElement>(null), [px, setPx] = useState(44);
  useLayoutEffect(() => {
    const el = slot.current!;
    const fit = () => setPx(Math.min(el.clientWidth, el.clientHeight, 132));
    fit();
    return observeSize(el, fit);
  }, []);
  return <span ref={slot} className="grid min-h-0 w-full flex-1 place-items-center"><Pic e={pictureOf(sign)} px={px} /></span>;
}

/** The colour behind each animal: the same everywhere, so that he finds his face from afar. */
const DISC: Record<string, string> = { león: "#f9a826", gato: "#7c5cff", perro: "#22b8a6", paloma: "#3b82f6", pez: "#0891b2", caballo: "#65a30d", conejo: "#ec6fa8", oveja: "#ef5a4c" };
const round = "grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full bg-white text-[24px] font-black text-slate-800 shadow-[0_4px_0_rgba(0,0,0,.3)] active:translate-y-[2px]";
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);

/** A round face that takes all the room its place in the grid has. */
function Disc({ children, color, ring, chip, up }: { children: React.ReactNode; color: string; /** close to what stands above it, not to the name below */ up?: boolean; ring?: boolean; chip?: React.ReactNode }) {
  const slot = useRef<HTMLSpanElement>(null), [px, setPx] = useState(96);
  useLayoutEffect(() => {
    const el = slot.current!, fit = () => setPx(Math.max(56, Math.min(el.clientWidth, el.clientHeight, 230)));
    fit(); return observeSize(el, fit);
  }, []);
  return <span ref={slot} className="grid min-h-0 w-full flex-1 justify-items-center pt-1" style={{ alignItems: up ? "start" : "end" }}><span data-disc className={`relative flex flex-col items-center justify-center rounded-full border-4 p-[8%] shadow-[0_6px_0_rgba(4,12,40,.45)] ${ring ? "border-amber-300 ring-4 ring-amber-200" : "border-white"}`} style={{ width: px - 12, height: px - 12, background: color }}>{children}{chip}</span></span>;
}
/** The whole name, however long: it gets smaller, never cut off. */
const Name = ({ p }: { p: Player }) => { const t = p.name || cap(p.sign); return <span className="block w-full shrink-0 pt-1 [container-type:inline-size]"><span {...(p.name ? { "data-own": true } : { "data-sign": true })} className="block w-full overflow-hidden whitespace-nowrap text-center text-[clamp(14px,4.4vmin,26px)] font-extrabold leading-tight drop-shadow-[0_2px_3px_rgba(0,0,0,.7)]" style={{ /* before iOS 16 the size in the class is taken */ fontSize: `min(clamp(18px,5.4vmin,32px), ${Math.round(100 / (Math.max(5, [...t].length) * 0.6))}cqw)` }}>{t}</span></span>; };

/** The keys for grown-ups in front of "Editar". */
function Gate({ onOpen }: { onOpen: () => void }) {
  const g = useGate(phonePin(), onOpen);
  return (
    <div data-gate className="relative mx-auto flex min-h-0 w-full max-w-[760px] flex-1 flex-col items-center justify-center gap-3 p-4 landscape:flex-row landscape:gap-10">
      <div className="text-center">
        {g.step === "new" && <div className="text-[clamp(22px,6vmin,34px)] font-black">Crea un PIN</div>}
        {g.step === "sum" && <div data-sum className="text-[clamp(26px,8vmin,44px)] font-black tabular-nums text-amber-200">{g.q.a} × {g.q.b} =</div>}
        <div className="text-[clamp(26px,8vmin,44px)] font-black tracking-[0.4em]">{g.step === "sum" ? g.pin.padEnd(g.long, "_") : "●".repeat(g.pin.length) + "○".repeat(4 - g.pin.length)}</div>
        {g.msg && <div role="alert" className="text-[20px] font-bold text-rose-200">{g.msg}</div>}
        {g.left > 0 && <div data-pin-wait className="text-[24px] font-black tabular-nums">⏳ {g.left}</div>}
      </div>
      <div className="grid grid-cols-3 gap-2">{["1", "2", "3", "4", "5", "6", "7", "8", "9", g.step === "pin" ? "?" : "", "0", "⌫"].map((d, i) => d === "" ? <div key={i} /> : (
        <button key={i} data-key={d} className="grid h-[clamp(48px,13vmin,72px)] w-[clamp(64px,20vmin,100px)] place-items-center rounded-2xl bg-white text-[26px] font-black text-slate-800 shadow-[0_4px_0_rgba(0,0,0,.3)] active:translate-y-[2px]" onClick={() => g.press(d)}>{d}</button>))}</div>
    </div>
  );
}

/** "¿Cómo te llamas?" The line to write in stands at the very top, so that the keyboard never covers it. */
function NamePage({ first, sign, onDone }: { first: string; sign?: string; onDone: (name: string) => void }) {
  const line = useRef<HTMLInputElement>(null), [name, write] = useState(first), asked = useRef(false), [nudge, push] = useState(0);
  const done = (e?: FormEvent) => {
    e?.preventDefault(); const n = cleanName(name);
    if (!n && !asked.current) { asked.current = true; push((x) => x + 1); say(T.yourName); line.current?.focus(); return; } // the first time it only asks again; whoever does not want to write goes on with the second touch
    line.current?.blur(); sound("sparkle", { vol: 0.6 }); onDone(n);
  };
  return (
    <form onSubmit={done} className="relative mx-auto flex min-h-0 w-full max-w-[760px] flex-1 flex-col gap-4 pl-[max(16px,env(safe-area-inset-left))] pr-[max(16px,env(safe-area-inset-right))] pb-4 pt-3">
      <div key={nudge} className={`flex shrink-0 items-stretch gap-3 ${nudge ? "[animation:palabra-pop_.45s_ease-out]" : ""}`}>
        <input ref={line} data-name type="text" value={name} maxLength={NAME_MAX * 2} aria-label={T.yourName} autoComplete="off" autoCorrect="off" autoCapitalize="words" spellCheck={false} enterKeyHint="done"
          onChange={(e) => write([...e.target.value.replace(/^\s+/, "").replace(/\s+/g, " ")].slice(0, NAME_MAX).join(""))}
          className="min-w-0 flex-1 select-text rounded-[24px] border-4 border-amber-300 bg-white px-4 text-center text-[clamp(26px,8vmin,40px)] font-black text-indigo-950 outline-none focus:ring-4 focus:ring-amber-200" style={{ touchAction: "manipulation", WebkitUserSelect: "text", height: "clamp(58px,17vmin,72px)" }} />
        <button type="submit" data-name-done aria-label="Listo" className={`grid w-[84px] shrink-0 place-items-center rounded-[24px] text-[34px] font-black text-white shadow-[0_5px_0_#065f46] active:translate-y-[2px] ${cleanName(name) ? "bg-emerald-500 ring-4 ring-white" : "bg-emerald-700"}`}>▶</button>
      </div>
      <button type="button" aria-label={T.yourName} className="mx-auto flex min-h-0 w-full max-w-[340px] flex-1 flex-col items-center" onClick={() => { say(T.yourName); line.current?.focus(); }}>
        <Disc up color={sign ? DISC[sign] : "#22b8a6"}>{sign ? <Animal sign={sign} /> : <Animal sign="nombre" />}</Disc>
      </button>
    </form>
  );
}

type Page = "who" | "name" | "animal" | "gate" | "edit";
export function PlayersPage({ onGo, onClose, start = false }: { /** this player from now on */ onGo: (id: number) => void; onClose?: () => void; /** before the game itself is there */ start?: boolean }) {
  const [all, reread] = useState(players), me = who(), busy = useRef(false), nobody = !all.length;
  /** `whose`: 0 = a new player, else the one whose name or animal is being changed */
  const [page, turn] = useState<Page>(nobody ? "name" : "who"), [whose, setWhose] = useState(0), [name, setNameNow] = useState(() => (nobody ? nameOf(me) : "")), free = freeSigns();
  const pending = useRef<(() => void) | null>(null), prompt = useRef(0), editing = useRef(false);
  // A voice callback can run even when interrupted. Revoke it before
  // stopping speech, including when the parent closes this page.
  const cancel = () => { window.clearTimeout(prompt.current); pending.current?.(); busy.current = false; };
  useLayoutEffect(() => {
    prompt.current = window.setTimeout(() => say(nobody ? T.yourName : T.whoPlays), start ? 350 : 60);
    return cancel;
  }, [start]);
  /** The animal says its name, then the game opens (at once if there is no sound). */
  const go = (id: number, sign: string) => {
    if (busy.current) return; busy.current = true; sound("sparkle", { vol: 0.6 });
    window.clearTimeout(prompt.current);
    const on = () => { if (pending.current === revoke) { revoke(); onGo(id); } };
    const timer = window.setTimeout(on, 1100);
    const revoke = () => { pending.current = null; window.clearTimeout(timer); };
    pending.current = revoke;
    say(sign, on);
  };
  const TITLE = { who: T.whoPlays, name: T.yourName, animal: T.yourAnimal, gate: "Para padres", edit: T.edit };
  const open = (p: Page, id = 0) => { cancel(); setWhose(id); turn(p); if (p !== "gate") say(TITLE[p]); };
  const back = () => {
    cancel(); stopSpeaking(); // in this order: ending the voice ends the waiting, and he would become the player he has just turned away from
    if (page === "animal" && !whose && !direct()) open("name"); else if (editing.current && (page === "name" || page === "animal")) { reread(players()); open("edit"); }
    else if (page !== "who") { editing.current = false; open("who"); } else onClose?.();
  };
  const canGoBack = page === "who" ? !!onClose : !(nobody && page === "name");
  const named = (n: string) => {
    if (!whose) { setNameNow(n); open("animal"); return; }
    setName(whose, n); reread(players());
    if (editing.current) open("animal", whose); else go(whose, signOf(whose));
  };
  const chosen = (a: string) => {
    if (busy.current) return;
    if (whose) { setSign(whose, a); reread(players()); sound("sparkle", { vol: 0.6 }); open("edit"); return; }
    const id = direct() ? newPlayer(a) : newPlayer(a, name, nobody); if (id) go(id, a);
  };
  const touch = (p: Player) => {
    if (page === "edit") { setNameNow(p.name); open("name", p.id); return; }
    if (!namedOnce(p.id) && !direct()) { if (!busy.current) { setNameNow(""); open("name", p.id); } return; } // he played here before there were names: asked once
    go(p.id, p.sign);
  };
  const mine = whose ? all.find((p) => p.id === whose)?.sign : undefined, animals = mine ? [mine, ...free.filter((a) => a !== mine)] : free;
  const cells = all.length + (page === "who" && all.length < MOST && free.length ? 1 : 0);
  return (
    <div data-page data-players={page === "who" ? "who" : page === "animal" ? "new" : page} className="pointer-events-auto fixed inset-0 z-[1300] flex touch-none select-none flex-col overflow-hidden bg-[#0b1747] font-sans text-white" style={{ fontFamily: '"Baloo 2","Nunito","Trebuchet MS",system-ui,sans-serif' }}>
      <img alt="" src={`${(window as unknown as { __HERO_BASE?: string }).__HERO_BASE || "/hero/"}bg/ter-meadow.webp`} className="absolute inset-0 h-full w-full object-cover opacity-80" />
      <div className="absolute inset-0 bg-linear-to-b from-[#0b1747]/85 via-[#0b1747]/55 to-[#0b1747]/85" />
      <div className="relative mx-auto flex w-full max-w-[1100px] shrink-0 items-center gap-3 pb-1 pl-[max(16px,env(safe-area-inset-left))] pr-[max(16px,env(safe-area-inset-right))] pt-[max(12px,env(safe-area-inset-top))]">
        {canGoBack ? <button aria-label="Volver" data-close className={round} onClick={back}>{page === "who" ? "✕" : "◀"}</button> : page === "who" && <span className="w-[52px]" />}
        <button className="min-w-0 flex-1 text-center text-[clamp(21px,6.6vmin,44px)] font-black leading-tight drop-shadow-[0_3px_4px_rgba(0,0,0,.6)]" onClick={() => { if (!busy.current) say(TITLE[page]); }}>{TITLE[page]}</button>
        {page === "who" && !direct() ? <button data-edit aria-label={T.edit} className={round} onClick={() => { if (!busy.current) open("gate"); }}><Pic e={pictureOf("lápiz")} px={36} /></button> : canGoBack && <span className="w-[52px]" />}
      </div>
      {page === "gate" ? <Gate onOpen={() => { editing.current = true; open("edit"); }} />
        : page === "name" ? <NamePage key={whose} first={name} sign={whose ? signOf(whose) : undefined} onDone={named} />
        : page === "animal" ? (
        <div className="relative mx-auto grid min-h-0 w-full max-w-[1100px] flex-1 grid-cols-2 gap-x-3 gap-y-2 pl-[max(16px,env(safe-area-inset-left))] pr-[max(16px,env(safe-area-inset-right))] pb-[max(20px,env(safe-area-inset-bottom))] pt-3 landscape:grid-cols-4" style={{ gridAutoRows: "minmax(0,1fr)" }}>
          {animals.map((a) => (
            <button key={a} data-animal={a} className="flex min-h-0 min-w-0 flex-col items-center transition active:scale-[.97]" onClick={() => chosen(a)}>
              <Disc color={DISC[a]} ring={a === mine}><Animal sign={a} /></Disc>
              <span className="shrink-0 pt-1 text-[clamp(18px,5vmin,30px)] font-extrabold leading-tight drop-shadow-[0_2px_3px_rgba(0,0,0,.7)]">{cap(a)}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="relative mx-auto grid min-h-0 w-full max-w-[1200px] flex-1 content-center gap-x-3 gap-y-2 pl-[max(16px,env(safe-area-inset-left))] pr-[max(16px,env(safe-area-inset-right))] pb-[max(20px,env(safe-area-inset-bottom))] pt-3 auto-rows-[minmax(0,var(--row))] grid-cols-[repeat(var(--up),minmax(0,1fr))] landscape:auto-rows-[minmax(0,var(--wrow))] landscape:grid-cols-[repeat(var(--wide),minmax(0,1fr))]" style={{ "--up": cells > 1 ? 2 : 1, "--row": cells > 4 ? "1fr" : "min(44%,290px)", "--wide": cells, "--wrow": cells > 4 ? "min(76%,260px)" : "min(84%,300px)" } as React.CSSProperties}>
          {all.map((p) => (
            <button key={p.id} data-player={p.id} data-animal-of={p.sign} aria-pressed={!start && p.id === me} className="flex min-h-0 min-w-0 flex-col items-center transition active:scale-[.97]" onClick={() => touch(p)}>
              <Disc color={DISC[p.sign] ?? "#3b82f6"} ring={!start && p.id === me} chip={page === "edit" ? <span className="absolute -right-1 -top-1 grid h-[44px] w-[44px] place-items-center rounded-full border-2 border-white bg-sky-50"><Pic e={pictureOf("lápiz")} px={30} /></span>
                : p.route > 0 && <span className="absolute -bottom-3 flex items-center gap-1 rounded-full border-2 border-white bg-[#081939] px-2 py-0.5 text-[17px] font-extrabold tabular-nums"><Art n={`st${p.route + 1}`} px={24} />{p.route + 1}</span>}><Animal sign={p.sign} /></Disc>
              <span className={p.route > 0 && page === "who" ? "block w-full pt-2" : "block w-full"}><Name p={p} /></span>
            </button>
          ))}
          {cells > all.length && (
            <button data-player="new" className="flex min-h-0 min-w-0 flex-col items-center transition active:scale-[.97]" onClick={() => { if (busy.current) return; setNameNow(""); open(direct() ? "animal" : "name"); }}>
              <Disc color="#10b981"><span className="text-[clamp(56px,20vmin,110px)] font-black leading-none">+</span></Disc>
              <span className="shrink-0 pt-1 text-center text-[clamp(18px,5vmin,28px)] font-extrabold leading-tight drop-shadow-[0_2px_3px_rgba(0,0,0,.7)]">{T.newPlayer}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
/** From inside the running game: the other player's own game is loaded. */
export function playAs(id: number): void { if (become(id, true)) void settled().then(() => window.location.reload()); }
