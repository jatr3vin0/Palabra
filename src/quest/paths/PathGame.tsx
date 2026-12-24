import { useEffect, useRef, useState } from "react";
import { DH, DW, type Dir, type Engine, type Result, type Scene } from "../engine";
import { STATIONS } from "../stations";
import { notifyUserGesture, stopSpeaking } from "~/lib/voice";
import { linkPath, loadPaths, type Link } from "./link";
import type { PathRun, PathState } from "./road.gen.mjs";

/** Keyboard, gamepad and on-screen buttons already meet in the engine: this empty scene hands them to the path every frame. */
class PadScene implements Scene {
  constructor(private e: Engine, private run: PathRun) {}
  update(): void {
    const { input } = this.run, h = (d: Dir) => this.e.held(d);
    input.setLeft(h("left")); input.setRight(h("right")); input.setJump(h("up") || this.e.keys.has(" ") || this.pulse > 0); input.setDown(h("down") || this.e.keys.has("Enter"));
    if (this.pulse > 0) this.pulse--;
  }
  private pulse = 0;
  act(): void { if (!this.e.keys.has(" ") && !this.e.keys.has("Enter")) this.pulse = 8; }
  draw(): void {}
}

export function PathGame({ k, eng, scale, onDone, onExit, onFail }: { k: number; eng: React.RefObject<Engine | null>; scale: number; onDone: (r: Result) => void; onExit: () => void; onFail: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null), run = useRef<PathRun | null>(null), size = useRef(scale);
  const [st, setSt] = useState<PathState | null>(null);
  const [paused, setPaused] = useState(false);
  const cb = useRef({ onDone, onExit, onFail });
  cb.current = { onDone, onExit, onFail };
  size.current = scale;
  const fit = () => {
    const c = cv.current;
    if (!c) return;
    const q = size.current * Math.min(2, window.devicePixelRatio || 1), w = Math.round(DW * q), h = Math.round(DH * q);
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    run.current?.setScale(size.current);
  };
  useEffect(fit, [scale]);
  useEffect(() => {
    let dead = false, timer = 0, end = 0, link: Link | null = null;
    const slow = window.setTimeout(() => { if (!run.current && !dead) { dead = true; cb.current.onFail(); } }, 25000);
    loadPaths().then((m) => {
      if (dead || !cv.current || !eng.current) return;
      const l = (link = linkPath(k, m.pathWords(k), () => cb.current.onExit()));
      const g = m.createRoadGame(cv.current, l.config, (r) => {
        setSt(g.state());
        end = window.setTimeout(() => { if (!dead) cb.current.onDone(l.result(r)); }, r.win ? 900 : 700); // let the last sound and picture land
      });
      run.current = g;
      fit();
      eng.current.setScene(new PadScene(eng.current, g));
      g.start();
      if (document.hidden) { g.pause(); setPaused(true); }
      const poll = () => setSt((o) => { const n = g.state(); return o && (Object.keys(n) as (keyof PathState)[]).every((x) => o[x] === n[x]) ? o : n; });
      poll();
      timer = window.setInterval(poll, 120);
      (window as unknown as { __path: unknown }).__path = { run: g, link };
    }).catch((e) => { console.error("path", e); if (!dead) { dead = true; cb.current.onFail(); } });
    const hide = () => { if (document.hidden && run.current) { run.current.pause(); stopSpeaking(); setPaused(true); } };
    document.addEventListener("visibilitychange", hide);
    return () => {
      dead = true;
      window.clearTimeout(slow); window.clearTimeout(end); window.clearInterval(timer);
      document.removeEventListener("visibilitychange", hide);
      run.current?.destroy(); run.current = null;
      eng.current?.dpadHeld.clear();
    };
  }, [k]);
  const from = STATIONS[k], to = STATIONS[Math.min(k + 1, STATIONS.length - 1)];
  const press = (d: Dir) => { notifyUserGesture(); eng.current?.dpadHeld.add(d); }, release = (d: Dir) => { eng.current?.dpadHeld.delete(d); };
  const pad = (d: Dir, label: string, name: string, look: string) => (
    <button aria-label={name} className={`pointer-events-auto flex h-[112px] w-[112px] select-none flex-col items-center justify-center rounded-[34px] border-2 font-black leading-none backdrop-blur-[2px] transition active:scale-95 ${look}`}
      onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); press(d); }} onPointerUp={() => release(d)} onPointerCancel={() => release(d)} onLostPointerCapture={() => release(d)}>{label}</button>
  );
  const glass = "border-cyan-200/70 bg-[#0b1747]/60 text-[50px] text-white shadow-[0_0_22px_rgba(80,220,255,.35)]";
  const share = (n: number) => `${(n / Math.max(1, st?.tasks ?? 1)) * 100}%`;
  return (
    <div className="pointer-events-auto absolute inset-0 overflow-hidden bg-gradient-to-b from-[#0a1240] to-[#050820]">
      <canvas ref={cv} style={{ width: DW, height: DH, display: "block", touchAction: "none" }} className="absolute inset-0" />
      <div className="absolute left-3 right-3 top-3 flex items-center gap-3">
        <button aria-label="Salir" className="pointer-events-auto h-[54px] w-[54px] rounded-2xl border-2 border-cyan-200/60 bg-[#0b1747]/70 text-[28px] font-black text-white active:scale-95" onClick={onExit}>✕</button>
        <div className="flex text-[27px]">{st && Array.from({ length: Math.max(st.maxLives, st.lives) }).map((_, i) => <span key={i} className={i < st.lives ? "drop-shadow-[0_0_8px_rgba(255,80,120,.8)]" : "opacity-25 grayscale"}>❤️</span>)}</div>
        <div className="flex-1" />
        <div className="rounded-full border-2 border-amber-200/60 bg-[#0b1747]/70 px-4 py-1 text-[26px] font-extrabold tabular-nums text-amber-200">🪙 {st?.coins ?? 0}</div>
      </div>
      {/* the stretch as a line of light: from one stop to the next, a diamond for every portal */}
      <div className="pointer-events-none absolute left-4 right-4 top-[74px] flex h-[34px] items-center gap-3">
        <span className="text-[28px] leading-none">{from.icon}</span>
        <div className="relative h-[12px] flex-1 rounded-full bg-white/15">
          <div className="h-full rounded-full bg-gradient-to-r from-cyan-300 to-amber-300 shadow-[0_0_14px_rgba(90,230,255,.9)] transition-all duration-500" style={{ width: share(st?.task ?? 0) }} />
          {st?.portals.map((n) => <div key={n} className={`absolute top-1/2 h-[24px] w-[24px] -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[5px] border-2 ${st.task >= n && !st.portal || st.task > n ? "border-white bg-amber-300 shadow-[0_0_14px_rgba(255,200,80,.95)]" : "border-cyan-200/80 bg-[#0a1240]"}`} style={{ left: share(n) }} />)}
        </div>
        <span className="text-[28px] leading-none">{to.icon}</span>
      </div>
      {st && !st.row && !st.portal && !st.cards && !paused && (
        <>
          <div className="pointer-events-none absolute bottom-4 left-3 flex gap-3">{pad("left", "◀", "Izquierda", glass)}{pad("right", "▶", "Derecha", glass)}</div>
          <div className="pointer-events-none absolute bottom-4 right-3 flex gap-3">
            {pad("down", "✦", "Acción", "border-amber-100/90 bg-amber-400/75 text-[56px] text-[#2a1650] shadow-[0_0_22px_rgba(255,190,60,.55)]")}
            {pad("up", "▲", "Saltar", "border-emerald-100/90 bg-emerald-400/70 text-[50px] text-[#06281f] shadow-[0_0_22px_rgba(90,255,180,.5)]")}
          </div>
        </>
      )}
      {!st && (
        <div className="absolute inset-0 flex items-center justify-center" role="status" aria-label="Cargando">
          <div className="absolute h-[250px] w-[250px] animate-spin rounded-full border-[8px] border-cyan-300/20 border-t-cyan-300 shadow-[0_0_60px_rgba(80,220,255,.45)]" />
          <div className="text-[120px]">{to.icon}</div>
        </div>
      )}
      {paused && (
        <button aria-label="Seguir" className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-[#050820]/70" onClick={() => { notifyUserGesture(); setPaused(false); run.current?.resume(); }}>
          <span className="flex h-[210px] w-[210px] items-center justify-center rounded-full border-4 border-cyan-200 bg-cyan-400/30 pl-3 text-[100px] text-white shadow-[0_0_70px_rgba(80,220,255,.7)]">▶</span>
        </button>
      )}
    </div>
  );
}
