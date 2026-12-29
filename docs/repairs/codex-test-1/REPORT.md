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

## 997526c3 • exam repair

* High • A1 reading lacked a minimum. I set 2/3 for new attempts, preserving 40/50 overall, all other floors and passed bands. High • A1-43/45/46 and medium A1-3 now have only one applicable option. Medium • report cards show earned and required numerical scores for 12 seconds with tap to continue, including perfect scores. High • A1-49 now shows the antecedent. A1-6 marks omitted text. A0-31 uses one gap. Historical quotations remain attributed to RV1909 in the data.
* High/medium • A2-28/29, B1-6, B2-30 use the already recorded examples with correct agreement, Mexican usage and noun sense. Medium • B2-21 and 31 remove a stereotype and a hazardous cliff scenario. B2-28 aligns lomo with the animal's back. A2-24 already includes the profession.
* High • a spelling strategy could pass every upper band. 69 items now offer English meanings with Spanish feedback. Spanish recognition and quoted verse questions retain exam points without granting independent word credit. Medium • in-skill order now varies. Six text-only strategies fall below 32 in each upper band, with expected prefix scores 26.83, 25.67, 25.67. These tasks still require English reading and do not certify productive proficiency. Review this curriculum decision.
* Medium • engine.ts, store.ts and games/exam.ts checkpoint per player and band, restoring totals and the order without replaying rewards. A corrupted or version-mismatched draft starts over. Increment the version for future bank changes. The existing exam badge covers five missing loading icons.
* Evidence in the original questions.tsv, scores.json, reading.json and session.json. First rebuild passed 62 scoring cases and ten touch/reload runs at 393×750 and 741×323, including all thresholds and category failures. Inspected changed screens. Additional follow-up on the final build pending. Regenerate reviewed exams.json using python3 scripts/inspect/test-1/exam-data.py after any upstream regeneration and check all item IDs.

## a6a7a83f • pictures and written cues

Ten C/D assignments addressed on the actual application. [Before and after contact sheets](https://github.com/jatr3vin0/Palabra/tree/a6a7a83f/docs/test-evidence-1/repairs) at 393×750, 741×323 and 360×640. Exact atlas IDs in pictures.tsv. I counted the eggs and dots and rechecked after a visible crop edge was removed. Confidence high for counts, medium for conceptual cues, subject to child validation.

* High • 2136 docena now shows two rows of six eggs. 2680 ciento displays ten rows of ten above the numeral. 1853/1870 quinta/quinto point to the fifth of five children. Medium • 1499/1757 doble/duplicar now compare equal-size units and show one becoming two.
* High • 714 carro now teaches car with the existing red car. The road cart gloss is separate in 25 occurrences. 1533 castaño uses brown hair with contrasts. 3639 dar la mano focuses on clasped hands. 3851 paga uses a calendar and wages. 2894 sentar still needs art.
* pictureLayouts.ts uses existing, validated cells. pictos.ts validates originals and inputs, ahead.ts prefetches dependencies, clash.ts excludes new confusing pairs. No atlas files replaced. Medium • 10 proper names capitalized at display without changing lookup or speech keys. All 26 identical unpictured labels now have descriptive cues. Mixed boards suppress an identical printed target after introduction. Picture-to-print with a spoken cue counts as easy recognition. Tests in visual-guards.ts and credit-repair.ts.
* Remaining 260 C/D require review or art. B is advisory, not a confirmed failure. The reported picture counts are by separate address. The original grouped totals remain in the inspection.

## 26c8be5e • verified audio reuse and follow-up

* High • derecha standalone had no audible final vowel. src/lib/voice.ts chooses the same narrator's existing ¡Derecha! for this cue, including the offline address. Medium • A0-27 had a clipped Toca. The existing Recoge el plato. now asks for the same plate with the same distractors. I heard both replacements and all seven changed upper exam sentences. replay-repair.cjs confirmed both replacement files start and end at widths 393, 741 and 360. Zero new recordings or manifest changes. All 3,938 picture references passed the built fingerprint sweep.
* High • the same elimination risk as Backpack extended to explicitly one-option gameplay. The regression reproduced a right count of one for a forced action before repair. store.ts and engine.ts now skip such success credit. Three activities pass the one-versus-two control. A clock rollback also shifts new spacing timestamps alongside existing due times. Static build 82afe3d338 and quest type check passed.

## 3400ee4b • correction to the earlier rotation entry

In the first repair, only an independent success advanced the line history. Eight consecutive unsuccessful attempts opened on Yo tengo pan eight times. That caused avoidable repetition. History now means recency of an attempt, including an incorrect or assisted one. Word credit is separate. At levels 1, 5 and 10 the three controls (miss, hint, forced) each opened with eight different sentences in eight packs and granted zero word credit. Coverage remains 322/322. The change supersedes the success-only history described under 8336bc50. No changes to saved mastery IDs.

Follow-up seeds 4913 and 8007 passed both traversal orders for the 5,000 identities, 45 sense links, 23 gloss checks and 211 item structures. These focused passes found no further significant issues. The combined browser run is in progress.
