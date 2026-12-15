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
