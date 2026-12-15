# Playtest notes · 15 December · third pass

Review branch `games-b-review`, changes since `08d8ffd0`. The 15 games each received another gameplay pass. The remaining 40 share the recovery and streak changes. This is a playable iteration with open requests. The complete feature list remains a design target.

## What to try

| Game | Play this route | Deliberate differences and remaining work |
|---|---|---|
| aventura | Build sprint, run up a wall, slide into a jump and chain stomps. Read the chest signs before committing. Watch the flood and rocks at the guardian. | Keeps the existing map and lesson order. No roaming patrol map, full wardrobe wheel or fifth-stomp sky stage. |
| carrera | Slip past traffic for focus and spend nitro on the straight. Watch signals, recover steering at checkpoints and outrun the flood. | Kept lane steering for one thumb. No airborne hill physics or persistent garage. |
| deletrea | Escape the stone, use salto to dodge, spell cleanly for protection and earn a grade. Agua, viento, fuego, luz and llave affect play when dealt. | Retains the temple grid and existing words. No daily seed, multi-room words or pushable statues. |
| frases | Tune the radio before a rival intercepts an order. Earn protection and aim for five clean transmissions. | Uses existing recorded sentences to keep narration stable. No freeform dialogue or dedicated negation levels. |
| parejas | Use the lantern to extend a peek. Recover hidden treasure before it disappears. Repeated mistakes give the rival an advantage. | Keeps readable pairs and the local two-player option. No three-card sets or walkable palace. |
| conecta | Finish a clean board to earn protection, then race the flood. Reconnect a cable after lightning without scoring it twice. | Keeps solvable routes and single occupancy. No bridge tiles, variable-width cables or rival electrician. |
| bandejas | Serve five clean orders for triple pay. Upgrade the arm, buy automatic sorting and reach the festival. | Keeps two lanes for phone space. Wrong deliveries still cost a life per learning rules. No moving third belt. |
| bloques | Try two reserves, a five-piece forecast, a deep drop and fiery clears. Select a shaped dig, a timed sprint or maratón before dropping. Cash out after five marathon rows. | Existing well and movement retained. No separate rival well or balloon ascent. |
| columnas | Cycle three times to arm a blast, aim for triple-value diagonals and use the rainbow effect as the tide rises. | Keeps color matching and avoids lesson gates. No live opponent board or complete cascade prediction. |
| pildoras | Tap separar for halves that settle independently. Crush a matching infection from height and earn antibody clears. Watch fever in epidemia. | Halves separate on landing. No independent steering of both halves or rival doctor. |
| gemas | Build a large square, declare a diamond color and fight off locked counters. Look for linked trios and comeback clears in torneo. | Keeps the compact rival board. No separate vocabulary deck per opponent. |
| burbujas | Swap the spare with cambia. Bank twice or match the guardian color in torre. Drop eight bubbles for a wild shot. In duelo race to 20. | The opponent is a timed race, without a second live playfield. No full verb-based bubble set. |
| barriles | Summon one ladder with escalera, trade a hammer for botas and chain close jumps for time. Survive furia, collect the last prize and finish at the captive. | Keeps four layouts. Ladder relocation replaces carrying. No paired elevators or full rescue kit. |
| tuberias | Chain wall rebounds to recharge POW. Listen for recovery. Try flood, low gravity and blackout phases. Choose coins or a charge when offered. | Retains the companion and shared arena. No second human player or separate bonus courses. |
| comando | Rescue guides to clear sentries, cross the moving bridge and jump the last obstacle for a reward. | Retains tap targeting on phones. No full free-aim mode, vehicle fleet or climbable moving boss. |

## Collection changes

Clean answers 3, 5, 8 and each subsequent multiple of eight add 1, 2, 4 and 4 bonus coins respectively, subject to the existing reward cap. A brief slowdown after damage helps the player regain control at the chosen pace. The edge effect respects reduced motion. Invasores adds advance warnings and chain protection. Calle's solver accounts for the actual time step. Ahorcado now excludes words longer than the planner allows when choosing a family. That mismatch produced an undefined target in randomized runs.

**Voice** · Zero added or changed spoken lines across all 55 in this pass. Updated help and labels are visual. The [previous voice list](REVIEW-A-GAMES-UPGRADES.md) remains open. The local launcher includes draft clips. Do not treat preview audio as a completed production batch.

**Scope** · No changes to learning data, scheduling, store, missions, kits or engine. The visual work uses the existing 2D canvas. The owner still needs to judge game feel and thumb reach on a physical phone.

## Verification and follow-up

The first interaction pass exposed inconsistent wrong-answer costs. Some older games only applied a local setback on a first encounter. The shared game wrapper now grades through answer and applies a single hit through hurt. An additional hurt during that same simulation tick cannot take another life. The existing shield and revive logic still applies.

The final preview passed 110 control checks across phone-sized WebKit and desktop Chromium. These start each game, activate a Super, pause, resume, restart and return to the menu. Phone checks also rotate the viewport. The same checks call the session directly to verify hazard accounting, penalties, duplicate hits, credit, recharge and streak payouts. Deliberate in-scene misses and recovery passed on both browsers in Bloques, Columnas, Píldoras, Gemas, Burbujas and Bandejas. The phone preview uses a local launcher. No physical device measurements were made.

The requested source-only TypeScript filter printed nothing. The full project check still reports 22 diagnostics outside src in QA, simulation and serving files. The static build succeeded with ALLOW_MISSING_VOICE=1. There were no new spoken lines. Twelve stale references to superseded instructions were excluded from the preview manifest.

| Check | Result |
|---|---|
| Fresh browser bot during development | All 15 plus Invasores finished at goal with empty page-error lists. Columnas timed out during a server restart and passed its isolated rerun at 10/10. Earlier runs precede the final shared penalty change. |
| Final solver run on WebKit and Chromium | 1,096 wins in 1,100 starts covering 55 games and ten levels. Four life-depletion losses in Hamburguesa 6, Ladrillos 7 and 8, and Laberinto 10. No exceptions or timeouts. |
| Second random seed | 330/330 wins across the same games on levels 1, 5 and 10. This includes both previously crashing Ahorcado cases. |
| Main 15 and shooter checks | All 390 runs of the 15 and all 286 runs of the 11 shooter exports won across both seeds. |
| Extra modes and interactions | 48/48 runs won on levels 1 and 6. Optional modes can use a physical win condition. The bubble duel can end before completing all word opportunities. |
| Instructions | 55/55 Spanish instruction buttons started playback with a valid clip duration in the local WebKit preview. This does not verify pronunciation or every possible word. |

Normal first-level solver runs for the 15 took 32–54 simulated seconds in the ten-level sweep. In the other 40, Serpiente, Simón, Cápsulas, Hamburguesa and Comecocos exceeded 90 seconds in at least one browser. Optional long challenges intentionally exceed that target. The solver drives scene actions at a fixed step with occasional draws. It is useful for detecting stuck states, not for judging enjoyment, sustained frame rate or real finger accuracy.

The four previously losing browser and level combinations all won on a third seed. That 24-run spot check had three other life-depletion losses. Ladrillos in particular is unforgiving when a falling supply conflicts with the ball. Short WebKit frame samples across 55 games averaged 59.9–60.1 fps per game. These samples do not prove zero allocations or performance under prolonged load.
