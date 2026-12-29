import type { Pack } from "../pack";
import { lessonFor, levelRoom } from "../lesson";
/**
 * THE LINK between the app and the 40 El Camino paths (docs/DESIGN-PATHS.md). A path is its own game (levels, words, art); this file is the
 * only place where it meets the app: the ONE learning engine, the ONE voice, the ONE sound and the player's armor.
 *  - a path's own words are matched BY SPELLING (327 of the 976 have another id in the path pack: "buenos-dias" / "buenos_dias");
 *  - only recorded clips are ever spoken (never the phone's robot voice);
 *  - portals ask words chosen by the engine, so a word missed in any game can come back on the road, and the other way round.
 */
import { meaning, SKINS, shuffle, sided } from "../draw";
import { paintHero, warmHero, type HeroLook } from "../hero";
import { paintStanding, standing } from "../stand";
import { roadPainter, roadWord, revealProp } from "../roadart";
import { sfx } from "../engine";
import { readyRoad, roadSound } from "./roadsound";
import { onAnswer } from "../engage/bridge";
import { heroStageOf } from "../herostage";
import { helping, playPerks } from "../bag";
import { clash, commit, markSeen, rec, record, S, stageOf } from "../store";
import { isNew } from "../srs";
import { drawPic, isPic, picFailed, picHere, picReady, picWanted, warmPics } from "../pictos";
import { SPELLED, type Word } from "../words";
import type { Practiced, Result } from "../engine";
import { heardLine, help, ladder, orderWord, pieces, type Piece, type Told } from "../gloss";
import { hasClip, speakSpanish, stopSpeaking } from "~/lib/voice";
import type { PathConfig, PathResult, PortalGate, Say } from "./road.gen.mjs";

/** Paths open in the app (0-based): all 40. A stretch that is not in here keeps the platformer run. */
export const LIVE_PATHS: ReadonlySet<number> = new Set(Array(40).keys());
export const pathId = (k: number): string => `camino-${k + 1}`;
export const pathOf = (id: string): number | null => { const m = /^camino-(\d+)$/.exec(id); return m ? +m[1] - 1 : null; };

type Paths = typeof import("./road.gen.mjs");
let loading: Promise<Paths> | null = null;
let retryId = 0;
// A failed import can be remembered for the life of the page. Use the
// address of this build's lazy chunk even when the timing buffer is full.
function roadURL(): string | undefined {
  const asset = document.querySelector<HTMLMetaElement>('meta[name="palabra-road"]')?.content;
  if (asset && /^\/assets\/road\.gen-[\w-]+\.js$/.test(asset)) return asset;
  // Development and older hosts may lack the static build's hint.
  return performance.getEntriesByType?.("resource").map(e => e.name.split("?")[0])
    .find(n => n.startsWith(location.origin + "/") && /\/road\.gen[^/]*\.m?js$/.test(n));
}

async function requestPaths(): Promise<Paths> {
  for (let attempt = 0; ; attempt++) {
    try {
      const url = attempt && roadURL();
      const road = url ? await import(/* @vite-ignore */ `${url}?again=${Date.now()}-${++retryId}`) as Paths : await import("./road.gen.mjs");
      // An empty answer (HTTP 200 without a body) is a valid module without anything in it: no error, and the child waited 25 seconds.
      if (typeof road?.createRoadGame !== "function") throw new Error("the road file came empty");
      return road;
    } catch (error) {
      if (attempt >= 3) throw error;
      await new Promise(resolve => setTimeout(resolve, 900));
    }
  }
}

/** Share a single download between preloading and play. If all four
 * attempts fail, let PathGame offer its fallback and allow a later visit. */
export function loadPaths(): Promise<Paths> {
  return (loading ??= requestPaths().catch(error => { loading = null; throw error; }));
}

