/** @jsxImportSource ~/quest/paint */
/**
 * PALABRA ON THE HOME SCREEN, step by step, for somebody who has never done it (owner, 30 Dec 2026). Only the released site has a manifest (scripts/pwa), so nothing of this shows in the private link.
 *  - Safari erases what a page has stored when it is not opened for seven days of use; the app on the home screen is safe from that. So on an iPhone this page comes BEFORE the game, at every start in the
 *    browser (at most once in twenty hours), until he plays from the icon. On Android nothing is erased: there it comes once. Afterwards the button "Instalar" (title, settings) opens it.
 *  - An iPhone gives the app on the home screen its OWN memory: before there is anything to lose is the best moment. Whoever has played in the browser already is told to take a copy along first.
 *  - The steps are those of HIS phone: Apple moved "Compartir" twice (Safari 26: behind •••, Safari 27: behind ≡). Android and computers that offer it themselves: one button does it.
 * Check: scripts/inspect/home-steps.cjs (every kind of phone, every step, both ways, every line with its recording)
 */
import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { stopSpeaking } from "~/lib/voice";
import { fingerAt, HomePhone, type Scene } from "./HomePhone";
import { observeSize } from "./observeSize";
import { direct, players } from "./players";
import { say } from "./Told";
import { uiEn } from "./ui-en";

type Ask = Event & { prompt: () => Promise<unknown>; userChoice?: Promise<{ outcome: string }> };
let ask: Ask | null = null; const heard = new Set<() => void>();
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ask = e as Ask; heard.forEach((f) => f()); });
  window.addEventListener("appinstalled", () => { ask = null; heard.forEach((f) => f()); });
}
/** What he holds in his hand. s27/s26/s18 = Safari of that age, top = "Compartir" stands above (iPad, Chrome on an iPhone), other = an iPhone browser that cannot do it, droid/samsung = by hand, ask = one button. */
export type Way = "s27" | "s26" | "s18" | "top" | "other" | "droid" | "samsung" | "ask";
const APPLE = new Set<string>(["s27", "s26", "s18", "top", "other"]);
export function homeWay(): "" | Way {
  if (typeof window === "undefined") return ""; const w = window as unknown as { __home?: Way | "ios" }; if (w.__home) return w.__home === "ios" ? "s27" : w.__home; // the inspector
  if (!document.querySelector("link[rel=manifest]") || (navigator as unknown as { standalone?: boolean }).standalone || ["standalone", "fullscreen"].some((m) => matchMedia(`(display-mode: ${m})`).matches)) return "";
  const ua = navigator.userAgent;
  if (/iPhone|iPod/.test(ua)) {
    if (/CriOS/.test(ua)) return "top"; const v = Number(/Version\/(\d+)/.exec(ua)?.[1] ?? 0);
    if (!v || !/Safari\//.test(ua) || /FxiOS|EdgiOS|OPT\/|GSA\/|DuckDuckGo|FBA[NV]|Instagram|Line\//.test(ua)) return "other";
    return v >= 27 ? "s27" : v === 26 ? "s26" : "s18";
  }
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "top";
  if (ask) return "ask"; if (!/Android/.test(ua) || /; wv\)|FBA[NV]|Instagram/.test(ua)) return ""; // (a page inside another app cannot do it)
  return /SamsungBrowser/.test(ua) ? "samsung" : "droid";
}
type Step = { es: string; note?: string; see: Scene };
const WHY: Step = { es: "Pon Palabra en tu pantalla de inicio.", note: "Así juegas sin internet y tu progreso no se pierde.", see: "icon" };
const LAST: Step = { es: "Abre Palabra desde ahí.", see: "home" }, COPY: Step = { es: "Primero guarda una copia: Ajustes, Padres, Copias.", see: "copy" };
const APPLE_ADD: Step[] = [{ es: "Toca Agregar a inicio.", note: "Si no lo ves, baja un poco.", see: "sheet" }, { es: "Toca Agregar.", see: "add" }, LAST], hidden = (see: Scene): Step[] => [{ es: "Toca este botón.", note: "Si ya ves Compartir, tócalo.", see }, { es: "Toca Compartir.", see: "menu" }, ...APPLE_ADD];
const byHand = (see: Scene): Step[] => [{ es: "Toca este botón.", see }, { es: "Toca Agregar a la pantalla principal.", note: "A veces dice Instalar.", see: "list" }, { es: "Toca Instalar.", see: "dialog" }, LAST];
const STEPS: Record<Way, Step[]> = {
  s27: hidden("bar27"), s26: hidden("bar26"), s18: [{ es: "Toca Compartir.", see: "share18" }, ...APPLE_ADD], top: [{ es: "Toca Compartir.", see: "shareTop" }, ...APPLE_ADD], other: [{ es: "Abre esta página en Safari.", see: "safari" }],
  droid: byHand("bar"), samsung: byHand("barLow"), ask: [LAST]
};
/** Somebody has played in this browser already: the app on an iPhone will not find it by itself. */
const played = (): boolean => { try { return players().some((p) => p.route > 0 || p.stage > 0); } catch { return false; } };
const stepsOf = (way: Way): Step[] => {
  const old = APPLE.has(way) && way !== "other" && played(), list = [WHY, ...(old ? [COPY] : []), ...STEPS[way]];
  return old ? list.map((s) => (s === LAST ? { ...LAST, note: "Luego abre tu copia: Ajustes, Padres, Copias." } : s)) : list;
};

