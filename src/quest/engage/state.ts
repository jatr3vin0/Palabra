/**
 * Persistent state of the engagement layer: local-first (no account, nothing leaves the device), one key, tolerant of corrupt data.
 * Plus the append-only event log (counts and ids only — never free text, never location).
 */
import type { Grant } from "./rewards";
import { drop, lay, look } from "../box";
import { heal, parse } from "../heal";
import { put } from "../keep";
import { key, players } from "../players";
import { CFG } from "./config";

export type WordX = {
  e: number;        // exposures (times met in play)
  c: number;        // correct uses
  m: number;        // misses
  g: string[];      // games it has been used in (variety → transfer)
  h: string;        // last 10 outcomes, "1"=correct "0"=miss
  lc: number;       // last correct use (ms)
  ret: number;      // retentions: correct uses after a gap ≥ 7 days
  r14: number;      // …after a gap ≥ 14 days (golden)
  pk: number;       // PEAK state reached 0..5 — what the player sees; never decreases
  resc?: 1;         // rescued: conquered after ≥ rescueMisses misses → a personal golden
  col?: 1;          // card collected into the album
};
export type Visitor = { id: string; seed: number; at: number; tgt?: string } | null;
export type Engage = {
  // WHAT IS OWED stands in the same entry, and is written in the same moment, as the reason for it (the full bar of miles, the first clear, the day's gift). So it is never lost and never given twice,
  // whenever the phone dies: chests wait in `pendingChests`; armor and gift coins are counted here (…Due) and, in the entry they go to, what of them has been handed over (…Got in the save). worker 4, 29 Dec 2026
  pendingChests?: Extract<Grant, { type: "chest" }>[];
  gearDue?: number;
  coinsDue?: number;
  time?: { day: string; sec: number };   // played today, in games and on roads (the parents' daily limit)
  visits?: [day: string, weeks: number, week: string][]; // the days that had their gift, with the weeks in a row on that day
  revealed?: Grant[];
  v: 1;
  words: Record<string, WordX>;
  sinceDrop: number;        // qualifying actions since the last card drop (pity timer)
  firstDone?: 1;            // the guaranteed first card was given
  ink: number;
  miles: number;            // miles toward the camp chest (bar), resets when it opens
  milesTotal: number;       // lifetime miles, only grows
  chestsOpened: number;
  days: number;             // total days played — only ever grows (no streak to lose)
  lastDay?: string;
  sessions: number;         // game sessions started, lifetime
  sessionsToday: { day: string; n: number };
  goldenUntil: number;      // ms; golden hour active until
  gh: { day: string; given: boolean };  // golden-hour rolled today
  wod: { day: string; id: string; got: boolean };       // word of the day
  wodWeek: { week: string; days: string[] };            // days (any 7 in a week) with the word collected
  badges: string[];         // weekly badges "W2026-50" and set plaques
  setsDone: string[];       // completed station sets
  titles: string[];
  shelf: string[];          // up to 6 showcased item ids
  pb: Record<string, number>; // personal best score per game
  cleared: string[];        // "game|level" first clears (chest on the first clear)
  nextSurprise: number;     // sessions until the next visitor
  visitor: Visitor;
  weekMastered: { week: string; ids: string[] };        // words that reached "known"+ this week
  league: League | null;
  parent: { pin?: string; competition: boolean; ghosts: boolean; limitMin: number | null; report?: number };
  hist: Record<string, number>; // points earned per day (cap), "day" → n
  weekPts: { week: string; pts: number; last: number };    // this week's league points; last week's for the improvement stat
  prevWeekPts: number;
  ws: { n: number; last: string; best: number };   // weeks in a row with at least one day played; resets after a missed week (owner's choice)
  flags: Record<string, 1>;  // one-off achievements (e.g. storm explored)
};
export type Ghost = { name: string; look: number; pace: number; pts: number; id: string };
export type League = { week: string; tier: number; ghosts: Ghost[]; rival: string | null; podium: string[]; lastResult?: { week: string; rank: number; promoted: boolean | null; tier: number } };

const KEY = "palabra.quest.engage.v1", EV = "palabra.quest.events.v1";
const fresh = (): Engage => ({
  v: 1, words: {}, sinceDrop: 0, ink: 0, miles: 0, milesTotal: 0, chestsOpened: 0, days: 0, sessions: 0, sessionsToday: { day: "", n: 0 },
  goldenUntil: 0, gh: { day: "", given: false }, wod: { day: "", id: "", got: false }, wodWeek: { week: "", days: [] }, badges: [], setsDone: [], titles: [], shelf: [],
  pb: {}, cleared: [], nextSurprise: 2, visitor: null, weekMastered: { week: "", ids: [] }, league: null,
  parent: { competition: true, ghosts: true, limitMin: CFG.parent.defaultSessionLimitMinutes }, hist: {}, weekPts: { week: "", pts: 0, last: 0 }, prevWeekPts: 0, ws: { n: 0, last: "", best: 0 }, flags: {},
});
let st: Engage | null = null;
let clock: () => number = () => Date.now();
/** Tests (and deterministic daily seeds) inject a clock. */
export function setClock(f: () => number): void { clock = f; }
export const now = (): number => clock();
export function E(): Engage {
  if (st) return st;
  const raw = look(key(KEY)), h = raw ? heal(KEY, parse(raw)) : null, o = h ? (h.v as Partial<Engage>) : null;
  return (st = o ? { ...fresh(), ...o, v: 1, parent: { ...fresh().parent, ...(o.parent ?? {}) } } : fresh());
}
/**
 * WHAT THE PARENTS HAVE SET BELONGS TO THE PHONE, like their PIN: a child who begins as another player has not left the rules behind. (Until now every player had his own: a new one was free of the limit.)
 * The first time it is taken from what stood with the players, the strictest of each. The players' own entries keep a copy, so an older version of the game still finds it.
 */
