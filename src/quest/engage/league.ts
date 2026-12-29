/**
 * Competition, kid-safe (spec Part G) — local only: a weekly league of small size with skill-matched ghost pilgrims (clearly not real
 * people), a windowed board (podium + two ahead + one behind, never the bottom), a named near rival, daily point cap, weekly reset,
 * tiers with soft relegation, an improvement ladder, a showcase shelf and titles. No strangers, no chat, no free text.
 * Family/class leagues need profiles + sync (deferred, docs/DESIGN-ENGAGEMENT.md).
 */
import { CFG } from "./config";
import { E, dayKey, now, rules, saveEngage, seeded, track, weekKey, type Ghost, type League } from "./state";

export const NAMES = ["Tomás", "Lucía", "Mateo", "Inés", "Diego", "Clara", "Pablo", "Rosa", "Andrés", "Elena", "Jorge", "Marta", "Samuel", "Julia", "Gabriel", "Ana", "David", "Sara", "Isaac", "Noemí", "Simón", "Lidia", "Rubén", "Esther", "Daniel", "Abigail", "Marcos", "Rebeca", "Felipe", "Débora"];

/** Fraction of the league week that has passed (0 on Monday 00:00 → 1 on Sunday night). */
export function weekFraction(t = now()): number {
  const d = new Date(t), day = (d.getDay() + 6) % 7;
  return Math.min(1, (day * 864e5 + (t - new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime())) / (7 * 864e5));
}
function makeGhosts(week: string, tier: number): Ghost[] {
  const r = seeded(`league|${week}|${tier}`), n = Math.max(CFG.league.ghostsMin, CFG.league.size - 1), used = new Set<number>(), out: Ghost[] = [];
  const [lo, hi] = CFG.league.ghostPace;
  for (let i = 0; i < n; i++) {
    let k = Math.floor(r() * NAMES.length);
    while (used.has(k)) k = (k + 1) % NAMES.length;
    used.add(k);
    out.push({ name: `Peregrino ${NAMES[k]}`, look: Math.floor(r() * 6), pace: +(lo + (hi - lo) * (i / (n - 1)) + (r() - 0.5) * 0.04).toFixed(3), pts: 0, id: `g${i}` });
  }
  return out;
}
/** Start or roll over the weekly league. Call at every visit/session start. Returns the last week's result when a week just ended. */
export function ensureLeague(t = now()): League["lastResult"] | null {
  const e = E(), wk = weekKey(t);
  if (e.league && !e.league.ghosts.length) e.league.ghosts = makeGhosts(e.league.week, e.league.tier); // the rivals were damaged (heal.ts): the same ones come again
  if (e.league && e.league.week === wk) { if (e.weekPts.week !== wk) e.weekPts = { week: wk, pts: 0, last: e.weekPts.pts }; return null; }
  let result: League["lastResult"] | undefined;
  let tier = e.league?.tier ?? 0;
  if (e.league) {
    // the week that just ended: final standing with the same deterministic ghosts
    const standing = board(e.league, e.weekPts.pts, 1);
    const rank = standing.findIndex((s) => s.me) + 1, size = standing.length;
    let promoted: boolean | null = null;
    if (rank <= CFG.league.promote && tier < CFG.league.tiers.length - 1 && e.weekPts.pts > 0) { tier++; promoted = true; }
    else if (rank > size - CFG.league.relegate && tier > 0) { tier--; promoted = false; }
    result = { week: e.league.week, rank, promoted, tier };
    e.prevWeekPts = e.weekPts.pts;
    e.weekPts = { week: wk, pts: 0, last: e.prevWeekPts };
    track("league-end", e.league.week, rank, tier);
  } else { e.weekPts = { week: wk, pts: 0, last: 0 }; }
  e.league = { week: wk, tier, ghosts: makeGhosts(wk, tier), rival: null, podium: [], lastResult: result };
  saveEngage();
  return result ?? null;
}

