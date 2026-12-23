# 11 · El Cuarto del Hombre del Rastrillo

## Findings and fixes
- Prioritize required Spanish words, cue replay and unmute.
- Split instructions across 58 steps, including brick counts, teacher jumps and the blue, red and green sequence.
- Report incorrect choices. Remove conflicting climb guidance.
- Add the missing nearby radio signal, a wait label and an explicit action window. Applied and tested the same timing cue on the clocks in Games 7 and 10.
- Give the two chairs a three-second rake pause. Award three coins from each basket and remove its duplicate drawing.
- Require the axle wash and statue placement before the exit. Explain which is missing.
- Clear stale pause countdowns on room change.
- Replace misleading balance instructions with valve pressure, a release cue and a steam failure explanation.
- Clear mud slowdown on entering the final room.
- Make the slow selector work after choosing fast.
- Show the active hazard for the selected speed and replace the misleading final spike with an exit.
- Display turns, explain an interrupted hold, and guard the hint balance.

## Tests and limits
The suite tested 25 moving rakes at a controlled phase, 233 coins, two chairs, two baskets and two placed shards. The third shard comes from digging. It checked missed prerequisites, overpressure, switching speed back, releasing early, re-engaging and both armor states. Standard and armored seed runs passed. All ten simulated profiles finished, including delayed reactions. Both replay orders, passage, browser fallback, touch, rotation and TypeScript checks passed.

The browser run produced 187 frames for contact sheet review. The separate recording captured 24 Spanish targets. The signal test verifies bell dispatch at the start of a timing window. It does not prove audibility over other sounds on a phone. No physical iPhone or native pronunciation review was available.
