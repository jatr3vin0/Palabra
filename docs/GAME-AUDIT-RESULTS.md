# Palabra game review

## Current batch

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

## Original three-game pilot review

The existing games-final branch incorporates palabra-rebuild at `e17f0919`. The integration order and all 55 registry entries are intact. This report covers three games.

| Game and phone screenshot | A · levels 1–10 | B · stress | C · ignores words | D · wrong choices | E · full gamepad wins | Required words and choices | Reward | Wrong choice |
|---|---|---|---|---|---|---|---|---|
| [Carriles](pilot-phone/carriles.png) | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16 gates, 3 lanes | Twin turquoise bursts and a jump sound open the gate and recharge armor. | A crash and orange debris signal a lost life, broken armor and an extra stretch of trail. |
| [Invasores](pilot-phone/invasores.png) | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16 repairs across two waves, 3 bunkers | Cyan sparks climb from the bunker. The ship regains cover, shield and a limited charge for destroying drones. | The bunker explodes. Lose a life, cover and shield. The gun needs another repair. |
| [Simón](pilot-phone/simon.png) | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 4 pictures. Finish the current list after reaching the engine quota. Perfect runs take 10, 15 or 21 taps. | Colored sparks mark each match. Confetti marks a completed list and the next list adds one word. | A crash and red burst mark a lost life. Retry with a fresh list of the same length. |

The engine sets quotas of 8, 8, 10, 10, 12, 12, 14, 14, 16 and 16. Existing first-encounter and equipment protections apply. Each correct choice plays a synthesized fanfare and streaks increase particle counts. English meanings stand in for missing pictures. Simón uses a picture round when the pool supports it and accepts direct taps or the indicated directions. The speaker replays the pending part of the list.

Each level changes the runner's obstacle sequence, the invaders' formation and fire pattern, or the arrangement of the four pictures. Starting at level 5, Simón also moves the pictures between lists. The three scenes use an animated introduction. Carriles and Invasores use shared thumb controls with independent pointer capture. Simón uses the pictures directly.

## Verification

Build with `ALLOW_MISSING_VOICE=1 bash scripts/build-static.sh`. Serve dist-quest on port 8123 or set QUEST_URL. With Playwright and Chromium installed, run the following commands.

- `node scripts/qa/game-contract.cjs` runs 84 cases and prints JSON with session.endWin, goal, progress, elapsed game time and wrong-answer penalties. Each case uses learned words. A covers ten levels. B runs long, short and pictureless packs separately at levels 1, 5 and 10. C, D and E also use levels 1, 5 and 10. C continues with a fixed lane, weaves between bunkers or taps the same picture position. D deliberately chooses a distractor. E starts the selected scene and plays through the end using simulated controller buttons. The Simón driver maps the announced words back to the current pictures.
- `node scripts/qa/pilot-phone.cjs` plays level 1 at standard speed using browser animation frames and automated scene inputs. It captures the three 390 × 844 CSS-pixel screenshots at 2× resolution. It also holds two buttons together with Chromium touch events and checks the runner's actual movement and jump. A separate real-time session tests speaker taps, the six-second reminder and silence after wrong and right answers.

The tests measure browser behavior and speech requests. Physical phone and controller use, recorded pronunciation and subjective sound quality need human review. The build succeeded. TypeScript reported zero diagnostics under src and 22 outside src. The [voice inventory](MISSING-VOICE.md) lists the two new Simón lines and all 428 missing narrator entries. No voice clips changed.

## Original pilot run

Three consecutive runs passed 252 of 252 cases. All 198 positive cases ended with session.endWin true, including 27 full controller wins. All 54 negative cases ended with session.endWin false. The separate standard-speed runs won Simón in 29.2 seconds (10/8), Carriles in 65.7 seconds (8/8) and Invasores in 74.2 seconds (8/8). The simultaneous touch and real-time speaker checks both passed.
