# Reproducing 4B

Use a disposable checkout of codex-test-4b. Production files must match cb5114313fc8811db2dae185b7e0b58c53b890fd. Run from the repo root. Browser scripts overwrite the corresponding compact evidence. Preserve previous evidence with git. No family storage is needed. The scripts use temporary profiles, including fresh persistent directories under /tmp for process restart checks.

```sh
bun install --frozen-lockfile
ALLOW_MISSING_VOICE=1 bash scripts/build-static.sh
python3 -m http.server 8215 -b 127.0.0.1 -d dist-quest
```

In a separate shell with Bun, Python 3, Node 24, sharp and Playwright 1.66.1 browsers available, use the following commands. Install Playwright outside the repository if needed. WK_BIN optionally points to a WebKit launcher with runtime libraries. Use the default on a machine with the Playwright prerequisites installed.

```sh
D=scripts/inspect/test-4b
node "$D/oracle.cjs"
for task in matrix ladder boards exam examBlind economy roads; do TZ=UTC bun "$D/$task.mts"; done
python3 "$D/audit.py"
node "$D/inspectors.cjs"
node "$D/live.cjs"
node "$D/screen.cjs"
node "$D/coast.cjs" carrera
node "$D/coast.cjs" carriles
node "$D/waitState.cjs"
node "$D/opening.cjs"
node "$D/cue.cjs"
node "$D/lessonCue.cjs"
node "$D/late.cjs"
node "$D/hunt.cjs" win exit control
node "$D/hunt.cjs" exit control
node "$D/promotion.cjs"
node "$D/calendar.cjs"
node "$D/dailyGear.cjs"
node "$D/chest.cjs"
node "$D/transactions.cjs"
node "$D/held.cjs"
node "$D/identity.cjs"
node "$D/overflow.cjs"
node "$D/staleWin.cjs"
REAL_LIMIT=1 node "$D/staleWin.cjs"
node "$D/wander.cjs" 4501 2400
node "$D/wander.cjs" 6151 350
node "$D/wander.cjs" 7307 350
node "$D/cycle.cjs"
IDLE=1 node "$D/cycle.cjs"
node "$D/reader.cjs"
node "$D/verify.cjs"
python3 "$D/summary.py"
```

**Important** — verify.cjs is supposed to exit nonzero on the frozen code. It rechecks saved observations and will not silently count missing inputs as successes. The other commands are probes. A zero exit means they recorded a run, not that the game passed. The first hunt group starts at zero miles. The second begins at 89. The control forces defeat after the first wave to isolate settlement. The reader command is interactive. Inspect /tmp/trays.png at each prompt and enter 0, 1 or 2 from the screen. Enter -1 to stop. FIXED=1 restores the original fixed-location approach in reader-first.json. Never read the solution from game state. Run summary.py separately even when verify.cjs returns 1. Its findings list describes the frozen investigation, not an automated verdict on future versions.

screen.cjs uses esbuild from the repository dependencies to run scene modules in an empty document without graphics or media. This bypasses drawing-dependent input guards. Treat all observations as leads to recheck on the built game. coast.cjs uses the actual served build. The public opening journey uses touch from the title. All browser probes entering a fixture, including the two tray policies, are diagnostics. Module probes pass synthetic answers, simulated times and eligibility facts. Calendar uses UTC. Browser action seeds reproduce decisions conditional on the same state. Frame timing, real loading and game randomness may vary. Each wander gzip contains JSON arrays in order of batch, iteration, fixture stop (-1 fresh), requested fixture, observed screen, action, control index, x and y. Turn rows change dimensions, not the control listed. Initial seed 4501 retains its deliberately documented targeting limitations. The later two seeds improve state labeling and add hold-drag. The recordings contain no player storage.

### Full-storage replication

The staleWin commands run two tabs of one player. The first injects a quota failure for the save and mastery keys. REAL_LIMIT=1 instead uses actual localStorage pressure on the disposable loopback origin. Each run includes a free-space control. Use these additional commands after the main two to append seed 612 and the second free-space control without losing incomplete attempts.

