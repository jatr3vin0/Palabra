/** @jsxImportSource ~/quest/paint */
/**
 * Palabra on the home screen. Only the released site has a manifest (scripts/pwa), so nothing of this shows in the private link or the tests.
 * Android and computers: one button does it. iPhone: no website may do it by itself, so three pictures show how. An iPhone also gives the app on the home screen
 * its OWN memory: that is why it is offered on the title, before there is anything to lose (later: Padres → Copias carries the progress over).
 */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Card } from "./Card";
import { say } from "./Told";

type Ask = Event & { prompt: () => Promise<unknown> };
let ask: Ask | null = null; const heard = new Set<() => void>();
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); ask = e as Ask; heard.forEach((f) => f()); });
  window.addEventListener("appinstalled", () => { ask = null; heard.forEach((f) => f()); });
}
/** "" = nothing to offer (it is on the home screen already, or this browser cannot). */
export function homeWay(): "" | "ask" | "ios" {
  if (typeof window === "undefined") return ""; const w = window as unknown as { __home?: "ask" | "ios" }; if (w.__home) return w.__home; // the inspector
  if (!document.querySelector("link[rel=manifest]") || (navigator as unknown as { standalone?: boolean }).standalone || ["standalone", "fullscreen"].some((m) => matchMedia(`(display-mode: ${m})`).matches)) return "";
  if (ask) return "ask"; return /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1) ? "ios" : "";
}
const btn = "pointer-events-auto min-h-[88px] rounded-2xl px-6 py-3 text-[26px] font-extrabold shadow-[0_5px_0_rgba(0,0,0,.22)] active:translate-y-[3px] transition";
const Share = () => <svg viewBox="0 0 48 48" className="h-[64px] w-[64px]" fill="none" stroke="#0a7aff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="M16 19h-4v23h24V19h-4M24 30V6M16 13l8-8 8 8" /></svg>;
const Plus = () => <svg viewBox="0 0 48 48" className="h-[64px] w-[64px]" fill="none" stroke="#1f2937" strokeWidth="3.4" strokeLinecap="round"><rect x="7" y="7" width="34" height="34" rx="8" /><path d="M24 16v16M16 24h16" /></svg>;
const Us = ({ px = 72 }: { px?: number }) => <img src="/icons/icon-192.png" alt="" style={{ width: px, height: px }} className="shrink-0 rounded-[22%] shadow" />;

export function HomeButton({ className = "" }: { className?: string }) {
  const [open, setOpen] = useState(false), [, re] = useState(0), at = useRef<HTMLButtonElement>(null);
  useEffect(() => { const f = () => re((n) => n + 1); heard.add(f); return () => { heard.delete(f); }; }, []);
  const way = homeWay(); if (!way) return null;
  const line = "Pon Palabra en tu pantalla de inicio.";
  return (<>
    <button ref={at} data-home className={`${btn} !text-[24px] bg-white/95 text-slate-700 ${className}`} onClick={() => { setOpen(true); say(line); }}>📱 Instalar</button>
    {open && createPortal( // over the whole glass, not only over the column the button stands in
      <Card>
        <div className="flex items-center justify-center gap-4"><Us px={96} /><div className="text-left text-[30px] font-extrabold leading-tight text-slate-800">{line}</div></div>
        <div className="mt-2 text-center text-[22px] font-bold text-slate-600">Así juegas sin internet y tu progreso no se pierde.</div>
        {way === "ios" && <div className="mt-4 grid grid-cols-3 gap-3 text-center text-[22px] font-extrabold leading-tight text-slate-700">
          {([["Toca Compartir.", <Share key="s" />], ["Toca Agregar a inicio.", <Plus key="p" />], ["Abre Palabra desde ahí.", <Us key="u" />]] as const).map(([t, pic]) => (
            <button key={t} className="pointer-events-auto flex min-h-[170px] flex-col items-center justify-start gap-2 rounded-2xl bg-slate-50 p-3 active:scale-95" onClick={() => say(t)}>{pic}<span>{t}</span></button>
          ))}
        </div>}
        <div className="mt-5 flex justify-center gap-4">
          {way === "ask" && <button data-home-go className={`${btn} bg-emerald-500 text-white`} onClick={() => { const a = ask; ask = null; setOpen(false); void a?.prompt(); }}>📱 Instalar</button>}
          <button className={`${btn} ${way === "ask" ? "bg-white text-slate-700" : "bg-emerald-500 text-white"}`} onClick={() => setOpen(false)}>{way === "ask" ? "Después" : "Listo"}</button>
        </div>
      </Card>, at.current?.closest(".pal-title,.pal-veil")?.parentElement ?? document.body)}
  </>);
}
