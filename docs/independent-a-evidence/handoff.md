# Handoff verification on the combined game

I fast-forwarded the isolated branch to the descendant of my previous tip. The source was `51fe403d632997757a91a697018f9f2dc9a442f7`, including the third rounds of A and B. I built that source before changing behavior. All profiles and storage were disposable. Browser engines were Playwright Chromium and WebKit on Linux. The production site used port 8217. Fault servers had separate temporary origins.

## Reproductions and results

| Scenario | Combined starting build | Intermediate check | Production candidate |
|---|---|---|---|
| Built program | afe2ebcd54 | 37a4ab1834 | 371ce4dabf |
| Journal too big, then edit balance or receipt | One member missing on disk and after reopen | Both preserved | 13 coins, day 8 or 15 coins, day 10 |
| Local space returns, then spend remaining coins | Both members missing | Preserved with database available | 0 coins, day 11, even if only local storage works |
| Transaction refused, edit only the balance | 13 coins, day 1 | Failed if only local storage recovered | 13 coins, day 8 |
| Independent write to 55, then refused combined spend | 15 coins, day 1 | 55 coins, day 1 | 55 coins, day 1 |
| Refund after a failed journaled debit | Follow-up investigation | Primary 70, reopened 15 | Primary and reopened 70 |
| Four immediate reward states | 4 writes of the balance and 8 failed journal attempts | 1 and 2 | 1 and 2 |
| Six overlapping audio requests | 6 full downloads | 1 | 1 |
| Four picture requests for two revisions | 2 downloads of each revision | 1 each | 1 each |
| Road with damaged cached script | 0 requests to retry address, no playable road, 26 bad bytes offline | Road recovered | Road recovered, all 1,075,619 bytes match offline |
| Damaged script with correct size and type on install | Activated damaged installation | Refused | Prior worker retained, failed shell removed |
| Next page offered before its complete script | Follow-up investigation | Blank even after the server recovered | Old page works, new page opens once complete, 719 coins retained |

The middle column records the point each problem was challenged, including temporary storage changes before the intermediate build. Each newly added fault was observed on both engines. These are controlled failures and request counts, not field prevalence.

### Saving

The old queue used the current memory value when an earlier write finally ran. It could copy a debit from a later transaction despite its receipt being refused. In the other direction, a delayed transaction could see a newer local edit as the value to delete. A request to erase, a refund and recovery of only the small store require different handling.

The failure fixture calls the production save functions, refuses specific local journal writes and database requests and allows other writes through. It suppresses visibility backups, reads primary data directly, closes the tab and reopens through normal recovery. It checks edits during the original call, after a microtask and after a real transaction has aborted twice. A second browser trial disables BroadcastChannel. Earlier stale-player, backup, choice and retry cases remain active.

Each engine passed 19 cases on each of three fresh trials, 114 observations. Eleven cases per engine are new. The primary and reopened state agreed, including a zero balance and an erased game. In a separate UI check the selected child had tier 3 and 15 coins, the sibling retained 217 and a stale edit to 71 was refused. The [WebKit map](handoff-player.jpg) shows the 15 coins after the map itself finished painting.

### Update and offline operation

The loader already used a new address after a failed road import. The installed worker discarded the query string, so a cache hit prevented the retry. The previous dark-page check blocks service workers and could not exercise this. The new check installs the real worker, damages its actual road cache and starts a road through the application. A healthy response must repair the unqualified URL for the next offline load. A server returning HTML or truncated JavaScript must leave a healthy copy intact. See [Chromium portrait](handoff-road-portrait.jpg) and [WebKit landscape](handoff-road-landscape.jpg).

The update fixture also supplies a new worker with a same-length corrupted script and observes the installation become redundant. A separate navigation presents the next page before its complete program is available, then supplies the right bytes at the same address. The build script supplies standard SHA-256 integrity metadata for the JS and CSS. The browser verifies those assets on installation and the current worker can check incoming pages before activation. Existing media and the save format are unchanged.

The cold-media server holds the first byte for 250 ms. The requests include an initial byte probe, a bounded range, a suffix, an open range, an unsatisfiable range and the full recording. The test checks exact bodies, status 206, 416 or 200 and range headers. Overlapping requests share a download. Each reader consumes its own response. Picture revisions keep separate keys. Rejection or settlement releases the outstanding request. No persistent media pool was added.

Each engine passed 18 cases on each of three fresh installations, 108 observations. The main page, its manifest, icon, stylesheet, main and road scripts, worker and voice manifest all matched the served bytes. The three generated integrity values matched the files. The site contained 14,859 files. Build identifiers vary by build time.

### Session measurements

Same Chromium harness, viewport 393 × 750, seed 74. Each set repeats practice, Conecta, blur, a card, returning to the hub and making a backup twelve times. The worker is disabled for this measurement so the separate network fixture measures the download optimization.

| After 12 cycles | Combined original | Candidate, three runs |
|---|---:|---:|
| Documents, nodes, listeners | 1, 552, 245 | 1, 552, 245 in every run |
| Heap after garbage collection | 18.8 MB | 18.8 MB each |
| 95th percentile frame interval, cycles 9–12 | 17 ms | 17 ms each |
| Requests in each warm four-cycle block | 5 | 5 |
| Median backup duration | 2 ms | 2 ms each |
| Longest individual backup | 4 ms | 34, 3, 3 ms |
| Local storage characters | 77,512 | 77,426 to 77,590 |

