# Palabra game review

## Zona and first actions on games-final

Integrated `zona-fix` at `dd23a04d` in `fe0c744e`. Kept the stationary lane checks and the separate scoring requirement. No changes to word selection, scoring, game order or recorded audio.

- Opened all 55 games with an emulated iPhone viewport. Used the opening pictures at about 4.4 seconds to choose a first touch, then inspected the response before reviewing the individual implementations. Zona's merge required looking at its code first. This was an opening interaction review, not 55 full human playthroughs or a physical iPhone test.
- First actions exposed taps with no visible response, contact with the wrong object during travel and loss of health before making a choice. The common input layer uses the positions drawn on the canvas. It pulses available pictures equally and acknowledges the selected one. Each scene steers, catches, aims or walks to the selected object and still resolves its own collision. A player can cancel the route by steering. Enter or Start continues on the current heading.
- The listening hold protects undecided players. Inputs during a reading interval retain direction and action separately. A quick direction press can drive a held axis even after the thumb lifts. Invasores holds hostile movement while awaiting a docking decision and keeps the six-second reminder. Simón queues early sequence taps. Parejas remembers cards during preview, Deletrea and Frases remember the next tile, and Bandejas remembers a tray and drop during handoff. Conecta and Bandejas start their danger timers again on interaction for each request.
- Combat and cargo stay separate. Neon absorbs bolts at the wells, Túnel fires from inner turrets beyond occupied ports, Cápsulas intercepts shots at the convoy boundary and follows the tunnel before crossing lanes, and Defensor stops autofire for dispatches and only docks at the selected port on a tap route. Escalada holds the descent until aligned. Nieve's navigation keeps throwing distance until an enemy is frozen.
- The original Simón tap check repeated one target instead of following the spoken sequence. The updated check records actual announcements and requires at least three correct answers. The phone and contract drivers use the player's Enter or Start input to commit a heading, since steering alone in a solver could leave the scene waiting. The contract still checks actual wins and wrong answers.
- `LEVELS=1,5,10 node scripts/qa/listen-check.cjs` observes the first encounter at 60 Hz. For 46 games it taps the painted target after 0.1 or 12 seconds, rejects damage while listening and requires a correct answer. For nine multi-step boards it checks safe waiting only. Four games use the contract driver's approach to reach the first call. This complements the real browser taps, which cannot complete every board by tapping one item.
- During diagnosis the new test's launch observer carried a prior target into a later session, changing the expected answer. This explains the intermittent Defensor mismatch and may also account for the earlier Escalada flag. The observer now detaches at launch and stores its own reference without writing to the engine's round. Kept the explicit port and platform safeguards.

| Verification | Result |
| --- | --- |
| Contract A–E | 1,552/1,552 across 55 games. 550 normal wins, 495 stress wins, 177 blind non-wins, 165 wrong-answer losses, 165 full controller wins. |
| Early and delayed first encounters | Three consecutive runs of 330/330 at levels 1, 5 and 10. Each run included 276 direct selections and 54 board waiting checks. |
| Browser tap check | 55 games, zero wrong responses or page errors. 40 scored and 15 needed other actions. Rechecked 11 after the last edits, including successful taps in Carriles, Neon, Pompas and Zona and three correct Simón responses. |
| Phone profile at level 1 | Reviewed 219 captures across 55 games plus 12 Defensor replacements. The old phone check passed all 55 but Defensor scored zero. Added a positive-answer requirement for standard level-one runs and used the visible dispatch row instead of an enemy-chasing solver. The other 54 already met the requirement. Defensor then scored two deliveries in each of three runs. The end screenshots use the checker's forced exit. |
| Build and voice | Static build passed with ALLOW_MISSING_VOICE=1. No src/ TypeScript errors. 22 diagnostics remain in qa-tmp and scripts. 428 of 9,191 lines still lack clips. |

Scope limits include physical hardware, subjective five-second clarity and every possible combination of button timing, enemy patterns and late-game states. The previous review of whole-word wrapping, scenery labels, power-button backgrounds and level-one writing is recorded below.

## Phone review after f3789c3a

