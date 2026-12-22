// iPhone WebKit can require a fresh gesture for each new media element.
// Resume one game bus on Play and keep using it for the whole run.
import { getVoiceVolume } from "~/lib/voice";
import type { GameCtx } from "../engine";
import { S } from "../store";
import { harmonize } from "./choir";
import { whisper } from "./whisper";
import { T } from "../spoken";
type Library = { manifest: { clips: { narrator: Record<string, string> } }; url: (file: string) => string };
let bus: AudioContext | undefined;
let library: Promise<Library> | undefined;
const decoded = new Map<string, Promise<AudioBuffer>>();
function catalog() {
  const boot = (window as Window & { __clipBoot?: Promise<Library> }).__clipBoot;
  return (library ??=
    boot ??
    fetch("/voice-clips/manifest.json")
      .then(async (res) => {
        if (!res.ok) throw Error("Audio unavailable");
        return { manifest: await res.json(), url: (file: string) => "/voice-clips/" + file };
      })
      .catch((err) => {
        library = undefined;
        throw err;
      }));
}
function resume() {
  try {
    bus ??= new AudioContext();
    if (bus.state !== "running") void bus.resume().catch(() => {});
  } catch {
    /* Browser without Web Audio. Use the existing player. */
  }
}
async function clip(ctx: AudioContext, text: string) {
  const lib = await catalog();
  const file = lib.manifest.clips.narrator[text];
  if (!file) throw Error("No recording");
  let ready = decoded.get(file);
  if (!ready) {
    if (decoded.size >= 32) decoded.delete(decoded.keys().next().value!);
    ready = fetch(lib.url(file))
      .then(async (response) => {
        if (!response.ok) throw Error("Unavailable recording");
        return ctx.decodeAudioData(await response.arrayBuffer());
      })
      .catch((err) => {
        decoded.delete(file);
        throw err;
      });
    decoded.set(file, ready);
  }
  return ready;
}
// Direction belongs to a single cue. Other prompts remain centered, even
// when a corridor closes before the next vocabulary clip has decoded.
export type Direction = -1 | 1;
export const voiceRate = (pace = 1) => (S().slow ? 0.8 : 1) * pace;
type CueValidity = (duration?: number) => boolean;
type Request = {
  text: string;
  target: boolean;
  briefing?: () => void;
  played?: () => void;
  valid?: CueValidity;
  started?: () => void;
  pace?: number;
  unavailable?: () => void;
  part?: number;
  side?: Direction;
};
const ownedRadios = new WeakMap<GameCtx, () => boolean>();
export function radioBusy(c: GameCtx) {
  return ownedRadios.get(c)?.() ?? false;
}
const ignoreCue = () => {};

