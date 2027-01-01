/**
 * THE GENTLE START (owner, 26 Dec: "at the beginning of each game, level or path the new words are presented before the game... standardized; the instructions need to be taught
 * first, so they can understand the instructions"). One rule for the 55 games, all their levels and the 40 roads: nobody is asked or told a word he has not met.
 * lessonFor() says what this player meets now, Meet.tsx shows it: up to six on roads and four in games, an order he will hear (salta, agáchate) before a name, always with its picture.
 */
import { contextualForm } from "./context";
import { GAP, priority, recallGap } from "./srs";
import { gameRoom, Pack } from "./pack";
import { GAME_BY_ID } from "./games";
import { beginPractice, metForms, introQueue, pool, rec, S, introduced, lessonRoom, stageOf, type Gear } from "./store";

import teachJson from "./data/roads-teach.json";
import { clash } from "./clash";
import { ALL_WORDS, BY_ID, PHRASES, rarity, sentenceOf, setPhrases, SPELLED, TWIN, type Word } from "./words";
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
export const words = (list: string): Word[] => list.split(", ").map(byEs).filter((w): w is Word => !!w);
/** Orders mean what the voice means by them: "lanza" = throw, not the spear; "ayuda" = help!, not the help. */
export const orderWords = (list: string): Word[] => list.split(", ").map((x) => orderWord(x) ?? byEs(x)).filter((w): w is Word => !!w);
export const howWords = (id: string): Word[] => orderWords(HOW[id] ?? "");
/** What each piece of the armor is called in one plain word: met before he gets the piece ("by the time they get a sword, they know what espada is"). */
const ARMOR: Record<Gear, string> = { belt: "cinturón", shoes: "calzado", breastplate: "coraza", shield: "escudo", helmet: "yelmo", sword: "espada" };
export const armorWord = (g: Gear): Word | undefined => byEs(ARMOR[g]);
type RoadPlan = { orders: string[]; words: string[] };
const ROADS = teachJson as unknown as Record<string, RoadPlan>;
export const roadPlan = (k: number): RoadPlan => ROADS[k] ?? { orders: [], words: [] };

