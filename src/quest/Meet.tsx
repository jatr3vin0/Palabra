/** @jsxImportSource ~/quest/paint */
import { peeked, reading, wordEn } from "./english";
import { observeSize } from "./observeSize";
import { sharp, watchSpeed } from "./speed";
import { BackpackDeck } from "./backpack";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { hasClip, lineHeard, notifyUserGesture, onVoicePhase, speakSpanish, stopSpeaking, voicePhase } from "~/lib/voice";
import { artPic, drawArt, drawBg, drawGround } from "./art";
import { myLook } from "./Armory";
import { sfx } from "./engine";
import { meaning, shuffle, sided } from "./draw";
import { Fit } from "./Fit";
import { GAME_BY_ID } from "./games";
import { paintHero, POSES, running, warmHero, type HeroPose } from "./hero";
import type { Pack } from "./pack";
import { picFailed, picReady, warmPics } from "./pictos";
import { distinct, learnedPictures, type Lesson } from "./lesson";
import { Art, Pic } from "./PicView";
import { help, pieces } from "./gloss";
import { Strip } from "./Strip";
import { pictureOf, sentenceOf, SPELLED, type Word } from "./words";
import { rec, route, S, practiceChoice, introduced } from "./store";

/**
 * THE STANDARD MEETING, before every game, every level and every road: (1) the very first time his own thumbs try out right, left, jump and open; (2) every new word large, with its
 * picture (an order is acted out by his own hero), spoken, its English small below; a touch moves it onto the shelf; (3) one quick round of "which one is it?"; (4) how this game is
 * played, in pictures. Nobody has to read; ⏭ is always there for whoever knows it already.
 */
type Pose = { p: HeroPose; x: number; y: number; face: number; /** a thing beside him */ thing?: [name: string, x: number, y: number, size: number] };
const S2 = (t: number, len: number) => (t % len) / len, idle: Pose = { p: POSES.idle, x: 0, y: 0, face: 1 };
/** What an order looks like when his own hero does it (seconds → pose; he is 150 units tall). */
const ACT: Record<string, (t: number) => Pose> = {
  derecha: (t) => { const k = S2(t, 1.9); return k < 0.82 ? { p: running(t), x: -95 + (k / 0.82) * 190, y: 0, face: 1 } : { ...idle, x: 95 }; },
  izquierda: (t) => { const k = S2(t, 1.9); return k < 0.82 ? { p: running(t), x: 95 - (k / 0.82) * 190, y: 0, face: -1 } : { ...idle, x: -95, face: -1 }; },
  salta: (t) => { const k = S2(t, 1.5); if (k < 0.2) return idle; if (k < 0.3) return { ...idle, p: POSES.crouch }; if (k > 0.86) return { ...idle, p: POSES.land }; const j = (k - 0.3) / 0.56; return { p: j < 0.38 ? POSES.rise : j < 0.6 ? POSES.top : POSES.fall, x: 0, y: -4 * 92 * j * (1 - j), face: 1 }; },
  corre: (t) => ({ p: running(t), x: Math.sin(t * 1.2) * 14, y: 0, face: 1 }),
  agáchate: (t) => (S2(t, 1.6) < 0.35 ? idle : { ...idle, p: POSES.crouch }),
  saluda: (t) => ({ ...idle, p: { ...POSES.wave, wave: S2(t, 1.8) * 1.8 } }),
  empuja: (t) => { const k = S2(t, 2) * 90 - 60; return { p: POSES.push, x: k - 40, y: 0, face: 1, thing: ["crate", k + 42, 0, 84] }; },
  jala: (t) => { const k = 40 - S2(t, 2) * 90; return { p: POSES.pull, x: k - 40, y: 0, face: 1, thing: ["crate", k + 44, 0, 84] }; },
  cava: (t) => (S2(t, 0.9) < 0.5 ? { ...idle, p: POSES.dig } : { ...idle, p: POSES.lift }),
  lanza: (t) => { const k = S2(t, 1.5); return k < 0.35 ? { ...idle, p: POSES.lift } : { ...idle, p: POSES.throw, thing: ["rock", 30 + (k - 0.35) * 260, -70 - 4 * 60 * (k - 0.35) * (1 - k), 34] }; },
  sube: (t) => { const k = S2(t, 1.8); return { p: Math.floor(t * 5) % 2 ? POSES.climbA : POSES.climbB, x: 0, y: -k * 84, face: 1, thing: ["ladder", 6, 14, 250] }; },
  baja: (t) => { const k = 1 - S2(t, 1.8); return { p: Math.floor(t * 5) % 2 ? POSES.climbA : POSES.climbB, x: 0, y: -k * 84, face: 1, thing: ["ladder", 6, 14, 250] }; },
  gira: (t) => ({ ...idle, p: [POSES.idle, { view: "front", f: 1 } as HeroPose, POSES.idle, { view: "rear", f: 8 } as HeroPose][Math.floor(t * 9) % 4], face: Math.floor(t * 9) % 4 === 2 ? -1 : 1 }),
};
// Leave the selected card visible for one beat before showing and saying the answer.
const MISS_MS = 520;
function signalMiss() {
  sfx("bad");
  try { navigator.vibrate?.(60); } catch { /* Optional on embedded browsers. */ }
}

const CSS = `.pal-lit{animation:pal-lit 1s ease-in-out infinite}@keyframes pal-lit{0%,100%{box-shadow:0 0 0 0 #fff0;filter:brightness(1)}50%{box-shadow:0 0 0 7px #ffffffaa,0 0 34px 8px #ffe27a;filter:brightness(1.35)}}
.meet-lit{animation:meet-lit 1s ease-in-out infinite}@keyframes meet-lit{0%,100%{background:#ffc538;color:#10204f}50%{background:#ffe47c;color:#10204f;box-shadow:0 0 0 4px #fff,0 0 20px #ffc538}}
.meet-deal{animation:meet-deal .23s ease-out both}@keyframes meet-deal{from{opacity:.52}}
.meet-in{animation:meet-in .5s cubic-bezier(.2,1.5,.4,1) both}@keyframes meet-in{0%{transform:scale(.3) rotate(-8deg);opacity:0}}
.meet-off{animation:meet-off .34s ease-in both}@keyframes meet-off{to{transform:translateY(46vh) scale(.12);opacity:.2}}
.meet-hand{animation:meet-hand .9s ease-in-out infinite alternate}@keyframes meet-hand{to{transform:translate(-6px,-12px) scale(1.12)}}
.meet-speaker[data-voice=speaking] path+path{animation:meet-wave .68s ease-in-out infinite alternate}
.meet-speaker[data-voice=generating] svg{animation:meet-wave .45s ease-in-out infinite alternate}
@keyframes meet-wave{0%{opacity:.28}100%{opacity:1}}
.meet-no,.meet-yes{position:relative;z-index:1}
.meet-no::after,.meet-yes::after{content:"";position:absolute;top:-2%;right:-2%;width:24%;aspect-ratio:1;border:3px solid white;border-radius:50%;box-shadow:0 3px 10px #09183670;background:#087755}
.meet-no::after{background:#bb183a}
.meet-yes::before,.meet-no::before{content:"";position:absolute;top:-2%;right:-2%;width:24%;aspect-ratio:1;z-index:1;background:white;clip-path:polygon(17% 50%,28% 39%,43% 53%,72% 24%,83% 35%,43% 76%)}
.meet-no::before{clip-path:polygon(20% 31%,31% 20%,50% 39%,69% 20%,80% 31%,61% 50%,80% 69%,69% 80%,50% 61%,31% 80%,20% 69%,39% 50%)}
.meet-no{box-shadow:0 0 0 6px #ff3455,0 0 32px #ff2349;animation:meet-no .4s ease both}
@keyframes meet-no{20%,60%{transform:translateX(-4px)}40%,80%{transform:translateX(4px)}}
@media (prefers-reduced-motion:reduce){.meet-no{animation:none}}
.meet-yes{animation:meet-yes .6s cubic-bezier(.2,1.6,.4,1) both}@keyframes meet-yes{40%{transform:translateY(-6px) scale(1.07);box-shadow:0 0 30px #7effb4}}`;
const glass = "border-2 border-cyan-100/70 bg-[#0b1747]/65 text-white shadow-[0_0_18px_rgba(80,220,255,.35)]";
/** Says it and tells when it is over; a phone that cannot speak yet never holds the lesson up. */
function speak(t: string, then?: () => void): () => void {
  let over = false;
  const end = () => { if (over) return; over = true; window.clearInterval(id); then?.(); };
  // Whatever happens to the sound (no line, a call comes in), the lesson goes on: after 5.2 s as soon as it is quiet, after 12 s unless it is still speaking, after 30 s in any case.
  const from = performance.now(), id = window.setInterval(() => { const ms = performance.now() - from; const v = voicePhase(); if ((ms > 5200 && v === "idle") || (ms > 12000 && v !== "speaking") || ms > 30000) end(); }, 300);
  stopSpeaking(); speakSpanish(t, undefined, end); return () => { over = true; window.clearInterval(id); };
}
/**
 * "Which one was it?" is only a question when the word could be heard. No recording after three seconds, or it ended without a sound (no signal, a silent phone): the word is written beside the loudspeaker.
 * Then he reads it and finds the picture; that is no proof of hearing, so it is neither counted for him nor against him, and it is not asked again. (Before: he guessed, and every wrong guess added a question.)
 */
