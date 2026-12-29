# Palabra · 4B independent investigation

Started 2026-12-29 04:51 UTC. Frozen source for every observation and line reference is `cb5114313fc8811db2dae185b7e0b58c53b890fd` on path-link. No production edits. Linux, disposable Playwright Chromium 161 and WebKit 27.2 touch contexts. No physical phone or Safari. Browser entry verifies the JS response bytes against dist-quest on loopback port 8215. PWA shell 0a48c7ab50. Evidence paths below are relative to [test-evidence-4b](test-evidence-4b/). Scripts run from root in [scripts/inspect/test-4b](../scripts/inspect/test-4b/).

Final review at 05:40 UTC, about 49 minutes after start. This was a shorter investigation than the 6–9 hour target. I prioritized reproducible loss, assistance and transaction defects, used automated screenings and ended after the two targeted input follow-ups and focused confirmations. The remaining scope is explicit below.

## Executive summary

**A stale bakery tab erased a completed level under storage pressure.** The game still reported the result screen even when the player had lost the coins, stars, win and stop credit behind it. Investigate this first. Then address two ways that learning credit can go wrong. A missed answer can produce a golden word and more league points than a correct answer. Following a single hint can also add two saved correct answers. With enough hints, a player can earn a perfect Bandejas win without using the words. The tests establish specific routes to false credit. They cannot measure what a child retained.

There are nine confirmed findings, including five other problems with rewards, transactions and identity, plus a skipped exam breakdown. None establish a transfer of existing children's progress. This is targeted evidence on the frozen build. It does not certify all levels or devices. See the [coverage table](#coverage-by-investigation), [compact results](test-evidence-4b/results.json) and [replay commands](../scripts/inspect/test-4b/README.md). All finding IDs inherit the commit and environment above. Each cited script is under scripts/inspect/test-4b.

## Scope and test validation

The [working assignment](../scripts/inspect/test-4b/JOB.md) is condensed. The expectations in [PROGRESS.md](../scripts/inspect/test-4b/PROGRESS.md) preceded the browser probes. A profile's balance equals initial coins plus independently expected grants less accepted prices. An input must have a reachable target, a win needs an actual positive outcome and help must stay attached to the evidence it revealed. For handoffs, check both what the child sees and what the next session reads. “Reload” means a document reload. The purchase checks explicitly called process restarts closed the persistent browser and relaunched it with the same synthetic directory.

**PASS for the comparison harness.** Before the main probes oracle.cjs detected 14/14 deliberately bad observations and accepted 14/14 corresponding controls. They covered duplicate chest, one missing coin at exactly zero remaining, wrong owner, same-day false learning, stale route, missing answer, wrong answer, inert tap, loss labeled as win, double application on resume, cold loss, early box advance, missing advance at the boundary and hint credit. These small paired tests validate expected-field comparison only. They cannot validate how an observation is obtained, or recognize errors in fields the caller omitted. No blind challenge build was supplied. The later [checks](test-evidence-4b/checks.json) re-evaluate saved browser and module observations and deliberately return a nonzero process status for failures.

## Findings

### 4B-09 · P0 · FAIL · A stale tab can replace a win and its backup

**Minimal loss case.** Start a synthetic player with 20 coins and an empty bag. Make localStorage unable to accept the save before opening both tabs. In overflow.cjs the only injected fault is a quota exception for this key. The game's own IndexedDB fallback handles the write. Open the bakery twice. Buy bread for 10 in A, wait 1.25 seconds, then buy honey for 10 in B. Both tabs showed an accepted item and 10 remaining ([A](test-evidence-4b/overA.png), [B](test-evidence-4b/overB.png)). Restart the browser. Only the second item and 10 coins remain. Expected either both for 20, or rejection of the stale request with A's item preserved. Reproduced in 4/4 including reversed order, Chromium 360×640, 430×932, 741×323 and WebKit 375×667. The single-tab fallback control bought both, and two tabs with space kept the first and rejected the second. See overflow.json.

**Level loss.** Chromium 360×640, same player in two tabs, synthetic first stop and tier 5 belt. Keep B on the bakery. In A win Bandejas level 1 using the visible hints as in 01. Wait 5.5 seconds on the [chest](test-evidence-4b/nativeWin.png), then tap bread in B and wait another 5.2 seconds. Compare the actual save and backup at victory, after B buys and after closing the browser and reopening the same profile. Run staleWin.cjs with REAL_LIMIT=1 to fill localStorage on the disposable origin. This version makes no change to storage APIs. Without that flag, only save and mastery writes to localStorage throw simulated quota errors. That isolates the failure to a configuration where those two keys overflow.

**Results.** See [nativeWin.json](test-evidence-4b/nativeWin.json), [staleWin.json](test-evidence-4b/staleWin.json) and [backups.json](test-evidence-4b/backups.json). For both methods seeds 411, 581 and 612 reached victory. All six completed trials lost it. In each method seed 733 stopped at nine touches and could not be used for this comparison. Thus 3/4 attempts per method demonstrated the loss, 3/3 after reaching the prerequisite. The two completed free-space controls (411 and 817) reloaded the stale tab and kept all 60 coins, three stars and one win. Another free-space attempt at 411 stopped at nine taps. All three incomplete attempts are BLOCKED in the result prerequisite checks. The harness stopped seeing a strong yellow ring. The records do not establish a game lock.

