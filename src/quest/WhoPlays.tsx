/** @jsxImportSource ~/quest/paint */
/**
 * "¿QUIÉN JUEGA?" Several players on one phone (players.ts). One touch on one's own pilgrim, no reading, no typing.
 * It comes by itself at the start when more than one plays here, after a longer pause, and from the map and the settings.
 * Real pixels, not the board's: upright two by two, sideways all in one row, never scrolling.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { stopSpeaking } from "~/lib/voice";
import { observeSize } from "./observeSize";
import { settled } from "./box";
import { pilgrimLook } from "./draw";
import { checkHeroSheets, paintHero, POSES, warmHero } from "./hero";
import { Art, Pic } from "./PicView";
import { become, freeSigns, MOST, newPlayer, players, who, type Player } from "./players";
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

function Pilgrim({ p, wave }: { p: Player; wave: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, g = c.getContext("2d")!, L = pilgrimLook(p.gender, p.skin, p.stage as 0 | 1 | 2, p.gear), look = { who: L.art!.who, skin: L.skin, stage: p.stage, gear: L.tiers ?? {} };
    warmHero(look as never); let raf = 0, n = 0, last = 0;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw); if (now - last < 60) return; last = now; if (++n === 5) { checkHeroSheets(); warmHero(look as never); }
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.fillStyle = "rgba(5,19,43,.3)"; g.beginPath(); g.ellipse(150, 366, 82, 14, 0, 0, 7); g.fill();
      g.translate(150, 366); g.scale(2.12, 2.12); paintHero(g, wave ? POSES.wave : POSES.idle, look as never, now / 1000 + p.id);
    };
    raf = requestAnimationFrame(draw); return () => cancelAnimationFrame(raf);
  }, [p, wave]);
  return <canvas ref={ref} width={300} height={384} className="block h-full min-h-0 w-full object-contain object-bottom" />;
}
const card = "relative flex min-h-0 min-w-0 flex-col items-center overflow-hidden rounded-[26px] border-4 p-2 shadow-[0_6px_0_rgba(4,12,40,.55)] transition active:translate-y-[3px] active:scale-[.98]";
const round = "grid h-[52px] w-[52px] shrink-0 place-items-center rounded-full bg-white text-[24px] font-black text-slate-800 shadow-[0_4px_0_rgba(0,0,0,.3)] active:translate-y-[2px]";
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);

export function PlayersPage({ onGo, onClose, start = false }: { /** this player from now on */ onGo: (id: number) => void; onClose?: () => void; /** before the game itself is there */ start?: boolean }) {
  const [all] = useState(players), [picking, pick] = useState(false), busy = useRef(false), free = freeSigns(), me = who();
  const pending = useRef<(() => void) | null>(null), prompt = useRef(0);
  // A voice callback can run even when interrupted. Revoke it before
  // stopping speech, including when the parent closes this page.
  const cancel = () => { window.clearTimeout(prompt.current); pending.current?.(); busy.current = false; };
  useLayoutEffect(() => {
    prompt.current = window.setTimeout(() => say(T.whoPlays), start ? 350 : 60);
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
  return (
    <div data-page data-players={picking ? "new" : "who"} className="pointer-events-auto fixed inset-0 z-[1300] flex touch-none select-none flex-col overflow-hidden bg-[#0b1747] font-sans text-white" style={{ fontFamily: '"Baloo 2","Nunito","Trebuchet MS",system-ui,sans-serif' }}>
      <img alt="" src={`${(window as unknown as { __HERO_BASE?: string }).__HERO_BASE || "/hero/"}bg/ter-meadow.webp`} className="absolute inset-0 h-full w-full object-cover opacity-80" />
      <div className="absolute inset-0 bg-gradient-to-b from-[#0b1747]/85 via-[#0b1747]/25 to-[#0b1747]/75" />
      <div className="relative mx-auto flex w-full max-w-[1100px] shrink-0 items-center gap-3 px-4 pb-1 pt-[max(12px,env(safe-area-inset-top))]">
        {picking || onClose ? <button aria-label="Volver" data-close className={round} onClick={() => { cancel(); stopSpeaking(); if (picking) { pick(false); say(T.whoPlays); } else onClose?.(); }}>{picking ? "◀" : "✕"}</button> : <span className="w-[52px]" />}
        <button className="min-w-0 flex-1 text-center text-[clamp(24px,7vmin,44px)] font-black leading-tight drop-shadow-[0_3px_4px_rgba(0,0,0,.6)]" onClick={() => { if (!busy.current) say(picking ? T.newPlayer : T.whoPlays); }}>{picking ? T.newPlayer : T.whoPlays}</button>
        <span className="w-[52px]" />
      </div>
      {picking ? (
        <div className="relative mx-auto grid min-h-0 w-full max-w-[1100px] flex-1 grid-cols-2 gap-3 p-4 pb-[max(20px,env(safe-area-inset-bottom))] landscape:grid-cols-4" style={{ gridAutoRows: "minmax(0,1fr)" }}>
          {free.map((a) => (
            <button key={a} data-animal={a} className={`${card} justify-center gap-1 border-white bg-sky-50/95 text-indigo-950`} onClick={() => { if (busy.current) return; const id = newPlayer(a); if (id) go(id, a); }}>
              <Animal sign={a} />
              <span className="shrink-0 text-[clamp(18px,5vmin,30px)] font-extrabold leading-tight">{cap(a)}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="relative mx-auto grid min-h-0 w-full max-w-[1100px] flex-1 grid-cols-2 gap-3 p-4 pb-[max(20px,env(safe-area-inset-bottom))] content-center landscape:grid-flow-col landscape:auto-cols-fr landscape:grid-cols-none" style={{ gridAutoRows: innerWidth > innerHeight ? "minmax(0,1fr)" : `minmax(0,${all.length > 1 ? "1fr" : "54%"})` }}>
          {all.map((p) => (
            <button key={p.id} data-player={p.id} aria-pressed={!start && p.id === me} className={`${card} ${!start && p.id === me ? "border-amber-300 bg-[#1d3a86]/95 ring-4 ring-amber-200" : "border-white/85 bg-[#1b3277]/90"}`} onClick={() => go(p.id, p.sign)}>
              <span className="min-h-0 w-full flex-1"><Pilgrim p={p} wave={!start && p.id === me} /></span>
              <span className="mt-1 flex w-full shrink-0 flex-wrap items-center justify-center gap-x-1 rounded-2xl bg-sky-50 px-0.5 py-1 text-indigo-950"><Pic e={pictureOf(p.sign)} px={48} /><span data-sign className="whitespace-nowrap text-[clamp(18px,5vmin,28px)] font-extrabold leading-tight">{cap(p.sign)}</span></span>
              {p.route > 0 && <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-[#081939]/85 px-2 py-0.5 text-[17px] font-extrabold tabular-nums"><Art n={`st${p.route + 1}`} px={26} />{p.route + 1}</span>}
            </button>
          ))}
          {all.length < MOST && free.length > 0 && (
            <button data-player="new" className={`${card} justify-center gap-2 border-dashed border-white/80 bg-[#081939]/70`} onClick={() => { if (busy.current) return; cancel(); pick(true); say(T.newPlayer); }}>
              <span className="grid h-[84px] w-[84px] place-items-center rounded-full bg-emerald-500 text-[60px] font-black leading-none shadow-[0_5px_0_#065f46]">+</span>
              <span className="text-[clamp(18px,5vmin,28px)] font-extrabold leading-tight">{T.newPlayer}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
/** From inside the running game: the other player's own game is loaded. */
export function playAs(id: number): void { if (become(id, true)) void settled().then(() => window.location.reload()); }
