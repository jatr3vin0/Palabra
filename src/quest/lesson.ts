/**
 * THE GENTLE START (owner, 26 Dec: "at the beginning of each game, level or path the new words are presented before the game... standardized; the instructions need to be taught
 * first, so they can understand the instructions"). One rule for the 55 games, all their levels and the 40 roads: nobody is asked or told a word he has not met.
 * lessonFor() says what this player meets now, Meet.tsx shows it: up to six on roads and four in games, an order he will hear (salta, agáchate) before a name, always with its picture.
 */
import { GAME_BY_ID } from "./games";
import { beginPractice, pool, rec, S, introduced, lessonRoom, stageOf, type Gear } from "./store";

import teachJson from "./data/roads-teach.json";
import { clash } from "./clash";
import { ALL_WORDS, PHRASES, sentenceOf, setPhrases, SPELLED, type Word } from "./words";
import { orderWord, pieces } from "./gloss";
import { hasClip } from "~/lib/voice";

/** How each game is played, in words the player learns at the first stops (scripts/vocab/build5000/commands.txt). Every one has a picture and a recording: scripts/inspect/taught.cjs. */
export const HOW: Record<string, string> = {
  ladrillos: "mueve, golpea, puerta, castillo", calle: "esquiva, coche, salta, lleva", serpiente: "mueve, come, manzana, cuidado", empuja: "empuja, caja, estrella",
  laberinto: "busca, llave, esquiva, la bandera", parejas: "mira, toca, une, igual", conecta: "une, palabra, color", deletrea: "escucha, toca, letra",
  bandejas: "lleva, comida, rápido", simon: "escucha, mira, toca", frases: "escucha, toca, palabra", piedras: "apunta, salta, piedra",
  escalada: "salta, sube, montaña", carriles: "corre, salta, agáchate, gira", invasores: "mueve, dispara, casa", honda: "apunta, suelta, el gigante",
  aventura: "corre, salta, la bandera", comecocos: "corre, come, fruta", vuelo: "toca, vuela, cuidado", ahorcado: "escucha, toca, letra, el globo",
  carrera: "corre, esquiva, coche, recoge", escuadron: "vuela, dispara, atrapa", meteoros: "gira, dispara, roca", neon: "mueve, dispara, puerta",
  bloques: "mueve, gira, abajo", columnas: "une, tres, color", pildoras: "une, cuatro, color", gemas: "une, color, rompe",
  burbujas: "apunta, dispara, tres, color", barriles: "recoge, sube, salta, barril", tuberias: "salta, golpea, tortuga", comando: "corre, dispara, robot, ayuda",
  aviones: "vuela, recoge, baja, verde", rayo: "vuela, dispara, atrapa", campanas: "golpea, campana, búho", modulo: "mueve, suelta, cuidado",
  capsulas: "recoge, dispara, corazón", defensor: "vuela, ayuda, lleva, casa", tunel: "gira, baja, cuidado", ciempies: "dispara, esquiva, araña",
  justa: "vuela, golpea, recoge, huevo", piramide: "salta, pisa, color, esquiva", excava: "cava, ayuda, sube", hamburguesa: "camina, cruza, sube, hamburguesa",
  pompas: "dispara, atrapa, rompe", arcoiris: "salta, sube, el arcoíris", nieve: "lanza, empuja, nieve", selva: "sube, recoge, esquiva",
  zona: "escucha, apunta, dispara, torre", misiles: "toca, cielo, cuidado", bombas: "corre, busca, esquiva", buscaminas: "número, mira, toca, cuidado",
  adivina: "escucha, gira, letra, abre", crucigrama: "escucha, une, letra, sube", flipper: "izquierda, derecha, golpea, pelota",
};
/** What the player does with his thumbs on every road: learned by doing it, once, before the first road. */
export const BASICS = ["derecha", "izquierda", "salta", "abre"];

const BARE = new Map(ALL_WORDS.map((w) => [w.es.toLowerCase().replace(/^(el|la|los|las) /, ""), w] as [string, Word]).reverse()), byEs = (x: string): Word | undefined => SPELLED.get(x) ?? BARE.get(x);
const words = (list: string): Word[] => list.split(", ").map(byEs).filter((w): w is Word => !!w);
/** Orders mean what the voice means by them: "lanza" = throw, not the spear; "ayuda" = help!, not the help. */
const orderWords = (list: string): Word[] => list.split(", ").map((x) => orderWord(x) ?? byEs(x)).filter((w): w is Word => !!w);
export const howWords = (id: string): Word[] => orderWords(HOW[id] ?? "");
/** What each piece of the armor is called in one plain word: met before he gets the piece ("by the time they get a sword, they know what espada is"). */
const ARMOR: Record<Gear, string> = { belt: "cinturón", shoes: "calzado", breastplate: "coraza", shield: "escudo", helmet: "yelmo", sword: "espada" };
export const armorWord = (g: Gear): Word | undefined => byEs(ARMOR[g]);
type RoadPlan = { orders: string[]; words: string[] };
const ROADS = teachJson as unknown as Record<string, RoadPlan>;
export const roadPlan = (k: number): RoadPlan => ROADS[k] ?? { orders: [], words: [] };