// An obstacle already drawn on the board should never acquire a spoken
// instruction after the player has passed its reaction window.
export function timedCue(c: GameCtx, text: string, secondsUntilHazard: () => number) {
  const say = c.say as (
    text: string, played: () => void, valid: CueValidity,
    started?: () => void, pace?: number, unavailable?: () => void,
  ) => void;
  say.call(c, text, ignoreCue, (duration = 0) => secondsUntilHazard() >= duration + 0.3,
    undefined, undefined, ignoreCue);
}
export function gameRadio(
  fallback: (text: string, ended: () => void) => void | (() => void),
  crystalChains = false,
  whisperLine?: string,
  owner?: GameCtx,
) {
  let live = true,
    playing: Request | undefined,
    next: Request | undefined;
  let source: AudioBufferSourceNode | undefined;
  let cancelFallback: void | (() => void);
  if (owner) ownedRadios.set(owner, () => live && !!playing);
  // A delivery reward must survive a new target replacing a pending hint.
  const rewards: Request[] = [];
  if (typeof window !== "undefined") {
    resume();
    window.addEventListener("pointerdown", resume, true);
    window.addEventListener("keydown", resume, true);
  }
  function done(r: Request) {
    if (!live || playing !== r) return;
    source?.disconnect();
    source = undefined;
    cancelFallback = undefined;
    playing = undefined;
    r.briefing?.();
    const waiting = next?.target || !rewards.length ? next : rewards.shift();
    if (waiting === next) next = undefined;
    if (waiting) void start(waiting);
  }
  async function start(r: Request) {
    playing = r;
    const ctx = bus;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      if (r.valid && !r.valid()) return done(r);
      if (r.unavailable && getVoiceVolume() === 0) throw Error();
      if (!ctx) throw Error();
      const buffer = await Promise.race([
        clip(ctx, r.text),
        new Promise<never>((_, fail) => {
          timeout = setTimeout(fail, 1400);
        }),
      ]);
      if (!live || playing !== r) return;
      const speed = voiceRate(r.pace);
      if (r.valid && !r.valid(buffer.duration / speed)) return done(r);
      if (ctx.state !== "running") throw Error();
      const node = ctx.createBufferSource(), gain = ctx.createGain();
      // Keep the choir in tune with the instrument even in slow speech mode.
      node.buffer = r.text === whisperLine && !r.target
        ? whisper(ctx, buffer)
        : r.part && r.part > 0
          ? harmonize(ctx, buffer, r.part / speed)
          : buffer;
      // Raise only the three earned chain calls by one, two and three
      // semitones. Lesson words and the learner's slow setting stay intact.
      const semitones = r.part === -1 ? -3 : !crystalChains || r.target ? 0
        : r.text===T.duelDouble ? 1 : r.text===T.duelTriple ? 2 : r.text===T.duelAmazing ? 3 : 0;
      node.playbackRate.value = speed;
      if(semitones){
        if(node.detune) node.detune.value=100*semitones;
        else node.playbackRate.value*=2**(semitones/12);
      }
      gain.gain.value = r.part && S().muted ? 0 : getVoiceVolume();
      const pan = r.side && ctx.createStereoPanner ? ctx.createStereoPanner() : undefined;
      node.connect(gain);
      if (pan && r.side) {
        pan.pan.value = r.side * 0.82;
        gain.connect(pan).connect(ctx.destination);
      } else gain.connect(ctx.destination);
      node.onended = () => {
        gain.disconnect();
        pan?.disconnect();
        if (live && playing === r && (!r.valid || r.valid())) r.played?.();
        done(r);
      };
      source = node;
      node.start();
      r.started?.();
    } catch {
      if (live && playing === r) {
        if (!r.valid || r.valid()) {
          if (r.unavailable) r.unavailable();
          else {
            // A device voice or fallback clip still owns this lane until it ends.
            const cancel = fallback(r.text, () => done(r));
            if (playing === r) cancelFallback = cancel;
            return;
          }
        }
        done(r);
      }
    } finally {
      clearTimeout(timeout);
    }
  }
  function reward(
    text: string,
    played: () => void,
    valid?: CueValidity,
    started?: () => void,
    pace?: number,
    unavailable?: () => void,
  ) {
    if (!live || !text) return;
    if (unavailable && getVoiceVolume() === 0) {
      if (!valid || valid()) unavailable();
      return;
    }
    const r: Request = {
      text, target: false, played, valid, started, pace, unavailable,
    };
    if (playing) {
      // Input that waits for this cue can overlap decoding with the active
      // line. The new cue still waits its turn on the single voice channel.
      if ((started || unavailable) && bus) void clip(bus, text).catch(() => {});
      rewards.push(r);
    } else void start(r);
  }
  function send(text: string, target = false, side?: Direction, part?: number, valid?: CueValidity) {
    if (!live || !text) return;
    const r: Request = { text, target, side: part === -1 ? 1 : side, part, valid };
    if (!playing) void start(r);
    else if (target || !next?.target) next = r;
  }
  function brief(text: string, ended: () => void) {
    void start({ text, target: true, briefing: ended });
  }
  // A completed activity can discard its pending calls while a line that
  // has already started keeps ownership of the audio channel until it ends.
  function clearPending() {
    rewards.length = 0;
    next = undefined;
  }
  function close() {
    if (!live) return;
    live = false;
    if (owner) ownedRadios.delete(owner);
    clearPending();
    cancelFallback?.();
    cancelFallback = undefined;
    if (source) {
      source.onended = null;
      source.stop();
      source.disconnect();
    }
    if (typeof window !== "undefined") {
      window.removeEventListener("pointerdown", resume, true);
      window.removeEventListener("keydown", resume, true);
    }
  }
  return { send, brief, reward, clearPending, close };
}