- The working branch already included 91ecc69c and e44e6036. Rechecked the control clearance in Comando, Excava, Bombas and Comecocos and confirmed the stray box behind ⚡ was gone in the seven reported games. Raised the last Buscaminas row and aligned its touch and flag positions. Moved Justa nests inward and Meteoros crystals higher after inspecting the screenshots. Phone QA now checks badge bounds in these seven collision cases.
- Parejas and Conecta shrink complete words and wrap at spaces. The check covers long words and phrases. Bandejas uses pictures or a speaker on level 1 and Frases keeps one English meaning. Simplified scenery labels in Excava, Hamburguesa, Comecocos, Laberinto, Bombas, Misiles, Flipper and Nieve. Misiles shows city health beside ammo, clear of fire.
- Blind play won once in Carrera and once in Bandejas during successive sweeps. Carrera now changes the correct fuel lane after two pickups there and tests all three blind lanes. Bandejas varies the first customer between waves and shuffles the remaining calls. Both retain the engine's vocabulary. Each failed case passed three consecutive reruns after the fix. The final full run passed A 550, B 495, C 177, D 165 and E 165.
- Phone QA passed 165/165 at 1, 5 and 10. Reviewed all 660 images plus 60 replacement captures from five game reruns. Verified the existing 550 normal-speed results and reran 200/200 distinct checks across the 17 reported games plus Carrera, Justa and Meteoros, including a repeat of Bandejas after changing service order. Reviewed the normal-speed captures including mistakes, wins and chest rewards. The table below combines the latest runs with earlier coverage.
- The daily ×2 badge can sit behind Justa’s down control. See docs/REQUESTS-B.md. The static build passed with ALLOW_MISSING_VOICE=1. TypeScript reported no src/ diagnostics and 22 outside src/.

## Final verification

All 55 games passed 1,552 learned-word cases. A requires a win on each level, B tests long, short and pictureless words at 1, 5 and 10, C ignores meaning, D deliberately chooses wrong and E wins full levels using simulated gamepad input. The win check uses session.endWin. C and D must never win. The 165 controller runs completed the objective. This measures the tested strategies, not the impossibility of a lucky guess.

The phone column counts distinct levels with passing phone-check results after fixes, combining the original sweeps and reruns. Real time counts one fresh-save first miss plus loss, replay with halfway exit and full win at each of levels 1, 5 and 10. These are scripted browser runs on the normal animation clock. Screenshots of starts, questions, successes, mistakes and results were reviewed using contact sheets and targeted full-size checks. Chromium with an iPhone profile is not physical Safari. Human difficulty, pronunciation and hardware controls remain unverified.

| Game | A | B | C | D | E | Phone | Real time |
|---|---|---|---|---|---|---|---|
| carriles | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| invasores | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| simon | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| zona | 10/10 | 9/9 | 9/9 | 3/3 | 3/3 | 10/10 | 10/10 |
| aventura | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| bloques | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| columnas | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| pildoras | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| gemas | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| burbujas | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| vuelo | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| escalada | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| ahorcado | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| adivina | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| crucigrama | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| deletrea | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| parejas | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| conecta | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| bandejas | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| frases | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| carrera | 10/10 | 9/9 | 9/9 | 3/3 | 3/3 | 10/10 | 10/10 |
| barriles | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| tuberias | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| comando | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| piramide | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| justa | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| excava | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| hamburguesa | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| arcoiris | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| pompas | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| nieve | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| selva | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| empuja | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| piedras | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| honda | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| ladrillos | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| buscaminas | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| bombas | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| flipper | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| misiles | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| laberinto | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| calle | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| serpiente | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| comecocos | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| defensor | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| aviones | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| capsulas | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| modulo | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| campanas | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| rayo | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| tunel | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| ciempies | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| meteoros | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| neon | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |
| escuadron | 10/10 | 9/9 | 3/3 | 3/3 | 3/3 | 10/10 | 10/10 |

### Regressions and reruns

