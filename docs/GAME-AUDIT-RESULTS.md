# Palabra pilot review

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

## Final run

Three consecutive runs passed 252 of 252 cases. All 198 positive cases ended with session.endWin true, including 27 full controller wins. All 54 negative cases ended with session.endWin false. The separate standard-speed runs won Simón in 29.2 seconds (10/8), Carriles in 65.7 seconds (8/8) and Invasores in 74.2 seconds (8/8). The simultaneous touch and real-time speaker checks both passed.
