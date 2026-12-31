/**
 * THE ARMOR OF GOD, TIERED. Six pieces (Ephesians 6), eight tiers each: wood → bronze → iron → steel →
 * silver → gold → glorious gold. Every tier is visibly different on the pilgrim and gives a stronger PLAY benefit
 * (never a better learning score, never an exam advantage). A tier is earned with coins AND a goal that fits the
 * piece (learn words → belt, walk the roads → shoes, 3-star games → breastplate, 3-star roads → shield,
 * keep playing → helmet, collect stars → sword). Treasure chests can also drop a free upgrade.
 */
import { S, commit, learnedCount, type Gear } from "./store";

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

// Prices and goals come from a simulated player who walks the whole road once (road + 3 games per stop, scripts/sim-armor.cjs): about 1,450 coins at the
// Cross and 4,300 at the end, more with the sword. Something to forge at nearly every stop; the last tier falls due at the Celestial City.
const BASE_COST = [25, 40, 55, 70, 85, 110, 135, 160];
const HINTS: Table = [1, 1, 2, 2, 3, 3, 4, 5];
const LIVES: Table = [1, 1, 1, 2, 2, 3, 3, 4];
const SLOW: Table = [0.95, 0.92, 0.89, 0.86, 0.82, 0.78, 0.74, 0.7];
const SHIELD: Table = [1, 1, 2, 2, 3, 3, 4, 5];
const REVIVE: Table = [1, 1, 1, 2, 2, 2, 3, 3];
const COINS: Table = [1.1, 1.2, 1.3, 1.4, 1.5, 1.65, 1.8, 2];
const SWORD_HINTS: Table = [0, 0, 0, 1, 1, 1, 2, 2];

const sum = (o: Record<string, number> | undefined) => Object.values(o ?? {}).reduce((a, b) => a + b, 0);
const count3 = (o: Record<string, number> | undefined, roads: boolean) => Object.entries(o ?? {}).filter(([k, v]) => v >= 3 && k.startsWith("camino-") === roads).length;

export const PIECES: PieceDef[] = [
  { id: "belt", es: "Cinturón de la Verdad", en: "Belt of Truth", verse: "Efesios 6:14", emoji: "🎗️", factor: 1,
    perk: (t) => ({ es: `+${HINTS[t - 1]} ${HINTS[t - 1] === 1 ? "pista" : "pistas"} en cada juego`, en: `+${HINTS[t - 1]} hint${HINTS[t - 1] === 1 ? "" : "s"} in every game` }),
    goal: { es: "Palabras nuevas que ya conoce", en: "words learned", icon: "📚", need: [10, 25, 45, 70, 100, 135, 175, 220], have: learnedCount } },
  { id: "shoes", es: "Calzado de la Paz", en: "Shoes of Peace", verse: "Efesios 6:15", emoji: "👟", factor: 1.1,
    perk: (t) => ({ es: `Los juegos van ${Math.round((1 - SLOW[t - 1]) * 100)}% más lentos`, en: `Games run ${Math.round((1 - SLOW[t - 1]) * 100)}% slower` }),
    goal: { es: "caminos recorridos", en: "roads walked", icon: "🏃", need: [13, 14, 16, 19, 23, 27, 32, 37], have: () => S().route ?? 0 } },
  { id: "breastplate", es: "Coraza de Justicia", en: "Breastplate of Righteousness", verse: "Efesios 6:14", emoji: "🛡️", factor: 1.4,
    perk: (t) => ({ es: `+${LIVES[t - 1]} ${LIVES[t - 1] === 1 ? "vida" : "vidas"} en cada juego`, en: `+${LIVES[t - 1]} li${LIVES[t - 1] === 1 ? "fe" : "ves"} in every game` }),
    goal: { es: "juegos con 3 estrellas", en: "games with 3 stars", icon: "⭐", need: [2, 8, 10, 13, 16, 20, 25, 30], have: () => count3(S().stars, false) } },
  { id: "shield", es: "Escudo de la Fe", en: "Shield of Faith", verse: "Efesios 6:16", emoji: "🔰", factor: 1.5,
    perk: (t) => ({ es: `Perdona ${SHIELD[t - 1]} ${SHIELD[t - 1] === 1 ? "error" : "errores"} en cada juego`, en: `Forgives ${SHIELD[t - 1]} mistake${SHIELD[t - 1] === 1 ? "" : "s"} per game` }),
    goal: { es: "caminos con 3 estrellas", en: "roads with 3 stars", icon: "🌟", need: [3, 9, 12, 15, 18, 22, 27, 32], have: () => count3(S().stars, true) } },
  { id: "helmet", es: "Yelmo de la Salvación", en: "Helmet of Salvation", verse: "Efesios 6:17", emoji: "⛑️", factor: 1.6,
    perk: (t) => ({ es: `${REVIVE[t - 1]} ${REVIVE[t - 1] === 1 ? "segunda oportunidad" : "segundas oportunidades"} al caer`, en: `${REVIVE[t - 1]} second chance${REVIVE[t - 1] === 1 ? "" : "s"} when you fall` }),
    goal: { es: "juegos jugados", en: "games played", icon: "🎮", need: [30, 60, 70, 82, 98, 114, 134, 154], have: () => sum(S().plays) } },
  { id: "sword", es: "Espada del Espíritu", en: "Sword of the Spirit", verse: "Efesios 6:17", emoji: "⚔️", factor: 2,
    perk: (t) => ({ es: `×${COINS[t - 1].toFixed(2).replace(/0$/, "")} monedas${SWORD_HINTS[t - 1] ? ` y +${SWORD_HINTS[t - 1]} ${SWORD_HINTS[t - 1] === 1 ? "pista" : "pistas"}` : ""}`, en: `×${COINS[t - 1].toFixed(2).replace(/0$/, "")} coins${SWORD_HINTS[t - 1] ? ` and +${SWORD_HINTS[t - 1]} hint${SWORD_HINTS[t - 1] === 1 ? "" : "s"}` : ""}` }),
    goal: { es: "estrellas ganadas", en: "stars earned", icon: "✨", need: [60, 115, 135, 150, 168, 186, 204, 222], have: () => sum(S().stars) + sum(S().mstars) } },
];
export const PIECE_BY_ID = Object.fromEntries(PIECES.map((p) => [p.id, p])) as Record<Gear, PieceDef>;