| Saved field | Before game | Won | Expected if purchase accepted | After restart with pressure |
| --- | ---: | ---: | ---: | ---: |
| Coins | 20 | 60 | 50 | 10 |
| Bread | 0 | 0 | 1 | 1 |
| Stars / plays / stop wins | 0 / 0 / 0 | 3 / 1 / 1 | 3 / 1 / 1 | 0 / 0 / 0 |
| Saved correct answers | 68 | 76 | 76 | 76 |

The restarted document still reported the result screen in all six losses. In the three targeted exceptions the engagement record kept the chest and 19 miles. In the native runs the filler occupied 5,242,752 characters. A separate read of the isolated profiles after closure found the same missing win in both the latest and the only dated copy for every completed pressure case. Two native runs even showed the winning balance in the latest backup before the stale spend. That excludes an explanation based only on the win never having been written. No earlier export or long-running family history was present. The lost win had no remaining in-app restore point in these fixtures.

**Cause and scope.** box.ts:20–32,53–77 maintains a per-document overflow map, writes IndexedDB and removes the local entry. keep.ts:134–136 watches browser storage events only for local save and mastery keys. Overwriting an already absent local key in IndexedDB produces no such event. The second document keeps its old values. keep.ts:41–52 can then copy that stale state over the current and same-day backup. store.ts:75 and engage/state.ts:92,136 share the store. This puts every full save at risk, including route, gear, coins and stars. The recorded losses concern purchases and a won game. Other consumers identified in audit.json have not each been reproduced. No claim about incidence on family phones.

Use a single durable player revision and an atomic check against it for each write, including fallback, backup and restore. Reject and refresh a stale writer before it can acknowledge a spend. Notify live tabs, but make correctness independent of notification delivery. Repeat this interleaving both before and after migration back to localStorage. Require identical victory, purchase, latest and dated records after restart. Test each store separately full, then both together.

### 4B-04 · P1 · FAIL · A wrong answer can promote a word and earn league points

[ladder.mts](../scripts/inspect/test-4b/ladder.mts) builds histories using actual events, one minute apart except the seven-day gap. In every case compare a miss, unassisted success and hinted success from equivalent starts. Expected the miss to leave the visible peak unchanged and add no knowledge reward.

| Starting history | Next event | Miss | Hit | Hint |
| --- | --- | --- | --- | --- |
| Four correct in one game | First use in another | learning → known | known | learning |
| Three correct in A, one in B, wait seven days, another correct in B | First use in C | known → mastered, +10 | mastered, +11 | known |
| Above, then a hit and two misses in C | Next attempt | mastered → golden, +25 | mastered, +1 | mastered |

**Browser reproduction.** See [golden.png](test-evidence-4b/golden.png), [mastered.png](test-evidence-4b/mastered.png), [known.png](test-evidence-4b/known.png) and promotion.json. In Chromium 360×640, promotion.cjs loads synthetic near-threshold album records on a route 1 fixture, starts Bandejas level 1 and taps a fixed tray. Use seeds 411, 581, 612 with bottom center and 733 with upper left. All 4/4 taps in each group were wrong. The scheduler registered a miss, yet all 12 album promotions and the 25/10/0 point deltas survived reload. The first screenshot shows the heart loss and crown together. The correct and assisted controls below were run in modules. The synthetic album and scheduler were deliberately set independently.

All 300 negative cases reproduced across the 55 game, 40 path and 5 exam identifiers at the shared director boundary. See ladder.json. This is separate from the SRS box, which can drop on the same action. It is not evidence that every scene can reach each fixture. engage/mastery.ts:27–31,63–69 adds even failed games to the transfer list and can set rescue on the very miss reaching the threshold. engage/director.ts:67–70 pays based on promotion without checking correctness. EngageUI.tsx:186 reads this peak. Keep attempts separate from successful contexts, require a subsequent correct recovery and gate promotion rewards on demonstrated success. Replay all three histories, including wrong answers in exams, and require no positive change on a miss.

### 4B-01 · P1 · FAIL · A single hint can add two independent hits

Chromium, portrait 360×640, synthetic first stop completed, diagnostic game start without a lesson. Open Bandejas level 1, press the light bulb once, then tap the tray with the yellow ring three times as it moves. See [first](test-evidence-4b/hint0.webp), [second](test-evidence-4b/hint1.webp), [third](test-evidence-4b/hint2.webp). The script reads screenshot pixels only for these moves. No audio comprehension. Three attempts and two follow-ups, seeds 411, 581, 612, 733, 817, all 5/5 got three correct. Saved right totals went 68 → 68 → 69 → 70 and stayed 70 after reload. Expected 68 throughout under the assistance rule. Replaying the same taps without assistance at 411 ended at 71. See cue.json. This demonstrates extra evidence on uncharged cards. A pregame retrieval can suppress a later positive through Pack.charged. These counts alone do not prove promotion.

