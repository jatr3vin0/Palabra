// @ts-nocheck: a small tool run by bun, not a part of the app
/**
 * Simulates a learner for a year to test the learning engine (src/quest/srs.ts) against a no-scheduling baseline.
 *   bun scripts/sim-srs.ts [promptsPerDay=40] [days=365]
 * Learner model: recall probability = exp(-elapsedDays / stability). A successful, SPACED recall multiplies stability by 2.1 (massed repeats only 1.1);
 * a failure cuts it to 40%. A brand-new word is a ~45% guess at first sight. This is a model, not a person — it checks the maths, not the fun.
 */
import { GAP, isMastered, isNew, newCard, plan, review, type Card } from "../src/quest/srs";
const PER_DAY = +(process.argv[2] ?? 40), DAYS = +(process.argv[3] ?? 365), WORDS = 5000, STATION = 167;
const PROFILE = process.argv[4] === "weak" ? { first: 0.4, s1: 0.8, massed: 1.2, spaced: 1.9, fail: 0.4 } : { first: 0.5, s1: 1.3, massed: 1.4, spaced: 2.4, fail: 0.5 };
function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
type Mem = { S: number; t: number; known: boolean };
function run(policy: "engine" | "random", seed = 1) {
  const schedule = rng(101), R = rng(seed), cards: Card[] = Array.from({ length: WORDS }, newCard), mem: Mem[] = Array.from({ length: WORDS }, () => ({ S: 0.5, t: 0, known: false }));
  const out: Array<Record<string, number>> = []; let prompts = 0, fails = 0;
  const ids = Array.from({ length: WORDS }, (_, i) => String(i));
  let unlocked = STATION; // words of stations unlocked so far; the next station opens when the current one is mostly learned
  for (let day = 0; day < DAYS; day++) {
    let batchLast: string[] = [];
    for (let b = 0; b < PER_DAY / 10; b++) {
      const now = (day + 0.2 + b * 0.05) * 86400e3;
      const cur = Math.min(unlocked, WORDS), stationStart = Math.floor((cur - 1) / STATION) * STATION;
      const pool = ids.slice(0, cur), current = ids.slice(stationStart, cur).concat(ids.slice(0, stationStart).filter((x) => isNew(cards[+x])));  // the station being played, then backfill
      const pick = policy === "engine"
        ? plan({ n: 10, now, cards: (id) => cards[+id], pool, current, rnd: schedule, maxNew: 3, exclude: batchLast })
        : Array.from({ length: 10 }, () => { const seen = pool.filter((id) => !isNew(cards[+id])); const news = current.filter((id) => isNew(cards[+id])); return R() < 0.25 && news.length ? news[0] : seen.length ? seen[Math.floor(R() * seen.length)] : news[0]; });
      batchLast = pick.slice(-4);
      for (const id of pick) {
        const i = +id, m = mem[i], el = (now / 86400e3) - m.t; let ok: boolean;
        if (!m.known) { ok = R() < PROFILE.first; m.known = true; m.S = ok ? PROFILE.s1 : PROFILE.s1 / 2; } else { ok = R() < Math.exp(-el / m.S); m.S = ok ? m.S * (el >= 0.5 * m.S ? PROFILE.spaced : PROFILE.massed) : Math.max(0.3, m.S * PROFILE.fail); }
        m.t = now / 86400e3; cards[i] = review(cards[i], ok, now); prompts++; if (!ok) fails++;
      }
      // the next station opens when 70% of the current one is learned (box ≥ 1)
      const st = ids.slice(stationStart, cur); if (st.filter((x) => cards[+x].box >= 1).length >= 0.7 * st.length && unlocked < WORDS) unlocked += STATION;
    }
    if ([6, 29, 89, 179, 364].includes(day)) {
      const t = (day + 1);
      const learned = cards.filter((c, i) => mem[i].known && !isNew(c));
      const rec = learned.map((c, i) => 0).length; // placeholder to keep types simple
      let sum = 0, good = 0, n = 0;
      for (let i = 0; i < WORDS; i++) if (mem[i].known) { const p = Math.exp(-(t + 0.2 - mem[i].t) / mem[i].S); sum += p; if (p >= 0.8) good++; n++; }
      out.push({ day: t, seenWords: n, masteredByEngine: cards.filter(isMastered).length, retentionNow: +(100 * sum / Math.max(1, n)).toFixed(1), knownAbove80: good, unlockedWords: Math.min(unlocked, WORDS), failRate: +(100 * fails / prompts).toFixed(1) });
      void rec;
    }
  }
  return out;
}
if (import.meta.main) for (const policy of ["engine", "random"] as const) {
  console.log(`\n=== ${policy === "engine" ? "NEW ENGINE (spaced, failed words return)" : "BASELINE (random known words, no scheduling)"} — ${PER_DAY} prompts/day ===`);
  console.table(run(policy));
}

// Independent test of unaided recall, before any help from the choices.
export const curves = {
  exponential: (age: number) => Math.exp(-age),
  power: (age: number) => 1 / (1 + age),
  harsh: (age: number) => Math.exp(-1.8 * Math.sqrt(age)),
};
export { rng };
