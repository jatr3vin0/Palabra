/**
 * THE MUSIC. One player for the app, the 55 games and the 40 roads: `music(place)` says where the player is, everything else happens here.
 * Pieces: scripts/music/pieces.txt (Kevin MacLeod, CC BY 4.0; the credit stands in the settings). Made by scripts/music/build.py, all as loud as the narrator (-20 LUFS).
 * The Spanish is always on top: 12 dB under the voice while playing, 23 dB under it while somebody speaks; it comes back slowly.
 * Whole pieces, a breath between them, another one of the same place next; a piece that was left goes on where it stopped. Leaving the app stops it at once.
 */
import { onVoicePhase } from "~/lib/voice";
import { mixer, warmSounds } from "./sound";
import { S } from "./store";

const LOUD = 0.25, UNDER = 0.07, BREATH = 5; // breath = seconds of quiet between two pieces
const PLACES: Record<string, string> = {
  map: "teller folk", village: "pippin thatched", palace: "lute queen", cross: "vale", city: "thaxted canon",
};
/** road (0 to 39) → its pieces: the land it goes to. */
const ROADS = ("oldroad folk|owl lament|pippin guild|desert bazaar|achaidh skye|marty builder|weasel marty|gaslamp plant|midnight owl|shore avalon|plant weasel|skye oldroad|vale skye|avalon teller|skye achaidh|enchanted shore|hero midnight|" +
  "hero achaidh|queen lute|owl midnight|lament midnight|owl lament|thatched folk|feast guild|guild feast|folk oldroad|builder weasel|bazaar desert|shore teller|magic oldroad|lament owl|skye vale|owl midnight|midnight lament|weasel marty|magic enchanted|avalon magic|enchanted canon|canon enchanted|vale canon").split("|");
/** game → its pieces: calm where the player thinks, lively where he runs. */
const GAMES: Record<string, string> = Object.fromEntries((
  "plant shore:conecta|folk oldroad:parejas|gaslamp builder:bandejas hamburguesa|celtic achaidh:aviones vuelo justa arcoiris|marty weasel:piedras excava|pippin guild:simon campanas|oldroad builder:frases|plant oldroad:ahorcado|" +
  "lute magic:laberinto|teller plant:empuja crucigrama|skye achaidh:escalada honda|enchanted shore:columnas gemas|plant builder:pildoras deletrea tuberias|celtic guild:carriles calle carrera|shore enchanted:burbujas pompas|" +
  "gaslamp plant:adivina modulo|weasel midnight:buscaminas tunel|bazaar desert:piramide|marty builder:bombas barriles|hero gaslamp:defensor escuadron zona misiles|guild builder:ladrillos bloques|achaidh skye:aventura|" +
  "gaslamp hero:invasores meteoros capsulas rayo|gaslamp celtic:neon flipper|marty gaslamp:comecocos|achaidh celtic:selva|hero achaidh:comando|folk marty:serpiente ciempies|frost teller:nieve").split("|").flatMap((x) => { const [p, g] = x.split(":"); return g.split(" ").map((id) => [id, p] as const); }));
/** The pieces of a place: "map", "palace", "road:12", "game:conecta"… */
export function piecesOf(place: string): string[] {
  const [k, v] = place.split(":"); return ((k === "road" ? ROADS[Number(v)] : k === "game" ? GAMES[v] : PLACES[k]) ?? "").split(" ").filter(Boolean);
}
/** The address of a piece (ahead.ts). */
export const musicAddress = (name: string): string => `${where()}${name}.mp3`;
export const musicOn = (): boolean => S().music !== false;

type Now = { name: string; src: AudioBufferSourceNode; gain: GainNode; at: number; from: number };
let place = "", bus: GainNode | null = null, now: Now | null = null, asked = 0, next = 0, away = false;
const open = new Map<string, AudioBuffer>(), left = new Map<string, number>(), heard = new Map<string, number>();
const where = (): string => ((window as unknown as { __HERO_BASE?: string }).__HERO_BASE || "/hero/").replace(/hero\/$/, "music/");

/** Where the player is. Call it as often as you like: nothing happens while the place stays the same. "" = quiet. */
export function music(p: string): void { if (p === place) return; place = p; plan(); }
/** The button in the settings. */
export function musicSwitch(): boolean { S().music = !musicOn(); plan(); return musicOn(); }