In src/quest/engine.ts:649–650, 696–698, 720 and 796–797, success clears assisted while hintOn survives until another round. games/brain.ts:1933–35 and 2158 move the highlight without starting another round. Shared Session diagnostic reproduced the flag split in 55/55 definitions with a stub scene. That does not mean every game shows a second solution. Inspect especially Conecta (brain.ts:785) and Simón (chimes.ts:189,484). Bind assistance to each revealed answer or remove the highlight when consumed. Verify every illuminated beat against both saved learning and engagement.

**Full-level reward comparison.** In [hunt-win.json](test-evidence-4b/hunt-win.json), seeds 411, 581 and 733, a diagnostic belt tier 5 supplied four hints. Tap one per three customers and follow only the yellow circles. All 36 touches correct, 3/3 complete wins, each 68 → 76 saved hits, 3 stars, 40 coins, 19 miles and one stop win plus a [first-clear chest](test-evidence-4b/win.png) after reload. The clock from first hint through a fixed 5.5 s settlement wait measured 27.85–30.52 seconds, 83.0 coins/min pooled. This excludes entry, lesson and opening the chest. No spending or gear acquisition demonstrated. The earlier three-hit exits earned zero coins. Ending with diagnostic defeat after three hits paid 6 each, which is allowed. An independent uniform guess among three slots every time has probability (1/3)^12 for a perfect run. Even choosing each tray once in random order gives (1/6)^4. These are reference policies, not estimates for children. Three runs cannot estimate population success rates. **Written comparison.** In reader.cjs I selected by the Spanish text and tray pictures. I did not interpret the audio. The first attempt stalled after two correct when the bottom tray moved away from my fixed touch location. I stopped after nine taps (reader-first.json). For the second attempt I used the same 411 seed, scene and belt, with a tracking adjustment for the single bottom tray based only on visible pixels. All 12 were correct without hints, 68 → 80 saved rights, three stars, one stop win, 40 coins. The observed 28.4 coins/min (84.46 s) includes waiting for screenshots and interactive input. The two timing methods differ, so the defensible comparison is equal payment for the perfect rounds. No fastest overall route established. See reader.json.

To check the lesson interaction, boards.mts generated actual lesson packs, simulated the pregame practice and sent three same-board successes through the common Session without a scene. With four fresh cards, every sampled level 1 through 10 of each of Bandejas, Conecta and Simón gave increments 0,1,1 with a hint. With 50 previously seen words, 27/30 samples suppressed all three hits, three gave 0,1,0. This isolates an important limit on the damage. Simón starts with only one beat and Conecta can pass different choice counts. Only the Bandejas level 1 rendered cues have been demonstrated here.

**Lesson follow-up.** In lessonCue.cjs the entry point is a synthetic stop-zero player and a launch of Bandejas with its real pregame lesson. The player tapped the display phases, chose among visible practice options using seeds 619, 811 and 997, and waited for the actual game. All three reached it after 38, 27 and 22 attempted choices respectively. One hint and the [three](test-evidence-4b/lesson619-0.webp) [highlighted](test-evidence-4b/lesson619-1.webp) [trays](test-evidence-4b/lesson619-2.webp) produced 0 → 0 → 1 → 2 saved hits in all three, still 2 after reload (lessonCue.json). This rules out skipping pregame as a necessary cause of false credit. No perfect win or acquired belt is claimed for these beginners.

### 4B-05 · P2 · FAIL · Leaving after crossing 90 miles loses the chest

Chromium 360×640, same synthetic gear and three seeds as 4B-01. Start with 89 miles in both counters. Answer one highlighted wave of three, wait for the save, tap the visible exit, then reload. [hunt-exit.json](test-evidence-4b/hunt-exit.json) shows 3/3 lifetime 91, current 1, opened 0, no pending reward and hub. Expected one outstanding camp chest. In 3/3 controls ending in a diagnostic defeat after the identical wave, the camp chest was still pending at reopening. Ordinary exits at two lifetime miles had no chest as expected. The initial attempt to prefill storage was overwritten on pagehide and is retained in hunt-win.json as a low-balance control. The corrected fixture initializes the counters on the next document before startup.

engage/rewards.ts:99–105 debits the bar immediately. engage/director.ts:28,55,73,145 holds the award in session memory. QuestApp.tsx:269–274 persists it at settlement only. Exit at line 618 goes directly to the hub. Applies to pre-settlement miles, including regular answers, golden word and set completion. A milestone generated inside settlement has a much shorter exposure. Persist the grant with the debit, give it a receipt ID, and let settlement display existing receipts once. Test exit, death, hard close, restart and two crossings before the result.

### 4B-02 · P2 · FAIL · Repeat daily money on two dates

Use calendar.cjs and matrix.mts. Synthetic player with 0 coins. Reload between 1 June and 4 June UTC, cycling back and forth. Expect one 10-coin payment. The same June 4 pays 10, then 20 total, then 30 total. An immediate same-day refresh stops at 30. June 1 and 3 stop at 10. The module simulation reaches seven days and a chest in two distinct dates. [Repeated gift](test-evidence-4b/repeat.png). engage/daily.ts:69–72 resets lastDay after a rollback exceeding two days. QuestApp.tsx:185 applies the payment. Preserve clock correction for learning but keep a bounded receipt history for gift dates. Test both sides of the two-day boundary and claimed-day revisits.

### 4B-06 · P2 · FAIL · Seventh-day gear disappears

