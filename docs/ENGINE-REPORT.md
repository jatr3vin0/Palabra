# Gentle start · engine check

## Guessing and returns

**False learned labels per 100 words tested.** Simulated answers only. Each row uses 50 matched decks of 100 pictured words against `fd9fe4da` and this change. The denominator includes words still being practised.

Player | Before | After
---|---:|---:
Always guesses | 1.42 | 0.16
Knows half and guesses the rest | 0.78 | 0.10
Returns after 30 hours | 0.95 | 0.09
Returns after 7 days | 5.83 | 0.24
Returns after 60 days | 16.51 | 0.53

`bun scripts/sim-guess.ts` fixes the answers independently of scheduling. Ten rounds use 2–6 choices. Break rows average three forgetting curves after four more questions per word, with no automatic relearning. The worst two-month result fell from 20.72 to 0.66. Even temporary false credit during the ten rounds fell from 10.10 to 4.56 for the guesser. Every credit for that player is still false.

**Pace.** The player who knew all 100 earned all 100 on turn three in both versions. Easy choices alone earned zero, down from 100. Road and small-board successes count half toward proof. A correct unaided answer among four or more choices or in an exam is required. Raw totals and existing earned credit survive loading.

The ten-minute player with occasional misses had unchanged day-30 modeled recall in all three curves (64, 74, 24 words at 80% or better, seed 7). The stricter badge count fell from 72/86/37 to 70/80/33. A miss can delay credit even when the child knows the word.

**Return check.** At seven days, picture lessons bring back up to three old words, prioritizing retries and useful commands. Thirty hours does not trigger the lesson. In Chromium, forced misses on derecha got a picture immediately in Bandejas and Parejas, 19 and 27 seconds before the next answer. Run `RETURN_CHECK=1` with the browser inspector. This checks the picture flow with simulated audio completion. It does not verify every board, road or sentence task.

## Earlier pacing experiment

**Ten minutes a day.** The estimated words a beginner would still recall the next morning rose from **9 to 14 after a week** and **36 to 57 after a month**. These are simulations. A child has yet to test them.

| Forgetting | Day 7 | Day 30 | Right by day 30 |
|---|---:|---:|---:|
| Exponential | 10.4 → 16.9 | 45.1 → 69.2 | 81% → 84% |
| Power | 14.9 → 19.4 | 52.7 → 76.6 | 82% → 85% |
| Harsh | 0.9 → 4.7 | 10.8 → 26.5 | 71% → 78% |

These counts require three unaided successes, two dates, two game types, a daily review box and at least 80% modeled recall the following morning. The badge can observe only the first four. The 30 runs per version used seeds 7, 17, 29, 41, 53, 67, 79, 89, 101 and 113. For the same child, month-end practice fell from 94 words to 6.5 on average. The longest wait fell from 1,118 answers to 186, including road words still waiting.

**Road test.** Same four minutes and eight questions, with eight or 25 objects presented. On day one the old engine put 25 or 39 words in practice including lessons. The new one averaged 7.3 either way. The larger road still exposed the child to 35 labels that day. The browser’s first road took longer and generated more answers than the model. See [the four hours](ENGINE-FIRST-HOUR.md).

**Decision.** A fixed cap can crowd out missed words. Fewer introductions alone still let a road fill the queue. Separate encounters from practice and start near six, varying from five to eight. Five, six and eight were tried. Six had the largest combined month-end retention total across steady, slow, nonreader and five-minute trials (seed 7). Returning lapses can temporarily raise the count. The hour player peaked at 12. The journey still uses wins.

**Limits.** The nonreader and hourly player did not improve in every run. The guessing player got one false credit in a year. The single-game player gets no transfer credit. A long absence can leave many words waiting. The 55 first-level browser checks and 14,960 store questions passed. The four-hour replay covered 20 roads. The store check visited all 40. Migration and hint tests passed. No source type errors. Eight existing server type errors remain.

## For Claude

