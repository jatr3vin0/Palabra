# Level 9 · La garganta de las sombras

## Ten changes to the adventure

1. Start in a pool of lamplight between a blue abyss and a sucking green marsh. Change the light to furnace orange at the chasm and cold dawn in the open valley.
2. Give travelers motives. A pilgrim offers help. False guides ask for a price and lie about the way ahead.
3. Mix close attacks with projectiles, feints and hazards underfoot.
4. Let players test a mechanism, see what moved and change their minds without losing a heart.
5. Hide a dozen useful discoveries off the road. Let their effects follow the pilgrim to the duel.
6. Give the path forks, loops, six concealed passages and two optional places to search.
7. Attach each of fifteen spoken words to an object the player can actually change.
8. Make a right action audible and visible from the path. Move the light, the obstacle and the route together.
9. Space the long walk with fights, quiet discoveries and a descent past the mouth of hell.
10. Reduce distant scenery, particles and resolution under 30 fps. Keep the path, danger signals and touch targets clear.

## Five action RPG improvements inspired by Toram Online

1. Escalate from isolated sentries to deceptive enemies at dangerous crossings. Put better rewards deeper in the valley.
2. Give the enemy roles distinct tells and reactions to counters.
3. Drop healing supplies and trade goods in fights. Let someone with only a staff finish.
4. Show the cost of a bargain before the player commits. Leave room to refuse.
5. Make off-road discoveries affect survival against Apolión.

## Ten exploration improvements inspired by Ocarina of Time

1. Put a visible clue at the edge of each hidden route.
2. Reuse the light that teaches a word to find a second use for it.
3. Tell the story of earlier pilgrims through abandoned carts, broken lights and voices in the dark.
4. Couple the parts of a puzzle so one action can solve more than one problem.
5. Hide rewards behind scenery the player already knows how to break or move.
6. Let a smoking fissure open beside the player. Later let the dragon physically block the road.
7. Make the first sight of the open valley feel like relief before the ambush.
8. Make jars, barrels, stones, boxes, lanterns and carts respond to touch or a blow.
9. Use Bunyan's pilgrims and tempters to make the player decide whose voice to trust.
10. Let the remembered promise on the scroll turn a losing duel around.

## How the road works

The dark road draws on [Bunyan's account](https://www.gutenberg.org/files/131/131-h/131-h.htm) of the two valleys. Palabra deliberately puts the dark road first so its isolation leads straight into the rematch. Returning travelers from different chapters share the same road here. Their meetings, prices and the linked lanterns belong to the adaptation. The visual references were the risk of taking a second route and the pleasure of finding another use for an item. [Toram's skill descriptions](https://en.toram.jp/information/detail/?information_id=6891) and [Nintendo's design conversation](https://www.nintendo.com/en-ca/whatsnew/ask-the-developer-vol-24-the-legend-of-zelda-ocarina-of-time-part-3/) informed the approach. The valley art, geometry, game rules and arrangements are original to Palabra.

Fifteen stretches run from the night marsh through a dead wood, past the smoking chasm and out through ruined towers. The walk has no countdown. Six cracked rock walls conceal twelve caches. Two routes open into guarded courts. The first court is by the wood, the second among the ruins. Discoveries add up to three extra steps of reflected damage against the dragon. The full layout has 13 goblins, 10 small dragons, 10 horned sentries, 9 banks of spikes and 68 objects to use or break. A player can skip optional fights. Follow the lamp and measure progress at each gate.

Fifteen meetings draw on seven people. Señor Mundano sells a route that returns to the last crossing. Obstinado urges retreat, Hipocresía breaks protection and Pasión brings the cold. Esperanza and Caridad give help. Vigilante trades healing and protection for three coins. The player can always decline. Refusing the first offer, breaking a rock and returning with money is possible.

## Words carried out of the arch

The chapter draws fifteen different physical objects from 21 vocabulary cards. It prefers the current bank, records assisted attempts and uses the usual learned-card selection for the final door. The three objects share one real space. A mistake or request for help reveals the spelling. The first use opens a route. At four gates, lighting a lamp switches the neighboring lamps too. A gate only opens with all three lit. The next word replaces the one being carried. At the last arch the power becomes a reserve for the fight.

| The spoken word | A second use on the road |
| --- | --- |
| pan, la manzana, botella, taza, olla, flor | Restore health and absorb one hit |
| escudo, corona, el anillo | Block a hit and reinforce the shield for the duel |
| espada, martillo, fuego | Break the next foe's armor, stop its ranged trick and strengthen the blow |
| el reloj, rueda | Clear the cold and move faster for 18 seconds |
| la llave, moneda, caja | Open the next hidden wall or gain supplies if none remain |
| la vela, la lámpara, la campana, libro | Expose hidden routes and enemy positions, clear the cold and absorb a hit |

Apolión returns with darkened scales, hotter edges, changed head armor and a closer lunge. The head wound shortens warnings, the hand wound reduces damage and the foot wound slows movement. At half strength the fight turns on the shield in Efesios 6:16 (RVR1960). A missed recall lets him heal. Remembering the promise clears wounds, restores strength and opens the second half of the duel. He retreats after the last blow. The River of Death remains his final battle.

## Five audit passes

1. Checked the preview boundary, portal, physical objects and HUD. Fixed the missing guide, ninth medal, oversized map gem and the unlit lamps that looked lit. The first accelerated landscape pass reached the scripture and its test timer expired while waiting for narration. Later runs allow playback to finish.
2. Walked both mirror layouts in the simulation. Reopened missed words and unfinished lamps. Removed a stale power when moving from a word into a lamp puzzle. Verified the seven unsolved light patterns all have a hint sequence.
3. Explored all side paths, bargains and caches on both layouts. Tested a jump immediately on the spike warning. It landed too soon, so the jump now covers the warning window. A rotating touch browser refused Mundano's deal and collected both treasures behind the first wall.
4. Completed the portrait run with the staff in an accelerated touch browser using keyboard combat. The run included the promise and 15 final locks. After seeing stretched sky above Apolión, remapped the sky near the poles. Added exposed bridge spans and places to stock up, preserving every bend. The theoretical straight path at constant top speed now takes over five minutes even with no encounters.
5. Checked the extended layout and both duels with a deliberate mistake in the promise. The assisted movement simulations took 706 and 790 seconds from the start of the road to the scroll, each with 24 encounters. They used 60 and 20 simulation steps per second respectively. A direct 1,642.55 m displacement at a continuous 5.00 m/s already takes over 328 seconds, before the bends, fighting or lamps. These timings do not predict a specific player's time. The shared frame monitor drops detail under 30 fps. The road reduces its visible radius from 13 rows to 6, smoke billboards from 18 to 6 and sparks from 220 to 21. Physical iPhone 7 play, an actual incoming call, a human speed run and listening with a native speaker remain unverified.

The landscape browser run on the extended route reached the medal with 25 encounters and 15 locks. The packaging check initially rejected the two creature models and the new sky. They now have the same exact reference and byte checks as earlier assets. The speed harness initially reported a false slowdown in three scenarios. Its active workloads now run separately. Simulated frame limits use elapsed time, so a browser already delivering 30 frames a second is no longer halved again. All original sharpness requirements remain. A separate replay of eight 140 ms frames between two fast stretches reproduced an early stored slowdown. The shared monitor now needs a second slow window to confirm a severe stall. A nine-second simulation at six frames per second still reaches its lightest tier. The dungeon's own faster control of particles and drawing distance is unchanged.

All of this work is local to the preview. [Doubting Castle](SECRET-WORLD-LEVEL-10.md) now follows this chapter.
