# The twelve roads · campaign standard

For the [20-chapter immersive path](SECRET-WORLD-ROADMAP.md), carry these craft standards forward and follow the [new journey rules](SECRET-WORLD-IMMERSIVE.md) for entry, game discovery, test loss, travel, revisits and saves. The numbers in the tables below refer to preview dungeons. The forty playable roads have their own numbering.

The Fair taught us that the price and the choice matter. The ravine gave a spoken word a second use. The castle put tools inside breakables and asked players to carry them elsewhere. The garden gave a friend a reason to stay close. The river made those choices visible in the duel. Use the following checklist when changing any of the twelve roads.

1. Keep a recognizable place, landmark, atmosphere and boss pattern. A timed threat belongs in the garden. The ravine retains its full length.
2. Offer a real detour with a benefit, and let the player find the main route again. Show optional help when requested.
3. Give at least three distinct optional Pilgrim characters something to offer. Include a visible price, a refusal and an effect the player can see. Use the voice that goes with the portrait on approach and replay.
4. Give trust a consequence. Help can pay off in combat. In the river, the last friends are trustworthy. Keep the treachery with characters who have a reason to deceive.
5. Let the player use a successful Spanish word again. Food heals, shields protect, weapons strengthen blows, time gives speed, keys unlock or finance an advantage and light exposes dangers. Keep learning credit on the original answer.
6. Hide parts away from where they work. Require at least two carried mechanisms or equivalent workshop builds. Save the arrangement and offer a hint.
7. Put at least 20 moving creatures across at least three enemy roles on the playable map. Fast movement, armor, timing and ranged attacks should call for different reactions.
8. Put useful supplies near fights and on alternate routes. Preserve at least ten distinct treasure or potential star sites. Let players find three stars even with full hearts.
9. Reward a player who explores, makes a friend and learns to counter. The first willing ally joins after three enemy defeats. The portrait beside the sword lights up for a counter. The first connected boss counter gains 50% damage once. A normal swing, a miss and a conversation alone cannot use it.
10. Keep the scroll and final blow, the engine words, the increasing door, the loss rule and the stronger final Apolión. Use the Mexican Spanish recordings and the Reina-Valera 1960 readings.
11. Protect saved progress across interruption and rotation, including the cost or result of a deal, a charged word, active fight and used help. Keep money local to the adventure.
12. Check phone controls both ways. Reduce effects and distance under 30 FPS. Only the nearest extra traveler renders on the early roads. Hide that actor in combat and limit the distance to eight meters on slower tiers. Test on physical hardware before making a speed claim.
13. Connect every route to the [shared player vocabulary](SECRET-WORLD.md#adaptive-vocabulary). Reserve distinct targets for courier jobs and main-path reviews. A picture must belong to the same entry as the full narrator recording. Give a correct action an effect in the world. Keep the job, choice order, result and unspent reward on resume. A hint or correction can earn a reward without earning mastery.

## What is on each road

| Road | Encounter sites | Enemy types | Crates and jars | Treasure sites | Optional visits | Carry puzzles | What to try |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1 · Luna | 23 | 4 | 12 | 11 | 6 | 4 | Meet Caridad in the first hall. Decide whether to follow Obstinado in the second. |
| 2 · Puerto | 23 | 4 | 9 | 10 | 4 | 2 | Look for Esperanza near the start. Test Mundano's offer with a word. |
| 3 · Cañón | 23 | 4 | 10 | 11 | 4 | 2 | Compare the Intérprete's light with Pasión's treasure. |
| 4 · Torre | 25 | 5 | 7 | 10 | 4 | 2 | Trade for bread, find the three bells and return to the tower. |
| 5 · Humillación | 32 | 5 | 14 | 13 | 4 | 3 | Save coins for Vigilante or spend a word on the trail. |
| 6 · Dificultad | 20 | 4 | 21 | 15 | 4 | 3 | Search both side paths, including the new bat and spider. |
| 7 · Sombras | 24 | 4 | 24 | 16 | 4 | 2 | Combine a roadside ally with the existing choice of walking partner. |
| 8 · Feria | 28 | 4 | 28 | 17 | 6 | 2 | Trade with Paciencia. A word waits while you turn the rails. |
| 9 · Garganta | 33 | 3 | 28 | 19 | 15 | 10 | Expose a route in the dark. Decide who deserves the toll. |
| 10 · Castillo | 37 | 3 | 32 | 19 | 16 | 6 | Build six mechanisms. Star locations stay fixed across the sixteen rooms. |
| 11 · Terreno | 44 | 4 | 59 | 21 | 17 | 6 | Stay awake with Esperanza. Consider what Burbuja's money will cost. |
| 12 · Río | 41 | 4 | 48 | 21 | 18 | 8 | Search the coves, help the pilgrims and take a friend into the final duel. |

The local [City of Destruction](IMMERSIVE-01.md) is separate from the first row. It has 40 enemy sites including 38 mobile enemies, five roles, 42 containers, 20 potential star sites, eight visitors with offers and three real game portals. The optional canal has three sluices and a rescue. Four pieces of bronze repair the warning bell. Run `city-phone` and `secret-crossing` for its checks.

The figures describe what can be found. A direct route can skip optional encounters. The table includes fixed fire sentries as an extra type. All twelve roads also pass the twenty-creature check with every sentry removed. Treasure counts combine bonus chests, hidden treasures and eligible star locations, with a maximum of three stars per play. Optional visits count the new roadside group in 1–7, the trade stalls in 8 and all visitor sites in 9–12. A person can appear more than once. Existing story and puzzle hosts in 1–8 are additional. The castle uses its own workshop instead of the traveling puzzle board.

## Verification and limits

The permanent campaign checks in [campaignTest.ts](../scripts/secret/campaignTest.ts) run through `secret-crossing`. They check site counts, connectivity after opening the paths, spoken powers, actor recordings for the new visitors, costs, refusals, deceit, guards, companion strikes, old save indices and all sixteen castle starting points. The separate route simulations exercise walking, obtaining parts and solving mechanisms in order. Use the [phone checks](../quality/HUMAN.md) for the controls, sound and sustained speed.

Optional encounters use a portrait control near the traveler or a tap on their model. On a keyboard use T, Y to agree, N to decline, I to spend the word and V to use its field power. A word can buy an honest offer with a map reveal or expose a lie for two coins. Paying a false guide instead adds two health points to the next enemy. Winning that encounter pays four coins. The first recruited ally keeps the pledge for this chapter.

The first three chapters now also load the opposite pilgrim body for the visitors. The first two also load the existing women's voice track. The main family map remains separate. Some encounters retain written story details. Señora Burbuja still has a bell and captions. The older picture prompts and the required word doors remain. Play on a physical low-memory phone and a family playtest are separate from browser and model checks.
