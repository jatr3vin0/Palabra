/** @jsxImportSource ~/quest/paint */
import { useLayoutEffect, useState, type ReactNode } from "react";
import { hasClip, speakSpanish, stopSpeaking, voicePhase } from "~/lib/voice";
import { artSrc } from "./art";
import { cssUrl } from "./pictos";
import { help, pieces } from "./gloss";
import { Art } from "./PicView";
import { say } from "./Told";

const tell = (line: string, how?: string): void => { speakSpanish(line, undefined, how && hasClip(how) ? () => say(how) : undefined); };
/** The picture, caption and its replay stay together while the tray underneath changes. */
export function JourneyPanel({ page, scene, line, how, emblem, tools, onClose, children, action }: {
  page: string; scene: string; line: string; /** what the page is for: said after its name at every tap on it, and by itself as long as its words are new */ how?: string; emblem: ReactNode; tools?: ReactNode;
  onClose: () => void; children: ReactNode; action?: ReactNode;
}) {
  useLayoutEffect(() => {
    const fresh = !!how && hasClip(how) && pieces(how).some((p) => help(p) === 2);
    const id = window.setTimeout(() => tell(line, fresh ? how : undefined), 120);
    return () => { window.clearTimeout(id); stopSpeaking(); };
  }, [line, how]);
  return (
    <div data-page data-journey={page} className="pointer-events-auto absolute inset-0 z-30 flex flex-col overflow-hidden bg-sky-900 bg-cover bg-center px-6 pb-6 pt-4 font-black text-white"
      style={{ backgroundImage: `linear-gradient(#041333a8,transparent 40%,#041333cf),${cssUrl(artSrc(scene).replace("/art/", "/bg/"))}` }}>
      <header className="flex shrink-0 items-center gap-4">
        <button data-close aria-label="Volver" className="h-[90px] w-[90px] shrink-0 rounded-full bg-indigo-950/85 text-[44px] shadow-lg active:scale-90" onClick={onClose}>✕</button>
        <button data-line={line} className="flex min-h-[90px] items-center justify-center gap-4 rounded-full bg-indigo-950/85 px-5 text-[36px] active:scale-95" onClick={() => tell(line, how)}>
          {emblem}{line.replace(/\.$/, "")}<Art n="e-sound" px={44} />
        </button>
        {tools}
      </header>
      <div className="mt-4 min-h-0 flex-1">{children}</div>
      {action && <div className="flex shrink-0 justify-center pt-5 pb-1">{action}</div>}
    </div>
  );
}

export function PlayPicture({ image, onGo }: { image: ReactNode; onGo: () => void }) {
  const [waiting, wait] = useState(false);
  useLayoutEffect(() => {
    if (!waiting) return;
    const until = performance.now() + 4000;
    const id = window.setInterval(() => {
      if (voicePhase() !== "idle" && performance.now() < until) return;
      window.clearInterval(id);
      onGo();
    }, 55);
    return () => window.clearInterval(id);
  }, [waiting]);
  return <button aria-label="¡Jugar!" className="pal-next flex min-h-[108px] min-w-[284px] items-center justify-center gap-8 rounded-full border-[5px] border-amber-100 bg-emerald-600 px-10 text-[58px] leading-none text-white shadow-[0_9px_0_#064e3b] active:scale-95" disabled={waiting} onClick={()=>voicePhase()==="idle" ? onGo() : wait(true)}>
    {image}<span className={waiting ? "animate-pulse" : ""}>▶</span>
  </button>;
}

export function Meter({ value, total }: { value: number; total: number }) {
  const percent = total > 0 ? Math.min(100, Math.max(0, value * 100 / total)) : 0;
  return <div role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={total} className="h-[26px] w-full overflow-hidden rounded-full bg-slate-950/60 ring-2 ring-white/40">
    <div className="h-full origin-left rounded-full bg-gradient-to-b from-yellow-100 via-amber-300 to-amber-500" style={{ width: percent + "%", animation: "pal-fill .75s ease-out both" }} />
  </div>;
}
