# El Pantano del Desánimo · Chapter 2

## Fifteen gains over the first city

The market in Chapter 1 has a fixed street grid, a permanent roof walk, seven required seals and a wyvern. The marsh should make a familiar place change its rules right under the pilgrim’s feet. Keep free exploration, optional clues, trades, breakables, shared learning and a staff victory. These are acceptance targets, not a list of completed features.

1. Replace the two dry elevations with a flooded ring and a drowned causeway. Prove the bank, island and submerged road each become reachable.
2. Make carried weight affect the ground. One light traveler passes a soft patch, a loaded one sinks and reaches a second route below.
3. Give the same barrel three uses. The empty barrel carries you, a full barrel holds down a plate, and a tether recovers it. Try the wrong order without resetting.
4. Place the spoken words on objects in the world. Hear *vacío* at a barrel and watch it bob before choosing where to send it.
5. Remove one seal menu at each of three game entrances. Read dry reeds, release a barrel through a mill and divert an upstream apple. Check all six orders.
6. Move the mill wheel only when the water reaches it. Follow its rotation to identify the open channel from the far bank.
7. Replace a stationary offer with Flexible’s visible retreat. Returning with the rope should change his response and the route he takes.
8. Give Ayuda two rescues. Take his hand now or work the sluice yourself and use the rope to free the next traveler. Test both with the staff.
9. Give supplies a choice of use. A length of rope can tether a barrel or rescue a traveler. Reclaim it without forfeiting the other outcome.
10. Exceed the city’s 22 mobile creatures and four roles. Use at least 26 mobile encounters and five roles, including a submerged ambusher detectable by its wake.
11. Exceed 32 containers and ten treasure candidates. Place at least 36 containers and twelve potential treasure sites around the changing shoreline. Keep every pickup reachable after draining.
12. Make the optional bell useful without text. A recovered clapper adds a warning before every dive. Give muted players the same early warning through expanding ripples.
13. Turn water against a new serpent boss. Bait it into a sluice and expose its flank on the raised stones. Verify that direct sword mashing fails.
14. Revisit a submerged route after a save. Restore the barrel location, fill, rope, valve, mill, rescue and safe bank as one decision. Check interruption mid-crossing.
15. Carry eight learned or encountered engine words through the scroll and word door. Complete Piedras, Barriles and Serpiente, then Road 2 and return via Road 22. Test quitting, one failed test and a cleared revisit.

## Status

The first work is the mechanical model for water, the barrel and the rope. This section records the earlier isolated model. The marsh now opens at the end of Road 1. The Chapter 1 delivery remains available independently.

### First model check

The registered `sloughTest.ts` checks the eleven actions against the shared vocabulary, pictures and narrator files. It verifies all six discovery orders and traverses all 2,720 distinct reachable puzzle states. From each one a player can still reach all three openings, rescue a traveler and open the causeway. The test repeats each transition after serializing its state. This is a model check. The renderer, player save integration, NPCs, sound, fights, roads and two play audits are still pending.

The focused run with this model passed registry, types, 1,529 adventure checks and three city browser checks. The later [route build](IMMERSIVE-AUDIT.md) connects the walkable marsh to Road 1 and includes a return via Road 22.
