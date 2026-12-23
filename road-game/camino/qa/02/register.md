# Game 2 · El Pantano del Desánimo

## Corrections and regression evidence

1. Required words could be suppressed by the 16-second race commentary limit. All 25 now have priority on the main route and return from the raft.
2. Replay and unmute could substitute a long instruction. They now use the short target cue.
3. Generic prompts such as Recoge failed to identify the item or its purpose. Added 54 action-specific cues.
4. The crocodile was described as a turtle in the beginner guide. Corrected the animal.
5. Throwing too early wasted the bread animation. Early throws give a distance hint.
6. The first throw could expire while moving slowly. The aim persists through the encounter.
7. Missing the ducks or the table could skip the interaction. Players can reposition and retry.
8. Thrown bread overshot close targets visually. Its trajectory follows the remaining distance in the 3D view.
9. The raft could keep the previous feed prompt after feeding. It now changes immediately.
10. Wrong options could produce a silent correction without recording a miss. Each distinct decoy records a miss once.
11. The recovery boundary could snap the player back after passing an object. Lane checks now occur before crossing it.
12. Surface actions could be missed with no retry. They now wait for Jump. The first fix stopped the approach too early and broke replay timing. Corrected and replayed to the finish.
13. Shielded raft collisions could trap the player until immunity expired. Protected players now clear the log or crocodile.
14. The raft retained unbanked coins after a checkpoint loss, permitting repeated collection. Coins roll back to the bank.
15. Flag and rescue counters could accumulate duplicate progress after a death. They are reconstructed from banked objects.
16. The clock effect persisted across a checkpoint reset. Cleared it on defeat.
17. The time bonus used the default crate. It now displays a clock.
18. The crocodile had no bite indicator. Added animated jaws and teeth linked to the collision phase.
19. Several choices were small against the water. Increased the target and alternative illustration scale.
20. Rocks near the shore had no contact response. Jumping earns two coins. Contact explains the missed bonus.
21. Six moving rafts ignored boarding at their actual position. Their reward follows the moving deck.
22. Ink, feeding and planting had weak action feedback. Added dark prints, crumbs and flower growth in the 3D view.

## Verification

- Tested 119 route objects from both sides and off target, plus 38 stage objects and protected and unprotected collisions. Some objects share a location. The tests supply the prerequisite action where needed.
- All 54 steps and 18 alternatives across 25 words passed alignment, error and recovery checks. The ten scripted profiles all finished. Straight and random input were followed by corrective play.
- The six secret trials were completed separately. The main route and shard runs passed across 25 seeds with base and full equipment.
- Chromium replay finished 25/25 in WebGL and the fallback renderer. Captured 162 main-route frames and 35 stage positions. Reviewed contact sheets. Browser speech events and recorded signal were verified separately for 25 Spanish phrases.
- Tested touch input, simultaneous advance and jump, two feed taps, pause and resume, blur, resize, slow frames and audio toggling in Chromium. The feed test positions the raft before the first duck. The complete replay uses recorded control inputs.

These checks do not establish native iPhone behavior, learner comprehension, or uninterrupted speech in every live run. A tester has not independently graded the pronunciation. The local build has not been deployed.
