# Eighteen 3D campaigns for Palabra

[All 270 missions, controls, challenges, quotas and attacks in this build](WORLDS-LEVELS.md)

## Checking the full campaign

A new player starts each sport at mission 1. Win each mission in order to open the next one. A link below to a locked mission opens the first unfinished mission instead. The browser tests for later missions use a separate test profile with the earlier wins recorded.

The [field guide](WORLDS-LEVELS.md) lists the order of play in every mission. The 15 sports outside Race, Maze and Jungle rotate four tasks each. A task may be a second objective during a wave, such as rescuing a falling pilot during a patrol. A flight guardian takes priority over rescue tasks. The helper text follows the task and the contents of the sling or hold. The shared environment, Spanish lesson, guardian timing and rewards remain.

The controls test completes every mission. It compares maze connections on room entry, checks for actual keys and exits and replays a winning input sequence against both adjacent levels. The result says whether those exact actions transfer. Judge pacing and readability by hand.

## Three courses to try by hand

* In `?mundos=selva&level=4`, wait for the forward swing and tap when the action turns green. Try jumping early. Watch where the child lands and where the next attempt starts.
* In `?mundos=carrera&level=7`, hold the accelerator, steer into open space, then follow the green markers. The instruments show place, speed and metres left. Try a bumper hit and a clean pass on the same circuit.
* In `?mundos=laberinto&level=8`, step on any marked switches and drag around the walls to the key, then find the gate. Tap to dash past a sentry. Each unlocked room has a new layout.

## Six-minute phone test

Keep the original six-scene run for comparing frame rates. For a full tour, open each set separately. Each takes six minutes, and the three reports resume independently on the same tab. Each set plays one minute from each game with test words. Use the mission selector for the complete lesson and finish screen.

* `?prueba=6&serie=1` plays Flight, Race, Runner, Rescue, Tunnel and Street.
* `?prueba=6&serie=2` plays Cliffs, Maze, Stones, Sling, Squad and Rocks.
* `?prueba=6&serie=3` plays Neon, Pods, Cover, Sonar, Pinball and Jungle.

The following instructions describe the original run.

A driving mistake and an early jump are intentional. Look for the speed drop, recovery, fall and return to the last perch. A good frame rate alone says nothing about whether an impact was clear.

Open `?prueba=6` in Safari and tap **Start 6-minute test**. Keep the screen awake. Tapping the timer is safe. The phone steers through a minute each of Flight 1, Pinball 9, Race 7, Jungle 4, Maze 8 and the Flight 12 boss. Send a screenshot of the final report. The route uses the real Run, View, adaptive resolution and Radio with test words and a sample pilot. It does not enter a campaign. The same tab keeps completed rows in session storage. An interrupted page can restart the unfinished minute. A hidden page pauses the clock.

FPS covers active animation. P95 and Max are frame intervals in milliseconds. The >50 column counts intervals over 50 ms. 3D% is the lowest render scale. The questions line separately measures the first half second of each of 42 prompts. Auto turns checks three aircraft movements using the slider math. This cannot tell whether the slider feels right to a player. INIT, GPU, ERR and GAP flag setup failure, lost graphics, a runtime error and missed samples respectively.

For a real thumb check, open `?mundos=aviones&level=7&fps=1`. Press the right end of the slider, slide out past its edge, reverse without lifting and press the action button with a second finger. Repeat across a radio prompt. Returning to the middle or lifting should stop the turn. Direct dragging on the game still works.

## How to try the branch

Open `?mundos=all&fps=1` for all 18 campaigns or use the 3D button beside an unlocked game at a stop. The campaign selector has 15 missions. The normal level button now plays the 3D course with the stop’s lesson, ten level records and regular result card. The 32 adventure album slots rotate through the 15 courses, keeping separate scores and checkpoints. Campaign stars live on the current player's profile. Both entrances select the first missing campaign star, even with ten old short-game wins. A station entrance can count its next unbeaten level toward that stop once. Leaving that selector returns to the same stop, respecting its locks. A direct practice link does not advance a stop.

