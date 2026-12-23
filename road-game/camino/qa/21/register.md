# 21 · El Valle de Sombra de Muerte

## Changes
- Prioritize 25 spoken targets and give each of 65 steps a concise cue. Hold the path for a wrong lane or missing jump, action, healing or grounded entrance.
- Preserve the earned shield through the next hazard. Add a healing meter. Show steam at the collision position and explain the hit.
- Prevent the companion from advancing ahead of a player slowed by mud. Stop alternating mud and lane announcements and explain missed stones and bat hits.
- Synchronize the falling rock with the three-second crossing window. Bound the water penalty for moving too soon and show the safe moment.
- Show hand count and wrong-side guidance. Reset water acceleration after falling, avoid a last-frame rollback on the fourth hand, and prevent repeated rewards for the same grab.
- Correct the water rectangle and initialize hint and shield rewards.
- Update the phone test to check the actual opening challenge and its current audio cue. The previous test assumed walking on the vocabulary road immediately.

## Verification
All ten scripted profiles finished with three shards. Wrong-lane and recovery tests, pickup boundaries, steam, three wave resets, two extended protection waits, early movement, repeat falls and hand order passed. The climb was checked at 30, 60 and 120 simulation steps per second. Both seed suites, both replay orders, passage tests, browser replay, phone-sized touch and rotation, and type checking passed.

The browser run used Chromium. Speech recordings were made separately. Native pronunciation, learner comprehension and physical iPhone behavior remain unverified.
