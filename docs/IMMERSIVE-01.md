# La Ciudad de la Destrucción · design and acceptance

## Continuous improvement

Compare every new chapter with the last one delivered. For the first, use both the complete ravine and Doubting Castle from the twelve-chapter preview. Keep their multiple enemy roles, conditional visitors, hidden parts and reusable word effects. The castle already has sixteen rooms and six workshop builds. Neither reference contains playable portals to the other Palabra games. Count additions only where a player can experience the difference. A design target is pending until verified.

For each successor write at least 15 concrete gains before building. Identify the prior behavior, the new outcome and a check that would distinguish them. Preserve the stronger predecessor behavior where appropriate. Give each place a distinct setting and boss puzzle. Reserve Apolión as a boss for the river. The earlier gate and valley encounters use different opponents. Run at most two full audit passes per chapter. Keep the evidence, exceptions and failed checks with that chapter. Never promote a failed criterion as a new baseline.

## Ten general changes

1. Replace sequential rooms with a single connected city and three independent routes. Walk every approach.
2. Connect the city to all three registered games. Verify all six completion orders.
3. Let a full loss light a window. Leaving early keeps that window dark.
4. Save the position and facing at a portal. Return to the same spot after a game.
5. Keep classic progress separate while sharing gear and learning. Compare the same profile before and after.
6. Let a failed test cost a single game replay. Preserve every solved mechanism.
7. Give a returning player a direct rematch and preserve the first-clear reward.
8. Use real Road 1 for departure and Road 21 for return. Verify the destination separately from the classic journey.
9. Make exits speak through the skyline. Show three independent lit windows at the gate.
10. Replace constant objective prompts with an optional clue that changes with what remains.

## Five action RPG changes

11. Give the city a sunset skyline, timber facades, a bell tower and a smoky escape into fields.
12. Use different attack timing for rushers, armored guards, jumping enemies and stationary threats.
13. Keep a town full of supplies and at least twenty opponents. Give victories a second use through the ally counter.
14. Show flame, smoke and sparks near fires. Reduce density, render distance and detail when the frame rate falls.
15. Let players see the cost and effect of helping a pilgrim, then feel that help in battle.

## Ten exploration changes

16. A candle reveals the direction of the draft. Follow it to the blocked flue.
17. Push a flour crate along its runners to expose a cellar portal.
18. Pair two shutters to wake an attic mirror.
19. Test masonry by sound and dust, then break a weak surface.
20. Route air through the glassworks. Wrong adjustments can be reversed without a reset.
21. Collect two physical parts at different sites and carry them to a mechanism.
22. Feed a traveler now or keep the food. Leave a later benefit for generosity.
23. Make an answered word change a real mechanism and keep its effect on reload.
24. Use the enemy's own gust against it in the encounter beyond the city.
25. Let the rescued city's light change the final vista after its three games.

## Vocabulary library

Adapt 1 (a wick in the dark), 2 (push a solid obstacle), 8 (two hungry travelers), 34 (use an enemy attack on the world) and 75 (question the walls). Use the shared player engine for review jobs, game rounds and the final door. Separate learning credit from discovery and from completing a game. Validate the active recording and picture together. Keep the RVR1960 scroll and staff-only route.

## Local delivery and evidence

Use `?inmersivo=1` on the quest build or select **Camino inmersivo** at the first classic station. Continue the same profile after the portal. The older twelve-dungeon preview uses `?secreto=1`. Keep both saves separate. Nothing in this chapter requires a new hosted service.

The square starts at dusk. Its candle replaces a forced handoff so a curious player can turn down a side street before taking the light. There are 40 encounter sites including 38 mobile enemies, 42 crates and jars, 20 potential star locations and eight travelers with offers. The city has streets, a rooftop walk, a navigable canal and three game portals. This comparison does not establish a preference among real players.

- Follow the stone prints to the candle. The pantry, shutter house and masonry wall can be visited in any order. Each accepts a spoken word with the matching drawing, charges a field power and exposes a different mechanism. A round ends at the game’s own result. Quitting leaves that site unfinished.
- The optional roof walk connects five districts. A crank, candle and bellows can relight three fires. Each one strengthens a counter at the wyvern. Reuse the bellows during the diving attack or evade it normally. Block a flame to send damage back. Leave at least one hit for the player.
- Breaking containers on opposite sides of the city can uncover a rope or a hammer. Carry them to the cistern and the shelter. A loaf can restore health or feed Piedad. Her later meal waits for injuries, including if Evangelista was visited first. A suspicious traveler can be challenged using a charged word.
- The first hint is a short observation. A second request reveals the relevant street, the player's bearing and inventory. The map and shortcuts read the collision grid. No permanent pins or automatic repeated orders.
- The scroll uses the existing Reina-Valera 1960 reading. The seven door words come from prior learning or actual required city seals. A single failure requires one more completed game and a rematch. The existing quest road renderer handles departure and return.

### First audit

Reproduced an idle city treating the first voice seal as open, a camera passing into the candle, a floating rooftop fire, and an apparent shortcut that did not open a closed tile. Added logic checks for the bounds and routes. Anchored wall lamps and roof flames. Loaded the three actual games from their sites and verified each return and the scroll gate in a phone browser. The test moved the saved player between sites and forced game results. It does not measure how long a first visit takes.

### Second audit

The new hint map inherited a 21-pixel icon height. A charged word covered the smaller opponent's health. The browser test failed on both. The repaired map passed at 320×454, 375×548, 430×932, 667×331, 812×375, 1024×768 and 1280×720. The test also plays to the first fight and reloads it. Fixed a meal that disappeared for the reverse visit order and a recovered tool that lost its charge on reload. Both now have regression checks.

### What the checks prove

Run `node quality/run.mjs quick --only registry,types,secret-crossing,city-phone`. All four checks passed on the local city build. The 1,528 checks in the adventure suite include the original campaign. The city checks cover the 55-game allocation, forty road numbers, six portal orders, stale receipts, quitting, losing, the starter equipment duel with and without the wind counter, the verse, both door outcomes and frame reduction. The three browser assertions are additional. Chromium and WebKit opened the city. Targeted checks do not certify the entire project.

Open work includes the first-time handoff from the classic profile picker, extra dialogue and cue recordings for written guidance, a complete human run, physical iPhone 7 heat and audio interruptions, offline recovery and the remaining master checklist comparisons. Road 1 now reaches the marsh. The finished trip offers a return on Road 21. The full project quick run has separate failures in the host test runner and picture checks. Do not publish or merge on the strength of the chapter report.

The finished build also opened Road 1 and Road 21 through their teaching screens in a 667×331 touch browser. The test seeded each departure state. The rendered road numbers were 1 and 21 and the classic route remained 0. The road outcomes were simulated separately.

### Expanded city

- Look for the bronze bells over the four corner courts. Break the marked containers and take four fragments to the bell in the northwest. Repairing it extinguishes the fire towers and adds 650 ms of warning before a dive. If the bell was already used, it can still be repaired.
- Under the flour crate, behind the shutters and at the working cistern, a channel connects the houses to the field. The game reads three words from the active lesson. The actual pictures hang on the gates. The ropes cross at the second lock. A miss lights the correct gate and repeats the recording. Pulling ropes gives no recall credit.
- Use a rope or hammer from the streets to rescue the neighbor. Her shortcut leads to the field. The way back stays open, even if both tools are still in the city. A rescue never substitutes for a portal round or ventilation.
- Old city saves retain the first 73 mark indices. The added patrols and containers are appended. See the [two-pass audit](IMMERSIVE-AUDIT.md) for measurements and limits.
