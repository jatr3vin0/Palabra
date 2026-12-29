/**
 * Word bank for the quest world. Spanish + English come from the audited A0
 * packs (a0-packs.json) — never re-typed. The emoji/category table is the only
 * thing added here. A few extra A0 words (colours, animals, numbers) are
 * authored below in plain, certain Spanish.
 */
import { cues } from "./labels";
import packs from "~/content/packs/a0-packs.json";
import cur from "./data/curriculum.json";
import picsJson from "./data/pics.json";
import v5 from "./data/vocab5000.json";
import atlas from "./data/pictos-atlas.json";
import unclear from "./data/pics-unclear.txt?raw";
import sentencesBest from "./data/sentences-best.json";
import { VILLAGES } from "./villageData";
import { isOwn } from "./pictos";

/** `emoji` is "" for words with no honest picture: those are drilled with text-only questions. `u` = curriculum unit. */
export type Word = { id: string; es: string; en: string; /** the full English gloss, when `en` had to be shortened to fit on a game label */ enLong?: string; emoji: string; cat: string; say?: string; u?: string; /** station (route number 1–41) that teaches it */ st?: number };
export type Unit = { id: string; cefr: string; title: string; n: number; verse: { ref: string; text: string } | null; draft?: boolean };
export const MUNDO = "a0-mundo";

/** [emoji, category] for pack words that have an unambiguous picture. */
const PICS: Record<string, [string, string]> = {
  casa: ["🏠", "casa"], silla: ["🪑", "casa"], cama: ["🛏️", "casa"], ventana: ["🪟", "casa"],
  puerta: ["🚪", "casa"], moneda: ["🪙", "casa"], olla: ["🍲", "casa"], cesta: ["🧺", "casa"],
  pared: ["🧱", "casa"], llave: ["🔑", "casa"], tienda: ["🏪", "lugares"],
  verde: ["🟢", "colores"], blanco: ["⚪", "colores"],
  pan: ["🍞", "comida"], agua: ["💧", "comida"], sal: ["🧂", "comida"], miel: ["🍯", "comida"],
  leche: ["🥛", "comida"], queso: ["🧀", "comida"], huevo: ["🥚", "comida"], plato: ["🍽️", "comida"],
  uva: ["🍇", "comida"], fruta: ["🍎", "comida"], trigo: ["🌾", "comida"], "maíz": ["🌽", "comida"],
  campo: ["🌄", "naturaleza"], planta: ["🌱", "naturaleza"], "árbol": ["🌳", "naturaleza"],
  "río": ["🏞️", "naturaleza"], piedra: ["🪨", "naturaleza"], roca: ["🪨", "naturaleza"],
  hielo: ["🧊", "naturaleza"], serpiente: ["🐍", "animales"], camino: ["🛤️", "lugares"],
  castillo: ["🏰", "lugares"], ciudad: ["🏙️", "lugares"], bosque: ["🌲", "naturaleza"],
  lago: ["🛶", "lugares"], desierto: ["🏜️", "lugares"], colina: ["⛰️", "naturaleza"],
  cueva: ["🕳️", "lugares"], pantano: ["🐸", "lugares"], santuario: ["⛪", "lugares"],
  norte: ["⬆️", "lugares"], sur: ["⬇️", "lugares"], este: ["➡️", "lugares"], oeste: ["⬅️", "lugares"],
};

/** Extra A0 words (certain Spanish, concrete, picturable). */
const EXTRA: Array<[string, string, string, string]> = [
  // es, en, emoji, cat
  ["rojo", "red", "🔴", "colores"], ["azul", "blue", "🔵", "colores"], ["amarillo", "yellow", "🟡", "colores"],
  ["negro", "black", "⚫", "colores"], ["naranja", "orange", "🟠", "colores"], ["morado", "purple", "🟣", "colores"],
  ["perro", "dog", "🐶", "animales"], ["gato", "cat", "🐱", "animales"], ["oveja", "sheep", "🐑", "animales"],
  ["pez", "fish", "🐟", "animales"], ["caballo", "horse", "🐴", "animales"], ["vaca", "cow", "🐄", "animales"],
  ["león", "lion", "🦁", "animales"], ["paloma", "dove", "🕊️", "animales"], ["pájaro", "bird", "🐦", "animales"],
  ["luz", "light", "💡", "naturaleza"], ["sol", "sun", "☀️", "naturaleza"], ["luna", "moon", "🌙", "naturaleza"],
  ["estrella", "star", "⭐", "naturaleza"], ["flor", "flower", "🌷", "naturaleza"], ["fuego", "fire", "🔥", "naturaleza"],
  ["libro", "book", "📖", "casa"], ["corona", "crown", "👑", "casa"], ["espada", "sword", "🗡️", "casa"],
  ["barco", "boat", "⛵", "lugares"], ["puente", "bridge", "🌉", "lugares"], ["montaña", "mountain", "🗻", "naturaleza"],
];

