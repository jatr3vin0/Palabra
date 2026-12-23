# 20 · El Valle de la Humillación

## Changes
- Give all 24 spoken targets priority. Add short instructions for 64 steps and guidance during the three arena attacks.
- Stop before missed objectives and allow recovery. Preserve earned protection until the obstacle. Explain fire contact and missed seals.
- Show healing progress and throw the actual blanket using the Action control. Remove the duplicate pursuer and replace the false lava hazard with dashed path markings.
- Keep the boss out of the way until the arena activates. Prevent a successful landing on the timeout frame from also restarting the attack.
- Draw attack warnings after the 3D boss so its head cannot obscure the instructions.
- Make ice drift less dependent on frame rate. Show the attack window over the correct seal and distinguish timeout from pressing too early.
- Prevent shielded hits from also reducing the reward. Cap recovered health and pay once per defeated minion per seal.
- Direct the player to each descending coin and report missed coins. Initialize reward balances safely.
- Extend the recorded replay by two simulation ticks. It previously ended 0.006 distance units before the finish despite earning all 24 words.

## Verification
Tested 64 wrong approaches and recoveries, pickup boundaries, all ten profiles, default and equipped seeds, both replay orders, the six passage mechanics, all three seal timeout boundaries, protected and unprotected hits and repeated minion attempts. Seal tests ran at 30, 60 and 120 simulation steps per second. Type checking, browser replay and simulated touch and rotation passed.

Individual cue recordings were separate from visual replay. Human comprehension, physical iPhone testing and native pronunciation assessment remain open.
