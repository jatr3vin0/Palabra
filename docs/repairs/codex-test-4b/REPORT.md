# Worker 4B · codex-test-4b

STATUS: READY FOR CLAUDE

Starting production commit cb5114313fc8811db2dae185b7e0b58c53b890fd. First report d1329b19c9e68902fc3b43b926038d1e614b9397. Repair starting snapshot 5699ea27. Final production code 9f942bd5b8759781728649e20e656a9f5a8a919b. Personal branch tip with verification 1a04954dfec8f4454c68b19ff80f2120f39f2dfc.

Total findings 19. Verified repairs here 10 (01, 04, 10, 11, 13–17, 19). Partial 12. Open for shared integration 02, 03, 05, 06, 07, 08, 09, 18.

Outstanding critical problems 09 stale overwrite and 18 late storage signup with backup loss. Safeguard original child data before any restoration.

ARTWORK AND RECORDINGS REQUIRED: None identified by this work.

ACTION REQUIRED FROM CLAUDE: Resolve Worker 4 storage and reward dependencies first, move the one gear receipt call into rewards.checkSet, then preserve Worker 1’s exam report. Rerun the red gates before release. The first two investigations in docs/TEST-REPORT-4B.md precede the repair verification appendix. Other workers' source has been compared without reading their reports. No other worker's changes are merged here.

## Overlap register

Source comparisons only. No claim these repairs passed integrated verification. Paths relative to src/quest. Use D=scripts/inspect/test-4b and T=$D/second in a disposable checkout with the built server on 8215. Existing reproductions write evidence.

* 09 P0, 18 P0. keep.ts, box.ts, Start.tsx. Older overflow writes and late database startup can replace a newer player, progress and recovery copies. Worker 4 commit 921a643e changes ownership, fallback reads and recovery. Keep its revision guard, explicit unavailable state and retry logic together. Block signup until a successful read. Verify two-tab pressure and a delayed launch plus signup and visiting copies in both browsers. Run node $T/loss.cjs, node $T/rescue.cjs and the lateStore variants in README.
* 07 P2 and 08 P2. keep, players, store, bag and signup. A held release could acknowledge a rejected sale. A concurrent signup could reuse an unfinished slot. Worker 4 commit 921a643e changes to stale(), claim(), newPlayer() and confirmSign() overlap both. Validate with node $D/held.cjs and node $D/identity.cjs. Ensure a long held release after the 1500ms refresh window also rejects success and either slot or sign collisions ask again.
* 02, 05, 06 P2. daily date rollback duplicate, camp threshold before exit, gear ignored by daily acknowledgement. Worker 4 commit 42011e7b changes daily, rewards, director, state, QuestApp to use paid dates, owed chests and gear receipts. Preserve all these changes. Test clock reversal, crossing 90 miles then leaving, and guaranteed seventh-day gear with restart. Also verify the direct set grant in 12 against the same gear receipt.
* 03 P3. The automatic goal skipped the exam report. Preserve Worker 1 commit 997526c3 with ctx.manualEnd set on construction in games/exam.ts when resolving Worker 1 and 3 changes. Run bun $D/exam.mts and verify nonzero report frames for all five perfect runs and the fifteen near-perfect controls.

## Recovery repair

19 P0 · VERIFIED · 3126c484. keep.ts now allocates an unused time-stamped archive key inside the same IndexedDB transaction for erase and restore. Original minute precision caused a collision. Normal daily keys and existing readers are unchanged. 3/3 same-minute failures became 3/3 retained originals. Both spaced controls also retained them. Two Chromium and one WebKit challenge, one control per engine. Compare second/rollback.json and repair/rollback.json. Retain the archive helper when resolving Worker 4's keep.ts changes, including the separate aside and thin-copy paths it adds. Existing retention limit still applies. This does not recover data already overwritten.

## Learning repair

Code commit b9f544dc. D=scripts/inspect/test-4b, P=$D/repair. Run bun "$P/learning.mts". Export OUT=$(mktemp -d) then run bash "$P/run.sh" second/credit.mts second/transfer.mts second/journey.mts second/examDebt.mts and node "$P/check.cjs" learning. The 2,320 rows include controls. Each definition test isolates the scoring mechanism. These are not 2,320 rendered lessons.