const DUMB = 3200, THINK = 6000;
const Written = ({ es, wide, px = wide ? 118 : 190 }: { es: string; wide: boolean; px?: number }) => <span data-written={es} className="block font-black leading-none text-white" style={{ width: px }}><Fit own text={es} max={wide ? 30 : 40} min={17} className="text-center font-black" /></span>;
const english = (w: Word) => w.en.split(/[;(]/)[0].trim(), picOf = (w: Word) => w.cat === "context" ? w.emoji : w.emoji || pictureOf(w.es);

/** These need room beside or above him; in the others he stands large. */
const WIDE = new Set(["derecha", "izquierda", "salta", "lanza", "empuja", "jala", "sube", "baja"]);
/** The hero acts an order out. */
function Demo({ es, px }: { es: string; px: number }) {
  const cv = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const L = myLook(), t0 = performance.now(); let raf = 0; warmHero(L);
    const draw = () => {
      raf = requestAnimationFrame(draw); const c = cv.current; if (!c) return;
      const d = sharp(), n = Math.round(px * d); if (c.width !== n) c.width = c.height = n;
      const g = c.getContext("2d")!, k = n / (WIDE.has(es) ? 290 : 214), t = (performance.now() - t0) / 1000, a = ACT[es](t);
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, n, n); g.setTransform(k, 0, 0, k, n / 2, n * 0.86);
      g.fillStyle = "rgba(40,60,120,.14)"; g.beginPath(); g.ellipse(a.x, 3, 46, 9, 0, 0, 7); g.fill();
      if (a.thing) drawArt(g, a.thing[0], a.thing[1], a.thing[2], a.thing[3], { at: a.thing[0] === "rock" ? 0.5 : 1 });
      g.save(); g.translate(a.x, a.y); if (a.face < 0) g.scale(-1, 1); paintHero(g, a.p, L, t); g.restore();
    };
    draw(); return () => cancelAnimationFrame(raf);
  }, [es, px]);
  return <canvas ref={cv} style={{ width: px, height: px }} />;
}

/** Yo tengo. Move a neutral prop to the speaker. Neither possible
 * cargo is shown until the child has chosen it on the train. */
function Possession({px}: {px: number}) {
  return <span data-possession className="relative inline-block" style={{width:px,height:px}}>
    <style>{`@keyframes palReceive{0%,14%{transform:translate(75%,-90%) scale(.76)}
      52%,90%{transform:translate(0,0) scale(1)}100%{opacity:0}}
      @media(prefers-reduced-motion:no-preference){[data-receive]{animation:palReceive 2.8s ease-in-out infinite}}`}</style>
    <span className="absolute bottom-0 left-0"><Pic e={pictureOf("yo")} px={px*.8}/></span>
    <span className="absolute right-0 top-0"><Pic e={pictureOf("tú")} px={px*.38}/></span>
    <span data-receive className="absolute bottom-0 left-[34%] rounded-full bg-white"><Pic e={pictureOf("regalo")} px={px*.46}/></span>
  </span>;
}

