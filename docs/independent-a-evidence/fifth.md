# Fifth engineering pass | Evidence for review

The [current handoff](../ENGINEERING-A.md) gives the exact revisions and application order. This investigation began with the integrated game at `e9504141`. The starting build was `4050181fd9`. I used port 8217, synthetic players, separate browser storage and disposable copies for the deliberate defects. No customer profile, approval or recording was changed.

## Parent backup and import

I opened the parent controls with a PIN. The tests use the built game, browser file picker, IndexedDB and actual restore action. The browser observes progress again after the page starts. Each problem below occurred in both Chromium and WebKit. The [24 observations](fifth-restores.tsv) cover three trials per engine with fresh contexts. The file selection and old history checks follow successive stages of the same import.

| Test | Original result | Repaired result in each of six trials |
|---|---|---|
| Change the latest backup after displaying the confirmation | Confirmed 719, restored 833 | Restored 719 and archived the displaced 833 |
| Release the slow 113 file after the new 171 file | Offered 113 | Offered 171 |
| Import a journey without a word history over a player with 98 words | Inherited 98 words | Kept zero words, 171 coins and road 4 after a second launch. The archive retained 719 |
| Supply a damaged coin field alongside a good backup | Parent controls disappeared. React error 31 identified the object in the preview | The good 719 copy remained available |

A database key could be reused between preview and acceptance. The panel now holds the five displayed snapshots and invalidates earlier file reads on a new choice or closing the panel. Snapshot actions belong to the selected player. Data is validated before display. During intentional replacement the transaction records the imported journey's own initial history before startup can seek a missing record in an older archive. Existing recovery for genuine damage still runs. No new file format is needed.

I checked the confirmation in [portrait](fifth-confirm-portrait.jpg) and [landscape](fifth-confirm-landscape.jpg). The nearby tests covered the 24 parent actions, 22 player cases, 32 storage checks and 38 interrupted save and handoff cases. An initial comparison overlapped the build and declined the incomplete site. The six-check group succeeded once the build finished.

## Requested road after three lost downloads