In dailyGear.cjs start a synthetic stage 1 player with no gear and six previous visits. On reload constrain the random draw to 0.86, 0.90 or 0.94 plus less than 0.005, within the published 10% gear band. Tap the daily acknowledgement, then reload again. Chromium 360×640. [Screen](test-evidence-4b/dailyGear.png) shows day 7, +10 and +1. All 3/3 record seven visits and one chest but only the ten ordinary coins. No tier, pending receipt, card, ink or golden time. In the same empty collection a common draw gave three ink, and a golden draw gave three ink plus golden time. See dailyGear.json. These are forced bands, not a measured frequency.

engage/rewards.ts:68–79 returns gear for the caller to apply. engage/daily.ts:89–91 opens directly. QuestApp.tsx:185 reduces the grants to a display flag, and line 921 dismisses it. Normal chest close at 856 calls giveGear. In chest.json, the same gear band produced one durable tier each on camp and milestone openings after two taps, rotation, reload, acknowledgement and a second reload. The first-ever chest correctly took its special non-gear path and gave three ink once. Route the daily grant through that durable queue or consume and acknowledge each grant once before reporting it. Test each band with gear eligible, pre-Cross and maxed. Audit set-completion too. engage/director.ts:92 returns gear with a completed set, but EngageUI.tsx:49–56 handles cards and changes and settlement filters only chests. A set completed inside a chest may reach giveGear via openGrantedChest. Direct set loss is a source-level suspicion, NOT TESTED end to end.

### 4B-07 · P2 · FAIL · Held purchase confirms an unsaved item

Chromium 360×640, 430×932 and 741×323. In held.cjs open two same-player bakery views with 20 coins. Begin a touch on the honey price in B. In A tap the bread price, wait 300 ms, then release B. Either reload/reject B or preserve both accepted purchases. In 3/3 B instead shows [honey checked and 10 coins](test-evidence-4b/held.png). Its in-memory bag has honey. Storage and reopening B have bread and 10 coins. No additional charge found. All three same-tab controls retained both with zero coins. The separate keyboard attempts left a stale display of 20 but showed no purchase check. Focus placement alone does not establish that a painted control received Enter. See held.json. This is a two-live-view race, not a claim about ordinary single-phone switching.

keep.ts:37–38,134–136 closes writes after a storage event but only stops the next pointer-down. A touch already down can finish. store.ts:75 drops the false return. bag.ts:15–19 returns success anyway. The same write contract serves saves, mastery and engagement (engage/state.ts:92,136). Call sites matching the commit pattern are indexed in audit.json. No evidence here of a cross-player transfer. Revalidate the current player and save revision when committing, cancel pending input on invalidation, and require durable acknowledgement before positive feedback. Regression should overlap press, external mutation and release, then compare both views and relaunch. Include upgrades and delayed results.

### 4B-08 · P2 · FAIL · A second signup can replace a child's animal

Chromium 360×640, 430×932 and 741×323. In identity.cjs give the existing player 25 coins. Open the new player chooser in both tabs from settings. Choose the cat in A. Before A selects the pilgrim, choose the dog in B, then finish the avatar in A. Expected A's cat or a prompt to reselect. Instead the saved sign for slot 2 went from cat to dog in 3/3 runs. A reached the hub and after reload the [chooser](test-evidence-4b/identity.png) showed the dog with A's avatar. Slot 1 retained its 25 coins. In the control A completed first, and B selected the dog in slot 3. See identity.json. The first harness expected B to reach the title. It could instead return to the chooser, so the final version accepts either before checking the actual stored assignments.

players.ts:29–42,50–52 counts slots only after a gender is present. WhoPlays.tsx:56 is the only caller of newPlayer. A pending choice is exposed before the slot is secured. Check availability of both slot and animal atomically at avatar commit, reject stale choices visibly and retry. Regress with both completion orders, different animals and simultaneous choices of the same animal. This did not demonstrate mixing established players' saves.

### 4B-03 · P3 · FAIL · Perfect exam skips the score breakdown

In exam.mts, the real five exam scenes receive authored answer-key input with identity shuffle and 30 Hz simulated updates. With perfect answers each reaches a win with zero report frames, versus 168 ticks including the final delay for each of three one-miss controls per exam. Pass decisions in these cases are correct. engine.ts:721 ends at goal before games/exam.mts:125–135 can enter the report. Set manualEnd on exam construction. Check report visibility before final result for both perfect and imperfect totals. Module evidence only, no physical touch claim. See exams.json.


## Scene screening

As a cross-check on the dealer, screen.cjs bundled the actual scene modules into a disposable Chromium page. Each got a synthetic lesson pack and 1,800 updates at 30 Hz or until an outcome, seeds 8801, 8805, 8810. This skips rendering, network, real voice time, browser gestures and the loading gate. It directly calls the scene with either no input, a fixed point (360,650) once per simulated second, that point six times per second, or a seeded random point once per second. The initial Bun-only approach lacked a DOM and the first bundle could not load a raw text import. Those harness failures led to the isolated DOM and explicit text loader. The served-build byte check applies to live probes, not this module screen.

| Strategy, 55 games × levels 1, 5, 10 | At least one recorded hit | Loss | No result within window | Wins |
| --- | ---: | ---: | ---: | ---: |
| Idle | 3 | 9 | 156 | 0 |
| Fixed | 21 | 43 | 122 | 0 |
| Rapid | 23 | 48 | 117 | 0 |
| Random | 60 | 67 | 98 | 0 |

