/** @jsxImportSource ~/quest/paint */
import { observeSize } from "./observeSize";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { hasClip, notifyUserGesture, speakSpanish, stopSpeaking } from "~/lib/voice";
import { sfx } from "./engine";
import { GAME_BY_ID } from "./games";
import { howWords } from "./lesson";
import { Art, Pic } from "./PicView";
import { S } from "./store";
import { pictureOf, type Word } from "./words";

/**
 * THE "?" OF ALL 55 GAMES: the game stands still, and what the lesson showed before the first play is shown once more: the same pictures, each one lights up when its word is said,
 * then the whole sentence. Every picture can be touched and is heard again. The sentence has its own whole English: cut into words, "la pala" would be a shovel and "las cartas" letters. Below it how fast the game runs (hare, turtle, snail) and the way back. Nothing here is written that is not said.
 */
const SPEED = [["learn", "🐇"], ["gentle", "🐢"], ["practice", "🐌"]] as const;
export function Help({ id, onDone }: { id: string; onDone: () => void }) {
  const box = useRef<HTMLDivElement>(null), [size, setSize] = useState({ w: 393, h: 750 }), wide = size.w > size.h, def = GAME_BY_ID[id], how = howWords(id), en = S().immersion < 2;
  const [lit, setLit] = useState(-1), [speed, setSpeed] = useState(() => document.body.dataset.palSpeed || "learn"), turn = useRef(0);
  useLayoutEffect(() => { const b = box.current!, f = () => setSize({ w: b.clientWidth, h: b.clientHeight }); f(); return observeSize(b, f); }, []);
  // The page always fits: on a small phone, or with a line more than thought, everything becomes a little smaller together, so the way back is never pushed off the edge. Check: scripts/inspect/help-fits.cjs
  useLayoutEffect(() => {
    const b = box.current!, parts = [...b.children].filter((e): e is HTMLElement => e.tagName === "DIV");
    const fit = () => { b.style.setProperty("--z", "1"); const r = parts.map((e) => e.getBoundingClientRect()), need = wide ? Math.max(...r.map((x) => x.height)) : Math.max(...r.map((x) => x.bottom)) - Math.min(...r.map((x) => x.top)), z = Math.max(0.7, Math.min(1, (b.clientHeight - 22) / need)).toFixed(3); b.style.setProperty("--z", z); };
    fit(); void document.fonts?.ready.then(() => { if (b.isConnected) fit(); }); b.addEventListener("load", fit, true); return () => b.removeEventListener("load", fit, true);
  }, [size.w, size.h, wide]);
  /** Says the words one by one from `k` on, then the sentence. A touch on something else begins there. */
  const tell = (k: number, only = false) => {
    const me = ++turn.current, go = (j: number) => { if (me !== turn.current) return; if (j > how.length) { setLit(-1); return; } setLit(j);
      const t = j < how.length ? how[j].es : def.howto.es, on = () => { if (me === turn.current) window.setTimeout(() => (only ? me === turn.current && setLit(-1) : go(j + 1)), 260); }; if (hasClip(t)) speakSpanish(t, undefined, on); else on(); };
    go(k);
  };
  useEffect(() => {
    const id = window.setTimeout(() => tell(0), 300), keys = (e: KeyboardEvent) => { e.stopImmediatePropagation(); if (e.key === "Escape" || e.key === "Enter") onDone(); }; window.addEventListener("keydown", keys, true);
    return () => { window.clearTimeout(id); turn.current++; stopSpeaking(); window.removeEventListener("keydown", keys, true); };
  }, []);
  const two = !wide && how.length === 4, px = wide ? Math.min(size.h * 0.27, ((size.w * 0.925 - size.h * 0.34 - 230) / how.length - 18) / 1.14) : two ? Math.min(size.w * 0.25, size.h * 0.123) : size.w * 0.23;
  const face = (w: Word): string => w.emoji || pictureOf(w.es);
  return (
    <div ref={box} data-page data-help={id} className={`absolute inset-0 z-[60] flex items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_50%_36%,#2450a8,#0d1450_60%,#070d2b)] ${wide ? "gap-[2.5vw] px-[2.5vw]" : "flex-col gap-[1.4vh] px-[4vw] pt-2"}`} style={{ fontFamily: '"Baloo 2","Nunito","Trebuchet MS",system-ui,sans-serif' }}>
      <style>{"body[data-pal-help] :is(#pal-help,#pal-power,#arcade-controls,#pal-thumbs,#pal-coach){display:none!important} [data-help]>div{zoom:var(--z,1)}"}</style>
      <div className={`flex min-w-0 flex-col items-center ${wide ? "flex-1 gap-[3vh]" : "w-full gap-[1.4vh]"}`}>
        <div className={`flex w-full items-center justify-center ${wide ? "gap-3" : "flex-col gap-1"}`}>
          <span className="shrink-0 leading-none drop-shadow-[0_0_30px_rgba(80,220,255,.6)]"><Art n={`icon-${id}`} px={wide ? size.h * 0.34 : size.h * (two ? 0.09 : 0.15)} e={def.icon} /></span>
          <span className="grid min-w-0 max-w-full gap-2" style={{ gridTemplateColumns: `repeat(${two ? 2 : how.length},minmax(0,1fr))` }}>
            {how.map((w, k) => (
              <button key={w.id} data-how={w.es} className={`flex min-w-0 flex-col items-center rounded-[22px] px-1 pb-1 pt-2 transition-all duration-200 active:scale-95 ${lit === k ? "scale-105 bg-amber-100 ring-4 ring-amber-300" : "bg-white"}`} onClick={() => { notifyUserGesture(); tell(k, true); }}>
                <Pic e={face(w)} px={px} /><span data-own className="max-w-full break-words font-black leading-tight text-slate-900" style={{ fontSize: Math.min(22, (px * 1.9) / Math.max(4, w.es.length)) }}>{w.es}</span>
                {en && <span data-en className="max-w-full break-words font-bold leading-tight text-slate-700" style={{ fontSize: Math.min(14, Math.max(10.5, (px * 1.9) / Math.max(6, w.en.length))) }}>{w.en}</span>}
              </button>))}
          </span>
        </div>
        <button aria-label="Escuchar" data-line className={`flex w-full items-center gap-3 rounded-[24px] border-2 px-3 text-left ${wide ? "py-1.5" : "py-2.5"} ${lit === how.length ? "border-amber-300 bg-[#13246b]" : "border-cyan-100/40 bg-[#0b1747]/80"}`} onClick={() => { notifyUserGesture(); tell(how.length, true); }}>
          <span className="shrink-0 text-[34px] leading-none">🔊</span>
          <span className="min-w-0"><span data-own className={`block font-black leading-[1.15] ${lit === how.length ? "text-amber-200" : "text-white"} ${wide ? "text-[18px]" : "text-[19px]"}`}>{def.howto.es}</span>{en && <span data-en className={`block font-bold leading-[1.15] text-cyan-100/90 ${wide ? "text-[13px]" : "text-[14px]"}`}>{def.howto.en}</span>}</span>
        </button>
      </div>
      <div className={`flex shrink-0 items-center justify-center ${wide ? "flex-col gap-[3vh]" : "gap-3"}`}>
        <div className="text-center text-sm font-bold leading-tight text-white">
          <div data-own>{en ? "Velocidad · All games" : "Velocidad de los juegos"}</div>
          <div className="mt-1 flex gap-2">{SPEED.map(([v, icon]) => (
          <button key={v} aria-label={v === "learn" ? "Normal" : v === "gentle" ? "Lento" : "Muy lento"} aria-pressed={speed === v} data-speed={v} className={`flex h-[62px] w-[62px] items-center justify-center rounded-[20px] text-[38px] leading-none active:scale-95 ${speed === v ? "bg-amber-300 ring-4 ring-amber-100" : "bg-white/20"}`} onClick={() => { sfx("pop"); document.body.dataset.palSpeed = v; setSpeed(v); }}>{icon}</button>))}</div></div>
        <button aria-label="Seguir" className={`flex shrink-0 items-center justify-center rounded-[28px] border-4 border-emerald-100 bg-emerald-500 text-[42px] text-white shadow-[0_0_40px_rgba(16,201,138,.7)] active:scale-95 ${wide ? "h-[92px] w-full" : "h-[84px] w-[104px]"}`} onClick={() => { notifyUserGesture(); onDone(); }}>▶</button>
      </div>
    </div>
  );
}