let loading: AbortController | undefined;
function cancelPending(): void {
  window.clearTimeout(next);
  asked++;
  loading?.abort();
  loading = undefined;
}
function plan(): void {
  if (typeof window === "undefined") return;
  const list = musicOn() && !away ? piecesOf(place) : [];
  if (now && list.includes(now.name)) return;
  cancelPending(); stop(list.length ? 0.9 : 0.25);
  if (list.length) next = window.setTimeout(() => void begin(list), 350); // a screen that only flashes by starts nothing
}
/** Out softly; where it was is remembered. */
function stop(sec: number): void {
  const ac = mixer(); if (!now || !ac) return; const n = now; now = null;
  left.set(n.name, n.from + (ac.currentTime - n.at)); n.src.onended = null;
  n.gain.gain.cancelScheduledValues(ac.currentTime); n.gain.gain.setTargetAtTime(0, ac.currentTime, sec / 4); n.src.stop(ac.currentTime + sec);
}
async function begin(list: string[]): Promise<void> {
  const my = ++asked, name = [...list].sort((a, b) => (heard.get(a) ?? 0) - (heard.get(b) ?? 0))[0];
  warmSounds(); const ac = mixer(); if (!ac) return;
  const controller = new AbortController();
  loading = controller;
  const b = await fetchPiece(name, controller.signal).catch(() => null);
  if (loading === controller) loading = undefined;
  if (my !== asked || now || away) return;
  if (!b) { next = window.setTimeout(() => void begin(list), 15000); return; } // no signal: the game goes on without music and asks again
  if (!bus) { bus = ac.createGain(); bus.gain.value = LOUD; bus.connect(ac.destination); onVoicePhase((p) => duck(p === "speaking")); }
  const src = ac.createBufferSource(), gain = ac.createGain(); let from = left.get(name) ?? 0; if (from > b.duration - 12) from = 0;
  src.buffer = b; gain.gain.setValueAtTime(0, ac.currentTime); gain.gain.linearRampToValueAtTime(1, ac.currentTime + (from ? 1.6 : 0.4)); src.connect(gain).connect(bus); src.start(ac.currentTime, from);
  now = { name, src, gain, at: ac.currentTime, from }; heard.set(name, performance.now());
  src.onended = () => { if (now?.src !== src) return; now = null; left.delete(name); heard.set(name, performance.now()); const l = musicOn() && !away ? piecesOf(place) : []; if (l.length) next = window.setTimeout(() => void begin(l), BREATH * 1000); };
}
let ducked = false;
function duck(on: boolean): void {
  const ac = mixer(); if (!ac || !bus || on === ducked) return; ducked = on; const t = ac.currentTime;
  bus.gain.cancelScheduledValues(t); if (on) bus.gain.setTargetAtTime(UNDER, t, 0.06); else bus.gain.setTargetAtTime(LOUD, t + 0.5, 0.45); // half a second of patience: the next sentence often comes right away
}
/** One piece is about 0.8 MB on the way and 16 MB opened (24 kHz, one channel); only the last two stay open. */
async function fetchPiece(name: string, signal: AbortSignal): Promise<AudioBuffer> {
  const got = open.get(name); if (got) { open.delete(name); open.set(name, got); return got; }
  const r = await fetch(`${where()}${name}.mp3`, { signal }); if (!r.ok) throw new Error(String(r.status));
  const raw = await r.arrayBuffer(); let b: AudioBuffer;
  try { b = await new OfflineAudioContext(1, 1, 24000).decodeAudioData(raw.slice(0)); } catch { b = await mixer()!.decodeAudioData(raw); }
  open.set(name, b); while (open.size > 2) open.delete(open.keys().next().value!); return b;
}
if (typeof document !== "undefined") {
  // Safari can send pagehide without first hiding the document. Retire
  // the request before unloading, including the delayed start and retry.
  const hide = () => { away = true; cancelPending(); stop(0.05); };
  const seen = () => {
    if (document.visibilityState === "hidden") { hide(); return; }
    away = false; plan();
  };
  document.addEventListener("visibilitychange", seen);
  window.addEventListener("pagehide", hide);
  window.addEventListener("pageshow", seen);
}
/** For the inspector (scripts/inspect/music.cjs). */
export const musicState = () => ({ place, name: now?.name ?? "", level: bus?.gain.value ?? 0, own: now?.gain.gain.value ?? 0, sec: now && mixer() ? now.from + mixer()!.currentTime - now.at : 0, open: [...open.keys()], ducked });
