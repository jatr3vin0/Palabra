/**
 * RewardScheduler (spec Part E): variable timing and size, generous average, never a drought.
 *  - word-card drops: 25 % per qualifying action, GUARANTEED by the 6th without one (pity timer);
 *  - chests at milestones: 60 % common · 25 % rare · 10 % gear · 5 % golden moment; the shake is the cue, the contents the bonus;
 *  - golden hour: ~1 session in 40, three minutes where every drop is rare-or-better;
 *  - miles: the shared currency; the camp chest opens when the bar fills.
 * Only play earns anything. Nothing is sold, nothing can be lost.
 */
import { stationWords } from "../stations";
import { ALL_WORDS, BY_ID } from "../words";
import { earn } from "./league";
import { CFG } from "./config";
import { E, dayKey, now, saveEngage, seeded, track } from "./state";
import { rarityOf, wx, type Rarity } from "./mastery";

export type Grant =
  | { type: "card"; id: string; rarity: Rarity; dup: boolean; reason: string }
  | { type: "chest"; kind: "milestone" | "camp" | "daily" | "first"; reason: string }
  | { type: "gear"; reason: string }
  | { type: "ink"; n: number; reason: string }
  | { type: "miles"; n: number; reason: string }
  | { type: "golden"; seconds: number; reason: string }
  | { type: "craft"; id: string; reason: string };

// BY_ID also includes aliases and number labels without their own slot.
const slots = new Set(ALL_WORDS.map(w => w.id));
export const cardCount = (): number => Object.keys(E().words).filter(id => slots.has(id) && E().words[id].col).length;

/** Retain old learning histories and titles. Exchange inaccessible synthetic
 * cards for the price of a craft, once, without changing a real card. */
export function reconcileAlbum(): void {
  const e = E();
  for (const [id, word] of Object.entries(e.words)) {
    if (!word.col || slots.has(id) || !/^(ph|ord)-/.test(id)) continue;
    delete word.col;
    e.ink += CFG.ink.inkPerCard;
    saveEngage();
  }
}

let rng: () => number = Math.random;
/** Tests inject a seeded generator. */
export function setRng(f: () => number): void { rng = f; }
let poolOf: () => string[] = () => [];
/** The ids of every unlocked word (the director wires this to the store). */
export function setPoolProvider(f: () => string[]): void { poolOf = f; }
/** Never longer than one golden hour lasts: one that began while the phone's clock ran a year ahead is over when the clock is right again. */
export const goldenActive = (t = now()): boolean => { const left = E().goldenUntil - t; return left > 0 && left <= CFG.goldenHour.seconds * 1000; };
/** A chest he has earned: it waits in the saved entry until he has opened it, whatever happens to the game he is in. */
export function owe(g: Extract<Grant, { type: "chest" }>, before = false): void { const e = E(), l = (e.pendingChests ??= []); if (l.length < 12) { if (before && !e.revealed) l.unshift(g); else l.push(g); } }
/** A piece of armor he has earned; the app hands it over at the forge (QuestApp giveGear). */
export const oweGear = (): void => { const e = E(); e.gearDue = (e.gearDue ?? 0) + 1; };
const RANK: Record<Rarity, number> = { common: 0, rare: 1, golden: 2 };

/** Add a card to the album; a duplicate becomes ink (so nothing is ever worthless). */
export function collect(id: string, reason: string): Grant {
  if (!slots.has(id)) {
    const n = CFG.ink.perDuplicate;
    E().ink += n;
    saveEngage();
    return { type: "ink", n, reason };
  }
  const w = (E().words[id] ??= wx(id)), dup = !!w.col;
  if (dup) E().ink += CFG.ink.perDuplicate; else w.col = 1;
  track("card", id, dup ? "dup" : "new");
  saveEngage();
  return { type: "card", id, rarity: rarityOf(id), dup, reason };
}
/** Words the player has met but whose card is not yet in the album, best-rarity first when `min` is set. */
function uncollected(min: Rarity): string[] {
  const all = poolOf().filter((id) => slots.has(id) && (E().words[id]?.pk ?? 0) >= 1 && !E().words[id]?.col && RANK[rarityOf(id)] >= RANK[min]);
  return all;
}
function pickWord(prefer: string | null, min: Rarity): string | null {
  if (prefer && !slots.has(prefer)) prefer = null;
  const cand = uncollected(min);
  if (prefer && RANK[rarityOf(prefer)] >= RANK[min] && !E().words[prefer]?.col) return prefer;
  if (cand.length) return cand[Math.floor(rng() * cand.length)];
  // nothing new at that rarity: any word of that rarity the player has met (a duplicate → ink), else the answered word
  const met = poolOf().filter((id) => slots.has(id) && (E().words[id]?.pk ?? 0) >= 1 && RANK[rarityOf(id)] >= RANK[min]);
  if (met.length) return met[Math.floor(rng() * met.length)];
  return prefer;
}

