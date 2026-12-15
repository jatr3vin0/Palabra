# The learning engine (src/quest/srs.ts) — how words are scheduled

Owner's requirements: learned words must keep coming back so they are not forgotten; failed words must keep coming back until they are passed again and again;
new words are introduced steadily along the journey; it must feel like a game while the maths does the teaching; works for any game (and any of 5,000 words).

## Rules
* **Boxes 0–7** with growing gaps: 1 min · 10 min · 1 day · 3 d · 7 d · 16 d · 35 d · 90 d. **Mastered = box ≥ 5** (answered correctly *when due* on ≥ 3 occasions over weeks).
* **Right:** box 0 needs two in a row to graduate; otherwise it advances only when the word is *due* (answering early = massed practice = no promotion).
* **Wrong:** drops 2 boxes, comes back within a minute (box 0) or ¼ of the gap; `lapses` counts; stubborn words get extra priority in **every** game.
* **Assisted answers (hint used) never change anything.** Gear/perks never touch the learning score.
* **Picture-first stages** come from the card: new → picture+sound, box ≤1 → sound→picture, box 2 → picture→word, box ≥3 → word⇄English. A miss moves a word back toward pictures.
* **plan(n)** picks the next ids for any game: a guaranteed share of NEW words (paced), in-progress words of the current station, then everything DUE most-urgent-first
  (failed/stubborn first), then extra exposure on the weakest. Words not yet due are not asked (it would not help memory), except as top-up.
* **Pacing guards:** new words pause when ≥ 14 words are still in the learning boxes, or when the overdue backlog exceeds 1.5× (then 3×) a round — finish what was learned first.
* **Sentences** (next step): sentence prompts built from the target word + words already at box ≥ 2; a correct answer refreshes every known word in it (implicit review);
  a wrong answer lapses only the target.
* **Stations:** the 5,000 words are split evenly over the owner's list of ~30 stations (≈167 each); stations open as the previous one is mostly learned; any station can be revisited from the map
  and keeps offering harder levels fed by the whole pool.

## Simulation (scripts/sim-srs.ts) — a toy learner with a forgetting curve, 5,000 words, 365 days
| Practice per day | New engine: words learned in a year | Mean recall of learned words | Baseline (random known words, no scheduling) |
|---|---|---|---|
| 40 prompts (~10 min) | ~440 (377 mastered) | ~78% | collapses to ~2% recall |
| 120 prompts (~30 min) | ~1,460 (1,290 mastered) | ~79% | — |
| 250 prompts (~60 min) | ~3,180 (2,830 mastered) | ~78% | — |
Honest reading: at a casual 30 min/day 5,000 words is a **2–3 year** journey, not one year; that is normal for real language learning. The pace is the learner's; the engine's job is
that nothing learned is lost and failures keep coming back. (The learner model is invented — it checks the maths and finds dead-ends, not how fun it is.)
Found and fixed by the simulation: new words starved by failing words; new words flooding an overdue backlog.

## Rule for all games
A game must never choose words itself: it asks `plan()` (through the store) and reports every answer with `review()`.

## Stress scenarios (`bun scripts/sim-scenarios.ts [steady|heavy|weak|casual|break|flood]`)
Real `plan()`/`review()` at 5,000-word scale. Findings and fixes:
- **Box-4 words were in no bucket** (practice stopped at box 3, recap started at box 5): ~17 words sat a full gap overdue forever and counted toward the backlog guard. Practice now covers every non-mastered box (`box < MASTERED_BOX`). Result: overdue pile gone, true recall of met words 85% → 92–93% over a year.
- Pacing is correct under stress: a weak learner or a 60-day break pauses NEW words (new-word rounds fall to 6–14%) until the due pile clears, then resumes; a "flood" of 1,500 unlocked-but-unlearned words introduces at most 3 new per round and never more than the backlog allows.
- A harness artefact (memory strength collapsing to 0 after repeated misses) looked like a deadlock; the model now floors relearned strength, since a miss shows the answer.

## Audit follow-ups (teach card, review-only stops)
- The "palabras nuevas" teach card ignored the pacing guards (it always offered 4 new words). It now uses the same `newPerTen()` rule as `plan()`: no teach card while ≥14 words are still in box ≤1 or the due pile is large, and no teach card on review-only stops; with a moderate pile it offers fewer words.
- The review-only flag (`setNoNew`) stayed on after a review-only stop and leaked into roads, missions, village games and the game picker. It is now reset at every non-station entry point.
- Voice: clips are matched by exact text per cast key; a line with no clip falls to the device voice by design, and `voice:check --strict` is the gate that no shipped line does so.
- Open at merge time (games-integration): shooter prompt `T.shootWord` for the 15 shooter ids, and replace the hardcoded tap instruction at the overlay.
- Storage: with 5,000 words the mastery map is ~0.5 MB, so cards are now saved at most every 600 ms and on page hide/close (`flushMastery`) instead of re-serialising on every answer.
