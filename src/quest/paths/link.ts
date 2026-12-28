/**
 * THE LINK between the app and the 40 El Camino paths (docs/DESIGN-PATHS.md). A path is its own game (levels, words, art); this file is the
 * only place where it meets the app: the ONE learning engine, the ONE voice, the ONE sound and the player's armor.
 *  - a path's own words are matched BY SPELLING (327 of the 976 have another id in the path pack: "buenos-dias" / "buenos_dias");
 *  - only recorded clips are ever spoken (never the phone's robot voice);
 *  - portals ask words chosen by the engine, so a word missed in any game can come back on the road, and the other way round.
 */
import { emoji, SKINS } from "../draw";
import { paintHero, warmHero, type HeroLook } from "../hero";
import { paintStanding, standing } from "../stand";
import { roadPainter, roadWord, revealProp } from "../roadart";
import { sfx } from "../engine";
import teaching from "../data/roads-teach.json";
import things from "../data/road-things.json";
import { readyRoad, roadSound } from "./roadsound";
import { onAnswer } from "../engage/bridge";
import { heroStageOf } from "../herostage";
import { playPerks } from "../bag";
import { clash, commit, markSeen, pickWords, pool, rec, record, S, stageOf } from "../store";
import { isNew } from "../srs";
import { checkedWords } from "../roundPictures";
import { drawPic, isPic, picFailed, preparePics, picHere, picReady, picWanted, warmPics } from "../pictos";
import { ALL_WORDS, SPELLED, type Word } from "../words";
import type { Practiced, Result } from "../engine";
import { heardLine, help, ladder, pieces, type Piece, type Told } from "../gloss";
import { hasClip, speakSpanish, stopSpeaking } from "~/lib/voice";
import type { PathConfig, PathResult, PortalGate, Say } from "./road.gen.mjs";

/** Paths open in the app (0-based): all 40. A stretch that is not in here keeps the platformer run. */
export const LIVE_PATHS: ReadonlySet<number> = new Set(Array(40).keys());
export const pathId = (k: number): string => `camino-${k + 1}`;
export const pathOf = (id: string): number | null => { const m = /^camino-(\d+)$/.exec(id); return m ? +m[1] - 1 : null; };

