# 22 · La Cueva a la Salida del Valle

## Changes
- Prioritize the 25 target words, add 64 step cues and identify the correct side after a wrong choice.
- Throw the blue item the player picked up instead of a plate. Point back to the launch mark.
- Make the pool respond to contact, show rescue balloons and traffic timing, and remove extra branch sprites that duplicated crawl targets.
- Protect the player from actual falling rocks while wearing the task helmet or carrying the shield. Identify the cause of an unprotected hit.
- Distinguish light and heavy stones. Prevent replacing an in-flight throw, explain wrong weight and insufficient range, and show remaining gates.
- Restrict charge to the ground, identify ceiling hits and show when to jump off the beetle.
- Replace the persistent darkness overlay with a local air meter. Restore air and reset motion on depletion. Explain guardian and fragile floor hits.
- Prevent throwing from beyond the final plate or walking through a closed door. Show plate time and explain expiry. Initialize missing shield and hint balances.

## Verification
Ten profiles reached all 25 words with three shards. Tests exercised eleven rock positions, helmet and shield contact, all pickups, blue cargo identity, stone range, both cave routes, failed plate timing, air depletion and victory at 30, 60 and 120 simulation steps per second. Seed suites, route orders, passage, browser replay, simulated touch, rotation and type checking passed.

Speech was captured separately using Chromium. Human comprehension, native pronunciation assessment and physical iPhone checks remain open.
