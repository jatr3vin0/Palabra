# El Camino • 40-path playtest audit

Open index.html to play. Use review-a1.html for the interactive run charts, grading evidence and replays. Family progress belongs to this browser on this device. Clearing site data clears those records.

## What the checks demonstrate

- See contacts.html for the four bomb outcomes and one deliberate contact test per game. These checks sample interactions and do not cover every object.

Each of the 40 standalone paths has a distinct challenge meter driven by actual game state. Maxing it earns that path’s badge. Examples include feeding both ducks, steering through five rail segments, serving three dishes, guiding four lambs and completing the royal seal order. The previous Spanish tasks remain in the main route. Pausing offers a return to the current objective. Regresar exits an optional challenge. Pasar skips a main target after six seconds without credit.

The 600-row CSV records 15 technical checks per game. The last column names additional review that needs a person. All results describe automated evidence. A1 requires new-player observation for release. No children or other new players participated here.

## Fixes in this audit

- The first fork now blocks the closed castle and accepts a correction to the house. The rooftop replay uses earlier spins for solid obstacles. Run journeys/impacts.mjs to check the fork, crate, rock and turtle.
- The HUD gives a short cue for the current step. Tapping the cue replays the full instruction. Red impacts mark mistakes and gold fireworks mark special rewards.

- Game 5 preserves correct violin notes and gold after a missed note. The bridge is available without finishing the tune. Timing out keeps progress.
- Games 16 and 18 count the jump sequence and either method of passing the lions. The original optional coin arc and chain rewards remain.
- Game 35 no longer charges a life for leaving the wrong fork in family play. Two collision penalties also stopped removing earned coins. Shops and paid shortcuts still cost coins.
- Family rivals use the previous scoring run’s word checkpoints. The in-world companion and the HUD use the same lead percentage. Hollow diamonds mark practice opponents. Local family badges and collected words persist between sessions.
- Each run highlights five rotating Spanish missions. Three wins earn a second chance and two stars on completion. Five earn the third star and a 20-coin bonus. Tap any word for its full spoken instruction.
- The camera audit measures whether targets enter the viewport in portrait and landscape. The Game 1 pixel regression additionally checks the red and blue tubs, red sheet and waving friend. An on-screen coordinate alone cannot certify contrast, occlusion or artistic quality.

## Verification method

The input logger runs each course in order with its challenge at the matching word. The browser harness independently feeds recorded inputs into the bundled player, checks the visible counter and available action once each second for one minute, renders sampled checkpoints, and checks completion, Remix, recovery, the rare event and pause. It advances the rare timer for the browser check. Separate logic tests run the full timer. The secondary camera audit runs the challenge before the path and visits all six secret passages. Results are in checks/. The recorded gameplay files are compressed inputs and telemetry. The Watch links replay inputs. Timings and randomized awards can differ.

The 40-game browser batches use the fallback renderer. The dedicated Game 1 pixel tests run with Chromium software WebGL. No physical iPhone or live multiplayer was tested. The existing standalone and embedded game interfaces are different. These results cover Camino.html and its 40 generated standalone files. The separate road.mjs host adapter does not include the standalone family interface.

## New-player release checks

Watch a fresh player play each path. Record a minute of uninterrupted play, check silence and anticipation before rewards, and ask for the current goal, the closest miss and the rare event they remember. Compare short and long chains with sound. Observe three runs and ask about the changes. At completion, ask for rank, next opponent, gap and earned reward without opening the menu. Record any unclear wording, late cue or control issue alongside its path and word.
