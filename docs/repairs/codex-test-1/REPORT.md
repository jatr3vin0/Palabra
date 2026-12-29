STATUS: READY FOR CLAUDE

**Worker 1 • codex-test-1**

* Original inspection base `cb5114313fc8811db2dae185b7e0b58c53b890fd`. Starting repair commit `60fad2a80935d1f820b0849f568fec8ae6989cd2`.
* Final code and evidence commit [`29023fe168cbd3e5dd8226de5af5e968b0dc5feb`](https://github.com/jatr3vin0/Palabra/commit/29023fe168cbd3e5dd8226de5af5e968b0dc5feb). Last production change `3400ee4b0bc83a09044f52b5e15697e4897f88cf`. Build `432e982866`.
* **407 tracked findings • 120 verified repairs • 287 open.** Includes 84 language associations addressed, 10 of 270 priority visuals addressed and 2 of 29 distinct recording flags addressed. Two of the visuals are already in the language total. See reconciliation below.
* **Outstanding critical problems** • No confirmed data loss or blocked progression in this scope. Two priority visual errors and seven high-priority audio concerns remain. Children can still see a child seating herself for sentar, see a direct hit for casi or hear missing syllables. Do not certify the asset bank as complete.

## ARTWORK AND RECORDINGS REQUIRED

* [260 open image assignments](https://github.com/jatr3vin0/Palabra/blob/29023fe168cbd3e5dd8226de5af5e968b0dc5feb/docs/test-evidence-1/repairs/artwork.tsv), with atlas IDs, exact locations, numbered sheet references and individual replacement specifications. See [all evidence and open sheets](https://github.com/jatr3vin0/Palabra/tree/29023fe168cbd3e5dd8226de5af5e968b0dc5feb/docs/test-evidence-1/repairs). 1,420 B-grade readings remain advisory.
* [27 open audio checks and two rerouted files](https://github.com/jatr3vin0/Palabra/blob/29023fe168cbd3e5dd8226de5af5e968b0dc5feb/docs/test-evidence-1/repairs/audio.tsv). Address the missing endings of cosecha, capucha and catorce, the arithmetic example, and A1-19, 37 and 50 first. Source recordings were not modified.

## ACTION REQUIRED FROM CLAUDE

Review the two queues and obtain the missing authorized resources. Check the new reading requirement (2/3), elapsed recall threshold (12 hours plus a different date), recovery intervals, and use of English meaning choices on 69 upper-band questions. Reconcile any newer shared-file edits before integration. Verify profile, device and native-language behavior as detailed below. No production branches merged or published.

## Final verification

[Combined checks](https://github.com/jatr3vin0/Palabra/blob/29023fe168cbd3e5dd8226de5af5e968b0dc5feb/docs/test-evidence-1/repairs/verification.txt) • [93 score cases](https://github.com/jatr3vin0/Palabra/blob/29023fe168cbd3e5dd8226de5af5e968b0dc5feb/docs/test-evidence-1/repairs/scores.json) • [15 reloads](https://github.com/jatr3vin0/Palabra/blob/29023fe168cbd3e5dd8226de5af5e968b0dc5feb/docs/test-evidence-1/repairs/session.json) • [focused learning controls](https://github.com/jatr3vin0/Palabra/blob/29023fe168cbd3e5dd8226de5af5e968b0dc5feb/docs/test-evidence-1/repairs/learning.json) • [upright](https://github.com/jatr3vin0/Palabra/blob/29023fe168cbd3e5dd8226de5af5e968b0dc5feb/docs/test-evidence-1/repairs/393final0.jpg) • [sideways](https://github.com/jatr3vin0/Palabra/blob/29023fe168cbd3e5dd8226de5af5e968b0dc5feb/docs/test-evidence-1/repairs/741final0.jpg) • [small phone](https://github.com/jatr3vin0/Palabra/blob/29023fe168cbd3e5dd8226de5af5e968b0dc5feb/docs/test-evidence-1/repairs/360final0.jpg)

All five bands at 393×750, 741×323 and 360×640. Correct, incorrect, exact threshold, below and every category floor matched. A1 47/50 with all reading missed failed as intended. Controls selected by independent answer data and board geometry, with deterministic shuffling for scoring and seeded random order checks separately. No solve() oracle. All 3,938 picture references passed the built loader and all 5,000 identifiers round-tripped. Reviewed changed screens visually. Timing acceleration tests counters, not actual listening. Playback checks were separate. No full technical voice or family-year rerun. The original baseline remains available in [TEST-REPORT-1.md](https://github.com/jatr3vin0/Palabra/blob/29023fe168cbd3e5dd8226de5af5e968b0dc5feb/docs/TEST-REPORT-1.md).

## Reconciliation

I counted a card, a sense use, an exam language target or a recording once within the measures below. A separate cross-cutting defect counts once regardless of affected player count. These are tracked findings, including risks, not 407 independent software bugs. Item-level IDs, severity, evidence, reproduction and confidence are in the [original inspection](https://github.com/jatr3vin0/Palabra/blob/60fad2a80935d1f820b0849f568fec8ae6989cd2/docs/TEST-REPORT-1.md). The status here supersedes the original. "Verified" means the specified behavior or installed cue passed the relevant checks. It does not establish learning in children.

|Measure|Tracked|Verified|Open|Scope|
|---|---:|---:|---:|---|
|Language associations|84|84|0|45 train, 23 gloss, 10 display names, 2 card senses, 4 exam language targets|
|Other C/D assignments|268|8|260|270 total less carro and castaño already included above|
|Recording risks|29|2|27|One row per distinct flagged file. Includes preventive checks, especially the eight gaps|
|Additional findings below|26|26|0|Grouped by behavior|
|Total|407|120|287|No duplicate charge for second mention of an item in the inspection|

The [original picture inventory](https://github.com/jatr3vin0/Palabra/blob/60fad2a80935d1f820b0849f568fec8ae6989cd2/docs/test-evidence-1/pictures.tsv) includes 1,420 grade B advisories. I did not reclassify those as confirmed failures. Grades after composition are not new blind results.

### Additional findings and verification index

Each entry below is resolved for the named condition. Each commit section explains the cause and the tested scope. Secondary fixes to a single behavior share its row. The four hypothetical homographs were preventive probes outside the 84.

|#|Severity and location|What changed and how checked|Commit|
|---:|---|---|---|
|1|High • pictureOf|Exact lookup precedes article stripping. Zero differences for pictured canonical forms|8336bc50|
|2|Medium • gloss.sense|Animal llama, past vino, bank and envelope. 15 contrast probes|8336bc50|
|3|High • lessonFor|All 941 formerly barred forms eligible after opening stops in three games|8336bc50|
|4|High • Frases|All 322 rotate at three levels. Errors, hints and one-option attempts also rotate without word credit|8336bc50, 3400ee4b|
|5|High • store.record|Midnight alone cannot qualify as spaced recall. Three crossings|aedb2911|
|6|High • store.record|Three rapid post-lapse hits no longer recover learned status. Spaced control passes|aedb2911|
|7|Medium • beginPractice|First ungraded armory encounter cannot erase the absence signal. 7, 21 and 42 days|aedb2911|
|8|High • belt and mastery API|Separate earned learning milestones and sustained mastery. Compare learning.json and thresholds|aedb2911|
|9|High • Backpack and games|Only unresolved choices count. Three one-vs-two checks|aedb2911, 26c8be5e|
|10|High • correction|Fresh miss then correct cannot promote immediately. Clean and assisted controls|aedb2911|
|11|Medium • identical labels|Descriptive definitions for 26 text-only cognates. Hide identical printed target on a scored mixed meaning prompt|a6a7a83f|
|12|Medium • p2w|Spoken picture-to-print recognition alone never sets challenge. Four, five and six choices tested|a6a7a83f|
|13|Medium • exam challenge|Use actual choice count instead of blanket hard grade|aedb2911|
|14|Medium • quotes/echo|Immediate transcription can earn exam points but cannot independently graduate the word|997526c3|
|15|Medium • exam sequence|Shuffle within type while retaining instruction sequence and saved order|997526c3|
|16|Medium • interrupted attempt|Resume validated order and counters in each profile's save. Corrupt drafts restart|997526c3|
|17|High • reading validity|A1 reading floor 2/3, including tests at 0, 1, 2 and 3|997526c3|
|18|High • verse context|A1-49 full antecedent, trailing ellipsis for omitted text, one blank A0-31. Both orientations|997526c3|
|19|Medium • score explanation|Numerical minima, failed row and longer display, including perfect results. Exam loading icon uses existing e-exam|997526c3|
|20|High • A1-43|Remove valid alternate past-tense action. Compare oró, ora and orar|997526c3|
|21|High • A1-45/46|Remove second audible key from both. Verify new alternatives and score counters|997526c3|
|22|Medium • A1-3|Remove partial and homophonous options. One complete phrase|997526c3|
|23|High • A2–B2 shortcut|69 meaning questions. All six transcript strategies below 32 expected|997526c3|
|24|Medium • B2-21|Replace stereotype with recorded riverside example. Played by ear|997526c3|
|25|Medium • B2-28/31|Align animal-back sense and disambiguate cliff setting. Played by ear|997526c3|
|26|Medium • yacer|Static sense “to lie, to be situated” distinguishes the position from the action acostarse. Runtime dictionary checked|a6a7a83f|

## 8336bc50 • meaning and availability

Verified using bun scripts/inspect/test-1/associations.ts and bun scripts/inspect/test-1/access.ts. Baselines and exact IDs in the original report's train-conflicts, gloss-conflicts, routes and rotation evidence. High confidence for these cases. No claim of general Spanish parsing.

* High • 45 links in 42 Frases sentences used spelling alone. context.ts, lesson.ts and Meet.tsx now teach distinct identities without inheriting a homograph's picture or progress. All 135 level/case tests passed.
* High • 23 misleading chunks in 19 examples. gloss.ts uses contextual senses and idioms. No flagged pairing recurred. Additional 15 contrast checks passed. Three incorrect bare picture aliases in words.ts now resolve exact spelling first.
* High • 941 IDs excluded by the fresh card filter. lesson.ts uses the unlocked picture/text queue in games, retaining the opening picture stops. All IDs admitted under focus in simon, parejas and deletrea after orders were taught. This proves eligibility, not an elapsed time to learn.
* High • 139 of 322 lines starved when the last 150 crowded out history. store.ts keeps distinct line recency, the original success-only rotation was subsequently corrected in 3400ee4b. 322/322 after 240 packs at levels 1, 5 and 10. No save reset. Previously misdirected historical credits cannot be distinguished from earned ones.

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
* Evidence in the original questions.tsv, scores.json, reading.json and session.json. The first rebuild passed 62 scoring cases and ten touch/reload runs at 393×750 and 741×323, including all thresholds and category failures. Inspected changed screens. Final combined results are linked above. Regenerate reviewed exams.json using python3 scripts/inspect/test-1/exam-data.py after any upstream regeneration and check all item IDs.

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

Follow-up seeds 4913 and 8007 passed both traversal orders for the 5,000 identities, 45 sense links, 23 gloss checks and 211 item structures. These focused passes found no further significant issues. The combined browser run also passed.

## Handoff and remaining uncertainty

The linked queues are part of this report. Each artwork row gives severity, ID, atlas address, original blind reading, exact replacement direction, 192-pixel crop coordinates, and a numbered sheet and slot. Reproduce by locating the ID in the original inventory and in the corresponding sheet, then showing that word in the lesson. The child can infer the competing meaning from a salient object, relation, action or count. A finished illustration that unambiguously conveys the requested distinction is missing. The installed cells I could reuse safely addressed ten assignments. A layout cannot supply a missing action, family relationship or preposition. The other 260 remain open pending appropriate authorized art. Subjective readings are medium confidence. Directly contradictory counts and actions are high confidence.

1. Start with **2894 sentar**. The child is seating herself. Use an adult seating the child. **119 casi** still shows a bullseye. Show a visible near miss. **1636 cisterna** should distinguish a ground-level reservoir from rooftop tinaco. Check regional preference.
2. For each approved replacement, update the specified cell only in its source and in the listed public/pictos WebP. These are zero-based positions on a three-column atlas. Preserve neighbors and alpha. Rebuild with `python3 scripts/inspect/road-fingerprints.py`, inspect the changed checks, review new visual collisions and rebuild the static app. Remove or adjust the corresponding layout if a newly supplied illustration supersedes a composed cue. When replacing one of its source cells, recheck all layouts using that source. Validate the exact artwork upright, sideways and at 58 px before closing it. The download check alone cannot pass a picture.
3. The audio queue specifies original file, exact line, concern and target. Reproduce from public/voice-clips and the original listening.tsv. Seven open high-priority takes affect the standalone endings of cosecha, capucha and catorce, the example for 14 and A1-19/37/50. The other 20 need confirmation, including eight ellipsis pauses, possible onset artifacts and an uncertain trill. Suspected synthesis, trimming or prosody issues can teach missing vowels or obscure the task. High confidence for audible truncation, medium for exact phonetic diagnosis and preventive gap checks. The list counts distinct files. Multiple uses of Genesis 1:1 are one file.
4. No exact clean substitute was established for those 27 playback targets. A sentence containing a word does not automatically provide the required standalone take. Existing approvals did not permit making recordings. With separately approved replacements, use the same cast, exact manifest key, file path and normal voice verification workflow in docs/VOICE.md. Preserve historical quotations. Verify with `bun run voice:check`, invalidate stale immutable asset caches through the release process and listen in the actual app. Do not blindly run a generator or replace the manifest. The two fixed items reuse existing files. The old takes still exist in the library.

### Other observations and boundaries

* The original 1,192 lines with an empty helper chunk out of 2,792 distinct runtime lines are a screen for missing context. Many chunks intentionally have no English. Full example translations are separate. The normal Backpack does not present a sentence example for each word. The 162 later-surface flags do not prove the player was required to know a hidden word. Frases introduces its pack before play. See sentences.tsv and bank.tsv. No wholesale rewriting of recorded examples.
* Open for a native Mexican educator's judgment, outside the confirmed count, are cámara/camarógrafo in nacionalidad, patente/placa, panqué, historical quotations and local pronunciations of prohibir, prohibición and prohibido. Silent h does not establish a unique regional syllable boundary. Automated recomposition is not phonetic validation. Teacher review is also advisable for the new English cues, abstract terms, names and register, alcohol and tobacco references, and suitability of English reading at upper levels.
* The alternate-only pool's dolor punctuation and eight regional forms are inactive source-review items. Do not activate those unused examples without reviewing Spanish and confirming a matching authorized take. The earlier 42 unchanged examples were not automatically declared wrong. Examples differing only in possible English pronouns are not by themselves conflicts. Existing C/D artwork was counted even when the word could be understood with text.
* Preserved all existing credits, exam passes and equipment. No evidence identifies which old homograph successes were genuinely earned. A blanket reset would penalize legitimate answers. No test of an actual child's retention, physical phones, all speakers, every random board, every interruption type, storage exhaustion, or all unplayed clips. Per-profile resume restores answer order, category totals, score and combo, not a replay of elapsed animations or the full list of earlier per-word result tiles. A missing or incompatible draft starts over. Existing save durability constraints still apply.
* No reliable fixed-position or universal color advantage was established. The small brightness comparison is descriptive. Identical spelling can still occur as a natural cognate, especially on illustrated items. The new questions are mixed-format recognition tasks and do not measure production. The response simulator is not evidence of human acquisition. In the final focused guessing control, 9 of 100 four-choice cards ever qualified over 60 sessions and none retained credit at the end. Two-choice runs had zero. Raw room closes under a very large backlog, with a separate daily exception. No permanent stall was demonstrated. Comparisons covered 100, 500, 1,000, 2,500 and 4,999 cards. No annual family or ordinary game-win reruns.
* Proposed Bible updates for Claude only. Separate visual cells and perceptual groups, exact form and meaning IDs, attempt recency and earned evidence, learning and sustained mastery, transcription and independent retrieval. Specify the A1 minimum and give exam drafts a bank version. I did not edit the Bible.

## Integration

No added runtime dependency. Production changes are confined to scripts/link/gloss.txt, src/lib/voice.ts, and the following files under src/quest.

```
Meet.tsx  ahead.ts  armor.ts  clash.ts  context.ts  data/exams.json
data/gloss.json  draw.ts  engine.ts  games/exam.ts  gloss.ts  labels.ts
lesson.ts  pack.ts  paint/jsx-runtime.ts  pictos.ts  pictureLayouts.ts
srs.ts  store.ts  words.ts
```

I checked other worker revisions before editing shared areas. Pay attention to the interaction between Worker 2's games/screen.ts transform and the exam board, and Worker 3's QuestApp.tsx, EngageUI.tsx and Help.tsx with prompt clearing, name display and how a game starts. I did not edit those files. Review any later changes to voice, persistence, assessment generation and the picture loader together. Do not overwrite newer changes. Preserve the reviewed metadata if regenerating the banks. The script exam-data.py reapplies these edits by question index to the original bank layout. Check IDs first if authors have reordered questions.

### Verification commands

Run at the code branch root with the existing frozen dependencies, Bun, Node, Playwright with Chromium at /usr/bin/chromium, Python, Pillow and DejaVu Sans. No production dependency added. In this environment the inspection tools used a local Playwright install. The static build warns about large chunks. No build check was bypassed.

```sh
T=scripts/inspect/test-1
L=$T/local
mkdir -p "$L"
bash scripts/build-static.sh
bash "$T/check-repairs.sh"
python3 "$T/verify-repairs.py"
python3 -m http.server 8211 --bind 127.0.0.1 --directory dist-quest
```

Use a second shell only for tests against that server. Run browsers in sequence.

```sh
T=scripts/inspect/test-1
L=$T/local
CAPTURE=1 node "$T/exam-repair.cjs"
node "$T/resume.cjs"
node "$T/replay-repair.cjs"
CARDS="docena ciento doble duplicar carro biblia castano quinta quinto dar_la_mano paga sentar" node "$T/cards.cjs" after
python3 "$T/follow-visual.py"
QUEST_URL=http://127.0.0.1:8211/ node scripts/inspect/all-pictures.cjs
```

The last repository script defaults to Playwright's bundled Chromium. I used an untracked copy under the inspection local directory selecting /usr/bin/chromium. The repair tests use the installed binary directly. The verification script reconciles the committed evidence. The browser collectors write new captures locally. The original baseline collectors target their historical filenames and should only be run in a dedicated baseline checkout.