export type Rules = { competition: boolean; ghosts: boolean; limitMin: number | null };
const RULES = "familia.rules"; let ruled: Rules | null = null; // only the look at all players, once per start: that is a lot of reading
export function rules(): Rules { // (what the parents set is read every time: they may have set it in another window)
  const own = parse(look(RULES) ?? "") as Partial<Rules> | null;
  if (own && typeof own === "object" && !Array.isArray(own)) return { competition: own.competition !== false, ghosts: own.ghosts !== false, limitMin: typeof own.limitMin === "number" && own.limitMin > 0 ? own.limitMin : null };
  if (ruled) return ruled; const out: Rules = { competition: E().parent.competition, ghosts: E().parent.ghosts, limitMin: E().parent.limitMin };
  for (const p of players()) {
    const o = (parse(look(key(KEY, p.id)) ?? "") as Partial<Engage> | null)?.parent; if (!o || typeof o !== "object") continue;
    if (o.competition === false) out.competition = false; if (o.ghosts === false) out.ghosts = false;
    if (typeof o.limitMin === "number" && o.limitMin > 0) out.limitMin = Math.min(o.limitMin, out.limitMin ?? Infinity);
  }
  return (ruled = out);
}
export function setRules(r: Partial<Rules>): void { const n = { ...rules(), ...r }; lay(RULES, JSON.stringify(n)); Object.assign(E().parent, n); saveEngage(); }
let timer: ReturnType<typeof setTimeout> | null = null;
export function saveEngage(): void {
  if (timer) return;
  timer = setTimeout(flushEngage, 500);
}
export function flushEngage(): void {
  if (timer) { clearTimeout(timer); timer = null; }
  if (st) put(KEY, st);
}
/** Something came back from a copy (keep.ts): read it all again. */
export function rereadEngage(): void { st = null; ruled = null; log.length = 0; loaded = false; }
export function resetEngage(): void { st = fresh(); log.length = 0; flushEngage(); drop(key(EV)); }
if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => { flushEngage(); flushEvents(); });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") { flushEngage(); flushEvents(); } });
}

// ---------------- time helpers (local calendar) ----------------
export const dayKey = (t = now()): string => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
/** ISO-ish week id, Monday start: "2026-W50". */
export function weekKey(t = now()): string {
  const d = new Date(t); d.setHours(0, 0, 0, 0);
  const day = (d.getDay() + 6) % 7; d.setDate(d.getDate() - day + 3);
  const y = d.getFullYear(), jan4 = new Date(y, 0, 4), wk = 1 + Math.round(((d.getTime() - jan4.getTime()) / 864e5 - 3 + ((jan4.getDay() + 6) % 7)) / 7);
  return `${y}-W${String(wk).padStart(2, "0")}`;
}
/** Deterministic seeded random (mulberry32) from a string — daily content is reproducible. */
export function seeded(seed: string): () => number {
  let h = 1779033703 ^ seed.length;
  for (let i = 0; i < seed.length; i++) { h = Math.imul(h ^ seed.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = (h ^= h >>> 16) >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ---------------- event log ----------------
export type Ev = { t: number; k: string; a?: string; b?: string | number; c?: number };
const log: Ev[] = [];
let loaded = false, evTimer: ReturnType<typeof setTimeout> | null = null;
export function events(): Ev[] {
  if (!loaded) { loaded = true; const raw = look(key(EV)), h = raw ? heal(EV, parse(raw)) : null; if (h) log.push(...(h.v as unknown as Ev[])); }
  return log;
}
/** Append one event: kind, up to two ids/strings and a number. Never free text. */
export function track(k: string, a?: string, b?: string | number, c?: number): void {
  const l = events();
  l.push({ t: now(), k, a, b, c });
  if (l.length > CFG.events.max) l.splice(0, l.length - CFG.events.max);
  if (!evTimer) evTimer = setTimeout(flushEvents, 1500);
}
export function flushEvents(): void {
  if (evTimer) { clearTimeout(evTimer); evTimer = null; }
  // Hiding the page can happen before player selection, or on a phone
  // test that never reads a player's history. The empty buffer then has
  // nothing to save and would erase the previous activity on this phone.
  if (loaded) put(EV, log);
}
