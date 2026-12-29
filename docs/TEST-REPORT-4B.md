# Palabra · 4B independent investigation

Started 2026-12-29 04:51 UTC. Frozen source for every observation and line reference is `cb5114313fc8811db2dae185b7e0b58c53b890fd` on path-link. No production edits. Linux, disposable Playwright Chromium 161 and WebKit 27.2 touch contexts. No physical phone or Safari. Browser entry verifies the JS response bytes against dist-quest on loopback port 8215. PWA shell 0a48c7ab50. Evidence paths below are relative to [test-evidence-4b](test-evidence-4b/). Scripts run from root in [scripts/inspect/test-4b](../scripts/inspect/test-4b/).

## Findings

### 4B-01 · P1 · FAIL · A single hint can add two independent hits

Chromium, portrait 360×640, synthetic first stop completed, diagnostic game start without a lesson. Open Bandejas level 1, press the light bulb once, then tap the tray with the yellow ring three times as it moves. See [first](test-evidence-4b/hint0.webp), [second](test-evidence-4b/hint1.webp), [third](test-evidence-4b/hint2.webp). The script reads screenshot pixels only for these moves. No audio comprehension. Three attempts and two follow-ups, seeds 411, 581, 612, 733, 817, all 5/5 got three correct. Saved right totals went 68 → 68 → 69 → 70 and stayed 70 after reload. Expected 68 throughout under the assistance rule. Replaying the same taps without assistance at 411 ended at 71. See cue.json. This demonstrates extra evidence on uncharged cards. A pregame retrieval can suppress a later positive through Pack.charged. These counts alone do not prove promotion.

In src/quest/engine.ts:649–650, 696–698, 720 and 796–797, success clears assisted while hintOn survives until another round. games/brain.ts:1933–35 and 2158 move the highlight without starting another round. Shared Session diagnostic reproduced the flag split in 55/55 definitions with a stub scene. That does not mean every game shows a second solution. Inspect especially Conecta (brain.ts:785) and Simón (chimes.ts:189,484). Bind assistance to each revealed answer or remove the highlight when consumed. Verify every illuminated beat against both saved learning and engagement.

### 4B-02 · P2 · FAIL · Repeat daily money on two dates

Use calendar.cjs and matrix.ts. Synthetic player with 0 coins. Reload between 1 June and 4 June UTC, cycling back and forth. Expect one 10-coin payment. The same June 4 pays 10, then 20 total, then 30 total. An immediate same-day refresh stops at 30. June 1 and 3 stop at 10. The module simulation reaches seven days and a chest in two distinct dates. [Repeated gift](test-evidence-4b/repeat.png). engage/daily.ts:69–72 resets lastDay after a rollback exceeding two days. QuestApp.tsx:185 applies the payment. Preserve clock correction for learning but keep a bounded receipt history for gift dates. Test both sides of the two-day boundary and claimed-day revisits.

### 4B-03 · P3 · FAIL · Perfect exam skips the score breakdown

In exam.ts, the real five exam scenes receive authored answer-key input with identity shuffle and 30 Hz simulated updates. With perfect answers each reaches a win with zero report frames, versus 168 ticks including the final delay for each of three one-miss controls per exam. Pass decisions in these cases are correct. engine.ts:721 ends at goal before games/exam.ts:125–135 can enter the report. Set manualEnd on exam construction. Check report visibility before final result for both perfect and imperfect totals. Module evidence only, no physical touch claim. See exams.json.

**4B-01 impact update.** In [hunt-win.json](test-evidence-4b/hunt-win.json), seeds 411, 581 and 733, a diagnostic belt tier 5 supplied four hints. Tap one per three customers and follow only the yellow circles. All 36 touches correct, 3/3 complete wins, each 68 → 76 saved hits, 3 stars, 40 coins, 19 miles and one stop win plus a [first-clear chest](test-evidence-4b/win.png) after reload. The clock from first hint through a fixed 5.5 s settlement wait measured 27.85–30.52 seconds, 83.0 coins/min pooled. This excludes entry, lesson and opening the chest. No spending or gear acquisition demonstrated. The earlier three-hit exits earned zero coins. Ending with diagnostic defeat after three hits paid 6 each, which is allowed. An independent uniform guess among three slots every time has probability (1/3)^12 for a perfect run. Even choosing each tray once in random order gives (1/6)^4. These are reference policies, not estimates for children. Three runs cannot estimate population success rates. An honest spoken-language rate and fastest overall route remain NOT TESTED.

To check the lesson interaction, boards.ts generated actual lesson packs, simulated the pregame practice and sent three same-board successes through the common Session without a scene. With four fresh cards, every sampled level 1 through 10 of each of Bandejas, Conecta and Simón gave increments 0,1,1 with a hint. With 50 previously seen words, 27/30 samples suppressed all three hits, three gave 0,1,0. This isolates an important limit on the damage. Simón starts with only one beat and Conecta can pass different choice counts. Only the Bandejas level 1 rendered cues have been demonstrated here.

### 4B-04 · P1 · FAIL · A wrong answer can promote a word and earn league points

[ladder.ts](../scripts/inspect/test-4b/ladder.ts) builds histories using actual events, one minute apart except the seven-day gap. In every case compare a miss, unassisted success and hinted success from equivalent starts. Expected the miss to leave the visible peak unchanged and add no knowledge reward.

| Starting history | Next event | Miss | Hit | Hint |
| --- | --- | --- | --- | --- |
| Four correct in one game | First use in another | learning → known | known | learning |
| Three correct in A, one in B, wait seven days, another correct in B | First use in C | known → mastered, +10 | mastered, +11 | known |
| Above, then a hit and two misses in C | Next attempt | mastered → golden, +25 | mastered, +1 | mastered |

All 300 negative cases reproduced across the 55 game, 40 path and 5 exam identifiers at the shared director boundary. See ladder.json. This is separate from the SRS box, which can drop on the same action. It is not evidence that every scene can reach each fixture. engage/mastery.ts:27–31,63–69 adds even failed games to the transfer list and can set rescue on the very miss reaching the threshold. engage/director.ts:67–70 pays based on promotion without checking correctness. EngageUI.tsx:186 reads this peak. Keep attempts separate from successful contexts, require a subsequent correct recovery and gate promotion rewards on demonstrated success. Replay all three histories, including wrong answers in exams, and require no positive change on a miss.

### 4B-05 · P2 · FAIL · Leaving after crossing 90 miles loses the chest

Chromium 360×640, same synthetic gear and three seeds as 4B-01. Start with 89 miles in both counters. Answer one highlighted wave of three, wait for the save, tap the visible exit, then reload. [hunt-exit.json](test-evidence-4b/hunt-exit.json) shows 3/3 lifetime 91, current 1, opened 0, no pending reward and hub. Expected one outstanding camp chest. In 3/3 controls ending in a diagnostic defeat after the identical wave, the camp chest was still pending at reopening. Ordinary exits at two lifetime miles had no chest as expected. The initial attempt to prefill storage was overwritten on pagehide and is retained in hunt-win.json as a low-balance control. The corrected fixture initializes the counters on the next document before startup.

engage/rewards.ts:99–105 debits the bar immediately. engage/director.ts:28,55,73,145 holds the award in session memory. QuestApp.tsx:269–274 persists it at settlement only. Exit at line 618 goes directly to the hub. Applies to pre-settlement miles, including regular answers, golden word and set completion. A milestone generated inside settlement has a much shorter exposure. Persist the grant with the debit, give it a receipt ID, and let settlement display existing receipts once. Test exit, death, hard close, restart and two crossings before the result.
