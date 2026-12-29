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
