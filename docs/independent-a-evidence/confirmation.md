# Confirmation records

The Linux production build used `bash scripts/build-static.sh` from f476d4a7385489dc9d403129e06a1b20878fbb4d. The word check had zero problems. The build contained 14,855 files. Vite warned about large chunks. The 4.8 MB main script and 1.08 MB road chunk remain a cold-load cost. No compression or bundling changes were made to the delivered game.

The page, worker, CSS and main program from port 8217 matched the output files byte for byte. The HTML and worker both named a86f251abc. The final fixture-only revision 74ce9d91ff203be0294f6d3753a3aa7fd382bcc2 used that same build. Both quality runs were fresh, with no cached passing results, no second tries and no modified source or site during execution.

| Build component | Value |
|---|---|
| program | 1d43ceb234d5f527 |
| pictures | 01b8426545a083ea |
| sounds | d06bc0ced47acabe |
| source | 452c93e520dfd1ec |
| SHA256 index.html | `c35154487bb27853e97a39588579349a58f2d28fbba0238ccc4bc4a21bbfce28` |
| SHA256 sw.js | `71199a424e5162dfbe786ca731832ef7ed7d4db41b19315fc3865ffc9439a5fe` |
| SHA256 assets/quest-DQyWbCXP.js | `cc3f62714c9d22b8b119e03f528f5b6c735fe7a4e100511924fff9910493b2d0` |
| SHA256 assets/quest-BUf_uqy9.css | `4f5ffd0e447b263ef2dff8697dd420edd971ce9f75a148ff5fd125ccd42ad99c` |

## Permanent runner

The first column of figures is the 22-check final run and the second is the targeted repeat after isolating the storage controls. A dash indicates a check outside the repeat. The runner's case counts include inventory items and diagnostics. They should never be read as that many independent player journeys.

| Check | Passing cases | Passing cases on repeat |
|---|---:|---:|
| sim-engage | 41 | - |
| rewards-join | 18 | 18 |
| rules-w3 | 1 | - |
| sim-engine | 8 | - |
| types | 1 | 1 |
| registry | 2158 | 2159 |
| bank | 5 | - |
| inventory | 61985 | - |
| self-test-runner | 28 | - |
| save-heal | 1 | 1 |
| sim-journey | 27 | 27 |
| new-recording | 1 | 1 |
| w2-guard-frame | 12 | - |
| w2-notices | 24 | - |
| independent-storage | 32 | 32 |
| w2-road-guard | 4 | - |
| independent-journeys | 12 | - |
| independent-players | 8 | - |
| independent-update | 14 | - |
| independent-runner | 17 | 17 |
| independent-reward | 2 | - |
| independent-delivery | 9 | - |

`npm run check:quick -- --plan` selected 11 checks against the immediately previous test-only change. With `--since c52b60ef` it selected 158, including all 55 games. FULL and DEEP planned 315 and 326. The plans are selection checks only. Release coverage remains with Claude.

## Fresh browser contexts

Each repetition used fresh synthetic data. In addition to the single run in the permanent suite, the following runs used REPEAT=3 on each engine. The journey seed began at 8217. Portrait widths included 320 and 360. Landscape widths included 741, 844 and 1,000. No real player data was accessed.

| Script | Chromium | WebKit | What was measured |
|---|---:|---:|---|
| storage.mjs | 48/48 | 48/48 | Stale writer, malformed imports, transaction and denial cases, journal recovery, cleanup and exam seed |
| update.mjs | 21/21 | 21/21 | HTML fallback, range, partial and interrupted deployment, offline launch and reconnection |
| players.mjs | 12/12 | 12/12 | Maximum slots, complete labels, cancellation, later switch with gear and coins |
| journeys.mjs | 18/18 | 18/18 | Departing reward, loading guard, key after load, help overlay, rotation and runtime errors |

## Comparative persistence controls

Bundled source snapshots on the same synthetic origin with the same fixture. The nominal 70 became 15 in the live tab. A stale writer tried to set 71. Negative controls restore the starting balance between tests so a failed callback cannot mask a missing debit. A thrown second request was measured before page closure as well as after reopening. The two engines agreed on the failure pattern. Each original and first column is one trial per engine. The final column is three per engine.

