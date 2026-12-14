/**
 * Persistent state for the quest world:
 *  - MASTERY: one per-word record shared by EVERY game. Armor perks never touch it.
 *  - SAVE: the pilgrim (look, coins, gear), story stage, per-game stars.
 * localStorage only; corrupt data falls back to fresh state, never a crash.
 */
import { ALL_WORDS, MUNDO, UNIT_BY_ID, UNITS, type Unit, type Word } from "./words";

export type Rec = { box: number; right: number; wrong: number; last: number; s?: number };
export type Gear = "belt" | "breastplate" | "shoes" | "shield" | "helmet" | "sword";
export type Save = {
  v: 1;
  gender: "boy" | "girl" | null;
  skin: number;
  coins: number;
  stage: 0 | 1 | 2; // 0 rags (burden) · 1 white robe (after the Cross) · 2 armor started
  owned: Gear[]; // legacy (v1 saves): migrated into `gear`
  worn: Gear[];
  gear?: Partial<Record<Gear, number>>; // armor tier per piece: 0/absent = none, 1 wood … 8 glorious gold
  chests?: number; // treasure chests opened
  slow?: boolean; // slow voice for learners
  day?: string; // last local calendar day played (YYYY-MM-DD)
  streak?: number; // consecutive days played
  road?: number; // road stretches cleared (0..10): the pilgrim can only walk as far as the next closed barrier
  lv?: Record<string, number>; // platformer levels cleared: "world-level" → best stars
  stars: Record<string, number>; // best stars per game id (0-3)
  plays: Record<string, number>;
  last: Record<string, number>;
  immersion: 0 | 1 | 2 | 3; // 0 = English glosses shown … 3 = none
  muted: boolean;
  y?: number; // last position on the road
  villages?: Record<string, string[]>; // words touched per village
  vdone?: string[]; // villages fully explored (reward paid once)
  mstars?: Record<string, number>; // best stars per mission
  exams?: string[]; // bands passed
};

const MK = "palabra.quest.mastery.v1";
const SK = "palabra.quest.save.v1";

function read<T>(k: string, fresh: () => T): T {
  if (typeof localStorage === "undefined") return fresh();
  try {
    const raw = localStorage.getItem(k);
    if (!raw) return fresh();
    const v = JSON.parse(raw);
    return v && typeof v === "object" ? v : fresh();
  } catch {
    return fresh();
  }
}
function write(k: string, v: unknown): void {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* private mode / full — progress just won't persist */
  }
}

// ---------------- mastery ----------------
let mastery: Record<string, Rec> | null = null;
function M(): Record<string, Rec> {
  return (mastery ??= read<Record<string, Rec>>(MK, () => ({})));
}
export function rec(id: string): Rec {
  return M()[id] ?? { box: 0, right: 0, wrong: 0, last: 0 };
}
/** Record one answer. `assisted` (a hint was used) never changes mastery. */
export function record(id: string, correct: boolean, assisted = false): void {
  if (assisted) return;
  const m = M();
  const r = { ...rec(id) };
  if (correct) {
    r.right++;
    r.box = Math.min(5, r.box + 1);
  } else {
    r.wrong++;
    r.box = Math.max(0, r.box - 1);
  }
  r.last = Date.now();
  m[id] = r;
  write(MK, m);
}
/** A word that has been shown (picture + sound) but not yet asked: it graduates from stage 0 without moving up a box. */
export function markSeen(id: string): void {
  const m = M();
  if (m[id]) return;
  m[id] = { box: 0, right: 0, wrong: 0, last: Date.now(), s: 1 };
  write(MK, m);
}
/**
 * Where a word is in the picture-first ladder:
 *  0 NEW      – picture + sound, no written word
 *  1 LISTEN   – sound only, pick the picture
 *  2 PIC+WORD – see the picture, pick / read the written word
 *  3 WORD     – written Spanish ⇄ English, no picture help
 * A miss drops a box, so a word the child stumbles on comes back with pictures again.
 */