The recorded hit column counts an increase in right answers for pack words in memory. Rows with no result include incomplete, waiting or unexercised gameplay. One sample per strategy per scene and level cannot establish resistance to blind play. The detailed [scene rows](test-evidence-4b/scenes.json) distinguish loss from timeout. Idle hits appeared only in carrera and carriles. **Harness false alarm.** In games/listening.ts:106–111,224–226,249–254, drawing counts badges and the next update waits for input. A simulation that omits drawing can let a vehicle pass straight through a choice, leading to arcade.ts:539 or ravine.ts:231 scoring the current lane. This limits all 660 simulated traces. In the served build, coast.cjs ran both games on Chromium 360×640 at level 1 with seeds 8801, 8805 and 8810. All six 45-second no-touch windows stayed at zero answers and coins with saved hits unchanged at 68 on reload. waitState.cjs separately observed the scene clock advancing while the first question waited on screen in both [carrera](test-evidence-4b/carreraWait.webp) and [carriles](test-evidence-4b/carrilesWait.webp). Zero live reproductions. The level 5 simulation was not repeated live. Future tests should require at least one real paint before judging each decision.

## Broad checks and limits

- **Dealer and position.** boards.mts sampled 240 consecutive deals at each of levels 1, 5 and 10 for every definition. All 39,600 had exactly one target reference. The two-option sample gave 361/720 first, 372 previous and 379 random. Three options gave 240/720, 243 and 253. Four gave 9,600/38,160, 9,568 and 9,589. A random policy expects 50%, 33.3%, 25% respectively. Approximate independent-binomial 95% margins are 3.7, 3.4 and 0.4 percentage points. These are descriptive comparisons since deals share packs. This tests the dealer only. Several scenes shuffle again or use a different board entirely. A first index does not imply a fixed physical position.
- **Path policy risk.** roads.mts used seed 4907 and the real pair generator on all 40 paths. Every one of 14,400 generated pairs contained one right option. The first side got 7,200, random 7,338, repeating the previous side 5,820, switching sides 8,580. Remembering only past feedback and picking the less frequent side within each six got 9,822 (68.2%). Every six were exactly balanced. paths/link.ts:254–260 deliberately prevents stationary wins. This turns previous corrections into a useful clue. The test assumes a known block boundary, paired questions only and observable previous answers. It demonstrates no full road win. Compare with hidden variable block lengths before changing a useful safeguard.
- **Campfire versus mastery.** 40/40 path hosts rejected an empty fire request, then accepted after three guided practice hits without SRS right increments. See paths/link.ts:403–408,418–425. This is a diagnostic call at an artificial checkpoint. The road itself controls checkpoint placement. A helped restart may be intentional. Do not generalize to unassisted passage.
- **Exams.** In matrix.json all 211 keyed items had the designated answer present. Expected totals for uniform blind choices are 12.75, 16.08, 13.33, 13.33, 13.33 versus thresholds 33, 40, 32, 32, 32 plus any category floors. examBlind.mts used 30 first-position and 30 seeded random policies per exam through actual scene input (seeds 2901–2930). No passes in 300 runs. Best first/random totals were 16/21, 23/20, 20/20, 26/20 and 22/18. Thirty samples per policy and exam cannot rule out a rare lucky win. All five exact-threshold keyed controls passed. Five one-short controls and ten category-short controls failed as expected. See examBlind.json. Screen-entry bypass remains NOT TESTED.
- **SRS.** matrix.mts history rows give rights, misses, box, learned flag, stage, refresh, recovery and new-word room. Plus/minus are correct/miss, ? hint, D day with activity change, W 21 days, M presentation, = same game, e two options, r road, b 479999 ms, a one more ms. Beginner hints left counts unchanged. After two hits the box was 1. Success just below 480 seconds stayed there, at 480 seconds it advanced. Even a box 2 in one game stayed unlearned. Across days and games three hard hits qualified, as did two hard and one easy. Two road hits stayed at zero. The returning profile needed a presentation. A struggling profile received zero new room, a frequent guesser remained unlearned and a high-box miss required three fresh hard hits. The current store has extra transfer gates compared with the older design document. No human retention inference.
- **Economy.** economy.mts checks all 48 prices at one coin short and exact cost, reattempt, cap, closed-stage and unmet goal. Across all 95 game/path identifiers, one of each food costs 35, duplicate calls fail, benefits disappear on second use and repeated defeats cap at two extra lives or three on roads. Loss → first win → equal replay → better win produced no milestone, first-clear, none, personal-best. Camp rewards are separate. These are module contracts with synthetic eligibility, not UI acquisition journeys.
- **Cold purchases.** transactions.cjs used four starting viewports (index 0 Chromium 360×640, 1 WebKit 375×667, 2 Chromium 430×932, 3 Chromium 741×323 rotating to 430×932). With 10 or 20 coins and two 10-coin products, all 16 single- and two-tab cases matched the independent ledger after browser process restart. Same-tab spending stopped at zero. A stale tab's next pointer-down forced a reload even when there was enough left for both. The attempted second purchase was not confirmed and was not charged. keep.ts:134–136 protects the ordinary touch path. The first WebKit stale read raced navigation. The harness now waits for the new page's API before reading.
- **Calendar.** calendar.json contains three Chromium attack sequences (two portrait, one landscape), plus WebKit portrait. All four paid 30 instead of 10. WebKit's engagement record sometimes lagged the displayed amount at 900 ms, then caught up at the next reload. The two-day Chromium control paid 10 once. Gap 3 and 8 were also reproduced without a browser.