export type Lesson = { id: string; road?: number; /** the four things his thumbs do, tried out one after the other */ basics: Word[]; /** met now, for the first time (or once more, `again`) */ items: Word[]; again: boolean; /** how the game is played, in pictures */ how: Word[] };
// The exact form matters. "Salta" and the infinitive can share a mastery card.
const FIRST = PHRASES;
const controls = [...new Set([...Object.keys(HOW).flatMap(howWords), ...words(BASICS.join(", "))])];
const forms = (ws: Word[]) => [...new Map(ws.map(w => [w.es, w])).values()];
export function distinct(ws: Word[], n: number): Word[] {
  const out: Word[] = [];
  for (const w of ws) {
    if (out.length >= n) break;
    if (w.emoji && !out.some(o => o.id === w.id || clash(o, w))) out.push(w);
  }
  return out;
}
export function learnedPictures(): Word[] {
  return forms([...pool(), ...controls]).filter(w => w.emoji && introduced(w) && stageOf(w.id) > 0);
}
// Copy once at launch. No level-up, in-game encounter or stale mission can enlarge a running game.
export function lessonBank(id: string, focus?: Word[] | null): Word[] {
  if (id === "frases") return PHRASES.filter(p => introduced(p) || !p.id.startsWith("ph-")) as Word[];
  const learned = learnedPictures();
  const local = focus?.filter(w => introduced(w) && w.emoji && stageOf(w.id) > 0) ?? [];
  return distinct(local, 4).length === 4 ? local : forms([...local, ...learned]);
}
export function roadVocabulary(k: number): Word[] {
  const plan = roadPlan(k);
  return forms([...orderWords(plan.orders.join(", ")), ...words(plan.words.join(", ")), ...learnedPictures()]).filter(introduced);
}
export function lessonFor(id: string, o: { focus?: Word[] | null; road?: number; lost?: boolean } = {}): Lesson | null {
  const road = o.road != null;
  beginPractice(id, road);
  if (GAME_BY_ID[id]?.exam) return null;
  const plan = road ? roadPlan(o.road!) : null;
  const basics = plan && !S().basics ? words(BASICS.join(", ")) : [];
  const orders = plan ? orderWords(plan.orders.join(", ")) : howWords(id);
  const source = plan ? words(plan.words.join(", ")) : forms([...(o.focus ?? []), ...pool()]);
  const phrase = id === "frases";
  const controlsNeeded = orders.filter(w => !introduced(w) && !basics.some(b => b.es === w.es));
  const candidates = plan ? forms([...controlsNeeded.slice(0, Math.max(0, 2 - basics.length)), ...source, ...orders])
    : phrase ? [...FIRST].sort((a,b) => a.es.split(" ").length - b.es.split(" ").length) as Word[] : forms([...orders, ...source]);
  const known = phrase ? lessonBank(id) : learnedPictures();
  const minimum = road ? 0 : Math.max(0, 4 - distinct(known, 4).length);
  const limit = Math.max(minimum, Math.min(road ? 6 : 4, lessonRoom()));
  const refresh = candidates.filter(w => rec(w.id).refresh === "waiting" || rec(w.id).refresh === "retry")
    .sort((a, b) => Number(rec(b.id).refresh === "retry") - Number(rec(a.id).refresh === "retry"));
  const fresh = candidates.filter(w => !introduced(w) && w.es.length <= 22);
  const required = distinct([...basics, ...refresh], road ? 6 : Math.max(3, minimum));
  // First-ever game needs a playable board. Compare additions with existing
  // cards too when there are not yet four independent choices.
  const slots = Math.max(required.length, limit);
  const batch = [...basics, ...required.filter(w => !basics.includes(w))].slice(0, road ? 6 : 4);
  const support = distinct(known, 4);
  for (const w of fresh) {
    if (batch.length >= slots) break;
    if (!w.emoji || batch.some(o => w.id === o.id || clash(o, w))) continue;
    if (minimum && support.some(o => clash(o, w))) continue;
    batch.push(w);
  }
  const items = batch.filter(w => !basics.includes(w));
  if (!items.length && !basics.length) return null;
  const how = !plan && !phrase && !S().told?.[id] ? orders.filter(w => introduced(w) || items.includes(w)) : [];
  return { id, road: o.road, basics, items, again: !!refresh.length, how };
}
export function readyPhrases(voiced: (t: string) => boolean = hasClip): void {
  const got: { p: (typeof FIRST)[number]; odd: number }[] = [], seen = new Set<string>(), strange = (w?: Word) => !w || !introduced(w);
  for (const w of ALL_WORDS) {
    if (!introduced(w)) continue;
    const s = sentenceOf(w.id), n = s?.es.split(" ").length ?? 0; if (!s || n < 3 || n > 6 || s.es.length > 38 || seen.has(s.es) || !voiced(s.es)) continue;
    const ps = pieces(s.es), odd = ps.filter((p) => strange(p.word)).length; if (odd) continue;
    seen.add(s.es); got.push({ p: { id: w.id, es: s.es, en: s.en, emoji: w.emoji || ps.find((p) => p.pic)?.pic }, odd });
  }
  const use = got;
  setPhrases(use.length >= 6 ? use.map((x) => x.p) : FIRST);
}
