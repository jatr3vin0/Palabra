# Ten-level review

Historical baseline. The [pilgrimage chapter guide](PILGRIMAGE-BOSSES.md) supersedes the shared crown and verification results below.

Baseline b5571570. All 55 games start at each of the ten selected positions. The audit captured the opening and midpoint of each of 550 desktop runs. One run ended with depleted lives. All other runs finished at goal. Aventura takes a world and a stage separately and otherwise reports session level one. The other 54 use the session level.

Across 495 adjacent transitions, 316 scored under 15 on a 0–255 mean absolute RGB difference at two sampled times. This heuristic uses 72 × 80 reductions of the play area and averages the opening and midpoint measurements. It responds to layout, vocabulary, color and animation. It cannot establish gameplay variety. Frases, Deletrea, Conecta, Parejas and Simón in particular frequently repeat the same scene. Several use a tier every three levels. Five games rely on automatic completion at the last answer. All others own their endings. Existing boss and helper logic varies by game and does not provide ten distinct finales per game.

## What changed on games-b-review

Each selected level now has a realm, a guardian and a power earned through consecutive matches. The ten realms and ten powers are shared by the collection. Each game visits all ten once in the first ten levels. Each game has a different ordered pair of returning guardians in its level 10 finale. The last phase combines the two echoes with the crown, a moving exit ring and timed beams. Five gate patterns vary the last return trip. Aventura uses its actual world and stage to choose a route. Positions beyond ten keep the native map and cycle the new sequence.

The last encounter is a separate action phase after the original mission. It uses drag, pointer movement or arrows. Shield and revival perks still apply. Missing a timed hazard costs health independently of the learning record. Consecutive clean matches during the mission unlock an ability for the encounter. No extra vocabulary is graded during it. The original game-specific Super remains available during the main mission. No new or changed spoken lines.

| Region | Guardian | Action |
|---|---|---|
| Bosque de jade | Astado | Slide under the falling star to send it back. |
| Caldera | Salamandra | Pursue a ricochet as its height changes. |
| Fosa de coral | Medusa | Intercept the moving pearl, then carry it to the reef. |
| Catedral de hielo | Búho polar | Crack the shell, then recover the mirrored shard. |
| Tormenta | Mantarraya | Connect both relays before the discharge. |
| Mar de dunas | Escarabajo | Follow the bright star and evade the decoy. |
| Templo hundido | Centinela | Hold the active seal to charge a return. |
| Órbita | Satélite | Intercept an elliptical orbit. |
| Eclipse | Murciélago | Remember the target as it disappears. |
| Ciudad del alba | Corona del abismo | Survive two earlier forms, then bring five cores to moving gates. |

The same illustrated scene now appears behind the native foreground and fills the guardian arena. Native changes include racing routes and weather, card and cable layouts, decoys, market closures, radio interference, four puzzle starting boards, bubble overhangs, ladder and pipe layouts, patrol formations, brick walls, instrument arrangements, bumper triangles, orchard corridors and forest terrain. Other titles keep more of their existing interior layouts. This is a shared collection of environments and attacks, not 550 bespoke maps and enemies.

## Verification

The final all-level sweep recorded 1,094 wins and six losses across 1,100 browser and level pairs. Every pair has a recorded win including additional runs. The six losses were Hamburguesa 6 on both browsers and phone runs of Vuelo 6 and 7 and Barriles 5 and 10. The successful retries include runs before the final landscape-only display correction. Repeats can still lose. All successful level 10 runs traversed all three phases. Serpiente 7 and Defensor 8 previously stalled. Open paths, repositioning stale pickups and ending exhausted pursuits resolved those cases in the repeats.

The automated comparison flagged zero adjacent pairs in the updated captures. This includes lighting and background differences and does not prove that interior layouts are unique. These tests drove the scene solvers in Chromium and phone-sized WebKit. A separate test entered the final Cápsulas encounter directly and completed it using browser touch and mouse input. The phone screenshot revealed a reappearing joystick after rotation. The corrected capture shows the full play surface. Physical device feel remains for owner review.

Some level-one runs exceeded 90 simulated seconds in Serpiente, Simón, Comecocos, Cápsulas and Hamburguesa. The requested source diagnostic filter was clean. The unfiltered check still had 22 diagnostics outside src. The static build passed with the missing voice override. No changes to lesson data, scheduling, engine, kits, missions, or store.

All 15 transferred games also completed their fresh-page runs at full progress with no page errors in 35–57 seconds.
