/**
 * THE ARMOR OF GOD, TIERED. Six pieces (Ephesians 6), eight tiers each: wood → bronze → iron → steel →
 * silver → gold → glorious gold. Every tier is visibly different on the pilgrim and gives a stronger PLAY benefit
 * (never a better learning score, never an exam advantage). A tier is earned with coins AND a goal that fits the
 * piece (learn words → belt, explore villages → shoes, perfect games → breastplate, perfect missions → shield,
 * keep playing → helmet, collect stars → sword). Treasure chests can also drop a free upgrade.
 */
import { S, commit, masteredCount, type Gear } from "./store";

export const MAX_TIER = 8;
export const MATERIALS = [
  { es: "de madera", en: "wooden", emoji: "🪵", name: "Madera" },
  { es: "de bronce", en: "bronze", emoji: "🥉", name: "Bronce" },
  { es: "de hierro", en: "iron", emoji: "⚙️", name: "Hierro" },
  { es: "de acero", en: "steel", emoji: "🔩", name: "Acero" },
  { es: "de plata de la Palabra", en: "silver of the Word", emoji: "🥈", name: "Plata de la Palabra" },
  { es: "de plata santa", en: "holy silver", emoji: "✨", name: "Plata santa" },
  { es: "de oro", en: "gold", emoji: "🥇", name: "Oro" },
  { es: "de oro celestial", en: "celestial gold", emoji: "👑", name: "Oro celestial" },
] as const;

type Table = readonly number[];
export type PieceDef = {
  id: Gear; es: string; en: string; verse: string; emoji: string; factor: number;
  perk(tier: number): { es: string; en: string };
  goal: { es: string; en: string; icon: string; need: Table; have(): number };
};

const BASE_COST = [20, 45, 90, 160, 260, 400, 600, 900];
const HINTS: Table = [1, 1, 2, 2, 3, 3, 4, 5];
const LIVES: Table = [1, 1, 1, 2, 2, 3, 3, 4];
const SLOW: Table = [0.95, 0.92, 0.89, 0.86, 0.82, 0.78, 0.74, 0.7];
const SHIELD: Table = [1, 1, 2, 2, 3, 3, 4, 5];
const REVIVE: Table = [1, 1, 1, 2, 2, 2, 3, 3];
const COINS: Table = [1.1, 1.2, 1.3, 1.4, 1.5, 1.65, 1.8, 2];
const SWORD_HINTS: Table = [0, 0, 0, 1, 1, 1, 2, 2];

const sum = (o: Record<string, number> | undefined) => Object.values(o ?? {}).reduce((a, b) => a + b, 0);
const count3 = (o: Record<string, number> | undefined) => Object.values(o ?? {}).filter((v) => v >= 3).length;
const touched = () => Object.values(S().villages ?? {}).reduce((a, v) => a + v.length, 0);

export const PIECES: PieceDef[] = [
  { id: "belt", es: "Cinturón de la Verdad", en: "Belt of Truth", verse: "Efesios 6:14", emoji: "🎗️", factor: 1,
    perk: (t) => ({ es: `+${HINTS[t - 1]} ${HINTS[t - 1] === 1 ? "pista" : "pistas"} en cada juego`, en: `+${HINTS[t - 1]} hint${HINTS[t - 1] === 1 ? "" : "s"} in every game` }),
    goal: { es: "palabras dominadas", en: "words mastered", icon: "📚", need: [5, 12, 25, 45, 75, 120, 180, 260], have: masteredCount } },
  { id: "shoes", es: "Calzado de la Paz", en: "Shoes of Peace", verse: "Efesios 6:15", emoji: "👟", factor: 1.1,
    perk: (t) => ({ es: `Los juegos van ${Math.round((1 - SLOW[t - 1]) * 100)}% más lentos`, en: `Games run ${Math.round((1 - SLOW[t - 1]) * 100)}% slower` }),
    goal: { es: "cosas tocadas en las aldeas", en: "things touched in villages", icon: "🏘️", need: [6, 14, 25, 40, 60, 85, 115, 150], have: touched } },
  { id: "breastplate", es: "Coraza de Justicia", en: "Breastplate of Righteousness", verse: "Efesios 6:14", emoji: "🛡️", factor: 1.4,
    perk: (t) => ({ es: `+${LIVES[t - 1]} ${LIVES[t - 1] === 1 ? "vida" : "vidas"} en cada juego`, en: `+${LIVES[t - 1]} li${LIVES[t - 1] === 1 ? "fe" : "ves"} in every game` }),
    goal: { es: "juegos con 3 estrellas", en: "games with 3 stars", icon: "⭐", need: [1, 2, 4, 6, 9, 13, 17, 22], have: () => count3(S().stars) } },
  { id: "shield", es: "Escudo de la Fe", en: "Shield of Faith", verse: "Efesios 6:16", emoji: "🔰", factor: 1.5,
    perk: (t) => ({ es: `Perdona ${SHIELD[t - 1]} ${SHIELD[t - 1] === 1 ? "error" : "errores"} en cada juego`, en: `Forgives ${SHIELD[t - 1]} mistake${SHIELD[t - 1] === 1 ? "" : "s"} per game` }),
    goal: { es: "misiones con 3 estrellas", en: "missions with 3 stars", icon: "🎯", need: [1, 3, 5, 8, 12, 17, 23, 30], have: () => count3(S().mstars) } },
  { id: "helmet", es: "Yelmo de la Salvación", en: "Helmet of Salvation", verse: "Efesios 6:17", emoji: "⛑️", factor: 1.6,
    perk: (t) => ({ es: `${REVIVE[t - 1]} ${REVIVE[t - 1] === 1 ? "segunda oportunidad" : "segundas oportunidades"} al caer`, en: `${REVIVE[t - 1]} second chance${REVIVE[t - 1] === 1 ? "" : "s"} when you fall` }),
    goal: { es: "juegos jugados", en: "games played", icon: "🎮", need: [3, 8, 15, 25, 40, 60, 85, 120], have: () => sum(S().plays) } },
  { id: "sword", es: "Espada del Espíritu", en: "Sword of the Spirit", verse: "Efesios 6:17", emoji: "⚔️", factor: 2,
    perk: (t) => ({ es: `×${COINS[t - 1].toFixed(2).replace(/0$/, "")} monedas${SWORD_HINTS[t - 1] ? ` y +${SWORD_HINTS[t - 1]} ${SWORD_HINTS[t - 1] === 1 ? "pista" : "pistas"}` : ""}`, en: `×${COINS[t - 1].toFixed(2).replace(/0$/, "")} coins${SWORD_HINTS[t - 1] ? ` and +${SWORD_HINTS[t - 1]} hint${SWORD_HINTS[t - 1] === 1 ? "" : "s"}` : ""}` }),
    goal: { es: "estrellas ganadas", en: "stars earned", icon: "🌟", need: [3, 9, 18, 30, 48, 72, 100, 140], have: () => sum(S().stars) + sum(S().mstars) } },
];
export const PIECE_BY_ID = Object.fromEntries(PIECES.map((p) => [p.id, p])) as Record<Gear, PieceDef>;