// The road says fútbol. The bank uses the other Mexican stress, futbol.
export const BY_ES = new Map(SPELLED);
const soccer = SPELLED.get("futbol");
if (soccer) BY_ES.set("fútbol", soccer);
/** Says a recorded line; stays silent when there is no clip ("hola" tells whether the clip list has arrived yet). */
export function sayClip(t: string): void { if (hasClip(t) || !hasClip("hola")) speakSpanish(t); }

// ---- one voice, one line at a time. voice.ts keeps a single waiting line, and a path often has two to say (the word, then what to do with it).
type Line = { es: string; how: Say; done?: () => void; current?: () => boolean; line?: string };
const said = new Map<string, number>();
let waiting: Line[] = [], talking: Line | null = null, since = 0;
/** Forget everything still waiting to be said (leaving the path, or the app went to the background). */
export function hush(): void { said.clear(); waiting = []; talking = null; }
// An interrupted iOS clip can keep the queue occupied until its watchdog.
// A deliberate tap may reclaim that slot. Normal speech still finishes intact.
export function replayWord(es: string): void {
  if (!es || talking?.es !== es || talking.how !== "word") return;
  if (Date.now() - since >= 1500) {
    hush();
    stopSpeaking();
  } else {
    // Multiple taps request one more complete reading. Its callback owns
    // the current fork's clock, so retire superseded requests.
    waiting = waiting.filter(l => l.how !== "word" || l.es !== es);
  }
}
function next(): void {
  while (waiting[0]?.current?.() === false) waiting.shift();
  const l = waiting.shift();
  if (!l) return;
  said.set(l.es, performance.now());
  talking = l; since = Date.now();
  speakSpanish(l.es, undefined, () => { if (talking !== l) return; talking = null; if (l.line) heardLast = l.line; l.done?.(); next(); });
}
/** word: the word being played · task: what to do now (the newest one wins) · call: urgent, everything waiting is dropped · near: only when nobody speaks */
export function tell(es: string, how: Say = "word", done?: () => void, current?: () => boolean): void {
  if (!hasClip(es) && hasClip("hola")) { done?.(); return; }
  if (talking && Date.now() - since > 9000) talking = null; // a clip that never reported its end must not silence the path
  if (how === "near" && (talking || waiting.length || pieces(es).some((p) => help(p) === 2))) return; // a loose name of a thing nobody has shown yet only confuses
  let line: string | undefined;
  if (how === "task" || how === "call") { // an instruction: said as this player can take it (gloss.ts), and shown piece by piece
    const n = told(es, wanted === es || (told(es).times > 0 && how === "task")); // told a second time (he seems stuck), or asked for: all of it
    // Different directions can reduce to the very same beginner clip.
    if (!done && wanted !== es && performance.now() - (said.get(n.told.say) ?? -Infinity) < 20000) return;
    for (const k of lines.keys()) if (k !== es) lines.delete(k);
    if (!n.times++) heardLine(n.told.show.filter((p) => !p.silent));
    wanted = ""; line = es; es = n.told.say;
  }
  if (how !== "near" && talking?.es === es && !done) return;
  if (how === "call") waiting = waiting.filter((l) => l.done);
  else waiting = waiting.filter((l) => l.done || l.how === "call" || (how === "task" && l.how === "word"));
  waiting.push({ es, how, done, current, line });
  if (!talking) next();
}