## Existing inspectors

[audit.json](test-evidence-4b/audit.json) indexes 172 source files under scripts/inspect and scripts/qa plus production consumer line numbers. A pattern match indicates a review target. It does not diagnose an individual test. There were 21 solver references, 30 media-play overrides, 86 launch or state shortcuts, 28 DOM clicks, 57 URL fallbacks, 15 explicit reloads and no literal persistent-context launch. Scripts can delegate to other tools.

| Confidence | Specific example and boundary |
| --- | --- |
| High for outcome accounting | qa/touch-level-results.cjs:20–41 and 55–81 rejects losses, errors, bad timing order and missing cases. inspectors.cjs exercised 13 artificial histories through this exact reader. It preserved an initial loss. Its headline counts last attempts, so a loss followed by a win can become a win overall. A single down event for 12 tray hits and 50 stalls are compatible with a win label. Check separate history and timing fields. |
| High for a narrow contract | qa/game-contract.cjs:1251–61 explicitly checks a win on ordinary success. Its blind branch can accept an unfinished run with positive rounds and frames. A frozen game with no win can satisfy that negative condition. Require an independent liveness result. |
| Partial | inspect/full-phone.cjs:16–36 checks a single writer through overflow and migration. inspect/keep.cjs:15–16 verifies reloading a full store. Neither combines overflow with two live writers on the same player. An old tab can replace the current copy and even its backup while both checks stay green. |
| Partial | inspect/app-rewards.cjs:12–32 forces progress and victory then clicks the chest ten times synchronously. Good protection for repeated callbacks and reload. It skips the moment a camp award is earned. inspect/app-bakery.cjs tests duplicate DOM clicks and reload. It does not overlap clients or held inputs. |
| Partial | inspect/games.cjs:15–16,28,45 samples actual paint and occlusion but replaces playback and frame time, swallows solver exceptions and reports issues via console. A clip may never play or the last boss may fail after the sampled window. Its visual summary cannot certify wins. inspect/family-year.cjs:26–36,144–146 simulates time and knows correct lesson buttons. Good for long histories, insufficient for listening or answer leaks. |
| High risk when used as release signals | inspect/clock.cjs:10–15 replays a one-day advance and tests recovery from day 400 but never returns to day 400 to try collecting again. inspect/exam-look.cjs:11–22 obtains a solution, injects intended errors and checks result screen and errors. An absent perfect report or an incorrect pass decision can escape. qa/game-bot.cjs:31–34,48 calls both absent session and game over FINISHED. A defeat or closed scene can look complete. |

## Opening and handoffs

Four genuine starts in opening.json used a title choice, start button and the visible pointing hand. Baseline Chromium 360×640, Chromium 741×323 with 350 ms resource delay, WebKit 375×667 with 1,100 ms, Chromium 430×932 without delay. The latter three rotated on the first instruction and double-tapped. Voice and picture requests were delayed where routed. No artificial completion of recordings. All reached the first picture after the basics, then reloaded to hub with the basics flag, no SRS right answers and zero coins. This verifies saved separation of introduction from hits. It does not verify every clip played or every picture was seen to completion.

| Transition | Before / during / after probes | Result and boundary |
| --- | --- | --- |
| Title → choice → basics → first picture | double tap, rotation, delay, reload | PASS for the four traces above |
| Map → lesson → path or game | repeated visits, exits, old targets, turns | NOT TESTED through a complete authentic departure |
| Question → answer → correction → next | wrong, fixed position, hints, reload | FAIL 01 and 04. Audio overlap NOT TESTED |
| Path gates → fire → result | controlled host answers and pair generator | NOT TESTED as full crossings |
| Free play → boss → victory | dealer and scoring probes only | NOT TESTED across boss handoffs |
| Win → reward → reopened chest | three cue wins plus reload | PASS for first-clear persistence. FAIL for credit |
| Answer → quit versus defeat → reopen | camp boundary and app exit or loss | FAIL 05 |
| Loss → retry | repeated comeback calls and food | PASS for perk arithmetic only. Retry UI NOT TESTED |
| Map → shop → purchase → reopen | one or two tabs, rotation, hold, browser restart | FAIL 07, 09. Ordinary controls PASS |
| Purchase → equipment → player change | price boundaries and benefit arithmetic | NOT TESTED through player change |
| Day change → gift → reload | clock reversal, repeat, delayed flush, forced RNG | FAIL 02 and 06 |
| Exam → breakdown → outcome | perfect versus one miss, module ticks | FAIL 03 |
| New player → animal → avatar | two tabs, delayed completion, reload | FAIL 08 |
| Player change → restoration, final stop → continued play | late synthetic visits | NOT TESTED for continuity |

