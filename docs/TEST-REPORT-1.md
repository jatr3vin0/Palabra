# Palabra • Worker 1 • educational inspection

Starting revision `cb5114313fc8811db2dae185b7e0b58c53b890fd` on origin/path-link. Report only. Evidence links use [test-evidence-1](test-evidence-1/) and [inspection scripts](../scripts/inspect/test-1/). All exam numbers are one-based positions in `src/quest/data/exams.json`. Findings below concern this revision. The game and Bible are untouched.

## Risks for children

|Priority and ID|Evidence and reproduction|Effect, likely cause, proposed change|Scope and confidence|
|---|---|---|---|
|High • A1-45, A1-46|In the listening section, play “Ellos se levantan temprano” and choose *temprano*. Then on “Dos panes cuestan una moneda” choose *moneda*. Both are audible options. See questions.tsv and games/exam.ts start/choose.|The child who identifies a spoken word correctly can be marked wrong. Only *se levantan* and *cuestan* respectively satisfy string equality. Replace distractors with unheard forms of the same grammatical class and require exactly one match across the entire prompt.|Two confirmed. High.|
|High • A1-43|Complete “Ayer David ___ a Dios” with *gritó*. Only *oró* passes. Both take the same tense and person, and both events are possible.|The learner must infer the writer's story. Use *oré, oraste, oró* if testing person, or provide explicit story context. The key tests one expected word.|One clear case among eight A1 clozes, high.|
|High • A2-28|Hear “Alguno de los pacientes están sufriendo.” Compare with “Some of the patients are suffering.”|Bad agreement in a model sentence. Change *Alguno* to *Algunos*. Likely a source sentence carried into the test.|One exam prompt, high.|
|Medium • B1-06|Hear “Corregid las siguientes oraciones.”|A learner expecting Mexican plural commands hears a Peninsular imperative as the default. Use *Corrijan*. Check imported examples separately from historical biblical quotations.|One exam imperative, high.|
|Medium • A0-31–41 and A1-06/12/19/31/37/49/50|Compare each verse recording script with the blank in captionSplit. The missing word itself is spoken. A0-31 even has two blanks for one tap. A0-37/40/41 reuse Genesis 1:1.|This measures immediate sound matching. The design intentionally reads the verse first, so report this separately from independent recall. Offer a separate later retrieval task. Mark historical spelling (*fué, á, vió*) as quotation and teach modern forms alongside it.|18 verses. High on mechanism, educational risk depends on objective.|

## How to read the evidence

The existing all-pictures check tests downloads and fingerprints. pictures.cjs samples presentation modes. lesson-cards.cjs suppresses art to test textual fallback. blanked.cjs checks the speech guard. check-words checks references and counts. Prior exam-look samples formats and uses a coordinate oracle. The family and guess scripts model responses. None establishes independent comprehension in children. This inspection does not repeat the annual simulation, ordinary game wins or full technical voice verification.

Progress record. Pending checks carry no pass.

## Coverage and learning experiments

Frozen lock install, then `bash scripts/build-static.sh` produced 14,855 files. The included word check returned zero problems. The 5,183 source rows resolve to 5,000 cards, 3,938 picture references and 1,062 without one. See bank.tsv for every ID and its station, spelling, English, syllables, example and triage codes. Surface flags include conjugations, later and unknown words rely on literal spelling, and sameEN includes synonyms. No ID, exact-text, station or bare word clip failures in this screen. Four article alerts (*el guardia, el mapa, las joyas, el dilema*) are all legitimate. Of 5,000 words, 2,870 have a runtime example and 2,130 have none. These screens cannot certify meaning or native acceptability.

|Priority and ID|Evidence and reproduction|Effect, likely cause, proposed change|Scope and confidence|
|---|---|---|---|
|High • routes.tsv, e.g. asalto|Filter all three flags to zero. In lesson.ts lessonFor, freshPool skips unpictured words except orders. Supplying focus still goes through the guard. Frases requires complete short exact-token lines. reach.ts gives even possible train lines the benefit of the doubt.|941 cards lack all three routes screened. Counting them in a station can overstate teachable material. Offer structured meaning-first practice for unpictured words. Include a per-ID introduction test and check every secondary entry point before claiming global impossibility.|941 of 1,062 unpictured. High for these routes, other possible exposure unverified.|
|High • A2/B1/B2 items 1–40|Run shortcut.py on listening scripts. Pick the option with the longest initial string shared with any heard token after removing accents. Expected scores with uniform ties are 40, 40, 39.5 against 32 required. See shortcuts.json for capitalization and length controls.|All three tests rely on one recognition format. A learner can match sound fragments without demonstrating meaning. Add meaning, inference and contextual application tasks. This calculation assumes an accurate transcript and does not model a child's ear.|120 items. High for text strategy.|
|High • first pictured card, learning.json base vs same date/game|Run learning.ts in UTC. Two correct four-choice taps at 23:54 followed by another game at 00:02 suffice for learned. Same game or same date did not. The hint and two-choice controls did not either.|Calendar-day comparison and the 20% early-review allowance turn eight minutes into next-day evidence. Require an elapsed interval for retention and keep the calendar streak separate.|Shared store.record and srs.learned, all cards. High at API level.|
|High • learning.json lapse and three after lapse|Reach box 7 then miss. Three correct four-choice records one second apart reinstate learned at box 6, as three spaced answers also do.|store.record subtracts recovery points regardless of spacing. A correction can be very fresh. Require a later unaided success and cap recovery per session. Pack prevents some repeated hits, so this probe does not prove every game permits the sequence.|All high-box cards subject to the same rule. High for API, medium for exposure.|
|Medium • espada, armory-before vs armory-none|After 21 days, mark a previously unseen sword as seen, then start practice. The old card remains stage 1 and advances on a hit. Without the visit, or with it after practice starts, stage 0 forces a refresher.|Armory.touch updates the latest timestamp used by store.beginPractice for the entire deck. Check last graded retrieval separately. Simply viewing a piece should not suppress help on unrelated words.|All six gear slots can call markSeen. High on paired test.|
|Medium • Frases, rotation.json|At level 10 with every form introduced, request 240 packs, recording built lines. In 1,015 line slots only 183 distinct lines appeared, some nine times. Inspect unseen and history.|The candidate screen is an upper bound of 326. The 150-line history in store.builtLine forgets early lines, so trainPack ties them with never-seen lines. Persist per-line counts or last-use times and test against all individually eligible lines.|143 candidates unseen under this setup. High counts, eligibility of each remainder needs confirmation.|