* 01 P1 · VERIFIED · engine.ts. Hint state stopped protecting answers while the same hint was still visible in Bandejas, Simón and Conecta. Keep protection until round resets the cue. All 55 diagnostic sessions credited zero for three assisted hits and credited a clean hit in the next round. Completion and play money remain intentional.
* 04 P1 · VERIFIED · engage/mastery.ts, pack.ts, paths/link.ts, engine.ts. A miss contributed activity diversity and could trigger rescue. Require success for transfer, rescue and promotion above exposure. Separate the scheduler receipt from the first clean in-game use after successful recap. No promotions or points on 300 matched misses. A clean review paid the word-of-day and released the visitor once across 95 hosts while keeping the original scheduler count. Preserve peak titles, including those saved before the change. Do not reconstruct past success from old game lists. Retain Worker 1's separate choice-count and corrected-recall guards when combining engine.answer.
* 10 P1 · VERIFIED · lesson.ts, Meet.tsx, pack.ts, store.ts. An answer could mark a waiting word as already demonstrated. Include waiting and retry cards in the teaching sequence, outside the small fresh quiz, and require the presentation callback to release grading. Six-, seven- and thirty-day probes across 95 hosts and three explicit retry histories. Check the return after a month and an interruption in a real browser too.
* 13 P1 · VERIFIED · store.ts. An official exam could start an ordinary schedule for an unknown word. Keep exam result scoring but leave untouched cards outside the scheduler and do not clear pending refreshers. All 60 branches across five exams and three seeds retained zero untaught review debt. Prior unmarked legacy answers cannot be reliably classified as exams. Never delete them automatically.

## Input, correction and victory

Commit 9566567a. Run bun "$P/victory.mts", node "$P/visual.cjs" review, bash "$P/run.sh" second/through.cjs second/correction.cjs second/placement.cjs then node "$P/check.cjs" input. Measured in Linux headless mobile viewports with actual browser touch. No physical device claim.

* 14 P2 · VERIFIED. engine.ts. The compatibility click from a map touch reached a newly mounted game button. Capture the original primary touch target and suppress the cross-target click. Preserve the next physical press and keyboard actions. Six original failure positions and two neighboring controls in Chromium and WebKit left all three choices available.
* 17 P2 · VERIFIED. games/brain.ts. A Bandejas miss cleared the prompt and failed to restore it when the correction ended. Restore the current order after arm time, without resetting the timer. All three misses including rotation regained both controls and all five trials kept the expected score after reload. Inspected the map and correction before and after at 360×640 and 741×323.
* 16 P1 · VERIFIED · engine.ts, games/brain.ts, QuestApp.tsx. Settle a decided win once at exit, hiding or pagehide. Also flag the completed board during the longer victory pauses of Parejas, Conecta and Bandejas. Never infer a win from the goal alone. 360 session-level exercises cover pending, unresolved boss, decided loss, decided win, elapsed win and celebration. Exit during parade and the final half-second retained 40 coins, one play, three stars and no independent hits in the two fully assisted challenges. The wait control agreed. Further controls below.
* 13 follow-up. All three interrupted three-answer official exams and two controls reopened to initial teaching with no unintroduced test material among old words.

## Album and reward repair

9f942bd5 · engage/rewards.ts, engage/director.ts, engage/bridge.ts, QuestApp.tsx, EngageUI.tsx. Run bun "$P/album.mts", bash "$P/run.sh" second/sets.mts second/catalog.mts second/orders.mts second/finishSet.cjs, node "$P/check.cjs" catalog chest. Preserve both the shared receipt code and the card eligibility changes. Specifically move Worker 4's oweGear() call from director.checkSet into rewards.checkSet after the set marker is inserted, once. Keep Worker 4's addMiles with owed camp chests. Do not add a second gear credit at the call sites.

