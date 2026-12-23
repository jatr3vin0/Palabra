# 13 · La Cruz

## Findings and changes
- Prioritize 25 spoken targets and add 61 action cues. Explain wrong choices.
- Reduce live boulder pursuit speed from 4.6 to 3.65 units per second. The delayed-reaction profile previously cycled at the first crate.
- Reward the hidden grotto after the burden falls.
- Distinguish waiting two seconds on the main path from the three-second Action hold in the challenge.
- Require the challenge hold, reset it on release and display progress.
- Explain the wind and rock push. Limit repeated airborne taps that bypassed weight.
- Display the bonus heart before pickup and make its optional status clear.
- Allow collection after missing an earlier light. Remove expired targets from view.
- Return to the central light after timeout without replaying a collectible or granting a duplicate.
- Explain the timeout, guard the hint balance and update the embedded walkthrough for the new timing.

## Verification
Two seed suites, ten simulated profiles, both replay orders, passage, touch, rotation, fallback and type checks passed. Separate tests exercised an interrupted hold, missed light, timeout, recovery and leaving the Cross on the main path. Prop checks included 228 coins, five crates, three chests, three shards, two chains, three ladders, a lift, the bell and the grotto. The Cross was tested as a timed goal.

The visual run captured 202 frames for contact sheet review. Audio was recorded separately in Chromium. This does not establish how every child will interpret the art or how a physical iPhone will mix sounds.