// Bandejas keeps the main Spanish recording at its normal pace. Add quiet
// harmony underneath the returning customers, never over live orders.
export function marketHarmony() {
  const singing = new Set<AudioBufferSourceNode>();
  let generation = 0;
  async function sing(word: string, beat: number) {
    const audio = bus;
    if (!audio || audio.state !== "running" || S().muted) return;
    const turn = ++generation;
    try {
      const buffer = await clip(audio, word);
      if (turn !== generation || S().muted || audio.state !== "running") return;
      const shift = [0, 2, 4, 2, 0, -1, 0][beat % 7];
      for (const step of [-3, 4]) {
        const voice = audio.createBufferSource();
        const gain = audio.createGain();
        voice.buffer = buffer;
        voice.playbackRate.value = (S().slow ? 0.8 : 1) * Math.pow(2, (step + shift) / 12);
        gain.gain.value = getVoiceVolume() * 0.115;
        voice.connect(gain).connect(audio.destination);
        singing.add(voice);
        voice.onended = () => {
          singing.delete(voice);
          gain.disconnect();
          voice.disconnect();
        };
        voice.start(audio.currentTime + (step < 0 ? 0.042 : 0.075));
      }
    } catch {
      // The main call still goes through the game's normal speech fallback.
    }
  }
  return {
    sing,
    stop() {
      generation++;
      for (const source of singing) source.stop();
      singing.clear();
    },
  };
}

// Short, clocked notes rather than a timer that can outlive a paused game.
// Keep both voices on the same unlocked audio bus as the Spanish calls.
const dangerNotes = [293.66, 349.23, 440, 329.63, 293.66, 349.23, 466.16, 440];
export function pressureMusic() {
  let lead: OscillatorNode | undefined, bass: OscillatorNode | undefined;
  let upper: GainNode | undefined, lower: GainNode | undefined;
  function quiet(){
    for(const gain of [upper,lower]){
      if(!gain)continue;
      const now=gain.context.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0,now,.012);
    }
  }
  function stop(){
    quiet();
    if(lead)lead.stop(lead.context.currentTime+.06);
    if(bass)bass.stop(bass.context.currentTime+.06);
    lead=bass=undefined;
    upper=lower=undefined;
  }
  function note(o:OscillatorNode,g:GainNode,hz:number,volume:number,span:number){
    const now=o.context.currentTime;
    o.frequency.setValueAtTime(hz,now);
    g.gain.cancelScheduledValues(now);
    g.gain.setValueAtTime(.0001,now);
    g.gain.linearRampToValueAtTime(volume,now+.012);
    g.gain.exponentialRampToValueAtTime(.0001,now+span);
  }
  function pulse(i:number,span:number){
    if(S().muted){quiet();return}
    if(!bus||bus.state!=="running")return;
    if(!lead||!bass||!upper||!lower){
      lead=bus.createOscillator();
      bass=bus.createOscillator();
      upper=bus.createGain();
      lower=bus.createGain();
      lead.type="triangle";
      upper.gain.value=lower.gain.value=0;
      lead.connect(upper).connect(bus.destination);
      bass.connect(lower).connect(bus.destination);
      lead.start();
      bass.start();
    }
    note(lead,upper,dangerNotes[i%8],i%4===0?.047:.033,.72*span);
    if(!(i%2))note(bass,lower,i%8<4?146.83:116.54,.055,1.25*span);
  }
  return {pulse,quiet,stop};
}


// Reuse the unlocked game bus. A new context made during playback can
// remain suspended on a phone even though narration is already playing.
export function chimeBus(){
  return bus?.state==="running" ? bus : undefined;
}