- A later full run exposed a blind level 1 Zona victory with eight center hits and a single miss. After two hits in the same lane a third target there changes places with a different tower. The engine round and answer credit are unchanged. C now camps each of the three lanes separately. Zona and the pilots passed 354/354 across three reruns, followed by the full passing sweep.
- Serpiente, Comando, Excava and Bombas each passed three complete ten-level phone sweeps after correcting covered targets. Other controls were checked again in the affected games. The pilot check passed simultaneous touch, speaker replay, six-second reminders and silence after answering.
- Flipper 5 and Pirámide 10 had full word credit but were still playing when the real-time driver stopped at 150 seconds. It assumed 60 frames per second on a 120 Hz browser. The same 300-second deadline now uses elapsed time. Both games passed three full repeated lifecycle runs, 60/60 checks. No victory or penalty criteria changed.
- Use LEVELS=1-10 SHOTS=<directory> node scripts/qa/phone-check.cjs <game> for the phone sampler. It forces a loss at the end of a sample. Use SHOTS=<directory> node scripts/qa/game-life.cjs <game> for actual normal-speed outcomes and reward screens. Set QUEST_URL to the newly built static site. The static build uses ALLOW_MISSING_VOICE=1. The exact missing lines are recorded in MISSING-VOICE.md.

## Verification after the fifth checkpoint

The three full A–E sweeps ran 4,620 cases. The first passed 1,540/1,540. The next two had three losses in total. Aventura 8 and Nieve 10 lost to enemies with unused protection. Their drivers now spend the same earned power as the player. Comecocos 10 lost in a corridor. Activating protection alone still left intermittent failures at 3 and 6. Its planner calculated distances through the other two fruits and could loop at a junction. Route search now excludes the distractors. All three games passed five consecutive complete A–E runs (420/420). No score thresholds or penalties changed.

Phone review exposed blocked cells in Serpiente, Excava and Bombas, plus the lower targets in Comando. The play areas now leave room for the thumb controls. Comando transforms the pointer back into world coordinates. Removed duplicated action art, raised the serving area in Hamburguesa and the lowest Pirámide row, and fixed the snake tunnel drawing a line across the board. Comecocos fades enemies over the options during preview. Carrera lets drivers steer during the approach before traffic reaches them. Short words no longer wrap mid-word in Parejas and Conecta. The phone check flags these splits and overlapping controls.

The final results above supersede the provisional notes in the checkpoint history below.

## First checkpoint

The existing games-final branch advanced to pilot-fixes at c2ec4a00. The registry still contains 55 unique IDs in its previous order. The table below separates contract runs from phone and real-time work.

| Game | A | B | C | D | E | Required words and choices | Reward and wrong choice | Level changes |
|---|---|---|---|---|---|---|---|---|
| carriles | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, three routes | Opening a route restores armor. A wrong turn breaks it and costs a life. | Branches, gaps and barricade sequences. |
| invasores | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, three depots | A repair reloads the ship. An error destroys cover and costs a life. | Formation and firing patterns. |
| simon | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16 minimum, four pictures | Longer sequences and confetti. Wrong order costs a life and resets the sequence. | Pad geometry and moving pictures from level five. |
| zona | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, three towers | A strike cancels reinforcements and powers an escort. A miss removes the shield and costs a life. | Ten tower routes, changing rivers, formations and three sectors ending in a guardian. |
| aventura | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–10, three doors, blocks or creatures | Open a barrier and equip gear. An error costs gear and a life. | Seeded terrain, rotated gate types, changing lifts, guardian every fourth map. |
| bloques | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 10–18, three feed rails | Place two charged pieces, earn row sweeps and clear a line. A miss breaks the charge and costs a life. | Shifted starting gaps and deeper stacks. |
| columnas | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 10–18, three feed rails | Rotate charged gems and clear matches to sweep a column. A miss costs a life. | Different starting column profiles and chain pressure. |
| pildoras | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 10–18, three feed rails | Charged doses remove viruses. A wrong dose costs a life. | Increasing infection counts and changing depth. |
| gemas | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 10–18, three feed rails | Charged cascades fill the rival board. A miss costs a life. | Different gem groups and rival attack intervals. |
| burbujas | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 12–20, three ammunition slots | Load two bank shots with alternating powers. A miss bursts the load and costs a life. | Arch, tooth and diagonal gaps, more colors and crosswinds. |