/** The old words in the order in which lessons take them. Equal ones: the longest waiting first, never by chance, so that ahead.ts can fetch exactly these words for a day without signal. */
export function mostUrgent(ws: Word[], now = Date.now(), here = new Set<string>()): Word[] {
  const rank = (w: Word) => {
    const c = rec(w.id);
    // Keep a missed refresher in front. Otherwise, give a struggling
    // card time to rest before putting it above the next due one.
    const due = c.due <= now;
    const resting = !!c.wrong && !c.streak && now - c.last < 10 * 60000;
    if (!c.refresh && recallGap(c,now) < GAP[0]) return -3e5 + priority(c,now,0);
    const unchecked = !c.right && !c.wrong;
    return (c.refresh === "retry" ? 2e6 : c.refresh ? 1e6 : 0)
      + (unchecked ? 2e5 : resting ? -1e5 : due && c.wrong && !c.streak ? 1e5 : 0) + (due ? 1e4 : 0)
      + (here.has(w.id) ? 1000 : 0) + priority(c, now, 0);
  };
  return ws.map((w) => ({ w, r: rank(w), due: rec(w.id).due })).sort((a, b) => b.r - a.r || a.due - b.due || (a.w.id < b.w.id ? -1 : 1)).map((x) => x.w);
}
export type Lesson = { pack?: Pack; id: string; road?: number; /** the four things his thumbs do, tried out one after the other */ basics: Word[]; /** met now, for the first time (or once more, `again`) */ items: Word[]; again: boolean; /** how the game is played, in pictures */ how: Word[] };
// The exact form matters. "Salta" and the infinitive can share a mastery card.
const FIRST = PHRASES;
export const controls = [...new Set([...Object.keys(HOW).flatMap(howWords), ...words(BASICS.join(", "))])];
const forms = (ws: Word[]) => Array.from(ws.reduce((m,w)=>m.has(w.es)?m:m.set(w.es,w),new Map<string,Word>()).values());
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
// A level offers a number of answer slots. A short bank can recur within those
// slots, but increasing the level must never admit an extra word mid-run.
export function levelRoom(id: string, level: number, road?: number) {
  if (road != null) return road === 0 ? 16 : 18;
  const def = GAME_BY_ID[id];
  if (!def) return 8;
  return gameRoom(def,level);
}
function known(w:Word) {
  const c=rec(w.id);
  return introduced(w) || (!c.lesson?.length && !!(c.right || c.wrong));
}
const usable=(w:Word)=>!!w.es && w.es.length<=22 && (!hasClip("hola") || hasClip(w.es));
const date=/^(el |la )?(lunes|martes|miércoles|jueves|viernes|sábado|domingo|enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|octubre|noviembre|diciembre|hoy|ayer|mañana|calendario|fecha|semana|mes|día|año|reloj|hora|minuto|segundo)$/;
function fits(w:Word, list:Word[]) {
  return list.every(v=>v.id!==w.id && !clash(v,w) && !(date.test(w.es)&&date.test(v.es)));
}
/** The picture of a sentence: what it is about = its rarest word with a painting ("Mi cinturón es blanco": the belt, not the boy of "mi"; it took the first one before, 28 Dec 2026). */
export const lineArt=(p:{es:string;emoji?:string},parts:Word[]):string=>p.emoji || parts.filter(w=>w.emoji).sort((a,b)=>rarity(b.es)-rarity(a.es))[0]?.emoji || "";
// The train's cargo is its actual tokens, including function words. Only
// choose whole, recorded lines that fit together inside the learning budget.
// Compile only the static language. Clip availability, history and
// remaining room always come from this visit and this learner.
export function trainMaterial() {
  const tokens=(line: string)=>line.toLowerCase().replace(/[^\p{L}\s]/gu,"").trim().split(/\s+/);
  // Prefer related recordings when a small bank can cover two whole sentences.
  const overlap=(es:string)=>Math.max(...FIRST.filter(p=>p.es!==es).map(p=>
    tokens(p.es).filter(w=>tokens(es).includes(w)).length));
  const candidates=[...FIRST.slice().sort((a,b)=>overlap(b.es)-overlap(a.es)),...ALL_WORDS.flatMap(w=>{
    const line=sentenceOf(w.id);
    return line && line.es.length<=38 ? [{...line,id:"ph-"+w.id}] : [];
  })];
  return candidates.flatMap(p=>{
    const names=tokens(p.es);
    if(names.length<3 || names.length>6) return [];
    const parts=names.map(name=>contextualForm(p.es,name) ?? SPELLED.get(name)).filter((w):w is Word=>!!w);
    if(parts.length!==names.length || parts.some((w,i)=>w.es.toLowerCase()!==names[i])) return [];
    return [{p,parts,key:names.join(" ")}];
  });
}
let material: ReturnType<typeof trainMaterial> | undefined;
function trainPack(room:number, allowance:number) {
  const list:Word[]=[], fresh:Word[]=[], sentences:Pack["sentences"]=[];
  const used=new Set<string>();
  const age=new Map((S().lines ?? []).map((es,i)=>[es,i]));
  const candidates=material ??= trainMaterial();
  // Unattempted lines come first, then the least recently attempted.
  const ordered=age.size ? candidates.slice().sort((a,b)=>(age.get(a.p.es)??-1)-(age.get(b.p.es)??-1)) : candidates;
  for(const {p,parts,key} of ordered) {
    if(list.length>=room || sentences.length>=room) break;
    if(used.has(key) || (hasClip("hola")&&!hasClip(p.es)) || !parts.every(usable)) continue;
    // A pack indexes played forms by spelling. Never put both senses on one board.
    if(parts.some(w=>list.some(v=>w.es===v.es && w.id!==v.id))) continue;
    const add=forms(parts).filter(w=>!list.includes(w));
    const unseen=add.filter(w=>!known(w));
    if(!add.length || list.length+add.length>room || fresh.length+unseen.length>allowance) continue;
    if(add.some((w,j)=>!fits(w,[...list,...add.slice(0,j)]))) continue;
    used.add(key);
    list.push(...add); fresh.push(...unseen);
    sentences.push({line:{...p,emoji:lineArt(p,parts),cat:"phrase"},parts});
  }
  return new Pack(room,list,fresh,sentences);
}
/** Every sentence the train can take at this level or the next one (it depends on how many new words fit in): ahead.ts fetches them for a day without signal. */
export const trainAhead = (level: number): { line: Word; parts: Word[] }[] => [level, level + 1].flatMap((l) => [0, 1, 2, 3, 4].flatMap((n) => trainPack(levelRoom("frases", l), n).sentences));
/** The known words that have waited a week or longer for their turn, the longest first: asked before, and only shown so far. A lesson keeps places for both; ahead.ts fetches the same ones for a day without signal. */
export function longWaiting(ws: Word[], now = Date.now()): { overdue: Word[]; waiting: Word[] } {
  const since = (w: Word) => { const c = rec(w.id); return c.right || c.wrong ? c.due : c.introducedAt ?? c.last; };
  const overdue: Word[] = [], waiting: Word[] = [];
  for (const w of ws) {
    const c = rec(w.id);
    if (!c.refresh && recallGap(c,now) >= GAP[0] && now - since(w) >= 7 * 86400e3) (c.right || c.wrong ? overdue : waiting).push(w);
  }
  const oldest = (a: Word, b: Word) => since(a) - since(b);
  return { overdue: overdue.sort(oldest), waiting: waiting.sort(oldest) };
}
/** Look up the saved form AND sense. A dictionary entry can share the
 * spelling of a command without having its meaning. Keep both eligible
 * for review, and let fits() keep them off the same board. */