// ---- the line on the screen: pieces with pictures, never a paragraph (Strip.tsx draws them)
type Now = { told: Told; help: Map<string, 0 | 1 | 2>; times: number };
const lines = new Map<string, Now>();
let wanted = "", heardLast = "";
/** He touches the line: now he hears all of it and sees what every piece means. */
export function wantAll(line: string): void { if (line) { wanted = line; told(line, true); } }
function told(line: string, whole = false): Now {
  const have = lines.get(line);
  if (have && (!whole || have.told.whole && [...have.help.values()].every((h) => h === 2))) return have;
  const t = ladder(line, hasClip, whole), n: Now = { told: t, help: new Map(t.show.map((p) => [p.key, whole ? 2 : help(p)])), times: have?.times ?? 0 };
  lines.set(line, n); return n;
}
export type Tile = Piece & { silent?: boolean; help: 0 | 1 | 2 };
/** At most `max` pieces at a time, a new group at the end of a sentence; which one is on: the voice says about 14 to 15 letters a second. */
export const broad = (t: { es: string; en: string; pic: string; help?: number; silent?: boolean }, wide: boolean): number => { const say = t.silent ? 0 : Math.max(t.es.length * 10.2, t.help === 2 ? t.en.length * 6.9 : 0); return wide ? (t.pic ? 39 : 0) + say + 9 : Math.max(t.pic ? 42 : 0, say) + 10; };
/** Does this tile say the word that is being learned? Also when the line writes it with a capital ("Están arriba"). */
/**
 * The word that is being learned, as it stands in the bar over a path. It is the CARD of this backpack, never a look into the word list by its spelling: "sella" (seal!) is made from "sellar" and stands in no list,
 * and "lanza" (throw!), "sal" (go out!), "nada" (swim!) stand there as the spear, the salt and nothing (29 Dec 2026: 59 of 103 orders showed no picture after the answer, 12 a wrong one). Test: road-bar.ts.
 */
export function barTile(es: string, own: readonly Word[]): Tile {
  const w = own.find((c) => c.es === es) ?? BY_ES.get(es) ?? orderWord(es);
  return { es, en: w ? meaning(w.en) : "", pic: w?.emoji ?? "", word: w, order: false, key: es, help: w && rec(w.id).box < 2 ? 2 : 1 };
}
export const says = (t: Tile, word: string, /** the picture of the card: "la sal" (the salt) is not the card "sal" (go out!) */ card?: string): boolean => !!word && (card === undefined || !t.pic || t.pic === card) && (t.word?.es === word || ` ${t.es.toLowerCase().replace(/[^\p{L}\d ]/gu, "")} `.includes(` ${word.toLowerCase()} `));
/** `room` = the pixels there are: what does not fit in readable letters comes in the next group, never smaller. */
export function tiles(line: string, max = 3, room = 9999, wide = false): { at: number; of: Tile[][] } {
  if (!line) return { at: 0, of: [] };
  const n = told(line), of: Tile[][] = [];
  if (!n.told.whole) return { at: 0, of: [n.told.show.slice(0, max + 1).map((p) => ({ ...p, help: p.silent ? 0 : 2 }))] };
  let size = 0, px = 0;
  for (const p of n.told.show) {
    const g = of[of.length - 1], end = !!g && /[.!?]$/.test(g[g.length - 1].es), left = g?.length ?? 0, t: Tile = { ...p, help: n.help.get(p.key) ?? 0 }, b = broad(t, wide);
    if (!g || left >= max || size + p.es.length > 30 || px + b > room || (end && (left >= 2 || size > 14))) { of.push([]); size = px = 0; }
    of[of.length - 1].push(t); size += p.es.length + 1; px += b;
  }
  let at = 0;
  if (of.length > 1) {
    if (talking?.line === line) { let t = ((Date.now() - since) / 1000) * 14.5; for (; at < of.length - 1; at++) { const long = of[at].reduce((k, p) => k + p.es.length + 1, 0); if (t < long) break; t -= long; } }
    else if (heardLast === line) at = of.length - 1;
  }
  return { at, of };
}

