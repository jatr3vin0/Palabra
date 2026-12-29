/**
 * Glue between the running game (engine.ts Session, QuestApp) and the engagement director. Keeps the games and the UI decoupled:
 * the session reports each answer here; the UI subscribes to the grants (cards, miles…) and animates them (cue first, then reveal).
 */
import { firstAnswer, pool, route } from "../store";
import { STATIONS, STATION_COUNT } from "../stations";
import { init, endSession, reportMilestone, reportWordUse, startSession, setProgress, type Summary, type SessionInfo, type WordUseOpts } from "./director";
import { reconcileAlbum, type Grant } from "./rewards";
import { rarityOf, type Change } from "./mastery";
import { E, now } from "./state";

type Listener = (g: Grant[], change: Change | null) => void;
const listeners = new Set<Listener>();
/** QA hook: shows a card note without waiting for one */
export const showGrant = (g: Parameters<Listener>[0]): void => { for (const f of listeners) f(g, null as unknown as Parameters<Listener>[1]); };
export const subscribe = (f: Listener): (() => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
let started = false;
export function engageInit(): void {
  if (started) return;
  started = true;
  init(() => pool().map((w) => w.id));
  reconcileAlbum();
}
let games: string[] = [];
/** QuestApp tells the layer which games exist (kept out of this file so it does not import the game registry — that would be a cycle through engine.ts). */
export const setGames = (ids: string[]): void => { games = ids; };
export const availableGames = (): string[] => games;

let exam = false;
export function beginGame(game: string, isExam: boolean): SessionInfo {
  engageInit(); exam = isExam;
  const ids = pool().map((w) => w.id), info = startSession(game, { exam: isExam, available: availableGames(), pool: ids });
  const v = E().visitor;
  if (info.visitor === "dorada" && v && !v.tgt) {
    // the golden word: a rare-or-better word the player has already met, found by playing today
    const cand = ids.filter((id) => (E().words[id]?.pk ?? 0) >= 1 && rarityOf(id) !== "common");
    const any = cand.length ? cand : ids.filter((id) => (E().words[id]?.pk ?? 0) >= 1);
    v.tgt = any.length ? any[v.seed % any.length] : undefined;
  }
  return info;
}
/** Called by Session.answer for every scored or first-meeting word. */
export function onAnswer(wordId: string, correct: boolean, o: WordUseOpts): void {
  engageInit(); if (!o.meet) firstAnswer();
  const r = reportWordUse(wordId, correct, { ...o, exam: o.exam ?? exam });
  if (r.grants.length || r.change) for (const f of listeners) f(r.grants, r.change);
}
/** The station whose set the player is closest to completing among the stations unlocked so far. */
function closestSet(): number | null {
  let best: number | null = null, frac = -1;
  for (let i = 0; i <= Math.min(route(), STATION_COUNT - 1); i++) {
    const p = setProgress(i);
    if (p.total > 0 && p.have < p.total && p.have / p.total > frac) { frac = p.have / p.total; best = i; }
  }
  return best;
}
export function finishGame(o: { game: string; level: number; win: boolean; stars: number; score: number; goal?: number; progress?: number }): { milestones: Grant[]; summary: Summary } {
  firstAnswer();
  const milestones = reportMilestone({ kind: "level_complete", game: o.game, level: o.level, score: o.score, win: o.win, stars: o.stars });
  const left = o.goal != null && o.progress != null ? Math.max(0, o.goal - o.progress) : null;
  const summary = endSession({ stationGo: null /* the road opens by winning games, not by counting words (loop.ts) */, setStation: closestSet(), remaining: !o.win && left != null ? left : null });
  return { milestones, summary };
}
export const stationLabel = (i: number): string => STATIONS[i]?.es ?? "";
export { E, now };
