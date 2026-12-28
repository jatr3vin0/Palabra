/**
 * THE SOUNDS (docs/SOUNDS.md). One mixer for games, roads and app. The Spanish voice is always on top: while it speaks everything here goes down by itself.
 * Real recordings (scripts/sfx/sounds.txt says where each one comes from), all in one file: public/sfx/sounds.bin, cut by data/sfx.json {name: [[from, length, note?], ...]}.
 *   sound("drum1")   sound("coin", { pitch: 2 })   sound("boom", { vol: 0.6, delay: 0.1, pan: -0.5 })
 * Every name has several takes that change by themselves, so nothing repeats like a machine.
 */
import table from "./data/sfx.json";
import { onVoicePhase } from "~/lib/voice";
import { S } from "./store";

export type SoundName = keyof typeof table;
/** vol 1 = as loud as it was made · pitch in half tones · delay in seconds · pan -1 left … 1 right */
export type SoundOpts = { vol?: number; pitch?: number; delay?: number; pan?: number };
type Take = [number, number, number?];
const TAKES = table as unknown as Record<string, Take[]>;
export const isSound = (n: string): n is SoundName => n in TAKES;
/** What was played lately, for the inspector. */
export const soundLog: Array<{ name: string; at: number }> = [];

let ac: AudioContext | null = null, bus: GainNode | null = null, file: ArrayBuffer | null = null;
let request: AbortController | null = null, away = false, retryAt = 0;
if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => {
    away = true;
    request?.abort();
    request = null;
    late.clear();
  });
  window.addEventListener("pageshow", () => {
    if (!away) return;
    away = false;
    if (ac && !file) warmSounds();
  });
}
const ready = new Map<string, Array<AudioBuffer | null>>(), turn = new Map<string, number>(), lastAt = new Map<string, number>();
let busy: number[] = [];
const where = (): string => ((window as unknown as { __HERO_BASE?: string }).__HERO_BASE || "/hero/").replace(/hero\/$/, "sfx/");
const DUCK = 0.36; // how loud the sounds are while the narrator speaks

