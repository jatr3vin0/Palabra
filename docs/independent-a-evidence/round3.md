# Third engineering round

The request for one additional review came after the two original rounds. The [review and exact integration steps](../ENGINEERING-A.md) identify the four commits. I used synthetic profiles, disposable origins, Chromium and WebKit, and a static production site on 127.0.0.1 port 8217. All fault injection was limited to fixtures. The comparison starts at `ffae59a4ca52a8562902c7fec85002fd5ce0012d`. The final code and test revision is `455bbfb7a0349684c6ddc9c5cd6018c04d71ee5b`.

## Progress and profile boundaries

The new handoff test runs the real storage modules and real IndexedDB. One writer experiences quota errors, another realm reads before or after a specific commit and a separate reader reopens the data. The visible picker runs the built app. The archive test switches children synchronously after starting the backup, before its database callbacks. The retry test releases the real retry callback after another page has read the old balance. The control writes unrelated newer data to the original storage key.

| Adverse order | Observed before the corresponding repair on both engines | Repaired result on each engine |
|---|---|---|
| Picker waits on child one while child two buys a belt upgrade | Tier 2, 70 coins | Tier 3, 15 coins |
| Older reader selects child two and tries to save 71 | Accepted, reopened at 71 | Refused, reopened at 15, child one still at 217 |
| Switch during backup while displacing an older archive | 913 appeared in child two's list and the progress marker went to child two | Child one's list contains 217 and 913. Child two has neither archive nor marker |
| Open after a claim but before a retry, single save | New primary 15, stale reader replaced it with 71 | Stale save refused, reopened at 15 |
| Same timing with a group and no journal space | Same overwrite | Same protection |
| Interrupt a second reward before the first debit reaches the database | 70 coins, day 9 | 9 coins, day 9 |
| Save another edit after the first event | 70 coins, day 10 | 15 coins, day 10 |
| A genuinely newer independent edit supersedes an unfinished note | 70 coins, day 14 | Same outcome, no obsolete note |

Three fresh contexts per scenario per engine, eight assertions per trial, 48/48 passed. Delays before the animal tap were 40, 87 and 134 ms. Trial two used landscape and disabled BroadcastChannel. Portrait was 360 by 640, landscape 844 by 390. I inspected the [portrait](r3-cat-portrait.jpg) and [landscape](r3-cat-landscape.jpg) maps. Both show Gato and 15 coins. The legacy journal inspector passed all five cases, including a truncated note and another program's later save. Existing keep, full-phone and players inspectors passed 24, 20 and 22 checks respectively during the repair. The subsequent archive change passed the dedicated switch test and the final 32 storage and 16 handoff checks.

The original three fields in a journal row remain. A fourth optional array holds fingerprints of known intermediate values if another edit arrives before delivery. A genuinely different value cancels replay. A backup captures its original player before the first await. Each tab remembers the revisions seen when reading all slots. The picker uses the existing reload path only for a stale choice. Overflow writes also announce successful commits, because changing IndexedDB alone sends no storage event.

## Offline delivery

| Fault delivered with HTTP 200 | Original behavior on both engines | Repaired result |
|---|---|---|
| Program URL returned empty JavaScript | New empty module selected, no game | Previous complete module and 719 coins |
| Valid JSON with an empty narrator object | 25 bytes online and offline | 1,126,000-byte working list retained |
| Empty audio and JSON error for picture | 0 and 23 bytes persisted across reconnection | After reconnect, 7,149-byte recording and 11,482-byte picture |
| Offline audio range after that delivery | HTTP 416 and 0 bytes | HTTP 206 and exactly 13 bytes for 5 through 17 |

The test also kept the HTML fallback, interrupted upload, portal, offline restart and reconnect cases. Three runs per engine gave 60/60 assertions. Trial two omitted Content-Length on the empty responses and used landscape. A separate disposable installation passed nine PWA checks including real offline playback of a 0.484625 second clip, both audio ranges, cached games and a road, a previously unopened game and byte-for-byte replacement. The worker does not decode every media file. Nonempty corrupt media with a plausible type, or a plausible but incomplete nonempty voice map, may still require content verification.

## Testing the verdict

The new reports fixture runs the real quality CLI in a disposable Git repository. Two fresh jobs first produce valid reports. Corruptions are introduced after execution. The original merge accepted an unknown status, missing count, 1 of 3 with a lowered self-reported minimum, a failure inside a pass, a wrong local plan, mixed full and deep runs, and different source contents at the same commit. It also reused the one-case cache. The revised runner rejected all seven bad combinations, reran the damaged cache and reused the resulting valid evidence. A valid reversed pair passed and an existing duplicate check remained red. The fixture passed 11/11. The existing runner self-test passed 28/28.