export const tierOf = (g: Gear): number => S().gear?.[g] ?? 0;
export const costOf = (g: Gear, tier: number): number => Math.round((BASE_COST[tier - 1] * PIECE_BY_ID[g].factor) / 5) * 5;
export const goalNeed = (g: Gear, tier: number): number => PIECE_BY_ID[g].goal.need[tier - 1];

export type Perks = { lives: number; hints: number; slow: number; shield: number; revive: number; coinBonus: number };
/** Play help only. Reads the tiers; never touches mastery, and exams ignore it (see GameDef.exam). */
export function perks(): Perks {
  const t = (g: Gear) => tierOf(g);
  const at = (tab: Table, g: Gear, none: number) => (t(g) > 0 ? tab[t(g) - 1] : none);
  return {
    lives: 3 + at(LIVES, "breastplate", 0),
    hints: 1 + at(HINTS, "belt", 0) + at(SWORD_HINTS, "sword", 0),
    slow: at(SLOW, "shoes", 1),
    shield: at(SHIELD, "shield", 0),
    revive: at(REVIVE, "helmet", 0),
    coinBonus: at(COINS, "sword", 1),
  };
}

export type Check = { ok: boolean; reason: "max" | "cross" | "goal" | "coins" | null; cost: number; have: number; need: number };
/** Can this piece go up one tier right now? (the goal AND the coins) */
export function check(g: Gear): Check {
  const next = tierOf(g) + 1;
  if (next > MAX_TIER) return { ok: false, reason: "max", cost: 0, have: 0, need: 0 };
  const cost = costOf(g, next), need = goalNeed(g, next), have = PIECE_BY_ID[g].goal.have();
  if (S().stage < 1) return { ok: false, reason: "cross", cost, have, need };
  if (have < need) return { ok: false, reason: "goal", cost, have, need };
  if (S().coins < cost) return { ok: false, reason: "coins", cost, have, need };
  return { ok: true, reason: null, cost, have, need };
}
/** Pay and raise one tier. Returns the new tier (0 if it was not allowed). */
export function upgrade(g: Gear): number {
  const c = check(g);
  if (!c.ok) return 0;
  const s = S();
  s.coins -= c.cost;
  const tier = tierOf(g) + 1;
  (s.gear ??= {})[g] = tier;
  s.stage = 2;
  commit();
  return tier;
}
/** Free tier (treasure chest): ignores coins and goal. */
export function gift(g: Gear): number {
  const s = S();
  const tier = Math.min(MAX_TIER, tierOf(g) + 1);
  (s.gear ??= {})[g] = tier;
  s.stage = Math.max(s.stage, 2) as 2;
  commit();
  return tier;
}
export const upgradable = (): Gear[] => PIECES.filter((p) => check(p.id).ok).map((p) => p.id);
export const gearMap = (): Record<string, number> => ({ ...(S().gear ?? {}) }) as Record<string, number>;
export const setBonus = (): number => (PIECES.every((p) => tierOf(p.id) > 0) ? Math.min(...PIECES.map((p) => tierOf(p.id))) : 0);
