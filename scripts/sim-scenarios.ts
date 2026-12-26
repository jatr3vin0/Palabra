/**
 * Stress scenarios for the learning engine (src/quest/srs.ts plan()/review()): what happens at 5,000-word scale, with a big backlog,
 * a weak learner, a long break. Same toy memory model as sim-srs.ts. Run: bun scripts/sim-scenarios.ts [scenario]
 * Reports, per scenario: words met, box histogram, overdue words by box (starvation shows up as a pile in one box), share of rounds
 * that contained new words, and how long a return-from-break backlog takes to clear.
 */
import { GAP, isMastered, isNew, newCard, plan, review, type Card } from "../src/quest/srs";
const WORDS = 5000, STATION = 122;
function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
type Mem = { S: number; t: number; known: boolean };
type Opt = { perDay: number; days: number; first?: number; spaced?: number; fail?: number; guess?: number; skipDays?: [number, number]; startUnlocked?: number; label: string };
function run(o: Opt) {
  const schedule = rng(101), R = rng(7), cards: Card[] = Array.from({ length: WORDS }, newCard), mem: Mem[] = Array.from({ length: WORDS }, () => ({ S: 0.5, t: 0, known: false }));
  const ids = Array.from({ length: WORDS }, (_, i) => String(i));
  const first = o.first ?? 0.5, spaced = o.spaced ?? 2.4, fail = o.fail ?? 0.5;
  let unlocked = o.startUnlocked ?? STATION, newRounds = 0, rounds = 0, minRound = 0;
  const hist: Array<Record<string, number | string>> = [];
  for (let day = 0; day < o.days; day++) {
    if (o.skipDays && day >= o.skipDays[0] && day < o.skipDays[1]) continue;
    let batchLast: string[] = [];
    for (let b = 0; b < o.perDay / 10; b++) {
      const now = (day + 0.2 + b * 0.05) * 86400e3;
      const cur = Math.min(unlocked, WORDS), stationStart = Math.floor((cur - 1) / STATION) * STATION;
      const pool = ids.slice(0, cur), current = ids.slice(stationStart, cur).concat(ids.slice(0, stationStart).filter((x) => isNew(cards[+x])));
      const pick = plan({ n: 10, now, cards: (id) => cards[+id], pool, current, rnd: schedule, maxNew: 3, exclude: batchLast });
      if (process.env.DBG && day >= +process.env.DBG && day < +process.env.DBG + 1) console.log('day', day, 'b', b, 'pick', pick.join(','), 'unlocked', unlocked, 'seen', cards.filter((c) => !isNew(c)).length);
      batchLast = pick.slice(-4); rounds++; if (pick.some((id) => isNew(cards[+id]))) newRounds++;
      minRound = Math.min(minRound || 99, pick.length);
      for (const id of pick) {
        const i = +id, m = mem[i], el = now / 86400e3 - m.t; let ok: boolean;
        if (!m.known) { ok = R() < first; m.known = true; m.S = ok ? 1.3 : 0.65; } else { ok = R() < Math.exp(-el / m.S); m.S = ok ? m.S * (el >= 0.5 * m.S ? spaced : 1.4) : Math.max(0.8, m.S * fail);; /* floor: the answer is shown after a miss */ }
        m.t = now / 86400e3; cards[i] = review(cards[i], ok, now);
      }
      const st = ids.slice(stationStart, cur);
      if (st.filter((x) => cards[+x].box >= 1).length >= 0.6 * st.length && unlocked < WORDS) unlocked += STATION;
    }
    if (o.days > 30 ? [29, 89, 179, o.days - 1].includes(day) : [day].includes(day) && day % 5 === 4) {
      const now = (day + 1) * 86400e3, seen = cards.filter((c) => !isNew(c));
      const boxes = Array(8).fill(0), over = Array(8).fill(0);
      for (const c of seen) { boxes[c.box]++; if (now >= c.due + GAP[c.box]) over[c.box]++; }   // "very overdue" = late by more than a full gap
      let sum = 0; for (let i = 0; i < WORDS; i++) if (mem[i].known) sum += Math.exp(-(now / 86400e3 - mem[i].t) / mem[i].S);
      hist.push({ day: day + 1, unlocked: Math.min(unlocked, WORDS), met: seen.length, mastered: cards.filter(isMastered).length, boxes: boxes.join("/"), veryOverdue: over.join("/"), dueNow: seen.filter((c) => now >= c.due).length, recall: +(100 * sum / Math.max(1, seen.length)).toFixed(0) + "%", newRounds: +(100 * newRounds / rounds).toFixed(0) + "%" });
    }
  }
  console.log(`\n=== ${o.label} ===  (boxes 0..7 / very-overdue per box; recall = model's true recall of met words)`);
  console.table(hist);
}
const scenarios: Record<string, Opt> = {
  steady: { label: "A. steady learner, 40 prompts/day, 365 days", perDay: 40, days: 365 },
  heavy: { label: "B. heavy player, 250 prompts/day, 365 days", perDay: 250, days: 365 },
  weak: { label: "C. weak learner (30% first-sight, spaced gain 1.7, fail x0.4), 60/day", perDay: 60, days: 365, first: 0.3, spaced: 1.7, fail: 0.4 },
  casual: { label: "D. casual: 20 prompts/day", perDay: 20, days: 365 },
  break: { label: "E. 40/day for 120 days, then a 60-day break, then back", perDay: 40, days: 240, skipDays: [120, 180] },
  flood: { label: "F. 1,500 words already unlocked, nothing learned, 40/day (a tapper who skipped ahead)", perDay: 40, days: 120, startUnlocked: 1500 },
};
const pick = process.argv[2];
if (pick === "journey") {
  const { journey } = await import("./sim-journey");
  journey(+process.argv[3] || 365, +process.argv[4] || 7);
}
for (const [k, o] of Object.entries(scenarios)) if (!pick || pick === k) run(o);
