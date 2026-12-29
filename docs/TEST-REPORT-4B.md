# Palabra · 4B independent investigation

Started 2026-12-29 04:51 UTC. Frozen source for every observation and line reference is `cb5114313fc8811db2dae185b7e0b58c53b890fd` on path-link. No production edits. Linux, disposable Playwright Chromium 161 and WebKit 27.2 touch contexts. No physical phone or Safari. Browser entry verifies the JS response bytes against dist-quest on loopback port 8215. PWA shell 0a48c7ab50. Evidence paths below are relative to [test-evidence-4b](test-evidence-4b/). Scripts run from root in [scripts/inspect/test-4b](../scripts/inspect/test-4b/).

## Preliminary findings

### 4B-01 · P1 · FAIL · A single hint can add two independent hits

Chromium, portrait 360×640, synthetic first stop completed, diagnostic game start without a lesson. Open Bandejas level 1, press the light bulb once, then tap the tray with the yellow ring three times as it moves. See [first](test-evidence-4b/hint0.webp), [second](test-evidence-4b/hint1.webp), [third](test-evidence-4b/hint2.webp). The script reads screenshot pixels only for these moves. No audio comprehension. Three attempts and two follow-ups, seeds 411, 581, 612, 733, 817, all 5/5 got three correct. Saved right totals went 68 → 68 → 69 → 70 and stayed 70 after reload. Expected 68 throughout under the assistance rule. Replaying the same taps without assistance at 411 ended at 71. See cue.json. This demonstrates extra evidence on uncharged cards. A pregame retrieval can suppress a later positive through Pack.charged. These counts alone do not prove promotion.

In src/quest/engine.ts:649–650, 696–698, 720 and 796–797, success clears assisted while hintOn survives until another round. games/brain.ts:1933–35 and 2158 move the highlight without starting another round. Shared Session diagnostic reproduced the flag split in 55/55 definitions with a stub scene. That does not mean every game shows a second solution. Inspect especially Conecta (brain.ts:785) and Simón (chimes.ts:189,484). Bind assistance to each revealed answer or remove the highlight when consumed. Verify every illuminated beat against both saved learning and engagement.

### 4B-02 · P2 · FAIL · Repeat daily money on two dates

Use calendar.cjs and matrix.ts. Synthetic player with 0 coins. Reload between 1 June and 4 June UTC, cycling back and forth. Expect one 10-coin payment. The same June 4 pays 10, then 20 total, then 30 total. An immediate same-day refresh stops at 30. June 1 and 3 stop at 10. The module simulation reaches seven days and a chest in two distinct dates. [Repeated gift](test-evidence-4b/repeat.png). engage/daily.ts:69–72 resets lastDay after a rollback exceeding two days. QuestApp.tsx:185 applies the payment. Preserve clock correction for learning but keep a bounded receipt history for gift dates. Test both sides of the two-day boundary and claimed-day revisits.

### 4B-03 · P3 · FAIL · Perfect exam skips the score breakdown

In exam.ts, the real five exam scenes receive authored answer-key input with identity shuffle and 30 Hz simulated updates. With perfect answers each reaches a win with zero report frames, versus 168 ticks including the final delay for each of three one-miss controls per exam. Pass decisions in these cases are correct. engine.ts:721 ends at goal before games/exam.ts:125–135 can enter the report. Set manualEnd on exam construction. Check report visibility before final result for both perfect and imperfect totals. Module evidence only, no physical touch claim. See exams.json.

## Coverage in progress

A–H remain open. oracle.cjs accepted 14 valid fixtures and rejected 14 paired invalid ones, covering duplicate chest, underflow by one at zero balance, ownership, one-day learning, stale route, missing and wrong answers, inert control, defeat, interrupted purchase, cold loss, both sides of due time and hints. Comparison validation only. It cannot detect a broken observation source by itself.

