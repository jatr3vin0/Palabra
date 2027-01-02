# Camino inmersivo · development build · 2 January 2027

Start with `?inmersivo=1` and a fresh local profile. The first title is **La Ciudad de la Destrucción**. A profile that has already started continues its own trip. The old `?secreto=1` route still has twelve dungeons and different saves.

## The city against the two benchmarks

The earlier ravine and castle are now part of Chapters 11 and 16. The comparison uses the original scenarios in [the campaign standard](SECRET-WORLD-STANDARD.md).

| Scenario | Enemy sites | Roles | Crates and jars | Possible star locations | Optional visitor offers |
|---|---:|---:|---:|---:|---:|
| Original 9 · Garganta | 33 | 3 | 28 | 19 | 15 |
| Original 10 · Castillo | 37 | 3 | 32 | 19 | 16 |
| Immersive 1 · Ciudad | 40 | 5 | 42 | 20 | 8 |

The city has 38 moving creatures and two sentries. The four corner routes, overhead walk and canal are optional. Stars still cap at three. The player can meet Evangelista, help a neighbor and share food in addition to the eight visitor offers. The two benchmarks still have more visitor offers. No timed run by an experienced player establishes that the city exceeds the length of the ravine. No play study establishes which is more fun.

The [25 original city goals](IMMERSIVE-01.md) include the five vocabulary ideas. The new three-lock canal uses the actual lesson artwork and recording. Each gate, the crossed ropes and the exit can be revisited. One of two reusable tools can free a neighbor and unlock a shortcut. Four pieces from separate corners restore an alarm. This disables two hazards and increases the dive warning from 1.95 to 2.60 seconds. Protection against skipping the three games remains in effect.

## What ran

- **First pass.** Built the quest, ran the logic suite and captured the twenty approaches, twenty duels, ten interiors and peaceful city in phone-sized browser views. Found a landing that led nowhere, a prompt when no mechanism was nearby, two villains introducing themselves as Apolión and a pose that distorted different skeletons. The regression log tracks the corrections.
- **Second pass.** Checked active-profile vocabulary, interrupted travel, both road directions, missing a test, final rematch and the walk after the river. Fixed the classic station limiting the immersive vocabulary, a missing passage in the city after the river, the final rematch returning to shore and a bad destination phrase. Rechecked affected scenes. The city extension added direct tests for the canal, a moving save, the rescue, the alarm and migration of the old city. The alarm initially failed to extend the warning. The new assertion now passes. See B524 through B533 in [the bug log](../quality/bugs.tsv).
- **Browser checks.** In a 667-pixel-wide touch browser, prepared positions beside the city mechanisms, activated the mechanisms and launched Parejas de la Memoria, Empuja la Palabra and Ladrillos de Palabras. Each real game session was given a simulated loss and returned to the city. The game recorded one, two and three distinct results. The field gate reached the scroll. Tested Road 1 and Road 21 through their teaching screens with prepared departure states. The rendered road identifiers were 1 and 21. The classic map stayed at its starting station. A prepared Road 1 completion entered the marsh with the three city results archived. Chromium and WebKit both traversed the canal, including a wrong lever, a turn into portrait, a rescue with a rope and the field exit. Browser automation used prepared saves for these scenes.
- **Logic checks.** The city tests cover all six game orders, quits, the extra round after a miss, the staff, scripture and seven locks. All twenty chapters have a staff simulation. For Chapters 2–20 it starts at the scroll, uses correct counters and answers and ends at victory. The final run took 228 simulated seconds compared with 107 for the next longest run. The solver separately checks reachability, opening the portal mechanisms, saved decks and simulated full-round results. It directly activates vocabulary powers to check the remaining gate and uses prepared state for the inner sections. The marsh state graph has 2,720 recoverable states. The journey tests cover every departure number, a visit from 14 to 5 via 25, returning to 15 via 35, and the river via 40. Road results are simulated in that test.
- **Registered checks.** `node quality/run.mjs quick --only registry,types,secret-crossing,city-phone` finished green on the local build. It ran 1,570 adventure cases, type checking, the registry and three city browser checks including seven viewport sizes. The production quest build completed with a chunk-size warning. The earlier broad quick run on an older revision finished with 258 green, 16 failed and 8 incomplete. No release pass has been established.

## What still needs work

The [chapter targets](IMMERSIVE-STEPS.md) describe the intended differences. Chapters 2–20 have playable approaches with shared layouts, eight reusable mechanism families, chapter-specific combinations and different adversaries. Ten incorporate sections from earlier dungeons. Some designs are still represented by simplified controls, and some new dialogue is written only. The number of available entries in the learning pool is separate from the count of illustrated and narrated entries eligible for a specific request. No credit for simply hearing a suggested answer.

Do a complete run without prepared saves, check every assignment against the roadmap, finish the 472-item comparison for each chapter and verify spoken cues, physical iPhone 7 performance, heat, calls and offline recovery. The slow-frame test exercises quality reduction under 30 FPS. The test cannot establish a frame rate on real hardware. Each successor still needs a comparison against its predecessor with players. Keep the work local pending review.