Armor and first encounters apply to the costs above. Each ordinary win requires correct answers and the game's own objective. A–E use the session result and learned fixtures. Controller tests drive the actual directional and action handlers. The engine scoring, word selection, clips and registration order are unchanged.

### What the checks caught

- The old phone driver read a null session on the world map. It now picks the requested map and checks the actual session level. It also observes synchronous opening rounds and replacement speech handlers. Previously a game could ask its first word before the observer existed.
- Aventura's flag was reachable without the equipment gates. The route now has solid barriers. Walking past a barrier no longer solves it. Roving enemies stay in their patrol section and the listening alcove shelters the player from heat and water. A three-picture preview shows the far choices before the camera reaches them.
- Zona now dispatches all three relays at once. The sight arms after four seconds. Screenshots exposed the second bridge painting over the center picture and incorrect checkmarks on inactive towers. The checker samples the finished canvas and checks the tower verdict.
- The engine's introductory waiver was being bypassed by an additional hazard charge. Mission games now grade once. A resolved word is removed from the pending radio slot. The replay button preserves the selected level.
- The controller fixture now releases held directions before the next run. A leaked Right press could neutralize Left in the next keyboard case.
- The four falling-piece games and Burbujas previously offered two optional bonuses. Three ammunition or feed positions now control each two-piece load. Wrong choices use a new engine round. The old four-button strip is gone. Screenshots also exposed clipped power controls, a score behind pictures, and English result glosses.

### Verification still open

The first iPhone-profile sweep passed 50/50 across the pilots, Zona and Aventura. Two earlier individual runs flagged missing playback on level 10. Further runs and screenshot review are in progress on the corrected build. A phone-check result screen is a forced loss for inspecting layout. It is not evidence of a win. The separate game-life.cjs runner exercises a fresh introductory miss, a learned loss, replay, halfway exit and a full win on the real animation clock. Full lifecycle coverage and the remaining 45 games are outstanding. No physical device is claimed.

## Second checkpoint

The ten games below and all three pilots passed three consecutive contract runs on the second build (1,092 cases). The earlier phone and lifecycle totals above describe the first checkpoint only. The full device-profile sweeps, normal-speed runs and image review remain open.

| Game | A | B | C | D | E | Required words and choices | Reward and wrong choice | Level changes |
|---|---|---|---|---|---|---|---|---|
| vuelo | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16 × 3 | A feather opens a passage and shields the glider. A bad crossing bursts the shield or takes a life. | Pillar spacing, wind, rhythm windows and moving gaps. |
| escalada | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16 × 3 | Land on a called ledge for lift. A bad landing shatters it and costs protection or life. | Staggered forks, gusts and airborne patrols across three heights. |
| ahorcado | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16 words, 27 keys | Complete the bridge to cross. Bad letters wear out the rope and failure costs a life. | Rotated key layouts and final crossing. |
| adivina | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16 words, 27 keys | Break a lock for treasure. Exhausted guesses crack the lock and cost a life. | Key positions, traps and deduction boards. |
| crucigrama | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16 words, 27 keys | Restore a road. A broken crossing costs a life. | Mirrors, route orientation and intersections from shared letters. |
| parejas | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 12–24 matches, 3–6 pairs | A match clears both cards. A mismatch costs protection or a life. | Frost, shuffled positions, board size and rival turns. |
| conecta | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 12–20 paths, 4–5 options | Complete the called circuit for a surge. A misconnection costs a life. | Valves, keys and bends on changing grids. |
| deletrea | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16 words, 3 sources | Jump along the spelling to escape. A wrong tile breaks the run and costs a life. | Jump timing, long rows and the last room. |
| bandejas | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 12–18 orders, 3 items | Serve the called order for a burst. A bad serving costs a life. | Multi-serving orders, freshness and inspection. |
| frases | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16 transmissions, fragment tiles | Rebuild the message to extract an agent. A wrong fragment costs a life. | Radio channels, guards and extraction routes. |

