/**
 * Every tunable number of the engagement layer (docs/DESIGN-ENGAGEMENT.md). Change numbers HERE, never in code — a number
 * can be A/B-tested by overriding a key via `localStorage["palabra.quest.cfg"]` (JSON) without a rebuild.
 */
const BASE = {
  /** Micro-rewards: a word-card drop on a qualifying action (a correct, unassisted, word-critical answer). */
  drop: { chance: 0.25, pity: 6 },
  /** Chest contents (published to parents in the report). Must sum to 1. */
  chest: { common: 0.6, rare: 0.25, gear: 0.1, golden: 0.05 },
  /** "Golden hour": about 1 session in `oneIn`; for `seconds`, every drop is rare-or-better. */
  goldenHour: { oneIn: 40, seconds: 180 },
  /** Miles — the shared progress currency. The camp chest bar fills with miles; a 10–15 min session earns 60–90 % of it. */
  miles: { perCorrect: 1, perWin: 5, perStar: 2, featuredMult: 2, campBar: 90 },
  /** Duplicate cards become ink; `inkPerCard` ink crafts a chosen missing common card. */
  ink: { perDuplicate: 1, inkPerCard: 10 },
  /** First `warmSeconds` of a game session: only confidence + new words (no overdue ambush). */
  warm: { seconds: 60 },
  /** A game session counts as "a session" for surprise spacing when it lasts at least this many answers. */
  surprise: { meanGapSessions: 2.5, minGapSessions: 1 },
  /** Weekly league. */
  league: {
    size: 10, ghostsMin: 6, dailyCap: 150, promote: 3, relegate: 2,
    points: { mastered: 10, golden: 25, set: 30, personalBest: 15, daily: 5, correct: 1 },
    tiers: ["Bronce", "Plata", "Oro", "Diamante", "Celestial"],
    /** Ghost pace relative to the player's own recent pace. */
    ghostPace: [0.8, 1.2],
    /** A rival that drifts further than this share away is replaced by a nearer one. */
    rivalReplaceGap: 0.25,
  },
  /** Mastery state machine thresholds (spec C2). */
  mastery: { learningExposures: 2, knownCorrect: 4, knownGames: 2, knownMissRate: 0.3, masteredGapDays: 7, masteredGames: 3, goldenRetentions: 3, goldenGapDays: 14, rescueMisses: 3 },
  /** Parent layer. */
  parent: { defaultSessionLimitMinutes: null as number | null },
  /** Event log ring-buffer size. */
  events: { max: 3000 },
  /** Reward-feel bounds the tests enforce. */
  featured: { count: 3 },
};
export type Cfg = typeof BASE;
function load(): Cfg {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem("palabra.quest.cfg") : null;
    if (!raw) return BASE;
    const o = JSON.parse(raw) as Record<string, Record<string, unknown>>;
    const out = JSON.parse(JSON.stringify(BASE)) as Record<string, Record<string, unknown>>;
    for (const k of Object.keys(o)) if (out[k] && typeof o[k] === "object") Object.assign(out[k], o[k]);
    return out as unknown as Cfg;
  } catch { return BASE; }
}
export const CFG: Cfg = load();
