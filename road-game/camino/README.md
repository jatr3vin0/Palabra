Voice lines: STRINGS.json

# El Camino

Open Camino.html for the game or demo.html for the review controls. Both include the art and run from static hosting. Speech uses the Spanish voice installed in the browser. An unavailable voice leaves the written instruction visible. No account or remote runtime is required.

## Playing

Listen, then tap the study picture to continue. The next picture previews a word for later. On a choice, select the picture you hear. For gestures, swipe, tap or hold for half a second. Replay the sound with ♪. Use ? for a hint. A wrong answer costs one heart and reveals the correction. Movement and timers pause during practice.

Use Play to start, or open the gear to choose a map or expand **Elegir entre los 40 caminos** for direct access. Numbers 1–40 correspond to host indices 0–39. The map follows progress in the current browser. Direct links such as Camino.html?nivel=26&semilla=4 select the mine and its seed. Finishing a directly selected course does not clear prerequisites.

To practice words 2 and 3, open Camino.html?nivel=0&practica=rojo. Steer to the red tub on the right and follow the two red sheets in the middle and left lanes. Return to the middle for the jump.

In the Game 1 rooftop challenge, keep your left thumb on Run and slide to Left or Right to change lanes. Lift it to stop on the ground. Your right thumb controls Jump (tap twice for a double jump) and the gold button. Hold Spin on the rooftops, tap Slam in the air, or simply hold Run through both red sheets. The gold button says Acción on the main path.

Other games use screen touches. Hold either side to travel. Tap with another finger to jump. In depth view, drag for precise steering. A downward swipe or **Acción** brakes, interacts or drops through a ledge. Some actions require a hold. Tap the instruction to hear it again. **Pista** spends a hint. A and D or the left and right keys move, Space jumps, S or Down acts, H hints, B enters or leaves a bonus route and Escape pauses. Rotation preserves the simulation.

**Secreto** becomes available after four answers. Each passage contains six challenges. **Regresar** restores the current task. Completed challenges pay once. The shop costs three coins, a rescue pays six, a chest pays nine and every 30 accumulated coins awards a life. At five hearts each additional heart becomes five coins. A forge improvement adds one shield and doubles subsequent single-word coin awards. Armor multiplies net settlement separately. The collectible percentage uses course pickups. Three shards and at most one death earn three stars. Finishing with at least 70 percent of the course coins earns two stars otherwise.

## Review

In demo.html expand **Pruebas y registro**. Choose a seed and apply it, or choose plain or equipped before play. **Ver recorrido · 1** plays recorded keyboard-equivalent input at seed 1 with base stats. **Tomar el control** hands the current run to you. Review replays do not credit map progression. Pause to read the session log of fixture ranks, exposures and outcomes. Replay decompression needs a modern browser with DecompressionStream.

- PROGRESS.md describes the 40 routes. STRETCH-DESIGNS.md and MASTER-PROMPT.md preserve the original brief.
- Acciones-976.csv records the shipped prompts, responses, action identifiers and pictured alternatives. The alternatives column describes physical course objects. The additional recognition pictures are in pictures.ts and gesture mappings are in recognition.ts. From the camino folder, run `npm run test:language` for the paired language trials or `npm run test:language -- 1` to test one game. REDESIGN-WORD-CHOICES.csv is the original planning ledger.
- Pasajes-40.csv lists the six additional tasks for each game. The 48 named challenge types in trails.ts each appear in at least four different games. Secret passages and coin-to-life rewards are shared.
- runs.csv records seed 1 results. These are simulated times for particular routes. They do not establish speedrun minima, device performance or a human enjoyment rating.

## Build and verify

Use Node 24. The runtime has no package dependencies. From this directory run the following commands.

```sh
npm run build
npm run check:strings
npm test
```

Use npm run strings after editing dialogue. The build exports a narrator bank of individual words, short actions and alerts from speech.ts. Record each line once. The player combines clips at runtime. The check compares the generated catalogue with the checked-in file. Host words are separate. Generated numbers and status counters are assembled at runtime. For type checking with TypeScript 5.9 installed, run tsc. The test suite uses fixed 120 Hz updates. The solver takes all 40 games through seeds 1–25 with base stats and with a full kit. tests/replay.mjs replays every stored route and checks that every target is exposed and then answered correctly. tests/bonus.mjs uses movement and button commands to solve the 240 bonus stages.

Side jumps start at 11.7 units per second against gravity 24. Their full rise is about 2.80 units. A second jump at the apex adds about 2.30. A full single jump at a steady 5.65 covers about 5.46 horizontal units. The charged jump rises about 8.00. Forward jumps start at 7.3 against gravity 19, rising about 1.37 units. A second adds roughly 1.15. Currents, lifts, springs, steering, jump release and speed alter those envelopes. The tests verify specific playable routes. The 75 percent margin for every possible optional jump has not been measured.

## Host

Import createRoadGame and STRINGS from road.mjs. host.ts and practice.ts define the configuration and result types. Pass the host's computed help totals after applying the story and exam rules in ARMOR.md. Use a 720 by 1000 logical canvas and setScale when the CSS size changes. The upper 175 units remain reserved for the host. Provide the external input setters for hardware controls. Call destroy when leaving. Standalone play uses the supplied boy with rags through index 12 and the white robe starting at 13. Helmet fit and numeric bonuses are independent.

The host adapter queues nextWords responses by Spanish spelling, forwards matched IDs unchanged and never gives an unrelated live ID credit. The authored task order stays fixed. A due word outside this route cannot replace a task and remains unscored here. The real Palabra scheduler and lesson navigation are external. The supplied standing sprite is used in side view when present. There is no full animated female or body-armor set in this build. The standalone maps, wallet and trophy history are local. Actual phone performance, difficulty tuning with children, full adaptive scheduling and final art review remain open.

Run npm run standalone after building to generate games/ with 40 separate self-contained HTML files. Each opens at its own route and also contains the complete campaign so that map navigation works offline.


## Rendering

Run sh graphics/compile.sh after changing graphics/world.js, then node build.mjs. The WebGL2 renderer uses perspective roads and an orthographic gameplay layer for the side and projected levels. Each render pass uses the same coordinate system as the simulation. Detailed illustrations use layered 3D primitives, with Canvas for labels, effects, background painting and the fallback on devices without WebGL2. Use node journeys/steer.cjs to check multi-touch in Chromium.