The first controller run exposed unreachable slots on a short final row in Parejas. Navigation now visits every card. The Deletrea driver mistook a negative countdown for an active delay. It now waits only while the delay is positive. Vuelo's trial pilot was starting its climb too late to make a distant gap. Steering now takes vertical momentum into account.

The phone observer now checks the actual letters and tokens of Deletrea and Frases, including their screen positions and occlusion. A source picture cannot prove that the player can build a word. Contract runs use learned focus words for Frases. Phone runs use the recorded phrase set. After the visual review the puzzle previews were moved clear of the side controls and redundant Escalada platform text removed. Those presentation edits still need repeat checks.

## Third checkpoint

These eleven shooters retain their flight, weapon or rescue objective. Winning requires both the engine quota and the game objective. Costs below apply to learned words, with the usual engine armor and first encounter rules. Three contract runs including the three pilots produced 1,175 passes in 1,176 cases. The exception was Defensor A10. Its row below reports the nine consecutive full reruns after correcting the pilot, independently of those first attempts.

| Game | A | B | C | D | E | Required words and choices | Reward and wrong choice | Level changes |
|---|---|---|---|---|---|---|---|---|
| defensor | PASS 90/90 | PASS 81/81 | PASS 27/27 | PASS 27/27 | PASS 27/27 | 8–16 passenger deliveries × 3 | A safe landing restores shields and grants a pulse. Wrong shelter costs a life and the passenger stays aboard. | Wider valleys, terrain, rescue locations, scout pods and extra waves. |
| aviones | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 7–15 supply drops and one deck landing × 3 | Earn escorts and loops. Lose an escort and life or abort a bad landing. | Formation paths, strafing runs, sweep timing and carrier approach. |
| capsulas | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16 couriers × 3 | Twin, triple and quadruple guns, blast wave and core access. Wrong cargo loses a life and resets guns. | Ten canyon profiles, changing vent heights and extra sectors. |
| modulo | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16 pod couplings × 3 | Pierce the wall and earn an orbital shield. A wrong launch costs a life and drains the shield. | Alternating moving openings, approach heights and eye phases. |
| campanas | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16 bell catches × 3 | Juggle the bell to the named face to restore wings and stun the owl. Wrong face costs a life and wings. | Cloud formations, ground turrets, owl volleys and ricochets. |
| rayo | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16 beam locks × 3 | A lens powers the beam and restores hull. Wrong alignment drains rank and a life. | Ground shields, weapon type, lens paths and turret order. |
| tunel | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16 coolant ports × 3 | A cooled rail splits fire and clears spikes. A wrong port spikes the lane and costs a charge and life. | Open and closed shapes, shifting ports, split enemies and escape dive. |
| ciempies | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16 mushroom pairs of hits × 3 | Purge poison and earn rapid fire. Poison spreads after a wrong shot and a life is spent. | Walls, funnels, extra chains and spiders. |
| meteoros | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16 mineral bearings × 3 | A firing lock restores jumps and repels debris. A wrong lock destroys the hull for a life. | Rock arrangements, fragment families, raiders and drift. |
| escuadron | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16 reactor cells × 3 | Cargo strips mothership armor and grants triple fire. A wrong catch explodes the ship for one life. | Fleet paths, dives, challenge waves and rail attacks. |
| neon | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16 wells × 3 | Discharge the well to wipe nearby enemies and power the exit. Wrong wells summon hunters and cost a life. | Rotating gravity wells, pursuing swarms and extraction deadline. |

### Findings and corrections

