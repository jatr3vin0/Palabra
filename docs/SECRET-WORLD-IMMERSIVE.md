# Camino inmersivo · instructions for the twenty-chapter journey

**Campaign rules.** Read this with the [chapter designs and game assignments](SECRET-WORLD-ROADMAP.md), [campaign standard](SECRET-WORLD-STANDARD.md) and [shared vocabulary rules](SECRET-WORLD.md#adaptive-vocabulary). The twelve-dungeon preview remains playable as before. The [city](IMMERSIVE-01.md), [marsh](IMMERSIVE-02.md) and [later chapters](IMMERSIVE-STEPS.md) have local implementations. See the [audit and gaps](IMMERSIVE-AUDIT.md) before treating a design entry as delivered.

## Continuous improvement

Each chapter needs a unique location and a unique boss. The owner’s newer rule supersedes the earlier proposal for three fights against Apolión. Use his agents and warnings for the earlier appearances. Reserve his boss fight for the river. Keep distinct names and encounter mechanics.

Before building a new chapter, compare with the last delivered chapter. List at least 15 improvements with observable differences and tests. Begin with the ravine and castle from the twelve-dungeon preview. Preserve the thirteen campaign rules. Track how a word learned in a regular game can do more than one thing in the chapter. Check both orientations, save boundaries, wrong answers, weak devices and a route with only the staff. Run up to two full chapter audit passes, log remaining gaps and keep shared fixes in shared code. A smaller number of defects in a report by itself does not demonstrate a better experience.

## One pilgrim, two independent journeys

Offer **Camino clásico** and **Camino inmersivo** at the start. Remember the last choice for each player. Let the player save, change modes and continue either journey without overwriting the other.

- Classic keeps the familiar station map, game menu, winning requirements and road progression. Leave its existing behavior intact.
- Immersive starts at La Ciudad de la Destrucción, even for someone already at the fair or the city gates on the regular map. No threshold of games, words, equipment or Cross progress delays entry. A new player can use the wooden staff. Offer any needed download on demand and keep the classic option usable.
- Share the active player's Spanish learning history, due reviews, real answer records, hero and owned equipment. Separate location, travel permissions, game discoveries, task and boss state, rewards, adventure money, test attempts and checkpoints. A gear purchase belongs to the player. It can never count as solving a chapter.
- A classic trip to the fair leaves immersive Chapter 14 undiscovered. Winning the river in 3D leaves the classic map where the player last stood. Keep the older twelve-chapter saves readable under their own identities. Never treat an old level number as a new chapter number.

## Make the place teach the player

Each chapter is a small world. Show one landmark from at least two approaches, let the player choose the order of discoveries, and give a long detour a shortcut home. The road diagrams are design references. Keep quest pins, automatic directions, glowing route lines and repeated spoken prompts off the play screen.

1. Show a physical clue and a second way to perceive it. A ringing shutter shakes its latch. Smoke bends over the one loose brick. Wet footprints fill with water while false prints repeat exactly. Keep both cues on the slowest graphics setting.
2. Hide the actual game behind an interaction. A player can move a box, turn a sluice, answer a knock or reach a concealed room. Once found, the portal stays usable. Approaching it reveals its identity and a way to enter or walk away. Keep the list of games in the design documents. There is no in-world game picker.
3. When a full round ends, return to a safe spot at the same doorway with the same view. Make the local change visible and audible immediately. Keep a completed opening easy to find for an optional return or required replay. A gate, flood, arrest or chase must never strand an unfinished portal.
4. Communicate progress through the environment. For example, each finished round lights a different city window visible from the gallery. On a failed test, the lights stay on and one lamp on the boss gate goes out. One replay relights it. Match the number of signals to the real game count, including zero.
5. Let a player ask for help. Give a short observation first, then a stronger clue on request. A companion can recall a missing task or describe the place where a portal was seen. Never require sound, color discrimination, a paid trade or an optional secret to finish.
6. Keep Spanish consequential. Give each encounter a physical result and another use for the word. For example, an empty barrel floats, a full one holds down a plate, and an empty one becomes a ride. A first-time player builds a real word bank on the way to the first door.

## Minimum requirements and the word door

The chapter table in the roadmap is the source for game IDs, required local tasks and planned locations. Assign the 55 current games exactly once. Chapters 1–18 have three games each, Chapter 19 has one, and Chapter 20 has zero. The five future openings are design space. Do not display empty slots or wait for unavailable games.

| Situation | What opens next | What persists |
| --- | --- | --- |
| First visit | Complete the chapter's local task, recover the scripture scroll and finish one full round at each distinct assigned game. These can happen in any order. | Portal discoveries, individual rounds, world changes, allies, finds and scroll |
| Game won or lost | Either normal final result satisfies that game's round. A second round of the same game cannot fill another game's place. | The actual outcome, score and graded answers remain accurate |
| Quit, interrupted round or loading failure | Return safely or resume the unfinished round. Opening a portal alone never counts. | Existing credit and portal discovery |
| First boss | Solve the boss's physical weakness, recall the promise from the scroll and deliver the last blow personally. | A saved boss victory opens the word test |
| Miss in combat or scripture | Follow combat and final-blow recovery. Preserve the existing partial boss recovery on heart loss. | No extra game replay for a combat mistake |
| Pass every word | Permanently clear the chapter and open travel. First clearance happens before the road begins. | First-clear rewards exactly once |
| Miss a test question | Close this attempt. Record the miss, show and speak the correction, then require one extra complete round in any one assigned game. Beat the boss again and take a fresh test. | The scroll, original rounds, opened portals, task, discovered shortcuts, earned equipment and learned words survive |
| Miss in 19 or 20 | In 19 replay the one available game. In 20 go directly to the boss rematch and fresh test. | No borrowed game or earlier chapter is required |
| Revisit a cleared chapter | Restore the world and a way back to the boss. Defeat it once during this visit, including its scripture finish. Travel opens without another game round or mandatory door test. | Permanent clearance and original choices survive |
| Fail or interrupt a road | Retry or continue the same trip, keeping the exit open. | No second boss, exam or reward for the same departure |

Treat a miss at the immersive door as a failed test. The earlier helmet retry and reset-to-1 policy stays with the old adventure. Keep the existing increasing word difficulty configurable. The final count can be tuned separately. Freeze a valid test with its current answer order on entry. A fresh test follows a genuine defeat and rematch. Draw it from the player's learned picture words, including missed words when appropriate. If the bank is short, teach the missing words through safe, repeatable actions before the confrontation. Never substitute unfamiliar questions or fabricate learning.

## One portal trip uses one road

| Intent | Road number shown to the player | Example |
| --- | --- | --- |
| Continue forward from chapter N | N | Leave 1 on 1, 2 on 2, 15 on 15 |
| Return to any previously played chapter T | 20 + T | From 14 to 5, play only Road 25 |
| Return from a game to its discovery site or resume a saved session | None | Return to the mill with the same water level |

Use **one** road per chapter trip. A revisit uses the destination's return road in place of the departure road. From 14, “continue” uses 14 and “visit 5” uses 25. A player in 5 who has previously played 14 can visit it on 34. Road 23 returns to 3. Road 33 returns to 13. Only show destinations actually visited on this immersive save. Choosing a destination is possible at an open travel portal. It cannot bypass the current boss or a failed test.

The player enters the first chapter directly. Only completing a forward road may open a previously unseen next chapter. Visiting old ground never moves the furthest chapter backwards. Restore any unfinished attempt on re-entry. Never treat a paused game as a visit. Road 20 is the departure after the peaceful city ending and returns to the completed journey. Road 40 leads back to Chapter 20. There is no Chapter 21.

## People and bosses

- Let Evangelista reappear at the opening field, the mountain detour and before the fair. Recognize a past choice. An absent item must have an alternative scene.
- Let Fiel help physically before he speaks, accompany the player at the inn and refuse the crown at the fair. Esperanza takes up his signal after the arrest. Use dialogue, movement and changes to the world to show continuity.
- Show the threat of Apolión through different enemies at the gate and in the valley. Keep his final confrontation at the river the strongest. This is a Palabra story adaptation.
- Preserve a path to victory with the staff. Give each boss a tell, a way to experiment safely and a visible consequence that explains the weakness. A repeated trick should change the enemy's behavior. Protect quiet story moments at the Cross, the palace and the Celestial City.

## Engineering handoff

1. Use stable chapter, portal and game IDs. Reference the registered IDs in `src/quest/games/index.ts` without reordering the game's registry. The classic `station-games.json` remains its own assignment table. Derive the required game set from real, active assignments. Snapshot it per attempt so later releases cannot relock a clearance or strand a saved attempt.
2. Keep one travel resolver for all chapters. The design numbers roads 1–40. Convert once to the zero-based `k` in `src/quest/paths/link.ts`. Use `LIVE_PATHS`, `pathId(k)` and the existing path player. In particular, Road 25 uses index 24. Never write that number to the classic save's `route`. Its value affects both travel and vocabulary access. Give immersive lessons their own reached-story context.
3. Tag launches with player, journey, chapter, portal, attempt and round identity. Reuse the shared lesson, pack, listening and grading path. Branch result handling before classic advancement in `QuestApp.tsx`. A terminal `Result.win === false` is valid for a completed round. An exit callback, cancellation, technical failure or a stale callback is not a round. Resume in the same world without the classic post-game picker.
4. Store the set of completed game IDs separately from a single replay requirement. A missed door creates one outstanding replay only when games exist. Only a new, matching completed round started after the miss may consume it. The same receipt cannot pay twice. Losses still count as losses. Hints, corrections and skipped learning must never receive independent recall credit.
5. Save before a transition and commit results before the animation. Persist the current player, open mechanisms, optional trades, puzzle inventory, return position, boss state, exact test, outstanding replay, selected road and destination. Preserve progress through calls, reloads, switching players and offline recovery. Include both journeys in backup and restore.
6. Reuse the active player's `lessonFor`, `pictureRequests`, checked picture or animation, and the exact matching narrator recording. Use natural, complete Mexican Spanish lines with the appropriate character voice. Keep the scripture reading, text, replay and question together in Reina-Valera 1960. Keep 7–20 distinct world interactions per chapter in the future design review.
7. Keep one active renderer on the phone. Pause world timers, enemies and audio when a game, test or road takes over. This includes the sleep clock in 19. Rehydrate from the saved state if graphics memory is lost. Reduce effects and viewing distance below 30 FPS while preserving landmarks, hit timing and clues. Test touch in both orientations, physical older hardware and desktop controls.

## Future acceptance checks

These are instructions for the build. They do not certify a playable implementation.

- Start a classic player at the fair and enter the city in immersive mode. Verify owned gear and due words, then switch back. Repeat on a second player on the same phone. Test a new staff-only player and a migrated twelve-dungeon save.
- Check every game ID against the registry, all 41 story stops, all 40 road IDs and all twenty chapter counts. Cover both travel directions between every distinct pair. Test locked, already visited and failed-road outcomes.
- Try all six discovery orders for each three-game chapter. Finish one game twice, quit another, lose a complete round, then win. Confirm the boss waits for the missing portal, local task and scroll. Confirm every required site remains reachable after the environment changes.
- Fail the door, close during feedback, reopen, replay any one game including a loss, beat the boss and take a fresh test. Repeat with an old result callback, a second miss, a helmet and no helmet. Exercise Chapters 19 and 20 independently.
- Test a cleared visit with no round replays and no new door test. From 14 revisit 5 on Road 25, return to 14 on 34 and then advance on 14. Finish the river, walk through the city, depart on 20 and return on 40.
- Verify the champion, Maul and the final Apolión fight with staff and sword. Try each mandatory clue muted and with reduced effects. Check all game, test and path transitions for duplicate learning records, missing rewards, leaked timers and swapped player progress.
