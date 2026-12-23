# 7 · La Sala del Polvo

## Findings and changes
- Give the 24 main words priority over the ambient speech timer. Replay and unmute use the current cue.
- Break 65 path actions into short directions with button guidance.
- Report wrong choices and give specific feedback.
- Give the previously inert jar eight seconds of dust protection.
- Mark the underground shard as locked until drainage.
- Explain missing barrel and sweeping requirements at the exit.
- Replace an unusable pot pickup with a hold instruction for water.
- Explain dust enemy hits and prevent damage when a barrel clears that enemy.
- Reduce the veil that obscured the first room.
- Let a player light the candle while moving on the initial tap.
- Direct players back to the flame after wind extinguishes it.
- Replace the irrelevant crouch label and misleading flame in the escape room with a marked exit.
- Require SAL before the player can finish. Indicate the next letter and its direction.
- Explain smoke timeout, reset vertical movement and remove repeatable partial letter rewards.
- Reduce smoke opacity and guard against an undefined hint count.

## Evidence and limits
The 56 initial contact flags included tests treating pulsing vents, a locked shard and a wash tile like coins. The test now checks active airflow, drainage state and washing at the trough. The jar was an actual missing interaction. Contact checks passed after corrections. A separate test exercises failure and recovery in each room, including attempting the exit without letters. All ten scripted profiles finished with three shards after guided recovery. Standard and armored tests used 25 seeds each. Both replay sequences, passage, touch, rotation, pause, mute, fallback graphics and type checks passed. The opening room precedes the first word, so unmuting there repeats the current room instruction.

The 210 captured frames include the 65 before, contact and feedback triplets and sampled bonus gameplay. Contact sheets show some reward bursts overlapping scenery. Spanish audio was recorded per cue separately from continuous play. The checks use Chromium, without a physical iPhone or a native speaker review.
