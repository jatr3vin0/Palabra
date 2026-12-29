/**
 * THE LEARNING ENGINE (pure functions, no game code). Every game asks it what to ask next and reports right / wrong.
 * Design notes: docs/DESIGN-LEARNING-ENGINE.md. Simulated over a year by scripts/sim-srs.ts.
 *
 * A card is one word. Boxes 0..7 with growing gaps; "mastered" (box ≥ 5) means the word was answered correctly when it was due on at least
 * three separate occasions spread over weeks. A mistake drops the card two boxes and brings it back within a minute; a word that keeps failing
 * keeps its priority in EVERY game until it passes again.
 */
export type Cue = "picture" | "action" | "meaning";
export type Card = {
  prepared?: boolean; // modelled, then recognised again in play
  introducedAt?: number; // beginning of the wait for a first check
  shownAt?: number; // a presentation, correction or guided response
  checkedAt?: number; // last independent first choice (either result)
  cue?: Cue; // first independent recognition in the backpack
  changedCue?: boolean; // successful later check with another kind of cue
  applied?: boolean; // used in play after a clean first choice
  delayed?: boolean; // returned independently after an overnight gap

  box: number; // 0 new / relearning · 1..7 learned, gap grows with the box
  due: number; // ms timestamp when the next review is due
  last: number; // ms timestamp of the last answer
  right: number; wrong: number; // lifetime counts
  lapses: number; // times it fell back after being learned
  streak: number; // consecutive correct answers
  lesson?: string[]; // Exact spoken forms introduced before play, including orders sharing an infinitive.
  practiceChoices?: number;
  ear?: boolean; // identified by hearing it without a hint
  printMisses?: number;
  parked?: boolean; // shown, waiting for a place in practice
  firstSuccessAt?: number; // prevents two sides of midnight counting as spaced recall
  recoveryDue?: number; // first instant another independent recovery can count
  firstDay?: number; // first unaided success, local calendar day
  firstGame?: string;
  otherDay?: boolean;
  otherGame?: boolean;
  easy?: number; // half-credit successes, lifetime counts stay intact
  challenge?: boolean; // an unaided success with 4+ choices
  refresh?: "waiting" | "shown" | "retry"; // returning after a week away
  recovering?: number; // half-points still needed after a lapse
  s?: number; // 1 once it has been shown (picture + sound) but never asked
};
const MIN = 60e3, DAY = 86400e3;
/** Gap before the next review, by box (box 0 = within the session). */
export const GAP = [1 * MIN, 10 * MIN, 1 * DAY, 3 * DAY, 7 * DAY, 16 * DAY, 35 * DAY, 90 * DAY];
// A correct review and an explicit reveal both restart the short
// practice window, without postponing the card's scheduled due date.
export const recallGap = (c: Card, now: number) => now - Math.max(c.last, c.shownAt ?? 0);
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
      if (c.streak >= 2 || (card.prepared && card.right + card.wrong === 0)) { c.box = 1; c.due = now + GAP[1]; } else c.due = now + GAP[0];
    } else if (now >= c.due - (card.streak ? GAP[c.box] * 0.2 : 0)) {
      // answered when due (or nearly): promote. Answering EARLY (massed practice) does not promote — spacing is what builds memory.
      c.box = Math.min(7, c.box + 1); c.due = now + GAP[c.box];
    }
  } else {
    c.wrong++; c.streak = 0;
    if (c.box >= 1) c.lapses++;
    c.box = Math.max(0, c.box - 2);
    c.due = now + GAP[0];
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

export type PlanOptions = { n: number; now: number; cards: (id: string) => Card; pool: string[]; current: string[]; maxNew?: number; exclude?: string[]; rnd?: () => number; /** first minute of a session: confidence + new words only, no overdue/trouble ambush */ warm?: boolean };
/** The four-bucket mix of one round (they sum to 1). A short bucket hands its slots on in the order trouble → practice → recap → new. */
export const MIX = { new: 0.30, practice: 0.30, trouble: 0.25, recap: 0.15 } as const;
/**
 * Choose the ids for one round / one stretch of play — four explicit buckets (docs/PALABRA-BIBLE.md §9b):
 *   NEW      ~30%  words of the CURRENT station never met (picture + sound first); held back by the pacing guards below;
 *   PRACTICE ~30%  words being learned (boxes 0–3), the current station's first, due words most urgent first;
 *   TROUBLE  ~25%  words that keep failing (lapses, more wrong than right, or just failed) — due ones first, then the stubbornest;
 *   RECAP    ~15%  mastered words (box ≥ 5), oldest first — due ones first — so learned words never disappear.
 * Only words that are DUE are asked in the practice/recap buckets (asking early would not strengthen memory); a failed word is due again within
 * a minute, so it keeps coming back until it passes. Pacing guards: ≥14 words still in box ≤1 or a backlog > 3n pauses NEW words.
 * `warm` (first minute of a session): new + confident words fill the round first; trouble/overdue words wait their turn.
 * Leftover slots (a bucket was short) go to trouble, practice, recap, then new, then exposure on the weakest not-yet-due words.
 * `pool` = every word unlocked so far, `current` = the words to introduce next (the station being played, then any earlier words not yet shown).
 */
/** How much is still on the learner's plate: a word he cannot do yet counts whole, one he has done right twice and that only waits for its ten minutes counts a third. */
export const load = (cards: Card[]): number => cards.reduce((k, c) => k + (c.box === 0 ? 1 : c.box === 1 ? 1 / 3 : 0), 0);
/** How many NEW words per 10 questions the pacing guards allow: 0 while ≥14 words are still in box ≤1 or the due pile is > 3 rounds; 1 for a big pile. Shared by plan() and the teach card. */
export function newPerTen(active: number, backlog: number, n: number, maxNew = 3): number {
  return maxNew <= 0 ? 0 : backlog > n * 3 || active >= 14 ? 0 : backlog > n * 1.5 ? 1 : Math.max(1, maxNew - Math.floor(active / 5));
}
export function plan(o: PlanOptions): string[] {
  const rnd = o.rnd ?? Math.random, ex = new Set(o.exclude ?? []), cur = new Set(o.current);
  const seen = o.pool.filter((id) => !ex.has(id) && !isNew(o.cards(id)));
  const scored = seen.map((id) => ({ id, c: o.cards(id), p: priority(o.cards(id), o.now, rnd()) })).sort((a, b) => b.p - a.p);
  const isDue = (x: { c: Card }) => o.now >= x.c.due;
  const due = scored.filter(isDue);
  const news = o.current.filter((id) => !ex.has(id) && isNew(o.cards(id)));
  const out: string[] = [];
  const take = (ids: string[], k: number) => { for (const id of ids) { if (k <= 0) break; if (!out.includes(id)) { out.push(id); k--; } } };
  const left = () => o.n - out.length;
  // PACING: new words keep flowing unless too many are still being learned (consolidate first) or a pile of reviews is overdue.
  const perTen = newPerTen(load(scored.map((x) => x.c)), due.length, o.n, o.maxNew ?? 3);
  const allowNew = perTen === 0 ? 0 : Math.min(news.length, perTen * Math.ceil(o.n / 10));
  const q = { new: Math.min(allowNew, Math.max(1, Math.round(o.n * MIX.new))), practice: Math.round(o.n * MIX.practice), trouble: Math.round(o.n * MIX.trouble), recap: 0 };
  q.recap = Math.max(0, o.n - q.new - q.practice - q.trouble);
  const stubborn = (x: { c: Card }) => x.c.lapses > 0 || x.c.wrong > x.c.right || (x.c.box === 0 && x.c.wrong > 0);
  const trouble = scored.filter((x) => stubborn(x) && isDue(x));  // only when due: asking early does not promote and would block new words
  const practice = scored.filter((x) => x.c.box < MASTERED_BOX && isDue(x)).sort((a, b) => Number(cur.has(b.id)) - Number(cur.has(a.id)) || b.p - a.p);
  const recap = scored.filter((x) => isMastered(x.c)).sort((a, b) => Number(isDue(b)) - Number(isDue(a)) || a.c.last - b.c.last);
  if (o.warm) {
    // WARM-UP (first minute of a session): new words + words the player already knows well — guaranteed wins before any overdue/trouble word
    take(news, q.new);
    const confident = scored.filter((x) => x.c.box >= 2 && !stubborn(x)).sort((a, b) => Number(isDue(b)) - Number(isDue(a)) || b.p - a.p);
    take(confident.map((x) => x.id), left());
  }
  take(news, q.new);                                     // 1. a guaranteed share of new words (never starved, unless the pacing guards say stop)
  take(trouble.map((x) => x.id), q.trouble);             // 2. the words that keep failing
  take(practice.map((x) => x.id), q.practice);           // 3. words in progress and due
  take(recap.map((x) => x.id), q.recap);                 // 4. old mastered words
  take(trouble.map((x) => x.id), left());                // leftovers: trouble → practice → anything due → recap → new → weakest
  take(practice.map((x) => x.id), left());
  take(due.map((x) => x.id), left());
  take(recap.map((x) => x.id), left());
  take(news, Math.min(allowNew, left()));
  const weak = scored.filter((x) => !out.includes(x.id)).sort((a, b) => a.c.last - b.c.last || a.c.box - b.c.box);   // longest-unasked first: sorting by weakness made a few words repeat all session
  take(weak.map((x) => x.id), left());                   // exposure on not-yet-due words
  return out.slice(0, o.n);
}


/** A legacy daily card keeps its credit. A new one needs evidence of transfer. */
export function learned(c: Card): boolean {
  if (c.box < 2 || c.recovering) return false;
  if (c.firstDay === undefined) return c.challenge === undefined;
  // Old cards retain their earned evidence. New pack-based evidence needs
  // independent recognition on return and actual use outside the recap.
  if (c.checkedAt !== undefined && (!c.delayed || !c.applied)) return false;
  if (!c.otherDay || !c.otherGame || c.right < 3) return false;
  if (c.challenge === undefined) return true; // earned under the old save format
  // One road success plus two independent challenges still takes three turns.
  const credit = c.right - (c.easy ?? 0) / 2;
  return c.challenge && credit >= 2.5 && (c.right >= c.wrong + 3 || c.streak >= 5);
}

/** A road names many objects. Only a small group is practised between roads. */
/** Words he is stuck on right now: never known yet, the last answer was wrong. A word he once knew and has just missed (a slip of the thumb in an arcade game) is not one of them. */
export const struggling = (cards: Card[]): number => cards.filter(c => !c.parked && !isNew(c) && c.box < 2 && unripe(c) && c.streak === 0 && c.wrong > 0).length;
const unripe = (c: Card): boolean => !c.lapses || c.right < 3;
/**
 * Room for new words. Measured with the family of five (28 Dec 2026): every wrong tap sent a known word back into the small group that is being learned, and one stuck word stopped all new ones.
 * A child who was right nine times out of ten learned half as many words in 90 days as one who was right 95 times in a hundred; at 86 in a hundred a third. Now a word that comes back takes a third of a place,
 * two stuck words stop the new ones (one, while he knows fewer than 20), the group and the pile of due words may grow a little with what he knows. In 90 days: 65 to 101 → 165 to 181 words learned
 * (8 years), 24 to 26 → 38 to 48 (6 years, many slips), with the same share of right answers.  Check: SLIP=.08 bun scripts/sim-family.ts 90 1 eight
 */
export function roomForPractice(cards: Card[], now: number): number {
  const active = cards.filter(c => !c.parked && !isNew(c) && c.box < 2), known = cards.length - active.length;
  const fresh = active.filter(unripe), back = active.length - fresh.length;
  const cap = (fresh.some(c => c.wrong >= c.right && c.wrong > 0) ? 5 : fresh.length >= 5 && fresh.every(c => c.streak >= 2) ? 8 : 6) + Math.min(4, Math.floor(known / 40));
  // After a week away every word that fell due is met again before it is asked (refresh). They count like any other due word: a pile of them pauses the new ones.
  // A word may be late by a seventh of its own time before it counts: tomorrow's word matters today, a word he has known for months may wait some days. (The 8-year-old of the family year
  // knew 1,290 words; some thirty fall due every day, more than he meets in a quarter of an hour, and with the old limit of 24 only one new word a day was left. 28 Dec 2026.)
  const pile = cards.filter(c => c.refresh || c.box >= 2 && c.due + 0.15 * GAP[Math.min(c.box, GAP.length - 1)] <= now).length;
  if (struggling(cards) >= (known < 20 ? 1 : 2) || pile >= 8 + Math.floor(known / 25)) return 0;
  // A clean four-way check plus a successful use in play leaves less
  // introductory work. Count each pair of such cards as one extra place
  // while they wait for their ten-minute follow-up. Keep the lesson cap
  // and the brakes for new learners, unresolved mistakes and backlogs.
  const ready = known >= 20 && !fresh.some(c => c.wrong && !c.streak)
    ? fresh.filter(c => c.box === 1 && !c.wrong && c.challenge && c.applied && c.due > now).length
    : 0;
  return Math.max(0, Math.floor(cap - fresh.length - back / 3) + Math.min(2, Math.floor(ready / 2)));
}
