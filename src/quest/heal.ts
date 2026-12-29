/**
 * WHAT IS IN A SAVED ENTRY IS LOOKED AT BEFORE THE GAME USES IT. One wrong field (null instead of a number, a word without its counts) used to end in a dark page at every start, for good
 * (worker 4, 29 Dec 2026). Pure functions, no storage:
 *  - `heal(name, value, from)`: the same entry with every impossible part taken from the copy `from`, or, without one, set to its beginning. Everything sound stays exactly as it is, also fields this
 *    version does not know. `hurt` tells whether anything had to be changed.
 *  - `worth(name, raw)`: how much play is in an entry. Only counts that never go down in normal play, so a poorer entry can never take the place of a richer one by accident.
 * Check: bun scripts/inspect/test-4/heal.ts
 */
import { GAP } from "./srs";

export const SAVE = "palabra.quest.save.v1", MASTERY = "palabra.quest.mastery.v1", ENGAGE = "palabra.quest.engage.v1", EVENTS_LOG = "palabra.quest.events.v1";
type O = Record<string, unknown>;
const obj = (v: unknown): v is O => !!v && typeof v === "object" && !Array.isArray(v);
const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const str = (v: unknown): v is string => typeof v === "string";
export const parse = (raw: string | null | undefined): unknown => { try { return JSON.parse(raw ?? ""); } catch { return undefined; } };

/** One entry under repair: `fix` keeps a sound field, takes the copy's if it is sound, else the beginning (undefined = the field goes). */
class Mend {
  hurt = false;
  constructor(private o: O, private from: O | undefined) {}
  fix(k: string, ok: (v: unknown) => boolean, first?: unknown, must = false): void {
    const v = this.o[k]; if (v === undefined ? !must : ok(v)) return;
    this.hurt = true; const c = this.from?.[k];
    if (c !== undefined && ok(c)) this.o[k] = c; else if (first === undefined) delete this.o[k]; else this.o[k] = first;
  }
  /** A whole number between two ends: 99 becomes the highest there is, −1 the lowest. */
  whole(k: string, lo: number, hi: number, first?: number, must = false): void {
    const v = this.o[k];
    if (num(v) && (v < lo || v > hi || v % 1)) { this.hurt = true; this.o[k] = Math.max(lo, Math.min(hi, Math.floor(v))); return; }
    this.fix(k, (x) => num(x) && x >= lo && x <= hi && x % 1 === 0, first, must);
  }
  count(k: string, first?: number, must = false): void { const v = this.o[k]; if (num(v) && v < 0) { this.hurt = true; this.o[k] = 0; return; } this.fix(k, (x) => num(x) && x >= 0, first, must); }
  /** A record or a list in which every part must be sound: only the bad parts go (or come from the copy). */
  parts(k: string, list: boolean, ok: (v: unknown) => boolean, first?: unknown, must = false): void {
    const v = this.o[k]; if (v === undefined && !must) return;
    if (list ? !Array.isArray(v) : !obj(v)) { this.fix(k, (x) => (list ? Array.isArray(x) && x.every(ok) : obj(x) && Object.values(x).every(ok)), first, must); return; }
    if (list) { const a = (v as unknown[]).filter(ok); if (a.length !== (v as unknown[]).length) { this.hurt = true; this.o[k] = a; } return; }
    const c = this.from?.[k], r = v as O; for (const n of Object.keys(r)) if (!ok(r[n])) { this.hurt = true; const x = obj(c) ? c[n] : undefined; if (x !== undefined && ok(x)) r[n] = x; else delete r[n]; }
  }
}
const yes = (v: unknown) => typeof v === "boolean", one = (v: unknown) => v === 1 || v === true, pos = (v: unknown) => num(v) && v >= 0;
const PIECES = ["belt", "breastplate", "shoes", "shield", "helmet", "sword"];