/** Numbers 1–10 (own list — used by counting games, not by picture games). */
export const NUMBERS: Word[] = [
  ["uno", "one", "1️⃣"], ["dos", "two", "2️⃣"], ["tres", "three", "3️⃣"], ["cuatro", "four", "4️⃣"],
  ["cinco", "five", "5️⃣"], ["seis", "six", "6️⃣"], ["siete", "seven", "7️⃣"], ["ocho", "eight", "8️⃣"],
  ["nueve", "nine", "9️⃣"], ["diez", "ten", "🔟"],
].map(([es, en, emoji]) => ({ id: `n-${es}`, es, en, emoji, cat: "numeros" }));

export const CATS: Record<string, { es: string; en: string; emoji: string }> = {
  comida: { es: "la comida", en: "food", emoji: "🍞" },
  casa: { es: "la casa", en: "the home", emoji: "🏠" },
  naturaleza: { es: "la naturaleza", en: "nature", emoji: "🌳" },
  animales: { es: "los animales", en: "animals", emoji: "🐑" },
  lugares: { es: "los lugares", en: "places", emoji: "🏰" },
  colores: { es: "los colores", en: "colors", emoji: "🎨" },
};

/** Simple present-tense sentences: [id, es, en]. */
export let PHRASES: Array<{ id: string; es: string; en: string; emoji?: string }> = [
  { id: "ph-dios-amor", es: "Dios es amor", en: "God is love" },
  { id: "ph-casa-blanca", es: "Mi casa es blanca", en: "My house is white" },
  { id: "ph-tengo-pan", es: "Yo tengo pan", en: "I have bread" },
  { id: "ph-luz-buena", es: "La luz es buena", en: "The light is good" },
  { id: "ph-me-llamo", es: "Me llamo Juan", en: "My name is Juan" },
  { id: "ph-buenos-dias", es: "Buenos días madre", en: "Good morning, mother" },
  { id: "ph-tengo-agua", es: "Yo tengo agua", en: "I have water" },
  { id: "ph-gracias-dios", es: "Gracias Dios mío", en: "Thank you, my God" },
  { id: "ph-peregrino", es: "Yo soy un peregrino", en: "I am a pilgrim" },
  { id: "ph-camino-largo", es: "El camino es largo", en: "The road is long" },
];
/** The sentences for the next game: the ones this player can understand already (lesson.ts). */
export const setPhrases = (ps: typeof PHRASES): void => { PHRASES = ps; };

type PackWordRaw = { id?: string; es: string; en: string };
const fromPacks: Word[] = [];
for (const pk of (packs as { packs: Array<{ words: PackWordRaw[] }> }).packs) {
  for (const w of pk.words) {
    const pic = PICS[w.es];
    fromPacks.push(pic ? { id: w.id ?? w.es, es: w.es, en: w.en, emoji: pic[0], cat: pic[1], u: MUNDO } : { id: w.id ?? w.es, es: w.es, en: w.en, emoji: "", cat: "", u: MUNDO });
  }
}
const extras: Word[] = EXTRA.map(([es, en, emoji, cat]) => ({ id: es, es, en, emoji, cat, u: MUNDO }));

/** Friendly starter set first (a mix of categories), then everything else. */
const START = ["casa", "pan", "agua", "perro", "rojo", "árbol", "gato", "azul", "castillo", "oveja", "luz", "río"];
const seen = new Set<string>();
const merged: Word[] = [];
for (const w of [...fromPacks, ...extras]) {
  if (seen.has(w.es) || (w.emoji && seen.has(w.emoji))) continue; // unique es AND unique picture
  seen.add(w.es);
  if (w.emoji) seen.add(w.emoji);
  merged.push(w);
}
const mundo: Word[] = [
  ...START.map((s) => merged.find((w) => w.es === s)).filter((w): w is Word => !!w),
  ...merged.filter((w) => !START.includes(w.es)),
];
/** The team-authored ladder (A0 → A1 so far), in teaching order. Duplicates of picture words are skipped. */
const esSeen = new Set(mundo.map((w) => w.es.toLowerCase()));
/** Words met while exploring the villages: nouns with honest pictures (or vector art → text words). */
export const ALDEAS = "a0-aldeas";
const aldeas: Word[] = [];
for (const v of VILLAGES) {
  for (const o of v.objs) {
    const es = o.es.toLowerCase();
    if (esSeen.has(es) || (o.emoji && seen.has(o.emoji))) continue;
    esSeen.add(es);
    if (o.emoji) seen.add(o.emoji);
    aldeas.push({ id: o.es, es: o.es, en: o.en, emoji: o.emoji, cat: "", say: o.say, u: ALDEAS });
  }
}

