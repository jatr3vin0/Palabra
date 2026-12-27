/** @jsxImportSource ~/quest/paint */
import { useEffect, useMemo, useRef, useState } from "react";
import { notifyUserGesture, speakSpanish, stopSpeaking } from "~/lib/voice";
import { Pic } from "../PicView";
import { sfx } from "../engine";
import { picHere, picReady } from "../pictos";
import { rec } from "../store";
import { calendar } from "./recap";
import type { Word } from "../words";

const panel = "border-2 border-cyan-100/60 bg-[#0b1747]/90 text-white shadow-lg";
function shuffle(words: Word[]) {
  const row = words.slice();
  for (let i = row.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [row[i], row[j]] = [row[j], row[i]];
  }
  return row;
}

// No lives, grades or timer here. Every word gets one spoken turn and a
// successful match before the road starts, even if it was already mastered.
export function RoadRecap({ k, boards, size: { w, h }, onDone, onExit }: {
  k: number; boards: Word[][]; size: { w: number; h: number }; onDone(): void; onExit(): void;
}) {
  const [n, setN] = useState(0), [i, setI] = useState(0);
  const [hit, setHit] = useState(false), [miss, setMiss] = useState("");
  const [spoken, setSpoken] = useState(false), [ready, setReady] = useState(false);
  const row = boards[n], word = row[i], cards = useMemo(() => shuffle(row), [row]);
  const total = boards.flat().length, done = boards.slice(0, n).flat().length + i;
  const current = useRef(0), locked = useRef(false), timeout = useRef(0);
  const show = !!miss || hit || !rec(word.id).right;
  const read = () => {
    const token = ++current.current;
    setSpoken(false);
    stopSpeaking();
    // A replay needs its own deadline if iOS interrupts the clip.
    window.clearTimeout(timeout.current);
    const finish = () => { if (token === current.current) setSpoken(true); };
    timeout.current = window.setTimeout(finish, 5200);
    speakSpanish(word.es, undefined, finish);
  };
  useEffect(() => {
    let tries = 0;
    const poll = window.setInterval(() => {
      if (row.every(c => picReady(c.emoji)) || ++tries >= 60) {
        window.clearInterval(poll);
        setReady(true);
      }
    }, 50);
    return () => window.clearInterval(poll);
  }, [row]);
  useEffect(() => {
    if (!ready) return;
    const play = () => { if (!document.hidden) read(); };
    play();
    document.addEventListener("visibilitychange", play);
    return () => {
      current.current++;
      window.clearTimeout(timeout.current);
      document.removeEventListener("visibilitychange", play);
      stopSpeaking();
    };
  }, [word, ready]);
  useEffect(() => {
    if (!hit || !spoken) return;
    const id = window.setTimeout(() => {
      if (done + 1 === total) { onDone(); return; }
      locked.current = false;
      setMiss(""); setHit(false); setSpoken(false);
      if (i + 1 < row.length) setI(i + 1);
      else { setReady(false); setI(0); setN(n + 1); }
    }, 350);
    return () => window.clearTimeout(id);
  }, [hit, spoken, i, n, row, done, total, onDone]);
  const pick = (card: Word) => {
    if (locked.current || !ready) return;
    notifyUserGesture();
    if (card.id !== word.id) { setMiss(card.id); read(); return; }
    locked.current = true;
    setHit(true); sfx("good");
  };
  const wide = w > h, cols = wide ? cards.length : Math.min(cards.length, 2);
  const edge = Math.floor(Math.min(184, (w - 40) / cols - 12, wide ? (h - 78) * .54 : (h - 125) * .31));
  const art = row.every(c => c.emoji && picHere(c.emoji));
  const base = (window as { __HERO_BASE?: string }).__HERO_BASE ?? "/hero/";
  return (
    <div data-meet="recap" data-now={ready ? word.es : ""} data-total={total}
      className="absolute inset-0 z-50 flex flex-col items-center justify-center overflow-hidden bg-cover bg-center"
      style={{ backgroundImage: `linear-gradient(#07123b8c,#07123bd9),url("${base}bg/r${String(k).padStart(2, "0")}.webp")`, paddingTop: wide ? 50 : 65, gap: wide ? 12 : 24 }}>
      <button aria-label="Salir" className={`absolute left-3 top-3 h-11 w-11 rounded-2xl text-2xl ${panel}`} onClick={onExit}>✕</button>
      <div className={`absolute top-3 flex h-11 items-center gap-3 rounded-full px-4 font-black ${panel}`}>
        <div className="h-2.5 overflow-hidden rounded-full bg-white/25" style={{ width: Math.min(145, w * .26) }}>
          <div className="h-full rounded-full bg-amber-300 transition-all" style={{ width: (done + Number(hit)) / total * 100 + "%" }} />
        </div>
        {done + Number(hit)} / {total}
      </div>
      <button data-replay disabled={!ready || hit} onClick={() => { notifyUserGesture(); read(); }}
        className={`flex items-center justify-center gap-3 rounded-[26px] px-4 py-2 active:scale-95 ${panel}`} style={{ width: Math.min(w - 28, 480) }}>
        <svg width="34" height="34" viewBox="0 0 32 32" fill="#67e8f9" className="shrink-0">
          <path d="M3 11h6l8-7v24l-8-7H3z" /><path d="M21 10q6 6 0 12M25 6q10 10 0 20" stroke="#67e8f9" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        </svg>
        <span className="min-w-0 flex-1 text-center font-black leading-tight">
          <span data-own className="block text-amber-200" style={{ fontSize: Math.min(wide ? 31 : 36, (w - 134) * 1.65 / word.es.length) }}>{word.es}</span>
          <span className="block text-cyan-100" style={{ fontSize: wide ? 16 : 19 }}>{word.en.split(/[;(]/)[0].trim()}</span>
        </span>
        {show && art && <Pic e={word.emoji} px={wide ? 52 : 61} />}
      </button>
      <div className="grid place-items-center gap-3" style={{ gridTemplateColumns: `repeat(${cols},${edge}px)` }}>
        {cards.map(card => {
          const target = card.id === word.id, found = row.indexOf(card) < i || (hit && target);
          const tint = found ? "border-emerald-300 bg-emerald-100" : miss && target ? "border-yellow-300 bg-amber-50 ring-4 ring-yellow-300" : miss === card.id ? "border-rose-300 bg-rose-100" : "border-amber-100 bg-white";
          return <button key={card.id} data-match={card.es} disabled={!ready || found || hit} onClick={() => pick(card)}
            className={`relative flex flex-col items-center justify-center rounded-[22px] border-[3px] shadow-xl transition-transform active:scale-95 ${tint}`}
            style={{ width: edge, height: edge, opacity: ready ? 1 : .5 }}>
            {!art && calendar(card) && <span aria-hidden className="absolute inset-x-0 top-0 h-[20%] rounded-t-[18px] bg-red-500" />}
            {art && <Pic e={card.emoji} px={Math.floor(edge * (found ? .63 : .82))} />}
            {(!art || found) && <span data-own className="font-black leading-tight text-slate-900" style={{ fontSize: Math.min(art ? 19 : 26, (edge - 10) * 1.6 / card.es.length) }}>{card.es}</span>}
            {found && <span className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 font-black text-white">✓</span>}
          </button>;
        })}
      </div>
    </div>
  );
}