/** A step that is walked to a place (the others happen where he stands). */
const goal = (act: string) => act === "derecha" || act === "izquierda";
const Arrow = ({ turn, px }: { turn: number; px: number }) => <svg width={px} height={px} viewBox="0 0 48 48" style={{ transform: `rotate(${turn}deg)` }}><path d="M24 6 42 26H31v16H17V26H6z" fill="currentColor" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" /></svg>;
/** The first minute of all: his own thumbs, the real buttons, one order after the other. */
function FirstSteps({ list, w, h, onStep }: { list: Word[]; w: number; h: number; onStep: (word: Word, last: boolean) => void }) {
  const cv = useRef<HTMLCanvasElement>(null), wide = w > h, [n, setN] = useState(0), [won, setWon] = useState(false), word = list[n];
  const g0 = useRef({ x: 0, y: 0, v: 0, face: 1, run: 0, opened: 0, chest: 0, spark: [] as { x: number; y: number; vx: number; vy: number; t: number }[], n: 0, won: false, hold: 0, target: 0 }), hit = useRef(() => {});
  const unit = h * (wide ? 0.42 : 0.24) / 150;
  const objective = useRef({ x: 0, y: 0, radius: 0, step: -1 });
  const advance = useRef(0), listening = useRef(true), afterVoice = useRef<(() => void) | null>(null);
  useEffect(() => () => window.clearTimeout(advance.current), []);
  hit.current = () => {
    const s = g0.current;
    if (s.won) return;
    s.won = true; s.hold = s.target = 0; setWon(true); sfx("good");
    const moveOn = () => {
      onStep(word, n + 1 >= list.length);
      if (n + 1 >= list.length) return;
      s.n = n + 1; s.won = false; setWon(false); setN(n + 1);
    };
    advance.current = window.setTimeout(() => {
      if (listening.current) afterVoice.current = moveOn;
      else moveOn();
    }, n + 1 >= list.length ? 1100 : 800);
  };
  const replay = useRef(() => {});
  useLayoutEffect(() => {
    let stop = () => {};
    const play = () => {
      listening.current = true;
      stop = speak(word.es, () => {
        listening.current = false;
        const next = afterVoice.current;
        afterVoice.current = null;
        next?.();
      });
    };
    play();
    replay.current = () => { if (!g0.current.won && !listening.current) play(); };
    const id = window.setInterval(replay.current, 5000);
    return () => { stop(); afterVoice.current = null; window.clearInterval(id); };
  }, [word]);
  useEffect(() => {
    const L = myLook(); warmHero(L); let raf = 0, last = performance.now();
    const release = () => { g0.current.hold = 0; };
    window.addEventListener("blur", release);
    const down = (e: KeyboardEvent, on: boolean) => { const s = g0.current; if (e.key === "ArrowRight" || e.key === "ArrowLeft") s.hold = on ? (e.key === "ArrowRight" ? 1 : -1) : 0; if (on && (e.key === "ArrowUp" || e.key === " ")) jump(); if (on && (e.key === "ArrowDown" || e.key === "Enter")) open(); };
    const kd = (e: KeyboardEvent) => down(e, true), ku = (e: KeyboardEvent) => down(e, false); window.addEventListener("keydown", kd); window.addEventListener("keyup", ku);
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw); const c = cv.current, s = g0.current; if (!c) return;
      const dt = Math.min(0.05, (now - last) / 1000), d = sharp(); last = now;
      if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); }
      const g = c.getContext("2d")!, floor = h * (wide ? 0.63 : 0.7), k = unit, far = Math.max(1, Math.min(w / 2 - 62 * k, 250)), act = list[s.n].es, t = now / 1000;
      // A short tap on the lit arrow runs all the way to its star, even between two slow frames.
      if (s.target && act !== (s.target > 0 ? "derecha" : "izquierda")) s.target = 0;
      const move = s.target || s.hold;
      s.x = Math.max(-far, Math.min(far, s.x));
      if (move && !s.won) { s.x = Math.max(-far, Math.min(far, s.x + move * dt * Math.max(270, far * 2))); s.face = move; s.run += dt; }
      const home = !s.hold && !s.won && !goal(act) && Math.abs(s.x) > far * (wide ? 0.12 : 0.45) && s.y >= 0; if (home) { s.face = s.x > 0 ? -1 : 1; s.x += s.face * dt * 190; s.run += dt; }
      if (s.v || s.y < 0) { s.y = Math.min(0, s.y + s.v * dt + 800 * dt * dt); s.v += 1600 * dt; if (s.y === 0) s.v = 0; }
      const aim = act === "derecha" ? far : act === "izquierda" ? -far : act === "salta" ? s.x : null;
      if (!s.won && ((act === "derecha" && s.x > far - 34 * k) || (act === "izquierda" && s.x < -far + 34 * k) || (act === "salta" && s.y < -70))) { for (let i = 0; i < 16; i++) s.spark.push({ x: s.x, y: s.y * k - 90 * k, vx: Math.cos(i) * 160, vy: Math.sin(i * 2.4) * 160 - 60, t: 0 }); hit.current(); }
      g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
      if (!drawBg(g, "g1", 0, 0, w, h)) { g.fillStyle = "#8fd3ff"; g.fillRect(0, 0, w, h); }
      g.save(); g.beginPath(); g.ellipse(w / 2, floor + h * 0.62, w * 1.1, h * 0.64, 0, 0, 7); g.clip(); if (!drawGround(g, "meadow", 0, floor - 20, w, h - floor + 20, { size: 260 })) { g.fillStyle = "#79c257"; g.fillRect(0, floor - 20, w, h); } g.restore();
      g.save(); g.translate(w / 2, floor + 16);
      const mark = objective.current;
      mark.step = -1;
      if (aim != null && !s.won) { const y = act === "salta" ? Math.max(-212 * k, 8 + 32 * k - floor - 16) : -60 * k + Math.sin(t * 3) * 5; mark.x = w / 2 + aim; mark.y = floor + 16 + y; mark.radius = Math.max(32, 40 * k); mark.step = s.n;
        g.save(); g.shadowColor = "#ffe27a"; g.shadowBlur = 26; drawArt(g, "star", aim, y, 64 * k); g.restore(); }
      if (act === "abre" && !home) { if (!s.opened) s.face = s.x > 0 ? -1 : 1;
        s.chest = s.x + s.face * 92 * k;
        mark.x = w / 2 + s.chest; mark.y = floor + 20 - 42 * k; mark.radius = Math.max(36, 58 * k); mark.step = s.n;
        drawArt(g, s.opened ? "chestopen" : "chest", s.chest, 4, 84 * k * (1 + (s.opened ? 0 : Math.sin(t * 6) * 0.03)), { at: 1 }); }
      g.fillStyle = "rgba(20,50,30,.22)"; g.beginPath(); g.ellipse(s.x, 2, 40 * k, 8 * k, 0, 0, 7); g.fill();
      const pose = s.y < 0 ? (s.v < -160 ? POSES.rise : s.v < 130 ? POSES.top : POSES.fall) : act === "abre" && s.opened && t - s.opened < 0.9 ? POSES.point : s.won ? POSES.cheer : move || home ? running(s.run) : POSES.idle;
      g.save(); g.translate(s.x, s.y * k); g.scale(k * s.face, k); paintHero(g, pose, L, t); g.restore();
      for (const q of s.spark) { q.t += dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vy += 420 * dt; const a = 1 - q.t / 0.8; if (a > 0) drawArt(g, act === "abre" ? "coin" : "star", q.x, q.y, 26 * k, { alpha: a }); }
      s.spark = s.spark.filter((q) => q.t < 0.8); g.restore();
    };
    raf = requestAnimationFrame(draw); const rest = watchSpeed(() => {}); return () => { rest(); cancelAnimationFrame(raf); release(); window.removeEventListener("blur", release); window.removeEventListener("keydown", kd); window.removeEventListener("keyup", ku); };
  }, [w, h]);
  const jump = () => { const s = g0.current; if (!s.won && s.y >= 0 && !s.v) { // Vertical motion is in hero units. Even a short landscape viewport reaches the star.
      s.v = -540; sfx("jump"); } };
  const open = () => { const s = g0.current; if (s.won) return; if (list[s.n].es !== "abre") { replay.current(); return; } s.opened = performance.now() / 1000; for (let i = 0; i < 18; i++) s.spark.push({ x: s.chest, y: -50, vx: Math.cos(i * 1.7) * 130, vy: -140 - (i % 5) * 50, t: 0 }); sfx("coin"); hit.current(); };
  // Use the same moving centers for painting and tapping, including after rotation.
  const reach = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault(); notifyUserGesture();
    const rect = e.currentTarget.getBoundingClientRect(), s = g0.current, m = objective.current;
    if (s.won || s.n !== m.step) return;
    const x = (e.clientX - rect.left) * w / rect.width, y = (e.clientY - rect.top) * h / rect.height;
    if (Math.hypot(x - m.x, y - m.y) > m.radius) { replay.current(); return; }
    const act = list[s.n].es;
    if (goal(act)) s.target = act === "derecha" ? 1 : -1;
    else if (act === "salta") jump();
    else if (act === "abre") open();
  };
  const hand = (name: string) => !won && word.es === name && <span aria-hidden className="meet-hand pointer-events-none absolute -top-10 right-1 z-10 text-[38px]">👆</span>;
  const u = wide ? Math.max(76, Math.min(104, h * 0.29)) : Math.max(72, Math.min(112, (w - 34) * 0.235)), tall = wide ? u : Math.min(u * 1.24, h * 0.155), lit = (x: string) => (!won && word.es === x ? "pal-lit" : "");
  const side = (d: number, e?: React.PointerEvent) => {
    e?.preventDefault(); notifyUserGesture();
    const s = g0.current;
    if (s.won) return;
    if (e?.isTrusted) e.currentTarget.setPointerCapture(e.pointerId);
    if (list[s.n].es === (d > 0 ? "derecha" : "izquierda")) s.target = d; // the step he is on NOW, not the one still painted: a double tap at the change sent him the wrong way for ever (28 Dec)
    else s.hold = d;
  }, lift = () => { g0.current.hold = 0; };
  const cell = (d: number, name: string) => <button aria-label={name} onClick={e => { if (!e.detail) { side(d); lift(); } }} className={`relative flex h-full flex-1 active:scale-95 items-center justify-center first:rounded-l-[26px] last:rounded-r-[26px] ${lit(name) && "meet-lit"} ${d > 0 ? "border-l-2 border-cyan-100/35" : ""}`} onPointerDown={e => side(d, e)} onPointerUp={lift} onPointerCancel={lift} onLostPointerCapture={lift} onContextMenu={(e) => e.preventDefault()}><Arrow turn={d * 90} px={u * 0.46} />{hand(name)}</button>;
  const key = (name: string, look: string, by: number, go: () => void, face: ReactNode) => <button aria-label={name} className={`relative flex touch-none select-none items-center justify-center rounded-[28px] border-2 ${look} ${lit(name)} active:scale-95`} style={{ width: u * by, height: tall, fontSize: u * 0.46 }} onClick={e => { if (!e.detail) { notifyUserGesture(); go(); } }} onPointerDown={(e) => { e.preventDefault(); notifyUserGesture(); go(); }}>{face}{hand(name)}</button>;
  return (
    <div data-meet="basics" data-now={word.es} className="absolute inset-0">
      <canvas ref={cv} className="absolute inset-0 touch-none" onPointerDown={reach} style={{ width: w, height: h }} />
      <button key={word.es} className={`meet-in absolute flex items-center gap-3 rounded-[28px] px-5 py-2 ${glass}`} style={wide ? (word.es === "derecha" ? { top: 10, left: 66 } : { top: 10, right: 76 }) /* never over the hero or his star */ : { top: 78, left: "50%", translate: "-50% 0" }} onClick={() => { notifyUserGesture(); replay.current(); }}>
        <Pic e={picOf(word)} px={wide ? 58 : 84} />
        <span className="text-left"><span data-own className="block whitespace-nowrap text-[34px] font-black leading-none">{word.es}</span>{wordEn() && <span data-en className="block whitespace-nowrap text-[19px] font-bold text-cyan-100">{english(word)}</span>}</span>
      </button>
      <div className="absolute bottom-0 left-0 right-0 flex items-end justify-between" style={{ padding: wide ? "0 14px 12px" : "0 8px 14px" }}>
        <div className={`flex touch-none select-none rounded-[28px] ${glass}`} style={{ width: u * 2.06, height: tall }}>{cell(-1, "izquierda")}{cell(1, "derecha")}</div>
        <div className="flex" style={{ gap: wide ? 12 : 8 }}>
          {key("abre", word.es === "abre" ? "border-amber-50 bg-amber-400/90" : glass, 1, open, "✋")}
          {key("salta", "border-emerald-50 bg-emerald-400/90 text-[#06281f]", 1.08, jump, <Arrow turn={0} px={u * 0.54} />)}
        </div>
      </div>
    </div>
  );
}

