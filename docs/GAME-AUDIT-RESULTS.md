# Palabra arcade pilot

The merged registry contains 55 unique games in the original integration order. This review covers three games. The other 52 await approval.

Each cell counts passing cases across three consecutive runs of the final build. A uses all ten levels. B runs long words, one- or two-letter words and pictureless words separately at levels 1, 5 and 10. C ignores the calls while continuing arcade actions. D deliberately chooses a wrong option. E uses simulated Start and controller inputs at levels 1, 5 and 10.

| Game | A | B | C | D | E | Required correct answers | Choices | Right answer | Wrong answer and cost |
|---|---|---|---|---|---|---|---|---|---|
| carriles | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16 | 3 gates | The gate opens with twin turquoise bursts and a jump cue. Armor recharges. | Orange gate rupture and impact cue. Lose a life, lose runner armor and run a detour. |
| invasores | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, half per wave | 3 bunkers | A rising cyan burst and pop restore cover, shield and a limited number of drone kills. Both waves must fall. | Red bunker explosion and alarm. Lose a life, the selected cover and the force field. The cannon stays empty. |
| simon | PASS 30/30 | PASS 27/27 | PASS 9/9 | PASS 9/9 | PASS 9/9 | 8–16, including five finale calls | 4 pads | The hidden beat completes with a chord, four colored bursts and an echo shield. Finish the melody and finale. | A discordant note and magenta bursts signal a missed word. Lose a life and the echo shield, then retry. |

Quotas are 8, 8, 10, 10, 12, 12, 14, 14, 16 and 16. Successful streaks increase burst sizes. Engine protections including the first encounter and equipped defenses still apply. Existing sound cues and synthesized notes supply the audio.

## Verification

Run the static build with `ALLOW_MISSING_VOICE=1 bash scripts/build-static.sh`, serve dist-quest on port 8123 and run `node scripts/qa/game-contract.cjs` with Playwright and Chromium installed. QUEST_URL overrides the server address. The script emits one JSON record per case with the actual session.endWin, end state, goal, progress and wrong-answer penalties.

All 171 positive runs ended in wins. All 54 negative runs ended in losses. The 27 controller cases stop after starting the selected scene, playing and earning credit, including firing a charged shot in Invasores. Those cases do not claim a completed level. The harness uses learned words, fixed time steps, scene controls and the engine gamepad poller. It checks the active word stage and verifies a real cost for every scored miss. Blind play can guess a gate by chance. The tests establish the observed outcomes and the scoring requirement, not a guarantee against lucky guesses.

The build succeeded. TypeScript reported no src diagnostics. The broader type check still reports errors in QA scratch files, scripts and server entry points. Physical devices and audio perception remain unverified. See [the missing narrator inventory](MISSING-VOICE.md) for the exact corpus comparison.
