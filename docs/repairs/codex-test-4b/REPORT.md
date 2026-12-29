# Worker 4B · codex-test-4b

STATUS: IN PROGRESS

Starting production commit cb5114313fc8811db2dae185b7e0b58c53b890fd. First report d1329b19c9e68902fc3b43b926038d1e614b9397. Final code pending.

Total findings 19. Verified repairs here 1 so far.

Outstanding critical problems 09 and 18. Safeguard original child data before any restoration.

ARTWORK AND RECORDINGS REQUIRED: None identified by this work.

ACTION REQUIRED FROM CLAUDE: Coordinate the overlapping changes below before integration. All evidence in docs/TEST-REPORT-4B.md on the personal branch refers to the original production baseline. Other workers' source has been compared without reading their reports. No other worker's changes are merged here.

## Overlap register

Source comparisons only. No claim these repairs passed integrated verification. Paths relative to src/quest. Use D=scripts/inspect/test-4b and T=$D/second in a disposable checkout with the built server on 8215. Existing reproductions write evidence.

* 09 P0, 18 P0. keep.ts, box.ts, Start.tsx. Older overflow writes and late database startup can replace a newer player, progress and recovery copies. Worker 4 commit 921a643e changes ownership, fallback reads and recovery. Keep its revision guard, explicit unavailable state and retry logic together. Block signup until a successful read. Verify two-tab pressure and a delayed launch plus signup and visiting copies in both browsers. Run node $T/loss.cjs, node $T/rescue.cjs and the lateStore variants in README.
* 07 P2 and 08 P2. keep, players, store, bag and signup. A held release could acknowledge a rejected sale. A concurrent signup could reuse an unfinished slot. Worker 4's changes to stale(), claim(), newPlayer() and confirmSign() overlap both. Validate with node $D/held.cjs and node $D/identity.cjs. Ensure a long held release after the 1500ms refresh window also rejects success and either slot or sign collisions ask again.
* 02, 05, 06 P2. daily date rollback duplicate, camp threshold before exit, gear ignored by daily acknowledgement. Worker 4 commit 42011e7b changes daily, rewards, director, state, QuestApp to use paid dates, owed chests and gear receipts. Preserve all these changes. Test clock reversal, crossing 90 miles then leaving, and guaranteed seventh-day gear with restart. Also verify the direct set grant in 12 against the same gear receipt.
* 03 P3. The automatic goal skipped the exam report. Preserve the exam branch with ctx.manualEnd set on construction in games/exam.ts when resolving Worker 1 and 3 changes. Run bun $D/exam.mts and verify nonzero report frames for all five perfect runs and the fifteen near-perfect controls.

## Recovery repair

19 P0 · VERIFIED · 3126c484. keep.ts now allocates an unused time-stamped archive key inside the same IndexedDB transaction for erase and restore. Original minute precision caused a collision. Normal daily keys and existing readers are unchanged. 3/3 same-minute failures became 3/3 retained originals. Both spaced controls also retained them. Two Chromium and one WebKit challenge, one control per engine. Compare second/rollback.json and repair/rollback.json. Retain the archive helper when resolving Worker 4's keep.ts changes, including the separate aside and thin-copy paths it adds. Existing retention limit still applies. This does not recover data already overwritten.