type Phase = "recap" | "basics" | "see" | "find" | "how";
function CallIcon() {
  const [phase, setPhase] = useState(voicePhase);
  useEffect(() => onVoicePhase(setPhase), []);
  return <span className="meet-speaker" data-voice={phase} aria-hidden>
    <svg viewBox="0 0 64 48" width="56" height="42" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 18H16L30 6V42L16 30H6Z" fill="#ffce5a" stroke="#ffe89c" />
      <path d="M39 17Q46 24 39 31 M46 11Q59 24 46 37 M53 5Q70 24 53 43" />
    </svg>
  </span>;
}
export function Meet({ lesson: L, onMet, onDone, onExit }: { lesson: Lesson; onMet: (word: Word) => void; onDone: () => void; onExit: () => void }) {
  const box = useRef<HTMLDivElement>(null), [size, setSize] = useState({ w: 393, h: 750 }), wide = size.w > size.h, en = wordEn();
  useLayoutEffect(() => { const b = box.current!, f = () => setSize({ w: b.clientWidth, h: b.clientHeight }); f(); return observeSize(b, f); }, []);
  useEffect(() => { warmPics([...L.basics, ...L.items, ...L.how].map(picOf)); }, [L]);
  // Refresher pictures are taught in "see", then tested in "recap".
  // Keep them out of the new-word quiz (a return pack can have many).
  const cards = useMemo(() => [...L.basics, ...L.items.filter(w => !L.pack || L.pack.fresh.includes(w))], [L]);
  const deck = useMemo(() => L.pack ? (cards.length===1 ? [cards[0], ...L.pack.words.filter(w=>w!==cards[0]).slice(0,1)] : cards) : distinct([...cards, ...learnedPictures()], Math.max(2, cards.length)), [cards]);
  const quiz = useMemo(() => deck.length >= 2 ? shuffle([...cards]) : [], [deck]);
  const previous = useRef<Word[]>([]), missed = useRef(new Set<string>()), locked = useRef(false);
  useEffect(() => { warmPics(deck.map(picOf)); }, [deck]);
  const order = useMemo(() => (["basics", "see", "find", "how", "recap"] as Phase[]).filter((p) => (p === "basics" ? L.basics.length : p === "see" ? L.items.length : p === "find" ? quiz.length : p==="recap" ? L.pack && L.pack.words.length>cards.length && L.pack.review.length : L.how.length)), [L, quiz]);
  const [phase, setPhase] = useState<Phase>(order[0]), [i, setI] = useState(0), [spoken, setSpoken] = useState(false), [off, setOff] = useState(false), [miss, setMiss] = useState<string | null>(null), [showAnswer, setShowAnswer] = useState(false), [lit, setLit] = useState(-1);
  const live = useRef(true), done = useRef(false);
  useEffect(() => { live.current = true; return () => { live.current = false; if (!done.current) stopSpeaking(); }; }, []);
  // finish/exit already stopped the lesson. A second stop on unmount would cut the game’s first call.
  // Completing or skipping a screen cannot grant credit. Only its own presentation can.
  const shown = useRef(new Set<string>());
  const introduce = (word: Word) => {
    if (!live.current || done.current || shown.current.has(word.id)) return;
    shown.current.add(word.id);
    onMet(word);
  };
  const exit = () => {
    if (done.current) return;
    done.current = true; stopSpeaking(); onExit();
  };
  const finish = () => {
    if (!live.current || done.current) return;
    if (![...L.basics, ...L.items].every(w => shown.current.has(w.id))) { exit(); return; }
    done.current = true; stopSpeaking(); onDone();
  };
  const next = (from: Phase) => { if (!live.current || done.current) return; const at = order.indexOf(from) + 1; if (at >= order.length) { finish(); return; } setI(0); setPhase(order[at]); };
  // (2) one new word at a time: said, then the hand asks for a touch; who only watches is taken on as well
  const item = L.items[Math.min(i, L.items.length - 1)];
  /** From the fourth stop on he also hears the word in a sentence. */
  // A returning child sees the picture first, with a chance to name it.
  // Keep the voice, image and ordinary tap timing. If they stay for the
  // repeat, a short recorded example can reuse already introduced words.
  const returning = !!item && !!L.pack && !L.pack.fresh.includes(item);
  const example = item && route() >= 3 ? sentenceOf(item.id) : undefined;
  const sx = !L.pack || (returning && example?.es.toLowerCase().match(/\p{L}+/gu)?.every(token => {
    const w = SPELLED.get(token);
    return token === item.es || (!!w && introduced(w));
  })) ? example : undefined;
  const use = item && /^ph-/.test(item.id) ? item : sx && sx.es.length <= 44 && hasClip(sx.es) ? sx : undefined; // (a sentence of the sentence game shows its own pieces)
  // A tap during the recording counts once, when the word has finished.
  const heard = useRef(false), queued = useRef(false), leaving = useRef(false);
  const take = () => {
    if (leaving.current || phase !== "see") return;
    if (!heard.current) { queued.current = true; return; }
    leaving.current = true;
    sfx("pop"); setOff(true);
    window.setTimeout(() => {
      if (!live.current) return;
      setOff(false);
      if (i + 1 < L.items.length) setI(i + 1); else next("see");
    }, 330);
  };
  const taker = useRef(take); taker.current = take;
  useLayoutEffect(() => {
    if (phase !== "see") return;
    heard.current = queued.current = leaving.current = false;
    setSpoken(false);
    let auto = 0, stop = () => {};
    const start = performance.now();
    const read = () => {
      if (picOf(item) && !picReady(picOf(item)) && performance.now() - start < 6000) {
        auto = window.setTimeout(read, 75); return;
      }
      stop = speak(item.es, () => {
        if (!live.current || done.current) return;
        introduce(item);
        setSpoken(true);
        heard.current = true;
        if (queued.current) { taker.current(); return; }
        auto = window.setTimeout(() => {
          if (leaving.current) return;
          heard.current = false;
          stop = speak(use?.es ?? item.es, () => {
            heard.current = true;
            if (queued.current) taker.current();
            else { const on = () => { if (reading()) auto = window.setTimeout(on, 300); else taker.current(); }; auto = window.setTimeout(on, 1300); }
          });
        }, use ? 500 : 1450);
      });
    };
    auto = window.setTimeout(read, 140);
    return () => { stop(); window.clearTimeout(auto); };
  }, [phase, i]);
  // (3) which one is it?
  const ask = quiz[Math.min(i, quiz.length - 1)];
  const grid = (n: number) => Math.min(n || 1, wide && n !== 4 ? 3 : 2);
  const options = useMemo(() => {
    if (phase !== "find") return [];
    const count = Math.min(deck.length, i < 2 ? i + 2 : deck.length);
    const group = shuffle([ask, ...shuffle(deck.filter(w => w !== ask)).slice(0, count - 1)]);
    if (group.every((w, j) => w === previous.current[j])) group.push(group.shift()!);
    return sided(group, w => w.es, grid(count));
  }, [phase, i, deck, ask]);
  const cols = grid(options.length);
  const rows = Math.max(1, Math.ceil(options.length / cols));
  const edge = Math.floor(Math.min((size.w - (wide ? 176 : 36) - (cols-1)*12)/cols, (size.h - (wide ? 32 : 166) - (rows-1)*12)/rows, 220));
  const pending = useRef<Word | null>(null), called = useRef(false), early = useRef(false);
  const [silent, setSilent] = useState(false), written = useRef(false); written.current = silent;
  const [visual, setVisual] = useState(false), [late, setLate] = useState(false); // the eye (what is meant, as a picture) comes when he asks for the word again or thinks for a while: first he listens
  useLayoutEffect(() => {
    if (phase !== "find") return;
    pending.current = null; called.current = early.current = heard.current = false;
    locked.current = false; setVisual(false); setLate(false); setSilent(false); setMiss(null); setShowAnswer(false);
    previous.current = options;
    let stop = () => {};
    const id = window.setTimeout(() => {
      called.current = true;
      stop = speak(ask.es, () => {
        if (!lineHeard()) { dumb(); return; }
        heard.current = true;
        if (pending.current) choose.current(pending.current);
      });
    }, 220);
    const dumb = () => { if (heard.current) return; pending.current = null; heard.current = true; setSilent(true); setLate(true); }; // a card touched before the word was there was a guess: it does not count
    const wait = window.setTimeout(() => { if (!lineHeard()) dumb(); }, DUMB), think = window.setTimeout(() => setLate(true), THINK);
    return () => { window.clearTimeout(id); window.clearTimeout(wait); window.clearTimeout(think); stop(); };
  }, [phase, i]);
  const pick = (w: Word) => {
    if (locked.current || done.current) return;
    notifyUserGesture();
    if (!heard.current) {
      if (!pending.current) early.current = !called.current || !lineHeard();
      pending.current ??= w;
      return;
    }
    locked.current = true;
    const right = w.id === ask.id;
    if (early.current || visual || written.current) L.pack?.help(ask); // guided matching is never listening evidence
    else if(L.pack) L.pack.practice(ask,right,options.length);
    else practiceChoice(ask.id, options.length, right && !missed.current.has(ask.id));
    const advance = () => {
      if (!live.current || done.current) return;
      if (i + 1 < quiz.length) setI(i + 1); else next("find");
    };
    if (!right) {
      if (!written.current) { missed.current.add(ask.id); if (!L.pack || L.pack.retryMiss(ask,"find")) quiz.push(ask); }
      setMiss(w.id); signalMiss();
      window.setTimeout(() => {
        if (!live.current || done.current) return;
        setMiss(null); setShowAnswer(true);
        speak(ask.es, () => window.setTimeout(advance, 650));
      }, MISS_MS);
      return;
    }
    sfx("good"); setShowAnswer(true); window.setTimeout(advance, 700);
  };
  const choose = useRef(pick); choose.current = pick;
  const repeat = () => {
    if (!heard.current || locked.current) return;
    heard.current = false;
    pending.current = null;
    speak(ask.es, () => {
      if (!live.current) return;
      heard.current = true;
      if (pending.current) choose.current(pending.current);
    });
  };
  // (4) how it is played: one picture after the other lights up with its word; later on the whole sentence
  const def = GAME_BY_ID[L.id];
  useEffect(() => {
    if (phase !== "how") return; let stop = () => {}, id = 0; setLit(-1);
    const say = (k: number) => { if (!live.current) return; if (k >= L.how.length) { setLit(99); id = window.setTimeout(()=>next("how"), 900); return; } setLit(k); stop = speak(L.how[k].es, () => { id = window.setTimeout(() => say(k + 1), 240); }); };
    id = window.setTimeout(() => say(0), 420); return () => { stop(); window.clearTimeout(id); };
  }, [phase]);

  const big = wide ? Math.min((size.h - 88) * 0.77, size.w * 0.34) : Math.min(size.w * 0.66, size.h * 0.4), step = order.slice(0, order.indexOf(phase)).length;
  const shelf = L.items.slice(0, phase === "see" ? i : L.items.length);
  // A word without a painting: its card says what it MEANS, here as in all games and on the paths. Its Spanish spelling on the card would only be matched letter by letter (29 Dec 2026).
  const pictured = (w: Word) => !!picOf(w) && !picFailed(picOf(w));
  const face = (w: Word, px: number) => w.es==="tengo" ? <Possession px={px}/> : pictured(w) ? <Pic e={picOf(w)} px={px} /> : <span className="flex items-center justify-center text-center font-black leading-tight text-indigo-700" style={{ width: px, height: px, fontSize: Math.max(px < 80 ? 9 : 17, px * Math.min(px < 80 ? 0.3 : 0.24, 1.5 / Math.max(5, ...meaning(w.en).split(" ").map((s) => s.length)))) }}>{meaning(w.en)}</span>;
  return (
    <div ref={box} data-page data-meet={phase==="recap"?undefined:phase} data-step={phase==="find"?i:undefined} data-now={phase === "see" ? item?.es : phase === "find" ? ask?.es : ""} className="absolute inset-0 z-50 overflow-hidden bg-[radial-gradient(circle_at_50%_36%,#2450a8,#0d1450_60%,#070d2b)]" style={{ fontFamily: '"Baloo 2","Nunito","Trebuchet MS",system-ui,sans-serif' }}>
      <style>{CSS}</style>
      {phase !== "basics" && <div aria-hidden className="pointer-events-none absolute inset-0" style={{
        background: `linear-gradient(#06153acc,#092050b8 60%,#061538e6),url("${artPic("bg/g1")?.src ?? ""}") center / cover`
      }} />}
      {phase==="recap" && L.pack && <Backpack pack={L.pack} width={size.w} height={size.h} finish={finish} />}
      {phase === "basics" && <FirstSteps list={L.basics} w={size.w} h={size.h} onStep={(word, last) => {
        if (last) S().basics = 1;
        introduce(word);
        if (last) next("basics");
      }} />}
      {phase === "see" && item && (
        <button key={item.id} data-word={item.es} data-peek-only className={`absolute inset-0 flex items-center justify-center ${wide ? "flex-row gap-[4vw] pb-[68px]" : "flex-col gap-3 pb-[13vh]"} ${off ? "meet-off" : "meet-in"}`} onClick={(e) => { notifyUserGesture(); if (!peeked(e)) take(); }}>
          <span className="relative flex items-center justify-center transition-transform active:scale-95 rounded-[36px] bg-white shadow-[0_0_60px_rgba(120,220,255,.55)]" style={{ width: big * 1.12, height: big * 1.12 }}>
            {ACT[item.es] ? <Demo es={item.es} px={big} /> : face(item, big)}
            {ACT[item.es] && picOf(item) && <span className="absolute left-2 top-2 rounded-2xl bg-sky-100 p-1"><Pic e={picOf(item)} px={big * 0.26} /></span>}
            {spoken && <span className="meet-hand absolute -bottom-3 -right-2 text-[52px]" aria-hidden>👆</span>}
          </span>
          <span data-peek style={{visibility:returning && !spoken && pictured(item) ? "hidden" : undefined}} className={wide ? "w-[43vw] text-left" : "w-[88vw] text-center"}>
            <Fit own text={item.es} max={wide ? 58 : 62} className="font-black leading-none text-white" />
            {en && pictured(item) && <span data-en className="mt-1 block text-[26px] font-bold text-cyan-200">{english(item)}</span>}
            {use && <span className={`mt-3 flex flex-col rounded-[22px] bg-[#0b1747]/60 px-3 py-2 ${wide ? "" : "items-center text-center"}`}><span className={`flex w-full ${wide ? "" : "justify-center"}`}><Strip tiles={pieces(use.es).map((p) => ({ ...p, help: p.word?.id === item.id ? 1 : (Math.min(1, help(p)) as 0 | 1) }))} wide={false} gold={item.es} size={0.86} /></span>{en && use.en && <span data-en className="mt-1 text-[15px] font-bold leading-tight text-cyan-200">{use.en}</span>}</span>}
          </span>
        </button>
      )}
      {phase === "find" && ask && (
        <div key={i} className={`meet-deal absolute inset-0 flex items-center justify-center gap-4 ${wide ? "pl-[60px] pr-2" : "flex-col pt-[64px] pb-[24px]"}`}>
          <div className={`flex shrink-0 items-center justify-center gap-2 ${wide ? "flex-col" : "flex-wrap"}`}>
            <button aria-label="Escuchar otra vez" className={`flex min-h-[56px] items-center justify-center rounded-[26px] px-3 active:scale-95 ${glass}`} onClick={() => { setLate(true); repeat(); }}><CallIcon /></button>
            <button aria-label="Ver la imagen" aria-pressed={visual} className={`grid h-14 w-16 place-items-center rounded-2xl bg-white text-3xl text-indigo-900 ${late || visual ? "" : "invisible"}`} onClick={() => { if (!locked.current) { pending.current = null; L.pack?.help(ask); setVisual(true); } }}>{visual ? face(ask, 46) : "👁️"}</button>
            {silent && !visual && <span className={wide ? "" : "flex basis-full justify-center"}><Written es={ask.es} wide={wide} /></span>}
          </div>
          <div className="grid gap-3" style={{gridTemplateColumns: `repeat(${cols}, ${edge}px)`}}>
            {options.map(w => (
              <button key={w.id} data-find={w.es} aria-label={meaning(w.en)} className={`flex items-center justify-center rounded-[22%] shadow-xl ${showAnswer && w.id === ask.id ? "meet-yes bg-emerald-200 ring-[5px] ring-emerald-400" : miss === w.id ? "meet-no bg-rose-200" : "bg-white active:scale-95"}`} style={{width: edge, height: edge}} onClick={() => pick(w)}>{face(w, edge * .88)}</button>
            ))}
          </div>
        </div>
      )}
      {phase === "how" && def && (
        <button aria-label="Jugar" className={`absolute inset-0 flex items-center justify-center ${wide ? "flex-row gap-[3vw] px-[3vw]" : "flex-col gap-6 px-[4vw]"}`} onClick={() => { notifyUserGesture(); finish(); }}>
          <span className="leading-none drop-shadow-[0_0_36px_rgba(80,220,255,.65)]"><Art n={`icon-${L.id}`} px={wide ? "38vmin" : "40vmin"} e={def.icon} /></span>
          <span className={`grid gap-2 ${!wide && L.how.length === 4 ? "grid-cols-2" : ""}`} style={wide || L.how.length !== 4 ? { gridTemplateColumns: `repeat(${L.how.length},auto)` } : undefined}>
            {L.how.map((w, k) => { const px = wide ? Math.min(size.h * 0.32, size.w * 0.1) : L.how.length === 4 ? size.w * 0.25 : size.w * 0.22; return (
              <span key={w.id} data-how={w.es} className={`flex flex-col items-center rounded-[22px] px-2 pb-1 pt-2 transition-all duration-200 ${lit === k ? "scale-110 bg-amber-100 ring-4 ring-amber-300" : k < lit ? "bg-white" : "bg-white/70"}`}>
                <Pic e={picOf(w)} px={px} /><span className="whitespace-nowrap font-black leading-tight text-slate-900" style={{ fontSize: Math.min(23, (px * 1.9) / Math.max(4, w.es.length)) }}>{w.es}</span>
                {en && rec(w.id).box < 3 && <span data-en className="whitespace-nowrap font-bold leading-tight text-slate-500" style={{ fontSize: Math.min(15, (px * 1.9) / Math.max(6, english(w).length)) }}>{english(w)}</span>}
              </span>); })}
          </span>
          <span className="flex h-[clamp(76px,20vmin,110px)] w-[clamp(76px,20vmin,110px)] shrink-0 items-center justify-center rounded-[34%] border-4 border-emerald-100 bg-emerald-500 text-[clamp(34px,9vmin,52px)] text-white shadow-[0_0_44px_rgba(16,201,138,.7)]">▶</span>
        </button>
      )}
      {/* what he has met so far, and the way on for whoever knows it */}
      {phase === "see" && <div className="pointer-events-none absolute bottom-[2.5vh] left-0 right-0 flex justify-center gap-2" style={{scale: Math.min(1, (size.w - 20) / (62 * L.items.length))}}>{L.items.map((w, k) => <span key={w.id} className={`flex h-[54px] w-[54px] items-center justify-center rounded-2xl ${k < shelf.length ? "bg-white" : "border-2 border-dashed border-cyan-100/50"}`}>{k < shelf.length ? face(w, 46) : null}</span>)}</div>}
      <button aria-label="Salir" className={`absolute left-2 top-[26px] flex h-[46px] w-[46px] items-center justify-center rounded-2xl text-[22px] font-black ${glass}`} onClick={exit}>✕</button>
      {phase === "how" && <button aria-label="Saltar la lección" data-skip className={`absolute right-2 top-[26px] flex h-[46px] w-[58px] items-center justify-center rounded-2xl text-[22px] font-black ${glass}`} onClick={() => { notifyUserGesture(); next("how"); }}>⏭</button>}
      <div className={`pointer-events-none absolute flex gap-2 ${wide ? "left-[25px] top-[88px] flex-col items-center" : "left-1/2 top-[42px] -translate-x-1/2"}`}>{order.length > 1 && order.map((p, k) => <span key={p} className={`rounded-full ${k === step ? "bg-amber-300" : k < step ? "bg-emerald-300" : "bg-white/35"}`} style={{ [wide ? "height" : "width"]: k === step ? 30 : 12, [wide ? "width" : "height"]: 12 }} />)}</div>
    </div>
  );
}

