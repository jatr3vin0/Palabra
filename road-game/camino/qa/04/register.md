# Game 4 · El Monte Sinaí

## Corrections

1. Enabled priority speech and replay for all 24 required targets.
2. Added 77 context-specific steps covering jumps, hold, wait, movement, throws, ledges and landings.
3. Wrong actions on decoys now report an error and show the correction.
4. A throw outside the gold stripe now points back to it.
5. Falling rocks on the main climb no longer produce an unrelated vocabulary correction.
6. The first soup pickup now gives feedback and the next instruction teaches the charged jump.
7. The lamp tracks its moving platform and changes appearance after purchase.
8. A paid checkpoint now shows the cost and no longer keeps prompting payment.
9. Spilled soup now explains how to soften landings.
10. Shield absorption now triggers feedback.
11. The collapsing ledge now shows a countdown.
12. Recovery explains falls, rock strikes, broken ledges, empty plates and missed wagons.
13. Restoring a checkpoint clears the previous rock and stale aim state.
14. A charged jump no longer preloads the throw strength.
15. Changed the misleading brake label at gaps to a jump cue.
16. A descent collision now explains the short setback.
17. The status display counts seals, with feedback once per collection.
18. Protected the hint reward against an uninitialized balance and disabled input after victory.

## Checks

All ten scripted profiles finished with three shards. Base and full equipment runs passed across 25 seeds. The 24 words had 77 actions and 15 decoys. Tested on-target and off-target contact with 267 interactive route objects. The moon decoration and dock under the river stone were excluded from pickup counts. All six side trials passed. The ascent tests exercised the chain, lamp, crumble, immunity, failed throw, soup recovery, descent failure, three seals and finish.

Captured 250 WebGL frames including three per action. Both browser renderers reached 24/24. Tested mobile layout changes, touch, slow frames, pause and sound controls in Chromium. The recorded Spanish signal covers 24 separately played phrases. Human pronunciation grading, comprehension and native iPhone behavior remain unverified. This is a local build.
