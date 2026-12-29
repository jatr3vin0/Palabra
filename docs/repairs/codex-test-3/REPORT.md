# STATUS: IN PROGRESS

- Starting code commit `8e363c0b712347ca1b17f29ab845dd859be82922` on codex-test-3, based on `cb5114313fc8811db2dae185b7e0b58c53b890fd`.
- Final code commit pending.
- Total findings 45 numbered issues. Verified repairs 7. The 40 route notes and shared observations are tracked separately from those IDs.
- Outstanding critical problems include family deletion scope, beginner movement and correction, inaccessible audio-only prompts and misleading results.
- ARTWORK AND RECORDINGS REQUIRED — no confirmed replacement in this investigation. No new speech or art planned.
- ACTION REQUIRED FROM CLAUDE — coordinate production ownership before integration. No merge requested.

[Original report and evidence](https://github.com/jatr3vin0/Palabra/blob/8e363c0b712347ca1b17f29ab845dd859be82922/docs/TEST-REPORT-3.md). First ownership check shows Worker 2 has edits to games/delta.ts, ferry.ts, platformer.ts and screen.ts. I will leave these edits intact on their branch. Other test branches had no production changes at the initial fetch.

## Family and Help · cc73f5ce

Verified on disposable browsers. [Screenshots and measurements](https://github.com/jatr3vin0/Palabra/tree/codex-test-3/docs/test-evidence-3/repairs). Build with `bash scripts/build-static.sh`, serve dist-quest on 8213. Export QUEST_URL=http://127.0.0.1:8213/ and run `node scripts/inspect/test-3/repairs.cjs family` and `node scripts/inspect/test-3/cards.cjs` with WebKit and Chromium installed.

- F1 high, F2 medium · EngageUI.tsx used generic destructive verbs and changed arithmetic before displaying a bare X. Both dialogs name the animal and distinguish preservation of local copies from deleting them. Arithmetic now shows the previous calculation on error. Verified wrong answer, recovery and cancel for both scopes across six layouts (375/667/430/932 WebKit, 360/640 Chromium). No deletion or PIN logic changed. See *-erase, reset and wrong.
- S1 high, S2 medium · QuestApp.tsx oversized icons and WhoPlays.tsx viewport sizing crowded labels. Settings now use a shorter stack, animals measure remaining space after captions. S3 medium · pad text now names games as its scope. All six passed caption bounds before and after toggling. See *-animals and settings.
- H1 medium, H2 high · Help.tsx used internal speed labels and intrinsic nowrap card tracks. Named controls show game-wide speed, report selection and reserve bounded columns with wrapping translations. 55 titles × 2 browsers measured, no collisions in c.json/w.json. Frases sentence overlay temporarily intercepts hits independently. See c-adivina and w-adivina. No dependency added.
