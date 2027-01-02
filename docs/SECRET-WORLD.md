# El Mundo Secreto · The moonlit crossing

**Camino inmersivo.** The separate [first city](IMMERSIVE-01.md) runs locally with `?inmersivo=1`. Open three game portals and use a carried word in the streets, on the roofs or in the fight. The new architecture reuses the licensed models and recordings listed below. The city meshes, painted walls and ground shader are generated locally. No external assets were added.

**Campaign status.** Levels 1–12 are in the branch preview. The [twelve-level plan](SECRET-WORLD-JOB.md#7-the-twelve-level-campaign) ends at the River of Death and the Celestial City. [Level 12 and audit notes](SECRET-WORLD-LEVEL-12.md) cover the crossing, the duel and the ending.

Stage 1 lives behind `?secreto=1&level=1` on the preview branch. It never interrupts a family playing the normal map. Try `&hero=boy` or `&hero=girl`, `&gear=0` for the staff or `&gear=1` through `8` for one metal. Without overrides it reads the current pilgrim and armor. The two round buttons at the portal change pilgrim and equipment in the URL only.

For a phone test, send the specific Cloudflare deployment URL with that query. Each deployment has its own browser storage. A bookmark for the branch may still have a worker installed from the early dragon demo. That worker can serve the old game on the first visit before its replacement activates. The updated worker in `scripts/pwa/sw.js` fetches the online preview directly on `/?secreto=1` and keeps the normal app's existing offline behavior. Opening the preview requires a connection. No saved data is cleared.

## Adaptive vocabulary

A previously missed word can appear as a courier's request. Later reviews can become a delivery in the port or a word that opens a gate. The time between reviews follows the engine. Opening a chest, speaking to a traveler and approaching a gate decide when the player hears the word.

- A new game enters through `GAMES`. Use `lessonFor`, its pack, `ctx.round` and `ctx.answer` for real choices. Shared listening is the default. The three existing games with custom controls still use the learning engine. Roads pass their road index to `lessonFor`. Use the same profile and site to carry history across activities.
- A new chapter uses `planAdventure` and the existing exploration and reward controls. For a different kind of encounter call `pictureRequests({ fits, avoid })` from `src/quest/pictureRequests.ts`. The optional predicate limits targets to compatible actions. Reserve IDs already allocated to other jobs in the set. Keep each returned word with its choices. Save canonical IDs, the first attempt and help used.
- An eligible card must resolve to its original entry, catalog drawing and exact narrator clip. The art loader checks each tile. Preload just the selected media. Skip optional requests if assets cannot load. The launch catalog has 3,938 such entries among 5,000. The other 1,062 stay outside this feature until their matching visuals are supported. The guide says the complete instruction “Trae esta ficha.” The word has its own recording. This accommodates actions and abstract words as well as objects without inventing an article or recording an artificial sentence.
- Each chapter can host three distinct requests. Caridad, Cristiana and Paciencia accept a picture token from a breakable object or a victory. Find the portrait next to pause in a safe part of the level. A glowing chest means a delivery is ready. Tap the speaker to replay or the lightbulb for help. A new word is shown first. The reward is protection against a hit, a heart or three stronger strikes. A full reserve converts to another useful reward.
- The route can use up to three other due words in its deliveries or gates. When a later gate needs a word outside the modeled prop set, all three choices use the original paintings on matching medallions. Existing physical puzzles and scripture keep their rules.
- Score the first independent response on the active player's card. Hints, immediate correct echoes, muted play and corrections are practice. Save rewards and attempt state across reload. No extra paid voice, model, permanent image file or separate vocabulary database is required.
- `bun scripts/secret/crossing.ts` covers the new-game example, current games and roads, the first missed word, two profiles, actor selection, invalid media and every chapter's assignment. The checks use fixtures. See H05 for the separate physical phone and listening checks.

## Mi viaje

Open the book at a portal, on pause or after a result. Each chapter has a clue, a medal for opening the door and a crown for doing so without a mistake. Best discoveries survive a replay. After a door win or loss, its last three missed words appear first, with other words from that door filling empty places. Tap the pictures to hear Mexican Spanish. These are practice recordings with no grades. A chapter tile opens a page only. The preview stores the journal on the same browser origin, per player. An older win without a saved record cannot be reconstructed.

Look for gold stars above boxes and jars. They show on the map when the supply is known. Collect any three during the chapter to save the last heart once in the boss fight, even if the staff is your only weapon. A block, dodge or Fiel’s pendant goes first. Stars never grant an answer or replace a required part. The gold star at the hearts goes away when spent. The turquoise ring on the strike button runs down with the actual opening. A counter started while the ring is lit can land after it goes out, if the enemy is still within reach. Apolión closes his wings after two unguarded blows in the finale. A third swing provokes a charge.

At the river, Esperanza restores faith, Caridad protects against a current and Vigilante reveals danger for 45 seconds. In the third, eighth and fifteenth stretches, use the last word again to part the reeds. A white dot on the map leads to a pearl, three coins, renewed faith, protection and faster movement. Each inlet reconnects before the word gate. These optional paths add exploration without changing the positions of old save markers.

The chapter link and save now use the same reading as the lesson. The old Psalm link from XI still finds XII with Ephesians 6:16. Old save aliases retire on the first successful checkpoint so they cannot restore a lost attempt. Use the same player, hero, armor and preview address to continue.

## Campaign standard

See the [twelve-road checklist and measured counts](SECRET-WORLD-STANDARD.md). The first seven chapters add thirty optional visits. The first eight now let a player use a successful word again. Every road can bring one ally into the duel. Early routes include visible patrols and the same shield response used later. Patrols are appended to keep older checkpoint indices intact. The castle reserves ingredients across all rooms before selecting star locations.

## Character voices

Eight women have 25 recorded lines in the owner-approved Mexican Spanish cast. We used original fictional performances and kept the finished clips in a single 802,125-byte MP3. The extra audio now loads from the first road. Caridad offers her shield in the first hall. Esperanza and Piedad visit the port. The family map does not fetch this file.

| Character | Where to listen |
| --- | --- |
| Esperanza | Portal in 3, 10, 11 and 12, the valley, the fair, trades and calls for help |
| Discreción, Prudencia and Caridad | The three tower meetings in 4. Discreción also greets travelers in the later villages. Caridad offers a shield. |
| Piedad and Paciencia | Work and trades at the fair in 8 |
| Cristiana and Desconfianza | The castle rescue, bread and false shortcut in 10. Cristiana also offers water in 11. |

The timings in `peregrinas.ts` identify complete lines. Short common cues like thanks and the heart reward share female takes. For a shared phrase pass the speaker to `Game.cue` and test it against the male and narrator versions. The lesson word that follows is a separate recording. The ordinary narrator and scripture recordings are unchanged. No pitch shift is applied to these women. The game saves who was speaking alongside the checkpoint and lets the voice finish before automatic route reminders.

Still missing is Señora Burbuja’s take. Her offers appear in writing with a bell. The knight keeps his own line even where both characters say the same thing. Check the balance, regional pronunciation and interruptions on a physical phone before family release.

## Inside the portal

The camera takes the pilgrim's point of view so the player can see the sword swing, the shield rise and the enemy react on a small screen. Equipped players carry a sword and shield. A new pilgrim can hit and block with a plain wooden walking staff. The portal and first-person views share its shape and wood grain.

Tap the crate with the right picture. Tap the road or the up arrow to follow it, or steer with the left thumb. Search the shoulders of the road for blue gems. Break a barricade, jump a bridge barrier and block the fire. The four crate clearings span 173 metres along a winding path.

Each of the three arches leads into a different part of one dungeon. Walk with the left thumb and drag the scene with the right to look around. Tap a turn arrow for a quarter turn. For hands-off walking, open the map and tap an open square. Steering takes over at any time. The route waits during fights. Follow the blue trail and use the sword button near an object.

In each hall the guide directs the player to a marked chest. Use the action button there, listen for a word and pick its picture from three tiles. Carry the tile to the place the guide names and use the action button to deliver it. The map rings show candidate destinations. Each hall ends with a second picture question to earn the key. Mistakes show the right tile and repeat the question. No helmet tries are spent here.

1. Carry the tile to the key of the color you heard, in the torchlit keep.
2. Cross wooden walkways above the flooded gorge. Take the tile to any lamp, then ignite the other two. The Mexican guide calls them “lámparas” and says how many remain. Block a fire tower before hitting it.
3. Find the first numbered stone in the stained-glass gallery and activate the others in order. Watch for goblins, bats and slimes on the way back.

### Two gates in Level 1

The first key opens its gate directly so the player learns the route. The other two wake a mechanism at the marked door. Each uses an object the player just delivered. Keeping the puzzles in the halls lets the player see the gate lift when the mechanism works.

- **Flooded gorge.** Swipe the floating crate or tap an arrow. The crate keeps moving until a brass post or the rim stops it. It must come to rest on the matching picture to sink the plate. Four starting layouts each take at least five pushes.
- **Stained-glass gallery.** Listen for the delivered word, then turn the mirrors by tapping them. Follow the light from the sun to the matching picture. A beam that reaches a different picture changes color and the narrator repeats the target. The three possible routes each need at least three turns. If two deliveries could both answer the cue, the gallery prefers an earned key picture in place of the ambiguous choice.

Tap the speaker to hear the instruction and word again. Tap **Pista** (the bulb in portrait) for one move from the current position. A moving trail and a spoken direction show the next push. A gold ring marks the next mirror. The player still makes the move. **Otra vez** resets only the mechanism. Neither help nor trial moves spend hearts, change the earned key, use a helmet try or grade a word. The delivery, key, dragon and word door questions still go to the learning engine.

On a keyboard use the arrows or WASD to push, 1–5 to turn a mirror, H for help, R for replay and Backspace to reset. Escape pauses. Future levels should introduce one or two different physical puzzles with optional hints. The remaining ideas are reserved for those levels.

Optional chests appear on the map as the player approaches their rooms. Chests and gems add hearts for the run. Each hall also has two crates and two glazed pots with red hearts. One is in reach on entry. Break one with the sword or staff to replace a lost heart. At full health it can raise the bonus to two hearts. A check beside the heart means the bar was already full. Heart marks appear on the map when the supply comes into view. Block a slime splash or jump over it. Its last heart always takes sword damage. Later goblins guard their last two hearts until the player blocks a blow. Losing all hearts in a hall wakes the player at its entrance with solved puzzles and cleared enemies intact. Each layout can be reflected. The floor plan in `vault.ts` controls the map, collisions, available routes and scenery. The renderer keeps one hall at a time and draws nearby stonework in a single batch.

Find the scroll in the fourth clearing. The guide announces the discovery and explains why the verse matters. Its button in the courtyard gives the player time to read and hear it again in safety. The final question reopens that same verse with a blank, reads the full verse aloud and offers three pictures. The speaker repeats the reading.

Drag the scene to aim. Aiming still works with a thumb on the sword or guard so a child can move, turn and fight with two thumbs. Hold the weapon for a chain of attacks in combat. Use the arrow button for the indicated jump, roll or duck. Hold the shield and tap the sword with a second finger, or release and strike. A blue check confirms the block. The next hit within 2.14 seconds deals double damage in a hall. A gold number shows damage. A crossed shield means armor stopped the blade. In the courtyard a block spends one charge, even against a bomb, and gives 1.22 seconds to counter. The shield lowers when empty and recharges on the dragon’s rest. The shrinking line under the call shows time to contact. Block or dodge at least one attack in the series to expose the wyvern. It retreats after three hits. In landscape, the sword drops below the pictures and the raised shield sits to the left so the player can still see the next attack. The sword responds on press, closes the last step, then makes contact. Tap again during the swing to chain attacks. Complete the verse and land the finishing blow yourself. The seven blue stones light as the word door opens. A helmet try shows and speaks the right answer, then returns the missed word to the queue.

Use WASD or arrows to walk, Space to act, Shift to guard, Q/E to turn inside or roll outside, J to jump, C to duck, R to listen, 1–3 to choose and Escape to pause. A mouse uses the same buttons, with right-click to guard.

## Integration

- Scripture is limited to Reina-Valera 1960. Both Stage 1 passages use 1960. Check [Mateo 6:11](https://www.bible.com/es/bible/149/MAT.6.11.RVR1960) with `&verse=mateo` and [Salmo 119:105](https://www.bible.com/es/bible/149/PSA.119.105.RVR1960) with `&verse=salmo`. Without an override a learned word can determine the verse. `scripture.ts` keeps each verse, edition, answer and recording together so an older exam entry cannot change the scroll. The last question removes the answer from that same text. The [translation credit](https://www.americanbible.org/rights-and-permissions/) is under Créditos · 3D.
- The active player supplies the picture pool and actual review cards to the Palabra planner. It draws the four hunts, three deliveries, three key questions, the dragon test and seven locks once. Portable things take priority at chests. The dragon prefers a learned word that occurs in the verse. If neither verse matches the player, the opening crate teaches the missing word and the dragon asks for another learned picture before the scroll. The door prefers seven distinct learned words. When the profile lacks enough learned words, only pictures already required to pass the hunts and halls can fill the gaps. A first visit gives the player a chance to hear and see new targets, including a returning player's refreshers. Each answer goes to `record` as a three-picture choice, then `flushMastery`. Getting one right in the dungeon does not grant mastery. A missed verse restores 25 points to the wyvern.
- The pause button, P and Escape open the pause screen. Reading the scroll also stops the fight. Losing browser focus resets held keys. Hiding the page or losing WebGL freezes simulation until both recover. Manual pause survives either interruption. The player gets time to react to a pending attack on return. A separate listener handles interrupted audio with the page still visible, checks for a stalled audio clock on return, and tries again on touch. The current cue plays again after recovery.
- The adventure opens outside the main app screen, so `viewport.ts` handles browser zoom for this route. During play it cancels pinch gestures and double clicks. If the browser still zooms, the whole stage tracks the visible area and inverts the zoom. Touch positions use the canvas bounds so movement, aiming and crate taps stay aligned. A resize or pan keeps the current game and puzzle.
- Frame timing lowers resolution, then particle and scenery detail. Append `&fps=1` for rate, 95th-percentile frame time, tier, triangles and draw calls. An interruption clears the timing window.
- Shared changes for this revision are the credits in QuestApp and existing recording keys in spoken. The first version added the lazy preview in Start, the optional tier reader in armor, model fitting in wear and build routing in vite.quest.config and build-static. The 3D chunk, styles, recordings and models stay outside the mandatory shell. Three remains at 0.160.1.

## Art and audio

Medieval Villager, Elf and Wyvern by [Grab3D](https://grab3d.com), CC0. Bat by [nevinera](https://github.com/nevinera/monster-models), CC0. Rigging and motion from [vinish.dev](https://vinish.dev/free-3d-models/), also Goblin, Slime, Castle Knight, Rolled Scroll and Twisted Dead Oak, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Adapted geometry, rigging, size, animation timing and materials. Original source and copyright in the supplied GLBs. [Poly Haven](https://polyhaven.com/license) CC0 textures in JPEG format are [Cobblestone Floor 08](https://polyhaven.com/a/cobblestone_floor_08) diffuse and normal, [Forest Ground 04](https://polyhaven.com/a/forest_ground_04) and [Rock Face 03](https://polyhaven.com/a/rock_face_03). Night sky, word paintings, Spanish clips and effects are from Palabra. The portal, masonry, door, crates, road, weapons, effects and lighting use custom geometry and shaders. Both gate mechanisms use original geometry and painted surfaces in `relief.ts`, existing word paintings and recorded directions from the Palabra library. They ship without additional asset files. The first-person glove and sleeve are a 35 KB extraction from Castle Knight made by `node scripts/secret/hand.mjs`. Both are available even without armor. The fingers hold the handle, the cuff pivots with the wrist and the sleeve reaches the elbow below the screen.

The Mexican guide reads the scripture at natural pitch. Only the selected reading loads, about 39 KB for Mateo or 52 KB for Salmo. The vocabulary keeps the regular Palabra narrator. A separate 299 KB recording contains Mexican Spanish directions, reactions and a monster warning. The timing table in `guide.ts` selects takes. The 356 KB recording indexed in `prompts.ts` contains the chest, lamp, key and scroll instructions. Each lamp direction has its own spoken line and replay. The monster warning and the existing recorded words “regreso” and “pronto” play lower with a short filtered echo. Only combat cues can fall back to the shared recordings. The standard strict check covers the original recordings. The new performances require a listening check.

## Strict review of Stage 1

1. In the first films, fast players could swing before the first word, interrupt the chest directions, skip the scroll or answer from a picture still on screen. Now the narrator gets the floor. A large picture teaches the word and disappears before the choice. At the door the player has to remember. Returning players practice pending refreshers before the locks. The warning gets a grace period on manual resume, too. The dungeon respects the shared resolution cap and follows its changes. The simulated 12 fps phone also runs at 12 on a 120 Hz display. Nine speed checks passed unchanged. The new tests caught eight failures first. An accelerated 852 × 345 Chromium staff run cleared three keys, two gates and seven locks.

2. A blind portrait reviewer lost sight of the crates after a miss and found a rock over the barricade. A missed swing now steps back. The path corrects its lane and checks trees and cliffs against the full road, including bends far from the point that planted them. The same wrong tap on a 390 × 844 recording went from one partial crate to three full choices. The reviewer also reported competing chest and heart directions. The guide now keeps the chest goal, then confirms travel. The 30 px chest on a 667 × 290 map now has a separate 46 px button. Both keys stay available because the player must understand the color. The lock tests caught a second timing bug on the frames after the first lock.

   The Stage 1 preview now offers **Seguir** after a closed tab. It restores the actual deck from word IDs, hall, enemies, health, key, mechanism and locks. An answer is committed before the feedback, so closing on a chime cannot repeat the grade or erase a missed try. A last miss invalidates the bookmark before the laugh. A real tab close and reopen at the first hall reproduced the loss before the change and restored the hall after. This isolated recovery uses no live map or reward fields.

## Limits

One adventure, three halls, one wyvern. The live counter after the Cross, live save integration, offline download, complete armor and skin fitting belong to Stage 2. The preview bookmark needs the same site, player, hero, gear and reading selection, available browser storage and a connection on reload. It does not travel between preview addresses. No physical iPhone 7, Android or iPad measurements yet. Browser frame rates on a Mac cannot certify mobile performance.

## Revised Stage 1 checks

In a local 852 × 345 touch browser, holding guard through a slime attack and pressing the sword with a second touch reduced the slime from three hearts to one. The next strike defeated it. The player kept all four remaining hearts. The entrance crate and pot each recovered a single missing heart. The third entrance also fit at 375 × 548. These are simulated touch tests on a Mac.

In phone-size browsers on a Mac, two accelerated local runs went through all the halls, the verse, the last strike and seven locks without a page error. Chromium used 375 × 594 with an armored boy and WebKit used 667 × 331 with a girl carrying the staff. Six blur events left play live. The portrait run also lost and restored WebGL at the first crate with the word and hearts intact. The test used map taps and the on-screen controls. These runs exercise game logic and layout. They do not measure how long a person needs or how well the game runs on a phone.

The returning-phone regression in `update-page` switches builds while the installed worker still controls the browser. It verifies that the first preview opens the current program and the regular game still launches offline. A separate browser run with the actual early demo and the three-hall game reproduced the stale preview before the change. In landscape Chromium with zoom forced to 2.1× at the final Psalm question, all three picture buttons fit. Touch input selected camino and opened all seven locks at that scale.

In a simulated 852 × 345 landscape browser at 1.6× zoom, the earlier game lost all or part of eight of nine controls and prompts. With the fix, all nine stayed in view in Chromium with browser zoom enabled for the test and WebKit with a simulated visual viewport. The checks included zoom up to 2.35×, rotation, opening the map, a pause and reading the remaining lamp count. Two simulated touches in Chromium moved and turned with the shield raised and swung the sword at normal size and at 1.6× zoom.

In an accelerated 852 × 345 Chromium test, the pilgrim earned three keys, used the hint controls to solve both gates, answered the scroll and opened all seven word locks at 2.1× zoom. A separate layout check covered both gates in portrait and landscape from 320 × 454 and 667 × 290 through 1024 × 768, including a forced 1.9× zoom. It checked each button center for obstructions and each edge against the visible area.

The registered `secret-crossing` check includes 187 assertions as of round 18. The gate checks exercise every crate position and every mirror combination for each layout, the key requirement, interruption, reset, ambiguous pictures and the seven recorded cues. The added cases cover holding guard, attacking through a block, slime damage, bomb counters, breakable hearts, profiles with and without a known scripture word and a first visit. Nine cover zoom, touch coordinates, cleanup, lamp directions and recordings. Seven cover the approved edition, the exact text and blanks, the two audio files and reuse of the reading at the last blow. An attack-only simulation with top equipment makes no progress against the wyvern. Pilgrims with a sword or staff can win by reacting to the calls. It exercises the interruption handlers, immediate strikes, follow-up, guard, a closed attack window, sidestepping, distance, entrance direction and completion of both orientations of the three plans with the staff and sword. A local Chromium check confirmed that each scroll used its own normal-speed recording on discovery, manual replay, courtyard review, the final question and a wrong answer. The picture choices were reachable from 320 × 454 through 768 × 1024, including 667 × 331 landscape. Physical phone testing, the regional accent and unaided play remain on the human checklist.

## Earlier Stage 1 checks

The local portrait run on Chromium covered both wrong answers (the verse restored 25 points, a helmet try returned the missed door word) and the personal last strike. The landscape WebKit run without armor got through seven words. Both reached the open gate. Context loss on the first hunt kept the target, the options and the three hearts. The preview loaded over HTTPS in both browser engines. These are browser runs on a Mac.

In the final local static build, the armored girl cleared all seven locks in landscape WebKit (741 × 323). The boy with the staff recovered from a simulated graphics loss in portrait Chromium (375 × 548), beat the wyvern and was sent back after a deliberate miss at the first lock. Both runs finished without page errors.

The static build keeps the secret files out of the six-file mandatory shell. Eleven focused Quick checks passed, including types, registry, credits, voice and the learning simulations. The earlier, wider local Quick run was stopped after the source changed. It also reported differences of one channel value in the unchanged emoji and sign reference grids, the runner's process cleanup test, and the rewards script requiring GNU realpath. The credits, folder registration and repeating animation issues from that run are fixed. No reference images or acceptance thresholds were changed. The later review records the separate project checks below.

## Follow-up play tests

3. The saved build passed eight focused checks, including 126 crossing cases and all nine speed checks. The HTTPS preview completed all three halls, seven fights, the two puzzles, the dragon question and all seven locks at 667 × 331 with a forced 2.1× zoom at the question. Browser controls selected the answers. The test uses the displayed word and accessible labels as a proxy for understanding. Always picking the first door picture lost a separate staff run. The random chance of guessing seven independent three-way choices correctly on the first try is one in 2,187.

   Chromium and WebKit both kept the first word and three hearts after suspending the audio context. The audio clock resumed, and a second source played for the same word. Both passed six sizes, a manual pause, a disconnection after loading, 11 taps during a correction, reloading the active chest and delivering the right answer. Chromium also passed a page freeze and graphics loss. A route sweep checked 35,908 origin/destination pairs on six plans, then walked from the entrances to all 452 squares with foes disabled for the isolation test. No route stalled. Listening to both scripture files, the guide and the dungeon prompts matched the words on screen. No new gameplay failure or further change justified in this pass. This does not measure comprehension in children, regional accent, phone temperatures, cellular calls or offline launch.

4. A staff run with real-time touch input uncovered a blocker. A destination tap during Otra vez could send the pilgrim from the lamp toward a waypoint in a different corridor. Replanning from the lamp took the wake test from 0 of 28 destinations to all 28. An accelerated 667 × 290 browser run deliberately spent the last heart in the flooded hall, tapped a lamp before waking, kept the delivery and proceeded to the seventh lock. The earlier clean pass no longer counts.

   A second blind reviewer on a landscape phone layout found the three identical lamp shortcuts confusing. They now use a gold circle, a blue diamond and a pink square in both places. The symbol stays with the same lamp. The map also uses key-colored outlines and retires both pedestals when the player earns the key. Both choices are still offered until the player understands the color.

   A WebKit run at 741 × 323 reloaded during a chime, then during a forgiven miss. One lock stayed open. The spent try stayed spent and the missed word returned last. Closing the tab on the last miss did not offer a resume. The desktop mouse run at 1366 × 768 and tablet-sized run at 1024 × 768 also passed. Test windows and accelerated runs cannot establish play time, sustained performance or the response to a real cellular interruption.

   The landscape reviewer could defeat the armored goblin only after discovering the sustained hold. A tap during a defense warning now raises the shield for one hit. Holding still works, as do two-thumb counters. A late sword tap cannot damage an armored creature until the player blocks. Moving enemies also need a clear approach as wide as their bodies to avoid the inside of the railing on a rematch. The approach, four small enemies, fire crossing and boss now have specific checks.

5. Retested the saved gameplay build `db9df910`. A normal-speed, touch-only Chromium run at 667 × 290 took 453 seconds with a girl carrying the staff. It included 1,886 simulated touch events, early attack taps, a wrong choice at both the first chest and key, both hint paths, three keys, seven encounters, the Psalm and seven locks. That is the time of one scripted route, not a time to promise a family. The armored boy finished on the deployed preview at 667 × 331 with 2.1× zoom. Both browser engines passed the six-size interruption and reload test again. A matched portrait film against a goblin showed one shield tap going from losing one of six hearts to keeping all six and lighting the sword. Reviewed the films and found no new defect or worthwhile change in this pass.


6. The first version of this round passed ten consecutive staff runs at alternating 667 × 290 and 375 × 548 with 181 shield taps. These accelerated runs use a mix of touch, keyboard and scripted button activation. Tablet windows at 768 × 1024 and 1024 × 768 and the 1366 × 768 desktop passed. A separate 375 × 548 run stopped for each decision at the door. Listening to the actual replay buffers and seeing only the three pictures gave seven correct first choices (izquierda, uva, ventana, ciudad, sí, camino, paloma). The test checked the written words after the choices. Another run stayed disconnected for two minutes at the chest, kept the word and hearts through a close and reopen, and did not offer that save to a different hero, outfit or verse.

   The fresh portrait reviewer earned two keys, but found matching up arrows and a fire tower that looked like a goal. The route to a lamp also disappeared at a bonus chest. A phone check reproduced two identical controls and a different instruction icon. The walk button now glows with the road chevrons, the jump stays a single arrow and the guide matches the next control. The icon test passed after rotating through three sizes. The first chest awarded an extra heart. The separate delivery and key words are intentional, since each key requires a new answer.

   The tower now has an iron grate, a jagged rim and a warning triangle on the map. The shield cue starts when armor takes effect, including a goblin changing defense and the moment a counter ends. At the optional chest the swing now finishes before a new route can pull the player out of reach. Six walks across the two bridge layouts kept both the heart and the destination. The earlier clean pass no longer counts.

7. The saved build `4ed6a293` cleared the three halls and seven locks with the staff in an accelerated 667 × 290 run with 17 recorded clicks on picture choices. The tower now calls for a block on contact and a counter after a successful block. A second run against the deployed build, with the browser allowed to zoom, passed at 2.1× from the Psalm through all seven door words. All picture centers and edges stayed in view. The unmodified viewport had held at 1× during an earlier attempt to force zoom.

   Two accelerated runs reported a missed key answer. A trace caught the automation losing the button location before sending a tap. Checking the hit point in the page before sending the touch and recording pointer and click events got through the question. This is evidence about the test setup. It cannot rule out a missed tap on a device. No new reproducible game fault or design change emerged in this pass.

8. On the previous version a normal-speed armored run with only touch input on the deployed 667 × 290 screen won in 417 seconds, with 1,602 simulated touch events. An independent ten-game staff run completed ten times with 157 picture clicks and 177 shield taps. WebKit preserved the try count, repeated the missed word last and offered no way around a loss.

   The fresh reviewer reached the cargo puzzle and reported confusion between the picture for learning and the crate for answering. Holding a finger across that transition on 390 × 844 actually scored a correct answer on release without the player choosing a picture. The field now accepts only taps that start and end on the same playable screen. The listening picture has a blue ring and sound indicator. A miss repeats the word with a retry arrow. Repeating the gesture on 390 × 844, 667 × 290 and 320 × 454 kept all three crates intact. A new tap broke the right crate on all three.

   The reviewer also reported two buttons lit for ¡Salta! and uncertainty about when a shield tap counted. Only the spoken action now lights up. A check appears next to Escudo when the guard is up. Blocking a slime still works. A portrait browser run verified both states. The introduction intentionally teaches a picture before a first choice. The door tests the word without that introduction. The picture for sí contains a check mark, so its meaning should be watched with a child. The word remains eligible as both answer and alternative. This pass restarts the clean count.

9. The deployed build `6c76deec` opened at the portal. In a 667 × 290 Chromium window the armored boy earned all three keys, solved both gates and finished the Psalm and seven locks. To reproduce the earlier zoom problem, the browser was allowed to zoom and forced to 2.1× at the question. Every picture center responded and all edges stayed in view. The accelerated run used the displayed words and accessible labels for answers.

   Chromium and WebKit each tested six phone layouts, repeated blur events, replay, audio suspension, a network cut after loading, manual pause and reloading the chest after eleven extra taps during correction. Both restored the same word and three hearts and reached delivery. Chromium also restored a frozen page and lost graphics context. Reviewed the films at phone size. No new gameplay defect or change worth keeping in this round.

10. On the round 8 build a normal-speed public run finished in 415 seconds with 1,410 simulated touch events. Ten consecutive accelerated staff runs completed in one tab with 155 picture clicks and 205 shield taps, alternating upright and landscape. The tablet layout at 768 × 1024 and the desktop at 1366 × 768 passed.

    A fresh landscape reviewer reached the waterfall maze and pointed out that manual walking could still hide the choices. Repeating the push on an 844 × 390 layout left only part of one label. Pushing diagonally left the camera looking into trees. The same faults appeared on the other rows and steering cancelled a second thumb's selection. All twelve checks failed before the repair. The player now stops at reading distance, turns toward the center of the row and approaches only after a choice. Matching phone films at 844 × 390, 390 × 844 and 320 × 454 show all three labels after the same pushes. All 167 checks passed. The reviewer also discovered holding attack by experimenting. Repeated taps still work. I kept the short spoken ¡Ataca! cue so both actions work without a new instruction competing with combat. This round restarts the clean count.

11. Held the stick forward for 1.2 seconds and kept it down while a second touch picked a crate. The center, left and right answers all worked, at 844 × 390, 375 × 548 and 667 × 290 respectively. Reviewed the two-thumb films and the saved build `e385d12f` at phone size. On the public preview a normal-speed 667 × 290 run finished in 414 seconds with 1,564 simulated touch events. It recovered from deliberately missing a delivery and a key question, solved both mechanisms, found the Psalm, answered the challenge and opened seven locks. A second accelerated run at 2.1× zoom reached all eight final picture choices with no clipped buttons. No new fault or improvement worth keeping emerged.

12. The previous gameplay build completed another ten consecutive staff runs with 157 picture clicks and 180 shield taps. The latest independent reviewer played five minutes in landscape, used the map and heart pot, and reached the third lamp. The reviewer found the attack button could send the hero to the middle crate regardless of the intended answer. The first lamp also used a different icon from the other two. All six new checks failed before the change. A hand now signals a direct tap on the picture. The tap or number key triggers the hero's swing. A generic attack cannot select a distant crate. All three lamps use a flame and all three numbers a check. An enemy still gets the combat controls.

    An 844 × 390 run recorded the icons on each of the six approaches, won all three keys, and lost when always choosing the left picture at the door. The earlier test logged the loss but its report omitted the shield count. The complete report confirmed 18 blocks attempted and a loss. The recorded introduction remains deliberately easy and the door tests later recall. All 173 cases and nine speed checks passed. The clean count restarts.

13. The public preview of `f3edc99a` started at the portal with a clean save. On the 667 × 290 phone layout, twelve taps where the sword had been could not answer. A normal-speed touch run with 1,610 simulated events completed in 417 seconds. It included deliberately missing the first item and the first key question, three halls, both puzzles, seven encounters, the Psalm and all seven words. The same deployment passed a separate accelerated run with 2.1× zoom forced for the last question and the door. As before, this uses button labels to model word recognition.

    Chromium and WebKit passed the interruption, rotation, replay, disconnection and reload checks again. Reviewed the phone films, including the first crate, the flood crossing, the glass puzzle and the transition from the dragon to the door. No new gameplay problem or change worth making in this round.

14. The last build completed ten staff games in a row in one tab with 157 picture clicks and 177 shield taps. The desktop mouse and tablet tests also reached the seventh lock. WebKit preserved the word order and the spent try through interruptions and removed the bookmark on the last wrong answer.

    A fresh reviewer rotated the phone, reached the third lamp and reported two portrait visibility issues. The idle weapon covered part of the first heart and small foes. Against white water it was almost impossible to tell which lamps were lit. Matching 375 × 667 views showed both problems. Four new checks failed first. The new lamp has a solid warm flame anchored in its bowl in place of the second glow. The weapon rests farther to the side in narrow halls and returns to its original pose for attacks and blocks. The same views now show the whole heart and a distinct flame against the waterfall. All 178 cases passed. I kept the first picture lesson and the later unaided recall. The new review found no issue with route recovery or controls. This round restarts the clean count.

15. Played the published `03bbb567` build from portal to door in landscape Chromium. The normal-speed 667 × 290 run took 417 seconds with 1,612 simulated touch events. The player tried twelve early taps and two deliberate mistakes, recovered, earned three keys, solved both gates, completed seven encounters and answered the Psalm and all seven word locks. Another run forced zoom to 2.1× at the question and kept every answer in view. A staff player who always picked the first picture at the door lost. These are scripted strategies using the displayed words and button labels. Chance guesses remain possible.

    The two browser engines passed the six-size rotation and recovery tests on the same code. WebKit kept the first lock and spent try, brought back the missed word and did not allow a resume after loss. The matched portrait screenshots leave the whole heart and the warm flame visible. I found no new issue or worthwhile improvement after reviewing the phone runs.

16. On the same gameplay build, ten consecutive staff games in one tab passed, alternating between upright and landscape. The tablet and desktop runs reached the seventh lock too. A fresh 1194 × 834 tablet reviewer found a heart and reached the grape delivery in the waterfall hall. They deliberately tried the other key and asked for a clearer handoff. In a replay with sound, a wrong key kept the tile and repeated “Lleva la ficha a la llave azul.” At the blue key I heard a new instruction and “escucha” for the new picture question. Highlighting only the correct key would give away the Spanish color. Both remain visible. The change of task may be less obvious with the sound off.

    Full run 53089384238 caught a release check that rejected the finished adventure but passed when the entire directory was missing. I reproduced both results. No other delivery inventory used the old rule. The eighth web-address check now requires the two linked bundles, ten models, four textures and four recordings. The media must match the source bytes. A clean build passed. Nine copies with the directory absent, a missing Psalm, an extra file, a subdirectory, altered audio, altered model, a symlink, a renamed bundle or an unrelated file at the root all failed. The clean count restarts for this repair.

17. Checked the public preview for `6789d67a`. All 18 models and media files and the stylesheet matched the local build byte for byte. The only eight bytes that differed in the adventure script were the hash of its parent app import. The normal-speed run through the portal took 412 seconds and 1,610 simulated touch events on a 667 × 290 landscape screen. After the two early mistakes the player earned all three keys, solved both gates, used the Psalm against the wyvern and opened seven locks.

    Separately I enabled zoom in the test browser and forced 2.1× for the final question and door. The film and the eight successful touch selections confirmed all the choices stayed reachable. The scripts used the visible text and accessible labels to model word recognition. Reviewed both films. I found no new problem or improvement worth keeping.

18. The owner asked to stop after this round. On the published round 16 build a reviewer with only the game reached the first road after the blue key. The map and correction were usable. The reviewer reported a pillar hiding part of a goblin and a bat and a blank wall under “Camino abierto.” I saw the same things in the 750 × 342 frames. Six combat placements failed the new checks on the two stone layouts and their reflections. A further three checks exercise the return portal in each hall. Before the fix only the two puzzle gates drew a portal, and all three new tests for a shared visibility rule failed.

    A creature now waits for enough room at a bend for its body and the pillar. Walking keeps the original width. The first key now reveals the same return portal as the two solved puzzles. Matched views show the blade clear of the pillar and the portal in place of bare stone. I checked all three exits. A short accelerated 750 × 342 staff run on the repaired build used 17 shield taps, handled the two planned wrong answers, solved both gates and finished the scripture and seven word locks. The nine focused Quick checks passed, including 187 adventure cases, all nine speed checks, all eight delivery checks and 13,258 recording checks.

    I kept both colored keys as choices because the guide names a color. I kept the teaching pictures on the first encounter because the last door checks recall without a preview. An early bat can fall to a quick strike before it can land a blow. The later armored enemy still needs a block. The first lesson in blocking might come late for a fast player. A separate player with the strongest helmet always picked the middle door picture, guessed one word correctly and lost after four misses. That strategy failed in this run. Lucky guesses are still possible.

    The first WebKit run stopped with repeated graphics context loss messages when the session was interrupted. It counts as incomplete. On a clean restart the door test passed both before and after the last two changes. The repaired 741 × 323 build reopened after the first correct answer with one lock and one spare try. Missing corona consumed the try and the next reload kept one lock with no tries. Corona came back after six locks. I deliberately missed it again. Reopening offered no way to undo the loss. This tests browser reloads. A forced shutdown by the phone remains unverified.

    The earlier broad Mac Quick run had four failures out of 82 checks. The two checks involving image fingerprints passed separately with the project's Python setup. I did not establish a clean broad local rerun of runner cleanup or the interrupted-update self-test. Do not infer that a previous build's verdict certifies these last two gameplay changes. Real calls, heat and memory on an iPhone 7, physical tablet and Android behavior, unaided play by children and lasting recall for a new learner are unverified. Two clean rounds have not been established. No Stage 2 work.

## Level 2 · Puerto de las Campanas

The owner opened Level 2 after the round 18 stop. The ten design changes are in [the port plan](SECRET-WORLD-LEVEL-2.md). Use `?secreto=1&level=2&verse=mateo&gear=7&hero=boy` for the new preview. Level 1 also offers II after a win. The normal family map, automatic portal counter, installation and later levels remain outside this preview.

I used one navigable port so a player can look back and see what a word changed. The same grid controls the water, pathfinding, reflections of the route, compass, side coves and three lifting bridges. Tap the map for a destination or follow the compass. Manual steering cancels the walk. Correct answers uncover treasure routes, start the mill, ring the bells, restore the fountain and open the way to the scroll. The second map button follows a revealed treasure detour. A bonus chest adds a heart to the limit for the encounter. A defeat wakes the pilgrim near the last working landmark.

The bell order uses three pictures from the current lesson. Replay repeats the remaining words. The guide can show one choice. A guided answer is recorded as assisted. The fountain checks connections on both sides of each joint. H rotates no pieces, it requests a hint. R repeats the clue. Numbers select bells or channels in reading order. Both mechanisms save their progress for Seguir.

The sea serpent and its animation clips are the project's vinish.dev asset, CC BY 4.0, credited in settings. The original plaza, facades, water, bridges, boats, puzzle panels and skyline are built locally. The new scene skips the Level 1 oak, night sky and four terrain files. The adaptive renderer drops distant blocks before reducing the interactive detail. The canal closes with a drawbridge when the serpent dives away.

The learning engine supplies ten practice targets and the eight lock test. A short practice profile reviews pictures already practiced in this level. The last blow uses the existing Mateo 6:11 reading in Reina-Valera 1960. The preview's Level 2 save is scoped to its own chapter, browser origin, player, hero, gear and reading. Both touch and keyboard return to Level 1 after a loss. Shared application changes are limited to the settings credit in QuestApp.tsx. The delivery check also verifies the serpent file against its source.

Local evidence includes staff-only completion at 320 by 454 and a 667 by 290 run that always tapped the first answer at the word door and lost. The permanent tests cover both maps, assisted solving, closing on a bridge or during a mechanism, lost tries, the staff duel, and the eight locks. Browser results do not establish speed, audio recovery after a call or memory pressure on an actual iPhone 7. Family play and review of the level's difficulty remain open.

### Five port audits
1. Played the staff route in a short browser. Spent bell numbers no longer grade the following note.
2. Rotated at both puzzles, paused and continued. Help now survives closing, including guided credit and both Level 1 seal hints.
3. Always picking the first door answer lost. Routes tapped while waking now start at the saved landmark.
4. Tested interrupted sound, offline controls and graphics recovery. Manual guidance uses a walkable turn at a canal.
5. Two fresh reviewers found the same silent map dismissal. The map now dims inaccessible islands and stays open. A heart shortcut can select a spotted jar after a treasure chest. Carried pictures have a delivery arrow and a two-part spoken destination cue.

## Level 3 · El cañón del sol

The owner opened the next preview and asked for five audits per chapter. Play with `?secreto=1&level=3&gear=7&hero=boy&verse=salmo` or walk through the eight locks in the port. The live map, download gate and Level 4 remain separate work. See [the ten design choices](SECRET-WORLD-LEVEL-3.md).

The cliff trail turns Spanish into a path of light. Each of ten targets lights another part of the gateway. The first treasure creates an optional shorter route. Three crossings rise as the player advances. Pista finds a next move for the sliding boulder from the current position. The listening bridge uses the pictures carried earlier. Errors teach the match and a guided retry keeps its assisted status.

The stone giant starts with a rock the shield can send back. The reflected blow leaves the last point for the player. The stomp, punch and slam need different responses. I chose Salmo 119:105 because the light revealing each step illustrates the verse and the project already has its checked Reina-Valera 1960 reading. Nine locks follow the player's own last strike. The lesson uses engine cards with a practice fallback for the standalone preview. Each chapter keeps a separate bookmark. A door loss returns the pilgrim to Level 1.

The canyon, machinery and puzzles are original. The Stone Golem is the prepared Grab3D model (CC0) with vinish.dev animation (CC BY 4.0). The settings credit in QuestApp.tsx is the sole shared application change. The delivery check covers the chapter's model. The preview requests only its own large boss model.

### Five canyon audits

1. Finished on a short landscape screen with the staff. Fixed blocked routes past supplies in both outdoor chapters, empty picture buttons and an obscured bridge reveal.
2. Rotated through both puzzles and used help. A missed choice now shows the picture and the next recorded instruction matches its replay.
3. Lost by guessing, interrupted speech, restored a graphics context and resumed. Kept the active enemy and counterattack opening after a block in all three chapters. Corrected the direction cue after returning.
4. Missed the bridge and scripture on purpose and recovered on desktop. Moved arches away from the camera path, kept earned slabs raised and led the compass into turns. Added long shadows for depth.
5. Rechecked the staff route through all nine locks. Covered both mirrored treasure shortcuts and closing on either kind of door miss. Reviewed the final crossing on film.

These are browser tests with automated inputs and independent browser reviews. A real phone call, sustained frame rate and memory on an iPhone 7, and how children and beginners understand the new puzzles still need hands-on testing.

## Level 4 · La torre de las luciérnagas

The owner opened Level 4 and set a five-audit limit. Open `?secreto=1&level=4&gear=7&hero=boy&verse=salmo` or complete the canyon and choose IV. The separate preview stops here. [Fifteen changes](SECRET-WORLD-LEVEL-4.md) describe the design.

A town gives spoken requests a face. Help three neighbors, search the side streets for a bell in each district and follow the blue companion. Each bell opens a shorter route. All three double the damage of reflected fire from six to twelve points. Even a perfect block leaves the last point for the player. Break a pot or crate or find a heart chest along the way.

One clock has two controls. Set the hands to the time you hear. The other puzzle asks for the sequence of picture lanterns in Spanish. Pista helps with the next move. Words come from the lesson, including practice cards for a preview with little history. The first single picture teaches before the recall question. Each correct delivery alters the town. Salmo 119:105 fits the trail of lights and already has a verified Reina-Valera 1960 reading. Answer from the scroll and strike the gargoyle yourself. Ten locks follow.

The rotating guardian, spider and neighbors use the existing licensed models and animation library. The Stone Gargoyle is from Grab3D (CC0), with animations from vinish.dev (CC BY 4.0). The Giant Spider is from vinish.dev (CC BY 4.0). The town, puzzle mechanisms, textures and lighting are original. The settings credit in QuestApp.tsx is the only shared application edit. Selective asset loading keeps the spider and gargoyle in this chapter. The delivery check includes both models.

### Five tower audits

1. Followed the staff route in short landscape. Corrected a hat over the eyes and the obstructed dial. Fixed the detail controller so sustained 28 fps lowers quality even when individual frames stay below 36 ms.
2. Rotated both puzzles and used help. Reduced distant detail and paving on slower settings. Confirmed each bell removes actual walking distance on both street layouts and fixed the fountain's misleading bridge prompt.
3. Took the bell detours and lost at the word door by guessing. Tested audio suspension and offline answers in WebKit and Chromium, plus graphics recovery in Chromium. An independent player found a guide hidden by the sword. The compass now walks directly to a nearby speaker with a clear path. Moved the bell mounts out of the sightline.
4. Completed the desktop route through all ten locks. The moving camera now clears the dial and awning when gates open. Hung the word lanterns from a cord and kept the chosen hour in the final arena.
5. A second independent player found that the chest was a diamond on the map and the map prompt repeated in sight of the chest. Matched the icon and corrected the approach cue across all three outdoor levels. Added coverage of the approaches on both layouts.

These are automated browser runs and independent browser reviews. Test on real family phones for sustained performance, calls, sound and thumb comfort. Neither simulated frames nor button tests establish what a young child understands. The map counter and offline installer are still pending. The tenth lock now leads into Level 5.

## Level 5 · El Valle de la Humillación

Open `?secreto=1&level=5&gear=7&hero=boy&verse=efesios` to enter with a sword. The staff works with `gear=0`. Finishing the tower also opens the valley. The [fifteen design decisions and character roster](SECRET-WORLD-LEVEL-5.md) cover all five chapters. Each portal has a recorded portrait guide. The palace sisters in the tower now have names and portraits. The six people in the valley are original encounters drawn from [John Bunyan's story](https://www.gutenberg.org/files/131/131-h/131-h.htm). Some appear earlier than they do in the book.

Follow the compass or steer with the left thumb and look with the right. Each of three districts has a companion, a cargo chest, a word-operated crossing and two optional discoveries. A broken gold seam opens a physical shortcut and increases the damage dealt by returning fire. Esperanza offers a heart. Taking Obstinado's advice sends the player back to the last crossing. Caridad grants an extra shield block. Crates, pots and extra chests reward a longer search. The last two crossings require a sliding crate and a light beam. Pista works from every valid position. Optional conversations have no effect on learning credit.

Apolión's first appearance takes place here. The owner chose a dragon silhouette after seeing a humanoid design. The underlying Dragon mesh comes from Grab3D (CC0), with adapted animation from vinish.dev (CC BY 4.0). The crown, brow, eyes, chest pieces, wing fittings, keyed flight overlays, fire, arrow fan and arena were built for this encounter. The settings credit covers both sources. This boss draws six attacks in mixed sequences and gains a second fireball below half strength. The seven arrows share one duck window. The ring calls for jumping. The dive and falling fire require escape. The claw sweep calls for ducking. The fiery breath can be sent back with the shield. A returned fireball cannot take the last hit. Recall [Efesios 6:16, Reina-Valera 1960](https://www.biblegateway.com/passage/?search=Efesios+6%3A16&version=RVR1960), strike, then finish the eleven-word door. The new guide and verse recordings use the owner's authorized Mexican Spanish voice, with lower pitch for the enemy.

The frame controller keeps measuring during play. Below 30 fps it reduces graphics detail. The valley also culls distant stone, trim, characters and particles. It retains the moving hazards, combat timing and all controls. The dragon model is about 831 KiB and only its chapter requests it. The controls and graphics still need real-device testing, especially long iPhone 7 sessions.

### Valley audits

1. Map tests exposed a stranded sliding crate and an eleven-word door with only ten practice targets on an empty profile. Changed the stops, added one required word, then traversed both layouts through all six detours. The browser revealed that the crate arrows inherited a full-screen lever style. Separated those controls and corrected the patrols, hat and map symbols.
2. A fresh player tapped a teaching image just as a different answer replaced it. Moved the example to the word and added a spoken choice cue. Separated the pause button from the conversation trigger, kept hints responsive, enlarged the mirror vanes and fixed repeated warnings and exhausted shield calls.
3. A fixed-position guesser lost at the door. Simulated audio suspension, offline play after loading and rotation in Chromium and WebKit. Chromium also exercised graphics loss and recovery. Rebuilt the fight to suit the owner's new direction, inspected the film and corrected the fireball lighting, folding wings, distracting gate and arrow clipping.
4. An independent player at 667 × 375 found stale combat prompts and hard-to-read losses. Reproduced missed sword taps at the edge of the arena and while rolling. Buffered opening strikes, corrected the lunge, cleared expired calls and added a red heart-loss indicator. Moved the resting blade away from the head during a dive.
5. Ran the valley with a staff on the slow simulated frame clock. The player won nine monster fights, completed eight requests, earned three keys, answered the scroll and opened eleven locks. Checked the crate and mirror buttons after changing between 320 × 454, 667 × 290, 375 × 548 and 1024 × 768. Recorded a separate normal-speed sword duel from a save at the scroll through all six attacks and the escape. The local quick suite passed all nine checks, including 425 crossing cases and all nine speed checks. The simulated clock exercises the lower detail mode. It does not measure a real iPhone 7.

Five audits complete. Physical device performance, calls on a phone and play by families remain unverified. This branch is a preview through Level 5.

## Level 6 · La cuesta de la Dificultad

The [fifteen design decisions](SECRET-WORLD-LEVEL-6.md) describe the climb. Start the local preview with `?secreto=1&level=6&verse=salmo&gear=0&hero=girl`, or continue after level five. The hill has two reflected layouts, three bridge reveals, a four-mill wind path, a listening bridge, 18 mobile creatures, 12 crates, nine vases and six optional heart chests. The bridges and side paths share the same grid as movement, map pins and saves. The route can bypass enemies.

Evangelista, Intérprete, Discreción and Vigilante test words. Esperanza offers a heart, Obstinado tries to send you back and Caridad lends her shield. These seven pilgrims come from different parts of Bunyan’s story. Mill shortcuts, travelers and golden feathers are independent discoveries. Three new feathers each add four damage to a reflected gust, from four up to sixteen. The wind returns twice in the second phase. Each windup supplies a block even for a child with just the staff. No reflected hit can finish the fight. Answer the question from Salmo 119:105 in Reina-Valera 1960, deliver the last blow and unlock twelve words. Reusing the recorded verse about a path and light keeps this chapter on the verified Mexican narration.

The Chimera uses the prepared Grab3D model (CC0) and adapted vinish.dev animation (CC BY 4.0). The only application edit is the model credit in QuestApp.tsx. The architecture, particle effects, garden, windmills and bridge are original. A new illustrated panorama wraps the sky to avoid drawing distant mountain meshes. The existing frame budget lowers resolution and distant detail and reduces petals and fountain range under load. No physical iPhone 7 measurements yet. This remains a local preview, separate from the map trigger and download gate.

## Level 7 · El valle de las sombras

Use the sixth medal or open the local preview with `?secreto=1&level=7&verse=salmo&gear=0&hero=girl`. [Design and audit](SECRET-WORLD-LEVEL-7.md) covers the three independent islands, their rewards and the wolf. Twelve words materialize paths and a thirteenth opens the key chest. The scroll and the last blow share the recorded Psalm 119:105 (RVR1960). Play with the lightbulb or pick an island directly. Reopen the map after recruiting Evangelista and Fiel to change companions.

The wolf uses the existing adapted vinish.dev model, credited in settings. The lake painting was generated for this chapter. The architecture, mechanisms, water and light effects are local geometry and shaders. The recording set is unchanged. No purchase, external service at play time or release is required.

## Level 8 · La Feria de la Vanidad

Start at `?secreto=1&level=8&verse=mateo&gear=7&hero=boy`, or win level seven. The new [design and audit](SECRET-WORLD-LEVEL-8.md) explains the choice of trades, routes and rewards. Tap the map for portraits. Listen and tap a physical stall, walk to it or use the bulb. Each district adds a bridge. After Pasión, tap the balloon on the map and choose a portrait to fly. On foot, look for breakable walls and three crystals that amplify the shield's counter to the sand blast.

The canyon panorama was generated for this level. Scenery, stalls, mechanisms and effects are original runtime geometry. The adapted Sand Worm comes from the existing vinish.dev collection under CC BY 4.0, credited in settings. Voices and Mateo 6:11 (RVR1960) use the existing recordings. The character names come from Bunyan. The worm and railway are inventions for Palabra. Preview only.

Fiel's fourth delivery now triggers the fair's betrayal. Try the book and crown on separate visits. The guard's offer turns into an arrest, and Esperanza leads the escape. Fiel's pendant absorbs a missed hit against the worm. The [story notes](SECRET-WORLD-LEVEL-8.md#what-the-fair-cannot-sell) distinguish Bunyan's account from the game.

## Level 9 · La garganta de las sombras

Enter from the fair or use `?secreto=1&level=9&verse=efesios&gear=7&hero=boy`. Use `gear=0&hero=girl` for the staff. Follow the blue lights with the double arrow, or walk and look around freely. The large map can lead you to people and breakable stones. Tap the person or the action button once you are close. A crossed circle refuses an offer. A face on the map does not guarantee an honest guide.

Listen at an arch and touch the actual object. The bulb offers a hint. Try the word again on the glowing button that appears after the gate opens. On a keyboard, H guides, 1–3 touch the three objects and V uses the stored word. Y accepts an offer and N declines. Raise the shield for flying embers. A single jump on the warning clears the spikes. [The chapter notes](SECRET-WORLD-LEVEL-9.md) cover powers, the two refuges and the rematch.

## Level 10 · El Castillo de la Duda

After the ninth medal, enter Doubting Castle. Direct local preview `?secreto=1&level=10&verse=salmo&gear=7&hero=boy`. Switch to `gear=0&hero=girl` for the staff. Each pilot has a separate bookmark. H guides, 1–3 touch an object, V uses a word, G guards, and Y or N accepts or declines a trade. On the return, 1 chooses Cristiana and 2 chooses Gran Corazón. Tap the companion portrait to call in help. On the large map, the bulb leads to a lantern. Eight walls and five shortcuts reward exploring away from the guide. See [the castle plan, adaptation and audits](SECRET-WORLD-LEVEL-10.md). The tenth medal leads to the Enchanted Ground.

For a fresh castle run, check the vase and crate in the first cell. Look for gold diamonds on the map. Tap Pista for one step of the current mechanism. Three pieces of scrap can drop a bridge or interrupt an enemy. A saved run from the first preview retains the original hall layout. The valley and castle now keep routine walking quiet.

## Pieces carried between rooms · levels 1–9

On a fresh run, look for the gold diamond over a blue vase or a reinforced crate. Break it with the weapon. The icon turns turquoise and the diamond moves to the place that needs that piece. You can walk there, touch the object in the scene or use the icon next to the map. At close range, tap the glowing action button. H guides on a keyboard. Inside a mechanism H asks for a hint and the number keys turn the pieces.

| Chapter | Uses along the main route |
| --- | --- |
| 1 | Melt ice in the keep. Repair linked valves and put out a fire on the way back through the flooded hall. Aim a beam in the gallery. |
| 2 | Melt ice, repair the valves |
| 3 | Douse the brazier, redirect light |
| 4 | Redirect light, slide the stone |
| 5 | Slide the stone, melt ice, repair the valves |
| 6 | Repair the valves, douse the brazier, slide the stone |
| 7 | Light the lamp with a prism, melt ice |
| 8 | Douse the brazier, light the lamp |
| 9 | Ten crossings using all five tools along the original fifteen stretches |
| 10 | Keeps the castle’s six salvage puzzles and shortcuts |
| 11 | Six carries and five bell patterns between the shores |

A mirror turns the ray through a right angle. Each valve moves its neighbor in the other direction. The stone slides until it hits a post, the edge or the star. Pista marks one move from the current position. The flame and water work directly in the scene. Clearing a site gives one automatic block. A shield in the progress bar means it is ready. Taking another piece cannot stack extra blocks. Puzzle hints never award vocabulary credit.

An in-progress bookmark from before this change keeps its existing dungeon. A new dungeon uses the updated route. The piece, board position and block are saved on each change. Previously saved word progress is independent.

### Keeping the route busy

Use `scripts/secret/fieldTest.ts` through `secret-crossing`. It follows the main objective with the staff on both layouts. It counts time moving between interactions, excluding fights, traps and boards. This measures pacing on a guided route. Detours are unlimited. The test checks all three halls of chapter one independently. It rejects a stretch reaching 12 seconds, an inaccessible or occupied site, a missing action, an unsolvable board, lost progress or a shortened ninth road. The phone check in H05 covers manual movement and how clearly the pieces read.

## Level 11 · El Terreno Encantado

Enter through medal X or use `?secreto=1&level=11&verse=salmo&gear=7&hero=boy` on the branch preview. A new eye next to the hearts shows how long you can stay awake. Talk to Esperanza by tapping the portrait under the guide. The number shows calls left. Find a hidden star or answer the bells to regain a call. Click a lit landmark on the expanded map to investigate. H gives a hint, V uses the last power, 1–3 ring a bell or break an illusion. Keep the river closed. [Chapter design and checks](SECRET-WORLD-LEVEL-11.md).

## Level 12 · El Río de la Muerte

Medal XI or `?secreto=1&level=12&verse=efesios&gear=7&hero=boy` leads to the [river](SECRET-WORLD-LEVEL-12.md). Wading changes with faith. Practice defending against four currents before the final duel. The game uses the existing Ephesians recording and applies the ordinary one-word increase to reach 18 locks. The crown closes the preview. There is no thirteenth chapter.