type Paths = typeof import("./road.gen.mjs");
let loading: Promise<Paths> | null = null;
/** The paths are big (1.1 MB), so they are fetched only when the player comes near one. A failed download can be tried again. */
export function loadPaths(): Promise<Paths> {
  return (loading ??= import("./road.gen.mjs").catch((e) => { loading = null; throw e; }));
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
export const says = (t: Tile, word: string): boolean => !!word && (t.word?.es === word || ` ${t.es.toLowerCase().replace(/[^\p{L}\d ]/gu, "")} `.includes(` ${word.toLowerCase()} `));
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

export type Link = { pics: Record<string, string>; config: PathConfig; result(r: PathResult): Result; practiced: Map<string, Practiced> };
// Distinct unpictured list words. Avoid articles, accents and silent h
// deciding a pair. This small pool also covers a first visit to a road.
const signs = ["porque", "nunca", "soy", "muy", "frase", "ahora", "cuesta", "siempre", "hay", "tuyo", "por fin", "hacer", "memoria", "entonces", "además", "opinar", "lograr", "tampoco", "quizás", "resistir", "reconocer", "sin duda", "la voluntad", "la prudencia", "la gratitud", "en vano", "el propósito", "la conclusión", "la eternidad", "el presente"].map(es => BY_ES.get(es)).filter((w): w is Word => !!w && !w.emoji);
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
function written(target: Word, side: () => number): PortalGate["options"] {
  const day = target.es === "sábado" || target.es === "miércoles";
  const pool = day ? [BY_ES.get(target.es === "sábado" ? "domingo" : "viernes")!] : signs.filter(w => contrasted(target, w));
  const close = pool.filter(w => Math.abs(w.es.length - target.es.length) <= 3);
  const from = close.length ? close : pool;
  const foil = from[Math.floor(Math.random() * from.length)];
  if (!foil) return [];
  const pair = [target, foil].map(w => ({
    right: w === target, label: w.es, day,
    paint(c: CanvasRenderingContext2D, x: number, y: number, width: number) {
      c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = "#2a1830";
      c.font = "900 30px 'Nunito', sans-serif";
      const px = Math.min(30, width * 30 / c.measureText(w.es).width);
      c.font = `900 ${px}px 'Nunito', sans-serif`;
      c.fillText(w.es, x, y + (day ? 7 : 1), width);
    },
  }));
  return side() === 0 ? pair : pair.reverse();
}
// Snapshot eligibility before the first frame. An unattempted card just
// shown by the lesson takes priority. Keep the engine's id and road audio.
export function lessonWords(k: number, words: string[], pathWords?: Paths["pathWords"]): string[] {
  const forms = new Map<string,string>();
  const previous = pathWords ? Array.from({ length: k }, (_, i) => pathWords(i)).flat() : [];
  for (const es of [...previous, ...words]) {
    const w = BY_ES.get(es);
    // A later unplayed prop must not change what the child hears.
    // Keep the first recorded road spelling for all its returns.
    if (w && !forms.has(w.id)) forms.set(w.id, es);
  }
  const ids = (list: string[]) => new Set(list.map(es => BY_ES.get(es)?.id).filter(Boolean));
  const pack = ids(words);
  const props = (things as Record<string,string[]>)[k]?.map(roadWord) ?? [];
  const actions = (teaching as Record<string,{ orders: string[] }>)[k]?.orders ?? [];
  const scene = ids([...props, ...actions]);
  // Before the voice index arrives, use only audited road forms and the
  // four introductory controls. Never take an unverified bank recording.
  const indexed = hasClip("hola");
  const basics = new Set(["derecha", "izquierda", "salta", "abre"]);
  const eligible = ALL_WORDS.filter(w => {
    if (isNew(rec(w.id)) || (w.emoji && !isPic(w.emoji))) return false;
    const es = forms.get(w.id) ?? w.es;
    return BY_ES.get(es)?.id === w.id && (indexed ? hasClip(es) : forms.has(w.id) || basics.has(es));
  });
  const here = (w: Word) => pack.has(w.id) || scene.has(w.id);
  const recent = eligible.filter(w => !attempted(w)).sort((a,b) => rec(b.id).last - rec(a.id).last
    || Number(pack.has(b.id)) - Number(pack.has(a.id)) || Number(here(b)) - Number(here(a))).slice(0,6);
  const older = eligible.filter(attempted);
  const count = (k === 0 ? 8 : 10) - recent.length;
  // The engine still ranks each pool. Fill most review slots from things
  // and moves on this road. Reserve the rest for reviews from any game.
  const review: Word[] = [];
  function take(pool: Word[], limit: number) {
    if (!pool.length || review.length >= limit) return;
    const available = pool.filter(w => !review.includes(w));
    // A proposed review can clash with a word from an earlier pool.
    // Draw alternatives in the same ranked pass, without reopening the pool.
    for (const w of pickWords(limit, available, [])) {
      if (review.length === limit) break;
      if (!review.some(v => clash(w, v))) review.push(w);
    }
  }
  const local = older.filter(here);
  const quota = Math.round(count * .75);
  take(local.filter(w => pack.has(w.id) && isPic(w.emoji)), Math.ceil(count / 2));
  take(local.filter(w => pack.has(w.id)), Math.ceil(count / 2));
  take(local.filter(w => isPic(w.emoji)), quota);
  take(local, quota);
  take(older, count);
  // Bring back the props in the order of the journey on the first pass.
  const position = new Map(words.map((es,i) => [BY_ES.get(es)?.id, i]));
  review.sort((a,b) => (position.get(a.id) ?? Infinity) - (position.get(b.id) ?? Infinity));
  const selected = [...recent, ...review];
  return selected.map(w => forms.get(w.id) ?? w.es);
}

const familiarWords = ["casa", "leche", "sol", "gato", "pan"];
/** Freeze one draw for the recap and the whole road, including substitutions. */
export async function checkedRoadWords(k: number, pathWords: Paths["pathWords"]) {
  const selected = lessonWords(k, pathWords(k), pathWords).map(es => ({ ...BY_ES.get(es)!, es }));
  const choices = () => ALL_WORDS.filter(w => !isNew(rec(w.id)) && BY_ES.get(w.es)?.id === w.id && hasClip(w.es));
  const [ready] = await Promise.all([
    checkedWords(selected, choices),
    preparePics(familiarWords.map(es => BY_ES.get(es)!.emoji)),
  ]);
  return ready.map(w => w.es);
}

// No more than three encounters per word. A pair of short hops alternates
// with the occasional three-way run. A thin first lesson gets fewer turns.
export function questionRuns(k: number, words: string[]): string[][] {
  const n = words.length;
  if (n < 2) return [];

  const limit = k === 0 || n === 6 ? 16 : 18;
  const questions = [...words,...words,...words].slice(0,limit);
  // Keep lesson priority on the first two passes, but break the repeating
  // sequence. The last two landings must use different words from the
  // middle flight. A third pass can draw from the whole lesson.
  if (n >= 6) {
    const middle = limit === 16 ? 8 : 10;
    for (let start = n; start < questions.length; start += n) {
      const pool = start === n ? questions.slice(start, start + n) : words.slice();
      for (let i = start; i < Math.min(start + n, questions.length); i++) {
        const recent = questions.slice(i - 3, i);
        if (i >= questions.length - 2) recent.push(...questions.slice(middle, middle + 2));
        const ready = pool.filter(w => !recent.includes(w));
        const pick = ready[Math.floor(Math.random() * ready.length)];
        questions[i] = pick;
        pool.splice(pool.indexOf(pick), 1);
      }
    }
  }
  const size = n < 4 ? n : 2;
  const groups:string[][] = [];
  for(let i=0;i<questions.length;){
    const left=questions.length-i;
    const take=left===3 || (n>=6 && left>2*(8-groups.length) && (groups.length===1 || groups.length===3)) ? 3 : size;
    groups.push(questions.slice(i,i+take));
    i+=take;
  }
  return groups;
}

export function linkPath(k: number, words: string[], leave: () => void, pathWords: Paths["pathWords"]): Link {
  readyRoad(k);
  // Keep the road's exact spoken spelling as the lookup key, but report the
  // canonical id (e.g. vestido and el vestido share one learning record).
  const own = words.flatMap(es => {
    const w = BY_ES.get(es);
    return w ? [{ ...w, es }] : [];
  });
  const admitted = new Set(own.filter(w => !isNew(rec(w.id))).map(w => w.id));
  // A familiar, visually distinct object for the very first fork when the prop has no word.
  const familiar = familiarWords.map(es => BY_ES.get(es)!).filter(w => !picFailed(w.emoji));
  // Have both halves of a choice on hand during the opening action.
  warmPics([...own, ...familiar].map(w => w.emoji));
  // Draw graded positions without replacement. Safe practice has its
  // own draw so a lucky streak there cannot leave all the tests on one side.
  const sides: number[] = [];
  const side = () => {
    if (!sides.length) sides.push(0, 0, 0, 1, 1, 1);
    return sides.splice(Math.floor(Math.random() * sides.length), 1)[0];
  };
  const practiceSide = () => Math.floor(Math.random() * 2);
  const pair = (es: string, other: string, met: string[]): PortalGate["options"] => {
    const target = BY_ES.get(es);
    if (!target) return [];
    const position = tried.has(target.id) || attempted(target) ? side : practiceSide;
    if (!isPic(target.emoji) || picFailed(target.emoji)) return written({ ...target, es }, position);
    const different = (w?: Word): w is Word => !!w && isPic(w.emoji) && !picFailed(w.emoji) && distinctPictures(target, w);
    const prop = BY_ES.get(roadWord(other) || other.replace(/^@/, ""));
    const past = met.map(t => BY_ES.get(t)).filter(different);
    // A prop outside the lesson can need a cold sheet. Never stop the
    // run for that sheet when a distinct known painting is already here.
    const available = (w: Word) => picHere(w.emoji);
    const ready = past.filter(available);
    const foil = different(prop) && !isNew(rec(prop.id)) && available(prop) ? prop
      : ready[Math.floor(Math.random() * ready.length)]
        ?? own.find(w => different(w) && available(w))
        ?? familiar.find(w => different(w) && available(w))
        ?? past[0] ?? familiar.find(different);
    if (!foil) return written({ ...target, es }, position);
    const options = [target, foil].map(w => ({
      right: w === target,
      ready: () => picWanted(w.emoji),
      failed: () => picReady(w.emoji) && !picWanted(w.emoji),
      paint: (c: CanvasRenderingContext2D, x: number, y: number, size: number) => drawPic(c, w.emoji, x, y, size),
      turn: (c: CanvasRenderingContext2D, art: string, size: number) => revealProp(c, art, size),
    }));
    return position() === 0 ? options : options.reverse();
  };
  const ownIds = new Set(own.map((w) => w.id));
  const practiced = new Map<string, Practiced>();
  const tried = new Set<string>();
  const game = pathId(k), asked: string[] = [], missed = new Set<string>();
  const note = (w: Word, ok: boolean) => {
    const p = practiced.get(w.id) ?? { id: w.id, es: w.es, en: w.en, emoji: w.emoji, right: 0, wrong: 0 };
    if (ok) p.right++; else p.wrong++;
    practiced.set(w.id, p);
  };
  // A guided landing is a meeting, never evidence of mastery.
  const presented = new Set<string>(), retry = new Set<string>();
  const byId = new Map(own.map((w) => [w.id, w]));
  // The engine stores one id for both forms. If it brings a learned
  // word back from an earlier road, keep the latest recorded road
  // form (e.g. el escudo) until a new task teaches a different form.
  const priorForm = new Map<string, string>();
  for (let i = 0; i < k; i++) for (const es of pathWords(i)) {
    const w = BY_ES.get(es);
    if (w) priorForm.set(w.id, es);
  }
  // A road answer carries the engine's easy (two-choice) weight even
  // when the tunnel has three lanes. Older stores ignore argument four.
  const scoreRoad: (id: string, ok: boolean, assisted: boolean, choices: number) => void = record;
  const answered = (w: Word, ok: boolean, meet: boolean, assisted = false) => {
    if (meet) markSeen(w.id); else scoreRoad(w.id, ok, assisted, 2);
    onAnswer(w.id, ok, { game, meet, assisted });
    if (meet) presented.add(w.id);
    else note(w, ok);
  };
  /** One gate: a word (the one given, or the one the engine chooses) and two other pictures. */
  const gate = (own?: Word): PortalGate | null => {
    const open = new Set(pool().map((w) => w.id));
    // every pictured word unlocked so far, plus any word already met on a road. The path's own words only when they were missed.
    const from = ALL_WORDS.filter((w) => { if (!w.emoji || picFailed(w.emoji)) return false; const c = rec(w.id); return (open.has(w.id) || !isNew(c)) && (!ownIds.has(w.id) || c.wrong > c.right) && hasClip(w.es); });
    // a word missed at an earlier portal of this run comes back first, but never at the very next one (a short gap is what makes it stick)
    const back = own ?? from.find((w) => missed.has(w.id) && w.id !== asked[asked.length - 1]);
    const ws = back ? [back] : [];
    for (const w of pickWords(6, from, back ? [...asked, back.id] : asked)) if (w.id !== back?.id) if (ws.length < 3 && ws.every((o) => distinctPictures(o, w))) ws.push(w);
    if (ws.length < 3) return null;
    // The engine can return a missed road word by its shorter dictionary
    // spelling. Keep its id and position, and replay the version he heard.
    const again = byId.get(ws[0].id);
    if (!own && again && hasClip(again.es)) ws[0] = again;
    else if (!own && !isNew(rec(ws[0].id))) {
      const es = priorForm.get(ws[0].id);
      if (es && hasClip(es)) ws[0] = { ...ws[0], es };
    }
    const target = ws[0], stage = stageOf(target.id);
    asked.push(target.id);
    const options = ws.map((w) => ({ w, r: Math.random() })).sort((a, b) => a.r - b.r)
      .map(({ w }) => ({ right: w === target, ready: () => picWanted(w.emoji), failed: () => picReady(w.emoji) && !picWanted(w.emoji), paint: (c: CanvasRenderingContext2D, x: number, y: number, size: number) => emoji(c, w.emoji, x, y, size, false) }));
    // a word of this road was shown a moment ago: it is asked, not shown again, and it is a real answer
    const fresh = !own && !presented.has(target.id) && !attempted(target);
    return { id: target.id, es: target.es, fresh, written: stage >= 2, options, answer: (ok) => { if (ok) missed.delete(target.id); else missed.add(target.id); answered(target, ok, fresh); } };
  };
 /** A whole portal: first two words the road has just shown (the least known first), then one the engine wants back. */
  const gates = (met: string[]): PortalGate[] => {
    const just = met.map((es) => own.find(w => w.es === es)).filter((w): w is Word => !!w && !!w.emoji && !picFailed(w.emoji) && hasClip(w.es) && !asked.includes(w.id))
      .map((w) => ({ w, k: rec(w.id).box + Math.random() * 0.9 })).sort((a, b) => a.k - b.k).slice(0, 2).map((x) => gate(x.w));
    return [...just, gate()].filter((g): g is PortalGate => !!g);
  };
  // Bonus flights reuse words the child has already met. They never draw
  // from, append to or reorder the engine's three normal portal questions.
  const recall = (texts: string[], weakest: boolean): PortalGate[] => {
    const met = own.filter(w => admitted.has(w.id));
    const seen = met.filter(w => isPic(w.emoji) && !picFailed(w.emoji));
    const canFly = new Set([...seen, ...familiar].map(w => w.emoji)).size >= 3;
    const painted = (w: Word) => canFly && isPic(w.emoji) && !picFailed(w.emoji);
    const queue = texts.map(es => met.find(w => w.es === es)).filter((w): w is Word => !!w);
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
      if (!painted(target)) {
        const options = written(target, mixed ? () => ink : side);
        return options.length === 2 ? [{id: target.id, es: target.es, fresh: false, written: false, options, answer: (ok: boolean) => answered(target,ok,false)}] : [];
      }
      const choices = [target];
      for (const w of [...seen, ...familiar].map(w => ({w, draw: Math.random()})).sort((a,b) => a.draw-b.draw).map(e => e.w)) {
        if (choices.every(c => distinctPictures(c, w))) choices.push(w);
        if (choices.length === 3) break;
      }
      if (choices.length < 3) return [];
      const options = choices.map(w => ({ w, draw: Math.random() })).sort((a,b) => a.draw-b.draw).map(({ w }) => ({
        right: w.id === target.id, ready: () => picWanted(w.emoji), failed: () => picReady(w.emoji) && !picWanted(w.emoji),
        paint: (c: CanvasRenderingContext2D,x: number,y: number,size: number) => drawPic(c,w.emoji,x,y,size),
      }));
      if (!lanes.length) lanes.push(0, 1, 2);
      const lane = lanes.splice(Math.floor(Math.random() * lanes.length), 1)[0];
      const [answer] = options.splice(options.findIndex(option => option.right), 1);
      options.splice(lane, 0, answer);
      return [{id: target.id, es: target.es, fresh: false, written: false, options, answer: (ok: boolean) => answered(target,ok,false)}];
    });
  };
  const p = playPerks(), s = S(), look: HeroLook = { who: s.gender ?? "boy", skin: SKINS[s.skin] ?? SKINS[1], stage: s.stage, gear: (s.gear ?? {}) as Record<string, number> };
  warmHero(look); standing(look);
  // The two later treasure waves can use paintings the child just
  // encountered. No new question, voice, or extra grade for a catch.
  const prizeArt = (wave: number) => {
    const art = own.filter(w => (tried.has(w.id) || practiced.has(w.id)) && isPic(w.emoji) && picHere(w.emoji));
    return [...new Set(art.map(w => w.emoji))][wave - 1];
  };
  const config: PathConfig = {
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
      runs: questionRuns(k, words.filter(es => admitted.has(BY_ES.get(es)?.id ?? ''))),
      nextWords: () => own.map((w) => ({ id: w.id, es: w.es, en: w.en, emoji: w.emoji })),
      report: (id, outcome, assisted) => {
        const w = byId.get(id);
        if (!w) return;
        if (outcome === null) { presented.add(id); if (stageOf(id) === 0) { markSeen(id); onAnswer(id, true, { game, meet: true }); } return; }
        answered(w, outcome, false, assisted);
      },
      practice: (id, ok) => { tried.add(id); if (!ok) retry.add(id); },
      introduce: es => {
        const w=BY_ES.get(es);
        if (w && stageOf(w.id) === 0) { markSeen(w.id); onAnswer(w.id, true, { game, meet: true }); }
      },
      pair, recall,
      knows: (es) => { const w = BY_ES.get(es); return !!w && attempted(w); },
      gates,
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
    config, practiced, pics: Object.fromEntries(own.map((w) => [w.es, w.emoji])),
    result: (r) => {
      const all = [...practiced.values()];
      for (const id of tried) {
        const w = byId.get(id);
        if (w && !practiced.has(id)) all.push({id, es:w.es, en:w.en, emoji:w.emoji, right:0, wrong:0});
      }
      const correct = all.reduce((n, x) => n + x.right, 0), wrong = all.reduce((n, x) => n + x.wrong, 0);
      // A path is full of coins (up to ~270). The purse gets a share, so one run is worth about one good arcade game (the spoken line goes up to 60).
      const coins = r.win ? Math.min(60, 15 + Math.round(r.coins / 5)) : Math.min(8, Math.floor(correct / 2));
      return { win: r.win, stars: r.stars, coins, correct, wrong, score: correct * 10, goal: all.length, progress: all.length, practiced: all };
    },
  };
}