This is a risk-selected matrix. Uncovered phase and disruption pairs are NOT TESTED. In particular, offline transitions combined with quota pressure, concurrent profile replacement, actual phone background suspension, back navigation, stale audio or illustration delivery into another player and rotating during a boss win remain open.

## Delayed work after exit

late.cjs logged native media events on real playback without replacing the playback result. Seed 411 on Chromium 360×640. Start Bandejas, exit after a nominal 400 ms or wait 2.7–3.2 seconds, then allow another 3.6 seconds on the hub and reload. Delays of 0, 350 and 1,850 ms on routed clip requests, one rotation on return. PASS in [six observations](test-evidence-4b/late.json) for no new clip starts after hub entry and no extra saved hits, 68 throughout. Five runs saw playback start, three saw a 646 ms clip reach its end. One early exit with delayed resources saw no start. A request or missing end event cannot prove audible output or prompt cancellation. Requests include preloads and the routing layer does not capture every cached resource. Picture replacement and stale voice after switching players remain NOT TESTED.

## Unpredictable input and time-dependent behavior

Seed 4501 ran 2,400 touch and turn actions. The actor used topmost enabled button centers, stale locations, edge taps, empty space, simultaneous contacts, rapid repeats, slower pauses and orientation changes. Fresh title batches alternated with diagnostic stops 1–3, 19 and 40. It favored the same avatar too often on the title and merged some panels under a generic page flag. Preserve that weakness when interpreting its 21 observed transition types. At action 1,073 navigation destroyed the automation context. The harness abandoned that batch and continued in a clean one. No app crash is established. No claim of recovery of that particular session.

Follow-ups with seeds 6151 and 7307 each ran 350 actions using the pointing hand and explicit start button, more precise panel labels, hold-and-drag and reselection after repeated states. They reached 13 and 12 label combinations, 35 and 32 transition types including same-screen actions, with no captured errors. Across all 3,100 generated interactions, summary.py excludes title, blank, corner and immediately identical records to leave 2,511 candidate meaningful actions, 1,963 distinct input tuples. There were 45 observed label pairs and 2,394 distinct three-input sequences, resetting history at requested fixture switches. Control indices are local to each DOM, so this cannot measure distinct features or guarantee action acceptance. See results.json and wander*.gz. Stop here because the new seeds were returning to substantially the same panels. No 10,000-action claim.

## Deterioration

Chromium 360×640, 24 repeat cycles per run. Toggle bakery, rotate to 741×323, visit shop and world, turn back, open a teaching fixture, switch to alternating Simón and Bandejas sessions and exit by touch. These are diagnostic menu changes. Sample at the hub after a settling wait and forced collection. The loaded run ended with 6 of 16 frame gaps over 33 ms, so repeat with other browser work stopped.

| Idle repeat | Before | 4 cycles | 12 cycles | 24 cycles |
| --- | ---: | ---: | ---: | ---: |
| JS heap bytes after GC | 14,776,048 | 18,691,516 | 19,319,284 | 19,567,228 |
| Event listeners | 297 | 466 | 466 | 466 |
| Nodes | 512 | 590 | 590 | 590 |
| Storage JSON characters | 73,310 | 74,574 | 75,290 | 76,493 |
| Median of 16 frame gaps, ms | 58.5 | 17 | 17 | 17 |
| Frame gaps over 33 ms | 10 | 0 | 1 | 0 |

One document, no observed requests left outstanding at checkpoints. Median tap-to-bakery-dismissal including automation time was 372.5 ms in the first four cycles and 350.5 ms in the last four. Median game launch through exit to hub was 719 → 647.5 ms. Heap growth slowed and listeners stabilized. The last slow frame sample did not repeat. No sustained slowdown proven. Storage includes ordinary growing session history. Native audio allocations, timers, real touch latency, physical device memory, player switching, equipment changes, full path sessions and win/loss/retry loops in this timing series remain NOT TESTED.

## Coverage by investigation

| Area | Verified scope | Open questions |
| --- | --- | --- |
| A · economy | FAIL 02, 05, 06, 07, 09. PASS for 48 module price boundaries, 95 perk and replay contracts, 16 cold purchase ledgers and the three single-chest controls | NOT TESTED for all achievement paths, best farming route, tutorial farming, abandoned equipment confirmations or reroll frequency |
| B · learning exploits | FAIL 01. PASS for one target per shared deal at 55 × 3 levels, unique correct side per path pair and 320 exam decisions | NOT TESTED for universal visual fairness. Honest written and full cue policies were compared in one scene. No comparison of all strategies per scene, moving weapons, timed boss or every custom shuffle |
| C · interruptions | FAIL 05–09. See transition matrix, including simultaneous signups, hold during spend, rotation during chest and two-client restart | NOT TESTED outside those exact interruption points. No exhaustive pair coverage |
| D · late events | FAIL 07, 09. PASS for six exit checks within the timing windows above | NOT TESTED for a delayed image, controller release or cross-player voice |
| E · child input | 3,100 generated actions, 2,511 after filtering. BLOCKED at action 1,073 in one batch by an automation context change | NOT TESTED for semantic acceptance of every touch, clear recovery at that step or full journeys through the late stops |
| F · consistency | FAIL 01, 04. PASS for the cited day, spacing and assisted controls in the isolated histories | NOT TESTED for long-term starvation, all form transfers, every difficulty gate or effects on human retention |
| G · long use | PASS for stable listener and node counts after warm-up in the idle series | NOT TESTED for a whole physical-device session, memory outside JS or every workload listed in the brief |
| H · existing checks | PASS for paired validation and explicit rejection of losses by the results reader. 172 files screened, 13 artificial reader cases | NOT TESTED for executing the entire shared suite or proving every match is unsafe |
| Device scope | Chromium and WebKit as specified per probe. BLOCKED for native iPhone Safari on Linux | NOT TESTED on a Mac or physical phone. NOT APPLICABLE to module tests for device orientation and media playback |

