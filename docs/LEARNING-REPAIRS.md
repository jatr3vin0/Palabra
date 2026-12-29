# Learning repairs

## Baseline in progress

Isolated branch `codex-learning-repairs` starts at c52b60efd9057f15f7d7619898546cec12e30450. The investigation and historical evidence remain at c4cf0f2a9b2ceb972868271df58099db3dd313de on `codex-independent-B`, testing 89e9aadae7d0c805518129e42e02b81b56262c6e. Playback and recordings changed since then. Remeasuring with the original policies before edits on port 8218.


Six model outputs (players, recall, credit, hour, transfer, exam) matched the archived investigation as parsed JSON. New runs in `docs/learning-evidence/base` include seven calendar profiles at 7/30/90/365 days, both visible retake attacks, the first lesson, backpack, train, 60 Hz arcade input and jitter. Run `python3 scripts/inspect/learning/compare.py base`. The scripts in `scripts/inspect/independent-b` are a working copy for the repair comparisons. Historical scripts and definitions remain in the original branch.

* Remembering green labels passed 3/3 upper retakes at 40/40. Wagon shapes plus the sign scored 8/8 and four hard credits. The lag-six strategy found every late target in twelve-card packs.
* At day 365 the five/six/struggling profiles had oldest debts of 352/349/349 days and 67/154/84 ungraded introductions. The eight-year profile had 35 days and zero ungraded.
* Six matched level-six runs with strong Spanish generated 18 contacts without steering (nine wrong), 18 flipper timing errors and 18 market slips charged to vocabulary. With fast controls, correct runs delivered 48/48 each in Flipper and Carrera, ~7 answers/minute, mean longest gaps 14.42/16.16 s and 238/145 coins total. Timing separates active simulated session time from correction freezes. Inter-answer gaps include movement and decisions, so they are an upper bound on uninterrupted action. Opening trace includes waiting, demonstration and scripted reaction time. These are proxies for pacing, not observations of enjoyment.


## First pass

Randomized the next visible unsolved target while leaving the other seats fixed. Exclude corrected and settled cards from the first-pass denominator. The original 12-card arrival strategy fell from 1,200/1,200 to 253/1,200 late hits. The new deck stress test completed 11,520 runs and 213,379 decisions including partial packs and final retries. Independent two-way road draws replace the countable 3+3 bag. Separate *hola/ola* and *casa/caza* in spoken choices.


**Evidence and pacing.** New cards record modelling, unsupported first choices, the cue, later recognition and application in play separately. A choice made with the eye or a forced last card cannot be promoted by the next screen. A cold first choice can advance review, but even eight such visits without application produce zero learned. A clean game in one favorite host can now corroborate the recap. A first successful practice pair can shorten the introductory stage only. A refresher clears on completion without extending the interval. Optional fields preserve previously earned recognition. Album exposures and game points remain available. Rematches after losing keep the bank, victories offer a new draw.

**Controlled variants.** Seed 77, original attendance and play budgets. Trial 1 reserved a third for old debts and withheld warmed credit for ten minutes. Its adult introductions fell 1,095 → 633. Trial 2 used up to half the existing places after seven days, included untested forms, let a clean initial pair start box one at the first successful check after a minute and kept one discovery per active day under strain. Five's oldest debt rose to 68 days. The selected policy lets recent failures rest behind other due work for ten minutes and spaces discoveries on heavily struggling days. Five/six/struggling oldest waits were 48/21/21 days with 1/0/1 ungraded. Adult introductions reached 982, with a seven-day oldest wait. These are tradeoffs under a finite budget. The model gives a route-40 pool even to nonreaders.

**Meaning and play.** The opening train uses the existing speaker, second person and gift to show possession. A neutral prop avoids identifying bread or water. Both cargoes stay possible. The sign appears with help or feedback. The old sign/length policy got 4 right and 4 wrong with no word credit. Sentence order remains phrase practice. On familiar recap boards a pair of hero actions can replace pictures. A deliberate first choice takes precedence over a later collision or timing miss. Flipper demonstrates all three tap targets equally after missed sweeps. Carrera requires input on each fuel decision.


**First freeze.** An interim race rule needed an input but stalled drivers already aligned by chance (zero fast level-six finishes). Coasting between lanes after traffic restored 6/6 while removing automatic choices. Late manual flips could lose the last heart before the demonstration at level ten. A demonstration following the first missed flip plus remembering the gesture enabled 6/6 successful recoveries. See the interim `pre-*.json` cells and paired `motor.json` / `explicit.json`. A direct tap still has to choose the correct tunnel. Automatic clock, fuel and lane handling are independent of the target.