const SEEN = "familia.home", AGAIN = 20 * 3600e3;
/** Does the page come before the game now? Never in a test that did not ask for it. */
export function homeFirst(): boolean {
  const way = homeWay(); if (!way || direct() || (navigator.webdriver && !(window as unknown as { __home?: string }).__home)) return false;
  let at = 0; try { at = Number(localStorage.getItem(SEEN)) || 0; } catch { /* */ }
  return APPLE.has(way) ? Math.abs(Date.now() - at) > AGAIN : /Android/.test(navigator.userAgent) && !at;
}
const later = (): void => { try { localStorage.setItem(SEEN, String(Date.now())); } catch { /* the phone is full: it asks again next time */ } };

const round = "[@media(max-height:345px)]:h-[46px] [@media(max-height:345px)]:w-[46px] grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full bg-white text-[24px] font-black text-slate-800 shadow-[0_4px_0_rgba(0,0,0,.3)] active:translate-y-[2px]";
const BIG = "min-h-[66px] whitespace-nowrap rounded-[26px] bg-emerald-500 px-[clamp(20px,7vw,38px)] text-[27px] font-black leading-tight shadow-[0_6px_0_#065f46] active:translate-y-[3px] [@media(max-height:345px)]:min-h-[50px] [@media(max-height:345px)]:text-[21px]";
/** Spanish, and its English always: this is about the phone, not a word to learn. */
const Two = ({ t, en = "" }: { t: string; /** its size */ en?: string }) => <><span data-own className="block">{t}</span><span data-own data-en="always" className={`block font-bold text-cyan-100 ${en}`}>{uiEn(t)}</span></>;