The [integration job](https://github.com/jatr3vin0/Palabra/actions/runs/52607205800/job/162788022850) twice saw only three requests and no road in Chromium. The same check had previously passed locally after waiting nine seconds on the title screen. An early request exposes the failure without the chance of a helpful preload.

I intercepted the first three actual road downloads with 404 responses, then restored normal networking. The same experiment with the browser's resource timing buffer set to zero modeled a page with no room for this measurement. On build `aaa7f54985` both engines failed both interrupted starts within the 12.5 second observation window. A later background fetch could succeed with no active road. None of those four failures emitted an uncaught page error.

The old retry stopped after three attempts and used the resource timing list to locate the built script. A browser may also remember an unsuccessful import by address. The shell now names the lazy script in a non-fetching meta tag. The shared loader makes up to three retries at distinct addresses with 900 ms pauses. The existing worker checks the same asset and can repair its cached copy. The first successful download is still shared. Opening another road after a failed sequence can try again.

| Cold start on build `3f176a6d85` | Successful | Requests per trial | Time to a running road |
|---|---|---|---|
| Healthy connection | 6/6 | 1 | 1.33–2.36 s |
| First three requests interrupted | 6/6 | 4 | 3.85–4.50 s |
| Same interruptions, no resource entries | 6/6 | 4 | 3.80–4.55 s |

[Raw observations](fifth-roads.tsv) show the first reproduction and the stronger confirmation. The final test requires the active road object and the visible road 2 container for index 1, unique request addresses, the initial unmodified URL, the expected count and no page errors. The confirmation allows 15 seconds. Every successful trial also fit the original window. The initial recovery run passed another 18/18 before adding the road number and address assertions. The [portrait](fifth-road-portrait.jpg) and [landscape](fifth-road-landscape.jpg) captures show the road after recovery in Chromium and WebKit respectively. These timings measure local recovery, with no claim of a general speedup.

I also kept the interruption in place for all four attempts in both browsers. Both displayed the fallback lesson. Reconnecting, returning to the map and reopening the road in the same tab worked on both, with route 1 and zero coins unchanged.

## Where a green check could be misleading

The [57 paired controls](fifth-controls.tsv) record actions through the real command-line runner. The original behavior missed 43 adverse examples. The repaired checks recognized all 43, and all 14 correct controls remained successful. These are scenarios, several of which exercise the same underlying defect.

- **Inputs and approvals.** The 18 trust cases include edits behind a shell loop, edits during execution, withdrawn and duplicate approvals, an unsigned entry, an empty test and attempts to reduce case minimums. Some commands legitimately exit zero when they skip an unsafe edit. The fixture checks the resulting table, selected tests or stored result as appropriate. Separately, removing an approved image after a cached pass and duplicating a screen approval both fooled the earlier built-site test. All 12 delivery controls passed after correction.
- **Coverage.** The 39 coverage controls replay correct and deliberately altered transcripts through the registered check definitions. They include duplicated and rotated screens, missing family members, wrong phones, empty or short years, missing update scenarios and a duplicate browser recovery. The update fixture comes from a successful earlier build `371ce4dabf`. Live validation uses the newly built program.
- **Yearly evidence.** The real calendar loop with a filter matching nobody printed 73 checkpoints, zero games and a clean end. The old counter summed day numbers to 13,505. The base lacked a family case minimum, so a normal unrecorded run would have been incomplete. The paired controls use 73 as the minimum on both sides. The repaired check requires ordered five-day checkpoints through day 365, a nondecreasing game count with actual play, the correct household at the end and a clean finish. A separate five-day simulation played 58 games with both members of phone A. I did not repeat the full family year.
- **Historical saves.** I removed the 4,321 coin seed in a disposable run with the real v02 game. Three routes at 12, 39 and 40 all passed with zero to zero before the change. All three failed afterward. The new check also verifies the original words, route, belt, sword and helmet, progress after migration, actual new windows and the second launch. The valid suite exercised 58 cases, including 18 migrations with six historical games.
- **Recovery and reporting.** A deliberately nonmatching download route still reported a successful recovery and exit 0 in the old Chromium probe. The revised probe logged three expected losses, zero requests and exit 1. A substituted browser row with the same total now fails. Separate report controls reject different checker files at a common commit. A logic-only run no longer claims to know whether WebKit is available.

## Repeat the targeted comparisons

Build the checkout with `bash scripts/build-static.sh` and serve `dist-quest` on the isolated loopback port. Use the pinned browser dependencies and the commands below. The first two scripts create their own browser contexts. Each of the last two runs the quality command on a disposable fixture.

```sh
export QUEST_URL=http://127.0.0.1:8217/
REPEAT=3 node scripts/inspect/independent-a/restore.mjs
REPEAT=3 node scripts/inspect/independent-a/road.mjs
node scripts/inspect/independent-a/trust.mjs
node scripts/inspect/independent-a/coverage.mjs
```

For the original problems, run the two browser fixtures from this branch against a separately built unmodified base. For the road issue, the first parent repair build also retains the original loader. For the two CLI comparisons, copy the fixture scripts and their `updates.tsv` into disposable copies of the original and repaired source trees. The original may fail multiple assertions. The scripts do not change checked-in approval files.

## Confirmation and limits

The [check ledger](fifth-checks.tsv) separates work in progress, the first committed 14-check confirmation and the final candidate. Each row gives the starting commit, tracked code edits, program fingerprint where applicable, counts, duration and any retry. Selective runs overlap. Counts across runs should not be added. All 14 checks passed in the earlier confirmation, including 85 screens for each orientation. The 13 fresh checks on the final candidate passed in 5 minutes 7 seconds with no retries. The final build used the same CSS and road asset. The main script and page changed to support bounded retries.

The [live browser log](fifth-live.tsv) preserves all 12 startup outcomes and 18 historical migrations from the final run. The static build checked 5,000 words with zero reported problems. The Vite bundle size warning remains. The page, application manifest, icon, CSS, main script, road module, service worker and voice manifest served on port 8217 matched the build files byte for byte. I checked the script and stylesheet digests against the worker. The [integration voice job](https://github.com/jatr3vin0/Palabra/actions/runs/52607205800/job/162788022992) reported unreviewed or cut-off recordings. Claude owns that review, the related voice self-test and release acceptance. The content checks `voice` and `word-check` lacked recorded case minimums on the integration base.

These tests do not simulate every device or certify all content. Physical iOS, the full year and complete release checks remain with integration. Abrupt termination before durable acceptance, simultaneous storage refusal or eviction of the whole origin can still lose progress. No shared branch or published build was changed.