* 11 P2 · VERIFIED · Initialize the reward pool before processing saved chests or daily visits. Previously only gameplay wired it. Validate the same eligible missing slot in a cold daily and cold first chest.
* 12 P2 · PARTIAL. Craft and daily bypassed set completion. The shared check now awards the plaque, points and miles exactly once across six craftable and 39 nonempty sets. All 39 first chests and 39 answer-drop controls kept their award. Missing equipment on craft, daily and direct drops still requires the shared gear delivery path above. Run bun "$P/integration.mts" and node "$P/check.cjs" gear. Keep these checks red on the isolated branch. 18 failed integration assertions cover 02, 05, 06 and 12, including ordinary unassisted earnings at the camp threshold.
* 15 P2 · VERIFIED · Sentence and order IDs could consume the first drop and count toward a title without any album slot. Validate both preferred and fallback IDs against the actual vocabulary. Leave an undeliverable guaranteed drop pending. Convert an existing inaccessible ph- or ord- card to the price of one craft once, retaining learning records and titles. No real card is removed. 5,000 real IDs accepted, 2,495 sentence candidates produced zero synthetic cards. At 99 cards only a genuine hundredth card earned the title. Fixtures check repeated migration and duplicate handling.

Further proof for 10 and 16 on the combined build. Return after 7, 30 or 90 days showed all four pictures before the first question. Then one wrong answer left three box-four cards and exactly one box-two card marked retry after reload. Inspected upright and sideways. All three no-hint perfect runs kept 40 coins, three stars and one play after browser restart. Challenges were immediate exit, exit then rotation, and reload 483 ms before scheduled payment.

## Integration order and final checks

1. **Data safety first.** 09, 18, 19. Keep Worker 4's snapshot validation and stale-writer exclusion on all active, overflow and recovery writes. In addition to the failure in 09, direct.json shows that after delayed boot, replacement signup and opening copies, both originals were gone in 3/3 trials. Probe the initial open with genuine full local storage. If the store cannot be read, stop before activating a new identity, even if the first recovery attempt throws. Keep the user on a recoverable retry screen. Apply 19 to every path that archives a previous copy. No recovery code can reconstruct content missing from all existing copies.
2. **Identity and sales.** Integrate Worker 4's 07 and 08 changes, including pending-slot choice, stale release and save acknowledgement. Check the wallet, inventory and active family separately after restart.
3. **Learning and completion.** Keep the assistance lifetime, first independent review transfer and pre-test refresher here alongside Worker 1's corrections and evidence thresholds. Apply their 03 fix at 997526c3. Preserve Worker 3's changes to paths/link, map and exam indicators, and put the canvas guard in the single engine constructor. Keep the completed-board flags alongside Worker 2's game changes. The general win guard covers all Session.finish decisions. Only the three indicated games additionally declare victory before that call. Other scenes can still require a last hazard or a boss. Do not pay a manual game simply for reaching a score.
4. **Receipts.** Integrate 42011e7b in full for 02, 05 and 06. Resolve 12 at the moved checkSet, and confirm exactly one delivery after a second restart. Preserve the original first-chest behavior. Keep 11 and 15 eligibility filters in the same bundle.
5. **Release gates.** Check all consumers after conflict resolution. Personal evidence is in docs/test-evidence-4b/repair, original probes and replay instructions in scripts/inspect/test-4b/README.md. Red integration probes indicate actual remaining work or a changed prerequisite. Do not convert an unreached outcome into a pass.

### Changed production files

Within src/quest, the changes are EngageUI.tsx, Meet.tsx, QuestApp.tsx, engage/bridge.ts, engage/director.ts, engage/mastery.ts, engage/rewards.ts, engine.ts, games/brain.ts, keep.ts, lesson.ts, pack.ts, paths/link.ts and store.ts. No new production dependencies, data files, UI strings or assets. No change to the recording inventory. The build allows the project's missing voice clips for local testing.

### Exact verification

Use the personal checkout or the integrated candidate. Linux, UTC. Bun and the existing build toolchain, Python 3, Node with Playwright, sharp, Chromium and WebKit. The local browser runner checks the response bytes against dist-quest. Store the disposable profile data outside the checkout.

```sh
bun install
ALLOW_MISSING_VOICE=1 bash scripts/build-static.sh
python3 -m http.server 8215 --bind 127.0.0.1 --directory dist-quest
```