function save(o: O, from?: O): boolean {
  const m = new Mend(o, from);
  m.fix("gender", (v) => v === "boy" || v === "girl" || (v === null && !played(o)), null, played(o));
  m.whole("skin", 0, 4, 1); m.count("coins", 0); m.whole("stage", 0, 2, played(o) ? 1 : 0); m.whole("route", 0, 40); m.whole("immersion", 0, 3, 0);
  for (const k of ["owned", "worn"]) m.parts(k, true, (v) => PIECES.includes(v as string), []);
  if (o.gear !== undefined) {
    m.fix("gear", obj, {}); const g = new Mend(o.gear as O, obj(from?.gear) ? from.gear : undefined);
    for (const p of PIECES) g.whole(p, 0, 8); m.hurt ||= g.hurt;
  }
  for (const k of ["stars", "plays", "last"]) m.parts(k, false, pos, {}, true);
  for (const k of ["stops", "cleared", "lv", "heard", "told", "mstars", "fell"]) m.parts(k, false, pos);
  for (const k of ["lines", "vdone", "exams", "bag"]) m.parts(k, true, str);
  m.parts("villages", false, (v) => Array.isArray(v) && v.every(str));
  for (const k of ["day", "newDay"]) m.fix(k, str); for (const k of ["chests", "streak", "pn", "basics", "gearGot", "coinsGot"]) m.count(k);
  m.fix("muted", yes, false); for (const k of ["music", "slow"]) m.fix(k, yes); m.fix("pad", (v) => v === "stick" || v === "arrows");
  m.fix("camp", (v) => obj(v) && ["k", "n", "t", "left"].every((k) => pos(v[k])));
  m.parts("examResults", false, v => obj(v) && pos(v.count) && pos(v.last) && (v.first === undefined || pos(v.first)));
  m.parts("examDrafts", false, (v) => obj(v) && num(v.version) && Array.isArray(v.ids) && v.ids.every(pos) && Array.isArray(v.answers) && v.answers.every(yes)); // (an exam left halfway: worker 1's field)
  return m.hurt;
}
/** Somebody has really played with this save. */
export const played = (o: unknown): boolean => obj(o) && ((num(o.route) && o.route > 0) || (num(o.stage) && o.stage > 0) || (obj(o.plays) && Object.keys(o.plays).length > 0) || (obj(o.stars) && Object.keys(o.stars).length > 0));

function cards(o: O, from?: O): boolean {
  let hurt = false;
  for (const id of Object.keys(o)) {
    const was = from?.[id], c = o[id];
    if (!obj(c)) { hurt = true; if (obj(was) && !card(was)) o[id] = was; else delete o[id]; continue; }
    if (card(c, obj(was) ? was : undefined)) hurt = true;
  }
  return hurt;
}
function card(c: O, from?: O): boolean {
  const m = new Mend(c, from);
  m.whole("box", 0, GAP.length - 1, 0, true); for (const k of ["right", "wrong", "last"]) m.count(k, 0, true);
  m.fix("due", num, 0); // without it: a card of the first system, which the store changes by itself
  for (const k of ["lapses", "streak"]) m.count(k, 0, c.due !== undefined);
  m.parts("lesson", true, str); m.fix("refresh", (v) => v === "waiting" || v === "shown" || v === "retry");
  for (const k of ["practiceChoices", "printMisses", "easy", "recovering", "s"]) m.count(k); for (const k of ["firstDay", "firstSuccessAt", "recoveryDue", "introducedAt", "shownAt", "checkedAt"]) m.fix(k, num); m.fix("firstGame", str);
  m.fix("cue", v=>v==="picture" || v==="action" || v==="meaning");
  for (const k of ["ear", "parked", "otherDay", "otherGame", "challenge", "prepared", "changedCue", "applied", "delayed"]) m.fix(k, yes);
  return m.hurt;
}