- Defensor used to send passengers to safety even after a wrong landing. The passenger now stays aboard until correctly delivered. The test pilot sometimes rammed scouts or allowed lifted passengers to fall. An initial navigation change still lost a text-only run. The pilot now catches falling passengers and prioritizes kidnappers. No game difficulty was changed to get the passes.
- Escuadrón respawned into falling cargo. It now resets the approach time after a crash. A controller win with one accidental wrong answer correctly failed the old run. Módulo now lets the controller charge and release a shot during the eye opening. Before this, the test ship could fire ordinary shots but died in the final fight.
- The first phone sweep of the seven non-pilot games in checkpoint one passed 70/70. Both additional Zona and Aventura level 10 runs passed. Normal-speed browser lifecycle runs passed for the three pilots, Zona, Aventura and Bloques. These are automated inputs at real speed. The initial Zona lifecycle run predates its presentation fix.
- Image review exposed English labels on the reward chest after real wins. The new win check opens it and checks both states. Conecta text chips extended into adjacent squares. An optional square text layout now bounds the text and the phone observer compares drawn widths with the cell.
- A further three runs across Conecta, Escalada, all four falling-piece games, Defensor and the three pilots passed 840 of 840 cases. Phone sweeps, reward retests, screenshot review and real-time coverage are still incomplete. The remaining 24 games are outside these tables.

## Fourth checkpoint

Costs apply to learned words with the engine's usual armor and first encounter exceptions. All twelve require both correct answers and the physical objective. The table counts completed browser sessions with the real session result. It does not certify phone presentation or subjective play.

| Game | A | B | C | D | E | Required words and choices | Reward and wrong choice | Level changes |
|---|---|---|---|---|---|---|---|---|
| calle | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, 3–5 docks | Cross live traffic and moving logs into the spoken bay. A miss costs a heart and the crossing. | Lane reversals, river speed, occupied bays and second-bank hazards. |
| serpiente | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, 3 fruits | Fruit trims the tail and slows the snake. A miss costs a heart and adds growth. Eat the exit after charging each orchard. | Mirrored rocks, extra walls, rival hatchlings and moving fruit. |
| comecocos | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, 3 fruits | Turn hunters into prey, then clear all dots on both maps. A wrong fruit costs a heart and breaks the streak. | Passages shift, hunters flank, corners and escape tunnels change. |
| laberinto | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, 3 chests | Charge six keys, unlock the gates and finish the duel. A wrong chest costs a heart. | Shifting walls, alternate gates and final patrols. |
| empuja | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, 3 loads | Use the loading rail to power crates and open the shutter. A wrong shipment costs a heart. Cover the pads and solve the two-worker room. | Four different warehouse plans per level, then a cooperative ice puzzle. |
| piedras | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, 3 stones | Each named landing anchors a checkpoint and grants grip. A miss costs a heart and returns to the anchor. Reach bank 30. | Moving, fragile and tilting stones, uneven jumps, crosswinds. |
| honda | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, 3 towers | Hit the spoken tower to strip armor and refund the shot. A wrong hit loses a heart and ammo. Destroy the crystals. | Rearranged columns, stone bases, wind and tower caps. |
| ladrillos | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, 3 drops | Steer the paddle under a falling supply for laser and width. A miss loses a heart and shrinks the bat. Break both walls. | Brick gaps, armor, height and warp opportunities. |
| buscaminas | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, 3 signals | Identify safe squares to open the field and add time, then deduce remaining mines. A wrong signal costs a heart without double damage. | Changing mine density and solvable layouts plus a daily field. |
| bombas | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, 3 crates | Collect shields and blast capacity. Wrong crate removes protection and costs a heart. Clear both vaults and reach their exits. | Breakable mazes, pursuers, kickable bombs and timed traps. |
| flipper | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, 3 bumpers | Trigger the called magnetic return for a ball save. A miss costs a heart and breaks the chain. Complete all eight banks. | Changed bumper geometry, bank sizes, orbit locks and multiball. |
| misiles | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, 3 batteries | The named station reloads and fires an interceptor. A wrong launch costs a heart and fizzles. Survive four waves. | Attack lanes, priority districts, split comets and strafing runs. |

### Findings and corrections