In a second shell in that checkout run the following. If using a separate WebKit distribution set WK_BIN to its runner. Use the README repair section for the full color-detector comparison.

```sh
export TZ=UTC OUT=$(mktemp -d)
P=scripts/inspect/test-4b/repair
node_modules/.bin/tsc --noEmit
bash "$P/suite.sh"
bash "$P/run.sh" second/rollback.cjs second/through.cjs second/correction.cjs second/placement.cjs repair/return.cjs repair/end.cjs second/finishSet.cjs
PLAN='[[0,0,211],[1,0,218],[0,1,225]]' OUTPUT=finalRestore bash "$P/run.sh" second/rollback.cjs
READ_LABEL=1 OUTPUT=railCaption PLAN='[[455,"pixels",[]],[455,"pixels",[]],[455,"pixels",[]]]' bash "$P/run.sh" second/rail.cjs
node "$P/check.cjs" rollback finalRestore input end chest railCaption
node "$P/visual.cjs" review
bash "$P/run.sh" calendar.cjs exam.mts dailyGear.cjs held.cjs identity.cjs second/loss.cjs second/rescue.cjs
OUTPUT=direct PLANS='[[0,2340,true,165,"direct"],[0,240,true,169,"direct"],[0,2370,true,171,"direct"],[0,2400,true,178,"direct"]]' bash "$P/run.sh" second/lateStore.cjs
bun "$P/integration.mts"
for gate in wins direct gear; do node "$P/check.cjs" "$gate"; done
```

### Secondary review

No change to authorized replay money, the nondecreasing peak display, exam difficulty or the existing daily allowance of new words. The long-term assisted-only and low-accuracy simulations showed a backlog, not a demonstrated permanent lock. Do not grant a success for a correction to clear it. Re-evaluate the oldest ungraded wait after integrating the other scheduling changes. The seven-day retention clock can precede qualification as known. A stricter rule would be a curriculum decision. The original timing samples did not prove a continuing leak. Harness-only armory overlay errors, skipped audio and incomplete scene traces remain insufficient evidence. No earlier failed automation has been treated as a successful human journey.

## Final evidence review

The final combined build passed the TypeScript check and the targeted module suite. The 5,000 real slots, 2,495 synthetic preferences and 195 station cases are eligibility probes. The browser runs use the local compiled build. No family data or new media were used.

* 19 passed three more sequences on the combined build. The original five and the three follow-ups retained the original balance and 96 cards after two restores and a restart.
* 11 and 12. All nine first, daily and craft combinations across three stations retained the last card, one plaque, 30 miles and 30 points. Only the three first chests delivered equipment. The failed gear gate is intentional evidence of unresolved integration.
* 15. A pixel-only pilot missed one of three sentences by playing the wrong last picture. All three reruns using the visible caption earned a listed card after restart. No synthetic award on 14 forced order hits. A compensation grants the price of a common craft for a previously invisible phrase or order card. Existing awards and the actual learning records are retained.
* 01 and 16. Three narrow ring pilots failed to reach a decision. With a wider tolerance three of six completed including the wait control. The unassisted reader completed four of four including the wait control. Both types paid exactly once. In additional short browser checks Simón levels 1 and 5 and Bandejas level 5 registered 3, 3 and 4 correct taps respectively with no extra independent credit. A Conecta pilot mistook a focus border for a cable. Requiring a stronger continuous signal yielded three correct connections on one hint and no independent credit after reopening. These partial boards are not victories.
* Regressions rejected stored broken observations for 09, 18, 19, the learning group, the input group and card eligibility. See [reduced evidence](https://github.com/jatr3vin0/Palabra/blob/1a04954dfec8f4454c68b19ff80f2120f39f2dfc/docs/test-evidence-4b/repair/results.json) and [replay instructions](https://github.com/jatr3vin0/Palabra/blob/1a04954dfec8f4454c68b19ff80f2120f39f2dfc/scripts/inspect/test-4b/README.md#repair-verification). The checks separate unmet scoring prerequisites from incorrect game results.
* Timing. Second investigation about 92 active minutes before suspension. Closeout, repairs and verification about 29 further minutes. No test of another worker's integrated code or physical phone. No production merge.
