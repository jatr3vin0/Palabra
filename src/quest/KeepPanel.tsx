/** @jsxImportSource ~/quest/paint */
/** The parents' page for the copies of the progress (keep.ts): go back to one of the last days, save a file for another phone, open such a file. */
import { useEffect, useRef, useState } from "react";
import { settled } from "./box";
import { Card } from "./Card";
import { Pic } from "./PicView";
import { T } from "./spoken";
import { say } from "./Told";
import { pictureOf } from "./words";
import { copies, copyNow, giveFile, readFile, useCopy as goBack, type CopyInfo } from "./keep";
import { flushMastery, commit } from "./store";
import { flushEngage, flushEvents } from "./engage/state";

const btn = "pointer-events-auto min-h-[88px] min-w-[88px] rounded-2xl px-6 py-3 text-[24px] font-extrabold shadow-[0_5px_0_rgba(0,0,0,.22)] active:translate-y-[3px] transition";
const B1 = `${btn} bg-emerald-500 text-white`, B2 = `${btn} bg-white text-slate-700`;
const two = (n: number) => String(n).padStart(2, "0");
function What({ c }: { c: CopyInfo }) {
  const d = new Date(c.at);
  return <div data-own data-former={c.former} className={`${c.former !== undefined ? "gap-x-2 text-[21px] opacity-70" : "gap-x-4 text-[24px]"} flex flex-1 flex-wrap items-center font-bold tabular-nums text-slate-700`}>{c.former !== undefined && (c.former && pictureOf(c.former) ? <Pic e={pictureOf(c.former)} px={40} /> : <span>👤</span>)}<span>📅 {two(d.getDate())}/{two(d.getMonth() + 1)} {two(d.getHours())}:{two(d.getMinutes())}</span><span>🎓 {c.words}</span><span>🗺️ {c.route}</span><span>🪙 {c.coins}</span></div>;
}
export function KeepPanel({ onClose }: { onClose: () => void }) {
  const [list, setList] = useState<CopyInfo[]>([]), [ask, setAsk] = useState<{ info: CopyInfo; go: () => Promise<boolean> } | null>(null), [msg, setMsg] = useState(""), file = useRef<HTMLInputElement>(null);
  const tell = (es: string) => { setMsg(es); say(es); };
  useEffect(() => { let on = true; commit(); flushMastery(); flushEngage(); flushEvents(); void copyNow().then(copies).then((l) => { if (on) setList(l); }); return () => { on = false; }; }, []);
  // Five fit. The copies of a child who had this place before carry his animal and never fill the page.
  const own = list.filter((c) => c.former === undefined), before = list.filter((c) => c.former !== undefined).slice(0, Math.max(2, 5 - own.length)), shown = [...own.slice(0, 5 - before.length), ...before];
  if (ask) {
    return (
      <Card>
        <div className="text-center text-[34px] font-extrabold text-slate-800">¿Volver a esta copia?</div>
        <div className="mt-3 rounded-2xl bg-slate-50 p-3"><What c={ask.info} /></div>
        <div className="mt-3 text-[22px] font-bold text-slate-600">Lo de ahora también se guarda.</div>
        <div className="mt-4 flex justify-center gap-4">
          <button className={B1} data-keep="yes" onClick={() => { void ask.go().then((ok) => { if (ok) void settled().then(() => window.location.reload()); else { setAsk(null); tell(T.noRoom); } }); }}>Sí</button>
          <button className={B2} onClick={() => setAsk(null)}>No</button>
        </div>
      </Card>
    );
  }
  return (
    <Card>
      <div className="text-center text-[36px] font-extrabold text-slate-800">🧳 Copias del progreso</div>
      <div className="mt-1 text-center text-[22px] font-bold text-slate-600">El juego guarda una copia cada día.</div>
      <div className="mt-3 space-y-2">
        {shown.map((c) => (
          <div key={c.id} data-copy className="flex items-center gap-3 rounded-2xl bg-slate-50 px-4 py-1"><What c={c} /><button aria-label="¿Volver a esta copia?" className={`${btn} !min-w-[88px] !px-3 bg-white text-slate-700 !text-[30px]`} onClick={() => { setMsg(""); setAsk({ info: c, go: () => goBack(c.id) }); say("¿Volver a esta copia?"); }}>⏪</button></div>
        ))}
      </div>
      {msg && <div data-msg className="mt-2 text-center text-[24px] font-extrabold text-emerald-700">{msg}</div>}
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        <button data-keep="give" className={B2} onClick={() => { void giveFile().then((r) => { if (r) tell("Copia guardada."); }); }}>📦 Guardar copia</button>
        <button data-keep="open" className={B2} onClick={() => file.current?.click()}>📬 Abrir copia</button>
        <button className={B1} onClick={onClose}>Listo</button>
      </div>
      <input ref={file} type="file" accept=".json,application/json" className="hidden" onChange={(e) => {
        const f = e.target.files?.[0]; e.target.value = ""; if (!f) return;
        void readFile(f).then((r) => { if (!r) { tell("Ese archivo no es de Palabra."); return; } setMsg(""); setAsk({ info: r.info, go: r.use }); say("¿Volver a esta copia?"); });
      }} />
    </Card>
  );
}
