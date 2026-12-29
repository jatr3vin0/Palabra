# Family retest on codex-family

Merged path-link `e495c3eb4` at `d849bafa4` and built `dc35caa765` from that merge. The second build `c2accb4e2f` adds just the armor change in `d2a552285`. No earlier preview or earlier play counts are included in the retest. Tests use WebKit at 375×667 and 430×932 and Chromium at 360×640, plus rotated viewports. These are emulated phones. The people are scripted except for the explicitly manual Conecta pass.

**Current result.** Four repairs are on this branch. The armor cue (`d2a552285`), rotating controls (`e1340de57`), Conecta speaker (`a6a797ab0`) and Frases distractors (`4888113c3`) passed their focused checks. The final build `ff2f624934` passed 8,582 contract cases. The offline picture proof still fails. The five simulated journeys reached two or three paths, leaving the rest of the journey unproven. See the [fresh starts and driver limitations](#five-starts-from-zero).

## Five previous proofs, repeated with the normal clock

| Proof | Result | Observed |
|---|---|---|
| 1. First session on a full origin | PASS 3/3 | After close and reopen the child returned to the map. The old localStorage-only counter sees no save here. Reopening the actual UI is the test. |
| 2. Parent PIN under storage pressure | PASS 3/3 | PIN survived reopening. |
| 3. Second child under storage pressure | PASS 3/3 | Selecting the new child's sign advanced the screen. |
| 4. Slow pictures, then offline | **FAIL 3/3** | The app reopened. After Continue, the child saw the word twice in place of the house painting. |
| 5. A stale tab changes settings after a win | PASS 3/3 | All retained path 1, one star, one opened chest and seven correct answers. Final coins were 73 on B, 74 on C and 76 on A. |

[Storage tests](../scripts/inspect/family/evidence/step/sheet-pressure.jpg) · [Three offline returns](../scripts/inspect/family/evidence/step/sheet-net.jpg) · [Earned wins](../scripts/inspect/family/evidence/step/sheet-earned.jpg)

To repeat 4, run `network.cjs` in the family directory against the fresh build. It delays picture responses by 1,750 ms, completes the four opening controls, waits two seconds on the first lesson card, closes the tab, disconnects the origin, opens again, taps the lit button and waits 3.8 seconds. See the last column. The fallback in [Meet.tsx lines 390–411](../src/quest/Meet.tsx#L390) shows text when the picture is unavailable. [sw.js lines 34–38](../scripts/pwa/sw.js#L34) handles versioned requests. This proves the visible failure under that cutoff. It does not establish why a usable sheet was absent or that a fully downloaded picture was lost. No changes to these five features.

## Conecta

**A separate game defect appeared in a fresh journey.** At 6/12 the adult chose the wrong picture for escucha. After correction the speaker and word row vanished while the board still required the same connection. The glowing tile remained playable, so this was a real loss of guidance rather than an unwinnable board. [Journey screen](../scripts/inspect/family/evidence/step/before/wire-journey.jpg).

To reproduce, run `node scripts/inspect/family/wire-retry.cjs <folder> 1`. Choose an incorrect picture on the first spoken request, wait for the correction and the short circuit to finish and try to replay the request. The speaker was absent on all three sizes before the repair. [Before](../scripts/inspect/family/evidence/step/before/wire.jpg) · [After](../scripts/inspect/family/evidence/step/after/wire.jpg).

The engine clears a submitted prompt at [engine.ts lines 666–670](../src/quest/engine.ts#L666). [Conecta now restores the outstanding request](../src/quest/games/brain.ts#L899) when the short circuit ends, without a new round, a second automatic announcement or free credit. Build `83a99c5896` passed the type check and both 80-case Conecta commands. [Normal-speed repetitions](../scripts/inspect/family/evidence/step/wire.jsonl) cover all three phone sizes at levels 1, 5 and 10. All nine showed the same word, replayed its clip on demand, charged one heart and advanced only on the subsequent correct hold.

**The old script was also following a stale word.** In [brain.ts lines 541–554](../src/quest/games/brain.ts#L541) one round sets up a board. [Lines 743–755](../src/quest/games/brain.ts#L743) advance the request within that board. The old phone reader used the round's first target throughout. In a fresh, normal-speed WebKit replay the first word was derecha. At 1/12 the screen and voice had already moved to izquierda. Eight of the twelve choices differed from that first-target field. The revised script used the current cue and a held picture and won 12/12. [Changed prompt](../scripts/inspect/family/evidence/step/conecta-prompt.jpg).

I opened each level directly and chose the moves myself on the 360×640 Chromium touch bench, at normal speed, from the picture positions and prompt. No auto-player for these ten wins. A hold connects the cable. Level 2 took two wrong selections and still finished with one heart. Those wins alone did not expose the missing speaker after a mistake.

| Level | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 |
|---|---|---|---|---|---|---|---|---|---|---|
| Correct / required |12/12|12/12|16/16|16/16|16/16|16/16|20/20|20/20|20/20|20/20|
| Hearts left |3|1|3|3|3|3|3|3|3|3|

[Last board](../scripts/inspect/family/evidence/step/conecta-10.jpg) · [Win](../scripts/inspect/family/evidence/step/conecta-win.jpg). Reproduce with `node scripts/inspect/family/desk.cjs <output> 6`, entering `g 1` through `g 10` and touch coordinates, or `node scripts/inspect/family/connect-check.cjs <output> adult 1` for the independent reader test.

## Armor

Before the Cross, both the main page and a locked piece now show the immediate step chosen by the same function the map uses. The picture points from the stop to the road or game. Tapping returns to the map. No new text, art, voice, price, requirement or shortcut. [Before](../scripts/inspect/family/evidence/step/before/6-p.jpg) · [After](../scripts/inspect/family/evidence/step/after/6-p.jpg) · [Belt before](../scripts/inspect/family/evidence/step/before/6-l-belt.jpg) · [Belt after](../scripts/inspect/family/evidence/step/after/6-l-belt.jpg).

`armory.cjs` tested the first locked state on all three sizes both ways and checked all six slots in each. The next picture was on screen, the return worked and the coin, gear, route and stage snapshot stayed identical. This fixture covers the road branch. During real navigation from zero, the six-year-old saw the [plane and three lamps](../scripts/inspect/family/evidence/step/after/armor-game.jpg) and later the [next road](../scripts/inspect/family/evidence/step/after/armor-road.jpg) on 640×360 Chromium. Type check passed. Armor has no contract game ID. The separate Conecta checks passed 80/80 in each requested orientation.


## Rotation and input

**Repaired in `e1340de57`, build `af30f4ec87`.** Start Ahorcado 2 sideways and rotate upright after the board appears. The right end of the score row moved before Help and Power. Power stayed at x=608 on a 360 px display and x=635 on a 375 px display. The last off-screen sample was 98–141 ms after the turn. It happened in all three normal-speed Chromium attempts and all three WebKit attempts. [Before](../scripts/inspect/family/evidence/step/before/turn.jpg) · [After](../scripts/inspect/family/evidence/step/after/turn.jpg) · [Frame counts and positions](../scripts/inspect/family/evidence/step/turn.csv).

[The shared dock](../src/quest/games/dock.ts#L10) previously polled every 200 ms. It now watches the viewport and the actual row and reconnects when a prompt is replaced. After the change, all six repeats had both buttons in their settled positions from the third measured frame. The type check and the two Ahorcado commands passed, 70 cases each.

The control pass sent real browser input to the center of each enabled direction, action and power button, including controls identified only by an icon. The capture listener compared the target of each trusted press to the intended control. It also checked screen bounds. Both directions of the phone were exercised at all 550 levels per device. Vuelo has no matching pad or power button in this pass. Its flight input is on [the canvas](../src/quest/games/glide.ts#L602) and was exercised separately in the direct runs. This test measures delivery, not whether every possible action is useful at every instant.

| Device | Levels with control warnings before | After | Presses in the repaired run |
|---|---:|---:|---:|
| A | 62 | 0 | 3,928 |
| B | 98 | 0 | 3,940 |
| C | 63 | 0 | 3,875 |

All 252 original control warnings across 223 device-level combinations involved Power. Eleven games were affected. They were Ahorcado, Adivina, Deletrea, Crucigrama, Parejas, Conecta, Bandejas, Frases, Honda, Ladrillos and Flipper. [Full comparison](../scripts/inspect/family/evidence/step/pads.csv).

**Still uncertain.** One immediate [rotation capture](../scripts/inspect/family/evidence/step/after/transient.jpg) on the final build showed a black playfield under the corrected HUD. This occurred in two of the three original Chromium captures and one of the three repaired captures. All had artwork after 700 ms. This is a screenshot taken during the turn, not proof of a persistent black screen. Check [QuestApp.tsx line 545](../src/quest/QuestApp.tsx#L545) and [engine.ts lines 287–292](../src/quest/engine.ts#L287), where changing the canvas dimensions clears its pixels before repaint. These files are outside my scope.

## Contracts and wrong answers

The armor, dock, Conecta and Frases builds each ran the unmodified full game contract suite with `LEVELS=1-10`, `VIEW=p` and `VIEW=l`. Each build passed **4,291 upright and 4,291 sideways**, with a successful correct-play case for every level. The [case counts by build, orientation and level](../scripts/inspect/family/evidence/step/contracts.csv) come from the original output. I compared the case identifiers including the pack, floor, route, lane and socket flags. The same cases ran in all eight passes. No blind win needed the suite’s lucky-win recheck. A separate forced-wrong run on each age and each of the 544 previously unreached levels ended in **2,720 losses, zero wins, zero progress**. This includes nine games whose special inputs can bypass the generic mistake picker. The tests show what these strategies do. They cannot exclude every lucky guess or prove a person learned Spanish.

Two long WebKit forced-miss sessions threw InvalidStateError at the transition into Crucigrama 7 and Bandejas 1. The interrupted cases finished on resumption. Opening each in a fresh context at normal speed three times with the wrong-answer driver produced three mistakes, three penalties, zero progress and an ordinary loss each time. **Not proven as game faults.** [Six timed outcomes](../scripts/inspect/family/evidence/step/realtime.jsonl) · [Crucigrama](../scripts/inspect/family/evidence/step/8-crucigrama-7-D-1.jpg) · [Bandejas](../scripts/inspect/family/evidence/step/5-bandejas-1-D-1.jpg).

## Previously unreached levels

The direct sweep covered the ten levels of 55 games minus the six previously reached level ones in Aviones, Piedras, Simón, Frases, Ahorcado and Conecta. That gives **544 per age**, 2,720 completed runs. It used the new merge build before the dock repair. The four sets of contracts and the control comparison above cover the subsequent changes. The fresh journeys below use the repaired build.

| Age | Levels | Wins | Losses | Mistakes in scored runs | Interruption taps | Forced-wrong losses |
|---|---:|---:|---:|---:|---:|---:|
| 5 | 544 | 238 | 306 | 1,232 | 6,156 | 544 |
| 6 | 544 | 178 | 366 | 1,323 | 10,050 | 544 |
| 8 | 544 | 516 | 28 | 463 | 5,804 | 544 |
| 14 | 544 | 329 | 215 | 1,041 | 5,927 | 544 |
| Adult | 544 | 535 | 9 | 274 | 5,807 | 544 |

[Every age and level](../scripts/inspect/family/evidence/step/grid.csv) · [Original alerts and repeat counts](../scripts/inspect/family/evidence/step/alerts.json)

The opening part of each case used browser touches, rotated the viewport, closed the actual page and opened the same origin again. I recorded 33,744 presses including repeated taps and off-target attempts when a visible option was available. The scored part used the contract's direct learned bank, muted, with accelerated game frames, simulated movement slips and wrong choices. The age-specific base error probabilities were 34%, 41%, 11%, 26% and 7%. Game-specific drivers do not all use the same choice function. These are stress results, not estimates of children's ability. A re-launch starts the level explicitly. This does not prove automatic mid-level restoration or a finger-only playthrough of every level. The forced-miss counters came from separate attempts in the opposite orientation with 8,043 actual recorded mistakes.

**18 initial alerts in WebKit.** Two page load timeouts on Aventura 1 and sixteen cases with asset load errors around a quick close. Each device-level pair got three repeats with the same orientation, real clock interruption and reopen, followed by a separate simulated scored run. All 54 repeats finished without those errors. For the two aborted plays the table uses the first completed repeat. The alerts remain in the evidence. No game fault was proven by those errors.

### Reproducing the direct sweep

Run from the repo root with Playwright available, a fresh static build and `QUEST_URL` set to the server. Keep this isolated from the journey profiles. These are the commands for one age. Repeat with 5, 6, 8, 14 and adult. The first command can resume after a browser stop.

```sh
f=scripts/inspect/family
out=/tmp/palabra-family-check
age=8
node "$f/levels.cjs" "$out/grid" "$age"
node "$f/mistakes.cjs" "$out/miss" "$age"
for n in 1 2 3; do
  RECHECK="$out/grid" node "$f/levels.cjs" "$out/retry$n" "$age"
done
```

`turn.cjs <dir> 6` and `turn.cjs <dir> 8` run the six timed rotations. `pads.cjs <dir> A` runs the control sweep, also run it with B and C. `check-grid.cjs <out>` compares the results. It expects directories pads and pads-fixed, and full contract stdout files all-p, all-l, final-p, final-l, wfinal-p, wfinal-l, release-p and release-l with matching .status files for process exit codes. These pairs are the armor, dock, Conecta and Frases builds in that order.

## Frases, found during the screenshot review

On the five-year-old’s November visit, [two wagons](../scripts/inspect/family/evidence/step/before/train-journey.jpg) said the same thing. In level 1, listen to the water sentence, tap the first wagon **Yo**, then tap the capitalized **Tengo**. The lower-case **tengo** is pronounced identically. [Both options](../scripts/inspect/family/evidence/step/before/train.jpg) were legal touch targets but the capital letter [cost a heart](../scripts/inspect/family/evidence/step/before/train-penalty.jpg).

[Normal-speed reproduction](../scripts/inspect/family/train-cue.cjs) uses the actual sentence plus four existing recorded alternatives starting with the same word. The first probe with a new test ID registered one wrong answer but kept three hearts under the free-first-miss rule. For the three repeat trials I used five learned slots from the direct contract bank with those phrases. These fixtures are isolated from family saves. Each first deal produced the target. All three lost one heart and advanced zero on the capitalized wagon. [Before log](../scripts/inspect/family/evidence/step/before/train.jsonl).

[The wagon picker](../src/quest/games/train.ts#L135) compared raw strings. It now skips distractors differing only by punctuation, Unicode composition or case, then tries another word in the engine options. It keeps accents, original spoken and printed forms, and repeated required syllables. No change to scoring. [After](../scripts/inspect/family/evidence/step/after/train.jpg) the only matching wagon completed that step, and finishing the sentence gave one point with all three hearts in [3/3 repeats](../scripts/inspect/family/evidence/step/after/train.jsonl). Build `ff2f624934` passed the type check and both Frases commands for levels 1–10, 70/70 each. To repeat, run `node scripts/inspect/family/train-cue.cjs /tmp/train-fixed` with the server in `QUEST_URL`. Set `BEFORE=1` only against the previous game build.

## Five starts from zero

**All five passed the first path. None reached the City.** The twelve-month run used the repaired Conecta build `83a99c5896` and the family driver at `9c826f4bd`. It exposed the Frases defect above. It is separate from the shorter retests. I reviewed all 60 player-month strips, including 297 sampled frames in total, and inspected the suspect frames at phone size.

[Visit log and game high points](../scripts/inspect/family/evidence/step/journeys.json). Visits ran from December 2, 2027 through November 30, 2028. The calendars, timers and roughly 21 fps phone simulation are accelerated. The clip detector observes the browser's actual media playing event, not elapsed simulated time. Players used the map button, lit road controls, held directions, jumps, speaker replays and picture taps. The test can read cue metadata, rendered sprite positions, labels and word-to-picture associations. It does not recognize sounds or pictures the way a child does. The five-year-old driver skips word-reading strategies. No player used a seeded save, direct game launch, route jump or solve during these journeys.

| Player | Visits | Simulated minutes | Paths cleared | Saved right / wrong | Coins | Last activity |
|---|---:|---:|---:|---:|---:|---|
| 5 on A |16|65|2|236 / 33|396|Frases, 0/8 |
| 6 on B |16|102|2|277 / 33|483|Path 3 |
| 8 on C |24|166|2|629 / 18|552|Path 3 |
| 14 on B |16|73|2|268 / 20|487|Path 3 |
| Adult on A |16|94|3|369 / 11|611|Laberinto, best 7/8 after Conecta 12/12 |

These are saved practice totals. They include repeated words and are not counts of distinct words learned. The initial error probabilities were 34%, 41%, 11%, 26% and 7% respectively. They fall with repeated exposure. Visits included 12,829 holds of lit controls. All five played in both orientations. The six-year-old also turned the phone during play 422 times. The log recorded no page exception in 88 visits.

**Shared storage.** [A](../scripts/inspect/family/evidence/step/share-A.json) had 56 player selections, 52 close checks and four Back exits. [B](../scripts/inspect/family/evidence/step/share-B.json) had 55 selections, 51 close checks and four Back exits. Each switched profiles 31 times. There were zero unexpected inactive-profile changes, zero wrong selections and zero identical nonempty word ledgers. No one owned armor yet. These runs cannot show whether purchased gear stays separate. Load medians over the first and last five opens rose from 1,421 to 1,542 ms for age five, 1,006 to 1,135 for six, 527 to 624 for eight, 943 to 1,069 for fourteen and 1,465 to 1,603 for the adult. These include startup and picker work on a busy machine. Save growth as the cause is unproven.

### Separating missed cues from game faults

- **Frases.** The year includes 3,399 in-play picture tap decisions with a matching playback cue. I excluded 136 more taps from that count, all by age five in Frases. The driver was following the [sample above the playable wagons](../scripts/inspect/family/evidence/step/train.jpg) without confirming the current sentence. The strict cue check on this historical log stays red. The test now waits for the actual sentence and looks below the train, including a yellow hint when available. A separate fresh solo run of 13 short visits got to path 2 without reaching the train. On the final game build, [train-hint.cjs](../scripts/inspect/family/train-hint.cjs) followed the visible ring through one whole three-wagon sentence on the five-year-old’s screen [upright](../scripts/inspect/family/evidence/step/after/ring-p.jpg) and [sideways](../scripts/inspect/family/evidence/step/after/ring-l.jpg). Both scored one with zero errors. This does not prove a nonreader can finish eight sentences without hints.
- **Path 3.** Ages six and fourteen repeatedly reached their visit limits or left. Neither triggered a no-change alert. All 15 of the eight-year-old’s alerts were on [the salt shaker](../scripts/inspect/family/evidence/step/salt.jpg). The driver looked for the command to leave. It now prefers the exact picture on screen before trying a related verb. [salt.cjs](../scripts/inspect/family/salt.cjs) matched salt on all 15 saved boards when rereading their positions. A separate eight-visit run did not draw that combination. This was not a live replay of those 15 taps. The adult also met [a text-only choice](../scripts/inspect/family/evidence/step/print.jpg) three times. I added reading of visible road tiles for the reading ages. I have no proof of a blocked road.
- **Laberinto.** The first adult driver repeatedly used directions after collecting both gems. It missed the [yellow exit arrow](../scripts/inspect/family/evidence/step/maze.jpg). A separate new adult on the same build tapped the visible arrow, reached 8/8 and entered [Empuja](../scripts/inspect/family/evidence/step/crates.jpg). Its best there was 2/8. The script can match a spoken cue and still fail to plan a sequence of crate pushes. No broken crate control was established. The solo result is separate from the shared adult's score.

### Fresh openings after the last game repair

I restarted all five again from zero on `ff2f624934` for [two visits each](../scripts/inspect/family/evidence/step/openings.json), separate from the twelve-month totals. A and B shared devices again. Across ten visits all five used both orientations, 2,348 holds followed lit controls and all 473 logged picture decisions had a matching playback cue. No stall or page error was logged. The adult reached Frases 8/8 and cleared three paths. Ages five, six and eight cleared the first path.

**One short-run check remains red.** The teen left after 52 seconds, then spent 185 seconds on the second visit. The shared profile had four right and one wrong and had not cleared path 1. The opening checker requires a path clear for every player. I kept that failure. A separate fresh teen with one 360-second visit (`READER=1 MAX_VISITS=1 node scripts/inspect/family/year.cjs 14 <new-folder>`) cleared it and reached Aviones with 15 right, one wrong and 49 of 49 picture decisions linked to playback. This shows a way through. It does not prove the path fits a short visit.

### Repeat the journeys

Use a fresh output directory and set `QUEST_URL` to the local static server. To reproduce the original year use the driver at `9c826f4bd`. The current driver includes the fixes found during review. Run the reporting commands with the current scripts. The short final-build check uses its own directory, `MAX_VISITS=4` on A and B, `MAX_VISITS=2` on C and `--opening` after the directory in the journey report command.

```sh
f=scripts/inspect/family
out=/tmp/palabra-new-family
for phone in 8 A B; do
  READER=1 node "$f/year.cjs" "$phone" "$out"
done
node "$f/sheets.cjs" "$out" 5 6 8 14 adult
node "$f/family-stats.cjs" "$out"
node "$f/journey-report.cjs" "$out"
```

## Historical record only

The results below predate this merge. The retest above supersedes them.

<details><summary>Earlier family report and original reproduction steps</summary>

# A family on three phones

**Four confirmed current failures. None of the five simulated players reached the Celestial City.** The farthest got through path 3. These runs measure what the touch scripts reached. They cannot establish that a person would be blocked there. [Measurements and normal-speed trials](../scripts/inspect/family/evidence/results.json).

The independent journeys started on `01af6d6ba`, static build `599f6c1e99`. Once profiles arrived I merged `origin/path-link` at `c7ee29290` into `codex-family` as `ab38eee2e` and built `c05c8185b1` separately. Results below distinguish the two. Only tests, evidence and this report are mine. No game repairs.

## Confirmed failures on the build with profiles

Each row in the sheet reads from left to right. Each case was repeated at normal speed with a real browser clock in three new, disposable contexts. The tests fill only unrelated keys in localStorage on the test origin. They never write a hero, a result or a word. These are origin quota tests. They do not establish what happens when an iPhone's entire disk is full.

![Before, action and return for four normal-time failures](../scripts/inspect/family/evidence/pressure.jpg)

1. **The first session silently vanishes.** Row 1, `prove.cjs full`, 3/3. Before a first visit fill this origin to quota (5,242,408 test characters). Start the girl, complete right, left, jump and open, then reload on *gira*. The character chooser returns. No saved hero, controls flag or mastery record survived. The reserve never fit. `src/quest/keep.ts:37–42` returns false after fallback writes fail. `src/quest/store.ts:71,494–495` discards the result. Existing full-year save loss is unproven.
2. **Parents are told nothing when a new PIN fails to save.** Row 2, `prove.cjs full-pin`, 3/3. Complete the opening controls, exit the lesson, tap Ajustes → Padres, answer the multiplication and enter three digits. Fill storage, enter the fourth digit and observe the weekly report. Close, reopen and return to Padres. The initial arithmetic setup appears again. No phone PIN survived. `src/quest/players.ts:16,65` discards a failed write and `src/quest/EngageUI.tsx:393` immediately opens the parent panel. The arithmetic check still protects it.
3. **A second child can get a dead button.** Row 3, `prove.cjs full-sign`, 3/3. From the first player's map tap Ajustes → ¿Quién juega? → +. Fill storage with the animal choices open (5,174,664–5,174,688 characters). Tap the cat. After 2.4 seconds the same grid remains, without an error. Reload and only the original hero is available. `src/quest/players.ts:50–53` returns zero on the failed sign write and `src/quest/WhoPlays.tsx:55` has no response for zero.
4. **An offline nonreader loses the picture.** [All three phones](../scripts/inspect/family/evidence/network.jpg), 3/3. Row 4, `network.cjs`. Delay art responses by 1.75 seconds. Complete the controls, leave on the next word, close, cut the connection on the server and reopen. Follow the arrow to resume. The game opened on all three phones. An uncached house became the word *casa* twice plus *house* ([detail from the baseline](../scripts/inspect/family/evidence/house.jpg)). The worker caches only fetched art (`scripts/pwa/sw.js:18–19,36–37`). After failed retries `src/quest/pictos.ts:94–103` rejects the cell and `src/quest/Meet.tsx:388,404,409` uses the word for both image and caption.

## What changed during the test

![A real reward survived reopening before an old tab wrote on the initial build](../scripts/inspect/family/evidence/old-tab.jpg)

**Baseline data loss, 3/3.** In `earned.cjs` leave the lesson after the controls, open another copy of the map and leave it idle. In the first tab finish path 1, double-tap the chest, close and reopen. Accept the pending reward and close. In the original idle tab change Ajustes → Voz lenta, close and open the game again. Top to bottom, Android lost 74 coins, SE lost 76 and Pro Max lost 74. Each lost one star and returned from stop 1 to 0. Android also lost seven recorded correct answers and the chest counter. The initial control reopen kept the win. At `01af6d6ba`, `src/quest/store.ts:483–494` wrote the stale save wholesale. `src/quest/store.ts:79–90` and `src/quest/engage/state.ts:74–90,96–97` could flush stale word and reward caches on page hide. A valid older save did not trigger corruption recovery.

**Retest with the new guard, 3/3 wins preserved.** Repeat the same steps. The old tab reloads before a settings change. Reopen settings, change voice speed and close it. The final map kept 74, 74 and 76 coins respectively, one star, one chest and the recorded answers. Double-tapping the chest never created a second reward in these trials.

![Same steps on the merged build](../scripts/inspect/family/evidence/current-tab.jpg)

![The new build kept the PIN and both sound switches](../scripts/inspect/family/evidence/kept.jpg)

**Two earlier failures no longer reproduced, 3/3 controls each.** [Baseline pictures](../scripts/inspect/family/evidence/normal.jpg), rows 2–3. With two map tabs, set a PIN in the first, close it before navigating away from the older tab, then reopen Padres. The old build asked for a new PIN (old `EngageUI.tsx:388` and engagement flush above). Reverse close order kept it. The merged version asked for the saved PIN. Also switch off effects in one tab, turn off music in the other, close the first and reload the second. Originally effects came back (`QuestApp.tsx:1022–1029`, cached save above). Both stayed off after the merge. The builder moved the PIN to phone storage and added a stale-tab guard in `src/quest/keep.ts:154–158`.

**Not proven.** A second character screen replacing completed controls in three attempts. Normal reload preserved controls three times. Playwright offline navigation failed internally in two WebKit runs, but disconnecting the actual server allowed all three to resume. No confirmed offline startup failure.

## Shared phone controls

**Separate heroes on both phones at normal speed.** Complete the two-tab win above. In Settings add the cat, choose the boy and play his four opening controls. Open the lion in another tab, switch to the boy's tab and toggle effects, then close both and reopen the cat. Each phone kept exactly 74 coins, one star and path 1 for the girl and zero coins, zero stars and the start for the boy. All four comparisons per phone matched the saved word records, hero, coins, route, stars, stops and gear. The word records were different between children. No one had earned armor. The pictures show the boy, the returning girl and the boy again.

![Android and Pro Max profile changes](../scripts/inspect/family/evidence/transfer.jpg)

**Not proven.** Whether two stale player pickers can create identical animal signs. After correcting the test's duplicated control selector, two runs timed out at character creation and one during navigation to the picker. No duplicate sign was observed. The test stops after the three attempts.

## Five independent years

These are scripted play observations. The visit counts are samples spanning 365 calendar dates from 2 December 2027 through 30 November 2028, America/Chicago, with no activity on unscheduled days. The five annual runs on the initial build covered 158 visits and 261 page loads. Each player's sheet has one row per month. I reviewed all 60 rows. The position-only challenge was separate, so no child inherited those attempts.

| Player and pictures | Visits / play minutes | Last cleared path / 40 | Games entered | Loss screens | Coins / stars / chests | Word records / learned | Load ms first → last |
|---|---:|---:|---|---:|---:|---:|---:|
| [5, A](../scripts/inspect/family/evidence/months-5.jpg) | 24 / 96 | 1 | Aviones, Piedras | 10 | 402 / 5 / 6 | 10 / 0 | 524 → 1,035 |
| [6, B](../scripts/inspect/family/evidence/months-6.jpg) | 24 / 88 | 0 | none | 8 | 246 / 0 / 3 | 11 / 0 | 419 → 433 |
| [8, C](../scripts/inspect/family/evidence/months-8.jpg) | 24 / 93 | 2 | Aviones, Piedras, Simón, Frases | 0 | 499 / 11 / 8 | 23 / 9 | 531 → 639 |
| [14, B](../scripts/inspect/family/evidence/months-14.jpg) | 24 / 68 | 0 | none | 5 | 244 / 0 / 3 | 10 / 0 | 409 → 424 |
| [Adult, A](../scripts/inspect/family/evidence/months-adult.jpg) | 62 / 222 | 2 | Aviones, Piedras, Simón, Frases | 35 | 868 / 9 / 23 | 18 / 9 | 558 → 427 |

## Follow-up on the merged build

Both shared phones started fresh. Each pair alternated across 16 dates per player over the same 365-day window. Age 8 played a separate second year with reading enabled. These are separate histories. Do not add their rewards to the first table.

| Player | Visits / minutes | Last path cleared | Coins / stars | Word records / learned | Load ms first → last | Furthest play |
|---|---:|---:|---:|---:|---:|---|
| 5, A | 16 / 63 | 1 | 352 / 8 | 9 / 0 | 1,426 → 1,444 | Aviones, Piedras and Simón at the first stop |
| 6, B | 16 / 59 | 0 | 174 / 0 | 11 / 0 | 1,103 → 963 | Path 1 |
| 8, C | 24 / 168 | 2 | 579 / 17 | 16 / 3 | 619 → 372 | Path 3, task index 20 of 25, one observed loss |
| 14, B | 16 / 43 | 0 | 141 / 0 | 10 / 0 | 1,011 → 961 | Path 1 |
| Adult, A | 16 / 114 | 3 | 567 / 18 | 27 / 12 | 1,748 → 1,754 | Conecta at stop 3 |

**Isolation.** Phone A logged 51 selections, 47 closes and 4 navigations out with Back. B logged 47 selections, 43 closes and 4 navigations out. Each had 31 changes between people. No observed change in the inactive player's coins, stars, word ledger, stops, hero, rewards or equipment. The test checked the full saved mastery data by digest and the sibling's fields before and after play, including after page close. A Back exit has a new load instead of a close, so the comparison spans the two snapshots around navigation. I checked the active player's change separately. A daily award for the selected player did not belong to the sibling. Shared launch timings include waiting for the picker and selection. Compare within a row only.

**Armor and purchases remain unverified.** Every equipment inventory stayed empty. The forge requires stage 1 (the Cross, stop 13) and chest armor checks that stage too (`src/quest/armor.ts:97`, `src/quest/Armory.tsx:33`, `src/quest/QuestApp.tsx:551–554`). The test could not verify a real purchase interrupted mid-write or a worn item's isolation. I did not insert gear or unlock stops.

**Coverage.** The union includes paths 1–3 and level 1 of Aviones, Piedras, Simón, Frases, Ahorcado and Conecta. All except Conecta recorded positive stars in at least one profile. The reading strategy beat the train and Ahorcado on both A and C. On C, seven-minute sessions ended before the script completed the third road. The shared adult repeatedly stopped making progress in Conecta. No evidence makes this an app lock.

- **37/40 paths unseen**, paths 4–40.
- **544/550 game-level pairs unseen**, levels 2–10 of those six games plus every level of the following 49 IDs from `src/quest/games/index.ts`.
- ladrillos, calle, serpiente, empuja, laberinto, parejas, deletrea, bandejas, escalada, carriles, invasores, honda, aventura, comecocos, vuelo, carrera, escuadron, meteoros, neon, bloques, columnas, pildoras, gemas, burbujas, barriles, tuberias, comando, rayo, campanas, modulo, capsulas, defensor, tunel, ciempies, justa, piramide, excava, hamburguesa, pompas, arcoiris, nieve, selva, zona, misiles, bombas, buscaminas, adivina, crucigrama, flipper.

**Calendar and retry controls.** Each initial calendar crossed New Year in recap and visited both Chicago daylight-saving boundaries. A separate merged-build clock test moved to 23:59:58 while Aviones was open. At 00:00:01 it was still in Aviones with three hearts, 75 coins and the same route. The initial eight-year-old, adult and five-visit reader logs had two, one and two stalls respectively where the requested picture was absent from recap. The merged builder changed the last-word refill in `src/quest/Meet.tsx:542–547`. Zero such stalls in the shared or second SE runs. A current defect is **not proven**. No new game code was written to work around these results.

## Interpretation by player

- **5** used picture associations, long presses and combinations of movement buttons, with seven early walkaways. The first road took until the 21st visit, 14 October. The child finally earned five stars but had no words meeting the spaced-learning threshold. That long wait for a new activity is the biggest risk here.
- **6** turned the screen 360 times and tried ten consecutive taps on the same control 200 times. Path 1 reached task index 16 out of 25 tasks. The armor page kept offering a goal far beyond this child's progress. There were seven forced closes after pressing forge. None was a completed purchase.
- **8** sometimes steered the wrong way deliberately, resumed after eight game interruptions and hit the same train many times. The initial picture-based script never assembled the first sentence. Its zero loss screens understate frustration because it repeatedly left stalled attempts. A second year with a reading strategy is reported separately.
- **14** used skips and effects-off, made decisions without the voice at road gates and returned after the 21-day January gap. The best task index was 11. The same gift, recap and first road dominate the sheet. Effects-off alone does not establish a fully muted phone.
- **Adult** made 62 evening visits with a 15-minute ceiling. Only one lasted the full 15 minutes in the original script. It ended 61 after repeated lack of progress. It failed on the same written train as the eight-year-old. The reading control used actual clip starts plus visible wagon fragments and letter buttons. In five visits and 63 minutes it cleared three roads and reached Conecta. This disproves a hard lock at Frases. Matching Conecta's two sides is beyond this script's single-picture strategy.

**Persistence and timing.** Across 236 close-to-load comparisons, zero decreases in the tracked route, star, gear, word-count, answer, win or chest fields and no negative coin changes. Each independent calendar registered one extra visit when set back from leap day. The 24-date profiles logged 25 game days and the adult logged 63 on 62 dates. Each showed a +10 balance change between the snapshot before closing and the one after the rollback reload. Writes can lag a screen, so this observation alone cannot establish a second award. A real-time duplication bug is **not proven**. See the equality test in `src/quest/engage/daily.ts:69–72`. No permanent lock was demonstrated.

Timings use host elapsed milliseconds, median of the first and last five page loads through availability of the read-only game monitor. The five-year-old's sample nearly doubled. The adult sample improved. Different machine load, caching and only 70,854–89,659 stored characters per final independent profile, including reserve, prevent attributing either to save growth. These are modest saves. Large late-game saves, hardware frame rate and physical phone speed remain unverified.

**Guessing.** Five fresh real-time, position-only runs with no word matching entered path 1. In age order 5, 6, 8, 14, adult they finished with 3, 0, 1, 6 and 1 coins. All five had zero stars, zero learned words and zero roads completed. In three more Android attempts, pressing up to five targets at the same time and turning the screen during a hold produced 1,091 contact groups and 122 rotations. None made it past practice in 310 seconds or earned a coin. A small coin balance is possible without progress. This sample cannot rule out every guessing strategy.

**What the numbers mean.** The counters for words count stored records and the criteria in `src/quest/srs.ts:140–148`. A record may contain only an introduction or a miss. Loss screens are distinct entries into a result with ¡Casi!, a lower bound. Stars are per saved ID, not per visit. Games are counted once per ID and level regardless of how many stops used them. The simulator observes visible controls, painted objects, clip starts and the presented prompt. It uses read-only game metadata to associate the prompt with its picture and identify the active task. The simulated error probabilities per changed prompt were 34%, 41%, 11%, 46% and 7% respectively. These are approximate player policies, not measured child learning. Recognition is optimistic, especially for the youngest. The teen could still match pictures outside the road gates. Only the position-only challenge completely ignored the target.

**Hardware and interruptions.** No iOS Simulator was available. A used WebKit at 430 × 932, C WebKit at 375 × 667 and B Chromium at 360 × 640, plus their landscape equivalents. Touchscreen taps interacted with the page. Chromium used native multiple contact points. WebKit holds used a pointer down plus touchscreen taps because the automation interface only exposes single taps. No hardware palm rejection, real calls or OS power cut was tested. All 32 simulated call-tab openings left the headless document visible. A separate Chromium freeze and resume during real play kept task 2. The calendars also exercised 20 Back navigations, 26 temporary disconnects, 27 recap interruptions or lesson exits across the adult and child profiles where logged, and multiple game, win and chest closures. Double taps sampled reachable controls. They did not exhaust all controls.

The accelerated calendars advanced browser time, with animation callbacks scheduled every 48 ms. Audio follows wall time. Only the independent normal-time cases above count as confirmed defects. No automation calls a game action, modifies a save, solves a stage or unlocks travel. Each attempt uses a browser profile created from scratch. This cannot estimate how long a real child would take.

## Repeat

Serve each static build on its own localhost port. Set QUEST_URL to its root URL with trailing slash. From the matching repo root with Playwright installed, use a fresh evidence directory per run. The network case serves its own copy of dist-quest, optionally selected with BUILD. Review the recorded states, including unsuccessful attempts, rather than just process exit codes.

```sh
f=scripts/inspect/family
node "$f/prove.cjs" /tmp/proofs full full-pin full-sign shutdown settings
node "$f/network.cjs" /tmp/proofs
node "$f/earned.cjs" /tmp/proofs
node "$f/sheets.cjs" /tmp/proofs pressure kept earned net
TRANSFER=1 node "$f/earned.cjs" /tmp/transfer
node "$f/sheets.cjs" /tmp/transfer transfer
node "$f/twins.cjs" /tmp/proofs
node "$f/palm.cjs" /tmp/proofs
```

Use ordinary builds with `bun install` and `ALLOW_MISSING_VOICE=1 bash scripts/build-static.sh`. Point QUEST_URL at the baseline for independent runs and the five-visit control. Point it at the merged build for the other follow-ups. Each script creates its own browser context. Run sequentially or on otherwise idle phones for timing comparisons.

```sh
d=/tmp/family
f=scripts/inspect/family
# Baseline
for a in 5 6 14; do node "$f/year.cjs" "$a" "$d/year"; done
for a in 8 adult; do node "$f/year.cjs" "$a" "$d/year2"; done
READER=1 MAX_VISITS=5 node "$f/year.cjs" adult "$d/readers"
node "$f/blind.cjs" "$d/proofs" > "$d/blind.log"
node "$f/earned.cjs" "$d/proofs" > "$d/earned.log"
node "$f/stats.cjs" "$d/year" 5 6 14
node "$f/stats.cjs" "$d/year2" 8 adult
node "$f/stats.cjs" "$d/readers" adult
node "$f/sheets.cjs" "$d/year" 5 6 14
node "$f/sheets.cjs" "$d/year2" 8 adult
# Switch QUEST_URL to the build with profiles
for a in A B; do READER=1 node "$f/year.cjs" "$a" "$d/shared"; done
READER=1 node "$f/year.cjs" 8 "$d/reading"
READER=1 MIDNIGHT=1 MAX_VISITS=1 node "$f/year.cjs" adult "$d/midnight"
node "$f/stats.cjs" "$d/reading" 8
node "$f/family-stats.cjs" "$d/shared"
node "$f/prove.cjs" "$d/newproofs" shutdown settings full > "$d/newproof.log"
node "$f/prove.cjs" "$d/newproofs" full-pin full-sign > "$d/quota.log"
node "$f/network.cjs" "$d/newproofs" > "$d/newnet.log"
node "$f/earned.cjs" "$d/newproofs" > "$d/newearned.log"
TRANSFER=1 node "$f/earned.cjs" "$d/transfer" > "$d/transfer.log"
node "$f/palm.cjs" "$d/newproofs" > "$d/palm.log"
node "$f/results.cjs" "$d" "$d/results.json"
```

Game randomness and network timing change the specific words and rewards. Keep the raw failed attempts. A normal-speed failure needs a separate clean context, the actual screen and a source location. Treat a timeout in the driver as inconclusive. The complete evidence export requires all dates and both shared-phone checks.

</details>