The tables below are the design brief. The field guide above gives the shipped controls. The sling fires on tap, the cliff trail uses guardrails, gaps and low crossings, and four radio layouts present the existing lesson choices. Gameplay rewards are shared across the sports. Shield restores armor, lightning extends power, and later picture recalls give a boost without another vocabulary score. No new speech, recordings, purchased art or external accounts.

## What must change

In the earlier flight preview, different routes still began with the same flight over water and converged on the same engine and core fight. A win on every route concealed that problem. Start by comparing the first 20 seconds of 01 and 12, then do the same across all fifteen starts and finales. Cover the number and remove the color. A player should still be able to tell where they are, what they control, and which action earns progress. A color swap, speed bump or new name alone fails.

Three approaches considered were extending the original sprite scenes, building a single endless flight with themes, and sharing rendering and learning infrastructure while giving each sport its own physics and goals. Use the third. Retain the original short games, IDs, profiles, lesson packs and scores. Put extended campaigns behind a separate 3D entrance. A young player can first see a demonstration of the action. Give older players precision bonuses and extra routes. No reading prerequisite for moving.

Judge each adjacent pair across the full run of fifteen. The changes have to affect what the player actually does. Each campaign mixes fifteen hazards with its own moving targets or course physics. Flights add fifteen maneuvers and special attacks. A player must respond to signals in the arena. Test the same missions with idle controls, fixed presses, four blind sweeping patterns and deliberate, delayed inputs. A successful automated route establishes reachability. Have players try to beat the new challenges without understanding them, and check whether they can explain how a new opponent changed their choices.

## Each campaign

| Game | What the hands do | How the world reacts | Why listen |
|---|---|---|---|
| Escuadrilla del Pacífico | Bank behind flying robots and roll through a barrage | Wings, weapons, hostile formations and boss anatomy change with the sortie | Pick an airborne supply |
| La Gran Carrera | Accelerate out of a slipstream and pass on the open side | Curves pull the car wide and a collision cuts speed. Finish in the top three | Pick a pit crew crate |
| Corre por el Carril | Snap between three chutes and vault obstructions | Waterways fork around stone obstacles | Catch a floating marker |
| Defensor del Valle | Hover for a rescue then ferry the passenger to a pad | The occupied sling changes the destination | Call the next rescue |
| El Túnel de Palabras | Rotate around a tube and fire down the spoke | A rotary formation approaches in depth | Energize a socket |
| ¡Cruza la Calle! | Hop one safe row at a time | Crossing vehicles leave shifting windows | Choose the next dock |
| Aventura del Peregrino | Run, jump and land on tiers | Routes have different height and spacing | Recover the pilgrim's provision |
| El Laberinto | Find the key and unlock the gate | A new maze opens with patrolling sentries | Open a sealed treasure |
| Las Piedras del Pantano | Aim a leap and commit before the next ripple | Stones change position and safe landing distance | Light a stepping stone |
| La Honda de David | Pull back, aim through an arc and release | A falling stone must collide with a moving target | Stock the sling |
| Escuadrón de Palabras | Change wing spacing and catch enemies between escorts | A split volley covers two columns but leaves the middle open | Send a wing order |
| Lluvia de Meteoros | Thrust, coast and brake near drifting rocks | Momentum carries the tug past a pickup | Identify the mineral |
| Enjambre de Neón | Draw pursuers together and burst at close range | The swarm chases the current position | Charge a pulse |
| Cápsulas de Poder | Climb and dive through a side view, drill through a blockade | Passage narrows and scrolls from the right | Equip a module |
| Comando Palabra | Leave cover for a burst and retreat between volleys | Barricades shelter the player | Activate a supply bay |
| Zona celeste | Line up a ground target ahead and time the bombing run | Ground batteries drift under the aircraft | Set the bombing signal |
| Mesa de estrellas | Work two independent flippers and anticipate rebounds | Gravity, bumper contacts and drains control the ball | Light a bumper |
| Vigías de la selva | Swing, run or bounce and release on green | Clear thorns and hornets or fall into water and retry from the perch | Claim a canopy pack |

