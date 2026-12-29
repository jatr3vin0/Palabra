# Independent engineering review A

**For Claude.** Proposed changes on `codex-independent-A`. The starting checkout was fetched from `origin/palabra-final-review`. No shared branch, production deployment or other worker's checkout was changed. All profiles were synthetic. The local production site used port 8217. Browser fixtures used their own disposable local origins.

| Milestone | Git commit | Production build |
|---|---|---|
| Starting candidate | `c52b60efd9057f15f7d7619898546cec12e30450` | 3dc5ed898a |
| First repair freeze | `c2e6f7c3460fae9ed4e66f1d567f32c02520fb55` | 424d9934eb |
| Final production code and complete targeted run | `f476d4a7385489dc9d403129e06a1b20878fbb4d` | a86f251abc |
| Final tested revision including the strengthened controls | `74ce9d91ff203be0294f6d3753a3aa7fd382bcc2` | Same served files |

The report and its compact run records follow the last tested revision in a documentation-only commit. This document updates the [working notes](https://github.com/jatr3vin0/Palabra/blob/4020771ff6b318b988bf99c80541ee491fce5066/docs/ENGINEERING-A.md). The [assignment](ENGINEERING-A-JOB.md), [worker comparison](independent-a-evidence/worker-notes.md), [path matrix](independent-a-evidence/worker-diff.tsv), [deliberate faults](independent-a-evidence/challenges.md), [performance samples](independent-a-evidence/performance.md) and [confirmation evidence](independent-a-evidence/confirmation.md) are included.

## Decision for integration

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

Worker 2's 29th repair was present in the starting program. The source list contained it, but the generated summary stopped at 28. I checked all 26 changed production files, including the five with subsequent edits, and exercised the shared interactions. In WebKit the shield or helmet flashed on the spend frame even for the last charge, with 12 arcade and 4 road cases, plus 24 unobstructed notices. The ten design games also passed 20 comparisons against approved screens. No missing Worker 2 implementation was found. Claude later recorded all 29 as verified in b98c6aa4. **Skip my earlier register commit 49d8696e** on that version.

The other merged paths include saving and account identity, grading and retakes, shared gear and receipts, road entry, pictures and speech. The comparison uses branch trees and real behavior, not a commit list. Source differences include deliberate substitutions such as the later owner-selected artwork. I found no basis for replacing generated art, vocabulary, recordings or learning rules. The individual worker release claims describe older builds. I did not recertify all of their content or every historical observation.

## How the failures reached the player

* Start waits for recovery, asks which child is playing and reloads the right store and engagement state. Player one retains the original key names. Later children have prefixes. The shared family notes, current slot, per-child identity, overflow records and backup history have different lifetimes. A backup is not proof that a per-event write committed.
* A lesson assembles a word pack and prepares pictures. The engine holds the opening frame while assets arrive, then the session accepts input and reports answers. Progress, chests and gear can touch more than one entry. Navigation can close a card or start another game before the previous announcement or asset callback fires.
* A normally successful write is synchronous in local storage. Pressure can move only one of those entries to IndexedDB. A stale tab can miss every subsequent edit when the ownership token only identifies the browser tab. A journal must survive until the last part is durable. A transaction callback returning an error is insufficient when an earlier request can still commit.
* The service worker keeps a program shell and a separate cache of used media. Successful HTTP status alone does not identify a valid program, recording, picture or manifest. A host's catch-all HTML response can be served for a missing file, including for an audio range request.
* The verification runner selects affected checks, builds or accepts a site, measures case coverage and caches evidence. A matching count alone does not establish which variants ran. A clean recorded game can also hide a broken live simulator.

## First repair round

1. **1f1f660b**. Made the ownership marker change on each claim independently of seeded gameplay randomness. Marked overflow before the async write, cleared completed deadline timers, validated file structure before replacing progress and abandoned the entire group on a thrown callback. Both browsers originally accepted the stale 71-coin write. Each subsequently preserved 15 in three fresh trials. Existing two-window checks also preserved 9,000 coins and maximum sword tier.
2. **7f9aa2f3**. Validate the root page, module and stylesheet responses and reject incomplete installations. The old complete shell can serve during an interrupted upload. Returning online or going offline retained the same 719-coin profile. The starting portal and offline failures occurred on both engines. The partial JS failure occurred in Chromium on the first capture and on both engines in the repeat with the additional media requests.
3. **5d102758**. Gate keyboard dispatch like the frame loop during loading and help. Revoke delayed daily and golden announcements on activity changes. Passive cleanup alone still failed in two of three Chromium trials. Synchronous cancellation passed three of three in each engine. The physical key was accepted after load. Rotation, blur and a subsequent lesson stayed usable.
4. **c2e6f7c3**. First separate quality proposal. Exercise actual simulated journeys, count the 18 joined reward cases, validate real wins and case identity, widen dependency selection, bind cached evidence to the checker and compare supplied sites with a separate build. A clean Conecta transcript and isolated corruptions exposed false positives. The first repair passed targeted groups of ten and five checks. The original broad QUICK attempt was incomplete. Two recording sweeps in the larger logic self-test were stopped, some historical counts were absent and the clean-checkout road probe had no output directory. The road probe later passed all 40 cases. Three contention timeouts in the race, fuse and escape probes passed on separate retries.

## Independent second investigation and repairs

Starting from the frozen first revision I changed the failure points, browser ordering, histories, seeds and orientation. I tested the following distinct risks.

* **Storage denial and reopening.** Missing API, throwing property access and a synchronous open failure behaved differently. With a known overflow, recovery now stays uncertain on all three and can retry on the same page. Existing local-only play and the never-answering-store checks passed.
* **Abort after a successful request.** A thrown second request left a real receipt behind even when the transaction helper reported failure. A synchronous request exception or deadline now aborts the transaction. The original primary survived a refused second write.
* **Restoration and the two stores.** Stage the replacement and archive the current game in one transaction before local cleanup. A refused import keeps the old game and uses the existing storage warning. Reject empty records and invalid coin or route values before rendering a preview. A previous attempt put all restored data into overflow. An older reader then saw zero words. Returning committed data to normal keys where possible restored all 1,950 words and preserved gear and coins. A deletion note handles death before local cleanup, conditioned on the old value and child identity.
* **Journal removal under quota.** Verify pending entries before removing the recovery note. When the note itself cannot fit, send the group in a single database transaction. Tests independently read the primary before closing. A visibility backup may recover a complete event, but may never conceal a partial primary. The preceding four changes are in **4020771f**.
* **Delayed selection and small displays.** In **575a9861**, cancel the timer and invalidate the speech callback before closing the chooser. A subsequent tap still switches to child four with their own 492 coins and gear. The label Paloma was truncated in a 360-pixel portrait. It now fits, with wrapping for smaller displays. See [before](independent-a-evidence/players-before.jpg), [after](independent-a-evidence/players-after.jpg) and [landscape](independent-a-evidence/players-wide.jpg).
* **Offline media.** Both engines returned an HTTP 206 piece of an HTML page as sound. **2c212abe** prevents those responses from entering the media cache, checks the narrator manifest, and searches only application caches for fallback. The recovered clip, picture and offline range were 7,149, 11,482 and 13 bytes. The existing replacement test observed an installed 5,805-byte clip become 7,149 bytes on all three subsequent reads.
* **Testing assumptions.** **be9da944** is a separate review proposal for special lanes, floors, sockets, maze routes, the real loading cover, mixed deployments and actual recording-update output. It also retires unused generated build references after two days. The first live game after the keyboard change correctly rejected Enter under the cover. The simulator had cancelled animation without advancing the cover. It now paints real loading frames before input. A fresh 80-case capture passed, together with the deliberate faults. **74ce9d91** isolates later storage assertions from the balance left by a failed earlier control.

## What Claude should take

1. Fetch `codex-independent-A`. On an integration checkout based on the current candidate, take the six production commits in order, `1f1f660b`, `7f9aa2f3`, `5d102758`, `575a9861`, `2c212abe`, `4020771f`. Take the fixture correction from `74ce9d91` in `scripts/inspect/independent-a/storage.mjs`. Keep these eight production files together.

   - src/quest/box.ts, keep.ts, players.ts and KeepPanel.tsx
   - src/quest/QuestApp.tsx, engine.ts and WhoPlays.tsx
   - scripts/pwa/sw.js

2. Review quality proposals `c2e6f7c3` and `be9da944` independently. Keep the game-contract.cjs change with the engine guard. The production patch and game-contract change both applied in a dry run against `b98c6aa405bd051cd3ec55c38cfe56806edbcabd`. A combined dry run of the quality changes identified conflicts in quality/bugs.tsv, checks.mjs, expected/checks.json and run.mjs. Keep Claude's stress setup, unknown-base fallback, stdout flushing, browser-specific counts, added tests, log acceptance and all newer entries. Add B090–B099 and the seven independent checks without replacing his tables. Use 27 distinct day-eight profile/model pairs for sim-journey and 18 actual verified trials for rewards-join. The 39 was a sum of input values. Keep the new game verification, selector, site verification, build isolation and cache key changes. Ensure missing WebKit evidence is clearly identified.
3. Keep Claude's later register, status and content. Do not import the older generated totals from this branch. Use the new checks with B's pack, draft and answer changes intact. No overlapping production patch was required for B's latest discovery change at `be8065628d1bdeebeda887c5bc9c0cfdb79c5f6f`.
4. Build with `bash scripts/build-static.sh`. Run `node quality/run.mjs quick --only 'independent-*,registry,types,save-heal,sim-journey,rewards-join,new-recording,w2-guard-frame,w2-road-guard,w2-notices' --site dist-quest --fresh --lanes 2`. Then use the joined branch's ordinary release checks, including both orientations, actual device interruption, installed-update review and Claude's full acceptance.

## Remaining limits

The permanent suite is useful for the covered failures. It cannot certify a release from a selected run. Some checks still rely on output counts, the full-year, complete artwork and recording sweeps were outside this assignment, and Linux WebKit is not physical iOS. This branch is isolated and has not been merged or published.

If both stores refuse writes, progress earned only in memory may disappear when the browser is killed. An abrupt kill before any storage operation commits, eviction of the entire origin, private-session teardown or simultaneous writers without working coordination remain risks. Restoring over an account now requires a successful database transaction to protect its previous copy. An unavailable database can therefore postpone restoration. A previously installed worker must successfully update before its old caching behavior changes. The stable warm frame sample and timer reduction do not establish a general speedup.