/** Names a game asked for before the file was here: opened the moment it comes, so the first hit of a game is heard too. */
const wanted = new Set<string>();
/** Asked for while its recording was still being opened (30 to 100 ms the very first time): played the moment it is open, not lost. */
const late = new Map<string, { at: number; o: SoundOpts }>();
/** Fetches the file and opens the mixer; safe to call again and again. The first touch wakes it on a phone. */
export function warmSounds(): void {
  if (typeof window === "undefined" || away) return;
  if (!file && !request && performance.now() >= retryAt) {
    const current = request = new AbortController();
    fetch(`${where()}sounds.bin`, { signal: current.signal })
      .then(r => r.ok ? r.arrayBuffer() : Promise.reject(new Error(String(r.status))))
      .then(b => {
        if (request !== current) return;
        request = null;
        file = b;
        const w = [...wanted];
        wanted.clear();
        preload(w);
      }).catch(() => {
        if (request !== current) return;
        request = null;
        retryAt = performance.now() + 8000;
      });
  }
  if (ac) return;
  try {
    ac = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    // Like the voice, the sounds play although the switch at the side of an iPhone is on silent (they have their own button in the settings).
    const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession; if (session) session.type = "playback";
    bus = ac.createGain();
    const soft = ac.createDynamicsCompressor(); soft.threshold.value = -14; soft.ratio.value = 5; soft.attack.value = 0.004; soft.release.value = 0.16;
    bus.connect(soft).connect(ac.destination);
    onVoicePhase((p) => { if (ac && bus) bus.gain.setTargetAtTime(p === "speaking" ? DUCK : 1, ac.currentTime, p === "speaking" ? 0.03 : 0.14); });
    const wake = () => { if (ac && ac.state !== "running") void ac.resume(); };
    for (const e of ["touchend", "pointerup", "keydown"]) window.addEventListener(e, wake, { capture: true, passive: true });
  } catch { ac = null; }
}
/** The mixer itself (the music plays through it too: music.ts). */
export const mixer = (): AudioContext | null => ac;
/** Opens the recordings a game is about to need, so the first one is not late. */
export function preload(names: string[]): void { for (const n of names) for (let i = 0; i < (TAKES[n]?.length ?? 0); i++) open(n, i); }
let soon: string[] = [], soonTimer = 0;
/** Opens one take of everything else a game may play (its boom at the end, its gate): three at a time, so the start of the game stays smooth. Until then such a sound was silent the first time. */
export function preloadSoon(names: string[]): void {
  soon = [...names]; clearTimeout(soonTimer);
  const next = (): void => {
    if (!soon.length || away) return;
    if (file && ac) for (const n of soon.splice(0, 3)) if (TAKES[n]?.length) open(n, 0);
    soonTimer = window.setTimeout(next, file && ac ? 90 : 400);
  };
  if (typeof window !== "undefined") soonTimer = window.setTimeout(next, 500);
}
function open(name: string, i: number): AudioBuffer | null {
  if (!file || !ac) wanted.add(name);
  const got = ready.get(name) ?? ready.set(name, []).get(name)!;
  if (got[i] !== undefined || !ac || !file) return got[i] ?? null;
  got[i] = null;
  const [from, len] = TAKES[name][i];
  ac.decodeAudioData(file.slice(from, from + len)).then((b) => { got[i] = trim(b); const l = late.get(name); if (!l) return; late.delete(name); if (performance.now() - l.at < 280) sound(name, l.o); }).catch(() => { delete got[i]; });
  return null;
}
/** An mp3 begins with a breath of nothing (25 to 50 ms): away with it, or every hit comes late. */
function trim(b: AudioBuffer): AudioBuffer {
  const d = b.getChannelData(0); let peak = 0; for (let i = 0; i < d.length; i += 4) peak = Math.max(peak, Math.abs(d[i]));
  let k = 0; while (k < d.length && Math.abs(d[k]) < peak * 0.02) k++;
  k = Math.max(0, k - 40); if (!k || !ac) return b;
  const o = ac.createBuffer(1, Math.max(1, d.length - k), b.sampleRate); o.getChannelData(0).set(d.subarray(k)); return o;
}
/** Plays a recording. False: not there (yet), the caller may beep instead. */
export function sound(name: SoundName | string, o: SoundOpts = {}): boolean {
  if (!TAKES[name]) return false;
  if (typeof window === "undefined" || S().muted) return true;
  const now = performance.now();
  if (now - (lastAt.get(name) ?? -1e9) < 45 && !o.delay) return true; // twice in one moment is one sound
  warmSounds();
  const n = TAKES[name].length, k = ((turn.get(name) ?? Math.floor(Math.random() * n)) + 1) % n;
  const b = open(name, k) ?? ready.get(name)?.find((x) => x);
  if (!ac || !bus) return false;
  if (ac.state !== "running") {
    const context = ac;
    void context.resume().then(() => {
      if (context.state === "running" && performance.now() - now < 280) sound(name, o);
    }).catch(() => {});
    return true;
  }
  if (!b) { late.set(name, { at: now, o }); return true; }
  busy = busy.filter((t) => t > now);
  // Reserve the last two voices for the impacts and finish, even in a shower of coins.
  const accent = /^(boombig|warp|gong|giantfall|confetti|bell|levelup|cheer|thud|sparkle|wrong)$/.test(name);
  if (busy.length >= (accent ? 12 : 10)) return true;
  turn.set(name, k); lastAt.set(name, now);
  const src = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime + (o.delay ?? 0);
  src.buffer = b; src.playbackRate.value = 2 ** (((o.pitch ?? 0) + (o.pitch === undefined ? Math.random() * 0.7 - 0.35 : 0)) / 12);
  g.gain.value = o.vol ?? 1; busy.push(now + ((o.delay ?? 0) + b.duration) * 1000);
  if (o.pan && ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); src.connect(g).connect(p).connect(bus); } else src.connect(g).connect(bus);
  src.start(t);
  soundLog.push({ name, at: now }); if (soundLog.length > 400) soundLog.splice(0, 200);
  return true;
}
let walked = 0;
/** Steps of a hero who walks in the app's own places (the road map, the palace): call it every frame. */
export function walkSound(dt: number, on: boolean, ground: SoundName, vol = 0.34): void {
  if (!on) { walked = 0.2; return; }
  if ((walked += dt) > 0.3) { walked = 0; sound(ground, { vol }); }
}
/** A note of an instrument (note, harp, glock, bell, hand, kalimba), `midi` 60 = middle C: the take nearest to it, tuned. */
export function playNote(midi: number, name: SoundName = "note", o: SoundOpts = {}): boolean {
  const takes = TAKES[name]; let i = 0;
  takes.forEach((t, k) => { if (Math.abs((t[2] ?? 60) - midi) < Math.abs((takes[i][2] ?? 60) - midi)) i = k; });
  if (S().muted) return true;
  warmSounds();
  const b = open(name, i); if (!b || !ac || !bus || ac.state !== "running") return false;
  const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = b; src.playbackRate.value = 2 ** ((midi - (takes[i][2] ?? 60)) / 12); g.gain.value = o.vol ?? 1;
  src.connect(g).connect(bus); src.start(ac.currentTime + (o.delay ?? 0)); soundLog.push({ name, at: performance.now() }); return true;
}
/** Right answers climb a scale where every note fits every other one: the longer the streak, the higher. */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
export function rightSound(streak: number): boolean {
  const root = 67 + SCALE[Math.min(SCALE.length - 1, Math.max(0, streak - 1))];
  const ok = playNote(root); playNote(root + (streak % 3 === 0 ? 7 : 4), "note", { delay: 0.09, vol: 0.9 }); if (streak >= 3) sound("sparkle", { vol: 0.5, delay: 0.12 });
  return ok;
}
