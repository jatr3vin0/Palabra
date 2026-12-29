/**
 * NEVER A DARK PAGE. Three pages that stand before or in place of the game; plain letters and pictures only, because they must work when the player's own data cannot be read:
 *  - `Waiting`: the phone is still looking for his progress (the big store of some iPhones answers late).
 *  - `Stuck`: his progress is in the phone, but the phone does not give it out. Try again, or play on without it: at the next start the richer game comes back (keep.ts).
 *  - `Safe`: something broke while a page was being drawn. Try again; behind the parents' question the copies of the last days.
 * Check: scripts/inspect/test-4/storage.cjs, damaged.cjs
 */
import { Component, useEffect, useState, type ReactNode } from "react";
import { ParentPanel } from "./EngageUI";

const page = "fixed inset-0 z-[1400] flex flex-col items-center justify-center gap-6 bg-[radial-gradient(circle_at_50%_36%,#2450a8,#0d1450_60%,#070d2b)] p-6 text-center text-white landscape:gap-3";
const font = { fontFamily: '"Baloo 2","Nunito","Trebuchet MS",system-ui,sans-serif' };
const Sign = ({ busy }: { busy?: boolean }) => (
  <span className="relative grid h-[132px] w-[132px] shrink-0 place-items-center landscape:h-[104px] landscape:w-[104px]">
    {busy && <span aria-hidden className="absolute inset-0 animate-spin rounded-full border-[7px] border-white/20 border-t-amber-300" />}
    <img alt="" src="/icons/icon-192.png" className="h-[68%] w-[68%] rounded-[24%] shadow-xl" />
  </span>
);
const Line = ({ es, en }: { es: string; en: string }) => <div className="max-w-[520px]"><div className="text-[24px] font-extrabold leading-tight">{es}</div><div className="mt-1 text-[16px] font-bold leading-tight text-cyan-200">{en}</div></div>;
const Go = ({ id, es, en, icon, small, go }: { id: string; es: string; en: string; icon: string; small?: boolean; go: () => void }) => (
  <button data-wait={id} onClick={go} className={`flex min-h-[72px] items-center gap-3 rounded-[26px] px-6 font-extrabold shadow-[0_6px_0_rgba(4,12,40,.55)] transition active:translate-y-[3px] ${small ? "bg-white/15 text-[20px]" : "bg-emerald-500 text-[26px]"}`}>
    <span aria-hidden className="text-[34px] leading-none">{icon}</span><span className="flex flex-col items-start leading-tight"><span>{es}</span><span className="text-[14px] font-bold opacity-80">{en}</span></span>
  </button>
);
/** Nothing at first: normally it is over before the eye has seen it. */
export function Waiting({ leave }: { /** the way out while the pictures of a lesson are still coming */ leave?: () => void }) {
  const [show, on] = useState(false); useEffect(() => { const t = window.setTimeout(() => on(true), 500); return () => window.clearTimeout(t); }, []);
  return <div data-page data-waiting={show ? 1 : 0} className={page} style={font}>{show && <Sign busy />}
    {show && leave && <button aria-label="Salir" onClick={leave} className="absolute left-2 top-[26px] flex h-[56px] w-[56px] items-center justify-center rounded-2xl border-2 border-cyan-100/70 bg-[#0b1747]/65 text-[24px] font-black text-white">✕</button>}</div>;
}
export function Stuck({ go }: { go: () => void }) {
  return (
    <div data-page data-stuck className={page} style={font}>
      <Sign /><Line es="Tu progreso está guardado, pero el teléfono todavía no responde." en="Your progress is saved, but the phone does not answer yet." />
      <div className="flex flex-wrap items-center justify-center gap-4"><Go id="again" es="Otra vez" en="Try again" icon="↻" go={() => window.location.reload()} /><Go id="play" small es="Jugar" en="Play" icon="▸" go={go} /></div>
    </div>
  );
}
export class Safe extends Component<{ children: ReactNode; /** the page inside the page of help */ last?: boolean }, { broke: boolean; parents: boolean }> {
  state = { broke: false, parents: false };
  static getDerivedStateFromError() { return { broke: true }; }
  componentDidCatch(e: unknown) { console.error("page:", e); }
  render() {
    if (!this.state.broke) return this.props.children;
    if (this.state.parents) return <Safe last><Parents onClose={() => this.setState({ parents: false })} /></Safe>;
    return (
      <div data-page data-broke className={page} style={font}>
        <Sign /><Line es="Algo ha fallado. Tu progreso está guardado." en="Something went wrong. Your progress is saved." />
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Go id="again" es="Otra vez" en="Try again" icon="↻" go={() => window.location.reload()} />
          {!this.props.last && <Go id="parents" small es="Para padres" en="For parents" icon="🧳" go={() => this.setState({ parents: true })} />}
        </div>
      </div>
    );
  }
}
/** The parents' page needs its board of 720 × 1000. */
function Parents({ onClose }: { onClose: () => void }) {
  const wide = innerWidth > innerHeight, w = wide ? Math.round(720 * innerWidth / innerHeight) : 720, h = wide ? 720 : 1000, scale = Math.min(innerWidth / w, innerHeight / h);
  return <div className={page} style={font}><div style={{ width: w * scale, height: h * scale }}><div data-wide={wide || undefined} className="pal-shell relative text-left" style={{ width: w, height: h, transform: `scale(${scale})`, transformOrigin: "0 0" }}><ParentPanel onClose={onClose} /></div></div></div>;
}
