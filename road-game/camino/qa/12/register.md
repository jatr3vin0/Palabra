# 12 · El Camino del Muro de la Salvación

## Changes
- Give the required 24 words priority and use prompts for 63 actions, including combining two fives and two tens.
- Stop before a wrong lane, record the decoy and show the direction to recover.
- Require the pitcher and dirty cloth throws to reach their targets. Preserve an in-flight shot while approaching.
- Accept both Jump and Action for throwing, matching the two control descriptions. Emit a throw sound.
- Explain roller impacts and how to avoid them.
- Disable roller collisions and central lever activation when those objects disappear.
- Remove stale roller labels after redirection. Explain edge and danger door hits.
- Match the rope display to its actual availability. Prevent overlapping rope rewards.
- Remove a noninteractive barrel and its misleading jump prompt.
- Show when the charged jump is ready and explain missed jumps.
- Keep balance recovery in the same section. Signal a tilt failure.
- Prioritize the numbered gate calls and explain which gate was missed.
- Explain a collapse reset and guard the hint balance.

## Verification and limits
All 63 required steps were tested for a wrong approach and recovery. There were 24 decoys. Contact tests checked generated pickup locations at two offsets and a distance. Both throws were held for two seconds without input and then completed through each button. The ten simulated profiles finished after guided recovery. Both seed suites, normal and engaged replays, passage, challenge, browser fallback, touch, orientation and typing passed.

The graphical replay captured 243 frames for contact sheet review, with a full-size spot check on the wagon. The separate recording tests the 24 main Spanish cues. It does not verify the mix of narration and effects on an iPhone. The challenge includes optional routes and timed retries.