/** A qualifying action = a correct, unassisted, word-critical answer outside an exam. Returns a card grant when the drop fires. */
export function maybeDrop(wordId: string): Grant | null {
  const e = E();
  e.sinceDrop++;
  const first = !e.firstDone;
  const fire = first || e.sinceDrop >= CFG.drop.pity || rng() < CFG.drop.chance;
  if (!fire) { saveEngage(); return null; }
  const id = pickWord(wordId, goldenActive() ? "rare" : "common");
  if (!id) { saveEngage(); return null; }
  e.sinceDrop = 0; e.firstDone = 1;
  return collect(id, first ? "first" : goldenActive() ? "golden-hour" : "drop");
}

/** Open a chest: rolls the published table. Gear is returned as its own grant (the UI hands it to the armor forge). */
export function openChest(kind: "milestone" | "camp" | "daily" | "first", t = now()): Grant[] {
  const e = E(), C = CFG.chest, r = rng(), out: Grant[] = [];
  e.chestsOpened++;
  track("chest", kind, e.chestsOpened);
  const card = (min: Rarity, why: string) => { const id = pickWord(null, min); if (id) out.push(collect(id, why)); else { e.ink += 3; out.push({ type: "ink", n: 3, reason: why }); } };
  if (kind === "first") { card("common", "first-chest"); }
  else if (r < C.common) card("common", "chest-common");
  else if (r < C.common + C.rare) card("rare", "chest-rare");
  else if (r < C.common + C.rare + C.gear) { oweGear(); out.push({ type: "gear", reason: "chest-gear" }); }
  else { e.goldenUntil = t + CFG.goldenHour.seconds * 1000; out.push({ type: "golden", seconds: CFG.goldenHour.seconds, reason: "chest-golden" }); card("rare", "chest-golden"); }
  for (const g of out) if (g.type === "card") out.push(...(checkSet(g.id) ?? []));
  saveEngage();
  return out;
}

/** Roll the golden hour once per game session (deterministic per day + session number, so it is reproducible). */
export function rollGoldenHour(t = now()): Grant | null {
  const e = E(), day = dayKey(t);
  if (e.sessionsToday.day !== day) e.sessionsToday = { day, n: 0 };
  e.sessionsToday.n++; e.sessions++;
  const r = seeded(`golden|${day}|${e.sessions}`)();
  if (r < 1 / CFG.goldenHour.oneIn) {
    e.goldenUntil = t + CFG.goldenHour.seconds * 1000;
    track("golden", day, e.sessions);
    saveEngage();
    return { type: "golden", seconds: CFG.goldenHour.seconds, reason: "golden-hour" };
  }
  saveEngage();
  return null;
}

/** Miles: the universal progress currency. The camp bar fills; when it overflows a camp chest opens. Returns grants (miles first, then the chest). */
export function addMiles(n: number, reason: string): Grant[] {
  const e = E(), out: Grant[] = [];
  if (n <= 0) return out;
  e.miles += n; e.milesTotal += n;
  out.push({ type: "miles", n, reason });
  const bars = Math.floor(e.miles / CFG.miles.campBar); e.miles -= bars * CFG.miles.campBar;
  for (let i = 0; i < Math.min(bars, 12); i++) { const g = { type: "chest", kind: "camp", reason: "camp-bar" } as const; owe(g); out.push(g); }
  saveEngage();
  return out;
}
export const milesToChest = (): number => Math.max(0, CFG.miles.campBar - E().miles);

/** A station's set (all its words' cards) completed → plaque + bonus miles + league points. */
export function setProgress(station: number): { have: number; total: number } {
  const ws = stationWords(station);
  let have = 0; for (const w of ws) if (E().words[w.id]?.col) have++;
  return { have, total: ws.length };
}
export function checkSet(wordId: string, onPoints?: (n: number) => void): Grant[] | null {
  const st = BY_ID[wordId]?.st; if (!st) return null;
  const e = E(), id = `set-${st}`;
  if (e.setsDone.includes(id)) return null;
  const p = setProgress(st - 1);
  if (p.total === 0 || p.have < p.total) return null;
  e.setsDone.push(id); e.badges.push(id);
  const points = earn("set", 1);
  onPoints?.(points);
  track("set", id);
  oweGear(); // the one place a full set hands its armor over: an answer, a chest, the daily page and a card made from ink all come through here
  return [...addMiles(30, "set"), { type: "gear", reason: "set-complete" } as Grant];
}

/** Craft a chosen missing COMMON card from ink (10 ink = 1 card). Returns the grant or null if it cannot be done. */
export function craft(id: string): Grant | null {
  const e = E();
  if (!slots.has(id) || e.ink < CFG.ink.inkPerCard || e.words[id]?.col || rarityOf(id) !== "common") return null;
  e.ink -= CFG.ink.inkPerCard;
  const w = (e.words[id] ??= wx(id)); w.col = 1;
  if (w.pk < 1) w.pk = 1;
  track("craft", id);
  checkSet(id);
  saveEngage();
  return { type: "craft", id, reason: "ink" };
}