**Exams.** Each listening answer also serves twice as a distractor within its modality. No other selectable target occurs verbatim in the question. Even-numbered attempts use the same assessment structure with 16/8 different starter recordings and 40 other same-band sentence examples per upper form. First and latest totals are stored separately, with a repeat indicator. Prior passes with unknown scores are preserved. An interrupted attempt retains its earned answers. Retakes cannot train the word scheduler. No change to the number of questions, feedback, thresholds, reading texts, gaps or verses. The visible set policy dropped to 10–11/40 across upper bands. Each upper opening and green strategy predicts 13.33/40 under uniform fallback. Two forms cannot establish proficiency or prevent remembering both.

**First verification.** The shared pack check reached all 55 games × first/middle/final and 40 paths (1,578 game responses, 165 hint trials). The form check inspected 11,648 listening items, checking the first two forms against existing narrator files. Type checking passed. Repeated runs use separate browser profiles. The multi-process opening trace ran under load. Do not compare its page-load seconds as a treatment effect.


## Independent second investigation

Froze application `4fa3e0ff3bead43e8e3195a0437dcc4fc95ca4ad` before investigating again. New challenges in `second.json` use the same code on this freeze and on the baseline receipt commit `97b7a299`. No profile data or gameplay scripts were borrowed from other workers.

* **Introduction, practice, exit.** A MutationObserver taps seat zero at each board mutation before the scheduled audio, then copies only the correction hand. Twelve decisions on the first freeze produced eleven vocabulary errors and one new hard listening credit. In a different landscape observation the eye revealed the answer, yet neither time nor support was recorded until submission. Leaving at that moment erases the evidence of a reveal.
* **Correction, repetition.** At 64 seeds a uniform random chooser completing the hand correction but retaining no mapping needed median 48 and maximum 77 recap choices on eight words. On eight fresh cards the median was 64 and maximum 124 (stress size, above normal new-word budgets). Reopening immediately after an error no longer gave a hard success. At 61 seconds it could be a new grade, but never delayed recognition by itself.
* **Play, transfer.** A separate 55-definition intervention used the hint, then made a conflicting error. No second charge, with progress in all 55. In 93 actual scene starts covering every game upright, 22 representative games sideways, three levels for direct changes, 93 accepted a hint and 92 reached an answer within 13 simulated seconds. Carriles sideways timed out. No extra grade or outside target. This is a solver-assisted integration test, never counted as learner ability.
* **Sentence opportunity.** Across eight partial banks at levels 1/5/10, nine of 24 had only one target repeated for the whole game. After 75 introductions the entire level-ten train was *Mira esa montaña.* Sixteen times. This persists despite improved starter pairs.
* **Review, retention.** A genuinely successful visit followed by ten eight-day returns produced 80 supported choices and no further cold opportunity. No false learned cards, but the returning learner needs room to anticipate the answer. Keep the mandatory refresher. Test a cue before its label within the existing presentation and avoid counting private responses.
* **Progression and assessment.** The first repair stopped a child replaying the same exam immediately. A second profile watching the first profile could still reproduce every right answer using the visible sets alone. The order was shuffled, but each profile got the same combinations. Challenge the revision with fresh profiles and check resume equivalence. Previously attempted verses, reading and gaps still have fixed authored choices.


## Second repairs

* The backpack records the eye at reveal, even when leaving without submitting. Choices before the audio call are play and help. The repeat observer logged 12 such taps, nine corrections, zero positive and zero negative grades. A second miss on a word completes the guided correction. First mistakes still count once. Eight review words now take a median 15 decisions (maximum 16). Eight new ones also take 15 (maximum 16).
* For returning pictures, give the spoken cue room before the caption. Where an existing recorded sentence uses only introduced words, offer it within the same visit. Keep the refresher supported. No additional standalone question. The level icon is a game controller. Count the introductory practice pair as having met the word.
* With only one usable sentence, the train alternates it with constituent word cargo. Zero of the same 24 banks had one repeated target. One-sentence Chromium fixtures delivered 72/72 goals across both orientations and levels 1, 5 and 10 with at least three wagons. No sentence-to-token grades.
* Draw a fresh exam seed for each new attempt, persist it before the first choice and keep a compatible path for old saves. A second profile copying the first profile’s right labels across identical alternative sets fell from 40/40 to about 13/40 on each upper band in the model. Historical passes, coins and the belt survived the save and retake trials.


## Final confirmation

The existing sim-engine overload guard failed in the first acceptance run. After 60 misses in a profile with no lesson, a new word would enter the round. Limited the catch-up exception to a previous teaching day or a legacy taught card. The same simulation then passed the original overload assertion, 540 opening boards, 550 returning launches, four dozen-plus spacing, path and return assertions including the 40 budgets, and the text-only return. The two-queue check also verifies that a genuine backlog still has a discovery opportunity.