export function stageOf(id: string): 0 | 1 | 2 | 3 {
  const r = rec(id);
  if (!r.s && r.right + r.wrong === 0) return 0;
  if (r.box <= 1) return 1;
  return r.box === 2 ? 2 : 3;
}
/** The next few words the child has never met (picturable ones first), for the "palabras nuevas" lesson card before a game. */
export function teachSet(n = 4): Word[] {
  const fresh = pool().filter((w) => stageOf(w.id) === 0 && w.es.length <= 18);
  const pics = fresh.filter((w) => w.emoji);
  const out: Word[] = [];
  const clash = (a: Word, b: Word) => a.en.toLowerCase() === b.en.toLowerCase() || (!!a.emoji && a.emoji === b.emoji);
  for (const w of [...pics, ...fresh.filter((x) => !x.emoji)]) {
    if (out.length >= n) break;
    if (!out.some((o) => clash(o, w))) out.push(w);
  }
  return out;
}
const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Call once per visit. The first day is silent; coming back on a new day gives a gift that grows with the streak (a chest on every 7th day). */
export function claimDaily(): { streak: number; coins: number; chest: boolean } | null {
  const sv = S(), today = dayKey(new Date());
  if (sv.day === today) return null;
  const y = new Date(); y.setDate(y.getDate() - 1);
  const first = !sv.day;
  sv.streak = sv.day === dayKey(y) ? (sv.streak ?? 1) + 1 : 1;
  sv.day = today;
  if (first) { commit(); return null; }
  const coins = 10 + Math.min(sv.streak, 7) * 5, chest = sv.streak % 7 === 0;
  sv.coins += coins;
  if (chest) sv.chests = (sv.chests ?? 0) + 1;
  commit();
  return { streak: sv.streak, coins, chest };
}
export function masteredCount(): number {
  return Object.values(M()).filter((r) => r.box >= 3).length;
}
/** How many words are unlocked: 12 to start, +3 for every mastered word. */
export function unlockedCount(): number {
  return Math.min(ALL_WORDS.length, 12 + 3 * masteredCount());
}
export function pool(): Word[] {
  return ALL_WORDS.slice(0, unlockedCount());
}
/** Spanish level shown to the child. */
export function level(): number {
  return 1 + Math.floor(masteredCount() / 6);
}
/** Spaced-repetition gaps by Leitner box: a word is "due" once this long has passed since its last answer. */
const GAP = [0, 2 * 60e3, 10 * 60e3, 60 * 60e3, 24 * 3600e3, 3 * 24 * 3600e3];
function weight(w: Word): number {
  const r = rec(w.id);
  let x = 1 + (5 - r.box) * 1.4 + Math.min(3, r.wrong);
  if (r.right + r.wrong === 0) x += 2; // brand-new words surface quickly
  else if (Date.now() - r.last > GAP[r.box]) x += 3; // due for review
  else if (r.box >= 4) x *= 0.4; // fresh in memory: rest it
  return x;
}
/** Words the child is struggling with right now (missed more than hit, not yet solid). */
export function weakWords(n = 8): Word[] {
  return ALL_WORDS.filter((w) => {
    const r = rec(w.id);
    return r.wrong > 0 && r.box < 3;
  })
    .sort((a, b) => rec(b.id).wrong - rec(b.id).right - (rec(a.id).wrong - rec(a.id).right))
    .slice(0, n);
}
/**
 * Weighted pick of n words for ONE question round. Weak and due words come up more, in whichever game
 * the child is playing. Options never repeat a Spanish word OR an English meaning (so no two answers can
 * both be right), and very long phrases are left to the sentence games.
 */
export function pickWords(n: number, from: Word[] = pool(), exclude: string[] = []): Word[] {
  const left = from.filter((w) => !exclude.includes(w.id) && w.es.length <= 22 && w.en.length <= 26);
  const out: Word[] = [];
  const clash = (a: Word, b: Word) => a.es.toLowerCase() === b.es.toLowerCase() || a.en.toLowerCase() === b.en.toLowerCase() || (!!a.emoji && a.emoji === b.emoji);
  while (out.length < n && left.length) {
    const ws = left.map(weight);
    let r = Math.random() * ws.reduce((a, b) => a + b, 0);
    let i = 0;
    for (; i < left.length - 1; i++) {
      r -= ws[i];
      if (r <= 0) break;
    }
    const w = left[i];
    out.push(w);
    for (let k = left.length - 1; k >= 0; k--) if (clash(left[k], w)) left.splice(k, 1);
  }
  return out;
}
/** Where the child is on the A0 → C2 ladder. */
export function ladder(): { cefr: string; unit: Unit; done: number; total: number }[] {
  return UNITS.map((u) => {
    const ws = ALL_WORDS.filter((w) => w.u === u.id);
    return { cefr: u.cefr, unit: u, done: ws.filter((w) => rec(w.id).box >= 3).length, total: ws.length };
  });
}
/** The newest unit that has been unlocked (the one the child is working in). */
export function currentUnit(): Unit {
  const last = pool()[pool().length - 1];
  return UNIT_BY_ID[last?.u ?? MUNDO] ?? UNITS[0];
}
export function resetMastery(): void {
  mastery = {};
  write(MK, mastery);
}

// ---------------- save ----------------
const freshSave = (): Save => ({
  v: 1, gender: null, skin: 1, coins: 0, stage: 0, owned: [], worn: [],
  stars: {}, plays: {}, last: {}, immersion: 0, muted: false,
});
let save: Save | null = null;
export function S(): Save {
  if (!save) {
    save = { ...freshSave(), ...read<Partial<Save>>(SK, freshSave) };
    // migrate v1 saves (owned pieces) into tiers: everything owned starts at tier 1 (wood)
    const gear = (save.gear ??= {});
    for (const g of save.owned ?? []) gear[g] ??= 1;
  }
  return save;
}
export function commit(): void {
  write(SK, S());
}
export function resetAll(): void {
  save = freshSave();
  mastery = {};
  write(SK, save);
  write(MK, mastery);
}