Learning controls in learning.json include a skipped practice, a correction, one hard overdue word, a miss and overdue backlogs at 100, 500, 1,000, 2,500 and 4,999 synthetic cards. Raw room falls to zero under large backlogs. The daily exception in store.roomNow is separate. Of 100 words guessed daily for 60 probes, nine ever received credit in the four-choice condition and zero retained it at the end. The two-choice control had zero. No actual acquisition is inferred. These are focused API calls without live scheduling. The exam-labelled API probe changes activity before its last answer.

Recorded 500 blind readings and scored both orientations of all five exams

Recorded 1,000 blind readings and corrected the test oracle for single-category score floors

Recorded 1,500 blind readings

Recorded 2,000 blind readings

Recorded 2,500 blind readings

Recorded 3,000 blind readings

Recorded 3,500 blind readings

Locked all 3,938 blind readings before revealing tile identities

Graded 500 pictures at phone scale with replacement directions

Graded 1,000 pictures at phone scale

Graded 1,500 pictures at phone scale

Graded 2,000 pictures at phone scale

Graded 2,500 pictures at phone scale

Graded 3,000 pictures at phone scale

Graded all 3,938 unique picture cells including 269 priority redraw candidates

## Listening by ear

I listened to the existing recordings listed in listening.tsv via in-memory decoding with short silences. 157 listens in the final list cover 154 distinct files, including every category (also unset), unit band A0 through C2, all 39 teaching stations, and all 14 distinct exam verse scripts. Stops 17 and 39 are review only. The sampling favors long and accented forms, stress contrasts, tricky consonants, and unusual test text. I replayed the default narrator where a second voice exists. No recording is included. These are listening judgments, separate from lookup and duration tests.

|Priority and ID|Evidence and reproduction|Effect, likely cause, proposed change|Scope and confidence|
|---|---|---|---|
|High • derecha, cosecha, capucha, catorce|Play public/voice-clips/ plus the exact listening.tsv paths. Compare batches 10, 13–16 with derecha in batch 3 and catorce in the chapter citation. The standalone endings sound like derech, cosech, capuch and cators.|A learner may omit the vowel. Likely synthesis or trimming. Require a voiced final vowel in a native listening check and replace only failed assets after review.|Three of the 24 headwords ending in cha plus the number. High auditory concern. Also check lancha, whose onset sounds like ancha.|
|High • catorce, example, station 11|Batch 4, replay “Dos por siete es catorce.” It sounds like “es torce”. The clean citation in batch 16 makes the omitted syllable especially conspicuous.|Both teaching models of 14 are suspect. Compare with natural full-word timing. Review the rendered file before reuse.|One example of this word. High.|
|High • A1-19, 37, 50|Batches 11, 28, 29. Listen at aquellos días (repeated días), habíase perdido (cuts off around per), habiendo trabajado (sounds like traba). A1-19 takes roughly 45 seconds to reach the missing word.|A child loses parts of the sentence or taps before hearing the cue. Likely long synthetic segments. Validate at phrase boundaries, use shorter excerpts, preserve the source text.|Three prominent dropped/repeated passages among 14 unique exam verse clips. High for 19/37, medium for 50.|
|Medium • héroe, principalmente, rechazar, testamento|Batches 1, 7, 10, 13, 16. Héroe sounds trilled, principalmente has an extra onset and both Él hizo lines have a fused onset. Several quoted verses have a stray sound before the opening word, e.g. A0-35/37, A1-6/31/49/50.|Likely synthesis artifacts. Ask a Mexican educator to compare the tap in héroe, expected liaison in él hizo, and quotation boundaries before any replacements.|Four lexical/example concerns and six example verse starts. Medium, not counted as confirmed omissions.|

Documented stratified listening and targeted recording follow-ups