The cold first block varied. Its 95th percentile frame interval was 67 ms on the baseline and 133, 67 and 50 ms on the candidate. The isolated slower first backup and cold frame time did not recur. These small samples support the measured reduction in redundant work. They do not establish a general frame rate improvement.

## Quality controls

I replayed captured browser output through the actual quality CLI in a disposable evidence folder. I kept the result count the same while replacing WebKit with a second Chromium run or replacing the last WebKit case with an earlier one. The earlier checker accepted both changes for each check. The revised checker requires each browser and scenario, with separate initial and reconnected visits. The minimums increased from 16 to 38 for handoff and from 20 to 36 for updates. The clean controls passed.

The historical-build launcher set a shell variable for the old program directory but passed only the PWA path to Node. With no inherited OLD variable, selecting save migrations reported success after zero scenarios. The 40 other update observations met the old minimum. Running the six genuine earlier builds directly gave 18 successes across routes 12, 39 and 40. Each child kept 4,321 coins, 10 equipment points and all previously known words, including spelling aliases. The launcher must expose all six versions and check all three named points for each. Automated checks must write screenshots and ledgers to the run directory to avoid modifying previous evidence.

### Follow-up on the verification process

The original 23-check selection exposed three issues. The dark-page script printed twelve successful scenarios without a recorded minimum. Claude added that minimum in the updated branch. A WebKit full-phone run timed out tapping a digit while the opening lesson was covering the parent keypad. A two-tab update run timed out on a supposed storage-only navigation. The first attempt completed 38 checks in that suite and left one scenario unfinished. The automatic retry also timed out, this time while reloading an activity. The old full-phone test stopped short twice. The original selection ended with 20 green, two failed and one incomplete. I kept these results in the [check log](handoff-checks.tsv).

- The revised full-phone test waits for the introductory lesson instead of estimating its arrival from a timer. It answers the displayed parent question, sets a synthetic PIN, reloads and unlocks the actual parent report with that PIN. Chromium and WebKit both succeeded. No covered control was forced.
- The Chromium storage inspector navigated to the favicon. The worker treats navigations as game launches. Online and offline, the page loaded the app and replenished a deliberately removed storage reserve before the inspector could observe it. This establishes contamination of the test even if the 90-second timeout had a second cause. The first attempt to bypass the worker omitted enabling the network session and failed six times. The final inspector bypasses it only on the temporary inspector page and serves blank HTML there. All three fresh installations retained the missing reserve and 123 coins on both reads. All three opened the real game offline afterward. Independent two-tab reruns with v07, v06 and the current build all retained route 14 and at least 8,888 coins.
- The corrected launcher passed 58 of 58 checks, first with the old inspector and then with the isolated inspector. It ran the original 40 update cases plus all 18 save migrations. The tests write the ledger and screenshots in the run folder. The normal runner trims passing checks to their text output. The archived evidence under `docs/test-evidence-4` remained unchanged in the corrected checkout.
- Claude's `dd3a372f` distinguishes machines with only Chromium. A replay fixture must use the browsers that produced the capture. Using the local replay process's browser list let two broken two-browser transcripts pass. With the captured engine list, the CLI accepted both complete controls (38 cases in two browsers and 19 in Chromium alone). It rejected a repeated engine, a substituted WebKit case and a substituted Chromium case.
- The armory and settings upgrade scenarios seeded 3,333 coins only in memory. The test then compared 1,007 with 1,007 and reported success. The fixture now commits the seed before entering the activity and requires the stored starting balance. All six transitions reopened at 3,333 in the focused rerun. This was a defect in the test setup.

### Final confirmation

The [check log](handoff-checks.tsv) records the original selection, two experimental checkouts, the combined checks and the final committed candidate. The base column identifies the parent revision for experiments with uncommitted test changes. The game fingerprint stayed `44ceffcf5e793118` throughout. All eight combined checks passed, including 12 blank-page cases and 29 runner controls. The frozen commit `279911531686b1e5695d4f14e8d747e3d8cb44c1` passed all nine selected checks in 3 minutes 56 seconds with no retries. The archive remained unchanged. The final comparison of eight served resources to disk and all three script and style integrity values passed.

```sh
WIDTH=3 npm run check:quick -- --only registry,types,save-heal,independent-reports,independent-reader,independent-handoff,independent-update,full-phone,updates --site dist-quest --fresh --lanes 2
```

### Operational note

The fast-forward from the previous handoff included an intervening change by the recording team to the recording queue. A push to the isolated branch consequently started GitHub [voice run 52602184283](https://github.com/jatr3vin0/Palabra/actions/runs/52602184283). I cancelled that run. GitHub reported ten cancelled jobs, no collection job and zero uploaded artifacts. No handoff commit edited the recording queue. I did not change the recording queue or publish takes. The workflow is filtered by file path across branches. Check the complete difference from the remote branch tip before any further handoff push. Claude should consider limiting automatic collection to the branch he uses for recording.