/** The train asks for every written word, including the little words inside a picture's caption.
 * Show the engine's actual sentence, in order, while its recording plays. No extra learning credit. */
export function SentenceCard({ line }: { line: string }) {
  const panel = useRef<HTMLDialogElement>(null), [open,setOpen] = useState(true);
  const parts = useMemo(() => pieces(line), [line]);
  useLayoutEffect(() => {
    const el = panel.current;
    if (!open || !el) return;
    // Use the existing help pause, including keyboard and controller input.
    document.body.dataset.palHelp = "sentence";
    el.showModal();
    const block = (e: KeyboardEvent) => e.stopImmediatePropagation();
    window.addEventListener("keydown", block, true);
    const start = performance.now();
    let heard = false, replayed = false;
    const unlisten = onVoicePhase(phase => { if (phase === "speaking" && performance.now()-start>100) heard = true; });
    const timer = window.setInterval(() => {
      const age = performance.now() - start;
      if (age >= 120 && voicePhase() === "speaking") heard = true;
      if (age < 6500 && (age < 350 || voicePhase() !== "idle")) return;
      // Closing a preceding lesson can cancel the game's first call.
      if (!heard && !replayed && hasClip(line)) { replayed = true; speakSpanish(line); return; }
      if (age >= 1450 && (heard || age >= 3000)) setOpen(false);
    }, 70);
    return () => {
      window.clearInterval(timer); unlisten(); window.removeEventListener("keydown", block, true);
      if (document.body.dataset.palHelp === "sentence") delete document.body.dataset.palHelp;
      el.close();
    };
  }, [open,line]);
  if (!open) return null;
  const count = parts.length;
  return <dialog ref={panel} data-page data-meet="sentence" data-now={line} data-line={line} onCancel={e=>e.preventDefault()}
    className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none overflow-hidden border-0 bg-[radial-gradient(circle_at_50%_36%,#2450a8,#0d1450_70%)] p-0 text-white outline-none">
    <div className="flex h-full items-center justify-center gap-[3vmin] p-[4vmin]">
      {parts.map((part,i)=>{
        const pic = part.pic || part.word?.emoji;
        return <div key={i} className="flex min-w-0 flex-1 flex-col items-center gap-[3vmin] text-center" style={{maxWidth:"55vh",animation:`pal-bob 2.2s ${i*.12}s ease-in-out infinite`}}>
          <div className="grid aspect-square w-full max-w-[44vh] place-items-center overflow-hidden rounded-[6vmin] bg-white shadow-xl">
            {part.es==="tengo" ? <Possession px={Math.floor(Math.min(innerWidth*.75/count,innerHeight*.37))}/> : pic ? <Pic e={pic} px={Math.floor(Math.min(innerWidth*.75/count,innerHeight*.37))} /> : <Art n="e-sound" px="70%" />}
          </div>
          <div className="w-full rounded-2xl bg-indigo-950/80 px-2 py-3">
            <div data-own className="break-words text-[clamp(17px,4.8vmin,34px)] font-black leading-tight text-amber-200">{part.es}</div>
            {wordEn() && <div data-en className="break-words text-[clamp(14px,3.6vmin,21px)] leading-tight text-sky-100">{part.en}</div>}
          </div>
        </div>;
      })}
    </div>
  </dialog>;
}


// Keep the other five cards spatially stable while the caught one flies away.
function Backpack({pack,width,height,finish}:{pack:Pack;width:number;height:number;finish:()=>void}) {
  const [deck]=useState(()=>new BackpackDeck(pack, width>height?3:2));
  // A pair of actions on an already familiar board. Decide once per
  // pack, independently of the target, so motion never points it out.
  const [acting]=useState(()=>{
    // The hero runs to show left or right. When running is itself
    // a possible choice, keep the arrows, even across refills.
    const running = pack.words.some(w => w.es === "corre");
    const familiar = deck.seats.filter(w => ACT[w.es] && rec(w.id).cue && !rec(w.id).refresh
      && !(running && goal(w.es)));
    return new Set(familiar.length >= 2 && !matchMedia("(prefers-reduced-motion: reduce)").matches
      ? familiar.slice(0,2) : []);
  });
  const [step,advance]=useState(0), [picked,setPicked]=useState<Word>();
  const [correcting,setCorrecting]=useState(false), [visual,setVisual]=useState(false), [late,setLate]=useState(false);
  const guided=useRef(false), called=useRef(false);
  const continueAfterMiss=useRef<(() => void) | null>(null);
  const [silent,setSilent]=useState(false), written=useRef(false); written.current=silent;
  const {line,seats}=deck, word=line[step], won=picked===word;
  const rejected=won||correcting ? undefined : picked;
  const count=pack.words.length-new Set(line.slice(step+Number(won))).size;
  const full=won && count===pack.words.length;
  const wide=width>height, cols=Math.min(wide?3:2,seats.length);
  const rows=Math.ceil(seats.length/cols);
  const edge=Math.floor(Math.min(212,(width-(wide?218:36))/cols-10,(height-(wide?20:160))/rows-10));
  const bag=useRef<HTMLDivElement>(null), ready=useRef(false), pending=useRef<Word|null>(null);
  const locked=useRef(false), timer=useRef(0), cancel=useRef(()=>{});
  const call=()=>{
    if(locked.current)return;
    ready.current=false;
    cancel.current();
    called.current=true;
    cancel.current=speak(word.es,()=>{
      if(!lineHeard()&&!written.current){dumb();return;}
      ready.current=true;
      if(pending.current) pick(pending.current);
    });
  };
  const dumb=()=>{if(ready.current)return; pending.current=null; ready.current=true; setSilent(true); setLate(true);};
  useLayoutEffect(()=>{
    ready.current=locked.current=called.current=false; pending.current=null; guided.current=false; setVisual(false); setLate(false); setSilent(false); continueAfterMiss.current=null;
    timer.current=window.setTimeout(call,130);
    const wait=window.setTimeout(()=>{if(!lineHeard())dumb();},DUMB), think=window.setTimeout(()=>setLate(true),THINK);
    return ()=>{cancel.current();window.clearTimeout(timer.current);window.clearTimeout(wait);window.clearTimeout(think);};
  },[step]);
  function pick(w:Word){
    if(locked.current)return;
    notifyUserGesture();
    if(!ready.current){
      if(!pending.current && (!called.current || !lineHeard())) guided.current=true;
      pending.current??=w;
      return;
    }
    locked.current=true;
    const hit=w===word;
    if(guided.current||written.current) pack.help(word);
    // A completed card stays visible as a distractor but can be ruled out.
    else pack.practice(word,hit,deck.choices,acting.has(word)?"action":undefined);
    if(!hit&&!written.current&&pack.retryMiss(word,"recap")) line.push(word);
    setPicked(w);
    const next=()=>{
      if(step+1===line.length){finish();return;}
      deck.advance(step);
      setPicked(undefined); setCorrecting(false); advance(step+1);
    };
    if(hit){
      sfx("coin");
      timer.current=window.setTimeout(()=>{
        if(step+1!==line.length){next();return;}
        sfx("good");
        timer.current=window.setTimeout(next,480);
      },560);
    } else {
      signalMiss();
      timer.current=window.setTimeout(()=>{
        setCorrecting(true);
        // The next prompt must not steal a tap meant for this correction.
        continueAfterMiss.current=next;
        cancel.current=speak(word.es);
      },MISS_MS);
    }
  }
  const card=(w:Word,n:number)=>acting.has(w)?<Demo es={w.es} px={n}/>:
    w.es==="tengo"?<Possession px={n}/>:w.emoji&&!picFailed(w.emoji)?<Pic e={w.emoji} px={n}/>:
    <span className="flex items-center justify-center text-center font-black text-indigo-900" style={{width:n,height:n,fontSize:Math.min(36,n*1.65/Math.max(4,...meaning(w.en).split(" ").map(x=>x.length)))}}>{meaning(w.en)}</span>;
  return <div data-meet="recap" data-now={word.es} data-step={step}
    className="absolute inset-0 flex items-center justify-center gap-4" style={{flexDirection:wide?"row":"column",paddingLeft:wide?68:0,paddingTop:wide?0:52}}>
    <style>{`
    @keyframes packFly{40%{scale:1.08;box-shadow:0 0 35px #ffe668}100%{translate:var(--dx) var(--dy);scale:.08;rotate:22deg;opacity:.08}}
    @keyframes packFull{0%{scale:.3;opacity:0}60%{scale:1.14;opacity:1}100%{scale:1;opacity:1}}
    @keyframes packBloom{0%{scale:.65;opacity:.1}65%{scale:1.06}100%{scale:1}}
    @keyframes packRay{from{opacity:1;transform:rotate(var(--turn)) translateY(-20px)}to{opacity:0;transform:rotate(var(--turn)) translateY(-99px)}}
    @keyframes packCatch{50%{scale:1.14;rotate:6deg;filter:drop-shadow(0 0 14px gold)}}`}</style>
    <div className="relative z-[3] flex shrink-0 items-center justify-center gap-4" style={{flexDirection:wide?"column":"row"}}>
      <div ref={bag} className="relative" style={{animation:won?"packCatch .32s .29s both":undefined}}>
        <svg viewBox="0 0 110 98" width="102" aria-hidden>
          <defs><linearGradient id="leather" x2="0" y2="1"><stop stopColor="#f6ae47"/><stop offset="1" stopColor="#a34315"/></linearGradient></defs>
          <g stroke="#522232" strokeWidth="4" strokeLinejoin="round">
            <path d="M40 21V13Q55 -4 70 13V21" fill="none" strokeWidth="8"/>
            <rect x="7" y="44" width="96" height="44" rx="12" fill="#ad501d"/>
            <rect x="16" y="16" width="78" height="77" rx="19" fill="url(#leather)"/>
            <path d="M16 41Q9 14 34 14H76Q101 14 94 41Q55 65 16 41" fill="#ffc451"/>
            <rect x="46" y="39" width="18" height="20" rx="5" fill="#fff496"/>
          </g>
          <path d="M25 21L25 53M85 21L85 53" stroke="#a44923" strokeWidth="7" strokeLinecap="round"/>
          <path d="M55 41l2 5 6 1-4 4 1 6-5-3-5 3 1-6-4-4 6-1Z" fill="#c87825"/>
          <rect x="22" y="68" rx="7" width="66" height="14" fill="#42203b"/>
          <rect x="24" y="70" rx="5" width={62*count/pack.words.length} height="10" fill="#53ffe1"/>
        </svg>
        <span className="absolute bottom-0 right-0 rounded-full bg-indigo-950 px-2 text-base font-bold text-white">{count}/{pack.words.length}</span>
        {full&&<svg viewBox="0 0 60 60" aria-hidden className="absolute -right-1 -top-1 h-14 w-14" style={{animation:"packFull .35s .42s both"}}>
          <circle cx="30" cy="30" r="26" fill="#00b68a" stroke="white" strokeWidth="4"/>
          <path d="M17 30l9 10 17-21" fill="none" stroke="white" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>}
        {won&&Array.from({length:full?24:12},(_,i)=><i key={i} className="pointer-events-none absolute left-1/2 top-1/2 rounded-full bg-yellow-100" style={{width:8,height:15,background:i%2?"#ffcd36":"#b5fff9",boxShadow:"0 0 9px gold",...{"--turn":i*(full?15:30)+"deg"},animation:full?"packRay .62s .3s both":"packRay .4s .2s both"}}/>)}
      </div>
      <div className={`flex shrink-0 justify-center gap-2 ${wide ? "flex-col items-center" : "flex-wrap"}`} style={wide ? undefined : { maxWidth: width - 160 }}>
        <button data-replay aria-label="Escuchar otra vez" className={"flex h-14 w-20 items-center justify-center rounded-full "+glass} onClick={()=>{notifyUserGesture();setLate(true);if(correcting)speakSpanish(word.es);else call();}}>
          {correcting ? <span aria-live="polite" className="w-full text-center font-bold text-white"><Fit own text={word.es} max={22} min={11} /></span> : <CallIcon/>}
        </button>
        <button aria-label="Ver la imagen" aria-pressed={visual} className={`grid h-14 w-16 place-items-center self-center rounded-2xl bg-white text-3xl ${late || visual || correcting ? "" : "invisible"}`} onClick={()=>{if(!locked.current){pending.current=null;guided.current=true;pack.help(word);setVisual(true);}}}>{visual || correcting ? card(word,46) : "👁️"}</button>
        {silent&&!visual&&!correcting&&<span className="rounded-2xl bg-[#0b1747]/65 px-1"><Written es={word.es} wide={wide} px={wide ? 118 : Math.min(190, width - 160)}/></span>}
      </div>
    </div>
    <div className="grid gap-[10px]" style={{gridTemplateColumns:"repeat("+cols+", "+edge+"px)"}}>
      {seats.map(w=><button key={w.es} data-match={w.es} aria-label={meaning(w.en)} disabled={!!picked && !correcting}
        onClick={e=>{
          if (correcting) {
            if (w === word) { const next = continueAfterMiss.current; continueAfterMiss.current = null; next?.(); }
            else speakSpanish(word.es);
            return;
          }
          const b=bag.current!.getBoundingClientRect(), c=e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.setProperty("--dx",b.x+b.width/2-c.x-c.width/2+"px");
          e.currentTarget.style.setProperty("--dy",b.y+b.height/2-c.y-c.height/2+"px");
          pick(w);
        }}
        className={"relative flex items-center justify-center bg-white active:scale-95"+(rejected===w?" meet-no":"")+(correcting && w===word?" ring-[6px] ring-emerald-400":"")}
        style={{width:edge,height:edge,borderRadius:edge*.2,boxShadow:rejected===w?undefined:"0 5px 0 #b6d6ef,0 10px 18px #05164066",
          zIndex:won&&w===word?2:undefined,animation:won&&w===word?"packFly .52s both":picked===w?undefined:"packBloom .25s both"}}>
        {card(w,edge*.89)}
        {correcting && w===word && <span data-correction={word.es} aria-hidden className="meet-hand absolute bottom-0 right-0 text-4xl">👆</span>}
      </button>)}
    </div>
  </div>;
}
