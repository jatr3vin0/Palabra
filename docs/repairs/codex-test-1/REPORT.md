STATUS: IN PROGRESS

Starting code commit 60fad2a80935d1f820b0849f568fec8ae6989cd2 on codex-test-1. Final code commit pending.

Total findings and verified repairs are being reconciled against the [original inspection](https://github.com/jatr3vin0/Palabra/blob/60fad2a80935d1f820b0849f568fec8ae6989cd2/docs/TEST-REPORT-1.md). Initial counts include 84 language associations and 270 picture assignments of priority C/D. Zero repairs verified at start.

Outstanding critical problems include wrong-sense learning credit, excluded unpictured words, ambiguous exam items, time-based credit and missing reading evidence.

ARTWORK AND RECORDINGS REQUIRED

See the original pictures.tsv and listening.tsv. Existing art and recordings are being checked for reuse. No new recordings authorized.

ACTION REQUIRED FROM CLAUDE

Hold integration until verification. Check shared production files against other workers before integration.

## 8336bc50 • meaning and availability

Verified using bun scripts/inspect/test-1/associations.ts and bun scripts/inspect/test-1/access.ts. Baselines and exact IDs in the original report's train-conflicts, gloss-conflicts, routes and rotation evidence. High confidence for these cases. No claim of general Spanish parsing.

* High • 45 links in 42 Frases sentences used spelling alone. context.ts, lesson.ts and Meet.tsx now teach distinct identities without inheriting a homograph's picture or progress. All 135 level/case tests passed.
* High • 23 misleading chunks in 19 examples. gloss.ts uses contextual senses and idioms. No flagged pairing recurred. Additional 15 contrast checks passed. Three incorrect bare picture aliases in words.ts now resolve exact spelling first.
* High • 941 IDs excluded by the fresh card filter. lesson.ts uses the unlocked picture/text queue in games, retaining the opening picture stops. All IDs admitted under focus in simon, parejas and deletrea after orders were taught. This proves eligibility, not an elapsed time to learn.
* High • 139 of 322 lines starved when the last 150 crowded out history. store.ts keeps distinct line recency, pack.ts advances only on independent success. 322/322 after 240 packs at levels 1, 5 and 10. No save reset. Previously misdirected historical credits cannot be distinguished from earned ones.

## aedb2911 • evidence of learning

High unless noted. Before cases are in learning.json, followup.json and the Backpack section of the inspection. TZ=UTC bun scripts/inspect/test-1/credit-repair.ts failed on midnight before repair and passed after, including three crossing times, rapid versus spaced recoveries, three returns after absence, first-try, forced, hinted and corrected answers, and legacy credit. bun scripts/sim-srs.ts passed.

* store.ts and srs.ts require a later local date and 12 elapsed hours for new other-day evidence. Existing earned flags stand. Six half-points of lapse recovery now start after a minute and require ten minutes between credits. Medium • ungraded armory visits no longer hide absence.
* Meet.tsx and pack.ts count unresolved seats, skip forced promotions, require a picture for picture recognition, and suppress immediate corrected success. games/exam.ts reports actual option count. Three choices no longer count as four.
* armor.ts still uses identical learned-count thresholds. The old misleading goal metadata is replaced using an existing recording. Armory itself shows a book and count. Mastered count now reflects learned words at box 5+. No changes to owned tiers.
