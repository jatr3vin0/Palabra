/**
 * Word bank for the quest world. Spanish + English come from the audited A0
 * packs (a0-packs.json) — never re-typed. The emoji/category table is the only
 * thing added here. A few extra A0 words (colours, animals, numbers) are
 * authored below in plain, certain Spanish.
 */
import packs from "~/content/packs/a0-packs.json";

export type Word = { id: string; es: string; en: string; emoji: string; cat: string };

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
  "río": ["🏞️", "naturaleza"], piedra: ["🪨", "naturaleza"], roca: ["🏔️", "naturaleza"],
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
  colores: { es: "los colores", en: "colours", emoji: "🎨" },
};

/** Simple present-tense sentences: [id, es, en]. */
export const PHRASES: Array<{ id: string; es: string; en: string }> = [
  { id: "ph-dios-amor", es: "Dios es amor", en: "God is love" },
  { id: "ph-casa-blanca", es: "Mi casa es blanca", en: "My house is white" },
  { id: "ph-tengo-pan", es: "Yo tengo pan", en: "I have bread" },
  { id: "ph-luz-buena", es: "La luz es buena", en: "The light is good" },
  { id: "ph-me-llamo", es: "Me llamo Ana", en: "My name is Ana" },
  { id: "ph-buenos-dias", es: "Buenos días madre", en: "Good morning, mother" },
  { id: "ph-tengo-agua", es: "Yo tengo agua", en: "I have water" },
  { id: "ph-gracias-dios", es: "Gracias Dios mío", en: "Thank you, my God" },
  { id: "ph-peregrino", es: "Yo soy un peregrino", en: "I am a pilgrim" },
  { id: "ph-camino-largo", es: "El camino es largo", en: "The road is long" },
];

type PackWordRaw = { id?: string; es: string; en: string };
const fromPacks: Word[] = [];
for (const pk of (packs as { packs: Array<{ words: PackWordRaw[] }> }).packs) {
  for (const w of pk.words) {
    const pic = PICS[w.es];
    if (!pic) continue;
    fromPacks.push({ id: w.id ?? w.es, es: w.es, en: w.en, emoji: pic[0], cat: pic[1] });
  }
}
const extras: Word[] = EXTRA.map(([es, en, emoji, cat]) => ({ id: es, es, en, emoji, cat }));

/** Friendly starter set first (a mix of categories), then everything else. */
const START = ["casa", "pan", "agua", "perro", "rojo", "árbol", "gato", "azul", "castillo", "oveja", "luz", "río"];
const seen = new Set<string>();
const merged: Word[] = [];
for (const w of [...fromPacks, ...extras]) {
  if (seen.has(w.es) || seen.has(w.emoji)) continue; // unique es AND unique picture
  seen.add(w.es);
  seen.add(w.emoji);
  merged.push(w);
}
export const ALL_WORDS: Word[] = [
  ...START.map((s) => merged.find((w) => w.es === s)).filter((w): w is Word => !!w),
  ...merged.filter((w) => !START.includes(w.es)),
];
export const BY_ID: Record<string, Word> = Object.fromEntries([...ALL_WORDS, ...NUMBERS].map((w) => [w.id, w]));
