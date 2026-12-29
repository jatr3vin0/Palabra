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
for task in matrix ladder boards exam economy roads; do TZ=UTC bun "$D/$task.ts"; done
python3 "$D/audit.py"
node "$D/inspectors.cjs"
node "$D/live.cjs"
node "$D/opening.cjs"
node "$D/cue.cjs"
node "$D/hunt.cjs" win exit control
node "$D/hunt.cjs" exit control
node "$D/promotion.cjs"
node "$D/calendar.cjs"
node "$D/dailyGear.cjs"
node "$D/chest.cjs"
node "$D/transactions.cjs"
node "$D/held.cjs"
node "$D/wander.cjs" 4501 2400
node "$D/wander.cjs" 6151 350
node "$D/wander.cjs" 7307 350
node "$D/cycle.cjs"
IDLE=1 node "$D/cycle.cjs"
node "$D/reader.cjs"
node "$D/verify.cjs"
python3 "$D/summary.py"
```

**Important** — verify.cjs is supposed to exit nonzero on the frozen code. It rechecks saved observations and will not silently count missing inputs as successes. The other commands are probes. A zero exit means they recorded a run, not that the game passed. The first hunt group starts at zero miles. The second begins at 89. The control forces defeat after the first wave to isolate settlement. The reader command is interactive. Inspect /tmp/trays.png at each prompt and enter 0, 1 or 2 from the screen. Never read the solution from game state.

The public opening journey uses touch from the title. All browser probes entering a fixture, including the two tray policies, are diagnostics. Module probes pass synthetic answers, simulated times and eligibility facts. Calendar uses UTC. Browser action seeds reproduce decisions conditional on the same state. Frame timing, real loading and game randomness may vary. Each wander gzip contains JSON arrays in order of batch, iteration, fixture stop (-1 fresh), requested fixture, observed screen, action, control index, x and y. Turn rows change dimensions, not the control listed. Initial seed 4501 retains its deliberately documented targeting limitations. The later two seeds improve state labeling and add hold-drag. The recordings contain no player storage.