One check passed only on retry in the 19-check pass. The recording inspector saw the old 5,805 bytes twice before receiving 7,149. I instrumented a disposable service worker response with the build identity. Four of five trials reported an update before the new worker took control. In trial one the test declared activation at 3,131 ms. The old worker served at 3,570 and 4,550 ms. The controller changed at 4,846 ms. The replacement arrived at 5,172 ms.

On the installed Playwright 1.66.1 a minimal asynchronous wait whose predicate always returned false resolved to false in 45 ms despite a 550 ms timeout. The same pattern appeared in the installation inspector and the manifest cache wait. The shared helper now polls evaluated values and asks the actual controlling worker for its identifier through a test-only message. The app worker does not expose this probe. A disposable control with the corrected timing but only a length comparison accepted a 7,149-byte zero-filled response. The final check accepted 3/3 deliberately slow installations and rejected 3/3 wrong clips of the expected length. It reads all three replacements without retrying the bytes.

## Production and performance

The production build ran the 5,000-word check with zero problems. Vite still reports large chunks. Build `de5878ca85` has 14,855 files. The six shell files, worker and voice list served on 8217 all matched disk. The main program grew by 892 bytes. The worker grew by 1,476 bytes. Picture and sound fingerprints were unchanged. I ran the existing seeded profile on the earlier program and then on this candidate. The comparison used the earlier build cache `1f00d826e5`, whose normalized program fingerprint `1d43ceb234d5f527` matched the original branch tip. The candidate fingerprint was `5b949d2fbc1d8f15`.

| Paired Chromium sample, 12 cycles | Earlier branch | Third round |
|---|---|---|
| Heap MB after 4, 8 and 12 cycles | 16.5, 18.5, 18.8 | 16.5, 18.4, 18.8 |
| Documents, nodes, listeners throughout | 1, 552, 245 | 1, 552, 245 |
| Frame interval p95 in ms by block | 67, 17, 17 | 67, 17, 17 |
| Worst interval in ms by block | 383, 33, 67 | 283, 33, 67 |
| Requests by block | 102, 6, 5 | 102, 5, 5 |
| Median and slowest backup in ms | 2 and 79 | 2 and 17 |
| Final local characters | 77,442 | 77,231 |

The independent first sample of the revised program ended with a 33 ms p95 and a 20 ms slowest backup. The paired run did not repeat the slower frame interval. These measurements support stable resource use. They are too small for a speed claim.

## Confirmation and overlap

* At `c1fb5c65` the targeted runner passed 19/19 in 203 seconds. The recording retry above triggered the last inspector correction. It covered the independent checks, actual journeys, reward accounting, Worker 2 armor feedback and notices, type and save checks.
* At `455bbfb7` the final targeted runner passed 10/10 in 59 seconds without a retry. Both browsers ran. The production files were unchanged after `ca3cd79d`. [The compact run record](round3-checks.tsv) lists the two selections, case counts and retry.
* Claude's integration moved from `2a314184` to `168d1d5d` during this review. None of the four production files had an overlapping change. Codex B's completed version `b2fe885f` was in the latter. I applied the production changes and adapted quality proposal to a disposable archive, built it and type-checked it. Build `5bd0f11e96` had 14,857 files and all eight served-file comparisons passed. The first comparison passed 79 assertions across handoff, storage, updates and reports. After the last inspector correction the reports, recording and update fixtures passed 33 assertions on that copy. These counts overlap. A separate clean Git index reproduced all 15 resulting files exactly using the report instructions.
* Full and deep release acceptance, physical iOS, destructive device power cuts and comprehensive content reviews belong to the integrated candidate. A successful recovery still requires at least one usable durable record. The targeted checks cannot guarantee progress through an immediate kill before any write commits, storage eviction, or concurrent writers if every coordination mechanism fails.

### Reproduction

Run from the project root with the project's build dependencies, Chromium and WebKit installed. Serve dist-quest on 127.0.0.1 port 8217 for the handoff and profile commands. The update and recording fixtures start their own disposable servers. Use a free port for the latter when running it separately.

```sh
bash scripts/build-static.sh
QUEST_URL=http://127.0.0.1:8217/ REPEAT=3 node scripts/inspect/independent-a/handoff.mjs
QUEST_URL=http://127.0.0.1:8217/ node scripts/inspect/independent-a/profile.mjs
OWN_PORT=0 REPEAT=3 node scripts/inspect/independent-a/update.mjs
node scripts/inspect/independent-a/reports.mjs
node quality/run.mjs quick --only 'registry,types,save-heal,new-recording,independent-recording,independent-update,independent-storage,independent-handoff,independent-reports,self-test-runner' --site dist-quest --fresh --lanes 2
```