## Cast and controls check

The first geometry audit found just 98 different player meshes and 15 guardian meshes across the 270 missions. The new build changes pilot headgear and packs, road chassis, rail spinners, rescue equipment, wings, drills and rolling cores. The 15 guardian families have equipment specific to the sport, such as the mariner’s floats, pinball bumpers and orbital armour. Their third attack uses that sport’s movement and targets. The geometry test ignores all colours. It can flag a direct repeat. A player still needs to judge the difference in motion at phone size.

The tunnel now switches spokes relative to the moving target after a hit. Replacement rescues cover five depths. Both failed the original spacing check. The station keeps its current player, has a separate landscape button and can resume after mission ten.

## Replaying a neighbour’s moves

Record a complete successful control stream, then replay it unchanged against each adjacent mission on the same clock and random seed. Do this in both directions at both settings. The original 1,008 replays won 246 times at 588a144c3. That exposed interchangeable jumps, returns and approaches even though the mesh and motion checks passed. Changing the approaches, firing depth, release arcs, timed returns and landing points reduced that to eight one-way wins at 5cc7b4fbd. A second seed exposed five street wins alone on gentle. Each street now has its own turns and two physical gates. The reef bumpers surge, the caldera requires linked swings and the mesa changes range. The stricter check requires zero transfers. Those changes eliminated the transfers on the development Mac. On Linux, seed 25493 still allowed a gentle pinball 7 recording to win table 6 at 06f4c3f65. The even tables now catch a timed return, highlight a rotating bumper and require a second press to fire. The odd tables stay live and lose their charge on a stray stroke. The return lane on magnetic tables is clear for a late reaction. Ball coordinates and velocity are rounded to six decimals each step to limit drift across platforms. Test the interaction at 20, 30, 60 and 120 Hz and keep the full replay check on both seeds.

A replay can fail because of a small timing change. For H07 also play each side of a boundary, name the new decision and check whether a child sees the warning in time.

## Campaign score

The numbered encounters below describe Escuadrilla in order. The other campaigns get their own ordering of these spatial rules and opponents. Combine the sport above with the encounter, changing the required movement, the environment and the end fight. Do not let the boss replace the sport. The campaign data is the source of the exact combinations.

| Flight | Place and vehicle | Required play | Finale |
|---|---|---|---|
| 01 | Sunlit reef, prop plane | Intercept a V before it crosses the lagoon | Manta sweeps a fan |
| 02 | The needles, twin boom | Stay ahead of a moving wind lane | Hammerhead divides the field |
| 03 | Polar shelf, delta | Break a shield on its pulse | Owl drops alternating ice |
| 04 | Freight terminal, tilt rotor | Weave between staggered mine lines | Crane pinches both edges |
| 05 | Cloud temples, glider | Alternate flanks of a divided formation | Twin sentinels trade shots |
| 06 | Basalt caldera, bomber | Approach through rotating gaps | Scorpion curls a spiral |
| 07 | Glass city, dart | Hold a precise aim to build charge | Satellite fires a lattice |
| 08 | Canyon bridges, biplane | Chase the wake of a turning pack | Hornet attacks in pairs |
| 09 | Crystal caverns, flying wing | Read the disappearing warning lights | Orca surfaces in bursts |
| 10 | Sunken gardens, seaplane | Intercept the leading threat before the convoy | Crab alternates claws |
| 11 | Giant grove, dragonfly | Time a defensive move against inbound fire | Serpent casts a winding line |
| 12 | Steel foundry, heavy rocket | Switch cooling lanes while avoiding a furnace front | Dragon breathes streams through the gaps |
| 13 | High mesa, swept jet | Roll over a sweeping shock front | Falcon dives with a chevron |
| 14 | Wall citadel, gunship | Take the marked targets in order | Bastion fires rotating batteries |
| 15 | Eclipse, starfighter | Chain multiple rules with fewer safe gaps | Crown changes attacks through the duel |

