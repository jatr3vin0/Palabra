# 9 · El Fuego tras el Muro

## Fixes
- Give the 25 Spanish targets priority, repeat them on demand and use directions for each of the 60 action steps.
- Report wrong item choices and explain mistakes.
- Move the wind-room decoy off the ladder. It intercepted the climb command.
- Show a lock where the conveyor shard was invisible.
- Replace the conveyor's movement instruction with a wait cue and an Action cue inside the release zone. Explain early, late and missed releases separately.
- Limit ice pickup to its room and acknowledge the duration.
- Explain rolling barrel impacts and heat resets. Stop heating players after the valve extinguishes the fire.
- Voice the three requested numbers even during the usual speech cooldown.
- Require a grounded jump for a number. Explain incorrect jumps and bound fire enemies.
- Let a strike remove a nearby fire and explain contact damage.
- Give distinct directions for wind, water, arming and escaping.
- Prevent arming the barrel before water opens the path.
- Show an explosion at the barrel and play its sound. Reduce the overlay that obscured the hazard.
- Block passage into the masks until detonation.
- Award escape coins only outside the blast radius. Explain a blast hit and distinguish it from a successful escape.
- Explain being caught by the wall. Initialize the hint reward safely.

## Verification
Contact tests covered 30 active burners, 15 ladders, 240 coins and three shards. Separate tests exercised wrong numbers, 800 ticks over an extinguished valve while jumping over the rolling hazard, both blast outcomes with and without armor, a failed escape, shortcut recovery and three conveyor timings. Ten simulated profiles finished with three shards after guided recovery. Both 25-seed suites, both replay orders, passage, fallback graphics, touch controls, rotation and type checks passed.

The graphical run recorded 197 frames for contact sheet review. The fire scenery is bright and some items remain small. The separate browser audio test captured 25 Spanish cues. These automated checks do not certify native pronunciation, physical iPhone behavior or every possible sequence of inputs.
