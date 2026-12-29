# STATUS: IN PROGRESS

- Starting code commit `8e363c0b712347ca1b17f29ab845dd859be82922` on codex-test-3, based on `cb5114313fc8811db2dae185b7e0b58c53b890fd`.
- Final code commit pending.
- Total findings 45 numbered issues. Verified repairs 35. The 40 route notes and shared observations are tracked separately from those IDs.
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

## Held controls and commerce · bd0e7582 and 5b4b0146

- B1 verified · the first change caused the existing continuous-control walker to stall in all four first-road traces. The second commit limits buffering to an actual tap under 160 ms and restores continuous press handling. Repeated `node scripts/inspect/test-3/roads.cjs 1 2` in WebKit. All four now arrive at task 24 using visible controls, including slips. See 01p, 01l, 02p, 02l JSON and choice images in repairs. B2 also rechecked independently. The walker uses a simulated clock and picture memory.
- B8 medium and R1 medium · Armory.tsx used an unbacked title and a fixed stack taller than the board. Bounded the wide stack, marked the preview and cross prerequisite. Verified six pieces including the final hammer at 375 / 667 / 640, see *-belt, locked. R4 medium · previously unnamed dots, empty forge and hammer controls now expose the stage, destination or reason.
- R2 medium · Bakery.tsx used a remote colour pulse. The price control shows the shortfall at the food. All three purchases declined with local indication at zero; *-pan. R3 medium · EngageUI.tsx used the same chest for different rewards with a small feather. Now shows the album’s ink resource and card destination for ink. See 375-reward versus 667-reward (gear). No change to grant amounts. Run `WIDTHS=375,667,640 node scripts/inspect/test-3/repairs.cjs town`. Captions and map tests follow separately.

## Results and retries · 1558f6a9

- B5 high · ResultPage.tsx was interpreting the number of words collected as distance to the next star. The underlying values still feed game accounting. Road losses now display actual response counts. G6 medium · unrelated rival value initially hidden behind its own flag button. B11 verified · the green retry shows two uses and at most two stars. Rewind separately starts a full run. All three layouts rendered zero correct and four errors in *-loss, two fire uses and a working full retry. Run `WIDTHS=375,667,640 node scripts/inspect/test-3/repairs.cjs loss`. The test replaces the diagnostic completion outcome and supplies four misses and a fire, then uses actual settlement and taps the alternate action. No natural-loss claim. G7 medium · review cards already sorted by misses, added a noncolour retry badge. Follow-up pending.

## Exam verdict and feedback · 06d5dc6d

- E1 high · games/exam.ts had a numeric-only condition on every bar. The first row now uses passed(), including every authored floor. E2 medium · engine.ts used the ordinary answer pop-up and bursts over rapidly advanced exam text. Exam choices retain their own colour feedback, sound and marking. Removed redundant effects specifically in exams. Verified in *-a1, a0 and b2 captures. Three devices each got the practice indicator for 46/50 (4/8 in the failed skill) and success for 40/41 and 39/40. `WIDTHS=375,667,640 node scripts/inspect/test-3/repairs.cjs exam`. The previous prompt caption is still present on this isolated branch, superseded by Worker 1’s report transition.
- E3 medium · Worker 1 owns manualEnd, draft restoration, clearing the last question and longer report duration. Their branch introduced this change after my local reproduction. My initial manual-end prototype showed the report in all 10 WebKit runs including perfect scores, but I omitted the overlapping prototype from the commit. E3 is excluded from my fixed count. Claude should keep their report layout and the aggregate predicate `ok = j === 0 ? passed() : n >= need` on the common line and rerun `node scripts/inspect/test-3/papers.cjs` after integration. No exam answer or threshold changes in my branch.

## Map, village and progress · eb1877bf

All twelve fixes below were checked on the local build with the title, navigation and town suites, WebKit 375×560 and 667×300 and Chromium 640×320. Screenshots under docs/test-evidence-3/repairs use 375- and 667- prefixes. The late journey is a diagnostic save. The original report links the corresponding before images.

- B7 medium, M3 medium, fixed. WorldMap and map were advertising a gate and the global suggestion even when a different destination was selected. Only the next station pulses on first exit. A play marker belongs to the selected old stop, with the global recommendation muted. See map, old and beyond.
- B10 low, fixed. PilgrimChoice now has a temporary identity while the portrait sprite loads. Delaying the art 1.5 s and selecting the girl preserved the choice. See loading and loaded.
- M1 and M2 medium, fixed. Station numbers lacked meaning and 88 design units fell short of a 44 px target at landscape scale. QuestApp labels the level and uses 94 units for replay and footer actions. See station.
- B9, P1 and P3 medium, fixed. Repeated level labels and unlabeled counters obscured the difference between a course unit, lives and words. ProgressPanel and MissionsPanel expose unit titles and name topic quantities in words. See units and topic.
- P2 medium, fixed. Same-length captions reused the previous timer and survived subpage changes. Told resets on line identity and dismisses on pointer input. QuestApp remounts the subpage and scopes the armory caption. See units and path.
- V1 medium and V2 low, fixed. village now targets the named object for the initial searches at pantano, puerta, palacio, castillo and montes. The overlay makes room for the key and explicit speaker replay. See castillo and montes.
- V3 medium, fixed. City arrival previously exposed only continuation. QuestApp now offers the recommended game there too. See city and journey-end.
