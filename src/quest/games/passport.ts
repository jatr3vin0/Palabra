import type { LessonId } from "./lessons";

// Rotate each family separately so quiet games get as much shelf space as action.
const shelves: LessonId[][] = [
  [
    "aventura",
    "carrera",
    "barriles",
    "tuberias",
    "comando",
    "capsulas",
    "escalada",
    "campanas",
    "excava",
    "selva",
    "aviones",
    "rayo",
    "comecocos",
    "calle",
    "nieve",
    "vuelo",
    "piramide",
    "hamburguesa",
    "pompas",
    "meteoros",
    "invasores",
    "arcoiris",
    "carriles",
    "justa",
    "misiles",
    "ciempies",
    "escuadron",
    "neon",
    "defensor",
    "tunel",
    "modulo",
  ],
  [
    "bloques",
    "columnas",
    "pildoras",
    "gemas",
    "burbujas",
    "zona",
    "empuja",
    "laberinto",
    "ladrillos",
    "serpiente",
    "piedras",
    "buscaminas",
    "bombas",
    "flipper",
    "bandejas",
    "honda",
  ],
  [
    "parejas",
    "deletrea",
    "frases",
    "conecta",
    "simon",
    "adivina",
    "crucigrama",
    "ahorcado",
  ],
];
export function featured(now = new Date()) {
  const day =
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000;
  return shelves.map((list) => list[day % list.length]);
}
const stops = [
  "Wicket Gate",
  "Interpreter’s House",
  "Hill Difficulty",
  "Palace Beautiful",
  "Valley of Humiliation",
  "Vanity Fair",
  "Delectable Mountains",
  "Beulah",
  "Celestial City",
];
type Card = {
  es: string;
  en: string;
  first: LessonId;
  visits: number;
  travelled: boolean;
};
type Book = { miles: number; uses: number; bridges: number; cards: Card[] };
export function passport(
  slot: number,
  id: LessonId,
  read: (key: string) => string | undefined,
  write: (key: string, value: string) => void,
  random: () => number,
) {
  const key = "passport.1." + slot;
  const today = featured(),
    factor = today.includes(id) ? 2 : 1;
  function load(): Book {
    try {
      const b = JSON.parse(read(key) || "null");
      if (
        b &&
        [b.uses, b.miles, b.bridges].every(
          (n) => Number.isSafeInteger(n) && n >= 0,
        ) &&
        Array.isArray(b.cards) &&
        b.cards.every(
          (c: Card) => typeof c?.es === "string" && typeof c.en === "string",
        )
      )
        return b;
    } catch {
      /* Corrupt local progress must not block a game. */
    }
    return { uses: 0, miles: 0, bridges: 0, cards: [] };
  }
  let book = load(),
    earned = 0,
    added = 0,
    crossed = 0,
    caches = 0;
  const gap = () => 120 - (book.miles % 120);
  function collect(es: string, en: string) {
    if (!es.trim()) return "";
    book = load();
    const card = book.cards.find((c) => c.es === es && c.en === en);
    let label = "";
    if (!card) {
      book.cards.push({ es, en, first: id, visits: 1, travelled: false });
      added++;
      label = "New card";
    } else {
      card.visits++;
      if (!card.travelled && card.first !== id) {
        card.travelled = true;
        book.bridges++;
        crossed++;
        label = "Bridge";
      }
    }
    book.uses++;
    // A map cache every six clean actions, including actions from previous games.
    let miles = factor;
    if (book.uses % 6 === 0) {
      const roll = random();
      miles += roll < 0.6 ? 2 : roll < 0.85 ? 4 : roll < 0.95 ? 6 : 10;
      caches++;
      if (!label) label = "Cache";
    }
    if (label === "Bridge") miles += 5;
    earned += miles;
    book.miles += miles;
    write(key, JSON.stringify(book));
    return label;
  }
  function summary() {
    const stage = Math.floor(book.miles / 120);
    return {
      ...book,
      earned,
      added,
      crossed,
      caches,
      today,
      factor,
      remaining: gap(),
      next: stops[stage % stops.length],
      stage,
      untilCache: 6 - (book.uses % 6),
    };
  }
  return { collect, summary, gap, factor };
}