- `src/quest/engine.ts:491–503,545`. Pass the final number of playable choices as the optional fourth input to `record(id, correct, assisted, choices)`. Carry it with the active question when boards overlap. The store infers it from the drawn options today. Mission boards also supply their final list. A single-target action with no known count cannot supply hard proof.
- `src/quest/paths/link.ts:122,142,158–162`. Pass 2 for road outcomes, including forced gates. Road context already caps their credit. Respect pending refreshers before forcing a target, especially on fixed boards. The store protects the score but cannot control every forced question.
- `src/quest/paths/link.ts:111–112,145–148,157–162` and `road-game/camino/host.ts:162–167` on path-doors. Preserve the original road spelling in the host lookup and resolve the canonical ID in the link. Road 5 said “el escudo” but scored “escudo” without a stored meeting. The road plans have 119 spelling differences to check. Rebuild the generated file.
- `src/quest/paths/link.ts:143–148` and `src/quest/data/roads-teach.json:1`. A portal can immediately repeat an object, e.g. olla on road 1. Share the last three targets with the host. Reuse familiar objects and teach “corre” before “Corre a los techos”. The opening road still gives too much at once.
- `src/quest/Meet.tsx:146,217`. Skip marks the whole lesson seen. Save only completed presentations and show skipped targets before grading. `src/quest/gloss.ts:71–73` creates order-only IDs that lack a normal practice card. Map these to recorded curriculum entries.
- `src/quest/engine.ts:505–519`. A nonreader can draw a print task. Offer an ear-only mode and track success there. Keep the authored exams and pass marks intact.
- `src/quest/stations.ts:17–24` and `scripts/sim-engage.ts:91`. The set at index 1 has 33 entries. The unchanged test expects more than 100 and fails on both revisions. Reconcile the stop plan with that contract.

<details><summary>All profiles · before → after, means across the three curves, seed 7</summary>

Run `bun scripts/sim-scenarios.ts journey 365 7` at 4764a706 and the current revision. Use `PLAYER=steady SHORT_ROAD=1` for the smaller-road control with the current harness. Ten minutes unless indicated. Each week opens one of the first six roads, then play stays there. The single-game profile stays at stop one. The year tests stability in that limited pool. The separate stress simulations cover 5,000 words.

New/day is met per calendar day. Work counts active cards below daily review. Learned uses the four observable criteria. Gap is the most intervening answers while below daily review, including pending returns. Fast means fewer than three answers between repeats. The last column adds the recall threshold.

