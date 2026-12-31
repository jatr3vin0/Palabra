# El Mundo Secreto · The moonlit crossing

Stage 1 lives behind `?secreto=1&level=1` on the preview branch. It never interrupts a family playing the normal map. Try `&hero=boy` or `&hero=girl`, `&gear=0` for the staff or `&gear=1` through `8` for one metal. Without overrides it reads the current pilgrim and armor. The two round buttons at the portal change pilgrim and equipment in the URL only.

## Inside the portal

The camera takes the pilgrim's point of view so the player can see the sword swing, the shield rise and the enemy react on a small screen. Equipped players carry a sword and shield. A new pilgrim can hit and block with a plain wooden walking staff. The portal and first-person views share its shape and wood grain.

Tap the crate with the right picture. Tap the road or the up arrow to follow it, or steer with the left thumb. Search the shoulders of the road for blue gems. Break a barricade, jump a bridge barrier and block the fire. The four crate clearings span 173 metres along a winding path.

Each of the three arches leads into a different part of one dungeon. Walk with the left thumb and drag the scene with the right to look around. Tap a turn arrow for a quarter turn. For hands-off walking, open the map and tap an open square. Steering takes over at any time. The route waits during fights. Follow the blue trail and use the sword button near an object.

In each hall the guide directs the player to a marked chest. Use the action button there, listen for a word and pick its picture from three tiles. Carry the tile to the place the guide names and use the action button to deliver it. The map rings show candidate destinations. Each hall ends with a second picture question to earn the key. Mistakes show the right tile and repeat the question. No helmet tries are spent here.

1. Carry the tile to the key of the color you heard, in the torchlit keep.
2. Cross wooden walkways above the flooded gorge. Take the tile to any lamp, then ignite the other two. Block a fire tower before hitting it.
3. Find the first numbered stone in the stained-glass gallery and activate the others in order. Watch for goblins, bats and slimes on the way back.

Optional chests appear on the map as the player approaches their rooms. Chests and gems add hearts for the run. Jump over a slime as it splashes. Later goblins guard their last two hearts until the player blocks a blow. Losing all hearts in a hall wakes the player at its entrance with solved puzzles and cleared enemies intact. Each layout can be reflected. The floor plan in `vault.ts` controls the map, collisions, available routes and scenery. The renderer keeps one hall at a time and draws nearby stonework in a single batch.

Find the scroll in the fourth clearing. The guide announces the discovery and explains why the verse matters. Its button in the courtyard gives the player time to read and hear it again in safety. The final question reopens that same verse with a blank, reads the full verse aloud and offers three pictures. The speaker repeats the reading.

Drag the scene to aim. Aiming still works with a thumb on the sword or guard so a child can move, turn and fight with two thumbs. Hold the weapon for a chain of attacks in combat. Use the arrow button for the indicated jump, roll or duck. Hold the shield to guard and release to strike back. A late block opens a counterattack. The shrinking line under the call shows time to contact. Block or dodge at least one attack in the series to expose the wyvern. It retreats after three hits. In landscape, the sword drops below the pictures and the raised shield sits to the left so the player can still see the next attack. The sword responds on press, closes the last step, then makes contact. Tap again during the swing to chain attacks. Complete the verse and land the finishing blow yourself. The seven blue stones light as the word door opens. A helmet try shows and speaks the right answer, then returns the missed word to the queue.

Use WASD or arrows to walk, Space to act, Shift to guard, Q/E to turn inside or roll outside, J to jump, C to duck, R to listen, 1–3 to choose and Escape to pause. A mouse uses the same buttons, with right-click to guard.

## Integration

- Psalm 119:105 and Matthew 6:11 use the exact readings and picture questions from Palabra's RV1909 exam bank. The verse, vocabulary and attack order can change on each run.
- The shared planner draws the four hunts, three deliveries, three key questions and the door once. Portable objects get priority for deliveries. When few are known, a tile can carry any familiar picture. A preview with fewer than 27 learned pictures supplies starter candidates without inventing any learning results. Every actual vocabulary choice uses `record` and `flushMastery`. A missed scripture question restores 25 points to the wyvern.
- The pause button, P and Escape open the pause screen. Reading the scroll also stops the fight. Losing browser focus resets held keys. Hiding the page or losing WebGL freezes simulation until both recover. Manual pause survives either interruption. The player gets time to react to a pending attack on return. A separate listener handles interrupted audio with the page still visible, checks for a stalled audio clock on return, and tries again on touch. The current cue plays again after recovery.
- Frame timing lowers resolution, then particle and scenery detail. Append `&fps=1` for rate, 95th-percentile frame time, tier, triangles and draw calls. An interruption clears the timing window.
- Shared changes for this revision are the credits in QuestApp and existing recording keys in spoken. The first version added the lazy preview in Start, the optional tier reader in armor, model fitting in wear and build routing in vite.quest.config and build-static. The 3D chunk, styles, recordings and models stay outside the mandatory shell. Three remains at 0.160.1.