| Assertion | Starting passes | First passes | Final passes |
|---|---:|---:|---:|
| Read initial overflow | 2/2 | 2/2 | 6/6 |
| Keep newest spend | 0/2 | 2/2 | 6/6 |
| Validate file shape | 0/2 | 0/2 | 6/6 |
| Abort failed reward callback | 0/2 | 2/2 | 6/6 |
| Release completed timers | 0/2 | 2/2 | 6/6 |
| Abort failed transaction | 0/2 | 0/2 | 6/6 |
| Restore after API missing | 0/2 | 0/2 | 6/6 |
| Restore after throwing getter | 0/2 | 0/2 | 6/6 |
| Restore after throwing open | 0/2 | 0/2 | 6/6 |
| Refuse undurable restore | 0/2 | 0/2 | 6/6 |
| Finish interrupted debit and history | 0/2 | 0/2 | 6/6 |
| Reopen successful legacy import | 2/2 | 2/2 | 6/6 |
| Roll back if journal cannot fit | 0/2 | 0/2 | 6/6 |
| Store both parts without journal space | 2/2 | 2/2 | 6/6 |
| Remove obsolete words after interrupted restore | 0/2 | 0/2 | 6/6 |
| Keep later edits and seeded draft | 2/2 | 2/2 | 6/6 |

## Other application contracts

* The original 80-case portrait Conecta transcript passed. A new capture exposed the halted loading clock. After its repair, the runner required another clean 80 cases before it tested the bad transcripts. It received all 80 in both final quality runs.
* An armored girl in landscape completed the expected 68 outcomes in Conecta and Justa, including blind and wrong-play controls. Profiles new and month passed all 24 pack-to-game trials in Conecta, Simón, Zona and Aventura, levels 1, 5 and 10.
* The 24 existing save checks passed on the final build, including normal reload, missing and corrupt keys, recovery, erase, restoration, export and transfer. The second round also passed the existing 22 profile assertions and 20 full-phone checks across the applicable browsers.
* Worker 4's combined Chromium checks completed the following 13 scenarios with zero faults and zero unfinished. The random chain used seed 83 and 18 actions. No prior full family simulation was repeated.

- full storage + change of player + reward
- offline + rotation + double tap
- purchase + two windows + sudden end
- interrupted sound + background in a lesson
- victory + midnight + window
- new player + slow pictures + rotation
- road + end + clock turned back
- full armor + most coins + small display
- holding + interruption + return
- armor chest + full armor + full phone
- 5,000 words + late second store + reload
- exam + refused + kill
- 18 random actions with seed 83

## Reproduction

Run with the repository dependencies and both Playwright engines installed. Point QUEST_URL at a disposable local server on port 8217 serving the production output. The update script starts its own disposable local origin, so use OWN_PORT=0 if the main server is running. The permanent runner supplies its own local origins and ports for fixtures.

```sh
bash scripts/build-static.sh
export QUEST_URL=http://127.0.0.1:8217/
node quality/run.mjs quick --only 'types,registry,inventory,save-heal,sim-journey,sim-engage,sim-engine,rewards-join,rules-w3,self-test-runner,bank,independent-*,w2-guard-frame,w2-notices,w2-road-guard,new-recording' --site dist-quest --lanes 2 --fresh
REPEAT=3 node scripts/inspect/independent-a/storage.mjs
REPEAT=3 SEED=8217 node scripts/inspect/independent-a/journeys.mjs
REPEAT=3 node scripts/inspect/independent-a/players.mjs
REPEAT=3 OWN_PORT=0 node scripts/inspect/independent-a/update.mjs
node scripts/inspect/independent-a/profile.mjs
node scripts/inspect/keep.cjs
PROFILES=new,month IDS=conecta,simon,zona,aventura node scripts/qa/backpack.cjs
VIEW=l LEVELS=1,10 GENDER=girl ARMOR=1 node scripts/qa/game-contract.cjs conecta justa
node quality/selftest.mjs logic lost-voice
```
