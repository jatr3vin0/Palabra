/** @jsxImportSource ~/quest/paint */
import { observeSize } from "../observeSize";
import { sharp, watchSpeed } from "../speed";
import { useEffect, useRef, useState, type ReactNode } from "react";
import type { Dir, Engine, Result, Scene } from "../engine";
import { STATIONS } from "../stations";
import { Art, Pic } from "../PicView";
import { GoldenRibbon } from "../EngageUI";
import { Guards } from "../Guards";
import { notifyUserGesture, onVoicePhase, stopSpeaking } from "~/lib/voice";
import { barTile, BY_ES, broad, hush, linkPath, loadPaths, replayWord, tiles, wantAll, type Link, says } from "./link";
import type { Pack } from "../pack";
import { preparePics } from "../pictos";
import { Strip } from "../Strip";
import { warmRoad } from "../roadart";
import type { Tile } from "./link";
import type { PathRun, PathState } from "./road.gen.mjs";

/** How far a new picture leaps out of the words bar. Upright it may cover the speaker, never the edge of the phone; sideways the hero runs just below, so it never leaves the bar. */

/** So many pieces of a line at a time. */
const MAX = 3;
const WALK = BY_ES.get("camina");
/** Keyboard, gamepad and on-screen buttons already meet in the engine: this empty scene hands them to the path every frame. */
class PadScene implements Scene {
  constructor(private e: Engine, private run: PathRun) {}
  private walking = false;
  update(): void {
    const { input } = this.run, h = (d: Dir) => this.e.held(d), st = this.run.state();
    // A sign or tunnel removes both action buttons. A captured finger
    // can then lift outside the document, with no pointerup for the pad.
    if (st.picking || st.portal || st.cards) {
      this.e.dpadHeld.delete("up");
      this.e.dpadHeld.delete("down");
    }
    const jump = h("up") || this.e.keys.has(" ") || this.pulse > 0;
    if (st.steer && !st.picking && !st.portal) {
      // Path 1 walks while a direction is held; the keyboard and a gamepad steer the same way as the thumb pad.
      const kb = this.e.keys.size > 0 || !this.e.dpadHeld.size, side = kb ? Number(h("right")) - Number(h("left")) : 0;
      if (side) { this.run.steer(side); this.walking = true; } else if (this.walking) { this.run.steer(null); this.walking = false; }
      if (!side && kb && jump) this.run.steer(0);
      input.setLeft(false); input.setRight(false);
    } else { input.setLeft(h("left")); input.setRight(h("right")); }
    input.setJump(jump); input.setDown(h("down") || this.e.keys.has("Enter"));
    if (this.pulse > 0) this.pulse--;
  }
  private pulse = 0;
  act(): void { if (!this.e.keys.has(" ") && !this.e.keys.has("Enter")) this.pulse = 8; }
  draw(): void {}
}

const glass = "border-2 border-cyan-100/70 bg-[#0b1747]/65 text-white shadow-[0_0_18px_rgba(80,220,255,.35)] backdrop-blur-[3px]";
const Coin = ({ px }: { px: number }) => (
  <span aria-hidden className="inline-block rounded-full align-[-0.12em]" style={{ width: px, height: px, background: "radial-gradient(circle at 34% 30%,#fff6c9 0 14%,#ffd54a 32%,#f3a51c 72%,#b96a08)", boxShadow: "inset 0 0 0 2px #ffe89a, 0 1px 3px #0007" }} />
);
/** A thick arrow that never depends on the phone's emoji font. */
const Arrow = ({ turn, px }: { turn: number; px: number }) => (
  <svg width={px} height={px} viewBox="0 0 48 48" style={{ transform: `rotate(${turn}deg)` }}><path d="M24 6 42 26H31v16H17V26H6z" fill="currentColor" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" /></svg>
);

/**
 * A path fills the WHOLE screen, upright and sideways (docs/DESIGN-PATHS.md, "Full frame"). The scene is drawn edge to edge; hearts,
 * the spoken instruction and the thumb buttons float over it. The button that does the job lights up, so nobody has to read a button's name.
 */
