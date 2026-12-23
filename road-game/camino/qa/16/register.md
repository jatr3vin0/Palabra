# 16 · El Cenador de la Colina

## Changes
- Give 24 Spanish cues priority and show a short direction for each of 74 steps. Explain decoys, off-target plate throws and an expired button.
- Slow the dragon in interactive play, explain capture and restart at the dragon. The old beginner replay jumped from the first crate back across the previous section repeatedly.
- Remove the duplicate lamp beside the actual light target. Give the vine and hay coin rewards, the pine a hint, and the rail a plank reinforcement.
- Make both thorn clusters respond to protective light or warn the player on contact.
- Show the lower route and hide unreachable high coins after dropping. Explain the drop.
- Prevent rain from moving an idle player and stop the vine from inheriting falling velocity.
- Add a visible takeoff strip and a run-up cue. Clear motion on a missed jump and explain how to try again.
- Prevent midair taps from granting the long jump. Make takeoff work at lower frame rates and give the full launch strip enough reach.
- Protect the player briefly when resting, mark the bench as used, and initialize the high-route hint reward.

## Verification
Ten scripted profiles reached 24 words and three shards. Tested both sides and distant contact for props, dragon capture and retry, choice errors, shield, bench reuse, weather, vine exit, failed jump and successful retry at 30, 60 and 120 simulation steps per second. Both seed suites, route orders, six passage mechanics and type checking passed.

The browser replay samples approach, contact and aftermath. Speech playback was recorded separately. Phone dimensions, touch and rotation were simulated in Chromium. The tests cannot certify human understanding, native pronunciation or physical iPhone behavior.
