/**
 * THE LEARNING ENGINE (pure functions, no game code). Every game asks it what to ask next and reports right / wrong.
 * Design notes: docs/DESIGN-LEARNING-ENGINE.md. Simulated over a year by scripts/sim-srs.ts.
 *
 * A card is one word. Boxes 0..7 with growing gaps; "mastered" (box ≥ 5) means the word was answered correctly when it was due on at least
 * three separate occasions spread over weeks. A mistake drops the card two boxes and brings it back within a minute; a word that keeps failing
 * keeps its priority in EVERY game until it passes again.
 */
export type Card = {
  box: number; // 0 new / relearning · 1..7 learned, gap grows with the box
  due: number; // ms timestamp when the next review is due
  last: number; // ms timestamp of the last answer
  right: number; wrong: number; // lifetime counts
  lapses: number; // times it fell back after being learned
  streak: number; // consecutive correct answers
  s?: number; // 1 once it has been shown (picture + sound) but never asked
};
const MIN = 60e3, DAY = 86400e3;
/** Gap before the next review, by box (box 0 = within the session). */
export const GAP = [1 * MIN, 10 * MIN, 1 * DAY, 3 * DAY, 7 * DAY, 16 * DAY, 35 * DAY, 90 * DAY];
export const MASTERED_BOX = 5;
export const newCard = (): Card => ({ box: 0, due: 0, last: 0, right: 0, wrong: 0, lapses: 0, streak: 0 });
export const isNew = (c: Card): boolean => !c.s && c.right + c.wrong === 0;
export const isMastered = (c: Card): boolean => c.box >= MASTERED_BOX;

/** Apply one answer. Assisted answers (a hint was used) never change anything. Returns a new card. */
export function review(card: Card, correct: boolean, now: number, assisted = false): Card {
  if (assisted) return card;
  const c = { ...card, last: now };
  if (correct) {
    c.right++; c.streak++;
    if (c.box === 0) {
      // learning / relearning: two right in a row (within the session) to graduate to box 1
      if (c.streak >= 2) { c.box = 1; c.due = now + GAP[1]; } else c.due = now + GAP[0];
    } else if (now >= c.due - GAP[c.box] * 0.2) {
      // answered when due (or nearly): promote. Answering EARLY (massed practice) does not promote — spacing is what builds memory.
      c.box = Math.min(7, c.box + 1); c.due = now + GAP[c.box];
    }
  } else {
    c.wrong++; c.streak = 0;
    if (c.box >= 1) c.lapses++;
    c.box = Math.max(0, c.box - 2);
    c.due = now + (c.box === 0 ? GAP[0] : GAP[c.box] / 4);
  }
  return c;
}

/** Picture-first stage of a word (0 new · 1 listen · 2 picture+word · 3 word), from its state. A miss sends it back toward pictures. */
export function stageOf(c: Card): 0 | 1 | 2 | 3 {
  if (isNew(c)) return 0;
  if (c.box <= 1) return 1;
  return c.box === 2 ? 2 : 3;
}

/** How urgently a card wants to be asked right now (bigger = sooner). New, never-seen cards are handled by the quota in plan(). */
export function priority(c: Card, now: number, rnd = Math.random()): number {
  const gap = GAP[c.box] || GAP[0];
  const overdue = Math.max(0, Math.min(3, (now - c.due) / gap)); // 0 = not due · 1 = one full gap late
  const learning = c.box <= 1 ? 3 : c.box === 2 ? 1.5 : 0;
  const stubborn = Math.min(5, c.lapses) * (c.box < MASTERED_BOX ? 1 : 0.5) + Math.min(3, c.wrong - c.right > 0 ? c.wrong - c.right : 0);
  const notDue = now < c.due ? -2 : 0;
  return 4 * overdue + learning + stubborn + notDue + rnd * 0.6;
}

export type PlanOptions = { n: number; now: number; cards: (id: string) => Card; pool: string[]; current: string[]; maxNew?: number; exclude?: string[]; rnd?: () => number };
/**
 * Choose the ids for one round / one stretch of play. Only words that are DUE are reviewed (asking early would not strengthen memory),
 * most urgent first — so a failed word, which is due again within a minute, keeps coming back until it passes. Composition:
 *   ~35% learning slots: words of the CURRENT station that are in progress (due), then NEW words (capped per round);
 *   the rest: review of anything due, failed and stubborn words first;
 *   any slot left over: more new words, then extra practice on the weakest not-yet-due words (no promotion, just exposure).
 * `pool` = every word unlocked so far, `current` = the words to introduce next (the station being played, then any earlier words not yet shown).
 */
export function plan(o: PlanOptions): string[] {
  const rnd = o.rnd ?? Math.random, ex = new Set(o.exclude ?? []), cur = new Set(o.current);
  const seen = o.pool.filter((id) => !ex.has(id) && !isNew(o.cards(id)));
  const scored = seen.map((id) => ({ id, c: o.cards(id), p: priority(o.cards(id), o.now, rnd()) })).sort((a, b) => b.p - a.p);
  const due = scored.filter((x) => o.now >= x.c.due);
  const news = o.current.filter((id) => !ex.has(id) && isNew(o.cards(id)));
  const out: string[] = [];
  const take = (ids: string[], k: number) => { for (const id of ids) { if (k <= 0) break; if (!out.includes(id)) { out.push(id); k--; } } };
  const nLearn = Math.max(1, Math.round(o.n * 0.35));
  // PACING: new words keep flowing unless too many words are still being learned (then the child is overloaded: consolidate first).
  const active = scored.filter((x) => x.c.box <= 1).length;
  // BACKLOG CONTROL: a pile of overdue reviews pauses new words (finish what was learned before adding more — this is what keeps retention high).
  const backlog = due.length;
  const allowNew = active >= 14 || backlog > o.n * 3 ? 0 : backlog > o.n * 1.5 ? 1 : Math.max(1, (o.maxNew ?? 3) - Math.floor(active / 5));
  take(news, Math.min(allowNew, Math.max(1, Math.round(nLearn / 2))));                         // 1. a guaranteed share of new words (never starved)
  take(due.filter((x) => cur.has(x.id) && x.c.box <= 2).map((x) => x.id), nLearn - out.length); // 2. station words in progress and due
  take(due.map((x) => x.id), o.n - out.length);                                               // 3. everything else that is due, most urgent first
  take(news, Math.min(allowNew, o.n - out.length));                                           // 4. more new words if there was room
  const weak = scored.filter((x) => !out.includes(x.id)).sort((a, b) => a.c.box - b.c.box || b.c.lapses - a.c.lapses);
  take(weak.map((x) => x.id), o.n - out.length);                                              // 5. exposure on the weakest not-yet-due words
  return out.slice(0, o.n);
}
