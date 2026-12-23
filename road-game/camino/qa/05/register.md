# Game 5 · La Puerta Estrecha

## Corrections

1. Required words now take priority over optional speech. Replay and unmute use the active target.
2. Added 67 concise action prompts across 25 vocabulary encounters.
3. Wrong lanes now stop before the object with direction feedback. Selecting a decoy records a miss.
4. A missed drum slam can be retried at the drum.
5. Expired protection or a missed sprint requires another attempt instead of silently skipping the reward.
6. The wrong instrument costs one life once, with armor protection and further practice available.
7. The violin challenge no longer permits walking straight across an unresolved melody.
8. The music gate now shows a lock, the corresponding note name and a replay control at the barrier.
9. Incorrect notes affect the perfect bonus and give immediate feedback.
10. The guard previously called directions from remaining health. Directions now match the exposed side.
11. Fixed the instruction to turn right too early after the left encounter.
12. The pack can be released at the actual edge of the gate. Double tapping no longer immediately picks it up again.
13. The timer bonus now looks like a clock and shows the seconds earned.
14. A timeout no longer awards a perfect run.
15. Added specific feedback for armor, damage, plugging the burrow, dropping the pack, the broken bridge and the secret shard.
16. The secret return star remains visible when backtracking to its location.
17. Stopped fading active maze choices, matched decoy scale to target scale and moved decorative hedges out of the honey route.
18. Prevented inputs after victory and guarded the hint reward against an absent balance.

## Checks

The recorded main route and both hedge branches passed, including armored variants. Tested the 116 pickup and hazard positions, 67 word actions, 23 incorrect alternatives, six secret challenges, ten scripted profiles and 25 seeds with and without equipment. Additional tests covered the wrong note, visible barrier, melody replay, bridge recovery and guard behavior. The browser run captured 250 frames and completed all 25 words. The separate audio recording includes all 25 targets. The first audio assertion failed on the capital D in Dios, which was present in the recording. Normalizing both sides of the check fixed the test.

Mobile tests used Chromium touch emulation. The checks do not establish native Safari behavior or human comprehension. The final first-miss life correction was verified by the simulation tests after the browser capture. This is a local build.