export const tierOf = (g: Gear): number => S().gear?.[g] ?? 0;
/** Does a chest's "piece of armor" bring armor? Only after the Cross, and as long as something can still get better. Otherwise it brings coins (T.chestCoins says "quince"). The page of the chest and the giving ask the same question. */
export const armorComes = (): boolean => S().stage >= 1 && PIECES.some((p) => tierOf(p.id) < MAX_TIER);
export const CHEST_COINS = 15;
export const costOf = (g: Gear, tier: number): number => Math.round((BASE_COST[tier - 1] * PIECE_BY_ID[g].factor) / 5) * 5;
export const goalNeed = (g: Gear, tier: number): number => PIECE_BY_ID[g].goal.need[tier - 1];

/** What lies between two whole steps (the owner's rule: whatever is paid for must be seen to help): a tier that adds no whole heart adds a part of one, and a part comes in as a whole one in that share of the games (bag.ts). */
const PART: Partial<Record<Gear, Table>> = { breastplate: [0, 0.25, 0.5, 0, 0.5, 0, 0.5, 0], belt: [0, 0.5, 0, 0.5, 0, 0.5, 0, 0], shield: [0, 0.5, 0, 0.5, 0, 0.5, 0, 0], helmet: [0, 0.25, 0.5, 0, 0.25, 0.5, 0, 0.5] };
export type Perks = { lives: number; hints: number; slow: number; shield: number; revive: number; coinBonus: number };
/** Play help only. Reads the tiers; never touches mastery, and exams ignore it (see GameDef.exam). */
export function perks(better?: Gear, read = tierOf): Perks { // `better` = as if this piece were one tier higher (the armory shows what he would win)
  const t = (g: Gear) => Math.min(MAX_TIER, read(g) + (g === better ? 1 : 0));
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

/** The same with the parts: 5.5 lives = one more heart in every second game. */
export function finePerks(better?: Gear): Perks {
  const p = perks(better), part = (g: Gear) => { const t = Math.min(MAX_TIER, tierOf(g) + (g === better ? 1 : 0)); return t ? PART[g]![t - 1] : 0; };
  p.lives += part("breastplate"); p.hints += part("belt"); p.shield += part("shield"); p.revive += part("helmet"); return p;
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
