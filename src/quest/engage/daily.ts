/**
 * Return loop, forgiving by design (spec E3/E4): days played only ever grows; the daily gift scales with words learned this week,
 * not with a streak; the word of the day and the featured games come from a seed of the calendar day, so they are reproducible.
 */
import { CFG } from "./config";
import { E, dayKey, now, saveEngage, seeded, track, weekKey } from "./state";
import { openChest, type Grant } from "./rewards";

/** Game families used to feature one action, one puzzle and one calm game each day. Ids not in the live registry are skipped. */
export const FAMILY = {
  action: ["invasores", "escuadron", "meteoros", "neon", "aviones", "rayo", "campanas", "modulo", "capsulas", "defensor", "tunel", "ciempies", "carrera", "vuelo", "carriles", "escalada", "honda", "aventura", "comecocos", "barriles", "tuberias", "comando", "ladrillos", "serpiente", "calle", "selva", "zona", "misiles", "flipper"],
  puzzle: ["bloques", "columnas", "pildoras", "gemas", "burbujas", "laberinto", "empuja", "parejas", "conecta", "simon", "piedras", "bandejas", "buscaminas", "bombas"],
  calm: ["adivina", "crucigrama", "ahorcado", "deletrea", "frases", "hamburguesa", "piramide", "nieve", "pompas", "arcoiris", "excava", "justa"],
};
/** Today's 3 featured games (double miles, host the word of the day). Deterministic per day. */
export function featured(available: string[], day = dayKey()): string[] {
  const r = seeded(`featured|${day}`), have = new Set(available), out: string[] = [];
  for (const fam of [FAMILY.action, FAMILY.puzzle, FAMILY.calm]) {
    const ids = fam.filter((id) => have.has(id));
    if (ids.length) out.push(ids[Math.floor(r() * ids.length)]);
  }
  return out.slice(0, CFG.featured.count);
}
export const isFeatured = (game: string, available: string[]): boolean => featured(available).includes(game);

/** The word of the day: one unlocked word, same all day. */
export function wordOfDay(pool: string[], day = dayKey()): string | null {
  if (!pool.length) return null;
  const e = E();
  if (e.wod.day === day && pool.includes(e.wod.id)) return e.wod.id;
  const id = pool[Math.floor(seeded(`wod|${day}`)() * pool.length)];
  e.wod = { day, id, got: false };
  saveEngage();
  return id;
}
/** The player used today's word correctly in play → its card (and, every 7th collected day, a badge). */
export function wordOfDayDone(): { badge: string | null } | null {
  const e = E(), day = dayKey();
  if (e.wod.day !== day || e.wod.got) return null;
  e.wod.got = true;
  e.wodWeek.days.push(day);
  if (e.wodWeek.days.length > 400) e.wodWeek.days.splice(0, e.wodWeek.days.length - 400);
  let badge: string | null = null;
  if (e.wodWeek.days.length % 7 === 0) { badge = `wod-${e.wodWeek.days.length / 7}`; e.badges.push(badge); }
  track("wod", e.wod.id);
  saveEngage();
  return { badge };
}

/** Words that reached "known" or better THIS week (the daily gift scales with this). */
export function weekLearned(t = now()): number {
  const e = E(), wk = weekKey(t);
  if (e.weekMastered.week !== wk) e.weekMastered = { week: wk, ids: [] };
  return e.weekMastered.ids.length;
}
export function noteLearned(id: string, t = now()): void {
  const e = E(), wk = weekKey(t);
  if (e.weekMastered.week !== wk) e.weekMastered = { week: wk, ids: [] };
  if (!e.weekMastered.ids.includes(id)) e.weekMastered.ids.push(id);
}

function countWeek(t: number): { weekUp: boolean; weekReset: boolean } {
  const wk = weekKey(t), ws = E().ws; let weekUp = false, weekReset = false;
  if (ws.last !== wk) {
    if (ws.last && ws.last === weekKey(t - 7 * 864e5)) { ws.n++; weekUp = true; }
    else { weekReset = ws.n > 1; ws.n = 1; }
    ws.last = wk; ws.best = Math.max(ws.best, ws.n);
    track("week", wk, ws.n);
  }
  return { weekUp, weekReset };
}
export type Visit = { days: number; coins: number; chest: Grant[]; returned: boolean; restedDays: number; weeks: number; weekUp: boolean; weekReset: boolean } | null;
/**
 * Call once per visit. The very first visit is silent. Coming back after any gap is "rest", never loss: days played only grows, and the
 * gift is the same whether you came yesterday or a month later (it scales with this week's learning, not with consecutive days).
 * EVERY DATE HAS ONE GIFT, whichever way the phone's clock is turned (children turn it on for other games): `visits` remembers the last days that had theirs. A clock that ran far ahead and is right
 * again is forgiven at once, the weeks in a row are those of the last real day; but it does not open the same days a second time.
 */
export function visit(t = now()): Visit {
  const e = E(), today = dayKey(t), log = (e.visits ??= []);
  if (!log.length && e.lastDay) log.push([e.lastDay, e.ws.n, e.ws.last]);
  if (e.lastDay && today <= e.lastDay) { // the same day, or somebody turned the clock back: no second gift. A clock that had run far ahead is forgiven at once.
    if (new Date(e.lastDay).getTime() - new Date(today).getTime() > 2 * 864e5) {
      const real = [...log].reverse().find((v) => v[0] <= today); e.lastDay = today;
      if (real) { e.ws.n = real[1]; e.ws.last = real[2]; countWeek(t); }
      if (!log.some((v) => v[0] === today)) log.push([today, e.ws.n, e.ws.last]);
      saveEngage();
    }
    return null;
  }
  if (log.some((v) => v[0] === today)) { e.lastDay = today; saveEngage(); return null; }
  const first = !e.lastDay, last = e.lastDay;
  const rested = last ? Math.max(0, Math.round((new Date(today).getTime() - new Date(last).getTime()) / 864e5) - 1) : 0;
  e.lastDay = today; e.days++;
  track("day", today, e.days);
  // WEEKS IN A ROW (owner's request): any day played in a calendar week keeps it alive; a whole week missed resets it to 1.
  const ws = e.ws, { weekUp, weekReset } = countWeek(t);
  log.push([today, ws.n, ws.last]); if (log.length > 90) log.splice(0, log.length - 90);
  if (first) { saveEngage(); return null; }
  const coins = 10 + Math.min(20, weekLearned(t) * 2); e.coinsDue = (e.coinsDue ?? 0) + coins; // written together with the day; the app moves them into the save (QuestApp takeCoins)
  const chest = e.days % 7 === 0 || (weekUp && ws.n % 4 === 0) ? openChest("daily", t) : [];   // a chest every 7th day played, and on every 4th week in a row
  saveEngage();
  return { days: e.days, coins, chest, returned: rested >= 2, restedDays: rested, weeks: ws.n, weekUp, weekReset };
}
