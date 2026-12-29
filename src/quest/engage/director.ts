/**
 * The Engine API of spec Part H. Games contain gameplay only: they report events, this module decides every reward — one economy,
 * no inflation leaks. QuestApp / Session call these four functions; nothing else in the app grants cards, miles, points or chests.
 *   startSession → reportWordUse (per answer) → reportMilestone (win / personal best) → endSession (the exit hook).
 */
import { CFG } from "./config";
import { E, dayKey, now, saveEngage, track } from "./state";
import { derive, seen, use, rarityOf, countAtLeast, type Change } from "./mastery";
import { addMiles, collect, goldenActive, maybeDrop, milesToChest, openChest, owe, oweGear, rollGoldenHour, setPoolProvider, type Grant } from "./rewards";
import { featured, isFeatured, noteLearned, wordOfDay, wordOfDayDone } from "./daily";
import { checkTitles, earn, ensureLeague, view } from "./league";
import { maybeVisitor, type VisitorId } from "./surprise";
import { BY_ID } from "../words";
import { stationWords } from "../stations";

export type HookType = "chest_almost" | "almost_set" | "rival_close" | "next_stop" | "chest_bar";
export type Hook = { type: HookType; n: number };
export type SessionInfo = { golden: Grant | null; visitor: VisitorId | null; featured: boolean; rival: { name: string; gap: number; ahead: boolean } | null; wod: string | null; warmUntil: number };

let ctx = { game: "", available: [] as string[], exam: false, start: 0, featured: false, grants: [] as Grant[], pts: 0, changes: [] as Change[], rank0: null as number | null, chestGiven: false, tick: 0, sec: 0 };

/** The time he really plays: from answer to answer, a pause counts one minute at most (the phone may lie in a pocket for hours in the middle of a game). */
function pass(t: number): void {
  if (!ctx.tick) return; const s = Math.max(0, Math.min(60, (t - ctx.tick) / 1000)), e = E(), day = dayKey(t); ctx.tick = t; ctx.sec += s;
  e.time = { day, sec: (e.time?.day === day ? e.time.sec : 0) + s };
}
/** Called every 20 seconds while he plays and looks at the glass: a long run without a question counts too. */
export const playing = (t = now()): void => pass(t);
/** He has left a game or a road before its end: the minutes count all the same. */
export function leaveSession(t = now()): void {
  if (!ctx.tick) return; pass(t); ctx.tick = 0; track("session-end", ctx.game, ctx.grants.length, Math.round(ctx.sec)); saveEngage();
}

/** Wire the director to the live word pool (the store) once at app start. */
export function init(pool: () => string[]): void { setPoolProvider(pool); }

export function startSession(game: string, o: { exam?: boolean; available: string[]; pool: string[] }, t = now()): SessionInfo {
  const e = E();
  leaveSession(t);
  ensureLeague(t);
  ctx = { game, available: o.available, exam: !!o.exam, start: t, featured: isFeatured(game, o.available), grants: [], pts: 0, changes: [], rank0: view(t).rank, chestGiven: false, tick: t, sec: 0 };
  track("session", game, o.exam ? "exam" : "play");
  // the very first minute: no ambush (the word picker reads warmUntil)
  const golden = o.exam ? null : rollGoldenHour(t);
  const visitor = o.exam ? null : maybeVisitor(t);
  const v = view(t);
  saveEngage();
  return { golden, visitor, featured: ctx.featured, rival: v.rival, wod: wordOfDay(o.pool, dayKey(t)), warmUntil: t + CFG.warm.seconds * 1000 + (e.sessions <= 1 ? 30000 : 0) };
}
/** True during the first minute of a game session — the word picker serves only confidence + new words. */
export const warm = (t = now()): boolean => ctx.start > 0 && t < ctx.start + CFG.warm.seconds * 1000;

export type WordUseOpts = { game: string; assisted?: boolean; exam?: boolean; meet?: boolean };
/**
 * One word met or answered. `meet` = its first meeting (picture + sound, not scored). Returns the grants to animate, in reveal order.
 * Every grant is cue-then-reveal: the UI shakes/glows first, then shows.
 */
export function reportWordUse(wordId: string, correct: boolean, o: WordUseOpts, t = now()): { grants: Grant[]; change: Change | null } {
  const grants: Grant[] = [];
  let change: Change | null = null;
  pass(t);
  if (o.meet) { change = seen(wordId); track("meet", wordId); }
  else {
    if (o.assisted) { track("assisted", wordId); return { grants, change }; }   // a hint changes nothing
    change = use(wordId, correct, o.game, t);
    track(correct ? "ok" : "miss", wordId, o.game);
    if (correct && !o.exam) {
      const g = maybeDrop(wordId); if (g) grants.push(g);
      const w = earn("correct", 1, t); ctx.pts += w;
      grants.push(...addMiles(CFG.miles.perCorrect * (ctx.featured ? CFG.miles.featuredMult : 1), "answer").filter((x) => x.type !== "miles"));
      const vis = E().visitor;
      if (vis?.id === "dorada" && vis.tgt === wordId) { grants.push(collect(wordId, "golden-word"), ...addMiles(20, "golden-word")); E().visitor = null; track("dorada", wordId); }
      const wd = E().wod;
      if (wd.id === wordId && wd.day === dayKey(t) && !wd.got) {
        const done = wordOfDayDone();
        if (done) { grants.push(collect(wordId, "word-of-day")); earn("daily", 1, t); }
      }
    }
  }
  if (change) {
    ctx.changes.push(change);
    if (change.to >= 3 && change.from < 3) noteLearned(change.id, t);
    if (change.to >= 4 && change.from < 4) ctx.pts += earn("mastered", 1, t);
    if (change.to >= 5 && change.from < 5) ctx.pts += earn("golden", 1, t);
  }
  for (const g of grants) if (g.type === "card") { const done = checkSet(g.id); if (done) grants.push(...done); }
  ctx.grants.push(...grants);
  return { grants, change };
}

