# Game 1 · El Campo del Evangelista

This is an interim QA build. The published campaign remains separate. The list covers changes made during this pass. Actual iPhone speech playback, native Safari gestures and independent human playtesting remain open.

## Bugs and corrections

1. The street ramp at distance 136 had no interaction. It now launches a grounded pilgrim. Both side approaches and avoidance were tested.
2. Jumping over the skylight removed it even in midair. Only a low crossing now activates the slowdown. An impact cue identifies the cause.
3. Holding Acción at the boards did nothing after the initial press expired. The held button now breaks the boards on contact.
4. A chest could open without input exactly at the jump threshold. The contact boundary now includes that height.
5. A rooftop death reset feathers behind the checkpoint. Recovery counts the already collected feathers before the checkpoint.
6. A third feather could become a repeatable source of shields after a retry. The set awards one shield per challenge run.
7. Unbanked rooftop gold could be farmed by failing and replaying. A fall restores the banked amount, with the bomb checkpoint using the amount before the bounce and feather.
8. Spin, cooldown, double-spin, rooftop and steering states could survive a fall. Recovery clears those temporary states.
9. The remaining-crate count included the bomb. It now counts the actual crate objects separately.
10. The red-dye practice shortcut started behind a crate. It now starts at 88, beyond the obstruction. The regular route keeps the crate.
11. The English hint at that crate told players to move straight toward the dye. It now calls for a spin before the tub.
12. The English bomb hint told the player to bounce. It now calls for spinning or steering clear.
13. Releasing Acción on the flagpole switched the pilgrim to vine physics. Releasing holds the pole, pressing again resumes the slide and jump no longer launches an invisible swing.
14. The narration cooldown and competing cues suppressed required words. All 25 target cues now bypass optional narration throttling. The initial controlled run missed 21. The final run requested all 25.
15. Direct rooftop starts could announce the house first. The game now suppresses the street prompt on direct challenge entry.
16. The rooftop return could lose the next word. The return now names the active objective and requests the word again.
17. Replay could omit the target when the action paraphrased it. Tapping the cue or restoring sound now uses the current word and action.
18. The uva cue used a plural target. The two actions now agree with the singular word. The north and fish cues explicitly name their targets.
19. Wrong objects blocked progress without recording the wrong choice. The first contact with each distractor now records a miss before a later correction. Standing still does not repeatedly report it.

## Visual corrections

- Yellow dye now has a labeled tub with yellow liquid matching the red and blue models. The pilgrim carries a yellow swatch to the sign.
- The fog scene now builds mist before the lantern and clears it after activation. The former flat stair strip has rising steps.
- The hill has a grassy slope and an ascending stone path. The lever lowers the wooden bridge.
- The bell has a support, clapper and expanding sound rings. The last gate has a visible lock and sliding doors.
- Mud leaves tracks. The second green tile starts a spinning weather vane. The milk and star powers display a moving aura.
- The dove has moving white wings. Returning the fish makes a splash. The soup and grape juice appear in their vessels. The crown appears on the pilgrim.
- Small targets have a larger minimum drawing size. Word payouts start away from the pilgrim. Internal guide and seed states no longer draw placeholder inventory icons.

## Scope of evidence

- **Object tests.** Left, right and avoidance probes for 127 main-route pickups including 100 coins. Targeted rooftop tests cover obstacles, both gaps, dye and sheet gates, four bomb outcomes, the tunnel, feathers and the cart chase. All six secret-passage challenges have scripted solutions.
- **Spanish.** The browser records written prompts and Spanish synthesis requests. Each of 45 actions has a separate failed alignment and correction test, including 22 explicit distractors. The replay completes all 25 words. Images and prompt text support visual review. Learner comprehension, natural reaction time and actual pronunciation need real-player validation.
- **Profiles.** Ten scripted main-path behaviors cover late reactions, precise play, straight and random starts followed by recovery, deliberate mistakes, exploration, aggressive steering, full equipment, base equipment and interruptions. These are deterministic simulations. The timed pause test is separate.
- **Visual review.** Captures use a 390 × 744 Chromium viewport, recorded inputs and controlled timing. Each word action shows approach, close contact and the result about a quarter of a simulation second later. Rooftop captures sample each location. The pictures show the playfield, with the separate HUD text recorded alongside.
- **Mobile.** Emulated touch, portrait and landscape layouts, steering, simultaneous jump or action, release, pointer cancellation, pause, mute, visibility events and long frame intervals. The test harness intercepts speech. A successful request cannot establish that a physical speaker played the correct clip.
- **End to end.** The recorded route and challenge finish in both orders. Main-route seed checks cover 25 layouts with base and full gear and a separate three-shard route. Tests for missed choices, the ramp, flagpole, feather checkpoint and sound requests remain in the project.

## Follow-up audio run

Chromium used a local Spanish eSpeak NG voice through Speech Dispatcher and PulseAudio. In a separate controlled sweep, each of the 25 target phrases and the bomb warning produced speech start and completion events and a non-silent segment in the recorded output. The timed roof approach from position 39 interrupted an earlier “rebota” cue in favor of the urgent warning. The complete “¡Explota! Gira o esquiva.” warning ended 1.84 seconds before the simulated explosion. This measures browser playback in Linux. Pronunciation quality, phone hardware and Safari remain unverified.
