/**
 * THE GENTLE START (owner, 26 Dec: "at the beginning of each game, level or path the new words are presented before the game... standardized; the instructions need to be taught
 * first, so they can understand the instructions"). One rule for the 55 games, all their levels and the 40 roads: nobody is asked or told a word he has not met.
 * lessonFor() says what this player meets now, Meet.tsx shows it: at most four things, an order he will hear (salta, agáchate) before a name, always with its picture.
 */
import { GAME_BY_ID } from "./games";
import { beginPractice, pool, rec, route, S, teachSet, weakWords, type Gear } from "./store";
import { isNew } from "./srs";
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
const unmet = (w: { id: string }): boolean => isNew(rec(w.id));
/** All the words on these boards are asked: so many he must have met before the first one. */
const NEED: Record<string, number> = { conecta: 6, parejas: 6, bandejas: 5 };
/** A sentence of the sentence game with a word in it that he has never met. */
const newWords = (p: { es: string }): Word[] => pieces(p.es).flatMap((q) => (q.word && unmet(q.word) ? [q.word] : []));
/** What this player should meet before this game or road; null = nothing, the game starts at once. */
export function lessonFor(id: string, o: { focus?: Word[] | null; road?: number; lost?: boolean } = {}): Lesson | null {
  beginPractice(id, o.road != null);
  const def = GAME_BY_ID[id], early = route() < 12;
  if (def?.exam) return null;
  const plan = o.road != null ? roadPlan(o.road) : null, all = plan ? orderWords(plan.orders.join(", ")) : howWords(id);
  const basics = plan && !S().basics ? words(BASICS.join(", ")) : [];
  // Replay the existing picture + voice lesson and its small find board.
  // Misses come first, then the controls for this activity and curriculum order.
  if (!basics.length && id !== "frases") {
    const source = o.focus && o.focus.length >= 5 ? o.focus : pool();
    const old = [...new Set([...all,...source])].filter(w => {
      const phase = rec(w.id).refresh;
      return w.emoji && (phase === "waiting" || phase === "retry");
    });
    const items: Word[] = [];
    for (const w of old.sort((a,b) => Number(rec(b.id).refresh === "retry") - Number(rec(a.id).refresh === "retry"))) {
      if (!items.some(o => clash(o,w))) items.push(w);
      if (items.length === 3) break;
    }
    if (items.length) return { id, road:o.road, basics, items, again:true, how: plan ? [] : howWords(id) };
  }
  const orders = all.filter((w, i) => unmet(w) && w.emoji && !basics.includes(w) && !all.slice(0, i).some((o) => unmet(o) && o.emoji === w.emoji)).slice(0, basics.length ? 0 : 2) /* da and entrega share a picture: never both at once */, room = (basics.length ? 3 : 4) - orders.length;
  const met = plan ? 9 : ALL_WORDS.filter((w) => w.emoji && !unmet(w)).length, must = Math.max(0, (NEED[id] ?? 4) - met - orders.length);
  if (id === "frases") { // the sentences themselves (the very first ones), or the one new word that is in them
    const first = PHRASES.filter((p) => /^ph-/.test(p.id)), short = first.filter((p) => p.es.split(" ").length <= 3), known = short.filter((p) => !unmet(p)).length;
    if (first.length && known < 3) return { id, basics, items: (short as Word[]).filter((p) => unmet(p) && p.emoji).slice(0, 3 - known), again: false, how: howWords(id) };
    if (!first.length) { const fresh = [...new Set(PHRASES.flatMap(newWords))].filter((w) => w.emoji).slice(0, 4); if (fresh.length) return { id, basics, items: fresh, again: false, how: (S().told?.[id] ?? 0) < 2 ? howWords(id) : [] }; }
  }
  let names = plan ? words(plan.words.join(", ")).filter((w) => unmet(w) && w.emoji && !orders.some((o) => clash(o, w))).slice(0, Math.min(basics.length ? 0 : o.road === 0 ? 3 : 2, room + Number(o.road === 0)))
    : o.focus && o.focus.length >= 5 ? o.focus.filter((w) => unmet(w) && w.es.length <= 18 && !orders.some((o) => o === w || o.emoji === w.emoji)).slice(0, room)
    : teachSet(Math.max(room, must) + orders.length, must ? must + orders.length : 0).filter((w) => !orders.some((o) => o === w || clash(o, w))).slice(0, Math.max(room, must)), again = false;
  if (!names.length && !orders.length && o.lost && early) { names = weakWords(8).filter((w) => w.emoji && rec(w.id).box === 0).slice(0, 3); again = names.length > 1; if (!again) names = []; } // he lost: the words that beat him, once more
  const how = !plan && def && ((S().told?.[id] ?? 0) < 2 || orders.length) ? howWords(id) : [];
  return basics.length || orders.length || names.length || how.length ? { id, road: o.road, basics, items: [...orders, ...names], again, how } : null;
}

/**
 * The sentences of the sentence game are made of words he has met: "Toca la puerta.", "Sube la colina." Each stands for one word of the list (its example sentence), so what he builds
 * counts for that word. Best first: every piece known; then one unknown piece, as long as there are fewer than six. With almost nothing met, the ten simplest sentences stay.
 */
const FIRST = PHRASES;
export function readyPhrases(voiced: (t: string) => boolean = hasClip): void {
  const got: { p: (typeof FIRST)[number]; odd: number }[] = [], seen = new Set<string>(), strange = (w?: Word) => !w || isNew(rec(w.id));
  for (const w of ALL_WORDS) {
    if (isNew(rec(w.id))) continue;
    const s = sentenceOf(w.id), n = s?.es.split(" ").length ?? 0; if (!s || n < 3 || n > 6 || s.es.length > 38 || seen.has(s.es) || !voiced(s.es)) continue;
    const ps = pieces(s.es), odd = ps.filter((p) => strange(p.word)).length; if (odd > 1 || odd >= ps.length) continue;
    seen.add(s.es); got.push({ p: { id: w.id, es: s.es, en: s.en, emoji: w.emoji || ps.find((p) => p.pic)?.pic }, odd });
  }
  const full = got.filter((x) => !x.odd), use = full.length >= 6 ? full : got;
  setPhrases(use.length >= 6 ? use.map((x) => x.p) : FIRST);
}