export type Sign = { pic?: string; meaning: string };
export type Link = { signs: Sign[]; pics: Record<string, string>; config: PathConfig; result(r: PathResult): Result; practiced: Map<string, Practiced> };
const sound = (es: string) => es.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/^(el|la|los|las) /, "").replace(/[h ]/g, "").replace(/z|c(?=[ie])/g, "s").replace(/v/g, "b").replace(/ll/g, "y");
// A date or time drawn on a tiny page or dial should never be the only difference.
const dates = new Set("lunes martes miércoles jueves viernes sábado domingo enero febrero marzo abril mayo junio julio agosto septiembre octubre noviembre diciembre hoy ayer mañana calendario fecha semana mes día año reloj hora minuto segundo".split(" "));
export function distinctPictures(a: Word, b: Word) {
  const date = (w: Word) => dates.has(w.es.replace(/^(el|la) /, ""));
  return a.id !== b.id && a.emoji !== b.emoji && !(date(a) && date(b)) && !clash(a, b);
}
function attempted(w: Word) {
  const c = rec(w.id);
  return stageOf(w.id) > 0 && c.right + c.wrong > 0;
}
export function contrasted(a: Word, b: Word) {
  const x = sound(a.es), y = sound(b.es);
  return x[0] !== y[0] && x.slice(-2) !== y.slice(-2) && x.replace(/[^aeiou]/g, "") !== y.replace(/[^aeiou]/g, "") && !x.includes(y) && !y.includes(x) && !clash(a, b);
}
function written(target: Word, side: () => number, own:Word[]): PortalGate["options"] {
  // The sign shows what the word MEANS, as in the games: its spelling stands in the bar above, and matching letters is not Spanish (29 Dec 2026, worker 1's "tengo / yo").
  const says=(w:Word)=>meaning(w.en);
  const distinct=own.filter(w=>w.id!==target.id && w.es!==target.es && says(w).toLowerCase()!==says(target).toLowerCase() && !clash(target,w));
  if(!distinct.length) distinct.push(...own.filter(w=>w.id!==target.id && says(w)!==says(target)));
  const best=distinct.filter(w=>contrasted(target,w));
  const pool=best.length ? best : distinct;
  const close = pool.filter(w => Math.abs(says(w).length - says(target).length) <= 4);
  const from = close.length ? close : pool;
  const foil = from[Math.floor(Math.random() * from.length)];
  if (!foil) return [];
  const date = (w: Word) => w.es === "sábado" || w.es === "miércoles", day = date(target) && date(foil); // two calendar pages, or two plain signs
  const pair = sided(side() === 0 ? [target, foil] : [foil, target], w => w.es).map(w => ({
    right: w === target, label: says(w), day,
    paint(c: CanvasRenderingContext2D, x: number, y: number, width: number) {
      c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#2a1830";
      const font = (px: number) => { c.font = `900 ${px}px 'Nunito', sans-serif`; }, broad = (s: string) => { font(30); return c.measureText(s).width / 30; };
      // One line, or two when that gives bigger letters ("to use for the first time").
      const words = says(w).split(" "), one = Math.min(30, width / broad(says(w))); let lines = [says(w)], px = one;
      for (let i = 1; i < words.length; i++) { const two = [words.slice(0, i).join(" "), words.slice(i).join(" ")], size = Math.min(19, width / Math.max(...two.map(broad))); if (size > px * 1.12) { px = size; lines = two; } }
      font(px); lines.forEach((s, i) => c.fillText(s, x, y + (day ? 7 : 1) + (i - (lines.length - 1) / 2) * px * 1.08, width));
    },
  }));
  return pair;
}
// Compatibility for offline inspectors. The app passes the actual opening, never draws twice.
export function lessonWords(k:number, _words:string[], _pathWords?: Paths["pathWords"]) {
  return lessonFor(pathId(k),{road:k})!.pack!.words.filter(w=>!isNew(rec(w.id))).map(w=>w.es);
}