/** Hearts, word bar and hints grow on a tablet and a computer as they do in the games; on every phone this is 1. */
const grown = (s: { w: number; h: number }) => Math.max(1, Math.min(1.7, s.w > s.h ? s.h / 480 : s.w / 500));
export function PathGame({ pack, k, fromStart, eng, onDone, onExit, onFail }: { pack: Pack; k: number; fromStart?: boolean; eng: React.RefObject<Engine | null>; onDone: (r: Result) => void; onExit: () => void; onFail: () => void }) {
  const chipBox = useRef<HTMLButtonElement>(null);
  const root = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null), run = useRef<PathRun | null>(null);
  const [st, setSt] = useState<(PathState & { part?: number }) | null>(null);
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => onVoicePhase(phase => setSpeaking(phase === "speaking")), []);
  const [paused, setPaused] = useState(false);
  const [size, setSize] = useState({ w: 393, h: 750 });
  /** A line in groups that fit in readable letters on this very screen (the word that is learned stands in front, unless the line says it). */
  const front = (word: string): Tile[] => word ? [barTile(word, pack.words)] : [];
  const cut = useRef<(line: string, word: string, card: boolean) => { at: number; of: Tile[][]; lead: Tile[] }>(() => ({ at: 0, of: [], lead: [] }));
  cut.current = (line, word, card) => {
    const wide = size.w > size.h, w = size.w / grown(size), room = (card ? w * 0.86 : wide ? w - 360 : w - 92) / 0.86, own = front(word); // letters shrink by a seventh at most
    const inside = own.length > 0 && tiles(line, 99).of.some((g) => g.some((t) => says(t, word, own[0].pic))), lead = inside ? [] : own;
    return { ...tiles(line, MAX, room - lead.reduce((k, t) => k + broad(t, wide), 0), wide), lead };
  };
  const signs = useRef<Link["signs"]>([]);
  const pics = useRef<Record<string, string>>({});
  const cb = useRef({ onDone, onExit, onFail });
  cb.current = { onDone, onExit, onFail };
  /** The canvas in the sharpness this phone can carry (speed.ts); the road notices nothing, a held button stays held. */
  const paper = useRef(() => { const c = cv.current, r = root.current; if (!c || !r) return; const q = sharp(), w = Math.round(Math.max(200, r.clientWidth) * q), h = Math.round(Math.max(200, r.clientHeight) * q); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } });
  const fit = useRef(() => {});
  fit.current = () => {
    const c = cv.current, r = root.current;
    if (!c || !r) return;
    const w = Math.max(200, r.clientWidth), h = Math.max(200, r.clientHeight);
    paper.current();
    setSize((o) => (o.w === w && o.h === h ? o : { w, h }));
    run.current?.frame(w, h);
  };
  useEffect(() => {
    fit.current();
    return observeSize(root.current!, () => fit.current());
  }, []);
  useEffect(() => watchSpeed(() => paper.current()), []);
  useEffect(() => {
    let dead = false, timer = 0, end = 0, link: Link | null = null;
    // A call can arrive while the road bundle or the pictures are loading.
    // Remember it through the first frame, even if visibility has returned.
    let interrupted = document.hidden;
    const slow = window.setTimeout(() => { if (!run.current && !dead) { dead = true; cb.current.onFail(); } }, 25000);
    // The road's paintings come first (its land, ground and things): a road never starts as a drawing that turns into a painting. A slow line waits 6 seconds at most.
    Promise.all([loadPaths(), warmRoad(k)]).then(async ([m]) => {
      if (dead || !cv.current || !root.current || !eng.current) return;
      await preparePics(pack.words.map(w=>w.emoji));
      if (dead || !cv.current || !root.current || !eng.current) return;
      const l = (link = linkPath(k,pack.words.map(w=>w.es),()=>cb.current.onExit(),m.pathWords,pack,fromStart));
      window.clearTimeout(slow);
      pics.current = l.pics; signs.current = l.signs;
      const g = m.createRoadGame(cv.current, { ...l.config, view: { w: root.current.clientWidth, h: root.current.clientHeight } }, (r) => {
        setSt(g.state());
        end = window.setTimeout(() => { if (!dead) cb.current.onDone(l.result(r)); }, r.win ? 900 : 700); // let the last sound and picture land
      });
      run.current = g;
      g.setScale(1);
      fit.current();
      eng.current.setScene(new PadScene(eng.current, g));
      g.start();
      if (interrupted || document.hidden) { g.pause(); setPaused(true); }
      const poll = () => setSt((o) => { const { heroX: x, heroY: y, heroK: k, heroH: h, ...rest } = g.state(), card = g.state().card, part = cut.current(card || rest.line, card ? "" : rest.word, !!card).at, n = { ...rest, part } as PathState & { part: number };
        const c = chipBox.current?.getBoundingClientRect(), v = chipBox.current?.closest("[data-path]")?.getBoundingClientRect();
        if (c && v) chipBox.current!.style.opacity = c.bottom - v.top > 80 && x + 34 * k > c.left - v.left && x - 34 * k < c.right - v.left && y > c.top - v.top && y - h < c.bottom - v.top ? ".3" : ""; // the camera keeps the hero below the words (safeTop in the roads' art.ts); if a scene cannot, the words step back
        return o && (Object.keys(n) as (keyof typeof n)[]).every((x) => o[x] === n[x]) ? o : n; });
      l.config.host.stripChanged = poll;
      poll();
      timer = window.setInterval(poll, 100);
      (window as unknown as { __path: unknown }).__path = { run: g, link, win: () => { const own = l.config.host.nextWords(99); for (const w of own) l.config.host.report(w.id, true, false); cb.current.onDone(l.result({ win: true, stars: 3, coins: 60, shards: 3, deaths: 0, seconds: 90, wordsHeard: own.map((w) => w.es) })); } }; // QA: finish the road through the real result code
    }).catch((e) => { console.error("path", e); if (!dead) { dead = true; cb.current.onFail(); } });
    const pause = () => {
      interrupted = true;
      if (!run.current || dead || end) return;
      run.current.pause();
      hush();
      stopSpeaking();
      setPaused(true);
    };
    const hide = () => { if (document.hidden) pause(); };
    window.addEventListener("blur", pause);
    window.addEventListener("pagehide", pause);
    document.addEventListener("visibilitychange", hide);
    return () => {
      dead = true;
      window.clearTimeout(slow); window.clearTimeout(end); window.clearInterval(timer);
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("blur", pause);
      window.removeEventListener("pagehide", pause);
      run.current?.destroy(); run.current = null;
      hush();
      eng.current?.dpadHeld.clear();
    };
  }, [k]);

  const from = STATIONS[k], to = STATIONS[Math.min(k + 1, STATIONS.length - 1)];
  const wide = size.w > size.h, share = (n: number) => `${(n / Math.max(1, st?.tasks ?? 1)) * 100}%`;
  // Thumb-sized: a fifth of the phone's width each, all of the ground under the hero's feet.
  const u = wide ? Math.max(76, Math.min(104, size.h * 0.29)) : Math.max(72, Math.min(112, (size.w - 34) * 0.235)), tall = st?.scene === "secret"
    ? Math.max(56, Math.min(u * (wide ? .84 : 1.1), size.h * (wide ? .239 : .135)))
    : wide ? u : Math.min(u * 1.24, size.h * 0.155);
  const big = grown(size);
  const lit = (p: string) => !!st && !st.portal && st.press.split(" ").includes(p), hold = lit("hold");
  const playing = !!st && !st.portal && !st.cards && !st.busy && !paused, pads = !!st && !st.cards && !paused; // the buttons stay in place through a change of scene, and a thumb that is held down keeps holding
  const act = pads && st.portal ? "✋" : st?.grip || "✋";

  const press = (d: Dir) => {
    notifyUserGesture();
    eng.current?.dpadHeld.add(d);
    // An entire tap can fall between PadScene updates. Start either action
    // immediately. The path treats repeated true values as one press.
    if (d === "up") run.current?.input.setJump(true);
    if (d === "down") run.current?.input.setDown(true);
  }, release = (d: Dir) => { eng.current?.dpadHeld.delete(d); };
  /** On the first three roads a hand shows the button that is wanted now: nobody has told a beginner what a pad is. */
  const hand = (on: boolean) => on && k < 3 && <span aria-hidden className="pal-hand pointer-events-none absolute -bottom-1 right-0 leading-none" style={{ fontSize: u * 0.42 }}>👆</span>;
  const actionTimers = useRef(new Map<Dir, number>());
  const pulse = (d: Dir) => {
    press(d);
    window.clearTimeout(actionTimers.current.get(d));
    actionTimers.current.set(d, window.setTimeout(() => release(d), 160));
  };
  // Keep the whole thumb area, but let the scenery above the glyph show
  // through on short landscape views (e.g. the numeral on road 10).
  const actionHeight = wide && st?.scene !== "secret" ? Math.max(56, tall * .61) : tall;
  const button = (d: Dir, name: string, look: string, on: boolean, wideBy: number, face: ReactNode) => (
    <button aria-label={name} className={`pal-pad pointer-events-auto relative flex touch-none select-none items-center justify-center rounded-[28px] border-2 leading-none transition-transform active:scale-95 ${look} ${on ? "pal-lit" : ""}`} style={{ width: u * wideBy, height: actionHeight, fontSize: u * 0.46 }}
      onClick={e => { if (!e.detail) pulse(d); }} onPointerDown={(e) => { e.preventDefault(); window.clearTimeout(actionTimers.current.get(d)); e.currentTarget.setPointerCapture?.(e.pointerId); press(d); }} onPointerUp={() => release(d)} onPointerCancel={() => release(d)} onLostPointerCapture={() => release(d)} onContextMenu={(e) => e.preventDefault()}>
      {actionHeight < tall && <span aria-hidden className="absolute inset-x-0 bottom-full" style={{ height: tall - actionHeight }} />}
      {face}{hand(on)}
    </button>
  );
  /** One pad under the left thumb: slide from side to side without lifting it. Path 1 has a middle: straight on. */
  const zones = st?.portal ? (st.twoLanes ? 2 : 3) : st?.steer && !st.picking ? 3 : 2;
  const [zone, setZone] = useState<number | null>(null);
  const steering = useRef<number | null>(null);
  /** How long the road itself has seen the finger, and the frame that counts it. A tap is measured in PICTURES of the road, not by the clock: a phone that paints nothing for half a second let the tap end
      before the road had looked at it (30 Dec 2026; check: scripts/inspect/slow-tap.cjs). One picture counts 85 ms at most, as in the road's own clock. */
  const stopAt = useRef(0), started = useRef(0), shown = useRef(0), watch = useRef(0);
  const frames = (each: (ms: number) => boolean, at: { current: number }) => {
    let last = performance.now();
    const next = () => { const now = performance.now(), ms = Math.min(85, now - last); last = now; at.current = 0; if (each(ms)) at.current = requestAnimationFrame(next); };
    window.cancelAnimationFrame(at.current); at.current = requestAnimationFrame(next);
  };
  const stopAfter = (ms: number) => frames((dt) => { ms -= dt; if (ms <= 0) run.current?.steer(null); return ms > 0; }, stopAt);
  const slide = (e: React.PointerEvent<HTMLDivElement>, down: boolean) => {
    if (down) { window.cancelAnimationFrame(stopAt.current); stopAt.current = 0; steering.current = e.pointerId; started.current = performance.now(); shown.current = 0; frames((ms) => (shown.current += ms) < 1000, watch); }
    else if (steering.current !== e.pointerId) return;
    const r = e.currentTarget.getBoundingClientRect(), z = Math.max(0, Math.min(zones - 1, Math.floor(((e.clientX - r.left) / r.width) * zones)));
    if (z === zone && !down) return;
    setZone(z);
    if (st?.twoLanes) run.current?.steer(z ? 1 : -1);
    else if (zones === 3) run.current?.steer(z - 1);
    else { release(z ? "left" : "right"); press(z ? "right" : "left"); }
  };
  const lift = (e?: React.PointerEvent<HTMLDivElement>) => {
    if (e && steering.current !== e.pointerId) return;
    steering.current = null; setZone(null); release("left"); release("right");
    window.cancelAnimationFrame(stopAt.current); window.cancelAnimationFrame(watch.current);
    stopAt.current = watch.current = 0;
    // Keep a tap long enough for a visible step. A held thumb, cancellation,
    // blur or change into a question always releases immediately.
    const age = performance.now() - started.current;
    const rest = e?.type === "pointerup" && shown.current < 160 && zones === 3 && !st?.portal ? 420 - shown.current : 0;
    if (e?.type === "pointerup" && st?.picking && zone !== null && age < 100)
      run.current?.steer(zone ? 1 : -1);
    if (rest > 0) stopAfter(rest);
    else run.current?.steer(null);
  };
  // An interrupted iPhone gesture may never deliver pointerup to the pad.
  useEffect(() => {
    const releaseAll = () => {
      lift(); eng.current?.dpadHeld.clear();
      actionTimers.current.forEach(id => window.clearTimeout(id));
    };
    window.addEventListener("blur", releaseAll);
    window.addEventListener("pagehide", releaseAll);
    document.addEventListener("visibilitychange", releaseAll);
    return () => {
      releaseAll();
      window.removeEventListener("blur", releaseAll);
      window.removeEventListener("pagehide", releaseAll);
      document.removeEventListener("visibilitychange", releaseAll);
    };
  }, [eng]);
  const gate = !!st?.portal;
  useEffect(() => { if (zone !== null || stopAt.current) lift(); }, [pads, gate, zones]); // release only when the pad changes shape
  const cell = (i: number, name: string, on: boolean, face: ReactNode) => (
    <button key={i} aria-label={name} aria-describedby={st?.picking ? "option-"+i : undefined}
      onClick={e => {
        if (e.detail || steering.current !== null) return;
        notifyUserGesture();
        if (st?.picking || st?.portal) run.current?.steer(zones === 3 ? i-1 : i ? 1 : -1);
        else if (zones === 3) {
          run.current?.steer(i-1);
          stopAfter(420);
        } else pulse(i ? "right" : "left");
      }}
      className={`relative flex h-full min-w-0 flex-1 items-center justify-center ${zone === i ? "bg-cyan-300/45" : ""} ${on ? "pal-lit" : ""} ${i ? "border-l-2 border-cyan-100/35" : ""}`}>
      {st?.picking ? <span id={"option-"+i} className="flex max-h-full max-w-full items-center justify-center rounded-2xl bg-white px-1 text-center text-sm font-bold leading-tight text-indigo-950">
        <span className="sr-only">{signs.current[i]?.meaning}</span>
        {signs.current[i]?.pic ? <Pic e={signs.current[i].pic!} px={Math.floor(Math.min(tall,72)*.78)} /> : "👆"}
      </span> : <>{face}{hand(on)}</>}
    </button>
  );
  const word = st?.word ?? "", line = st?.line ?? "", chip = playing && (word || line);
  const small = `pointer-events-auto flex h-[46px] min-w-[46px] shrink-0 items-center justify-center rounded-2xl px-2 text-[22px] font-black leading-none active:scale-95 ${glass}`;
  const again = () => { replayWord(word); notifyUserGesture(); wantAll(line); run.current?.again(); };
  /** What to do now: always spoken; a tap says it again. Sideways it lives in the free middle of the top row, upright just under it, so the road itself stays free. */
  const strip = cut.current(line, word, false), lead = strip.lead, group = strip.of[Math.min(strip.of.length - 1, st?.part ?? 0)] ?? [];
  const row = [...lead, ...group], alone = row.length === 1; // one thing to show: large, the picture beside its word
  /** The two buttons that come and go. Sideways they stand under the coins, so that the words keep the whole top row. */
  const more = <>
        {playing && st.secret && <button aria-label={st.inside ? "Regresar" : "Sala secreta"} className={`${small} ${st.inside ? "" : "pal-lit"} !border-amber-200 !px-1 text-[24px]`} onClick={() => { notifyUserGesture(); run.current?.secret(); }}>{st.inside ? "↩" : "🗝️"}</button>}
        {playing && st.picking && st.hints > 0 && <button aria-label="Pista" className={`relative ${small}`} onClick={() => { notifyUserGesture(); run.current?.hint(); }}>💡<span className="absolute bottom-[2px] right-[5px] text-[15px] tabular-nums [text-shadow:0_1px_3px_#000,0_0_3px_#000]">{st.hints}</span></button>}
  </>;
  const words = chip && (
    <button ref={chipBox} aria-label="Escuchar otra vez"
      onPointerUp={e => { if (e.isPrimary && e.button === 0) again(); }}
      onClick={e => { if (!e.detail) again(); }} data-coach={`${word}|${line}`} style={wide ? undefined : { zoom: big }}
      className={`pointer-events-auto flex items-center text-left transition-opacity duration-150 active:scale-[.98] ${glass} ${wide ? "h-[50px] min-w-0 flex-1 gap-2 rounded-2xl px-2" : "absolute left-2 right-2 top-[76px] min-h-[58px] gap-2.5 rounded-[22px] px-2.5 py-1"}`}>
      <span className={`relative flex shrink-0 items-center justify-center rounded-full transition-transform text-[#07204a] ${speaking ? "bg-amber-200 scale-110 ring-2 ring-white" : "bg-cyan-400/90"} ${wide ? "h-[34px] w-[34px] text-[17px]" : "h-[40px] w-[40px] text-[19px]"}`}>🔊{st.picking && st.known && <span aria-label="Práctica con ayuda" className="absolute -bottom-1 -right-2 rounded-full bg-white text-sm">👁️</span>}</span>
      <Strip tiles={row} wide={wide || alone} size={alone && !wide ? 1.4 : 1} gold={word} card={word ? front(word)[0].pic : undefined} rule={group.length ? lead.length : 0} hide={!st.known} fresh={!!st.fresh} />
    </button>
  );

  return (
    <div ref={root} data-path={k + 1} className="pointer-events-auto absolute inset-0 overflow-hidden bg-[#070a2c]" style={{ fontFamily: '"Baloo 2","Nunito","Trebuchet MS",system-ui,sans-serif' }}>
      <style>{`@keyframes pal-fire{0%{scale:.3}35%{scale:2.6}100%{scale:1}}.pal-fire{animation:pal-fire 1.1s cubic-bezier(.3,1.3,.5,1) both;filter:drop-shadow(0 0 6px #ffb340)}.pal-hand{z-index:6;animation:pal-hand .55s ease-in-out infinite alternate}@keyframes pal-hand{to{transform:translate(-5px,-10px) scale(1.12)}}.pal-teach{position:relative;z-index:5;animation:pal-teach 2.2s cubic-bezier(.3,1.3,.5,1) both}@keyframes pal-teach{0%{transform:translate(var(--dx),var(--dy)) scale(.2);opacity:0}14%{opacity:1}14%,66%{transform:translate(var(--dx),var(--dy)) scale(var(--grow));filter:drop-shadow(0 0 14px #ffe27a) drop-shadow(0 3px 4px #0008)}100%{transform:none;filter:none}}.pal-lit{animation:pal-lit 1s ease-in-out infinite}@keyframes pal-lit{0%,100%{box-shadow:0 0 0 0 #fff0,inset 0 0 0 0 #fff0;filter:brightness(1)}50%{box-shadow:0 0 0 5px #fff8,0 0 34px 6px #ffe27aaa,inset 0 0 22px #fff7;filter:brightness(1.35)}}@media (prefers-reduced-motion:reduce){.pal-hand,.pal-fire,.pal-teach{animation:none}.pal-lit{animation:none;box-shadow:0 0 0 4px #fff}}`}</style>
      <canvas ref={cv} className="absolute inset-0 block h-full w-full" style={{ touchAction: "none" }} />

      {/* the stretch as a line of light: from one stop to the next, a diamond for every portal */}
      <div className="pointer-events-none absolute left-3 right-3 top-[6px] flex h-[16px] items-center gap-2">
        <Art n={`st${k + 1}`} px={22} e={from.icon} />
        <div className="relative h-[7px] flex-1 rounded-full bg-[#0a1240]/90 ring-2 ring-[#0a1240]/90">
          <div className="h-full rounded-full bg-linear-to-r from-cyan-300 to-amber-300 shadow-[0_0_10px_rgba(90,230,255,.9)] transition-all duration-500" style={{ width: share(st?.task ?? 0) }} />
          {/* the campfires: grey until he has earned them, then they burn and he can go on from there */}
          {st?.fires.split(" ").filter(Boolean).map((f) => { const lit = f.endsWith("+"); return (
            <div key={f} data-fire={f} className={`absolute top-1/2 z-[2] ${lit ? "pal-fire" : "opacity-60 grayscale"}`} style={{ left: share(parseInt(f)), transform: "translate(-50%,-62%)" }}><Art n="campfire" px={lit ? 26 : 20} e="🔥" /><span className="absolute left-full top-1/2 -translate-y-1/2 rounded-full bg-indigo-950 px-1 text-xs font-bold text-white">{lit ? "✓" : "○"}</span></div>
          ); })}
          {st?.portals.map((n) => <div key={n} className={`absolute top-1/2 h-[12px] w-[12px] -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[3px] border-2 ${(st.task >= n && !st.portal) || st.task > n ? "border-white bg-amber-300" : "border-cyan-200 bg-[#0a1240]"}`} style={{ left: share(n) }} />)}
        </div>
        <Art n={`st${Math.min(k + 2, STATIONS.length)}`} px={22} e={to.icon} />
        <GoldenRibbon road />
      </div>
      <div className={`pointer-events-none absolute left-2 right-2 flex items-center ${wide ? "top-[23px]" : "top-[26px]"}`} data-toprow style={{ gap: wide ? 8 : 5, zoom: wide ? big : size.w < 393 ? size.w / 393 : big }}>
        <button aria-label="Salir" className={small} onClick={onExit}>✕</button>
        {/* everything that keeps him alive in one box: hearts, shield, helmet */}
        <div data-lives={st?.lives} className={`flex h-[46px] shrink-0 items-center gap-1.5 rounded-2xl px-2 text-[20px] ${glass}`}>
          {st && <span className="flex items-center gap-[1px]">{!wide && Math.max(st.maxLives, st.lives) <= 3 ? Array.from({ length: Math.max(st.maxLives, st.lives) }).map((_, i) => <span key={i} className={i < st.lives ? "" : "opacity-30 grayscale"}>❤️</span>) : <span className="whitespace-nowrap font-black">❤️ {st.lives}</span>}</span>}
          {st && <Guards shield={st.shield} revive={st.revive} className={wide || !(st.shield && st.revive) ? "" : "grid grid-cols-[auto_auto] !gap-x-[3px] !gap-y-0 text-[15px] leading-none"} />}
        </div>
        {wide && chip ? words : <div className="flex-1" />}
        {(!wide || !chip) && more}
        <div className={`relative flex h-[46px] shrink-0 items-center gap-1 rounded-2xl px-2 font-extrabold tabular-nums !text-amber-200 ${glass}`} style={{ fontSize: (st?.coins ?? 0) > 999 ? 17 : 20 }}><Coin px={20} />{st?.coins ?? 0}</div>
      </div>

      {!wide && words}
      {wide && chip && <div data-more className="pointer-events-none absolute right-2 top-[80px] flex flex-col items-end gap-1.5" style={{ zoom: big }}>{more}</div>}
      {st?.card && (() => { const c = cut.current(st.card, "", true), of = c.of[Math.min(c.of.length - 1, st.part ?? 0)] ?? []; return (
        <div key={st.card} data-chapter={st.card} className="pointer-events-none absolute left-[4%] right-[4%] flex justify-center text-center" style={{ top: wide ? "57.5%" : "55%" }}><div style={{ zoom: big }} className="max-w-full rounded-[26px] bg-[#07123a]/80 px-4 py-2 ring-2 ring-white/25"><Strip tiles={of} wide={false} size={wide ? 1.45 : 1.5} /></div></div>
      ); })()}

      {pads && (
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 flex items-end justify-between transition-opacity duration-200" style={{ opacity: st.card ? 0 : st.busy ? 0.55 : 1, padding: wide ? "0 14px 12px" : "0 8px 14px" }}>
          <div className={`pal-pad pointer-events-auto flex touch-none select-none overflow-hidden rounded-[28px] ${glass}`} style={{ width: st.picking ? "100%" : u * 2.06, height: st.picking ? Math.min(tall,72) : tall }}
            onPointerDown={(e) => { e.preventDefault(); e.currentTarget.setPointerCapture?.(e.pointerId); slide(e, true); }} onPointerMove={(e) => slide(e, false)} onPointerUp={lift} onPointerCancel={lift} onLostPointerCapture={lift} onContextMenu={(e) => e.preventDefault()}>
            {cell(0, "Izquierda", lit("left") || !!st.waiting, <Arrow turn={-90} px={u * 0.46} />)}
            {st.portal && zones === 3 ? cell(1, "Adelante", false, <Arrow turn={0} px={u * 0.46} />) : zones === 3 && cell(1, "Adelante", !lit("left") && !lit("right"), WALK?.emoji ? <Pic e={WALK.emoji} px={Math.round(u * 0.52)} /> : <span style={{ fontSize: u * 0.42 }}>👣</span>)}
            {cell(zones - 1, "Derecha", lit("right") || !!st.waiting, <Arrow turn={90} px={u * 0.46} />)}
          </div>
          {!st.portal && !st.picking && (
            <div className="flex" style={{ gap: wide ? 12 : 8 }}>
              {button("down", "Acción", "border-amber-50 bg-amber-400/85 shadow-[0_0_18px_rgba(255,190,60,.55)]", lit("down") || hold, 1, <span className="relative">{act}{hold && <span className="absolute -inset-3 animate-spin rounded-full border-4 border-white/30 border-t-white" />}</span>)}
              {button("up", "Saltar", "border-emerald-50 bg-emerald-400/85 text-[#06281f] shadow-[0_0_18px_rgba(90,255,180,.5)]", lit("up"), 1.08, <Arrow turn={0} px={u * 0.54} />)}
            </div>
          )}
        </div>
      )}
      {!st && (
        <div className="absolute inset-0 flex items-center justify-center" role="status" aria-label="Cargando">
          <div className="absolute h-[150px] w-[150px] animate-spin rounded-full border-[6px] border-cyan-300/20 border-t-cyan-300 shadow-[0_0_40px_rgba(80,220,255,.45)]" />
          <div className="flex justify-center"><Art n={`st${Math.min(k + 2, STATIONS.length)}`} px={92} e={to.icon} /></div>
        </div>
      )}
      {paused && (
        <button aria-label="Seguir" className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-[#050820]/70" onClick={() => { notifyUserGesture(); setPaused(false); run.current?.resume(); }}>
          <span className="flex h-[130px] w-[130px] items-center justify-center rounded-full border-4 border-cyan-200 bg-cyan-400/30 text-white shadow-[0_0_50px_rgba(80,220,255,.7)]"><svg width="64" height="64" viewBox="0 0 48 48"><path d="M14 8 40 24 14 40z" fill="currentColor" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" /></svg></span>
        </button>
      )}
    </div>
  );
}
