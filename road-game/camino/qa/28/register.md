# 28 · El Pilar de Sal

## Changes
- Prioritize 24 Spanish targets and shorten 59 directions. Stop on missed actions, report wrong choices and let the player correct the approach.
- Keep protection through shield and smash encounters. Indicate healing progress, show which button to hold and distinguish the eastern and western lamps. Mark the central plate and release the crate as it locks.
- Explain fragile ice and thorn collisions. Clear residual sliding speed on impact.
- Allow braking from a distance. Reset position and momentum after early stops and overshoots. Clear stale charge.
- Identify hard mode and its reward. Stop counting repeated fire collisions during invulnerability and prevent an already stunned shell from bouncing the player repeatedly. Signal the extra life.
- Show ascent progress and weak foothold timing. Limit wind drift, hide unnecessary final holds and prevent repeated coins on a collapsed rung. Initialize bonuses.

## Verification
Tested the fragile patch, thorns, early and late stops, charged push, fire, heart, broken hold, recovery, finish and plate release at 30, 60 and 120 steps per second. Both equipment suites, ten profiles, pickups, wrong approach and recovery tests, replay orders, timing, passage, UI and simulated touch passed. The initial mobile assertion assumed a stationary player after release. The revised test checks for no held input and limits drift to the simulated wind speed. Reviewed frame montages plus enlarged samples.

Speech and visual runs were separate. No physical iPhone, independent learner or native speaker assessment was available.