const dayN = (k: string) => (v: unknown) => obj(v) && str(v[k]);
function engage(o: O, from?: O): boolean {
  const m = new Mend(o, from);
  m.fix("v", num, 1, true);
  for (const k of ["sinceDrop", "ink", "miles", "milesTotal", "chestsOpened", "days", "sessions", "goldenUntil", "nextSurprise", "prevWeekPts"]) m.count(k, 0);
  m.fix("sessionsToday", (v) => obj(v) && str(v.day) && pos(v.n), { day: "", n: 0 }); m.fix("gh", dayN("day"), { day: "", given: false });
  m.fix("wod", (v) => obj(v) && str(v.day) && str(v.id), { day: "", id: "", got: false }); m.fix("wodWeek", (v) => obj(v) && str(v.week) && Array.isArray(v.days) && v.days.every(str), { week: "", days: [] });
  m.fix("weekMastered", (v) => obj(v) && str(v.week) && Array.isArray(v.ids) && v.ids.every(str), { week: "", ids: [] });
  m.fix("weekPts", (v) => obj(v) && str(v.week) && pos(v.pts) && pos(v.last), { week: "", pts: 0, last: 0 }); m.fix("ws", (v) => obj(v) && pos(v.n) && str(v.last) && pos(v.best), { n: 0, last: "", best: 0 });
  for (const k of ["badges", "setsDone", "titles", "shelf", "cleared"]) m.parts(k, true, str, []);
  m.parts("pb", false, pos, {}); m.parts("hist", false, pos, {}); m.parts("flags", false, one, {});
  m.fix("lastDay", str); m.fix("visitor", (v) => v === null || (obj(v) && str(v.id) && num(v.seed)), null);
  m.parts("words", false, obj, {}, true);
  for (const [id, w] of Object.entries(o.words as O)) {
    const c = obj(from?.words) ? (from.words as O)[id] : undefined, x = new Mend(w as O, obj(c) ? c : undefined);
    for (const k of ["e", "c", "m", "lc", "ret", "r14"]) x.count(k, 0, true); x.whole("pk", 0, 5, 0, true); x.parts("g", true, str, [], true); x.fix("h", str, "", true); for (const k of ["resc", "col"]) x.fix(k, one);
    m.hurt ||= x.hurt;
  }
  if (o.parent !== undefined) {
    m.fix("parent", obj, {}); const p = new Mend(o.parent as O, obj(from?.parent) ? from.parent : undefined);
    p.fix("pin", str); p.fix("competition", yes, true); p.fix("ghosts", yes, true); p.fix("limitMin", (v) => v === null || (num(v) && v > 0), null); m.hurt ||= p.hurt;
  }
  // the league: without its week it starts again; rivals that are missing are drawn again (league.ts)
  m.fix("league", (v) => v === null || (obj(v) && str(v.week)), null);
  if (obj(o.league)) {
    const l = new Mend(o.league, obj(from?.league) ? from.league : undefined); l.whole("tier", 0, 4, 0, true); l.parts("podium", true, str, [], true); l.fix("rival", (v) => v === null || str(v), null);
    l.fix("ghosts", (v) => Array.isArray(v) && (!v.length || v.length >= 3) && v.every((g) => obj(g) && str(g.id) && str(g.name) && num(g.pace) && num(g.look)), [], true);
    l.fix("lastResult", (v) => obj(v) && num(v.rank) && num(v.tier)); m.hurt ||= l.hurt;
  }
  m.parts("pendingChests", true, (v) => obj(v) && v.type === "chest" && str(v.kind)); m.parts("revealed", true, (v) => obj(v) && str(v.type));
  for (const k of ["gearDue", "coinsDue"]) m.count(k); m.fix("time", (v) => obj(v) && str(v.day) && pos(v.sec)); m.parts("visits", true, (v) => Array.isArray(v) && str(v[0]) && pos(v[1]) && str(v[2]));
  return m.hurt;
}

/** The entry as the game may use it. Null: nothing in it can be used (not an object at all). */
export function heal(name: string, value: unknown, from?: unknown): { v: O; hurt: boolean } | null {
  if (name === EVENTS_LOG) { const a = Array.isArray(value) ? value : null; if (!a) return null; const v = a.filter((e) => obj(e) && num(e.t) && str(e.k)); return { v: v as unknown as O, hurt: v.length !== a.length }; }
  if (name !== SAVE && name !== MASTERY && name !== ENGAGE) return value && typeof value === "object" ? { v: value as O, hurt: false } : null;
  if (!obj(value)) return null;
  const c = obj(from) ? from : undefined;
  return { v: value, hurt: name === SAVE ? save(value, c) : name === MASTERY ? cards(value, c) : engage(value, c) };
}

const sum = (r: unknown): number => (obj(r) ? Object.values(r).reduce<number>((a, x) => a + (num(x) ? x : 0), 0) : 0);
/** How much play is in it. Coins do not count (they are spent), nor anything a day can take away. */
export function worth(name: string, raw: string | null | undefined): number {
  const o = parse(raw); if (!obj(o)) return -1;
  if (name === MASTERY) { let n = 0; for (const c of Object.values(o)) if (obj(c)) n += 1 + (num(c.right) ? c.right : 0) + (num(c.wrong) ? c.wrong : 0); return n; }
  if (name === SAVE) return (o.gender ? 1 : 0) + 20 * (num(o.route) ? o.route : 0) + sum(o.plays) + sum(o.stops);
  if (name === ENGAGE) return Math.min(1e7, num(o.milesTotal) ? o.milesTotal : 0) + (num(o.sessions) ? o.sessions : 0) + (num(o.days) ? o.days : 0);
  return 0;
}
/** Clearly less than what was there: more than a card or two that became one. */
export const poorer = (now: number, was: number): boolean => was > now * 1.05 + 3;
/** All that counts of one player, in one number. */
export const total = (keys: Record<string, string>): number => [SAVE, MASTERY, ENGAGE].reduce((a, k) => a + Math.max(0, worth(k, keys[k])), 0);
