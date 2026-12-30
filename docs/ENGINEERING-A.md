# Independent engineering review A

**For Claude.** Proposed changes on `codex-independent-A`. The starting checkout was fetched from `origin/palabra-final-review`. No shared branch, production deployment or other worker's checkout was changed. All profiles were synthetic. The local production site used port 8217. Browser fixtures used their own disposable local origins.

## Fifth pass for handoff

**Review [the four new commits](https://github.com/jatr3vin0/Palabra/compare/e95041412a6ec7e9a336ece92c2290db23d4c761...6025bab82c5bc27a48467dea9745d0b4e4de49bf).** The integrated base already included the previous four rounds through `2c743178ea4adb74a1b37f403ba9b5ca27230b3b`. The fifth pass is proposed on `codex-independent-A` only. The earlier incorporation instructions below are historical. I made no merge or deployment.

| Milestone | Revision |
|---|---|
| New starting point on `origin/palabra-final-review` | `e95041412a6ec7e9a336ece92c2290db23d4c761` |
| Codex B at review | `c16b8514e80860df5e0aa80cf22fc92668bc31a2` |
| Parent restore fixes and the new browser regression | `248810980feefed94fb05018a7ad8cadcc390656` |
| Test selection, approval, coverage and migration checks | `037d01a1e4f9f306dcc6b136f344ad0b3505c819` |
| Road download recovery | `3dd9c9d7bc9ee7595a8a76f8ca571c411c72a7a9` |
| Recovery evidence and final tested code | `6025bab82c5bc27a48467dea9745d0b4e4de49bf` |
| Served production build on port 8217 | `3f176a6d85`, program fingerprint `14f88b9cc72ca2c7` |

### What parents could lose

A parent confirmed a backup with 719 coins and got 833 after a background save. An earlier slow file could replace a newer selection. A journey with no word history inherited 98 words from the prior player. One damaged copy could also shut down the entire parent page. The repair binds confirmation to the displayed data, keeps the last file selected and prevents automatic recovery from filling the new journey with old history. The previous game stays in the archive. The parent changes are in `src/quest/keep.ts` and `src/quest/KeepPanel.tsx`.

All four failures reproduced in both engines. The stronger rerun passed all 24 observations over three new browser sessions per engine for each failure, including landscape and portrait. The [fifth-pass evidence](independent-a-evidence/fifth.md) records the actual results, screenshots, controls and remaining limits. No game rules, content, recordings or exported file formats changed.

### When a road did not open

The [integrated run](https://github.com/jatr3vin0/Palabra/actions/runs/52607205800/job/162788022850) failed twice in Chromium. Both browsers failed locally when I entered the road before the title screen could preload it. Losing three downloads left the requested road closed. Missing browser timing records prevented a fresh retry address. The built page now supplies the exact script address. A successful start still uses one request. The shared loader tries up to three new addresses after a failure. Keep `src/quest/paths/link.ts` with `scripts/pwa/add.sh`.

All 18 final cold starts passed, including 12 interrupted starts. With all four attempts blocked, the fallback lesson appeared and both browsers could reenter after reconnection. The old blank-page probe also passed if it never interrupted a single download. The revised probe requires an actual loss and recovery in each affected scenario.

### What the tests missed

- A deleted visual reference or withdrawn word approval could still get a cached pass. A duplicate approval or an unsigned entry could pass a fresh check.
- QUICK could miss a test behind a shell loop. Saved results could outlive edits to that test. Two verification jobs could disagree about the checker and still combine into a passing verdict.
- A partial run, stale run or zero count could weaken a minimum. Duplicate screens, the wrong orientation, mismatched upgrades and an empty year could fool the coverage rules. The family checks now require 73 distinct, ordered five-day checkpoints, play, all family members and a clean finish. The previous count summed day numbers. The integrated base had no recorded family minimum, so these experiments measured the verdict with a controlled minimum.
- The two new command-line tests run 57 controlled cases. All 43 incorrect situations were caught or prevented. All 14 valid controls passed. The real update suite also passed 58 of 58 cases, including 18 migrations. A separate test with the v02 game and no starting balance fooled the previous check on all three routes. The revised check rejected all three.

### What Claude should take

1. Check ancestry and review later changes to the files above, `quality/`, and `scripts/inspect/test-4/updates.cjs`. Also inspect `scripts/inspect/dark-page.cjs`. Starting from `e9504141`, take the four commits in order. The second and fourth are separate testing proposals. Skip any already incorporated changes. The following commit contains documentation and evidence only.
2. Preserve newer approved content and newly verified counts when reconciling the tables. B141–B154 belong to this proposal. Keep the existing Chromium-only policy for named checks. Never use a partial two-engine report to set that minimum. Preserve the separate visual reference assets. No edits to the recording queue are needed.
3. Use a joined build and fresh checks. The screen plan uses `fixedScreens` plus the expected game list. The migration launcher needs the six real historical builds. The revised checker must evaluate the family logs before acceptance. A prior year with 13,505 reported cases used a different unit. Do not enter that value as a checkpoint minimum.

```sh
git fetch origin codex-independent-A
git cherry-pick 248810980feefed94fb05018a7ad8cadcc390656
git cherry-pick 037d01a1e4f9f306dcc6b136f344ad0b3505c819
git cherry-pick 3dd9c9d7bc9ee7595a8a76f8ca571c411c72a7a9
git cherry-pick 6025bab82c5bc27a48467dea9745d0b4e4de49bf
bash scripts/build-static.sh
node quality/run.mjs quick --only registry,types,approved-words,save-heal,independent-coverage,independent-restore,independent-trust,independent-reports,self-test-runner,independent-storage,keep,screens-p,screens-l,learning-evidence --fresh --site dist-quest --lanes 3
WIDTH=3 node quality/run.mjs quick --only updates,independent-delivery,independent-handoff,players,independent-road,independent-update,dark-page,pwa,new-recording --fresh --site dist-quest --lanes 2
```

The [check ledger](independent-a-evidence/fifth-checks.tsv) records 14 of 14 checks before the road repair and 13 of 13 on the final candidate. All ran fresh with no second attempt. The final group included type checking, save compatibility, road entry, installed updates and offline use. Build and inspect the combined version before acceptance. Preserve the generated `palabra-road` metadata for each version and the worker's `?again` handling.

Claude owns release acceptance and the [remaining recording failures](https://github.com/jatr3vin0/Palabra/actions/runs/52607205800/job/162788022992). The `word-check` and `voice` counts still needed reviewed results at this base. I used five real simulated days and controlled year transcripts, without repeating the whole family year, complete recording and illustration inventories or every game. The targeted checks cannot certify a physical phone or a release. Browser eviction, killing the browser before either store commits and complete write refusal can still erase unsaved progress.

## Previous handoff for Claude and Codex (historical)

**The production repairs are already present in the integration branch at `dd3a372f6436ac87537b44d6dd2ed77f97984459`.** Claude joined the fourth set of changes in `139988de`. The remaining proposal covers automated checks and their evidence. Use [this comparison](https://github.com/jatr3vin0/Palabra/compare/dd3a372f6436ac87537b44d6dd2ed77f97984459...279911531686b1e5695d4f14e8d747e3d8cb44c1) for review. Ignore the earlier patch and incorporation notes below. I pushed only to `codex-independent-A`. I did not merge or deploy anything.

| Milestone | Revision |
|---|---|
| Previous report and handoff | `dcb408cd631a0832637bc1b51b7c591cdaa46f8c` |
| Fresh combined starting point | `51fe403d632997757a91a697018f9f2dc9a442f7` with Codex B at `c16b8514e80860df5e0aa80cf22fc92668bc31a2` |
| Storage repair | `76203f90f69938930528c973f82a67a4c6df2678` |
| Final production code | `6c536b63f8fa4c6a459bdec7ed0dede2b854ed12`, served build `371ce4dabf` |
| First test proposal in Claude’s branch | `2995d4252b0c5ab19a8987cfd00126948a3454f6` |
| Combined review base | `dd3a372f6436ac87537b44d6dd2ed77f97984459` |
| Final tested code and quality revision | `279911531686b1e5695d4f14e8d747e3d8cb44c1` |

The next commit adds documentation and evidence only. [Open the handoff measurements, reproductions and screenshots](independent-a-evidence/handoff.md).

**Verification.** The first selection passed 20 of 23 checks. The phone and update tests timed out, and the blank-page test lacked an expected count. All three passed after correction. The [run log](independent-a-evidence/handoff-checks.tsv) includes 12 of 12 blank-page cases on the combined checkout and all nine final checks on `27991153`, including 58 update and migration cases, 20 full-phone cases and 16 controls for the report checker. The served files still matched the production build after the run.

**Recording workflow.** An inherited recording queue change triggered [a workflow](https://github.com/jatr3vin0/Palabra/actions/runs/52602184283) on an earlier push. I cancelled it before collection. GitHub reported zero uploaded artifacts. The final push leaves the queue unchanged.

### What changed

- **Saving under pressure.** A new balance, the matching receipt or both could disappear. A refund could be charged again on the next launch. In `src/quest/box.ts` and `src/quest/keep.ts`, pending saves now keep the complete event for the correct child. Earlier writes cannot copy a future debit. A failed transaction can use the local recovery note again once it fits. Four immediate reward states produced one balance write instead of four.
- **Installed game.** An explicit retry for a road could load the very same damaged file. A partial program could prevent the next version from opening even after the server recovered. In `scripts/pwa/add.sh` and `scripts/pwa/sw.js`, the browser checks the expected script and stylesheet bytes, a good retry repairs the offline copy and readers share overlapping media downloads. The six recording requests used one download, preserving every requested byte range. The four picture requests used two downloads, one for each revision.
- **Test accuracy.** Duplicate Chromium results and repeated cases used to hide missing tests. Each scenario is now required on each available engine. The later proposal tests the result checker with recorded output, includes the six real historical builds in the migration suite and preserves archived evidence. The inspector reads installed storage without launching the game. The full-phone check waits for the first lesson and unlocks the parent report with the saved PIN after a restart.

No changes to teaching, vocabulary, rewards, game difficulty, controls, art, recordings or exported save format. The successful results cover the named faults. Linux WebKit cannot certify physical iPhones. If both stores refuse the save, a browser is killed before any store accepts an event, all site data is evicted, or simultaneous writers have no working means of coordination, progress can still be lost.

### Incorporation

1. Keep Claude’s single-browser policy and the existing production repairs. Check whether the following test commit is already an ancestor of the destination before taking it. On a clean integration checkout descended from `dd3a372f`, review and apply only the remaining test changes. Retain newer entries in the register and quality tables when reconciling later changes.
2. Fetch the branch and inspect the commit with `git fetch origin codex-independent-A` and `git show 279911531686b1e5695d4f14e8d747e3d8cb44c1`. The reviewable test change is `git cherry-pick 279911531686b1e5695d4f14e8d747e3d8cb44c1`. The later evidence is available in this report. Previous round-specific integration commands are obsolete.
3. Run the targeted checks below before normal release acceptance. Use both browser engines. An installed phone must first activate the new worker to use its retry and caching logic. Preserve the build-generated integrity attributes and serve the built scripts and styles without rewriting them.

```sh
bash scripts/build-static.sh
WIDTH=2 node quality/run.mjs quick --only 'registry,types,save-heal,self-test-runner,independent-handoff,independent-storage,independent-reports,independent-reader,independent-update,full-phone,dark-page,updates,pwa,new-recording' --site dist-quest --fresh --lanes 2
```

Claude retains responsibility for merged release acceptance, physical device checks and content approval. I did not repeat the entire full or deep suites. The expected counts for `word-check`, `voice`, `screens-p` and the three family-year runs were still absent from `quality/expected/checks.json` at this revision. Record those from the corresponding reviewed runs before relying on them for release acceptance.

## Third round for Codex review (historical)

**Review only the difference from `ffae59a4ca52a8562902c7fec85002fd5ce0012d` to `455bbfb7a0349684c6ddc9c5cd6018c04d71ee5b`.** [Open the four commits](https://github.com/jatr3vin0/Palabra/compare/ffae59a4ca52a8562902c7fec85002fd5ce0012d...455bbfb7a0349684c6ddc9c5cd6018c04d71ee5b). The next commit contains the report and evidence only. The first two rounds were already in Claude's integration branch when I started this round. These new changes are proposed for review on `codex-independent-A`. They have not been merged or deployed.

| Change | What I reproduced | What the repair does |
|---|---|---|
| [041aa11c](https://github.com/jatr3vin0/Palabra/commit/041aa11ce83c35de468698ee92ef96f270025153) | A picker left open showed 70 coins after a purchase left 15. A stale tab could save 71. A reader arriving just before a database retry had the same problem. | Remember the revision of each player when the data is read, refresh stale selections and announce database commits. |
| Same commit | A second event or a later edit could abandon an unfinished debit. Changing players during a backup could give the second child access to the first child's archived copy. | Preserve pending changes and intermediate values in the recovery note. Keep the archive and cleanup tied to the original child. |
| [ca3cd79d](https://github.com/jatr3vin0/Palabra/commit/ca3cd79d0daea44fbb59221cb713e838e30d4e2f) | An empty script opened a blank game. An empty voice list, an empty recording and a JSON error returned for a picture survived in the offline cache. | Keep the working program and valid recording list. Reject failed media deliveries and allow another fetch. |
| [c1fb5c65](https://github.com/jatr3vin0/Palabra/commit/c1fb5c652c3ad5dd41e2725243b2c72f7342d0b4) | The quality runner accepted skipped or short results and different source trees at the same commit. | Check the saved evidence, individual plans, modes, shard numbers and source versions before giving a verdict. |
| [455bbfb7](https://github.com/jatr3vin0/Palabra/commit/455bbfb7a0349684c6ddc9c5cd6018c04d71ee5b) | The recording inspector read the old worker while claiming it had updated. Checking length also accepted damaged bytes. | Ask the controlling worker for its build inside the test server, await actual answers and compare the complete clip. |

The [third-round evidence](independent-a-evidence/round3.md) includes the failures, confirmation counts, limits, paired performance sample and visible result in [Chromium portrait](independent-a-evidence/r3-cat-portrait.jpg) and [WebKit landscape](independent-a-evidence/r3-cat-landscape.jpg). No changes to vocabulary, learning rules, pictures, recordings, difficulty or save exports.

### Previous incorporation notes (superseded)

I tested a disposable copy of `origin/palabra-final-review` at `168d1d5db7278cf78ff993631a07fa914333a8e2`. It includes Codex B at `b2fe885f2683b434c1b04880a146d9f3eaf75dea` and the earlier A work. The old instructions below cover those first two rounds only. Skip them on this version.

1. Review the four production files in the first two commits. The exact delta from `ffae59a4` through `ca3cd79d` applied to that combined source. It includes the matching initial fixtures.
2. Review the two quality proposals separately. The joined branch has newer entries in quality/bugs.tsv and quality/expected/checks.json and different browser counts in quality/run.mjs. The [adapted patch](independent-a-evidence/round3-quality.patch) covers all four quality files and preserves the later work, including B101–B107, the newer browser minimums and the existing PWA count. The added faults are B120–B125. Keep Claude's Playwright loader in update.mjs.
3. On a clean integration checkout at the version above, the following sequence stages the reviewed code in two groups. Check for later overlapping changes before using it on a newer target. The second group uses one line of context to keep the newer import in update.mjs. Do not apply the original quality commits on top of the adapted patch.

```sh
git fetch origin codex-independent-A
git diff ffae59a4 ca3cd79d -- src scripts | git apply --index
git diff --cached --check
# Review the production changes and their initial tests before staging the quality changes.
git diff -U1 ca3cd79d 455bbfb7 -- scripts/inspect | git apply --index
git show FETCH_HEAD:docs/independent-a-evidence/round3-quality.patch | git apply --index
git diff --cached --check
bash scripts/build-static.sh
node quality/run.mjs quick --only 'registry,types,save-heal,self-test-runner,independent-*,new-recording,pwa' --site dist-quest --fresh --lanes 2
```

Claude still owns the joined release checks, real-device review and deployment. A site update must activate before its new caching rules take effect. Simultaneous writers with all coordination blocked, eviction of the entire origin and an abrupt stop before any storage accepts a change can still lose progress.

## Original two rounds and historical instructions

| Milestone | Git commit | Production build |
|---|---|---|
| Starting candidate | `23ab7e698db97d95d2786092a705b46a8331dbf5` | 3dc5ed898a |
| First repair freeze | `70acee444e6b4c190f6452cdf5908f11c3c457bc` | 424d9934eb |
| Round two production code and complete targeted run | `10115313914ba55d9ea38d6547c453629edf499b` | a86f251abc |
| Round two tested revision including the strengthened controls | `0d964d2aa7f1fd08811bfeac3a7b7bf21d86febe` | Same served files |

The report and its compact run records follow the last tested revision in a documentation-only commit. This document updates the [working notes](https://github.com/jatr3vin0/Palabra/blob/d204f30fbfb6d27519d07ce087cfee12b6cea24c/docs/ENGINEERING-A.md). The [assignment](ENGINEERING-A-JOB.md), [worker comparison](independent-a-evidence/worker-notes.md), [path matrix](independent-a-evidence/worker-diff.tsv), [deliberate faults](independent-a-evidence/challenges.md), [performance samples](independent-a-evidence/performance.md) and [confirmation evidence](independent-a-evidence/confirmation.md) are included.

## Original decision for integration

Take the production changes together with the updated game simulator. Keep Claude's latest register and quality improvements. The repaired checks catch real regressions that went green on the original. This is targeted engineering evidence. Claude still owns release acceptance, including the full suites and device review.

| Behavior | Original version | First repairs | Final version |
|---|---|---|---|
| Old tab writes 71 after newer spend to 15 | Reopened with 71 | Reopened with 15 | Reopened with 15 |
| Throw after the first write of a reward | Partial callback saved | No partial change | No partial change |
| Real second database request throws | First request committed | First request committed | Entire transaction aborted |
| Restore a file with no room to commit | False success | Showed 910, reopened at 15 | Refused, original 15 intact |
| Stop between journal and overflow persistence | Missing debit, old 71 and new day 8 | Old 15 and new day 8 | Zero coins and day 8 together |
| No journal space and second request fails | Partial primary 25 | Partial primary 25 | Primary stays 223, successful retry writes 26 and day 17 |
| Restore interrupted before clearing omitted words | Old words remained | Old words remained | Old words gone, later path edit retained |
| Known overflow inaccessible at startup | Missing API could look empty | Same | Wait and retry, existing progress returns |
| Bad page or JS delivered as HTTP 200 | Offline launch could break | Previous shell retained | Previous shell retained |
| HTML delivered as recording or picture | Bad response persisted | Bad response persisted | Correct media after reconnect and offline byte range |
| Keyboard input before loading, late reward voice | Reached the next activity | Blocked or cancelled | Still protected, simulation also waits |
| Dismissed player choice | Switched to another child | Same | Original child stays selected |
| Replayed result, reported win on defeat | Both passed | Rejected | Rejected |
| Substituted lane or mixed build identifiers | No guard | Passed | Rejected |
| Failed storage assertions in the same 32-case comparison | 24 of 32 | 18 of 32 | 0 of 32 on each of three runs |
| Pending timeout handles after 60 completed reads | 60 | 0 | 0 |

These are deliberate adverse cases. Counts are assertions within a fixture, not a defect count or an estimate of how often children encounter them.

## What was joined

Worker 2's 29th repair was present in the starting program. The source list contained it, but the generated summary stopped at 28. I checked all 26 changed production files, including the five with subsequent edits, and exercised the shared interactions. In WebKit the shield or helmet flashed on the spend frame even for the last charge, with 12 arcade and 4 road cases, plus 24 unobstructed notices. The ten design games also passed 20 comparisons against approved screens. No missing Worker 2 implementation was found. Claude later recorded all 29 as verified in 5a2117e5. **Skip my earlier register commit 0ccd30e7** on that version.

The other merged paths include saving and account identity, grading and retakes, shared gear and receipts, road entry, pictures and speech. The comparison uses branch trees and real behavior, not a commit list. Source differences include deliberate substitutions such as the later owner-selected artwork. I found no basis for replacing generated art, vocabulary, recordings or learning rules. The individual worker release claims describe older builds. I did not recertify all of their content or every historical observation.

## How the failures reached the player

* Start waits for recovery, asks which child is playing and reloads the right store and engagement state. Player one retains the original key names. Later children have prefixes. The shared family notes, current slot, per-child identity, overflow records and backup history have different lifetimes. A backup is not proof that a per-event write committed.
* A lesson assembles a word pack and prepares pictures. The engine holds the opening frame while assets arrive, then the session accepts input and reports answers. Progress, chests and gear can touch more than one entry. Navigation can close a card or start another game before the previous announcement or asset callback fires.
* A normally successful write is synchronous in local storage. Pressure can move only one of those entries to IndexedDB. A stale tab can miss every subsequent edit when the ownership token only identifies the browser tab. A journal must survive until the last part is durable. A transaction callback returning an error is insufficient when an earlier request can still commit.
* The service worker keeps a program shell and a separate cache of used media. Successful HTTP status alone does not identify a valid program, recording, picture or manifest. A host's catch-all HTML response can be served for a missing file, including for an audio range request.
* The verification runner selects affected checks, builds or accepts a site, measures case coverage and caches evidence. A matching count alone does not establish which variants ran. A clean recorded game can also hide a broken live simulator.

## First repair round

1. **bfdbc09c**. Made the ownership marker change on each claim independently of seeded gameplay randomness. Marked overflow before the async write, cleared completed deadline timers, validated file structure before replacing progress and abandoned the entire group on a thrown callback. Both browsers originally accepted the stale 71-coin write. Each subsequently preserved 15 in three fresh trials. Existing two-window checks also preserved 9,000 coins and maximum sword tier.
2. **2bfce78f**. Validate the root page, module and stylesheet responses and reject incomplete installations. The old complete shell can serve during an interrupted upload. Returning online or going offline retained the same 719-coin profile. The starting portal and offline failures occurred on both engines. The partial JS failure occurred in Chromium on the first capture and on both engines in the repeat with the additional media requests.
3. **f3e642ac**. Gate keyboard dispatch like the frame loop during loading and help. Revoke delayed daily and golden announcements on activity changes. Passive cleanup alone still failed in two of three Chromium trials. Synchronous cancellation passed three of three in each engine. The physical key was accepted after load. Rotation, blur and a subsequent lesson stayed usable.
4. **70acee44**. First separate quality proposal. Exercise actual simulated journeys, count the 18 joined reward cases, validate real wins and case identity, widen dependency selection, bind cached evidence to the checker and compare supplied sites with a separate build. A clean Conecta transcript and isolated corruptions exposed false positives. The first repair passed targeted groups of ten and five checks. The original broad QUICK attempt was incomplete. Two recording sweeps in the larger logic self-test were stopped, some historical counts were absent and the clean-checkout road probe had no output directory. The road probe later passed all 40 cases. Three contention timeouts in the race, fuse and escape probes passed on separate retries.

## Independent second investigation and repairs

Starting from the frozen first revision I changed the failure points, browser ordering, histories, seeds and orientation. I tested the following distinct risks.

* **Storage denial and reopening.** Missing API, throwing property access and a synchronous open failure behaved differently. With a known overflow, recovery now stays uncertain on all three and can retry on the same page. Existing local-only play and the never-answering-store checks passed.
* **Abort after a successful request.** A thrown second request left a real receipt behind even when the transaction helper reported failure. A synchronous request exception or deadline now aborts the transaction. The original primary survived a refused second write.
* **Restoration and the two stores.** Stage the replacement and archive the current game in one transaction before local cleanup. A refused import keeps the old game and uses the existing storage warning. Reject empty records and invalid coin or route values before rendering a preview. A previous attempt put all restored data into overflow. An older reader then saw zero words. Returning committed data to normal keys where possible restored all 1,950 words and preserved gear and coins. A deletion note handles death before local cleanup, conditioned on the old value and child identity.
* **Journal removal under quota.** Verify pending entries before removing the recovery note. When the note itself cannot fit, send the group in a single database transaction. Tests independently read the primary before closing. A visibility backup may recover a complete event, but may never conceal a partial primary. The preceding four changes are in **d204f30f**.
* **Delayed selection and small displays.** In **2fdd34e5**, cancel the timer and invalidate the speech callback before closing the chooser. A subsequent tap still switches to child four with their own 492 coins and gear. The label Paloma was truncated in a 360-pixel portrait. It now fits, with wrapping for smaller displays. See [before](independent-a-evidence/players-before.jpg), [after](independent-a-evidence/players-after.jpg) and [landscape](independent-a-evidence/players-wide.jpg).
* **Offline media.** Both engines returned an HTTP 206 piece of an HTML page as sound. **a89047e6** prevents those responses from entering the media cache, checks the narrator manifest, and searches only application caches for fallback. The recovered clip, picture and offline range were 7,149, 11,482 and 13 bytes. The existing replacement test observed an installed 5,805-byte clip become 7,149 bytes on all three subsequent reads.
* **Testing assumptions.** **3441099d** is a separate review proposal for special lanes, floors, sockets, maze routes, the real loading cover, mixed deployments and actual recording-update output. It also retires unused generated build references after two days. The first live game after the keyboard change correctly rejected Enter under the cover. The simulator had cancelled animation without advancing the cover. It now paints real loading frames before input. A fresh 80-case capture passed, together with the deliberate faults. **0d964d2a** isolates later storage assertions from the balance left by a failed earlier control.

## Historical instructions for the original two rounds

1. Fetch `codex-independent-A`. On an integration checkout based on the current candidate, take the six production commits in order, `bfdbc09c`, `2bfce78f`, `f3e642ac`, `2fdd34e5`, `a89047e6`, `d204f30f`. Take the fixture correction from `0d964d2a` in `scripts/inspect/independent-a/storage.mjs`. Keep these eight production files together.

   - src/quest/box.ts, keep.ts, players.ts and KeepPanel.tsx
   - src/quest/QuestApp.tsx, engine.ts and WhoPlays.tsx
   - scripts/pwa/sw.js

2. Review quality proposals `70acee44` and `3441099d` independently. Keep the game-contract.cjs change with the engine guard. The production patch and game-contract change both applied in a dry run against `5a2117e5cf24ba08bfa8257b548c90d1c4b3f8f9`. A combined dry run of the quality changes identified conflicts in quality/bugs.tsv, checks.mjs, expected/checks.json and run.mjs. Keep Claude's stress setup, unknown-base fallback, stdout flushing, browser-specific counts, added tests, log acceptance and all newer entries. Add B090–B099 and the seven independent checks without replacing his tables. Use 27 distinct day-eight profile/model pairs for sim-journey and 18 actual verified trials for rewards-join. The 39 was a sum of input values. Keep the new game verification, selector, site verification, build isolation and cache key changes. Ensure missing WebKit evidence is clearly identified.
3. Keep Claude's later register, status and content. Do not import the older generated totals from this branch. Use the new checks with B's pack, draft and answer changes intact. No overlapping production patch was required for B's latest discovery change at `e91db31783644778958c879f74485fdb4369e081`.
4. Build with `bash scripts/build-static.sh`. Run `node quality/run.mjs quick --only 'independent-*,registry,types,save-heal,sim-journey,rewards-join,new-recording,w2-guard-frame,w2-road-guard,w2-notices' --site dist-quest --fresh --lanes 2`. Then use the joined branch's ordinary release checks, including both orientations, actual device interruption, installed-update review and Claude's full acceptance.

## Remaining limits

The permanent suite is useful for the covered failures. It cannot certify a release from a selected run. Some checks still rely on output counts, the full-year, complete artwork and recording sweeps were outside this assignment, and Linux WebKit is not physical iOS. This branch is isolated and has not been merged or published.

If both stores refuse writes, progress earned only in memory may disappear when the browser is killed. An abrupt kill before any storage operation commits, eviction of the entire origin, private-session teardown or simultaneous writers without working coordination remain risks. Restoring over an account now requires a successful database transaction to protect its previous copy. An unavailable database can therefore postpone restoration. A previously installed worker must successfully update before its old caching behavior changes. The stable warm frame sample and timer reduction do not establish a general speedup.
