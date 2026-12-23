# 38 · Los Jardines de Beulah

## Changes
- Prioritize all 24 Spanish targets and shorten 62 instructions. Give a direction and retry on missed actions. Explain closed flowers.
- Label the red and green signal states. Show the correct statue and release pushed objects at the plate.
- Prevent unlimited watering rewards, show the sunlight control and clear water before the nectar room.
- Require pollen before the bridge opens. Explain where to wait for the bee and how to correct a backward gear.
- Stop awarding shears for hitting thorns. Show pruning and lantern time, allow 2.2 seconds for the gate and explain how to relight.
- Start the flower challenge on movement. Correct the third-flower miss at full speed at 30 steps per second. Show progress and explain resets. Initialize bonuses.

## Verification
Tested both signal stops and automatic release, repeated watering, alternate sprout, pollination, wrong bridge direction, thorn impact, expired lantern, retry, delayed start and bonus awards at 30, 60 and 120 steps per second. Ten profiles, pickup contacts, wrong approaches with recovery, both equipment suites, passage and both replay orders passed. Checked touch, rotation, UI, TypeScript and replay images.

Audio and visual runs were separate in Chromium. No physical iPhone or independent learner assessment.