/** A ghost's points at this moment — a pure function of the player's pace so far this week (deterministic, nothing to drift). */
export function ghostPts(g: Ghost, mine: number, frac: number, prevWeek: number): number {
  const base = Math.max(80, prevWeek);          // what a typical week of this player looks like (floor so a newcomer has company)
  return Math.round(g.pace * (0.5 * base * frac + 0.5 * mine));
}
export type Row = { id: string; name: string; pts: number; me: boolean; look: number };
/** Full standing (internal; the UI only ever shows the window). */
export function board(l: League, mine: number, frac: number): Row[] {
  const prev = E().prevWeekPts;
  const rows: Row[] = l.ghosts.map((g) => ({ id: g.id, name: g.name, pts: ghostPts(g, mine, frac, prev), me: false, look: g.look }));
  rows.push({ id: "me", name: "Tú", pts: mine, me: true, look: -1 });
  // ties: the player is placed ahead (a tie never costs a rank)
  return rows.sort((a, b) => b.pts - a.pts || Number(b.me) - Number(a.me));
}
export type View = {
  tier: string; podium: Row[]; ahead: Row[]; me: Row; behind: Row | null; rank: number | null; size: number;
  rival: { name: string; gap: number; ahead: boolean } | null; improve: number | null; toPass: number | null; ghosts: boolean;
};
/** What the player sees: podium, the two just ahead, themselves, the one just behind — the bottom pilgrim is never shown, and a last-place player sees no rank number. */
export function view(t = now()): View {
  const e = E(); ensureLeague(t);
  const l = e.league!, rows = board(l, e.weekPts.pts, weekFraction(t)), i = rows.findIndex((r) => r.me), last = rows.length - 1;
  const me = rows[i];
  const ahead = rows.slice(Math.max(0, i - 2), i).filter((r) => rows.indexOf(r) >= 3);
  const behind = i < last - 1 ? rows[i + 1] : null;           // never reveal the bottom
  // rival: the nearest pilgrim by points (prefer the one just ahead); replaced when it drifts > 25 % away
  const near = (i > 0 ? rows[i - 1] : rows[i + 1]) ?? null;
  let rival = near && !near.me ? near : null;
  if (rival && l.rival) { const old = rows.find((r) => r.id === l.rival); if (old && Math.abs(old.pts - me.pts) <= Math.max(10, CFG.league.rivalReplaceGap * Math.max(me.pts, 1) + 40)) rival = old; }
  if (rival && l.rival !== rival.id) { l.rival = rival.id; saveEngage(); }
  const prev = e.prevWeekPts;
  return {
    tier: CFG.league.tiers[l.tier], podium: rows.slice(0, 3), ahead, me, behind, rank: i === last ? null : i + 1, size: rows.length,
    rival: rival ? { name: rival.name, gap: Math.abs(rival.pts - me.pts), ahead: rival.pts > me.pts } : null,
    improve: prev > 0 ? Math.round(((e.weekPts.pts - prev) / prev) * 100) : null,
    toPass: i > 0 ? rows[i - 1].pts - me.pts + 1 : null, ghosts: rules().ghosts,
  };
}

/** League points, capped per day so grinding cannot buy rank and a player with less time is not buried. Returns the points actually added. */
export function earn(kind: keyof typeof CFG.league.points, n = 1, t = now()): number {
  const e = E(); ensureLeague(t);
  const day = dayKey(t), used = e.hist[day] ?? 0, add = Math.max(0, Math.min(CFG.league.points[kind] * n, CFG.league.dailyCap - used));
  if (add <= 0) return 0;
  e.hist[day] = used + add; e.weekPts.pts += add;
  // keep the history small
  const keys = Object.keys(e.hist); if (keys.length > 30) for (const k of keys.sort().slice(0, keys.length - 30)) delete e.hist[k];
  saveEngage();
  return add;
}

// ---------------- titles & showcase ----------------
export const TITLES: { id: string; es: string; en: string }[] = [
  { id: "guardian", es: "Guardián de Palabras", en: "Guardian of Words" },
  { id: "coleccionista", es: "Coleccionista", en: "Collector" },
  { id: "tormenta", es: "Explorador de la Tormenta", en: "Storm Explorer" },
  { id: "mejorador", es: "Peregrino que Mejora", en: "Improving Pilgrim" },
  { id: "constante", es: "Peregrino Constante", en: "Steady Pilgrim" },
];
/** Award any title now earned (varied achievements → different players hold different honours). Returns the new ones. */
export function checkTitles(o: { known: number; cards: number; storm: boolean; days: number }): string[] {
  const e = E(), got: string[] = [], add = (id: string, ok: boolean) => { if (ok && !e.titles.includes(id)) { e.titles.push(id); got.push(id); } };
  add("guardian", o.known >= 50); add("coleccionista", o.cards >= 100); add("tormenta", o.storm);
  add("mejorador", e.prevWeekPts > 0 && e.weekPts.pts >= e.prevWeekPts * 1.4); add("constante", o.days >= 10);
  if (got.length) { track("title", got.join(",")); saveEngage(); }
  return got;
}
export function setShelf(items: string[]): void { E().shelf = items.slice(0, 6); saveEngage(); }