- Serpiente could loop outside a bottleneck. Fruit placement now checks exits. Its hint planner follows the moving tail. Comecocos lost late runs when a hunter sealed a corridor. The route planner now looks ahead at exits under threat.
- Bombas could put a crate behind a distractor. Test each route with the other crates blocked. Buscaminas could score a wrong word and detonate the same mine. Signal mistakes now resolve once.
- Flipper repeated banked vocabulary on a drain. Removed that replay and its stale timer. Piloted and controller runs use bumper timing, both flippers and nudges.
- Phone review found an unsupported glyph and wide text in Parejas. The card renderer now wraps within the card. The phone checker measures both matching boards and checks the voice manifest and a picture atlas before a sweep. A trial without working asset links was discarded.
- Two repeat runs exposed shots clipping the wrong tower in Honda. Wind now uses the same continuous arc in preview and play, and aiming accounts for nearby obstacles. Ladrillos could drop supplies on a descending ball too close to the paddle. Supplies start on the outgoing arc. Three new runs of each game and the pilots passed after those fixes.
- Real-time lifecycle runs and level-by-level phone sweeps are continuing. Earlier win captures include the English chest overlay corrected in checkpoint three. These results are provisional pending visual review and retesting.

## Fifth checkpoint

Each result counts three runs of the learned-word browser tests. The costs below are for learned words without armor. The first encounter waiver still applies. The final three pilot reruns passed 252/252.

| Game | A | B | C | D | E | Required words and choices | Reward and wrong choice | Level changes |
|---|---|---|---|---|---|---|---|---|
| carrera | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, 3 lanes | Steer through the fuel cell for a turbo split. A wrong lane costs a heart and a spin. | Rain, lane closures, double traffic, terrain rotation and changing approach distances. |
| barriles | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, 4 floors | Climb to collect the named prize for time and periodic hammers. A mistake costs a heart. Reach the rescue point. | Ladders move, belts push, barrels bounce, sparks climb and floors collapse. |
| tuberias | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, 3 runners | Strike the called creature through the floor to build a chain. A mistake costs a heart. | Entry sides, armor, ice, fire and changing impact radii. |
| comando | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, 4 enemies | Lock and shoot the called enemy to advance the assault. A miss costs a heart. Finish the boss modules. | Air patrols, shield patterns and module sizes. |
| justa | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, 3 nests | Dive over the nest to recover a shield. A wrong dive loses protection and a heart. Clear rivals and eggs. | Nest approach, rival formations, altitude and wave composition. |
| piramide | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, 3 runes | Activate the named tile to freeze guards. A mistake costs a heart. Gild the boards. | Fragile tiles, two-layer routes, escape lifts, a third board and moving rune rows. |
| excava | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, 3 bins | Tunnel to the called tool for a stronger pump. A mistake costs a heart and protection. Rescue the miner. | Tunnel layouts, depth, enemy routes and an extra stage. |
| hamburguesa | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, 3 chutes | Reach the right order chute for a drop and pepper. A mistake costs a heart. Serve each stack. | New ladder paths, layer positions, larger orders and extra pursuers. |
| arcoiris | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, 3 gems | Align the cast to freeze the rising water. A wrong cast costs a heart. Climb the peaks. | Shelf routes, height, gaps, tier count and crab positions. |
| pompas | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, 3 nozzles | Fire the named bubble for protection. A wrong shot costs a heart. Trap and clear the creatures. | Six room plans, more shelves and enemy waves. |
| nieve | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, 3 crates | Claim the named crate for double snow and a shield. A mistake costs a heart and boost. Launch frozen foes. | Shelf spans, enemy pressure, thawing, charges and boss rounds. |
| selva | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, 3 crates | Aim at tower supplies for armor and rapid fire. A wrong crate costs a heart. Destroy the boss. | Shifting ledges, weapon rotations, patrols and attack patterns. |

### Findings and corrections

- Carrera's lane planner misread signaling traffic. Comando could reach the boss by distance alone. Supply choices now power the run and the boss requires the full quota.
- Nieve's firing cooldown blocked crate pickups on a single gamepad press. The crate action is independent of the shot timer. All three reruns passed.
- Barriles could leave the hammer timer negative and disable spark damage. The timer now bottoms out at zero. The driver stopped short of rescue, then lost to live ladders and falling barrels. It now uses the player's earned shockwave, waits out sparks and jumps independently of ladder movement. The controller bumpers activate the same power as Shift. Three consecutive runs passed after the last change.
- Excava could keep a queued movement into a new supply round. Tuberias could let a helper select an answer. Both now require the player's own new action.
- Added a separate thumb action beside the stacked controls on nine games and diagonal legends in Pirámide. Phone QA now checks thumb control overlap and clipping. The phone sweep includes Bombas again.
- Phone checks and real-time win, loss, replay, exit and new-save runs remain open. Browser tests use an emulated iPhone viewport. They do not establish physical Safari or human play quality.