**Additional architecture-specific cases.** Two stores can disagree about the same word after a miss (04). A recovery bonus can be triggered by the third miss itself (04). A pack's existing charge changes whether the second lit answer counts (01). The direct daily chest and queued camp chest resolve the same random interval differently (06). Six-question balancing leaks the remaining side count (roads.mts). The automatic scene end competes with an exam's own end (03). A sign can exist before a slot counts as occupied (08). The fallback store can bypass the browser event used to invalidate a stale tab (09).

## What to keep and what to change

The strongest controls were ordinary sequential spending, the comeback limits, the exact spacing boundary, and exam threshold decisions. Existing positive win assertions are worth keeping. The cases with the highest repair priority are 09, then 04 and 01. Next address 05 and 06 together, then 07, 08 and 02. Finish with 03. Treat the side-balancing policy and direct set rewards as follow-up questions.

Five permanent testing improvements, in priority order

1. Run the same two-writer transaction under normal and genuinely full storage. Check a restart, the latest copy and every same-day restore point against the independent ledger.
2. Track every revealed answer through presentation, input, assistance, retrieval, album, points and result. Assert that a miss or a revealed answer cannot add independent knowledge. Include the bad histories as negative controls.
3. Gate release on visible, reachable controls, explicit wins, the final report, reward acknowledgement and a subsequent launch. Report first attempts and retries separately. Keep solved fixtures separate from language-blind and human-readable input.
4. Fault-test all reward sources at the moment of grant, reveal and dismissal. Vary date, player, storage, orientation and tab order. A successful payment must have one durable receipt.
5. Record served bundle identity, real playback events, input histories and post-recovery state. Require missing cases to stay visible. Run the same seeded probes in both engines and reserve physical phone checks for cases the browser cannot reproduce.

## SECOND INDEPENDENT INVESTIGATION

Started 2026-12-29 06:01:55 UTC from d1329b19c9e68902fc3b43b926038d1e614b9397. Same production code cb5114313fc8811db2dae185b7e0b58c53b890fd and local build on 8215. See [second assignment](../scripts/inspect/test-4b/JOB-2.md) and [new evidence](test-evidence-4b/second/). All profiles are disposable. All browser evidence below is from Linux Playwright with touch emulation. The launch helpers check the served application bundle against disk.

### Browser challenge

The checks exercised the real DOM, pixels, hit testing, touch events, media playback events, transitions and local persistence in an isolated miniature game. No blind build was provided. Each engine saw 12 different defects and two good pages. The control and defective cases ran through the same observer without reading fault identifiers.

| Planted defect | Evidence required |
| --- | --- |
| Hidden introduction, clipped key word, covered target | Visible prerequisite, full bounds inside the line, hit target at the center |
| Wrong illustration, later substitution | Decoded rendered pixels compared to a known image and to an earlier frame |
| Inert button, opposite outcome, missing ending | A click at the right control, phase change, explicit terminal outcome within the fixture deadline |
| Repeated audio, assisted hit logged as independent | Count playing events and read the stored grade |
| Changed identity, lost reward | Close the page, open a new one and check both player and wallet |

The weak comparison of visible button plus decoded image accepted all 24 faulty cases. The first stronger version flagged all 24 but classified only 22 correctly. Both initial screenshots could come after a 450 ms image swap. Preserved in firstChallenges.json. Triggering the delayed change on a picture tap after the reference frame fixed the measurement. **PASS for the checks** in challenges.json, 24/24 correctly classified and zero false alarms in four controls. This does not establish canvas coverage, audible volume, or a real browser restart. Run node with second/challenge.cjs. Deadlines in the actual game remain timeouts until the ending is observed.

### Initial scope extension

* **4B-09 · normal storage**. Open two tabs on the same synthetic player with 10 ink. In A craft the first common card, wait more than a second, then reload idle B. On A the collected card remains visible, but shared storage returns to 10 ink and zero cards in 4/4 cases. After closing the browser and starting it again the loss persisted in 2/2 Chromium and 1/2 WebKit attempts, **INTERMITTENT** for durable loss. Both single-tab controls retained the purchase. See craft.json, crafted.webp and craftCold.webp. keep.ts:134–136 listens for save and mastery changes only. engage/state.ts:90–99 can write the entire cached engagement record on page exit. Protect this record too and verify the last accepted action on a cold launch.
* **Rendered screen**, paint.json and paint.webp. All 55 level-one scenes were visited in Chromium at 360 × 640. A hint was active in 39 sampled frames. A fixed touch is only an interaction probe. This screen proves no wins or losses and replaces none of the first report's inconclusive outcomes.
