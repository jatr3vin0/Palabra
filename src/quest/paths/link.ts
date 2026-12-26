/**
 * THE LINK between the app and the 40 El Camino paths (docs/DESIGN-PATHS.md). A path is its own game (levels, words, art); this file is the
 * only place where it meets the app: the ONE learning engine, the ONE voice, the ONE sound and the player's armor.
 *  - a path's own words are matched BY SPELLING (327 of the 976 have another id in the path pack: "buenos-dias" / "buenos_dias");
 *  - only recorded clips are ever spoken (never the phone's robot voice);
 *  - portals ask words chosen by the engine, so a word missed in any game can come back on the road, and the other way round.
 */
import { emoji, SKINS } from "../draw";
import { paintHero, warmHero, type HeroLook } from "../hero";
import { roadPainter } from "../roadart";
import { sfx } from "../engine";
import { onAnswer } from "../engage/bridge";
import { heroStageOf } from "../herostage";
import { playPerks } from "../bag";
import { clash, commit, markSeen, pickWords, pool, rec, record, S, stageOf } from "../store";
import { isNew } from "../srs";
import { picReady } from "../pictos";
import { ALL_WORDS, type Word } from "../words";
import type { Practiced, Result } from "../engine";
import { hasClip, speakSpanish } from "~/lib/voice";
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

const BY_ES = new Map(ALL_WORDS.map((w) => [w.es, w]));
/** Says a recorded line; stays silent when there is no clip ("hola" tells whether the clip list has arrived yet). */
export function sayClip(t: string): void { if (hasClip(t) || !hasClip("hola")) speakSpanish(t); }

// ---- one voice, one line at a time. voice.ts keeps a single waiting line, and a path often has two to say (the word, then what to do with it).
type Line = { es: string; how: Say; done?: () => void };
let waiting: Line[] = [], talking: Line | null = null, since = 0;
/** Forget everything still waiting to be said (leaving the path, or the app went to the background). */
export function hush(): void { waiting = []; talking = null; }
function next(): void {
  const l = waiting.shift();
  if (!l) return;
  talking = l; since = Date.now();
  speakSpanish(l.es, undefined, () => { if (talking !== l) return; talking = null; l.done?.(); next(); });
}
/** word: the word being played · task: what to do now (the newest one wins) · call: urgent, everything waiting is dropped · near: only when nobody speaks */
export function tell(es: string, how: Say = "word", done?: () => void): void {
  if (!hasClip(es)) { if (!hasClip("hola")) sayClip(es); done?.(); return; }
  if (talking && Date.now() - since > 9000) talking = null; // a clip that never reported its end must not silence the path
  if (how === "near" && (talking || waiting.length)) return;
  if (how !== "near" && talking?.es === es && !done) return;
  if (how === "call") waiting = waiting.filter((l) => l.done);
  else waiting = waiting.filter((l) => l.done || l.how === "call" || (how === "task" && l.how === "word"));
  waiting.push({ es, how, done });
  if (!talking) next();
}

/** A sentence too long for one line of the bar breaks in two, like the subtitles of a film: at the comma or the "y" nearest its middle. */
const halves = (x: string): string[] => {
  if (x.length <= 36) return [x];
  const find = (re: RegExp) => [...x.matchAll(re)].map((m) => m.index + (m[0] === ", " ? 1 : 0)).filter((i) => i >= 10 && x.length - i >= 10);
  const joints = find(/, | (?=(?:y|e|o|para|hasta|cuando|antes|con|sin) )/g), cuts = joints.length ? joints : find(/ (?=(?:sobre|hacia|desde|entre|ante|frente|por|en|al|del|de) )/g);
  if (!cuts.length) return [x];
  const at = cuts.reduce((o, i) => (Math.abs(i - x.length / 2) < Math.abs(o - x.length / 2) ? i : o));
  return [...halves(x.slice(0, at).trim()), ...halves(x.slice(at).trim())];
};
/** Long lines are written like the subtitles of a film: the sentence the voice is on, never the whole paragraph. */
export function subtitle(line: string): string {
  if (line.length <= 36) return line;
  const parts = (line.match(/[^.!?]+[.!?]+/g) ?? [line]).map((x) => x.trim()).reduce<string[]>((o, x) => (o.length && o[o.length - 1].length + x.length < 34 ? [...o.slice(0, -1), `${o[o.length - 1]} ${x}`] : [...o, x]), []).flatMap(halves);
  const plain = (x: string) => x.toLowerCase().replace(/[^\p{L}\d]/gu, "");
  if (parts.length < 2) return line;
  if (!talking) return heardLast === plain(line) ? parts[parts.length - 1] : parts[0];
  if (plain(talking.es) !== plain(line)) return parts[0];
  heardLast = plain(line);
  let at = ((Date.now() - since) / 1000) * 14.5; // the narrator says about 14 to 15 letters a second
  for (const p of parts) { if (at < p.length) return p; at -= p.length; }
  return parts[parts.length - 1];
}
let heardLast = "";