## Original three-game pilot review

The existing games-final branch incorporates palabra-rebuild at `e17f0919`. The integration order and all 55 registry entries are intact. This historical section covers the three pilots.

| Game and phone screenshot | A · levels 1–10 | B · stress | C · ignores words | D · wrong choices | E · full gamepad wins | Required words and choices | Reward | Wrong choice |
|---|---|---|---|---|---|---|---|---|
| [Carriles](pilot-phone/carriles.png) | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16 gates, 3 lanes | Twin turquoise bursts and a jump sound open the gate and recharge armor. | A crash and orange debris signal a lost life, broken armor and an extra stretch of trail. |
| [Invasores](pilot-phone/invasores.png) | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16 repairs across two waves, 3 bunkers | Cyan sparks climb from the bunker. The ship regains cover, shield and a limited charge for destroying drones. | The bunker explodes. Lose a life, cover and shield. The gun needs another repair. |
| [Simón](pilot-phone/simon.png) | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 4 pictures. Finish the current list after reaching the engine quota. Perfect runs take 10, 15 or 21 taps. | Colored sparks mark each match. Confetti marks a completed list and the next list adds one word. | A crash and red burst mark a lost life. Retry with a fresh list of the same length. |

The engine sets quotas of 8, 8, 10, 10, 12, 12, 14, 14, 16 and 16. Existing first-encounter and equipment protections apply. Each correct choice plays a synthesized fanfare and streaks increase particle counts. English meanings stand in for missing pictures. Simón uses a picture round when the pool supports it and accepts direct taps or the indicated directions. The speaker replays the pending part of the list.

Each level changes the runner's obstacle sequence, the invaders' formation and fire pattern, or the arrangement of the four pictures. Starting at level 5, Simón also moves the pictures between lists. The three scenes use an animated introduction. Carriles and Invasores use shared thumb controls with independent pointer capture. Simón uses the pictures directly.

## Reproduction

Build with `ALLOW_MISSING_VOICE=1 bash scripts/build-static.sh`. Serve dist-quest on port 8123 or set QUEST_URL. With Playwright and Chromium installed, run the following commands.

- `node scripts/qa/game-contract.cjs` runs 1,552 cases and prints JSON with session.endWin, goal, progress, elapsed game time and wrong-answer penalties. Each case uses learned words. A covers ten levels. B runs long, short and pictureless packs separately at levels 1, 5 and 10. C, D and E also use levels 1, 5 and 10. C continues with a fixed lane, weaves between bunkers or taps the same picture position. D deliberately chooses a distractor. E starts the selected scene and plays through the end using simulated controller buttons. The Simón driver maps the announced words back to the current pictures.
- `node scripts/qa/pilot-phone.cjs` plays level 1 at standard speed using browser animation frames and automated scene inputs. It captures the three 390 × 844 CSS-pixel screenshots at 2× resolution. It also holds two buttons together with Chromium touch events and checks the runner's actual movement and jump. A separate real-time session tests speaker taps, the six-second reminder and silence after wrong and right answers.

The tests measure browser behavior and speech requests. Physical phone and controller use, recorded pronunciation and subjective sound quality need human review. The build succeeded. TypeScript reported zero diagnostics under src and 22 outside src. The [voice inventory](MISSING-VOICE.md) lists the two new Simón lines and all 428 missing narrator entries. No voice clips changed.

## Original pilot run

Three consecutive runs passed 252 of 252 cases. All 198 positive cases ended with session.endWin true, including 27 full controller wins. All 54 negative cases ended with session.endWin false. The separate standard-speed runs won Simón in 29.2 seconds (10/8), Carriles in 65.7 seconds (8/8) and Invasores in 74.2 seconds (8/8). The simultaneous touch and real-time speaker checks both passed.