/** `first`: before the game (its small way on is "Ahora no"); otherwise opened with "Instalar". */
export function HomeSteps({ first, onDone }: { first?: boolean; onDone: () => void }) {
  const [way, setWay] = useState(() => homeWay() || "droid"), [at, go] = useState(0), steps = useState(() => stepsOf(way))[0], list = way === "ask" ? stepsOf("ask") : steps, step = list[Math.min(at, list.length - 1)];
  useEffect(() => { const f = () => { if (at === 0 && ask) setWay("ask"); }; heard.add(f); f(); return () => { heard.delete(f); }; }, [at]);
  const speak = (s: Step) => say(s.es, s.note ? () => { if (now.current === s) say(s.note!); } : undefined), now = useRef<Step | null>(null);
  useEffect(() => { now.current = step; const t = window.setTimeout(() => speak(step), 250); return () => { window.clearTimeout(t); now.current = null; }; }, [step.es]);
  const leave = () => { now.current = null; stopSpeaking(); later(); onDone(); };
  const install = () => {
    const a = ask; if (!a) { if ((window as unknown as { __home?: string }).__home) go(1); return; } ask = null;
    void Promise.resolve(a.prompt()).then((r) => a.userChoice ?? (r as { outcome: string })).then((r) => { if (r?.outcome === "accepted") go(1); else leave(); }).catch(leave);
  };
  const last = at >= list.length - 1, finger = fingerAt(step.see);
  return (
    <div data-page data-home-steps={way} data-step={at} data-of={list.length} className="pointer-events-auto fixed inset-0 z-[1350] flex touch-none select-none flex-col overflow-hidden bg-[#0b1747] text-white" style={{ fontFamily: '"Baloo 2","Nunito","Trebuchet MS",system-ui,sans-serif' }}>
      <style>{"@keyframes hp-tap{0%,60%,100%{transform:translate(0,0)}30%{transform:translate(14%,16%)}}@keyframes hp-ring{0%,60%,100%{opacity:1}30%{opacity:.35}}.hp-hand{animation:hp-tap 1.3s ease-in-out infinite}.hp-ring{animation:hp-ring 1.3s ease-in-out infinite}@media (prefers-reduced-motion:reduce){.hp-hand,.hp-ring{animation:none}}"}</style>
      <img alt="" src={`${(window as unknown as { __HERO_BASE?: string }).__HERO_BASE || "/hero/"}bg/ter-meadow.webp`} className="absolute inset-0 h-full w-full object-cover opacity-80" />
      <div className="absolute inset-0 bg-linear-to-b from-[#0b1747]/85 via-[#0b1747]/60 to-[#0b1747]/90" />
      {/* upright: head, picture, words, buttons · sideways: the picture takes the whole height on the left, everything else stands beside it */}
      <div className="relative mx-auto grid min-h-0 w-full max-w-[1100px] flex-1 grid-rows-[auto_minmax(0,1fr)_auto_auto] gap-y-2 [@media(max-height:345px)]:gap-y-1 pb-[max(12px,env(safe-area-inset-bottom))] pl-[max(14px,env(safe-area-inset-left))] pr-[max(14px,env(safe-area-inset-right))] pt-[max(10px,env(safe-area-inset-top))] landscape:grid-cols-[minmax(0,40fr)_minmax(0,60fr)] landscape:grid-rows-[auto_minmax(0,1fr)_auto] landscape:gap-x-5">
        <div className="flex items-center gap-3 landscape:col-start-2">
          {at > 0 || !first ? <button aria-label="Volver" data-close className={round} onClick={() => (at > 0 ? go(at - 1) : leave())}>{at > 0 ? "◀" : "✕"}</button> : <span className="h-[52px] w-[52px]" />}
          <div className="flex min-w-0 flex-1 items-center justify-center gap-[7px]" aria-hidden>{list.length > 2 && list.map((x, i) => <span key={x.es} className={`h-[12px] rounded-full ${i === at ? "w-[30px] bg-amber-300" : i < at ? "w-[12px] bg-emerald-400" : "w-[12px] bg-white/35"}`} />)}</div>
          <button aria-label="Escucha" data-hear className={round} onClick={() => speak(step)}>🔊</button>
        </div>
        <Square><Picture step={step} finger={finger} /></Square>
        <button data-say className="min-h-[46px] min-w-0 self-center text-center landscape:col-start-2" onClick={() => speak(step)}>
          <span className={`block text-[clamp(24px,7vmin,38px)] font-black leading-tight drop-shadow-[0_3px_4px_rgba(0,0,0,.6)] [@media(max-height:345px)]:text-[clamp(20px,7.4vh,26px)]`}><Two t={step.es} en={`text-[clamp(17px,4.4vmin,24px)] [@media(max-height:345px)]:text-[14px]`} /></span>
          {step.note && <span data-note className={`mt-2 block rounded-[20px] bg-white/15 px-4 py-2 text-[clamp(18px,4.8vmin,26px)] font-extrabold leading-tight [@media(max-height:345px)]:mt-[2px] [@media(max-height:345px)]:px-2 [@media(max-height:345px)]:py-[2px] [@media(max-height:345px)]:text-[clamp(15px,5.2vh,20px)]`}><Two t={step.note} en={`text-[clamp(15px,3.8vmin,20px)] [@media(max-height:345px)]:text-[14px]`} /></span>}
        </button>
        <div className="flex items-center justify-center gap-4 pt-1 landscape:col-start-2">
          {first && <button data-later className={`min-h-[56px] shrink-0 whitespace-nowrap rounded-[22px] bg-white/15 px-[clamp(12px,4vw,20px)] text-[19px] font-extrabold leading-tight active:translate-y-[2px] [@media(max-height:345px)]:min-h-[46px]`} onClick={leave}><Two t="Ahora no" en="text-[15px]" /></button>}
          {way === "ask" && at === 0 ? <button data-home-go className={BIG} onClick={install}><Two t="Instalar" en="text-[16px]" /></button>
            : !last ? <button data-next className={BIG} onClick={() => go(at + 1)}><Two t="Siguiente" en="text-[16px]" /></button>
            : !first && <button data-next className={BIG} onClick={leave}><Two t="Listo" en="text-[16px]" /></button>}
        </div>
      </div>
    </div>
  );
}
/** The biggest square the page has room for. 1em inside is a hundredth of its side (measured, because the units of a container exist since iOS 16 only). */
function Square({ children }: { children: ReactNode }) {
  const room = useRef<HTMLDivElement>(null), [side, setSide] = useState(0);
  useLayoutEffect(() => { const e = room.current!, fit = () => setSide(Math.min(e.clientWidth, e.clientHeight, 460)); fit(); return observeSize(e, fit); }, []);
  return <div ref={room} className="relative min-h-0 w-full landscape:col-start-1 landscape:row-span-3 landscape:row-start-1"><div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ width: side, height: side, fontSize: side / 100 }}>{children}</div></div>;
}
function Picture({ step, finger }: { step: Step; finger: [number, number] | null }) {
  if (step.see === "copy") return <span data-scene="copy" className="absolute inset-x-0 top-1/2 flex -translate-y-1/2 items-center justify-center gap-[2%] rounded-[28px] bg-[#eef6ff] py-[9%] leading-none text-slate-700">{["⚙️", "👪", "🧳"].map((e, i) => <Fragment key={e}>{i > 0 && <span className="font-black" style={{ fontSize: "7em" }}>▶</span>}<span style={{ fontSize: "19em" }}>{e}</span></Fragment>)}</span>;
  return <><HomePhone see={step.see} name={step.es} />{finger && <span aria-hidden data-finger className="hp-hand pointer-events-none absolute leading-none" style={{ left: `${finger[0]}%`, top: `${finger[1]}%`, fontSize: "15em" }}>👆</span>}</>;
}

const btn = "pointer-events-auto min-h-[88px] rounded-2xl px-6 py-3 text-[26px] font-extrabold shadow-[0_5px_0_rgba(0,0,0,.22)] active:translate-y-[3px] transition";
export function HomeButton({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState(false), [, re] = useState(0);
  useEffect(() => { const f = () => re((n) => n + 1); heard.add(f); return () => { heard.delete(f); }; }, []);
  if (!open && !homeWay()) return null;
  return (<>
    <button data-home className={`${btn} !text-[24px] bg-white/95 text-slate-700 ${className}`} onClick={() => setOpen(true)}>📱 Instalar</button>
    {open && createPortal(<HomeSteps onDone={() => setOpen(false)} />, document.body)}
  </>);
}
