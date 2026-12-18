// iPhone WebKit can require a fresh gesture for each new media element.
// Resume one game bus on Play and keep using it for the whole run.
import { getVoiceVolume } from "~/lib/voice";
import { S } from "../store";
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
type Request = { text: string; target: boolean; side?: Direction };
export function gameRadio(fallback: (text: string) => void) {
  let live = true,
    playing: Request | undefined,
    next: Request | undefined;
  let source: AudioBufferSourceNode | undefined;
  if (typeof window !== "undefined") {
    resume();
    window.addEventListener("pointerdown", resume, true);
    window.addEventListener("keydown", resume, true);
  }
  function done(r: Request) {
    if (!live || playing !== r) return;
    source?.disconnect();
    source = undefined;
    playing = undefined;
    const waiting = next;
    next = undefined;
    if (waiting) void start(waiting);
  }
  async function start(r: Request) {
    playing = r;
    const ctx = bus;
    let timeout: ReturnType<typeof setTimeout> | undefined;
    try {
      if (!ctx) throw Error();
      const buffer = await Promise.race([
        clip(ctx, r.text),
        new Promise<never>((_, fail) => {
          timeout = setTimeout(fail, 1400);
        }),
      ]);
      if (!live || playing !== r) return;
      if (ctx.state !== "running") throw Error();
      const node = ctx.createBufferSource(),
        gain = ctx.createGain();
      node.buffer = buffer;
      node.playbackRate.value = S().slow ? 0.8 : 1;
      gain.gain.value = getVoiceVolume();
      const pan = r.side && ctx.createStereoPanner ? ctx.createStereoPanner() : undefined;
      node.connect(gain);
      if (pan && r.side) {
        pan.pan.value = r.side * 0.82;
        gain.connect(pan).connect(ctx.destination);
      } else gain.connect(ctx.destination);
      node.onended = () => {
        gain.disconnect();
        pan?.disconnect();
        done(r);
      };
      source = node;
      node.start();
    } catch {
      if (live && playing === r) {
        fallback(r.text);
        done(r);
      }
    } finally {
      clearTimeout(timeout);
    }
  }
  function send(text: string, target = false, side?: Direction) {
    if (!live || !text) return;
    const r = { text, target, side };
    if (!playing) void start(r);
    else if (target || !next?.target) next = r;
  }
  function close() {
    live = false;
    next = undefined;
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
  return { send, close };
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
