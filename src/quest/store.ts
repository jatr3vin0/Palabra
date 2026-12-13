/**
 * Persistent state for the quest world:
 *  - MASTERY: one per-word record shared by EVERY game. Armor perks never touch it.
 *  - SAVE: the pilgrim (look, coins, gear), story stage, per-game stars.
 * localStorage only; corrupt data falls back to fresh state, never a crash.
 */
import { ALL_WORDS, MUNDO, UNIT_BY_ID, UNITS, type Unit, type Word } from "./words";

export type Rec = { box: number; right: number; wrong: number; last: number };
export type Gear = "belt" | "breastplate" | "shoes" | "shield" | "helmet" | "sword";
export type Save = {
  v: 1;
  gender: "boy" | "girl" | null;
  skin: number;
  coins: number;
  stage: 0 | 1 | 2; // 0 rags (burden) · 1 white robe (after the Cross) · 2 armor started
  owned: Gear[];
  worn: Gear[];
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
  const clash = (a: Word, b: Word) => a.es.toLowerCase() === b.es.toLowerCase() || a.en.toLowerCase() === b.en.toLowerCase();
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
  return (save ??= { ...freshSave(), ...read<Partial<Save>>(SK, freshSave) });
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

// ---------------- gear ----------------
export type GearDef = {
  id: Gear; es: string; en: string; verse: string; price: number; emoji: string;
  perk: { es: string; en: string };
};
/** Armor of God, Ephesians 6:14–17. Perks help PLAY only — never the learning score. */
export const GEAR: GearDef[] = [
  { id: "belt", es: "Cinturón de la Verdad", en: "Belt of Truth", verse: "Efesios 6:14", price: 20, emoji: "🎗️",
    perk: { es: "Una pista extra en cada juego", en: "One extra hint in every game" } },
  { id: "shoes", es: "Calzado de la Paz", en: "Shoes of Peace", verse: "Efesios 6:15", price: 25, emoji: "👟",
    perk: { es: "El juego va un poco más lento", en: "Games run a little slower" } },
  { id: "breastplate", es: "Coraza de Justicia", en: "Breastplate of Righteousness", verse: "Efesios 6:14", price: 35, emoji: "🛡️",
    perk: { es: "Una vida extra", en: "One extra life" } },
  { id: "shield", es: "Escudo de la Fe", en: "Shield of Faith", verse: "Efesios 6:16", price: 40, emoji: "🔰",
    perk: { es: "Perdona el primer error", en: "Forgives your first mistake" } },
  { id: "helmet", es: "Yelmo de la Salvación", en: "Helmet of Salvation", verse: "Efesios 6:17", price: 45, emoji: "⛑️",
    perk: { es: "Una segunda oportunidad al caer", en: "A second chance when you fall" } },
  { id: "sword", es: "Espada del Espíritu", en: "Sword of the Spirit", verse: "Efesios 6:17", price: 60, emoji: "⚔️",
    perk: { es: "Una pista más y más monedas", en: "One more hint and extra coins" } },
];
export const GEAR_BY_ID = Object.fromEntries(GEAR.map((g) => [g.id, g])) as Record<Gear, GearDef>;

export type Perks = { lives: number; hints: number; slow: number; shield: number; revive: number; coinBonus: number };
export function perks(): Perks {
  const w = new Set(S().worn);
  return {
    lives: 3 + (w.has("breastplate") ? 1 : 0),
    hints: 1 + (w.has("belt") ? 1 : 0) + (w.has("sword") ? 1 : 0),
    slow: w.has("shoes") ? 0.85 : 1,
    shield: w.has("shield") ? 1 : 0,
    revive: w.has("helmet") ? 1 : 0,
    coinBonus: w.has("sword") ? 1.25 : 1,
  };
}
export function buy(g: Gear): boolean {
  const s = S();
  const d = GEAR_BY_ID[g];
  if (s.owned.includes(g) || s.coins < d.price || s.stage < 1) return false;
  s.coins -= d.price;
  s.owned.push(g);
  s.worn.push(g);
  s.stage = 2;
  commit();
  return true;
}
export function toggleWear(g: Gear): void {
  const s = S();
  if (!s.owned.includes(g)) return;
  s.worn = s.worn.includes(g) ? s.worn.filter((x) => x !== g) : [...s.worn, g];
  commit();
}