const ladder: Word[] = [];
for (const w of (cur as { words: Array<{ id: string; es: string; en: string; say: string; u: string }> }).words) {
  if (esSeen.has(w.es.toLowerCase())) continue;
  esSeen.add(w.es.toLowerCase());
  ladder.push({ id: w.id, es: w.es, en: w.en, say: w.say, emoji: "", cat: "", u: w.u });
}
/** Survival greetings come right after the first picture words, so a beginner meets "hola" in the first minutes. */
const EARLY = ["hola", "buenos días", "buenas tardes", "buenas noches", "adiós", "hasta luego", "por favor", "gracias", "mucho gusto"];
const early = EARLY.map((e) => ladder.find((w) => w.es === e)).filter((w): w is Word => !!w);
const OLD_WORDS: Word[] = [...mundo.slice(0, START.length), ...early, ...mundo.slice(START.length), ...aldeas, ...ladder.filter((w) => !early.includes(w))];
// Pictures for the ladder: only words with an honest picture get one (see data/pics.txt); the rest are taught with sound + meaning.
const PIC_OF = picsJson as Record<string, string>;
for (const w of OLD_WORDS) if (!w.emoji) w.emoji = PIC_OF[w.es.toLowerCase()] ?? "";
/**
 * THE 5,000-WORD LIST (data/vocab5000.json, docs/VOCAB-5000.md) in teaching order, each word belonging to one station (`st`).
 * The audited A0–A1 words keep their original id / spoken form / unit / emoji so nothing already saved or voiced changes; every other word
 * gets an ARASAAC pictogram token (see pictos.ts) when one exists, else it is met as word + meaning.
 */