export type Link = { pics: Record<string, string>; config: PathConfig; result(r: PathResult): Result; practiced: Map<string, Practiced> };
export function linkPath(k: number, words: string[], leave: () => void): Link {
  const own = words.map((es) => BY_ES.get(es)).filter((w): w is Word => !!w);
  const ownIds = new Set(own.map((w) => w.id));
  const practiced = new Map<string, Practiced>();
  const game = pathId(k), asked: string[] = [], missed = new Set<string>();
  const note = (w: Word, ok: boolean) => {
    const p = practiced.get(w.id) ?? { id: w.id, es: w.es, en: w.en, emoji: w.emoji, right: 0, wrong: 0 };
    if (ok) p.right++; else p.wrong++;
    practiced.set(w.id, p);
  };
  const byId = new Map(own.map((w) => [w.id, w]));
  const answered = (w: Word, ok: boolean, meet: boolean, assisted = false) => {
    if (meet) markSeen(w.id); else record(w.id, ok, assisted);
    onAnswer(w.id, ok, { game, meet, assisted });
    note(w, ok);
  };
  /** One gate: a word (the one given, or the one the engine chooses) and two other pictures. */
  const gate = (own?: Word): PortalGate | null => {
    const open = new Set(pool().map((w) => w.id));
    // every pictured word unlocked so far, plus any word already met on a road. The path's own words only when they were missed.
    const from = ALL_WORDS.filter((w) => { if (!w.emoji) return false; const c = rec(w.id); return (open.has(w.id) || !isNew(c)) && (!ownIds.has(w.id) || c.wrong > c.right) && hasClip(w.es); });
    // a word missed at an earlier portal of this run comes back first, but never at the very next one (a short gap is what makes it stick)
    const back = own ?? from.find((w) => missed.has(w.id) && w.id !== asked[asked.length - 1]);
    const ws = back ? [back] : [];
    for (const w of pickWords(6, from, back ? [...asked, back.id] : asked)) if (w.id !== back?.id) if (ws.length < 3 && !ws.some((o) => clash(o, w))) ws.push(w);
    if (ws.length < 3) return null;
    const target = ws[0], stage = stageOf(target.id);
    asked.push(target.id);
    const options = ws.map((w) => ({ w, r: Math.random() })).sort((a, b) => a.r - b.r)
      .map(({ w }) => ({ right: w === target, ready: () => picReady(w.emoji), paint: (c: CanvasRenderingContext2D, x: number, y: number, size: number) => emoji(c, w.emoji, x, y, size, false) }));
    // a word of this road was shown a moment ago: it is asked, not shown again, and it is a real answer
    const fresh = !own && stage === 0;
    return { es: target.es, fresh, written: stage >= 2, options, answer: (ok) => { if (ok) missed.delete(target.id); else missed.add(target.id); answered(target, ok, fresh); } };
  };
 /** A whole portal: first two words the road has just shown (the least known first), then one the engine wants back. */
  const gates = (met: string[]): PortalGate[] => {
    const just = met.map((es) => BY_ES.get(es)).filter((w): w is Word => !!w && !!w.emoji && hasClip(w.es) && !asked.includes(w.id))
      .map((w) => ({ w, k: rec(w.id).box + Math.random() * 0.9 })).sort((a, b) => a.k - b.k).slice(0, 2).map((x) => gate(x.w));
    return [...just, gate()].filter((g): g is PortalGate => !!g);
  };
  const p = playPerks(), s = S(), look: HeroLook = { who: s.gender ?? "boy", skin: SKINS[s.skin] ?? SKINS[1], stage: s.stage, gear: (s.gear ?? {}) as Record<string, number> };
  warmHero(look);
  const config: PathConfig = {
    stretch: k, seed: (globalThis as { __pathSeed?: number }).__pathSeed ?? 1 + Math.floor(Math.random() * 25), difficulty: 1, fromEs: "", toEs: "", toLandscape: "", isBoss: false,
    help: { lives: p.lives, shield: p.shield, revive: p.revive, hints: p.hints, enemySlow: Math.max(0.7, Math.min(1, p.slow)), coinBonus: p.coinBonus },
    hero: { stage: heroStageOf(s.stage, (s.gear ?? {}) as Record<string, number>) - 1, gender: s.gender ?? "boy", paint: (c, p, t) => paintHero(c, p, look, t) }, art: roadPainter,
    host: {
      nextWords: () => own.map((w) => ({ id: w.id, es: w.es, en: w.en, emoji: w.emoji })),
      report: (id, outcome, assisted) => {
        const w = byId.get(id);
        if (!w) return;
        if (outcome === null) { if (isNew(rec(id))) { markSeen(id); onAnswer(id, true, { game, meet: true }); } return; }
        answered(w, outcome, false, assisted);
      },
      knows: (es) => { const w = BY_ES.get(es); return !!w && rec(w.id).box >= 2; },
      gates,
      leave,
      firstGate: () => { if (s.gates) return false; s.gates = 1; commit(); return true; },
      speak: tell,
      voiced: hasClip,
      sfx,
    },
  };
  return {
    config, practiced, pics: Object.fromEntries(own.map((w) => [w.es, w.emoji])),
    result: (r) => {
      const all = [...practiced.values()], correct = all.reduce((n, x) => n + x.right, 0), wrong = all.reduce((n, x) => n + x.wrong, 0);
      // A path is full of coins (up to ~270). The purse gets a share, so one run is worth about one good arcade game (the spoken line goes up to 60).
      const coins = r.win ? Math.min(60, 15 + Math.round(r.coins / 5)) : Math.min(8, Math.floor(correct / 2));
      return { win: r.win, stars: r.stars, coins, correct, wrong, score: correct * 10, goal: words.length, progress: Math.min(words.length, r.wordsHeard.length - (r.win ? 0 : 1)), practiced: all };
    },
  };
}
