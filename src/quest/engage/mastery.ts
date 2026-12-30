/**
 * Word mastery as the player SEES it (spec C2): unseen → seen → learning → known → mastered → golden.
 * The scheduler in ../srs.ts still decides WHEN a word is asked (it may lower a box after a miss — that is how forgetting is repaired);
 * this ladder is the visible record and only ever goes up (`pk`, the peak). Forgetting is handled by re-serving, never by demotion.
 */
import { CFG } from "./config";
import { E, now, saveEngage, track, type WordX } from "./state";
import { BY_ID } from "../words";
import { STATIONS } from "../stations";

export const STATES = ["unseen", "seen", "learning", "known", "mastered", "golden"] as const;
export type WState = (typeof STATES)[number];
export type Rarity = "common" | "rare" | "golden";
const DAY = 864e5;

export const blank = (): WordX => ({ e: 0, c: 0, m: 0, g: [], h: "", lc: 0, ret: 0, r14: 0, pk: 0 });
export const wx = (id: string): WordX => E().words[id] ?? blank();
const own = (id: string): WordX => (E().words[id] ??= blank());

/** The state the numbers say right now (not the peak). */
export function derive(x: WordX): number {
  const M = CFG.mastery;
  if (x.e === 0 && x.c === 0 && x.m === 0) return x.pk >= 1 ? 1 : 0;
  const misses = [...x.h].filter((ch) => ch === "0").length, rate = x.h.length ? misses / x.h.length : 0;
  let s = 1;
  if (x.e >= M.learningExposures || x.c >= 1) s = 2;
  if (x.c >= M.knownCorrect && x.g.length >= M.knownGames && rate < M.knownMissRate) s = 3;
  // mastered = it was already known, and a correct use after a gap of ≥ 7 days proved retention, across ≥ 3 different games
  if (x.pk >= 3 && x.ret >= 1 && x.g.length >= M.masteredGames) s = 4;
  // golden = mastered + three retentions ≥ 14 days apart; or a word you conquered after ≥ 3 misses (a personal golden)
  if ((s >= 4 && x.r14 >= M.goldenRetentions) || x.resc) s = 5;
  return s;
}
/** What the album shows: the peak, never lower. */
export const stateOf = (id: string): WState => STATES[Math.max(wx(id).pk, 0)];
export const stateIndex = (id: string): number => wx(id).pk;
/** Collection rarity by teaching band (spec D4); a word you rescued after ≥3 misses is a PERSONAL golden. */
export function rarityOf(id: string): Rarity {
  const w = BY_ID[id], band = STATIONS[(w?.st ?? 1) - 1]?.band ?? "A1";
  if (band === "B2" || band === "C1" || band === "C2") return "golden";
  if (band === "A2" || band === "B1") return "rare";
  return "common";
}
export const isPersonalGolden = (id: string): boolean => !!wx(id).resc;

export type Change = { id: string; from: number; to: number };
/** Record the meeting of a word (picture + sound, not scored). */
export function seen(id: string): Change | null {
  const x = own(id), from = x.pk;
  if (x.pk < 1) x.pk = 1;
  x.e++;
  saveEngage();
  return from < x.pk ? { id, from, to: x.pk } : null;
}
/** One scored use of a word in play. Returns a state change if the ladder moved up. */
export function use(id: string, correct: boolean, gameId: string, t = now(), recallGap = Infinity): Change | null {
  const x = own(id), from = x.pk, M = CFG.mastery;
  x.e++;
  if (correct) {
    x.c++;
    if (x.lc) {
      // An intervening hint, correction or exposure shortens the interval
      // even if the previous successful game was weeks ago.
      const gap = Math.min(t - x.lc, recallGap);
      if (gap >= M.masteredGapDays * DAY) x.ret++;
      if (gap >= M.goldenGapDays * DAY) x.r14++;
    }
    x.lc = t;
  } else x.m++;
  // Only successful retrievals establish transfer between activities.
  if (correct && x.g.length < 8 && !x.g.includes(gameId)) x.g.push(gameId); // three count (masteredGames); without an end the save would grow for years
  x.h = (x.h + (correct ? "1" : "0")).slice(-10);
  if (correct && x.m >= M.rescueMisses && derive(x) >= 3) x.resc = 1;
  // A miss is an exposure, never proof of recall or a rescue.
  const d = correct ? derive(x) : Math.min(2, derive(x));
  if (d > x.pk) x.pk = d;
  saveEngage();
  if (x.pk > from) { track("state", id, STATES[x.pk], x.pk); return { id, from, to: x.pk }; }
  return null;
}
/** How many words have reached at least `min` in the visible ladder. */
export function countAtLeast(min: number): number { let n = 0; for (const x of Object.values(E().words)) if (x.pk >= min) n++; return n; }
export function counts(): Record<WState, number> {
  const o = { unseen: 0, seen: 0, learning: 0, known: 0, mastered: 0, golden: 0 } as Record<WState, number>;
  for (const x of Object.values(E().words)) o[STATES[x.pk]]++;
  return o;
}