```sh
EXTRA=1 node "$D/staleWin.cjs"
REAL_LIMIT=1 EXTRA=1 node "$D/staleWin.cjs"
REAL_LIMIT=1 CONTROL=1 node "$D/staleWin.cjs"
```

The script prints each temporary profile's location. Once the browsers are closed, pass **only** those isolated directories as separate arguments to `node "$D/backups.cjs"`. It serves an empty page on the same local origin to read IndexedDB without running game startup again. In backups.json the paired order for the original runs is simulated then native for seeds 411, 581 and 733, the two original free-space controls, then native and simulated seed 612. The follow-up free-space control was outside that backup scan. Preserve this order for the backup comparison in verify.cjs. Save rows show coins, bag, Bandejas stars, plays and (where available) summed stop wins. “now” is the latest recovery copy. The last number in each backup tuple is total miles. With a missing result, retain the trial, check the screenshot if available and mark the prerequisite BLOCKED. Never count it as a retained win.

Rerun verify.cjs and summary.py after any evidence change. Review the detailed rows as well as the counts. A minimum row count cannot guarantee a particular combination ran twice under identical timing.

## Second baseline replay

Use the frozen pre-repair checkout, its built server on 8215, Bun, Node with Playwright, sharp and installed browsers. These commands write into second evidence. Run in a disposable checkout. WK_BIN optionally overrides the WebKit runner.

```sh
export TZ=UTC
D=scripts/inspect/test-4b
T=$D/second
for x in credit transfer orders dayOne sets journey window catalog examDebt horizon; do bun "$T/$x.mts"; done
EXTEND=1 OUTPUT=dependent bun $T/horizon.mts
PARK=1 OUTPUT=pending bun $T/horizon.mts
FOLLOW=1 OUTPUT=after180 bun $T/horizon.mts
for x in challenge craft loss rescue rewardOrder finishSet setDrop placement axes through townAll rollback paint depth controls correction settle unassisted wire lamps sweep sleep interrupt lateStore mix; do node "$T/$x.cjs"; done
PARENT=1 node $T/family.cjs
RECHECK=1 node $T/family.cjs
node $T/recap.cjs
PLANS='{"411":1,"581":1,"733":1}' node $T/recap.cjs
OUTPUT=raceFixed node $T/race.cjs
MAP='237 493' WIDE=1 OUTPUT=firstFix node $T/first.cjs
EXTRA=1 node $T/townAll.cjs
WIDE=1 node $T/settle.cjs
WIDE=1 node $T/lamps.cjs
node $T/light.cjs
WIDE=1 THRESHOLD=47 OUTPUT=light2 JOBS='[["simon",5,883],["simon",5,1381],["simon",1,271],["bandejas",5,411],["bandejas",10,581],["simon",10,941]]' node $T/light.cjs
RESUME=1 SEEDS=411 OUTPUT=blindSettled node $T/blind.cjs
OUTPUT=railPixels PLAN='[[455,"pixels",[]],[455,"pixels",[]],[455,"pixels",[]]]' node $T/rail.cjs
DETAIL=1 CLEAN=1 LENGTHS=12 OUTPUT=clean node $T/mix.cjs
OUTPUT=lateOrder PLANS='[[0,2350,true,124,"adopt"],[0,300,true,127,"adopt"],[0,2350,true,128,"stale"],[0,2300,true,131,"adopt"],[0,2350,true,139,"available"],[0,2300,true,147,"adopt"],[0,200,true,153,"stale"]]' node $T/lateStore.cjs
OUTPUT=direct PLANS='[[0,2340,true,165,"direct"],[0,240,true,169,"direct"],[0,2370,true,171,"direct"],[0,2400,true,178,"direct"]]' node $T/lateStore.cjs
python $T/verify.py
```

For controls2/3 supply PLAN as JSON from the corresponding evidence mapping each row to {game,moves:gestures}. A nonzero verifier exit indicates observed baseline defects or missing evidence.

