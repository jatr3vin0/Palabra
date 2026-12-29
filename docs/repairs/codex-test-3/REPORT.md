# STATUS: IN PROGRESS

- Starting code commit `8e363c0b712347ca1b17f29ab845dd859be82922` on codex-test-3, based on `cb5114313fc8811db2dae185b7e0b58c53b890fd`.
- Final code commit pending.
- Total findings 45 numbered issues. Verified repairs 12. The 40 route notes and shared observations are tracked separately from those IDs.
- Outstanding critical problems include family deletion scope, beginner movement and correction, inaccessible audio-only prompts and misleading results.
- ARTWORK AND RECORDINGS REQUIRED — no confirmed replacement in this investigation. No new speech or art planned.
- ACTION REQUIRED FROM CLAUDE — coordinate production ownership before integration. No merge requested.

[Original report and evidence](https://github.com/jatr3vin0/Palabra/blob/8e363c0b712347ca1b17f29ab845dd859be82922/docs/TEST-REPORT-3.md). First ownership check shows Worker 2 has edits to games/delta.ts, ferry.ts, platformer.ts and screen.ts. I will leave these edits intact on their branch. Other test branches had no production changes at the initial fetch.

## Family and Help · cc73f5ce

Verified on disposable browsers. [Screenshots and measurements](https://github.com/jatr3vin0/Palabra/tree/codex-test-3/docs/test-evidence-3/repairs). Build with `bash scripts/build-static.sh`, serve dist-quest on 8213. Export QUEST_URL=http://127.0.0.1:8213/ and run `node scripts/inspect/test-3/repairs.cjs family` and `node scripts/inspect/test-3/cards.cjs` with WebKit and Chromium installed.

- F1 high, F2 medium · EngageUI.tsx used generic destructive verbs and changed arithmetic before displaying a bare X. Both dialogs name the animal and distinguish preservation of local copies from deleting them. Arithmetic now shows the previous calculation on error. Verified wrong answer, recovery and cancel for both scopes across six layouts (375/667/430/932 WebKit, 360/640 Chromium). No deletion or PIN logic changed. See *-erase, reset and wrong.
- S1 high, S2 medium · QuestApp.tsx oversized icons and WhoPlays.tsx viewport sizing crowded labels. Settings now use a shorter stack, animals measure remaining space after captions. S3 medium · pad text now names games as its scope. All six passed caption bounds before and after toggling. See *-animals and settings.
- H1 medium, H2 high · Help.tsx used internal speed labels and intrinsic nowrap card tracks. Named controls show game-wide speed, report selection and reserve bounded columns with wrapping translations. 55 titles × 2 browsers measured, no collisions in c.json/w.json. Frases sentence overlay temporarily intercepts hits independently. See c-adivina and w-adivina. No dependency added.

## Lesson and roads · a32db917

- B2 high · fast pointer releases cleared movement between ticks. PathGame.tsx now gives a short steering tap 420 ms of travel, clears on slide replacement, pause or blur. Three measured X changes from 0 to −1.49, −1.54 and −1.49 at 375, 667 and 640. See *-step.jpg. This check concerns one step, not autonomous traversal.
- B3 high · Find and recap relied on the speaker. The optional eye in Meet.tsx supplies a picture and bypasses listening credit on that attempt. B4 high · automatic advance after errors could grade a corrective tap as a new mistake. The next prompt now requires tapping the demonstrated item once without credit. B6 medium · filled amount on repeat was hard to see. The bag now gives a numeric count too. B12 high · bare divs and unnamed replay had no focus action. Native buttons, assistive pulses, replay and alternate descriptions added in lesson and road host. Verified with 375, 667 and 640 diagnostic entries through recap, see *-visual, correct, find, step. Physical screen reader testing remains outstanding.
- B1 high · conflicting arrows at a fork. link.ts passes shuffled pictures without correctness to native position buttons in PathGame.tsx. B13 medium · eye badge marks visible help. Further checks pending. B11 high · added remaining attempts and two-star limit in QuestApp.tsx, a separate full-run option on loss and non-colour fire marks. Checked host rules at all 80 fires including new full-run starts and preserved uses in fire-proof.json. Remaining visual verification pending.
- Run `bun scripts/inspect/test-3/rules.cjs` after stress.cjs, `WIDTHS=375,667,640 node scripts/inspect/test-3/repairs.cjs movement` and `SILENT=1 WIDTHS=375,667,640 node scripts/inspect/test-3/repairs.cjs road`. SILENT simulates speech completion without output. The earlier 28-step player timed out before the choice, a 36-poll limit ended at 14/16 and one live-audio WebKit tab crashed. The mixed-deck player now waits up to 140 polls. No generated road changes.
- Worker 1 pushed 997526c3 during exam work, including manual exam completion, per-skill thresholds, report duration, question clearing and draft recovery. To avoid duplicating those changes, E3 is owned by Worker 1. Their Meet.tsx lookup change is independent. Retain both during integration.