type V5 = { id: string; es: string; en: string; topic?: string; emoji?: string; u?: string; station: number; band: string };
const OLD_BY_ES = new Map(OLD_WORDS.map((w) => [w.es.toLowerCase(), w]));
const AT = atlas as unknown as Record<string, [number, number]>;
export const BAND_UNIT: Record<string, string> = { A1: "v-A1", A2: "v-A2", B1: "v-B1", B2: "v-B2" };
/** A long dictionary gloss ("to know (a fact), to know how") is cut to its first sense so it fits a game label; the full text stays in `enLong`. */
export function shortGloss(en: string, max = 26): string {
  if (en.length <= max) return en;
  for (const sep of [";", ","]) { const h = en.split(sep)[0].trim(); if (h.length >= 3 && h.length <= max) return h; }
  const cut = en.slice(0, max + 1).replace(/\s+\S*$/, "").replace(/[\s,;(]+$/, "");
  return cut.length >= 3 ? cut : en.slice(0, max);
}
/** Pictures that do not say their word: not shown (the word is asked with its meaning) until a new drawing enters the atlas. */
const UNCLEAR = new Set((unclear as string).split("\n"));
const LISTED: Word[] = (v5 as V5[]).map((r) => {
  const o = OLD_BY_ES.get(r.es.toLowerCase());
  const a = AT[r.id];
  const enFull = r.id==="carro" ? "car" : r.id==="castano" ? "brown (hair)" :
    r.id==="yacer" ? "to lie, to be situated" : r.id==="biblia" ? "Bible" : r.es === "este" ? "east" : /!$/.test(r.en) ? r.en : o?.en ?? r.en, /* an order is explained as an order: "abre" = "open!" */
    en = cues[r.id] ?? shortGloss(enFull); // "este" is taught as the direction, next to norte / sur / oeste
  const em = o?.emoji || r.emoji || "";
  return { id: o?.id ?? r.id, es: o?.es ?? r.es, en, ...(en !== enFull ? { enLong: enFull } : {}), say: o?.say, emoji: a ? `pic:${a[0]}:${a[1]}` : UNCLEAR.has(`${o?.es ?? r.es}|${em}`) ? "" : em, cat: o?.cat ?? r.topic ?? "", u: o?.u ?? r.u ?? BAND_UNIT[r.band], st: r.station };
});
/**
 * TWINS: "la llave" (stop 3) and "llave" (stop 5) are one word, not two. The first one stays; the other keeps only its spelling and its old card (store.ts), so nobody is taught the
 * same word twice. These four look alike but mean two things: perdón / el perdón, pueblo / el pueblo (the people), deber / el deber, la fuente (spring) / fuente (fountain).
 */
const TWO = new Set(["perdón", "pueblo", "deber", "fuente"]), first = new Map<string, Word>();
export const TWIN: Record<string, string> = {};
/** Every spelling of the list, with and without its article → the word. */
export const SPELLED = new Map<string, Word>();
export const ALL_WORDS: Word[] = LISTED.filter((w) => {
  const k = w.es.toLowerCase().replace(/^(el|la|los|las) /, ""), a = TWO.has(k) ? undefined : first.get(k);
  SPELLED.set(w.es, a ?? w); if (!SPELLED.has(w.es.toLowerCase())) SPELLED.set(w.es.toLowerCase(), a ?? w);
  if (!a) { first.set(k, w); return true; }
  TWIN[w.id] = a.id; if (!a.emoji) a.emoji = w.emoji;
  return false;
}).sort((a, b) => (a.st ?? 1) - (b.st ?? 1)); // the stops cut this list by place: a word added at the end of the file must stand at its own stop (29 Dec 2026: 183 words waited at the last one)
const PLAIN = new Map<string, string>(), plain = (es: string): string => es.toLowerCase().replace(/^(el|la|los|las|un|una) /, "").replace(/[¡!¿?.]/g, "").trim();
for (const w of ALL_WORDS) if (w.emoji && (!PLAIN.has(plain(w.es)) || isOwn(w.emoji))) PLAIN.set(plain(w.es), w.emoji);
/** The picture of a Spanish word wherever it is written (villages, phrases): the same painting as in the games. */
export const pictureOf = (es: string, old = ""): string => SPELLED.get(es)?.emoji || SPELLED.get(es.toLowerCase())?.emoji || PLAIN.get(plain(es)) || old;
const PHRASE_PIC: Record<string, string> = { "ph-dios-amor": "amor", "ph-casa-blanca": "casa", "ph-tengo-pan": "pan", "ph-luz-buena": "luz", "ph-me-llamo": "me llamo", "ph-buenos-dias": "buenos días", "ph-tengo-agua": "agua", "ph-gracias-dios": "gracias", "ph-peregrino": "peregrino", "ph-camino-largo": "camino" };
for (const p of PHRASES) p.emoji ??= pictureOf(PHRASE_PIC[p.id] ?? "");
/** One sense-checked example sentence per word (Tatoeba, CC BY 2.0 FR), spoken by the F5 voice; shown when a word is first met. */
const SENT = new Map<string, { es: string; en: string }>();
for (const r of v5 as V5[]) { const sx = (sentencesBest as Record<string, { es: string; en: string }>)[r.id]; if (sx) SENT.set(OLD_BY_ES.get(r.es.toLowerCase())?.id ?? r.id, sx); }
/** How rare a word is in everyday Spanish (1 = the most common); 0 = not counted (forms like "es", "tengo"). In a sentence the rarest word is the one it is about. */
const RARE = new Map((v5 as unknown as { es: string; rank?: number }[]).map((r) => [r.es.toLowerCase(), r.rank && r.rank < 99999 ? r.rank : 0]));
export const rarity = (es: string): number => RARE.get(es.toLowerCase()) ?? 0;
export const sentenceOf = (id: string): { es: string; en: string } | undefined => SENT.get(id);
export const allSentences = (): string[] => [...SENT.values()].map((x) => x.es);
export const UNITS: Unit[] = [
  { id: MUNDO, cefr: "A0", title: "Palabras de mi mundo", n: mundo.length, verse: null },
  { id: ALDEAS, cefr: "A0", title: "Aldeas del camino", n: aldeas.length, verse: null },
  ...(cur as { units: Unit[] }).units,
  ...Object.entries(BAND_UNIT).map(([b, id]) => ({ id, cefr: b, title: `Vocabulario ${b}`, n: ALL_WORDS.filter((w) => w.u === id).length, verse: null }) as Unit),
];
export const UNIT_BY_ID: Record<string, Unit> = Object.fromEntries(UNITS.map((u) => [u.id, u]));
/** Bands the product promises; only the ones with authored units are playable today. */
export const BANDS = ["A0", "A1", "A2", "B1", "B2", "C1", "C2"] as const;
export const BY_ID: Record<string, Word> = Object.fromEntries([...ALL_WORDS, ...NUMBERS].map((w) => [w.id, w]));
for (const [t, id] of Object.entries(TWIN)) BY_ID[t] ??= BY_ID[id];

/** The practice words that belong to a village (matched by Spanish or by picture, since duplicates were merged). */
export function wordsForVillage(id: string): Word[] {
  const v = VILLAGES.find((x) => x.id === id);
  if (!v) return [];
  const out: Word[] = [];
  for (const o of v.objs) {
    const w = SPELLED.get(o.es.toLowerCase()) ?? (o.emoji ? ALL_WORDS.find((x) => x.emoji === o.emoji) : undefined);
    if (w && !out.includes(w)) out.push(w);
  }
  return out;
}