## Playing and coming back

The speaker on the mission selector demonstrates the controls with short recorded cues. During a guardian maneuver, the cue follows the move, including holding position, crossing, charging, protecting and firing. Tap the instruction to hear it again. On level one the first seconds leave room to try steering. For a later picture recall, steer on the strip below the supplies and release under a painting, tap the painting directly or use arrows and Enter. Number keys also work. Other question formats keep their existing controls. No danger advances during the choice.

The actor in the walking sports uses the same animated layers as the road. The selected player remains visible in the pilot portrait when a vehicle is the main actor. The forge still delivers armor at the map. Flipper rewards two successful returns with a bonus ball down a side ramp. A successful bonus return restores a shield. The jungle, cliff and maze have their own terrain.

A call pauses play. After a discarded page, choose the same profile, mission and speed and tap Seguir. The save holds the current question and its options. A sudden exit without a page event may go back to the last periodic save. The per-player logbook drops the oldest entries when space runs short. The retry keeps the lesson's mistakes and restores health at a safe point before a guardian or partway through the course. Completing the mission deletes that run. The first clear of a classic stage and a 3D mission can each earn a chest. Close the chest to see the score and hear the result. An interrupted reveal reopens without paying twice.

## Guardian interceptions

Stages 2, 4 and 5 interrupt the sport with a short maneuver. Steer into the marker, follow moving wakes or hold position, and tap when the action button lights. The guardian uses three different tactics per mission. The 270 sequences share 15 tactics, including a four-part finale. Running out of time ends the attempt. Choose Seguir to retry from a checkpoint. After clearing an interception, the sport resumes with the same ball or traffic and brief protection.

The five hearts can run out. Brief protection after a hit and limited repairs between stages leave room to learn. Flipper remembers a quick tap until contact. Selva and the moving landing points allow for travel time. The second audit also isolates the main sport by playing the interceptions correctly while sweeping or tapping through the sport. Flight routes and Neon change depth, the Tunnel returns through the upper arc, and later Flipper banks need three controlled returns.

## Learning and release tests

Use the normal first meeting, checked pictures, recorded Mexican Spanish, review and correction. Keep decisions safe from collision and hold attacks until the answer is resolved. After each group of up to three graded attempts give 18 seconds clear. Once the lesson is complete, keep playing in 18-second intervals between pairs of practice calls from this run. Practice never grants extra learning credit. A correct group finish grants a shield. Freeze the action throughout corrections. A missed recall takes a life or protection, adds to the error count, counts against stars and puts the word back into practice. A correct recall cannot farm new mastery. No physical skill awards vocabulary credit. An unanswered word cannot expire. Carry the same pack through retry.

Aim for about five minutes for a successful ordinary player, longer for the last encounter. Separate play time from initial teaching and time spent thinking. Require actual sport performance and Spanish success. Never win by idling. A late boss cannot hold a child forever.

Check 270 combinations for playable controls, actual hits, failure and a win. Test keyboard, mouse and simultaneous touch. On browser builds check lessons, rotation, interruptions, wrong answers, reload, saved progress and profiles. Compare cold and warm starts. Test iPhone 7 at 30 FPS, modern phones and laptop at 60 where supported. Sample the first 500 ms of questions separately. Adaptive detail may reduce pixels and decoration, never the location of the controls, timing, enemies or score. Physical device measurements and play judgments are separate from simulated results. The final gate is full suite plus visual and real family review. Never merge from this work branch.