## Art and audio

Medieval Villager, Elf and Wyvern by [Grab3D](https://grab3d.com), CC0. Bat by [nevinera](https://github.com/nevinera/monster-models), CC0. Rigging and motion from [vinish.dev](https://vinish.dev/free-3d-models/), also Goblin, Slime, Castle Knight, Rolled Scroll and Twisted Dead Oak, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Adapted geometry, rigging, size, animation timing and materials. Original source and copyright in the supplied GLBs. [Poly Haven](https://polyhaven.com/license) CC0 textures in JPEG format are [Cobblestone Floor 08](https://polyhaven.com/a/cobblestone_floor_08) diffuse and normal, [Forest Ground 04](https://polyhaven.com/a/forest_ground_04) and [Rock Face 03](https://polyhaven.com/a/rock_face_03). Night sky, word paintings, Spanish clips and effects are from Palabra. The portal, masonry, door, crates, road, weapons, effects and lighting use custom geometry and shaders. The first-person glove and sleeve are a 35 KB extraction from Castle Knight made by `node scripts/secret/hand.mjs`. Both are available even without armor. The fingers hold the handle, the cuff pivots with the wrist and the sleeve reaches the elbow below the screen.

The regular narrator reads the scripture and the vocabulary. A separate 299 KB recording contains Mexican Spanish directions, reactions and a monster warning. The timing table in `guide.ts` selects takes. A second 312 KB recording in `prompts.ts` uses the same guide for the chest, key and scroll instructions. The monster warning and the existing recorded words “regreso” and “pronto” play lower with a short filtered echo. Original recordings are available if the extra audio fails to load. The standard strict check covers the original recordings. The new performances require a listening check.

## Limits

One adventure, three halls, one wyvern. The live counter after the Cross, persistent checkpoint and lock state across closing the app, offline download, complete armor and skin fitting and the full test suite belong to Stage 2. Reloading restarts this demonstration. No physical iPhone 7, Android or iPad measurements yet. Browser frame rates on a Mac cannot certify mobile performance.

## Revised Stage 1 checks

In phone-size browsers on a Mac, two accelerated local runs went through all the halls, the verse, the last strike and seven locks without a page error. Chromium used 375 × 594 with an armored boy and WebKit used 667 × 331 with a girl carrying the staff. Six blur events left play live. The portrait run also lost and restored WebGL at the first crate with the word and hearts intact. The test used map taps and the on-screen controls. These runs exercise game logic and layout. They do not measure how long a person needs or how well the game runs on a phone.

The registered `secret-crossing` check now includes 28 assertions. An attack-only simulation with top equipment makes no progress against the wyvern. Pilgrims with a sword or staff can win by reacting to the calls. It exercises the interruption handlers, immediate strikes, follow-up, guard, a closed attack window, sidestepping, distance, entrance direction and completion of both orientations of the three plans with the staff and sword. Physical phone testing, the regional accent and unaided play remain on the human checklist.

## Earlier Stage 1 checks

The local portrait run on Chromium covered both wrong answers (the verse restored 25 points, a helmet try returned the missed door word) and the personal last strike. The landscape WebKit run without armor got through seven words. Both reached the open gate. Context loss on the first hunt kept the target, the options and the three hearts. The preview loaded over HTTPS in both browser engines. These are browser runs on a Mac.

In the final local static build, the armored girl cleared all seven locks in landscape WebKit (741 × 323). The boy with the staff recovered from a simulated graphics loss in portrait Chromium (375 × 548), beat the wyvern and was sent back after a deliberate miss at the first lock. Both runs finished without page errors.

The static build keeps the secret files out of the six-file mandatory shell. Eleven focused Quick checks passed, including types, registry, credits, voice and the learning simulations. The earlier, wider local Quick run was stopped after the source changed. It also reported differences of one channel value in the unchanged emoji and sign reference grids, the runner's process cleanup test, and the rewards script requiring GNU realpath. The credits, folder registration and repeating animation issues from that run are fixed. No reference images or acceptance thresholds were changed. The wider suite is still unverified.
