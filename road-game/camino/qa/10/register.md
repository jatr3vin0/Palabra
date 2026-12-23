# 10 · El Baño del Jardín

## Changes
- Prioritize 25 vocabulary cues over ambient narration and replay them on demand.
- Replace long requests with 60 step prompts, including each candle, each duck and the current door.
- Remove repeated ascent directions and distinguish activating a water jet from climbing.
- Report decoy interactions and give specific feedback.
- Move the May decoy away from the March room ladder.
- Add diving and resurfacing guidance at the dock.
- Surface a swimmer after air runs out, including when a shield absorbs the hit.
- Explain air loss and fish contact. Suppress repeated warnings while protected.
- Show the current direction and guide players back to the droplet.
- Confirm droplet collection. Prevent accidental drops while switching swim form or using Action.
- Distinguish raising the water from swimming to the high gate.
- Display collected rain count and stop showing unavailable drops.
- Remove the harmless fish when the turtle disables the hazard.
- Color the exit signal red and green. Explain the extra lap when crossing on red.
- Handle a missing hint balance on a successful crossing.

## Verification
Separate tests covered low air with and without armor, keeping the droplet, rain collection, a red crossing and recovery, and high and low exit routes. Both flowers are accepted. Prop checks covered four chests, two springs, 218 coins, four ladders, three shards and the dock. Ten scripted profiles finished after guided recovery. Standard and armored seed tests, both replay orders, passage, touch, rotation, pause, browser fallback and TypeScript checks passed.

The graphical playback recorded 195 frames for contact sheet inspection. Separate Spanish recordings test browser output, without a native pronunciation review. No physical iPhone was available. The recording does not verify overlapping real-time audio during play.