## Repair verification

Use a disposable OUT directory. Browser scripts need a matching local server, Node with Playwright and sharp, Chromium and WebKit. WK_BIN can point to an installed compatible WebKit runner. Run one browser command at a time. The loader checks that the server delivered the exact local game bundle. Run from the project root.

```sh
bun install
ALLOW_MISSING_VOICE=1 bash scripts/build-static.sh
python3 -m http.server 8215 --bind 127.0.0.1 --directory dist-quest
```

In another shell run these commands.

```sh
P=scripts/inspect/test-4b/repair
export OUT=$(mktemp -d)
export TZ=UTC
node_modules/.bin/tsc --noEmit
bash "$P/suite.sh"
bash "$P/run.sh" second/rollback.cjs second/through.cjs second/correction.cjs second/placement.cjs repair/return.cjs repair/end.cjs
PLAN='[[0,0,211],[1,0,218],[0,1,225]]' OUTPUT=finalRestore bash "$P/run.sh" second/rollback.cjs
node "$P/visual.cjs" review
bash "$P/run.sh" second/finishSet.cjs
OUTPUT=railPixels PLAN='[[455,"pixels",[]],[455,"pixels",[]],[455,"pixels",[]]]' bash "$P/run.sh" second/rail.cjs
READ_LABEL=1 OUTPUT=railCaption PLAN='[[455,"pixels",[]],[455,"pixels",[]],[455,"pixels",[]]]' bash "$P/run.sh" second/rail.cjs
node "$P/check.cjs" rollback finalRestore input end chest railCaption
# A pixel-only pilot can miss a changed caption. Check its prerequisites separately.
node "$P/check.cjs" rail
```

The following compare hint strategies. WIDE widens the accepted highlight colors, without changing the device or the game. Short traces, missing rings and timeouts are incomplete. Inspect funded gear, taps, visible score, remaining hints and cold counts.

```sh
export CASES='[[411,"exit"],[581,"afterWin"],[733,"afterWin"],[411,"afterWin"],[411,"wait"],[733,"reload"]]'
bash "$P/run.sh" second/settle.cjs
WIDE=1 OUTPUT=settleWide bash "$P/run.sh" second/settle.cjs
WIDE=1 THRESHOLD=47 JOBS='[["simon",1,271,8,8,10],["simon",5,883,8,8,10],["bandejas",5,411,8,8,6]]' bash "$P/run.sh" second/light.cjs
WIRES='[[1,4129]]' bash "$P/run.sh" second/wire.cjs
CONFIRM_WIRE=1 MAX_WIRES=3 WIRES='[[1,4129]]' OUTPUT=wireConfirmed bash "$P/run.sh" second/wire.cjs
node "$P/check.cjs" confirmCues
# Keep the original wire detector as a separate prerequisite check.
node "$P/check.cjs" cues
```

Shared integration checks follow. Run each even if another fails. They require the overlapping personal branches to be integrated for a green run. Browser selectors and database observations may require adaptation if those branches change their formats. An unreached prerequisite or a missing flag must fail closed.

```sh
bun "$P/integration.mts"
node "$P/check.cjs" gear
bash "$P/run.sh" calendar.cjs exam.mts dailyGear.cjs held.cjs identity.cjs second/loss.cjs second/rescue.cjs
node "$P/check.cjs" wins
OUTPUT=direct PLANS='[[0,2340,true,165,"direct"],[0,240,true,169,"direct"],[0,2370,true,171,"direct"],[0,2400,true,178,"direct"]]' bash "$P/run.sh" second/lateStore.cjs
node "$P/check.cjs" direct
```

The compact personal report can be regenerated from the complete repair run with python3 "$P/summarize.py". It writes docs/test-evidence-4b/repair/results.json. The central report is on codex-repair-reports under docs/repairs/codex-test-4b/REPORT.md. Do not combine multiple workers' unvalidated results.
