**Voice lines: STRINGS.json**

# El Camino

## Current campaign playtest

Choose **Nueve retos rápidos** or append `?variedad=1` for a short tour. Paint lanterns, ride a cart, switch on the light, outrun the snake, break the boxes, share bread, choose the sun door, collect water and extinguish the fire. This optional sampler reuses nine campaign entries. All 976 distinct ranks remain in their original stretches.

After a build, `python course-book.py` refreshes the PDF and Markdown from the current ledger if ReportLab and DejaVu are installed. The game build itself requires only Node.

Open **Palabra-Aventura.html** in a modern browser. Select a destination, then Jugar. The separate Ensayo de palabras deck includes plátano and the owner's examples. Direct starts include `?nivel=2` for the bucket and fire and `#sol` for the sun door in the sample. The scene instructions are in Spanish. Use arrows or A/D, Space to jump twice, Down or S to act, and Escape to pause. Touch the word to repeat it. Hold ✦ to brake in depth sections. Select Mapa from pause to return to the selector.

Node 24, no install. Run `npm run build` then `node tests/aventura.mjs` and `npm run check:strings`. The build reads data/actions.txt and data/situations.txt and writes the [action ledger](REDESIGN-WORD-CHOICES.csv) and game. The [40-stretch design](STRETCH-DESIGNS.md) separates planned routes from current interactions. Run `npm test` for the full suite.

This is a standalone playtest with local attempts and device speech. It uses shared room mechanics, provisional vector and emoji art and a selector. It does not supply production host integration, persistent station unlocks, all boss fights or the full authored world maps. Browser speech depends on installed voices. The playthrough harness knows the correct answer and checks route completion. It cannot verify whether a cue is intuitive. The remaining instructions cover legacy demos.

## Legacy prototypes

## Build and play

Build with `node build.mjs` on Node 24 or later. The build strips TypeScript annotations and generates the Spanish string catalogue. It installs no dependencies. Serve this directory with a static HTTP server and open `demo.html`. Add `?semilla=42` to change the deterministic route seed.

Turn a phone sideways to see farther down the road. Portrait play also works. Hold either arrow and use the jump button with a second finger. A short press gives a low jump. Holding jump gives more height. Press jump again in the air for one double jump. Tap the down button while airborne for a ground pound. Break crates by landing on top or slamming near them. The three high green crates each contain a light shard. On a keyboard, use arrows or WASD and Space. Down or S performs a ground pound. Escape pauses. A lit lantern is the restart point after a fall.

## Host integration

Import `createRoadGame` and `STRINGS` from `dist/road.js`. Use `AVAILABLE` from `dist/route.js` to see which stretch IDs the current build supports. The canvas uses a 720 × 1000 logical scene. Pass its CSS width divided by 720 to `setScale` when resizing. The playable geometry sits beneath the HUD. The demo supplies touch buttons using the public input setters.

For either hero, pass a tightly cropped transparent full-body image as `cfg.hero.sprite`. The game animates it and uses a separate hitbox. The built-in boy and girl drawings are used when a sprite is absent. Provide station names and optional vocabulary in Spanish through the host config. The demo makes sound effects with Web Audio and uses the browser's available Spanish speech voice.

## Verification

Run `node tests/solvability.mjs` after building. It exercises 50 seeds at each of two difficulty settings and checks lantern recovery, game over, the demo seed all three shard routes, crate payout, and double-jump and ground-pound controls. The fixed physics step is 1/120 s. Maximum run speed is 365 logical pixels/s, jump launch speed is 850 pixels/s and gravity is 2,300 pixels/s². Coyote time and buffered jump windows are both 100 ms. The tested clean opening route takes about 2 minutes and 11 seconds.

## Behind-the-character prototype

Open `perspective.html` for the standalone perspective version of La huida. It uses a projected Canvas 2D scene, forward auto-run, side steering, jumping, slam and brake. It keeps the original side-scroll demo available for comparison. Drag anywhere on the playfield to steer and tap anywhere to jump. Two taps give a double jump. Swipe down in the air to slam or hold the swipe on the ground to slow down. Use Left/Right or A/D on a laptop. Jump twice with the up button, Space, W or Up. Down and S slow the runner or slam while airborne.

Run `node tests/trail.mjs` after building to check the complete route, crate collisions, spring bounce and checkpoint recovery.

The perspective demo also includes La huida's 25 practice words. A complete run spaces the entire assigned deck along the road and offers up to three optional picture choices. The demo keeps heard words and missed answers locally in the browser. A correct answer awards coins, a one-hit bubble or a temporary magnet. Run `node tests/practice.mjs` to verify the 976-word allocation and this vocabulary loop.

Open `perspective.html?tramo=1` for El Pantano del Desánimo. The main stepping-stone route stays available as floating side logs sink and recover. This stretch uses the next set of 25 practice words and trades the first coin reward for a flag pointing toward a hidden shard. Run `node tests/swamp.mjs` for the complete center route and log timing.

Open `demo.html?tramo=2` for the side-scrolling village playtest. The street and the raised roofs share a route to the plaza. Practice signs use the 24 words assigned to stretch 2, and a right answer can award coins, a bubble or a magnet. The tests check 25 village seeds. Run `node tests/word-fork.mjs` for the separate stretch-4 three-lane decision logic.

The next standalone routes are `demo.html?tramo=3` (Sinai, rockfall and a vertical camera), `perspective.html?tramo=4` (the Gate and the three-path word test), and `demo.html?tramo=5` (the Interpreter's levers and lifts). Use `map.html` to see the chapter maps and local route unlocks. The map currently opens the first 34 local playtests. `tests/hedges.mjs` verifies the physical lane outcomes, including the one-life restart.

Run `npm run strings` to regenerate the F5 catalogue and `npm run check:strings` to verify it without overwriting a stale file. `npm test` runs the available route, vocabulary, reward and encounter tests. The boss state machine runs in Maul’s side-view arena and Apolión’s forward-view arena.

Use `demo.html?tramo=6` through `?tramo=10` for the rooms after the Interpreter. Dust waves and a wash lever, folding trays, fire vents, moving rafts and the rake change how each room plays. `perspective.html?tramo=11` adds physically offset wall openings and rollers. `demo.html?tramo=12` leads to La Cruz. Hold Down on solid ground and jump to use the charged jump. The current tests cover 25 seeds for each new room and road.

The next side routes open with `demo.html?tramo=13`, `?tramo=14`, `?tramo=15`, `?tramo=16` and `?tramo=18`. The chained lion lane runs with `perspective.html?tramo=17` and Apolión with `?tramo=19`. Maul takes three marked landings after his attacks. In Apolión’s arena, hold Down or hold a downward swipe while grounded to guard, then jump into the lit target.

Use `perspective.html?tramo=20` for the shadow valley and `perspective.html?tramo=23` for Vanity Fair. Use `demo.html` with stretches 21, 22, 24, 25 and 26 for the cave, Gayo’s inn, tribunal, Mnasón’s house and Demas’s mine. In the tribunal, clear three gavel rounds by jumping the shockwave and landing on the marked floor. In the mine, look for the bell flash before a cart enters its rail section.

Use `perspective.html?tramo=27` for the salt road and `perspective.html?tramo=29` for the flooded meadow. Side-view stretches 28, 30, 31, 32 and 33 cover the orchard riverbank, the Castle of Despair, the snowy climb, the crumbling cliff and the foggy graves. Hold off between castle attacks, land on the mark and collect the Promise key before the final lock. The snow and cliff sections fit portrait and landscape viewports.