/** A station's set (all its words' cards) completed → plaque + bonus miles + league points. */
export function setProgress(station: number): { have: number; total: number } {
  const ws = stationWords(station);
  let have = 0; for (const w of ws) if (E().words[w.id]?.col) have++;
  return { have, total: ws.length };
}
function checkSet(wordId: string): Grant[] | null {
  const st = BY_ID[wordId]?.st; if (!st) return null;
  const e = E(), id = `set-${st}`;
  if (e.setsDone.includes(id)) return null;
  const p = setProgress(st - 1);
  if (p.total === 0 || p.have < p.total) return null;
  e.setsDone.push(id); e.badges.push(id);
  ctx.pts += earn("set", 1);
  track("set", id);
  oweGear();
  return [...addMiles(30, "set"), { type: "gear", reason: "set-complete" } as Grant];
}

export type Milestone = { kind: "level_complete" | "boss_beaten" | "personal_best"; game: string; level?: number; score: number; win: boolean; stars: number };
/** A finished game. Engine decides: miles, the first-clear chest, a personal best. */
export function reportMilestone(m: Milestone, t = now()): Grant[] {
  const e = E(), out: Grant[] = [];
  if (ctx.exam) return out;
  const mult = ctx.featured ? CFG.miles.featuredMult : 1;
  if (m.win) out.push(...addMiles((CFG.miles.perWin + m.stars * CFG.miles.perStar) * mult, "win"));
  const key = `${m.game}|${m.level ?? 1}`, firstClear = m.win && !e.cleared.includes(key);
  if (firstClear) { e.cleared.push(key); if (e.cleared.length > 600) e.cleared.shift(); }
  const prev = e.pb[m.game] ?? 0, pb = m.score > prev && prev > 0;
  if (m.score > prev) e.pb[m.game] = m.score;
  if (pb) { ctx.pts += earn("personalBest", 1, t); track("pb", m.game, m.score); }
  const wantChest = (firstClear || (pb && m.win)) && !ctx.chestGiven;
  if (wantChest) {
    ctx.chestGiven = true;
    const g = { type: "chest", kind: e.chestsOpened === 0 ? "first" : "milestone", reason: firstClear ? "first-clear" : "personal-best" } as const;
    owe(g, true); out.unshift(g);
  }
  saveEngage();
  ctx.grants.push(...out);
  return out;
}
/** The player opened a chest granted above (UI calls this on the reveal tap) → its contents. */
export function openGrantedChest(g: Extract<Grant, { type: "chest" }>, t = now()): Grant[] {
  const out = openChest(g.kind, t);
  for (const x of out) if (x.type === "card") { const d = checkSet(x.id); if (d) out.push(...d); }
  return out;
}

export type Summary = { rewards: Grant[]; rankChange: number | null; milesToChest: number; wordsToGo: number | null; nextHook: Hook; points: number; learned: number; nearMiss: number | null };
/**
 * Session end: the exit hook (spec H). Every ending names a concrete next thing WITH A NUMBER — the almost-reached cue.
 * `stationGo` = words still needed to open the next stop; `setStation` = the station whose set is closest to done.
 */
export function endSession(o: { stationGo: number | null; setStation: number | null; remaining: number | null }, t = now()): Summary {
  const e = E(), v = view(t), bar = CFG.miles.campBar;
  let hook: Hook = { type: "chest_bar", n: Math.round(milesToChest()) };
  const toChest = milesToChest();
  if (toChest > 0 && toChest <= bar * 0.35) hook = { type: "chest_almost", n: Math.round(toChest) };
  else if (o.setStation != null) {
    const p = setProgress(o.setStation);
    if (p.total > 0 && p.have / p.total >= 0.75 && p.have < p.total) hook = { type: "almost_set", n: p.total - p.have };
    else if (v.rival?.ahead && v.rival.gap <= 40) hook = { type: "rival_close", n: v.rival.gap + 1 };
    else if (o.stationGo && o.stationGo > 0) hook = { type: "next_stop", n: o.stationGo };
  } else if (v.rival?.ahead && v.rival.gap <= 40) hook = { type: "rival_close", n: v.rival.gap + 1 };
  else if (o.stationGo && o.stationGo > 0) hook = { type: "next_stop", n: o.stationGo };
  const titles = checkTitles({ known: countAtLeast(3), cards: Object.values(e.words).filter((x) => x.col).length, storm: !!e.flags.storm, days: e.days });
  void titles;
  const rankChange = ctx.rank0 != null && v.rank != null ? ctx.rank0 - v.rank : null;
  leaveSession(t);
  saveEngage();
  return { rewards: ctx.grants.slice(), rankChange, milesToChest: Math.round(toChest), wordsToGo: o.stationGo, nextHook: hook, points: ctx.pts, learned: ctx.changes.filter((c) => c.to >= 3 && c.from < 3).length, nearMiss: o.remaining };
}
export { derive, rarityOf, goldenActive, featured };