export function questionRuns(k: number, words: string[], reserve = false): string[][] {
  const n = words.length;
  if (n < 2) return [];

  const capacity = levelRoom(pathId(k),1,k);
  // The exit needs two correct landings. The course can offer a recovery
  // only for a word seen fewer than three times and outside the last three.
  // Keep one third visit in reserve on small live decks. All unique words
  // still appear on the first pass and both exit slots remain compulsory.
  const hold = reserve && n>=4 && 3*n<=capacity;
  const limit = hold ? 3*n-1 : capacity;
  const questions = Array.from({length:limit},(_,i)=>words[i%n]);
  if (hold) {
    const middle = n===6 ? 9 : 6;
    const fill = (i:number):boolean => {
      if(i===limit+1) return true;
      const used=questions.slice(i-i%n,i);
      const recent=questions.slice(i-3,i);
      for(const next of shuffle([...words])) {
        if(used.includes(next)||recent.includes(next)) continue;
        if(n>=5 && i>=limit-2 && i<limit && questions.slice(middle,middle+2).includes(next)) continue;
        questions[i]=next;
        if(fill(i+1)) return true;
      }
      return false;
    };
    if (!fill(n)) throw Error("No spaced course schedule");
    questions.pop(); // offered by the course only after a missed landing
  }
  // Keep lesson priority on the first two passes, but break the repeating
  // sequence. The last two landings must use different words from the
  // middle flight. A third pass can draw from the whole lesson.
  if (!hold && n >= 6) {
    const middle = limit === 16 ? 8 : 10;
    for (let start = n; start < questions.length; start += n) {
      const pool = words.slice();
      for (let i = start; i < Math.min(start + n, questions.length); i++) {
        const recent = questions.slice(i - 3, i);
        if (i >= questions.length - 2) recent.push(...questions.slice(middle, middle + 2));
        const ready = pool.filter(w => !recent.includes(w));
        const pick = ready[Math.floor(Math.random() * ready.length)] ?? pool.find(w=>w!==questions[i-1]) ?? pool[0];
        questions[i] = pick;
        pool.splice(pool.indexOf(pick), 1);
      }
    }
  }
  const size = n < 4 ? n : 2;
  const groups:string[][] = [];
  for(let i=0;i<questions.length;){
    const left=questions.length-i;
    const take=(hold && limit===11 && groups.length===1) || left===3 || (n>=3 && left>2*(8-groups.length) && (groups.length===1 || groups.length===3)) ? 3 : size;
    groups.push(questions.slice(i,i+take));
    i+=take;
  }
  return groups;
}

