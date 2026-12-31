import { clipAddress, hasClip, primeVoice } from "~/lib/voice";
import { clash } from "../clash";
import exams from "../data/exams.json";
import { isOwn, picHere, preparePics } from "../pictos";
import { newCard, plan } from "../srs";
import { crossing as line } from "../spoken";
import { flushMastery, rec, record, S } from "../store";
import { mixer, preload, sound, warmSounds, type SoundName } from "../sound";
import { ALL_WORDS, BY_ID, SPELLED, type Word } from "../words";

import { guideUrl, takesByText } from "./guide";
import { camps } from "./path";
import { narration, promptUrl } from "./prompts";
export const locks = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 27];
export function mix<A>(items: A[]) {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function grade(word: Word, hit: boolean) {
  record(word.id, hit, false, 3, false, false, "picture");
  flushMastery();
}
const takes: SoundName[] = [
  "creak",
  "squish",
  "zap",
  "anvil",
  "drip",
  "guard",
  "metal",
  "stepwood",
  "punch",
  "chain",
  "wave",
  "bird",
  "warp",
  "wind",
  "sword",
  "whoosh",
  "woodbig",
  "plank",
  "stepstone",
  "sparkle",
  "page",
  "boombig",
  "boom",
  "fire",
  "land",
  "growl",
  "block",
  "ouch",
  "swoop",
  "magic",
  "gate",
  "key",
  "lock",
  "giantlaugh",
  "wrong",
  "power",
  "flap",
  "win",
  "draw",
  "jump",
  "swish",
  "thunder",
  "thud",
  "gong",
  "bell",
];
export class Speech {
  private guide?: AudioBuffer;
  private instructions?: AudioBuffer;
  private clips = new Map<string, AudioBuffer>();
  private playing: AudioBufferSourceNode[] = [];
  private until = 0;
  async prepare(texts: string[]) {
    const ac = mixer();
    if (!ac) throw Error("audio");
    const all = Array.from(new Set(texts));
    const tasks = fetch(promptUrl)
      .then((r) => r.arrayBuffer())
      .then((data) => ac.decodeAudioData(data))
      .then((b) => {
        this.instructions = b;
      });
    const dub = fetch(guideUrl)
      .then((r) => r.arrayBuffer())
      .then((buf) => ac.decodeAudioData(buf))
      .then((buffer) => {
        this.guide = buffer;
      })
      .catch(() => {});

    // The warning is local before the fight starts. A slow connection can never
    // turn it into an instruction that arrives after the blow.
    const worker = async () => {
      while (all.length) {
        const t = all.pop()!;
        const path = clipAddress(t);
        if (!path) throw Error("clip: " + t);
        const buf = await (await fetch(path)).arrayBuffer();
        this.clips.set(t, await ac.decodeAudioData(buf));
      }
    };
    await Promise.all([tasks, dub, ...Array.from({ length: 5 }, worker)]);
  }
  stop() {
    for (const a of this.playing) a.stop();
    this.playing = [];
    this.until = 0;
  }
  say(text: string, deep = false, ...next: string[]) {
    const ac = mixer();
    if (!ac) return;
    this.stop();
    let at = ac.currentTime;
    const gain = ac.createGain();
    gain.gain.value = S().muted ? 0 : 1;
    gain.connect(ac.destination);
    for (const t of [text, ...next]) {
      const prompt = narration.get(t);
      const cut =
        prompt ?? (this.guide ? takesByText.get((deep && t === line.warning ? "!" : "") + t) : undefined);
      const b = prompt ? this.instructions : cut ? this.guide : this.clips.get(t);
      if (!b) continue;
      const src = ac.createBufferSource();
      src.buffer = b;
      src.playbackRate.value = deep ? (cut ? 0.86 : 0.74) : 1;
      src.connect(gain);
      const start = cut?.[0] ?? 0,
        length = cut?.[1] ?? b.duration;
      src.start(at, start, length);
      if (deep) {
        const echo = ac.createGain();
        echo.gain.value = 0.18;
        const low = ac.createBiquadFilter();
        low.type = "lowpass";
        low.frequency.value = 930;
        const delay = ac.createDelay();
        delay.delayTime.value = 0.088;
        src.connect(low).connect(delay).connect(echo).connect(gain);
      }
      at += length / src.playbackRate.value + 0.08;
      this.playing.push(src);
    }
    this.until = at;
  }
  get busy() {
    return (mixer()?.currentTime ?? Infinity) < this.until;
  }
  fx(name: SoundName, vol = 1, pitch = 0, delay = 0) {
    sound(name, { vol: vol * (this.busy ? 0.34 : 0.84), pitch, delay });
  }
}
export async function lesson() {
  primeVoice();
  warmSounds();
  preload(takes);
  const audio = new Speech();
  for (let i = 0; i < 150 && !hasClip(line.play); i++) await new Promise((r) => setTimeout(r, 100));
  const pictured = ALL_WORDS.filter((w) => isOwn(w.emoji) && hasClip(w.es) && w.es.length <= 21);
  const learned = pictured.filter((w) => rec(w.id).right > 0);
  // A fresh branch preview has no past games. Give the planner a demonstration
  // pool without adding any right answers or imaginary lessons to the save.
  const demo = learned.length < 27;
  const bank = mix(demo ? pictured.slice(0, 68) : learned);
  const pool = bank.map((w) => w.id);
  const deliveries = camps.length - 1;
  const pick = (pool: string[], n: number, exclude: string[] = []) =>
    plan({
      n,
      exclude,
      pool,
      current: pool,
      cards: (id) => {
        const card = rec(id);
        return demo && !card.right && !card.wrong ? { ...newCard(), right: 1 } : card;
      },
      now: Date.now(),
    });
  // Use real portable things whenever the learner knows enough of them.
  // A narrower vocabulary can still send a picture tile to the right place.
  const goods =
    /^(?:(?:el|la) )?(?:pan|queso|leche|sal|huevo|miel|uva|agua|fruta|plátano|manzana|naranja|limón|tomate|cebolla|zanahoria|pera|pescado|galleta|pastel|taza|botella|corona|olla|cesta|campana|moneda|cinturón|hielo|flor|bota|piedra|libro|plato|cuchara|reloj|sombrero|espada|escudo|casco|zapato|vaso|lápiz|pelota|vela|lámpara|caja|bolsa|anillo|cuerda|cuchillo|tesoro|martillo|panecillo)$/i;
  const cargo = bank.filter((w) => goods.test(w.es)).map((w) => w.id);
  const items = pick(cargo.length >= deliveries ? cargo : pool, deliveries);
  const other = pick(pool, locks[0] + camps.length + deliveries, items);
  const questions = other.splice(locks[0] + camps.length);
  const targets = [...other, ...items.flatMap((id, i) => [id, questions[i]])].map((id) => BY_ID[id]);
  const options = (target: Word) => {
    const choices = [target];
    for (const w of mix(bank.slice(0, 27))) {
      if (choices.every((a) => a.id !== w.id && !clash(a, w))) choices.push(w);
      if (choices.length === 3) break;
    }
    if (choices.length < 3) throw Error("pictures");
    return mix(choices);
  };
  const rounds = targets.map((word) => ({ word, choices: options(word) }));
  const tasks = rounds.splice(locks[0] + camps.length);
  const verse = exams.A0.items.find((i) => i.reference === "Salmo 119:105 (RV1909)")!;
  const scripture =
    Math.random() < 0.68 ? verse : exams.A0.items.find((i) => i.reference === "Mateo 6:11 (RV1909)")!;
  const solution = SPELLED.get(scripture.es)!;
  const pictures = mix([
    solution,
    ...mix(
      scripture.options
        .slice(1)
        .map((es) => SPELLED.get(es)!)
        .filter((w) => w && isOwn(w.emoji)),
    ).slice(0, 2),
  ]);
  const tiles = [...[...rounds, ...tasks].flatMap((r) => r.choices), ...pictures].map((w) => w.emoji);
  await Promise.all([
    preparePics(tiles),
    audio.prepare([...Object.values(line), ...targets.map((w) => w.es), scripture.verse!, solution.es]),
  ]);
  if (!tiles.every(picHere) || pictures.length !== 3) throw Error("pictures");
  return { audio, rounds, tasks, scripture, solution, pictures };
}
export type Lesson = Awaited<ReturnType<typeof lesson>>;