Player | Day | New/day | Met | Work | Learned | Right % | Gap | Fast % | Retained
---|---:|---:|---:|---:|---:|---:|---:|---:|---:
Steady | 1 | 39→35 | 39→35 | 39→7 | 0 | 83.4→90.6 | 31→24 | 0 | 0
Steady | 7 | 5.7→5.3 | 40→37 | 27.3→7.3 | 12.7→11.3 | 71.4→80.9 | 265.3→64.7 | 1.5→0 | 6→9.7
Steady | 30 | 4.8→4.7 | 143→140 | 96→6.7 | 47→65 | 76.5→81.4 | 1137→189 | 1.1→0 | 34.7→54
Steady | 365 | 0.5 | 195→194 | 2→0 | 193 | 88.2→89.6 | 3511.3→211.3 | 0.3→0 | 184→182.7
Quick | 1 | 39→35 | 39→35 | 39→8 | 0 | 87.5→92.7 | 31→21 | 0 | 0
Quick | 7 | 5.7→5.3 | 40→37 | 24→7 | 16→13.7 | 75.7→82 | 254.7→21 | 1.9→0 | 13.7→12.3
Quick | 30 | 4.8→4.7 | 143→140 | 81→7.3 | 62→81 | 80.7→84 | 1045.7→138.3 | 1.3→0 | 54→76.7
Quick | 365 | 0.5 | 195→194 | 2→0 | 193 | 90→90.9 | 2085.3→140.3 | 0.3→0 | 185.3→182.3
Slow | 1 | 39→35 | 39→35 | 39→7 | 0 | 75→84.4 | 30→25 | 0 | 0
Slow | 7 | 5.7→5.3 | 40→37 | 32.7→7 | 7.3→9.3 | 67.4→79.9 | 254→59.7 | 2→0 | 1→5.7
Slow | 30 | 4.8→4.7 | 143→140 | 108.3→5.7 | 34.7→44.7 | 70.5→78.2 | 1129.7→286.3 | 1→0 | 13.3→31.7
Slow | 365 | 0.5 | 195→194 | 2→0 | 193 | 82.8→85.5 | 5380.3→391 | 0.3→0 | 183.7→181.7
Nonreader (5) | 1 | 39→35 | 39→35 | 39→7 | 0 | 81.3→90.6 | 31→24 | 0 | 0
Nonreader (5) | 7 | 5.7→5.3 | 40→37 | 31→7.7 | 9→8 | 68→77.9 | 264.7→54 | 1.2→0 | 2.7→5.7
Nonreader (5) | 30 | 4.8→4.7 | 143→140 | 105.3→4.3 | 37.7→41 | 69.1→73.7 | 1113→358.3 | 1.1→0 | 28.7→31
Nonreader (5) | 365 | 0.5 | 170→167 | 68.3→3 | 101.7→91.3 | 67.7→68.8 | 14240→9556 | 1.2→0 | 87.7→84.3
Guess | 1 | 39→35 | 39→35 | 39→5 | 0 | 31.3 | 31→27 | 0 | 0
Guess | 7 | 5.7→5.3 | 40→37 | 40→5 | 0 | 19.5 | 270→267 | 2.6→0 | 0
Guess | 30 | 4.8→4.7 | 143→140 | 142→5 | 1→0 | 22.7 | 1158→1155 | 1→0 | 0
Guess | 365 | 0.5 | 170→167 | 159→5 | 11→1 | 25.1 | 14550→14547 | 1.1→0 | 0
5 min | 1 | 33→31 | 33→31 | 33→4 | 0 | 83.3 | 11→9 | 0 | 0
5 min | 7 | 5.7→5.3 | 40→37 | 37.3→5.3 | 2.7→7 | 64.1→76 | 127.3→40.3 | 3.5→0 | 2→5.3
5 min | 30 | 4.8→4.7 | 143→140 | 122→4.7 | 21→30.7 | 69.8→75.9 | 546→203 | 3→0 | 13.3→26.3
5 min | 365 | 0.5 | 195→194 | 2→0 | 193 | 82.8→84.5 | 3564.7→435 | 1→0 | 155.7→154.3
60 min | 1 | 40→37 | 40→37 | 4→5.7 | 0 | 86.4→90.1 | 95→30.7 | 1.3→0 | 0
60 min | 7 | 5.7 | 40 | 1 | 39 | 92.3→93.4 | 140→30.7 | 0.4→0 | 38.7→39
60 min | 30 | 5.5 | 166 | 6.3→2.3 | 159.7→157.7 | 92.4→92.8 | 199→53.3 | 0.4→0 | 116→132.7
60 min | 365 | 0.5 | 199 | 6→0 | 193 | 95.2→94.8 | 199→53.3 | 0 | 185.7→193
Breaks | 1 | 39→35 | 39→35 | 39→7 | 0 | 83.4→90.6 | 31→24 | 0 | 0
Breaks | 7 | 5.7→5.3 | 40→37 | 27.3→7.3 | 12.7→11.3 | 71.4→80.9 | 265.3→64.7 | 1.5→0 | 6→9.7
Breaks | 30 | 3.9→3.8 | 117→114 | 79.3→6.3 | 37.7→47.3 | 76.6→81.4 | 870.3→184.7 | 1.3→0 | 32→41.7
Breaks | 365 | 0.5 | 195→194 | 2→0 | 193 | 87.7→89.1 | 2906→280 | 0.3→0 | 186→181
One game | 1 | 15→8 | 15→8 | 14.3→7.7 | 0 | 85→86.7 | 28.7→8 | 0 | 0
One game | 7 | 4.9→2.8 | 34→19.7 | 22.3→6.3 | 0 | 74.4→83.1 | 258→19.3 | 1.1→0 | 0
One game | 30 | 1.1 | 34 | 0.7→0 | 0 | 83.8→87.8 | 452.3→20 | 1.2→0 | 0
One game | 365 | 0.1 | 34 | 0 | 0 | 94.8→94.7 | 452.3→20 | 0.2→0 | 0

</details>