export function linkPath(k: number, words: string[], leave: () => void, _pathWords: Paths["pathWords"], pack?:Pack, fromStart = false): Link {
  readyRoad(k);
  // Keep the road's exact spoken spelling as the lookup key, but report the
  // canonical id (e.g. vestido and el vestido share one learning record).
  const own = pack?.words ?? words.flatMap(es => {
    const w = BY_ES.get(es);
    return w ? [{ ...w, es }] : [];
  });
  const lookup=(es:string)=>own.find(w=>w.es===es);
  const resolve=(es:string)=>pack ? pack.find(es) : lookup(es);
  warmPics(own.map(w=>w.emoji));
  // An independently drawn side cannot be inferred by counting previous landings.
  const side = () => Math.floor(Math.random() * 2);
  // Mirror the painted choices in their shuffled order, without exposing the answer.
  const signs: Sign[] = [], captions = new WeakMap<object, Sign>();
  const pair = (es: string, other: string, met: string[]): PortalGate["options"] => {
    const target = resolve(es);
    if (!target) return [];
    const position = side;
    if (!isPic(target.emoji) || picFailed(target.emoji)) return written(target, position,own);
    const different = (w?: Word): w is Word => !!w && isPic(w.emoji) && !picFailed(w.emoji) && distinctPictures(target, w);
    const prop = lookup(roadWord(other) || other.replace(/^@/, ""));
    const past = met.map(lookup).filter(different);
    // Prefer a loaded painting from the pack over a cold sheet.
    const available = (w: Word) => picHere(w.emoji);
    const ready = past.filter(available);
    const foil = different(prop) && !isNew(rec(prop.id)) && available(prop) ? prop
      : ready[Math.floor(Math.random() * ready.length)]
        ?? own.find(w => different(w) && available(w))
        ?? past[0] ?? own.find(different);
    if (!foil) return written(target,position,own);
    const order = sided(position() === 0 ? [target, foil] : [foil, target], w => w.es); // "derecha" always stands on the right
    const options = order.map(w => ({
      right: w === target,
      ready: () => picWanted(w.emoji),
      failed: () => picReady(w.emoji) && !picWanted(w.emoji),
      paint: (c: CanvasRenderingContext2D, x: number, y: number, size: number) => drawPic(c, w.emoji, x, y, size),
      turn: (c: CanvasRenderingContext2D, art: string, size: number) => revealProp(c, art, size),
    }));
    order.forEach((w, i) => captions.set(options[i], { pic: w.emoji, meaning: meaning(w.en) }));
    return options;
  };
  const practiced = new Map<string, Practiced>();
  const tried = new Set<string>();
  const game = pathId(k);
  const note = (w: Word, ok: boolean) => {
    const p = practiced.get(w.id) ?? { id: w.id, es: w.es, en: w.en, emoji: w.emoji, right: 0, wrong: 0 };
    if (ok) p.right++; else p.wrong++;
    practiced.set(w.id, p);
  };
  // A guided landing is a meeting, never evidence of mastery.
  const presented = new Set<string>(), retry = new Set<string>();
  const byId = new Map(own.map((w) => [w.id, w]));
  // A road answer carries the engine's easy (two-choice) weight even
  // when the tunnel has three lanes. Older stores ignore argument four.
  const scoreRoad: (id: string, ok: boolean, assisted: boolean, choices: number) => void = record;
  const answered = (w: Word, ok: boolean, meet: boolean, assisted = false, choices = 2) => {
    const clean = pack?.cleanReview(w);
    const practice = !!pack && (!ok || !pack.independent(w));
    const reviewed = !!pack?.answer(w,ok,assisted || meet);
    if (meet) markSeen(w.id); else scoreRoad(w.id, ok, assisted || reviewed, choices);
    onAnswer(w.id, ok, { game, meet, practice, recallGap: pack?.recallGap(w.id), assisted: assisted || (reviewed && !clean) });
    if (meet) presented.add(w.id);
    else note(w, ok);
  };
  const recall = (texts: string[], weakest: boolean): PortalGate[] => {
    const met = own;
    const seen = met.filter(w => isPic(w.emoji) && !picFailed(w.emoji));
    const canFly = new Set(seen.map(w => w.emoji)).size >= 2;
    const painted = (w: Word) => canFly && isPic(w.emoji) && !picFailed(w.emoji);
    const queue = texts.map(resolve).filter((w): w is Word => !!w);
    const rank = (w: Word) => {
      const card = rec(w.id);
      return card.box * 10 + card.right - card.wrong * 2 - (practiced.get(w.id)?.wrong ?? 0) * 5 - (retry.has(w.id) ? 5 : 0);
    };
    if (weakest) queue.sort((a,b) => rank(a) - rank(b));
    // Each flight makes the child steer. Randomize the first landing,
    // then draw a different lane for the next painted landing.
    // Written signs use the outer two lanes. Reserve that side before
    // placing the painted target, whichever of the two comes first.
    const mixed = queue.length === 2 && painted(queue[0]) !== painted(queue[1]);
    const ink = mixed ? side() : -1;
    const lanes = [0, 1, 2].filter(lane => lane !== ink * 2);
    return queue.flatMap(target => {
      const signs = () => {
        const options = written(target, mixed ? () => ink : side, own);
        return options.length === 2 ? [{id: target.id, es: target.es, fresh: false, written: false, options, answer: (ok: boolean) => answered(target,ok,false)}] : [];
      }
      if (!painted(target)) return signs();
      const choices = [target];
      for (const w of seen.map(w => ({w, draw: Math.random()})).sort((a,b) => a.draw-b.draw).map(e => e.w)) {
        if (choices.every(c => distinctPictures(c, w))) choices.push(w);
        if (choices.length === 3) break;
      }
      // Missing or visually ambiguous art cannot silently remove a landing.
      if (choices.length < 2) return signs();
      if (!lanes.length) lanes.push(0, 1, 2);
      const lane = choices.length===2 ? side() : lanes.splice(Math.floor(Math.random() * lanes.length), 1)[0];
      const order = shuffle(choices.slice(1));
      order.splice(lane, 0, target);
      const options = sided(order, w => w.es).map(w => ({
        right: w.id === target.id, ready: () => picWanted(w.emoji), failed: () => picReady(w.emoji) && !picWanted(w.emoji),
        paint: (c: CanvasRenderingContext2D,x: number,y: number,size: number) => drawPic(c,w.emoji,x,y,size),
      }));
      return [{id: target.id, es: target.es, fresh: false, written: false, options, answer: (ok: boolean) => answered(target,ok,false,false,options.length)}];
    });
  };
  const p = playPerks(pathId(k)), s = S(), look: HeroLook = { who: s.gender ?? "boy", skin: SKINS[s.skin] ?? SKINS[1], stage: s.stage, gear: (s.gear ?? {}) as Record<string, number> };
  if (typeof window !== "undefined") { warmHero(look); standing(look); }
  // The two later treasure waves can use paintings the child just
  // encountered. No new question, voice, or extra grade for a catch.
  const prizeArt = (wave: number) => {
    const art = own.filter(w => (tried.has(w.id) || practiced.has(w.id)) && isPic(w.emoji) && picHere(w.emoji));
    return [...new Set(art.map(w => w.emoji))][wave - 1];
  };
  const sequence=[...own].sort((a,b)=>Number(!!pack?.missed.has(b.es))-Number(!!pack?.missed.has(a.es)));
  const runs=questionRuns(k,sequence.map(w=>w.es),!!pack);
  // A sparse bank can show a pair of paintings on foot but lacks a third
  // painting for the air. Give its written cards the two-lane flights when
  // possible. Swap identities across the entire schedule, keeping intervals,
  // frequencies and any priority recalls. A two-picture flight also works.
  const pictures = own.filter(w=>isPic(w.emoji) && !picFailed(w.emoji));
  if (pictures.length < 3 && runs.length >= 4) {
    const inFlight = new Set([...runs[runs.length-4], ...runs[runs.length-1]]);
    const ink = own.filter(w=>!pictures.includes(w) && !inFlight.has(w.es) && !pack?.missed.has(w.es));
    for (const w of pictures) {
      if (!inFlight.has(w.es) || pack?.missed.has(w.es)) continue;
      const swap = ink.pop();
      if (!swap) break;
      for (const row of runs) for (let i=0; i<row.length; i++) {
        if (row[i]===w.es) row[i]=swap.es;
        else if (row[i]===swap.es) row[i]=w.es;
      }
    }
  }
  // Revisit shaky words on a later stretch without displacing unique words.
  for(const es of pack?.missed??[]) {
    if(runs.flat().filter(w=>w===es).length!==1) continue;
    const later=runs.slice(4,-1).find(row=>row.length===2);
    if(later && runs.flat().length<20) later.push(es);
  }
  // THE CAMPFIRE (host.ts): a lost or broken off road goes on from the last fire. A fire burns only for one who answers three of four words
  // right, and it burns down after two more tries: guessing must never carry anybody through a road (simulated: who guesses gains almost nothing).
  const fire = !fromStart && s.camp?.k === k && s.camp.left > 0 ? { ...s.camp } : undefined;
  if (fire) { s.camp!.left--; p.lives = Math.max(1, p.lives - helping(pathId(k))); commit(); } // the fire or the extra hearts after a loss (bag.ts), never both
  const config: PathConfig = {
    from: fire && { n: fire.n, t: fire.t },
    stretch: k, beginner: false, seed: (globalThis as { __pathSeed?: number }).__pathSeed ?? 1 + Math.floor(Math.random() * 25), difficulty: 1, fromEs: "", toEs: "", toLandscape: "", isBoss: false,
    help: { lives: p.lives, shield: p.shield, revive: p.revive, hints: p.hints, enemySlow: Math.max(0.7, Math.min(1, p.slow)), coinBonus: p.coinBonus },
    hero: { stage: heroStageOf(s.stage, (s.gear ?? {}) as Record<string, number>) - 1, gender: s.gender ?? "boy", paint: (c, p, t) => (!!p.stand && !!standing(look) && paintStanding(c, look)) || paintHero(c, p, look, t) },
    art: {
      ...roadPainter,
      treasure: (road, wave) => (wave && prizeArt(wave)) || roadPainter.treasure(road),
      prop: (c, name, w, h, t) => {
        if (!isPic(name)) return roadPainter.prop(c, name, w, h, t);
        drawPic(c, name, 0, -h / 2, Math.min(w, h));
        return true;
      },
    },
    host: {
      runs,
      camp: (n, t) => {
        let right = 0, wrong = 0;
        for (const p of practiced.values()) { right += p.right; wrong += p.wrong; }
        if (right + wrong < 3 || right < 3 * wrong) return false;
        s.camp = { k, n, t: Math.round(t), left: 2 }; commit();
        return true;
      },
      nextWords: () => own.map((w) => ({ id: w.id, es: w.es, en: w.en, emoji: w.emoji })),
      report: (id, outcome, assisted) => {
        const w = byId.get(id) ?? pack?.find(id);
        if (!w) return;
        if (outcome === null) { presented.add(id); if (stageOf(id) === 0) { markSeen(id); onAnswer(id, true, { game, meet: true }); } return; }
        answered(w, outcome, false, assisted);
      },
      practice: (id, ok) => {
        const w=byId.get(id) ?? pack?.find(id);
        if(!w) return;
        // A guided move belongs in the result history, never in mastery.
        pack?.answer(w,ok,true);
        record(w.id,ok,true,2);
        note(w,ok);
        tried.add(w.id);
        if (!ok) retry.add(w.id);
      },
      introduce: es => {
        const w=lookup(es);
        if (w && stageOf(w.id) === 0) { markSeen(w.id); onAnswer(w.id, true, { game, meet: true }); }
      },
      pair(es, other, met) {
        const options = pair(es, other, met);
        signs.splice(0, signs.length, ...options.map(o => captions.get(o) ?? { meaning: o.label ?? "" }));
        return options;
      }, recall,
      knows: (es) => { const w = lookup(es); return !!w && attempted(w); },
      gates: met => recall(met.slice(-3),true),
      leave,
      firstGate: () => { if (s.gates) return false; s.gates = 1; commit(); return true; },
      speak: tell,
      strip: true,
      voiced: hasClip,
      sfx,
      heard: (kind, h) => roadSound(k, kind, h),
    },
  };
  return {
    config, practiced, signs, pics: Object.fromEntries(own.map((w) => [w.es, w.emoji])),
    result: (r) => {
      const all = [...practiced.values()];
      for (const id of tried) {
        const w = byId.get(id);
        if (w && !practiced.has(id)) all.push({id, es:w.es, en:w.en, emoji:w.emoji, right:0, wrong:0});
      }
      const correct = all.reduce((n, x) => n + x.right, 0), wrong = all.reduce((n, x) => n + x.wrong, 0);
      // A path is full of coins (up to ~270). The purse gets a share, so one run is worth about one good arcade game (the spoken line goes up to 60).
      const coins = r.win ? Math.min(60, 15 + Math.round(r.coins / 5)) : Math.min(8, Math.floor(correct / 2));
      if (s.camp?.k === k && (r.win || s.camp.left < 1)) delete s.camp;
      const stars = fire && r.stars === 3 ? 2 : r.stars; // three stars are for the whole road in one go
      return { win: r.win, stars, coins, correct, wrong, score: correct * 10, goal: all.length, progress: all.length, practiced: all };
    },
  };
}
