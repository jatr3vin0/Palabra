# Learning repairs

## Third pass requested by the owner

**Review candidate** [71cf6f9f2](https://github.com/jatr3vin0/Palabra/commit/71cf6f9f2c207b5e27097cebb23f3dd9c49d1dd3) on `codex-learning-repairs`. The [review range](https://github.com/jatr3vin0/Palabra/compare/c81f7a1c64525612ce0c0fc4d3f44c3f5126d65f...71cf6f9f2c207b5e27097cebb23f3dd9c49d1dd3) starts after the two earlier rounds. The most important new finding was a way to pass on a **first sitting without listening**. Another was losing the action a child had been taught when its spelling was also a noun. The fixes add no screens, questions, controls, waits or recordings.

[Measurements](learning-evidence/third/results.json) · [Calendar histories](learning-evidence/third/schedule.tsv) · [Quality checks](learning-evidence/third/verification.json) · [Current handoff](#current-handoff)

### What a learner could get credit for

|Controlled comparison|Previous repair at c81f7a1c|Third pass|
|---|---:|---:|
|Upper exams passed by matching overlapping buttons and past green feedback in the same sitting|221/384|0/384|
|Upper exams passed by choosing the most frequently seen remaining label|43/384|0/384|
|Button overlap alone in Chromium, two sittings per band, memory cleared each time|3/6|0/6|
|Independent right answers on four successful uses 15 seconds apart|4|1|
|Game progress units in those four uses|4|4|
|Four successful checks a minute apart, grades retained|4|4|
|Intervening help, practice or correction still earned a 14-day return on a game or road|10/10|0/10|
|True long interval earned retention on a game or road|2/2|2/2|
|Taught command returned with its exact meaning and picture in a different game after a miss|37/72|72/72|
|Tested spelling collisions allowed after priming the cache with an infinitive|3|0|

**Exams.** Two neighbouring labels in a ring often survived together on the next board. For example, after a green A on A/B/C, seeing B/C/D made D a poor bet. Combining several such observations effectively disclosed the sequence. The player saw only shuffled visible alternatives and feedback, never the answer key before a choice. Both attacks got the same question and option shuffles, with separate policies for breaking ties. There were 128 sittings each at A2, B1 and B2, split evenly between the two forms. The threshold remained 32/40.

Simply choosing unrelated compatible pairs with a repetition limit still allowed two overlap passes and five frequency passes. The selected draw also gives a label five times the sampling weight until the test has revealed it. This reduces the value of eliminating known green choices. Eligibility stays inside the test's own answer pool and skill. The weight is a design choice. No human learning constant is assumed. The recorded order, version and seed determine the questions, regardless of a player's answers. Questions, cut scores, feedback and section floors are unchanged. Interrupted version-two exams keep the original alternatives and their original weakness until completion. Old marks, passes, gear and currency stay intact.

The expanded experiment (1,024 seeds per band, including the original 128) gave zero passes in 3,072 sittings **per policy**. Matching still averaged 19.75–19.78/40 and frequency 20.73–20.87/40. Both outperform blind guessing. In Chromium the overlap policy scored 20/17 at B2, 12/21 at A2 and 21/22 at B1. Earlier green labels or exact combination memory alone also failed on all six upper retakes. Two versions still allow learning content by repetition. Early-band openings and authored reading items are more reusable. Keep the assessment framed as an internal game check.

**Evidence and rewards.** The progress ladder measured time since the last successful game. It overlooked intervening reviews, eyes, misses and retries. A word already known on day four could become mastered on day nineteen two minutes after the player requested its picture. The pack now captures the gap before the recap and carries it into both the road and the game. Later responses update the exposure time without moving the due date. Only the original independent response counts within the existing one-minute practice window. A retry can still earn play progress. Older achievements remain. The test does not turn a one-minute success into evidence of lasting memory.

### Keeping the right word in play

* A printed word used to displace its instruction, or the command had no dictionary slot. The review list now comes from saved taught forms resolved by both spelling and identity. Previously graded legacy cards without a lesson still have a way back. The offline preparation list uses the same forms. Special commands do not create extra album slots. This tests the opportunity to review. Offline cache delivery was outside the trial.
* For each of 72 distinct action forms drawn from the 55 games and 40 roads, we isolated the card from competing debt. We checked introduction alone, a missed card, and a return after eight days with presentation for illustrated forms. All 216 checks passed. This includes 27 special command IDs. In the rendered tests [lanza](learning-evidence/third/lanza.jpg) still showed throwing a ball, and [ayuda](learning-evidence/third/ayuda.jpg) showed helping another child. Both returned in Parejas.
* Caching by card ID alone let an earlier comparison involving *lanzar* decide whether *lanza* could share a board with the identically pronounced spear. It also failed on *nada* and *cura*. The comparison now uses the actual word objects. A separate cache could preserve *salpicar* when a replacement profile had *haba* and the same number of cards. Reset and reload invalidate the vocabulary pools.
* Lesson selection considers saved cards for review and stops scanning new candidates once it has enough. The train parses the static language once. Suitability, available clips and each player's history are checked on each visit. See the timing sample in the measurements. It times lesson construction inside Node, excluding download, sound, drawing and user input. Exact times depend on machine load.

### Pacing and costs

With the stricter time check alone the regular-adult calendar fell from 975 to 843 introductions. A recently answered card could consume a slot again while it was too recent for an independent grade. Putting it behind eligible reviews restored 975. In a separate route simulation the irregular teen then saw 607 words. Limiting extra room to one discovery reached 653, below the project's 700 minimum. Ignoring ordinary successful play when recording exposure gave 614 and missed a real cue. We kept exposure accounting. Every two clean, applied, challenging initial successes awaiting the ten-minute follow-up can free one place, at most two, inside the same lesson limits. Existing safeguards for heavy debt, errors and the early stage remain. The route simulation reached 719 for the teen with 690 in box three or higher. These histories use a common seed but the route simulator also uses its random stream for attendance. The change in totals includes a change in visits. The controlled calendars below keep attendance fixed.

|Day 365, seed 77|Introductions before → after|Delayed opportunities|Oldest debt in days|Most presentations of one item|
|---|---:|---:|---:|---:|
|Five|145 → 145|1,063 → 1,063|40 → 40|196 → 196|
|Six|168 → 171|2,360 → 2,498|20 → 19|393 → 334|
|Struggling|172 → 170|2,381 → 2,443|21 → 21|369 → 452|
|Eight|500 → 529|3,423 → 3,478|10 → 12|110 → 105|
|Adult|975 → 975|5,476 → 5,384|7 → 7|76 → 112|
|Teen|418 → 416|2,664 → 2,698|13 → 12|107 → 122|
|Returning|331 → 347|3,334 → 3,348|14 → 16|70 → 62|

The benefit varies. No ungraded introduction had waited 30 days in any of these seven histories. Very short visits still leave a backlog. A few individual commands recurred more often, especially *recoge* in the struggling profile. Its 95th percentile dropped from 271 to 244. We did not hide waiting or difficult words to improve the maximum. This remains a reason to observe voluntary replay and frustration. The two opening-hour budgets still produced 191 and 109 teaching prompts, with 217 and 126 game decisions respectively. The fixed eight-word experiment retained the same wins, learned counts and coin totals for all six policies. Stable picture recognition and meaning still both scored 40/40 learned. A real child acting on *lanza* with a different object, without seeing the familiar picture and again tomorrow, is a stronger check. Use the [parent protocol](#still-requires-people). No learner was recruited or tested.

### What happened to the ball

On the final controller run, level-ten Flipper once stopped progressing at two correct and one wrong answer (seed 6765, 251 active simulated seconds). The same input script later completed the level. A trace showed a separate reproducible fault. After a shot, the table kept the previous input armed until the next question. Every third answer leaves room for free play. A returning ball could drain in that interval even when the player made no further move. This can cost treasure. The trace for seed 6734 shows a lost ball at 16.17 seconds before the next tap at 20.35 seconds. The new assertion failed on that seed even though the player won.

The table now consumes the flip when its shot resolves. An intentional new flip still works. No automatic aiming, pause or change in the number of answers. At level ten the same 36 seeds with a 1.1-second reaction and adoption of the demonstrated tap gave **11 → 0** drain events, 288 → 288 correct choices, 36 → 37 wrong tunnel contacts and zero recorded vocabulary errors either way. All 36 finished on each side of this comparison. The separate stalled run is preserved in the measurements. The precise stall was intermittent, so the trace proves the stale input problem and cannot establish that every possible stall is gone.

The final 42 matched and 15 additional controller runs met the original success, collision and vocabulary conditions plus the new guard. All nine gesture-following runs across levels 1, 6 and 10 finished. In six fast level-six Flipper runs on either side of this last change, correct decisions stayed at 48/48, decisions per simulated minute went from 7.51 to 7.47, mean longest gap from 14.81 to 14.37 seconds and coins from 207 to 214. These timings include decisions. Wall-clock sound throttling and the physics can vary between runs.

### Verification of the third pass

* **Timing.** Two measurements in each build, run in the order previous, revised, revised, previous. Each discards three warmups and takes the median of eleven calls. With 400 introductions, Aviones went from 18.48–43.34 ms to 1.23–6.30 ms and Frases from 109.63–124.62 ms to 2.22–14.84 ms. The four sampled final hands matched their controls. These numbers support avoiding repeated work. They do not predict a particular phone's frame rate.
* **Learning checks.** The registered learning-evidence check passed all ten groups fresh on `71cf6f9f2` with the `2dd63d830` registry. The fixtures include 11,520 backpack histories, 55 games × three levels, 40 paths, 1,578 game responses, 165 hints, 320 current and 320 legacy forms, and 11,648 current listening items. Replayed the six original models on `1fc3ca13a`. After the final scheduling change the four affected outputs (credit, opening hour, transfer and recall) were byte-identical. The shared game and schedule checks also passed. The saved calendar uses the selected formula immediately before a local variable rename and comment cleanup. Its `newIDs` counts introductions in the model. The album's `met` counter has a different scope. The original 39-word panel crossed games for all 39, with no second picture.
* **Rendered checks.** On `1fc3ca13a`, 63 portrait and 30 landscape scenes reached a hinted answer with zero vocabulary grades, outside words or page errors. Twelve early taps drew eleven corrections and zero grades. The eye was saved on reveal. Train fixtures delivered 72/72 goals with at least three wagons. Retakes, action cues and reduced motion passed. Rechecked both illustrated commands on `a577eae56`. After the Flipper change repeated all six relevant portrait and landscape starts and the controllers. The 11 scene groups are reported across these targeted runs. No unrelated browser family year was repeated.
* **Compatibility.** Type checking and both production builds passed on the final code. Large-chunk warnings remain. Worker 1's credit, follow-up and association checks passed including seeds 4913 and 8007 and 322 train banks at each tested level. The private Worker 4B fixtures passed 2,320 learning and 7,690 catalog cases. No rewards, old marks, word inventory, recordings, artwork, shared tests or approval baselines were rewritten.
* **Scope of the green result.** At `a577eae56`, 14/14 selected quality checks passed fresh. This older branch used isolated registry and expected files from `f8a0b7df3a`. Only the two simulator commands were redirected to private copies of the current engine and family fixtures, verified byte-for-byte against `2dd63d830`. This includes the extra engine assertion and the last-day report without adding a visit. No minimum was reduced. All five route histories reached stop 41. This is a targeted educational check. The full release gate, a physical phone, perceived enjoyment, comprehension and delayed recall remain outside this evidence.

### Current handoff

1. The integrated branch inspected at `b98bf814c46081ac2e0ac102933bc4ad8af4e9de` already includes `c81f7a1c`, the shared fixture updates and both learning registrations. **Skip the old integration patch and registration instructions below.** Review only the newer branch range. Bring in `1fc3ca13a`, `a577eae56`, `71cf6f9f2` and the following evidence commit in order after review. Preserve the integrated playback guards, newer voice takes, first-answer saves and download retry. Keep the Bible entries additive. No merge, publication or edits to the integration branch were made here.
2. The code and tests applied cleanly in a private copy of that integration revision. The ten logic groups passed against `2dd63d830` before the final Flipper change. Claude then changed the road download retry in `b98bf814c`. With that change and the complete third pass in the private copy, I rechecked all 55 games at levels 1, 5 and 10, 40 roads, the return intervals and command forms. All passed. The browser measurements are from the isolated repair branch. For the independent review, focus on order-sensitive exam generation and old drafts, timing of `recallGap` around assisted choices, exact command identity on reload, the backlog cutoffs and the transition to free play.
3. Update the central bug register for assisted return inflation, unreachable commands, cross-profile and same-spelling cache collisions, same-sitting feedback inference and stale Flipper input. Extend B101–B105 or give distinct failures new IDs. Keep both registered check names. Run `node quality/run.mjs full --fresh --only learning-evidence,learning-scenes` on the combined build. Inspect ten logic and eleven browser groups (up from seven and nine), then use `node quality/run.mjs accept cases learning-evidence` and `node quality/run.mjs accept cases learning-scenes` for the reviewed increases. Preserve all existing thresholds. Run the integrated quality gate before release.
4. Changed production files under `src/quest/` are `ahead.ts`, `clash.ts`, `lesson.ts`, `store.ts`, `srs.ts`, `pack.ts`, `engine.ts`, `paths/link.ts`, `engage/director.ts`, `engage/mastery.ts`, `examForm.ts`, `games/exam.ts` and `games/table.ts`. The additional test drivers are in `scripts/inspect/learning` with the visible feedback policy in `scripts/inspect/independent-b/retake.cjs`.

For the paired comparisons use the same scripts from the new branch and the prior local commit. Leave `CHECK` unset for the deliberately failing old behaviors. Run the scene driver against an isolated static Quest build on 8218 as described in the historical reproduction commands.

```bash
T=scripts/inspect/learning
D=scripts/inspect/independent-b
OLD=c81f7a1c64525612ce0c0fc4d3f44c3f5126d65f
for probe in inference return probes; do node "$T/snapshot.cjs" "$OLD" "$probe"; done
bash "$T/check.sh"
RUNS=1024 node "$D/run.cjs" ../learning/inference
node "$D/run.cjs" schedule --detail {teen,adult,eight,return,six,struggle,five}:1:77
# With the local build running and a new destination for receipts
LEARNING_OUTPUT="$(mktemp -d)/" CELLS='^flipper/10/1/cue$' SEED=6703 node "$D/motor.cjs" 36 --explicit
```

## Previous two rounds

**Historical candidate.** The earlier tested application commit was `63067745e29407a3cd992449d4d55638430c3785` on `codex-learning-repairs`. The delivery commit included tests, documentation and evidence. The following sections preserve the earlier measurements and instructions as they stood before integration. No merge or release. The [comparison table](#comparative-results), [regression evidence](learning-evidence/final/acceptance.json) and [integration instructions](#integration-instructions-for-claude) are the quickest way to check the results.

Children could win by following refills, matching a sign, recalling old exam feedback or simply being carried into a lane. The game also treated an answer still on display as evidence of memory. It now rewards help and recovery in play while keeping a separate record of independent recognition. A previously successful child can earn evidence in one favorite game. A review board on its own cannot certify a whole word.

The most important second discovery was how long a struggling child could spend on the way into play. In the eight-word random-choice intervention the first repair made it worse, from 44 to 48 decisions at the median. The final version takes 15. The second pass also caught pre-audio guesses, copying between profiles, an unrecorded reveal and a whole train repeating one sentence.

**Status at the end of round two.** Both builds, type checking, the new educational checks and the proposed compatibility fixtures passed. The unchanged shared checks still contain conflicting expectations. Use the supplied fixture patch and run the integrated quality system before joining. No human study was run. The strongest supported claim is improved access to practice and better separation of evidence. Children’s enjoyment, delayed learning and transfer to new meanings remain open.

## Original baseline

Isolated branch `codex-learning-repairs` starts at c52b60efd9057f15f7d7619898546cec12e30450. The investigation and historical evidence remain at c4cf0f2a9b2ceb972868271df58099db3dd313de on `codex-independent-B`, testing 89e9aadae7d0c805518129e42e02b81b56262c6e. Playback and recordings changed since then. Replayed the original policies on port 8218 before editing behavior.

Six model outputs (players, recall, credit, hour, transfer, exam) matched the archived investigation as parsed JSON. New runs in `docs/learning-evidence/base` include seven calendar profiles at 7/30/90/365 days, both visible retake attacks, the first lesson, backpack, train, 60 Hz arcade input and jitter. Run `python3 scripts/inspect/learning/compare.py base`. The scripts in `scripts/inspect/independent-b` are a working copy for the repair comparisons. Historical scripts and definitions remain in the original branch.

* Remembering green labels passed 3/3 upper retakes at 40/40. Wagon shapes plus the sign scored 8/8 and four hard credits. The lag-six strategy found every late target in twelve-card packs.
* At day 365 the five/six/struggling profiles had oldest debts of 352/349/349 days and 67/154/84 ungraded introductions. The eight-year profile had 35 days and zero ungraded.
* Six matched level-six runs with strong Spanish generated 18 contacts without steering (nine wrong), 18 flipper timing errors and 18 market slips charged to vocabulary. With fast controls, correct runs delivered 48/48 each in Flipper and Carrera, ~7 answers/minute, mean longest gaps 14.42/16.16 s and 238/145 coins total. Timing separates active simulated session time from correction freezes. Inter-answer gaps include movement and decisions, so they are an upper bound on uninterrupted action. The opening trace includes waiting, demonstration and scripted reaction time. These are proxies for pacing, not observations of enjoyment.

## First pass

Randomized the next visible unsolved target while leaving the other seats fixed. Exclude corrected and settled cards from the first-pass denominator. The original 12-card arrival strategy fell from 1,200/1,200 to 253/1,200 late hits. The new deck stress test completed 11,520 runs and 213,379 decisions including partial packs and final retries. Independent two-way road draws replace the countable 3+3 bag. Separate *hola/ola* and *casa/caza* in spoken choices.

**Evidence and pacing.** New cards record modelling, unsupported first choices, the cue, later recognition and application in play separately. A choice made with the eye or a forced last card cannot be promoted by the next screen. An independent first choice can advance review, but even eight such visits without application produce zero learned. A clean game in one favorite host can now corroborate the recap. A first successful practice pair can shorten the introductory stage only. A refresher clears on completion without extending the interval. Optional fields preserve previously earned recognition. Album exposures and game points remain available. Rematches after losing keep the bank, victories offer a new draw.

**Controlled variants.** Seed 77, original attendance and play budgets. Trial 1 reserved a third for old debts and withheld warmed credit for ten minutes. Its adult introductions fell 1,095 → 633. Trial 2 used up to half the existing places after seven days, included untested forms, let a clean initial pair start box one at the first successful check after a minute and kept one discovery per active day under strain. Five's oldest debt rose to 68 days. The selected policy lets recent failures rest behind other due work for ten minutes and spaces discoveries on heavily struggling days. Five/six/struggling oldest waits were 48/21/21 days with 1/0/1 ungraded. Adult introductions reached 982, with a seven-day oldest wait. These are tradeoffs under a finite budget. The model gives a route-40 pool even to nonreaders.

**Meaning and play.** The opening train uses the existing speaker, second person and gift to show possession. A neutral prop avoids identifying bread or water. Both cargoes stay possible. The sign appears with help or feedback. The old sign/length policy got 4 right and 4 wrong with no word credit. Sentence order remains phrase practice. On familiar recap boards a pair of hero actions can replace pictures. A deliberate first choice takes precedence over a later collision or timing miss. Flipper demonstrates all three tap targets equally after missed sweeps. Carrera requires input on each fuel decision.

**First freeze.** An interim race rule needed an input but stalled drivers already aligned by chance (zero fast level-six finishes). Coasting between lanes after traffic restored 6/6 while removing automatic choices. Late manual flips could lose the last heart before the demonstration at level ten. A demonstration following the first missed flip plus remembering the gesture enabled 6/6 successful recoveries. See the interim `pre-*.json` cells and paired `motor.json` / `explicit.json`. A direct tap still has to choose the correct tunnel. Automatic clock, fuel and lane handling are independent of the target.

**Exams.** Each listening answer also serves twice as a distractor within its modality. No other selectable target occurs verbatim in the question. Even-numbered attempts use the same assessment structure with 16/8 different starter recordings and 40 other same-band sentence examples per upper form. First and latest totals are stored separately, with a repeat indicator. Prior passes with unknown scores are preserved. An interrupted attempt retains its earned answers. Retakes cannot train the word scheduler. No change to the number of questions, feedback, thresholds, reading texts, gaps or verses. The visible set policy dropped to 10–11/40 across upper bands. Each upper opening and green strategy predicts 13.33/40 under uniform fallback. Two forms cannot establish proficiency or prevent remembering both.

**First verification.** The shared pack check reached all 55 games × first/middle/final and 40 paths (1,578 game responses, 165 hint trials). The form check inspected 11,648 listening items, checking the first two forms against existing narrator files. Type checking passed. Repeated runs use separate browser profiles. The multi-process opening trace ran under load. Do not compare its page-load seconds as a treatment effect.

## Independent second investigation

Froze application `4fa3e0ff3bead43e8e3195a0437dcc4fc95ca4ad` before investigating again. New challenges in `second.json` use the same code on this freeze and on the baseline receipt commit `97b7a299`. The new hypotheses use fresh artificial profiles and the same application interfaces.

* **Introduction, practice, exit.** A MutationObserver taps seat zero at each board mutation before the scheduled audio, then copies only the correction hand. Twelve decisions on the first freeze produced eleven vocabulary errors and one new hard listening credit. In a different landscape observation the eye revealed the answer, yet neither time nor support was recorded until submission. Leaving at that moment erases the evidence of a reveal.
* **Correction, repetition.** At 64 seeds a uniform random chooser completing the hand correction but retaining no mapping needed median 48 and maximum 77 recap choices on eight words. On eight fresh cards the median was 64 and maximum 124 (stress size, above normal new-word budgets). Reopening immediately after an error no longer gave a hard success. At 61 seconds it could be a new grade, but never delayed recognition by itself.
* **Play, transfer.** A separate 55-definition intervention used the hint, then made a conflicting error. No second charge, with progress in all 55. In 93 actual scene starts covering every game upright, 22 representative games sideways, three levels for direct changes, 93 accepted a hint and 92 reached an answer within 13 simulated seconds. Carriles sideways timed out. No extra grade or outside target. This is a solver-assisted integration test, never counted as learner ability.
* **Sentence opportunity.** Across eight partial banks at levels 1/5/10, nine of 24 had only one target repeated for the whole game. After 75 introductions the entire level-ten train was *Mira esa montaña.* Sixteen times. This persists despite improved starter pairs.
* **Review, retention.** A genuinely successful visit followed by ten eight-day returns produced 80 supported choices and no further unaided check in this fixed bank. No false learned cards, but the returning learner needs room to anticipate the answer. Keep the mandatory refresher. Test a cue before its label within the existing presentation and avoid counting private responses.
* **Progression and assessment.** The first repair stopped a child replaying the same exam immediately. A second profile watching the first profile could still reproduce every right answer using the visible sets alone. The order was shuffled, but each profile got the same combinations. Challenge the revision with fresh profiles and check resume equivalence. Previously attempted verses, reading and gaps still have fixed authored choices.

## Second repairs

* The backpack records the eye at reveal, even when leaving without submitting. Choices before the audio call are play and help. The repeat observer logged 12 such taps and nine corrections on the development build. Final production replay had 11 corrections. Both had zero positive and zero negative grades. A second miss on a word completes the guided correction. First mistakes still count once. Eight review words now take a median 15 decisions (maximum 16). Eight new ones also take 15 (maximum 16).
* For returning pictures, give the spoken cue room before the caption. Where an existing recorded sentence uses only introduced words, offer it within the same visit. Keep the refresher supported. No additional standalone question. The level icon is a game controller. Count the introductory practice pair as having met the word.
* With only one usable sentence, the train alternates it with constituent word cargo. Zero of the same 24 banks had one repeated target. One-sentence Chromium fixtures delivered 72/72 goals across both orientations and levels 1, 5 and 10 with at least three wagons. No sentence-to-token grades.
* Draw a fresh exam seed for each new attempt, persist it before the first choice and keep a compatible path for old saves. A second profile copying the first profile’s right labels across identical alternative sets fell from 40/40 to about 13/40 on each upper band in the model. Historical passes, coins and the belt survived the save and retake trials.

## Final confirmation

The existing sim-engine overload guard failed in the first acceptance run. After 60 misses in a profile with no lesson, a new word would enter the round. Limited the catch-up exception to a previous teaching day or a legacy taught card. The same simulation then passed the original overload assertion, 540 opening boards, 550 returning launches, spacing, path and return assertions including the 40 budgets, and the text-only return. The two-queue check also verifies that a genuine backlog still has a discovery opportunity.

## Comparative results

All counts below come from [the same experiment directory](learning-evidence). Read columns as c52b60ef (`base`), 4fa3e0ff (`one`) and the candidate (`final`). See the freeze notes below for targeted reruns. Scores are model or interface observations. They do not estimate children's learning.

|Measure|Original version|First repair|Final version|
|---|---:|---:|---:|
|Late answers found just by remembering picture arrivals, 200 twelve-card packs|1,200/1,200|253/1,200|253/1,200|
|Same six-step seat rule in a visible 12-card review, last six|6/6|0/6|3/6|
|Hard listening grades / word errors from 12 pre-audio taps|2 / 10|1 / 11|0 / 0|
|Reveal marked even if leaving before submission|No|No|Yes|
|Immediate new pack after a miss, undeserved right answers on that card|1|0|0|
|Eye then correct game action, vocabulary right / points|1 / 12|0 / 12|0 / 12|
|Copy only after eight-day breaks, learned out of eight|8|0|0|
|Perfect repeated recap, switching host names without playing, learned out of twelve|12|0|0|
|Stable independent recognition in just one game, learned across five eight-word banks|0/40|40/40|40/40|
|Visible train sign and wagon lengths, correct / incorrect / words credited|8 / 0 / 4|4 / 4 / 0|5 / 4 / 0|
|Single-target train sessions among 24 partial banks|9|9|0|
|Decisions per eight-word review under random tapping, median / maximum|44 / 89|48 / 77|15 / 16|
|Median decisions for eight fresh cards, stress fixture|64|64|15|
|Prior green labels only, visible A2 / B1 / B2 retake out of 40|40 / 40 / 40|15 / 16 / 14|9 / 14 / 12|
|Visible answer-set memory, same order of bands|40 / 40 / 40|11 / 10 / 10|10 / 17 / 13|
|Another profile’s answer sets, expected B2 score out of 40|40|40|13.29|
|Unsteered Carrera contacts in six delayed runs|18|0|0|
|Word errors from late Flipper / market slips / unsteered Carrera|18 / 18 / 9|0 / 0 / 0|0 / 0 / 0|
|Opening hour, perfect choices, find + recap prompts under 6/2 or 8/4 minute budgets|210 / 116|191 / 109|191 / 109|

An answer can still be lucky. A single rendered hand is noisy. The arrival policy can exploit the smaller set of still-open cards toward the end. Only the remaining possibilities count for difficulty. The eight-day copier stops if it encounters an unrefreshed form. See `second.json` for the stricter profile that starts with a real successful visit. In `recall.json`, the historical field `shownCredit` counts correct taps after a presentation, irrespective of what the engine awarded. Consult `credit.json`, `second.json` and the card assertions for the actual evidence. The old hypothetical rotation switch has no effect in the repaired replay because both paths now exercise the real deck. Compare the original `rotate:false` cells.

### What a win can tell a family

Five seeds, 30 rounds each, fixed eight-word bank, rotating hosts. Each policy sees only its permitted signals and the feedback actually offered. Values in the table are totals over those five profiles. One win can include several choices. The identical cue model does not receive the actions introduced for some real recap hands.

|Simulated player|Wins before → final, of 150|Learned before → final, of 40|
|---|---:|---:|
|A · random|5 → 3|0 → 0|
|B · recent picture familiarity|5 → 6|0 → 0|
|C · remembers sound to exact picture|150 → 150|32 → 40|
|D · reads Spanish, cannot use the sound|150 → 150|0 → 0|
|E · stable word and meaning|150 → 150|40 → 40|
|F · remembers just the exact host, cue and choices|15 → 13|0 → 0|

**The important remaining boundary is C versus E.** Reliable recognition of one familiar image is useful. It still cannot prove understanding of another example. These two policies were indistinguishable by the final learned count. D could win with print alone. Even within-visit memorization won 150 times while earning zero learned words. The map, coins, stars and equipment reward successful play. The sound-first check supplies separate evidence. A wrong, aided or forced first choice does not become a clean one through the second screen. A child who uses help can still see a coin and finish. A blank-slate guesser can occasionally win. The new rules offer no guarantee of anti-cheating.

In the 39-word transfer panel all 39 crossed hosts, none acquired a new illustration, and the stable recognition control could still take all 39 to strong. The deliberately conflicting sound boards fell from four to zero. Familiar actions can change the cue, with two at once so animation never identifies the requested card. A different game title alone earns no changed-cue flag. A successful independent recognition with another kind of cue after at least 12 hours can record that flag. It is still selected recognition. The app has no basis to score spontaneous speech, general translation or independent sentence production here.

### Access to practice

The calendar model holds attendance, play budgets, difficulty generator and player assumptions fixed. Outcomes alter the next draw. It follows actual lesson selection, packs, session scoring, store and reward logic. Its simulated recall uses an assumed forgetting curve. A delayed opportunity here requires at least a day since the model last encountered the item, multiple eligible choices, no answer presentation in the pack and a first decision. This is stricter in elapsed time than the 12-hour in-game indicator. It does not require a correct answer. The 320-word returning profile begins with a synthetic history, then has a 61-day break. These are stress histories with the whole route open. The separate family run follows the actual route.

Each entry is **original → first → final** on day 365 (seed 77). The TSVs also contain day 7, 30 and 90, success, difficulty splits, repetitions, foil groups and debt counts. Ungraded includes words introduced on the final visit.

|Profile|Introductions|Without a first grade|Oldest overdue, days|Delayed opportunities|Maximum presentations of one word|
|---|---|---|---|---|---|
|Five, cannot read|120 → 144 → 145|67 → 1 → 1|352 → 48 → 40|853 → 1,072 → 1,063|1,423 → 210 → 196|
|Six, frequent guessing|264 → 170 → 168|154 → 0 → 0|349 → 21 → 20|1,281 → 2,371 → 2,360|1,424 → 496 → 393|
|Eight, beginner|501 → 507 → 500|0 → 0 → 0|35 → 8 → 10|3,714 → 3,427 → 3,423|131 → 110 → 110|
|Irregular teen|462 → 431 → 418|0 → 0 → 0|22 → 11 → 13|2,893 → 2,668 → 2,664|80 → 82 → 107|
|Regular adult|1,095 → 982 → 975|0 → 0 → 4|26 → 7 → 7|6,316 → 5,484 → 5,476|65 → 98 → 76|
|Struggling|269 → 173 → 172|84 → 1 → 0|349 → 21 → 21|1,180 → 2,425 → 2,381|1,110 → 376 → 369|
|Returning|385 → 330 → 331|0 → 0 → 0|34 → 14 → 14|3,520 → 3,281 → 3,334|65 → 64 → 70|

The short-visit profiles saw the largest gains in coverage. Across the seven profiles, ungraded introductions aged at least 30 days fell from 273 to zero. No queue was erased. For five, 37 words were over 30 days late at the end, up from 31. The longest wait shrank considerably, and the 95th percentile of repetitions fell from 594 to 101. Average intervals for five/six/struggling rose from 4.0/1.9/1.8 to 14.9/7.3/7.6 days. Waiting longer may be too hard for some children. For six the number of distinct new items receiving a grade rose from 110 to 168 despite fewer introductions. The adult had fewer introductions and fewer delayed attempts. The teen had more repetitions at the top. A longer initial interval or a higher novelty rate would need human evidence.

With other seeds and initial memory multiplied by 0.6 for five or 1.6 for six, the oldest waits were 62 and 24 days. Five had 60 words over 30 days late. An additional eight-year history and returning history had oldest waits of 8 and 11 days. No ungraded word was 30 days old in those four histories. The engine has finite capacity. It does not guarantee a fixed maximum wait. We retained the more conservative policy because it reaches both kinds of debt and still allows discovery.

### Keeping play valuable

In the final portrait run, the control lesson began at 9.7 seconds. The first deliberate wrong tap triggered [a visible correction](learning-evidence/final/correction.jpg), *derecha* returned at 40.7 seconds, and the [first road](learning-evidence/final/road.jpg) appeared at 44.8 seconds. From the start of the controls to the road took 32.9, 49.6 and 35.1 seconds across builds. These intervals include the scripted mistake, voice, actions, screenshot capture and device load. There was no extra mandatory screen.

The first four commands still ask the child to move right, move left, jump and open something. *Gira* follows. Stop two returns to the spoken words in play. At stop three, *yo* points to the speaker and *tengo* shows an object arriving. Bread and water are both selectable aboard the train. See [the portrait lesson](learning-evidence/one/tengo.jpg), [the landscape choice](learning-evidence/final/meaning.jpg) and [the train](learning-evidence/final/train.jpg). It is possible to use the sound and pictures without first decoding English. This does not establish that children understand possession.

* In the 6/2-minute scenario, find and recap prompts fell from 30+180 to 24+167. Game decision slots moved from 218 to 217, with no new interruption. At 8/4 minutes the totals were 20+96 → 18+91, with 126 game slots either way. This is a budgeted opening hour with perfect responses. It omits real child hesitation. The number of earlier unpresented checks in the faster run also fell, 143 → 136.
* Six level-six Flipper runs with fast, accurate controls still delivered 48/48, without corrections. Answers per minute were 7.11 → 7.35 → 7.25. Mean longest inter-answer gap was 14.42 → 14.58 → 14.78 seconds. Coins totalled 238 → 211 → 208. For Carrera the corresponding figures were 6.92 → 6.93 → 6.89, 16.16 → 16.13 → 16.16 seconds and 145 → 153 → 151 coins. Rewards vary with play. The actual gap includes time choosing and does not measure continuous fun.
* The late driver went from zero wins in six runs to six in six. The driver still had to steer. A player who kept mistiming flips and ignored the gesture still lost every matched run. That cost 18 corrections, 108 seconds of simulated correction time and **zero** new vocabulary errors. Direct choice won all six. On three more seeds at each of levels 1, 6 and 10, the player who used the demonstrated gesture won 9/9. The market retained 90 correct choices in six fast runs, including 42 repeated targets. Deliberate slips still produced 18 corrections with five recoveries. These timings preserve a real difference between activities.
* The paired physical interventions used actual scene coordinates and a 60 Hz simulated clock. The original four skill combinations and jitter controls are in `base` and `one`. The final pass repeated 42 matched runs plus 15 new-seed runs. The tests do not diagnose any particular child's intent. Charging the first deliberate check only can miss a real subsequent vocabulary error. It remains visible in the game, including its correction and the need to succeed to win. Early-level protection of the last heart from collisions remains in place.

### Assessment limits

Changing one previously correct label left the others distinguishable. The solution gives every listening answer the same frequency among the alternatives, separately by cue type. The original and alternate lists use existing narrator recordings. A0 and A1 retain their authored meaning targets with some new contexts. Upper retakes can draw an entirely different word list from the same internal band. The original cut scores, section floors and end feedback remain. Scores are out of 41, 50, 40, 40 and 40. The lowest passing totals remain 33, 40, 32, 32 and 32. Both the first score and latest repeat score are available to the family. A game controller identifies the internal progression label.

No visible upper retake using either strategy passed in the two repaired versions. The upper opening-fragment strategy fell from an expected 40 to 13.33 on an immediate repeat. Random independent three-way guesses have a computed probability of about 1.84 in a billion of reaching 32/40. Real answers can be correlated. The first two words still predict more than chance for the two lower bands. Longest and shortest options alone fell short of passing in all five. Individual section floors can still fail a high total. The section report matters.

Two pools, heard examples, written clues, fixed non-listening items and a familiar narrator remain learnable. A third sitting can reuse earlier language. The listening-option audit checks exact labels, passage conflicts, audio presence and image eligibility. It cannot establish equivalent difficulty or exclude every alternative interpretation. Do not interpret the internal bands, high score or readiness as externally validated CEFR proficiency. A Spanish educator should listen to the two forms and check equivalent meaning, particularly the changed upper sentence examples, before using scores in a placement decision.

## Five priorities and seven opportunities

|Original priority|Implementation and boundary|Benefit / confidence / regression risk|
|---|---|---|
|1. Predictable answers|Stable visible cards with a random eligible target. Independent road sides. Chance streaks remain possible.|Very high / high / medium|
|2. Honest evidence|Support, delayed recognition, cue changes and in-game use separated. Legacy recognition and rewards retained. A new game title alone is insufficient.|Very high / high for credit / high|
|3. Examination validity|Balanced choices, alternate recordings, independent seeds, comparable section structure, resume and distinct score history.|High / high for shortcuts, unknown for equivalence / medium|
|4. Arcade and language|Preserve gameplay penalties and assistance. Require intent in the race. Demonstrate direct targeting without revealing the answer.|High / high on tested inputs / medium|
|5. Fair scheduling|Separate old debt from introduced but untested words. Protect time for familiar, difficult and new material within the existing limit.|High / moderate / high|

The seven proposals from the investigation are accounted for below. These are the choices inside those five priorities.

1. Rotate **questions** while keeping cards still. Implemented. A full reshuffle would add visual searching.
2. Remember the circumstances of success. Implemented. A returning picture offers a chance to anticipate the label. We deliberately give no credit for an unobserved response.
3. Equalize the familiarity of exam alternatives. Implemented for listening. Rewriting reviewed readings and verses would require new authoring and validation.
4. Teach the reserved Flipper shot with matching gestures at all three targets. Implemented. No auto-aim.
5. Model possession with the two characters and a neutral gift. Implemented using existing art and speech. A different possessor would require careful matching to taught material.
6. Let a waiting introduction compete for review separately. Implemented and compared with two rejected variants above.
7. Distinguish a new cue from a new file. Implemented for action checks, spelling-normalized sentence selection and reuse in a recorded example. Near-identical pictures do not count as a new cue. No new images or recordings.

The final scene check exposed one new ambiguity. A runner demonstrating *derecha* could be placed beside a runner demonstrating *corre*. See [the conflicting pair](learning-evidence/final/before-actions.jpg). The candidate keeps the direction arrows for any pack containing *corre*, including refills. [The corrected hand](learning-evidence/final/actions.jpg) shows the jump and run. The test found two animated actions for familiar words, zero for unfamiliar words and zero under reduced motion.

## Verification and handoff

**What was frozen.** Baseline receipt `97b7a299` follows the unchanged application at `c52b60ef`. First repair freeze `4fa3e0ff` precedes the independent investigation at `19f48a92`. Second-round changes are at `766b0cf8`. The overload check produced `be806562` and the visual check produced `63067745`. The second-round application commit was `63067745`. No vocabulary, recording, art, economy, content bank, shared test or quality registry file changed in this working tree.

**Scope of final verification.** Used the same profiles, clocks, budgets and scoring rules. Replayed all six original educational models and the selected calendars. Ran the combined verification once across the candidate, then repeated the affected checks after the two small confirmation fixes. No browser family year. The results folder includes retained measurements where the tested code was unchanged. The first few model replays and preliminary build predate the added overload guard. Those models do not enter the previously untaught 60-miss branch. The calendar, overload check and the later builds include the guard. The only subsequent application change filters which actions can be demonstrated together on a familiar board. The final static build supplied the revised action, accessibility, opening, eye, rapid-tap and backpack contract checks. We did not repeat dozens of unaffected games just to refresh their timestamps.

* `tsc -p . --noEmit`, `vite build -c vite.quest.config.ts` and `bun run build` succeeded. Large-chunk warnings remain. Tests used Node 24, Bun 1.3.5, Linux Chromium, separate profiles and localhost port 8218. No iPhone, WebKit or physical controller validation. Two 12-second driver attempts timed out while selecting the character under load. The completed walk allowed 60 seconds for browser operations. The gameplay delays, one intentional miss and retry were unchanged.
* Final scene evidence covers 93/93 answered starts with a hint, no outside targets, extra grades or page errors. It includes every game upright, 22 representative games sideways, levels 1/5/10 in the four directly changed games and both orientations for the one-recording fixture. Automated input uses the solver for compatibility only. The adversarial exam and backpack policies have no solver access. Movement models use actual geometry and only the language information assigned to the simulated player.
* The new logical checks exercised 55 × 3 game definitions, all 40 road draws, 165 hints, 1,578 responses, 11,520 seat histories, 11,648 listening items, current and legacy exam drafts, section floors, 55 conflicting post-hint actions, long returns and the overload cases. A separate vocabulary check reported 5,000 words and zero eligibility problems. Existing checks covered 4,556 sign pairs, 33,972 road bars, 600 small packs with a recovery landing, text-only return, opening and returning boards, save healing, 218 awarded cards and 39 reward-integration cases.
* Existing engine, journey, engagement, SRS, scenario and guessing simulations passed. The route-following [family simulation](learning-evidence/final/family.txt) reached stop 41 in all five cases. Met / box 3 or above was 249/198, 423/411, 1,137/1,121, 766/745 and 1,493/1,481 for five, six, eight, teen and adult. These are internal counters. The independent calendar harness uses a different population, time budget and memory model. The legacy guessing simulation calls the low-level recorder directly, so its 0.16% guessing and 100% honest control rates do not test whether a particular screen leaked a clue.
* [Acceptance details](learning-evidence/final/acceptance.json) distinguish commands that passed directly, shared-test conflicts and proposed fixture results. The scoped quality run on the original base was **NOT COMPLETE**. Its registry had no count for `rules-w3`. It ran successfully. The newer integration registry supplies one case. Applying its counts locally to the individual results passed that gate. This is **not a full quality-system green run**.
* The family simulator prints no last observation if day 365 is absent. Its raw first-day stop column sometimes reads `NaN` before the route is initialized. The final stop is defined for every profile. Its unchanged report ended at days 270 and 272 for six and teen. It failed the case count and teen threshold. Reran only those histories with a final state print, no extra visit. Their earlier lines were identical. With 41 lines the original expected count of 40 and all thresholds passed. Other legacy fixtures expected an immediate corrected answer, sentence order or modelled action to supply a vocabulary grade, tapped before the audio event, or required the exact same hand after a win. Those expectations directly conflict with the requested repairs. Tested the compatibility changes in a private copy. Both Worker 1 seeds passed, the reward assertions passed 2,320 learning and 7,690 catalog cases, and the browser verified **both** a fresh draw after victory and the exact missed card after a loss. The unmodified suite remains red until these changes are adopted. The driver also exercised the revised return and loss assertions against the final production build after the cue change.

### Changed production files

All paths are under `src/quest/`.

|Responsibility|Files|
|---|---|
|Teaching and meaning|`Meet.tsx`, `backpack.ts`, `clash.ts`, `lesson.ts`|
|Scheduling, evidence, save compatibility|`pack.ts`, `store.ts`, `srs.ts`, `heal.ts`, `engage/director.ts`|
|Game and path integration|`engine.ts`, `games/arcade.ts`, `games/table.ts`, `games/train.ts`, `paths/link.ts`|
|Exams and family-facing progress|`examForm.ts`, `games/exam.ts`, `QuestApp.tsx`, `MissionsPanel.tsx`, `ProgressPanel.tsx`|

### Integration instructions for Claude

> **Historical instructions already applied.** Use the [current handoff](#current-handoff) for the new work. Do not reapply the patch or register the checks twice.

1. Fetch `codex-learning-repairs` in an isolated integration worktree. Review the branch range from `c52b60ef` through the handoff commit, including the tests in the last commit. The last integration head inspected was `b98c6aa405bd051cd3ec55c38cfe56806edbcabd`. Keep its help, long-label layout and `loadPaths()` download retry. The shared file `paths/link.ts` has separate edits much farther down for independent sign draws and learning evidence. Keep both. Preserve any newer quality registry and the added preview-only test at the end of `sim-engine.ts`, which passed against this candidate. Resolve the Bible index additively. No integration merge has been made here.
2. Review [the proposed test-only patch](../scripts/inspect/learning/integration.patch). From that integration worktree run `git apply --check scripts/inspect/learning/integration.patch` then `git apply scripts/inspect/learning/integration.patch` after review. There are ten fixture files. It keeps the original thresholds, adds immediate and later controls, requires audio delivery in the accelerated driver, and distinguishes practice rewards from knowledge. If a fixture has changed upstream, port its expectations manually. Keep the independent positive controls. In particular, the first cold word response still has to earn credit.
3. In `quality/checks.mjs` next to the teaching checks, register the two entries below. Add the next available fault IDs in `quality/bugs.tsv` covering predictable refills and assisted credit, debt starvation, exam copying, motion errors and one-sentence loops. Use `learning-evidence` for all five and `learning-scenes` for the screen and motion cases. Keep `backpack-guards`, `lessons-w1`, `rewards-w4b`, `sim-engine` and `sim-family`. Record possession comprehension and physical-phone control clarity as human checks. No approval baselines were edited on this branch.

```js
logic("learning-evidence", "teaching", "Only independent choices count and both review queues get a turn",
  "bash scripts/inspect/learning/check.sh",
  { uses: ["src","assets"], when: ["teaching","words","roads","saving"],
    cases: /^ok /gm, end: /Learning checks complete/, limit: 480 });
add("learning-scenes", "teaching", "Help, actions, cargo, retakes and arcade controls protect learning evidence",
  "bash scripts/inspect/learning/scenes.sh {out}",
  { uses: ["program","pictures","sounds"], when: ["teaching","engine","roads"],
    cases: /^ok /gm, end: /Learning scenes complete/, alone: true, limit: 1800 });
```

4. Use the existing quality workflow. Run `node quality/run.mjs accept checks` after inspecting the two new names. Run `node quality/run.mjs full --fresh --only learning-evidence,learning-scenes`. Inspect the outputs for seven logic groups and nine browser groups, then use `node quality/run.mjs accept cases learning-evidence` and `node quality/run.mjs accept cases learning-scenes`. Inspect the expected-file diff. Never lower an earlier count. Run the affected checks including the updated shared suites and the integrated full gate before release.
5. For local reproduction with the normal dependencies and Playwright available, use the commands below. The shell drivers only need the project dependencies, Chromium and the installed Playwright module. For more expensive history comparisons, use the same scripts from each frozen revision so the lesson replay matches that build. Do not overwrite the tracked receipts.

```bash
bash scripts/inspect/learning/check.sh
vite build -c vite.quest.config.ts
node scripts/inspect/independent-b/serve.mjs --built
# In a second shell with the same environment
QUEST_URL=http://127.0.0.1:8218/ SEED=941 bash scripts/inspect/learning/scenes.sh
python3 scripts/inspect/learning/compare.py base one final
D=scripts/inspect/independent-b
for m in players credit hour recall transfer exam; do node "$D/run.cjs" "$m"; done
node "$D/run.cjs" schedule --detail {five,six,struggle,eight,adult,teen,return}:1:77
node "$D/run.cjs" schedule --detail five:0.6:205 six:1.6:205 eight:1:309 return:1:205
```

### Still requires people

Try the original investigation’s parent check after integration. With consent and the child's assent, choose four to six previously unknown taught words. Check them before play, after a short normal session, the next day and optionally a week later. Before giving choices, invite the child to name an unfamiliar real object, carry out a spoken direction, or hand something to the speaker who says *yo tengo*. Then test listening with different objects, voice or positions. Include *corre* versus *derecha*. Accept pointing for nonreaders. Record anonymous totals for spontaneous use, supported recognition, false starts, requests for help, voluntary replay and stopping. Give no hints on the independent check and stop when the child wants to. One good multiple-choice answer can be chance. A later correct action with a new example is more informative. No children were observed, contacted or recruited. No new assets are required by this patch.