export function reviewWords(): Word[] {
  const out: Word[] = [];
  for (const {id, es} of metForms(true)) {
    const match = (w?: Word) => w && w.es === es && (w.id === id || TWIN[w.id] === id);
    let w = BY_ID[id];
    if (!match(w)) {
      const other = orderWord(es);
      if (!other || !match(other)) continue;
      w = other;
    }
    out.push(w);
  }
  return out;
}
// A due picture after a week away needs its own presentation, even on
// a rematch. It stays in recap, separate from the small new-word quiz.
function needsPresentation(w: Word): boolean {
  const refresh = rec(w.id).refresh;
  return refresh === "waiting" || refresh === "retry";
}
export function lessonFor(id: string, o: { focus?: Word[] | null; road?: number; level?:number; boundary?: boolean; lost?: boolean; replay?:Pack } = {}): Lesson | null {
  const road = o.road != null;
  beginPractice(id,road);
  if(GAME_BY_ID[id]?.exam) return null;
  if(o.replay) {
    const pack = o.replay.again();
    return {id,road:o.road,basics:[],items:pack.review.filter(needsPresentation),how:[],again:true,pack};
  }
  const room=levelRoom(id,o.level??1,o.road);
  const plan=road ? roadPlan(o.road!) : undefined;
  const orders=plan ? orderWords(plan.orders.join(", ")) : howWords(id);
  const local=plan ? words(plan.words.join(", ")) : o.focus ?? [];
  const first=plan && !S().basics && !o.boundary ? words(BASICS.join(", ")) : [];
  const available=road ? pool() : introQueue();
  const unlocked=new Set(available);
  // Scan the collection only as far as necessary for a new word.
  // Review comes from the learner's actual cards, including old saves.
  function* candidates() {
    const used = new Set<string>();
    for (const group of [first, orders, local, available, controls, ALL_WORDS]) {
      for (const w of group) if (!used.has(w.es)) { used.add(w.es); yield w; }
    }
  }
  const count=o.boundary ? 0 : lessonRoom();
  const old=reviewWords().filter(usable);
  // A path-only replay starts *after* the lesson, with its own stored cards.
  // Never discard a card already introduced there because another resembles
  // it. The fork and flight choose their foils separately with distinctPictures.
  if(road && o.boundary) {
    const pending=ALL_WORDS.filter(w=>{
      const c=rec(w.id);
      return c.s && !c.right && !c.wrong && usable(w);
    }).sort((a,b)=>rec(b.id).last-rec(a.id).last);
    if(pending.length>=4) {
      const pack=new Pack(room,pending.slice(0,room),[]);
      return {id,road:o.road,basics:[],items:[],how:[],again:false,pack};
    }
  }
  const viable:Word[]=[];
  for(const w of old) if(fits(w,viable)){viable.push(w);if(viable.length===4)break;}
  // Start with enough different cards to play, even on an empty old save.
  // What his thumbs do on the road is always taught before his first road, however many words the games before it have brought (30 Dec 2026: three games come first now).
  const allowance=Math.min(room, Math.max(4-viable.length,first.filter(w=>!known(w)).length,Math.min(count,road ? Math.min(6,Math.floor(room/3)) : 4)));
  const fresh:Word[]=[], list:Word[]=[];
  const localIDs=new Set([...local,...orders].map(w=>w.id));
  const now=Date.now();
  const reviews=mostUrgent(old,now,localIDs);
  // Interleave commands with the objects of this particular place.
  function* newWords() {
    if (plan) {
      yield* first;
      yield* orders.flatMap((w,i)=>[w,...local.slice(i,i+1)]);
      yield* local;
      yield* available;
    }
    yield* candidates();
  }
  for(const w of newWords()) {
    if(fresh.length>=allowance) break;
    if((!w.emoji && !orders.includes(w) && (road || !unlocked.has(w)))||known(w)||!usable(w)||!fits(w,list)|| (viable.length<4&&!fits(w,viable))) continue;
    fresh.push(w);list.push(w);
  }
  // Leave the front of the queue to the local lesson and recovery.
  // Reserve existing places for BOTH debts, in cyclic oldest-first order.
  // A never-tested card has no due date. Use its first presentation.
  const { overdue, waiting } = longWaiting(reviews, now);
  const slots = Math.min(Math.floor(room / 2), room - list.length);
  if (slots && (overdue.length || waiting.length)) {
    for (const w of reviews) {
      if (list.length >= room - slots) break;
      if (fits(w, list)) list.push(w);
    }
    for (let i=0; i<slots; i++) {
      const a = i % 2 ? waiting : overdue, b = i % 2 ? overdue : waiting;
      const w = a.find(v=>fits(v,list)) ?? b.find(v=>fits(v,list));
      if (w) list.push(w);
    }
  }
  for(const w of reviews) {
    if(list.length>=room) break;
    if(fits(w,list)) list.push(w);
  }
  // A partial legacy vocabulary may contain only a few incompatible pictures.
  for(const w of candidates()) {
    if(list.length>=4) break;
    if(w.emoji && usable(w)&&fits(w,list)){list.push(w);if(!known(w))fresh.push(w);}
  }
  let pack=new Pack(room, list, fresh);
  if(id==="frases") {
    const train=trainPack(room,allowance);
    if(train.sentences.length) pack=train;
  }
  const basics=first;
  const items=[...pack.fresh.filter(w=>!basics.includes(w)), ...pack.words.filter(w=>!pack.fresh.includes(w) && needsPresentation(w))];
  const how=!road && !S().told?.[id] ? orders.filter(w=>pack.fresh.some(v=>w.es===v.es)) : [];
  return {id,road:o.road,basics,items,how,again:false,pack};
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
