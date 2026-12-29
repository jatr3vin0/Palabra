# How well does Palabra teach Spanish?

Independent B · 29 December 2026 · [Application 89e9aadae7d0c805518129e42e02b81b56262c6e](https://github.com/jatr3vin0/Palabra/commit/89e9aadae7d0c805518129e42e02b81b56262c6e) · [Methods and reproduction](../scripts/inspect/independent-b/README.md) · [Evidence](independent-b-evidence/)

[Priorities](#2-the-most-important-educational-risks) · [Scheduling](#5-adaptation-spacing-and-delayed-retrieval) · [Arcade fairness](#6-arcade-skill-versus-language-skill) · [Exams](#8-examination-validity) · [Recommendations](#9-five-highest-value-improvements) · [Parent test](#10-a-practical-human-learning-test)

## 1. Executive summary

**Palabra creates many meaningful opportunities to learn and recognize Spanish. It does not consistently establish that a player can remember and use it independently.** Its best early teaching moment is concrete. A child hears *derecha*, moves right with a demonstration, then picks the matching picture, gets another chance and uses the direction on a path. The association can make sense before the child can read. The missing observation is what the child does tomorrow, before the arrow, caption or demonstration gives it away.

Four results change what I would tell families.

* **Location can count as listening.** A player using the last six screen locations answered the next six backpack questions correctly in Chromium. All six carried listening and challenge evidence.
* **A return can count as retention even after the answer was just shown.** With eight days between visits, a model that discarded every association at the door reached 8/8 strong words in six visits in a controlled review. In a more open history the scheduler later reversed most such credit. The album kept it.
* **A correct Spanish decision can turn into a recorded language error.** At level 6 a delayed pinball controller failed with 18 wrong-word charges in six runs. Directly tapping the intended picture worked in all six at another timing that stalled the manual controller. Steering and contact need separate evidence.
* **A badge can be earned in silence.** On a second attempt, remembering only which labels ever turned green scored 39/40 on A2 and 40/40 on both B exams, with the actual pass flags. There was no need to associate a label with a question.

Keep the guided starts, friendly correction, illustrated vocabulary, choice of games, easy return after absence and earned rewards. Fix the predictable queue and the interpretation of evidence first. A parent can reasonably hear “recognized these words in Palabra.” A claim of independent recall, conversational use or an externally verified language level needs another assessment.

No people were tested. The results below establish opportunities, possible shortcuts and consequences in the code. They cannot estimate the fraction of children who use a shortcut, enjoy an activity or retain a word.

## 2. The most important educational risks

|Priority and decision|Who and what is at stake|What the evidence warrants|
|---|---|---|
|1 · Before release|All learners with more than six review cards|The refill order leaks the next location. Remove deterministic answers and recheck unresolved choices. High confidence, confirmed mechanism.|
|2 · Before release for progress claims|Returning children, families reading reports and players loyal to one game|Success after a demonstration, a different game name and a peak badge can all overstate current flexible knowledge. Separate practice from a delayed, unaided check. High confidence in scoring, unknown prevalence.|
|3 · Before issuing proficiency claims|Readers who repeat exams and nonreaders sitting them|Feedback familiarity passes the exact bank. Keep assessment as practice until another form distinguishes it. High confidence for this bank.|
|4 · Before release for ambiguous contacts|Young, slow or imprecise controllers|Some contacts charge the word with no language choice. Preserve the game cost and check the word separately. High confidence in tested scenes, wider scope unknown.|
|5 · Begin measurement before release, tune next|Learners making frequent errors or short visits|There are separate waits for due and never-graded words. A small protected slot helps the worst wait and can grow other queues. Moderate confidence, simulation dependent.|

The most urgent teaching refinement for a **nonreader** is the first sentence train. Its useful *Yo tengo …* frame is worth keeping. The early route needs a way to demonstrate possession, avoid demanding English literacy and distinguish copying the wagons from understanding the message. See sections 7 and 10.

### What earlier work already established

I used the implementation as the authority on the tested build, with [CLAUDE.md](../CLAUDE.md), [the Bible](PALABRA-BIBLE.md) sections 1, 4, 9b, 12, [engine design](DESIGN-LEARNING-ENGINE.md), [family year](FAMILY-YEAR.md) and [final review](FINAL-REVIEW.md) for intent and history. The family scripts reached the end with all five profiles. They recorded 257 and 410 learned words for the youngest two, with 481 and 736 completed games respectively. That establishes route feasibility with those policies. Their timing, answer rates and navigation budgets differ from mine. The old four-bucket `plan()` model and the earlier [first-hour trace](ENGINE-FIRST-HOUR.md) cannot describe today's ordinary packed lessons on their own.

* [Worker 1](TEST-REPORT-1.md) and [repairs](https://github.com/jatr3vin0/Palabra/blob/codex-repair-reports/docs/repairs/codex-test-1/REPORT.md) (blob `4f319a64`) covered the lexical and audio inventory, ambiguous images, available sentences, exam grammar and scoring, point-in-time spacing, easy and forced answers. Repairs include a real interval across midnight, first-choice accounting, shuffling within skills, A1 reading minimum and 69 meaning items across the upper exams.
* [Worker 4B](TEST-REPORT-4B.md) and [repairs](https://github.com/jatr3vin0/Palabra/blob/codex-repair-reports/docs/repairs/codex-test-4b/REPORT.md) (blob `26d5d792`) covered board-long hints, promotion on successful uses, refreshers after absence, exam strangers and album/reward handling. Prior work already noted low-accuracy debt, same-game limits, the peak display, caption and timing sensitivity. I tested how much these mechanisms can change the interpretation of success, including the waiting time of ungraded words.
* I did not repeat the vocabulary, recording or artwork inventories, general navigation, storage, full-route automation or the complete win matrix. The investigation ran in an isolated checkout on port 8218. No production files, rules, recorded assets, shared tests or integration branches changed.

### How teaching and measurement actually connect

All source paths below are relative to [src/quest](../src/quest/) unless otherwise indicated. “Cold” means **the first probe in a pack without first showing that word in that pack**, with at least two effective choices. It can still be solved by recognition, elimination or a cue from a previous pack. “Delayed” adds at least 24 hours since the model's last contact. Independent production requires supplying Spanish before it is heard, shown or offered.

|Step|Live rule and meaning|Source|
|---|---|---|
|Choose|A game or road gets one fixed pack. Prefer needed commands and local words, then the introduction queue and known forms. The usual fresh limit is four in games, five on road 1, six on later roads, with a minimum playable bank exception. Compatible reviews fill remaining slots. New allowance is reduced by struggling words, parked cards, refreshers and late reviews. A one-word daily floor has exceptions.|`lesson.ts` 19–56, 133–197 · `store.ts` 271–320, 372–384 · `srs.ts` 153–171|
|Present|Individual voice, picture or acted command, often both Spanish and English print. The small find quiz starts at two, then three, then the whole fresh deck. Mixed lessons also review the pack on up to six seats. Only newly introduced instruction words appear in “how”.|`Meet.tsx` 29–101, 249–281, 327–379, 405–455, 521–654|
|Vary|The introductory queue favors three pictures per text item, with pictured pool filtering through route index 2. Sentence tokens have a separate path. Packs exclude clashing meanings, images and date pairs. Deals prioritize missed and unasked words, avoid recent repeats where possible and prefer distractors of the same visual kind.|`clash.ts` 1–12, 48–65 · `lesson.ts` 82–120 · `pack.ts` 98–124|
|Introduce reading|An unaided pictured success can set `ear` even in the fresh quiz. Three consecutive misses can clear it. Later stages permit picture-to-written Spanish, normally about 15% on eligible pictured boards. That mode also says the word. Some hosts print the spoken target even earlier. Unpictured cards use English glosses. None of this tests whether a child can read.|`store.ts` 180–193, 235–247, 301–307 · `engine.ts` 646–686 · `games/coach.ts` 227–257|
|Respond|A miss gets an explicit model, replay and another chance. A visual/silent prompt in Meet bypasses that grade. Recap snapshots the first response to an old form. A forced last success earns no scheduler point there. A paid recap or missed form generally blocks a second success in play. Game mistakes can still debit. Fresh practice can unlock print without scheduling a success. The game correction holds the action for at least 1.95 seconds, up to nine while waiting for speech.|`Meet.tsx` 342–379, 541–596 · `pack.ts` 52–97 · `engine.ts` 516–527, 693–759, 820–827|
|Return|Intervals span 1 min, 10 min, 1, 3, 7, 16, 35 and 90 days. Two consecutive hits leave box 0. Promotion allows up to 20% early on a streak. A miss drops two boxes, due in one minute. A qualifying lapse needs six half-points in spaced recovery. Seven days since the last graded activity triggers a new presentation for due or low-box pictures and a four-answer warm-up.|`srs.ts` 35–74 · `store.ts` 146–232|
|Build sentences|The train searches for short recorded lines, usually 3–6 tokens, using available forms and the new-token allowance. Least recently attempted lines move up. Correct construction can credit several uncharged words once each. A failed order does not debit all parts. The ordinary packed introduction bypasses the standalone example-sentence path.|`lesson.ts` 92–122, 189–197 · `Meet.tsx` 281 · `games/train.ts` 108–175, 209 · `pack.ts` 69–81 · `QuestApp.tsx` 729|
|Advance and reward|The first road is open. Three ordinary wins at a stop, including repeats, or 60% of station words in box 1 or above can open the next. The path still has to be passed. Map/album, missions and league appear progressively. Wins, stars, coins, chests, miles and belt progress reward different events. First road clear adds 25 coins, first official pass 50. Assistance can advance a game while suppressing word points.|`loop.ts` 11–23, 49–58 · `store.ts` 386–398 · `QuestApp.tsx` 258–295 · `engage/director.ts` 56–82 · `armor.ts` 46|

### What the numbers support

|Observable|Defensible interpretation|Boundary|
|---|---|---|
|Presented form, or `s`|Had a chance to see or hear it|Attention and meaning remain unknown. The book count next to the band uses at least one graded right answer, even a guess.|
|`ear`, sound → image|Matched a cue to a picture on at least one qualifying task|The exact drawing, a caption, position or recent correction can help. Perception of a novel voice was not isolated.|
|Written match, English meaning, action or contextual choice|Evidence of recognition. A correct action on an unfamiliar instruction is particularly useful.|Reading, scene prediction and motor skill can help or hurt. Translation also requires English access.|
|Station fraction, learned, strong|Three different thresholds. Station progress uses box ≥1. For new saves learned requires box ≥2, no recovery, ≥3 hits, a later date ≥12 h later, another activity ID, challenge success, ≥2.5 weighted points and a margin of three hits or a streak of five. Strong adds box ≥5. Easy hits weigh half. Legacy cards have exceptions.|An activity ID is a weak proxy for a new cue. A high box can include post-demonstration successes. No required spoken production.|
|Album known, mastered, golden|Peaks. Known requires four correct across two games and under 30% misses in recent history. Mastered also uses a prior known peak, three games and a seven-day gap between correct uses. Golden can reflect longer gaps or rescue after mistakes.|A gap since the last correct use can include recent exposure or an earlier gap before qualification. A celebration persists after a lapse.|
|A0–B2 progress and exam seals|Application milestones. Band starts at 0, 300, 1,500, 2,500 and 3,250 learned cards. Exam passes are separate.|Neither the progress meter nor a badge establishes a CEFR level.|

See `store.ts` 352–365, 386–398, 496–510, `srs.ts` 142–150, `engage/mastery.ts` 21–36, 56–76, `engage/config.ts` 31, `ProgressPanel.tsx` 36–75 and `QuestApp.tsx` 805, 997–998. Keep the collection peak. A current prompt such as “Ready to practice again” alongside it would help families interpret a lapse.

## 3. False learning credit and misleading progress

### B1 · A location history can pass a listening check

**Confirmed scoring vulnerability.** In a review of 12 old illustrated words, I tapped the first slot for six questions. On a miss I recorded where the visible hand pointed. On a hit I recorded my tap. The next six choices simply repeated those locations.

|Questions|Visible strategy|Right on first attempt|Language evidence|
|---|---|---|---|
|1–6|Always top left|1/6|Five corrections and one hit|
|7–12|Repeat seats 3, 4, 5, 2, 6, 1 in that order, counting from one|6/6|All six logged six choices, `challenge` and `ear`|

[Run data](independent-b-evidence/seats.json) use zero-based indices. [Screen at the seventh prompt](independent-b-evidence/seats.jpg). The strategy reads no word, art ID, answer key or audio. The fixture selected a review-only 12-picture pack in *Parejas*. The frequency of such packs in ordinary play remains unknown.

**Why.** `Meet.tsx` 524–525 shuffles the line and first six seats. At 565–576 the first unseen queued item takes the solved location. At step seven the first refill is next. The slot from six prompts ago predicts each subsequent first-pass answer. Requeued misses can also leave all six nominally unresolved. The fix for the forced last seat still matters. It cannot detect this history.

**Independent check.** A different model remembered arriving pictures in order and guessed uniformly for its first six decisions. In 200 seeded packs per size, the policy got **400/400**, **1,200/1,200** and **2,000/2,000** later first responses right at sizes 8, 12 and 16. In an isolated alternative, I sampled the next unasked prompt from those on screen, keeping other pictures still and retries behind the first pass. Hits fell to **76/400**, **245/1,200** and **388/2,000**. This is roughly one in five. Effective choice counts vary. It does not prove every shortcut disappeared. [Queue results](independent-b-evidence/recall.json)

A stronger consequence appeared when a blind slot player repeated 60 daily 12-card reviews across three activity names. Its five end counts were **1, 4, 2, 3 and 1 learned**, zero strong. The player guessed the first six seats randomly, copied the correction locations six steps later and took help for remaining retries. This combines guessing with a reliable cue. It establishes a route to some false credit, with substantial protection higher up the ladder. [Backpack histories](independent-b-evidence/transfer.json)

**Fix and test.** Randomize the eligible prompt, preserve stable pictures and identity-based corrections. Recheck mixed fresh/old decks, final forced choices, all-missed queues and retries with eight through eighteen cards. Compare with a control guessing among genuinely unresolved seats. No wrong answer should remove a required item or make it unavailable. Especially relevant to observant children who can follow hands before understanding words.

### B2 · What six kinds of learner can earn

I started with one ungraded demonstration of eight pictures (*derecha, izquierda, salta, abre, casa, pan, rojo, la manzana*), then used the same bank for one review and game a day for 30 days, with five seeds per policy. I rotated *Aviones, Escuadrón, Vuelo, Misiles*. I used their ordinary goals and the real Session, Pack, reward counters, store, engagement and stop rules, with a simulated three-choice scene and hazards removed. The host's printed call is modeled explicitly. This isolates knowledge while holding access and dexterity constant. It is a deliberately narrow repeat environment.

Answers derive from separate audio, glyph and illustration tokens in shuffled positions. Only the scorer has the answer position, except during guided steps when the interface reveals the answer. Learning policies see the visible confirmation or correction only after choosing. Unknowns guess uniformly. After 14 review attempts an idealized helper completes remaining choices without a review grade. Percentages pool attempts, including retries. Other numbers are means per history except road access. [Policies](../scripts/inspect/independent-b/players.mjs) · [75 histories](independent-b-evidence/players.json)

|Policy and available knowledge|Review %|Play %|Wins /30|Stars / coins earned|Book / learned / strong|Album ≥ mastered|Road opens /5|
|---|---:|---:|---:|---:|---:|---:|---:|
|A · Random, no vocabulary|17.3|34.4|1|1.4 / 69|8 / 0 / 0|0|0|
|B · Only the three last confirmed pictures, prefer a familiar one|4.1|48.7|1|1.6 / 109|7.4 / 0 / 0|0|0|
|C · Familiar exact call → original icon, no print|100|95.0|30|80 / 420|8 / 6.4 / 5|1.4|5|
|C+ · C plus exact glyph shapes paired during demonstration|100|100|30|90 / 450|8 / 8 / 8|0|5|
|D · Reads Spanish and matches print and pictures, ignores audio|16.9|100|30|90 / 450|8 / 0 / 0|3.4|5|
|E · Simulated full word–meaning mappings across cues|100|100|30|90 / 450|8 / 8 / 8|0|5|
|F · Remembers a call only with the same host, phase and visible option set|43.8|46.8|3|4.2 / 105|8 / 0 / 0|0|3|
|Within-visit memory only · clears all sound associations between visits|52.0|100|30|90 / 450|8 / 0 / 0|3.2|5|

* **Protection works.** In ordinary play, fixed slot and previous location for this sound scored 33.0% and 31.6%. Neither won a game. A and B accumulated book entries with no learned words at the end. Familiar pictures hurt during review because recently solved pictures are often poor bets. The scheduler separated D from E. Daily perfect E never had a seven-day gap for a peak of four.
* **But a perfect performance is ambiguous.** C+ and E are indistinguishable here. Exact audiovisual association is useful beginner learning. Only E is assumed able to generalize. Within-visit memory saw each association in the backpack before play and won just as often. D could use printed prompts (`games/coach.ts` 227–257). F reached the gate in three seeds, on visits 19, 25 and 29. All these histories stayed in A0, with no exam passed. The gate is for the next road at route index 1. I did not award passage through that road.
* **The measure cuts both ways.** E playing only *Aviones* won 30/30 with 450 coins and **zero learned**. Conversely a perfect picture recognizer completing only the same six-seat backpack, with no game answers at all, got **12/12 learned by visit 5 and 12/12 strong by visit 15** when the upcoming names rotated through *Parejas, Conecta, Burbujas*. Holding the name fixed earned none in 60 visits. The latter experiment uses the planner's review-only mode. `beginPractice` sets the upcoming activity before `Pack.practice` calls `record`. A new context should require an observed change in the task, cue or use. Keep progress for a favorite game by varying a later check inside it.
* **Assistance has two boundaries.** In the [apple trace](independent-b-evidence/credit.json), a correct play after a missed recap retained one error and no right. Opening the eye in recap left that grade empty, but the following unhinted game choice earned a right and `ear`. Also using the in-game light awarded zero word credit. All four correct game conditions gave one game step and 12 points. The eye-only plus random-play policy won 0.8 games on average and ended with zero learned. Keep the help. Carry the fact that a model answer was shown into the evidence for the next probe.

High confidence in code paths and conditional comparisons. The policies are capability bounds. They do not model a child's exact memory span or actual prevalence of cue use.

## 4. Does knowledge transfer?

### B3 · A varied screen can carry one familiar cue

I previously presented 39 distinct target forms at a fully accessible route and held new intake closed. The sample combines objects and food, abstract *libertad, capacidad, verdad, la esperanza*, commands, size and color, directions, numbers, opposites, *pero/perro, caro/carro*, polysemy, *deber/el deber, pueblo/el pueblo*, *tengo/tiene, soy/está* and *cae*. It includes 31 illustrated and eight unillustrated forms. [Per-word observations](independent-b-evidence/transfer.json) include exact foils, positions, hosts, lines, review counts and card outcomes.

Over 120 daily, perfect-answer packs, **all 39 became strong**. Each appeared in three or four hosts, four to six screen positions and 11–59 distinct unordered foil groups. There were 960 backpack questions, 840 with at least two effective choices, then 960 game decisions. Of those, 758 asked for pictures, 136 for English meanings, 66 for written Spanish with a spoken cue. Only 15 targets ever received that last mode. Each pictured target reused one illustration. None of these 1,920 decisions required generating Spanish before alternatives appeared.

|Target|Games and context|What remains open|
|---|---|---|
|*la manzana*|Eight game calls across four hosts, all to the same picture. Eight recaps, five eligible. Thirteen foil sets and six positions. Box 7.|An existing example places the apple on a table. This sequence never required choosing a real apple, naming it, or using that sentence.|
|*casa*|89 game calls, nine picture-to-print, 58 foil sets, plus keys in three A0 tasks.|Many contexts on screen can still reuse the house. Its frequency contrasts with eight game calls for *ola*.|
|*tengo* and *capacidad*|Eight and 80 game calls respectively, all to English meanings. *Tengo* also fits two starter lines.|A child might learn to find “I have” visually. Understanding possession and choosing *tiene* for another person need separate checks.|
|*cae*|88 game calls, including six to print. Its shared card with *caer* became learned while `introduced(caer)` remained false.|A useful family grouping is weak evidence for an unencountered infinitive. Do not report every related form as learned.|

**Separate opportunity probes.** With the same panel as prior knowledge, planned questions for roads 1, 2, 3, 11, 23, 33 and 40 touched 20/39 spellings. I compared plans at a fixed state and did not play those seven paths to completion. Eight spellings occur as exact exam keys, 26 have a linked example. Six train selections with this restricted inventory returned just *Yo tengo pan* and *Yo tengo agua*, touching four forms. Adding the other starter tokens introduced more frames, including *Dios es amor* with and without terminal punctuation. Normalize punctuation when counting genuinely different lines. Availability of a linked example, incidental appearance inside a longer prompt and an assessed use are different observations. This panel cannot estimate the total curriculum's coverage.

**A check on my own transfer measure.** I tested three related pairs that resolve to different picture addresses. [See the actual cells](independent-b-evidence/cues.jpg). The girl opening the door, the jump over water and the fountain are visually almost identical across rows. Rotating positions, a byte-exact matching policy would fall to an expected 3/9 when the second row replaced the first. A nearest 8×8 color thumbnail still got **9/9**, the same as a concept-aware model. Paired color differences averaged roughly 1–2 intensity units by root mean square, versus at least 87 for other choices. [Measurements](independent-b-evidence/cues.json). These related forms have separate cards. An individual target normally keeps its own drawing. For a genuine change of cue, try the existing demonstrated action, a path instruction, or a household object. Check comprehension on a later day. No new art is needed.

**An opposite risk for good listeners.** A six-picture controlled pack allowed *hola/ola* and *casa/caza* together. For *casa* there were six eligible cards and for *hola* three, with the competing picture still plausible. In Mexican Spanish *hola* and *ola* are homophones, as are *casa* and *caza* under seseo. An isolated call cannot specify the intended sense. Distinct recordings can provide incidental clues. *Doce/docena* was correctly excluded. No such collision appeared in the 120-pack history, so prevalence remains uncertain. Use a short curated homophone exclusion on isolated audio boards, keeping real minimal contrasts such as *caro/carro*. Test both target directions with and without sentence context. See `clash.ts`, `paths/link.ts` 142–162 and `games/train.ts` 137–146 for related protection. This is a confirmed eligible ambiguity, with low confidence about frequency.

**A smaller position effect on paths.** Graded binary positions draw three left and three right without replacement (`paths/link.ts` 254–291, 325–351). A fixed side earns three per full block. Exhaustively enumerating the 20 possible orders, choosing the less-used side after observing feedback earns **4.1/6** on average, **3.6/6** one draw out of phase. This assumes the child can identify the block and see every prior correct side. Separate practice draws, three lanes and interleaved events can disrupt it. Treat it as an upper-bound illustration for that policy. Keep balanced exposure, check sequence predictability on future route traces, and avoid inferring that an entire path is guessable. [Calculation](../scripts/inspect/independent-b/verify.py)

## 5. Adaptation, spacing and delayed retrieval

### B4 · Reteaching before a test can resemble long-term memory

**Confirmed interpretation problem for a returning learner.** Preserve the kindness of the refresher. The educational question is whether one can tell a remembered answer from a recently demonstrated one.

I started with eight familiar pictures. After each visit I discarded all associations. The next visit's policy could only match sounds and pictures actually shown again. It stopped at the first pack that would need any previous knowledge. This deliberately constrained review-only test rotated host IDs and held the game to listening → picture. No hints were requested. [Trace](independent-b-evidence/credit.json)

|Gap between starts|Completed visits entirely from that day's demonstrations|Result|
|---|---:|---|
|6 days|1|Visit 2 required an unrefreshed answer, so the model stopped.|
|8 or 15 days|6 each|6/8 learned at visit 3, 8/8 at visit 4, 8/8 album mastered or higher at visit 5 and **8/8 strong at visit 6**.|
|100 days, boundary stress case|9 of 9 tested|All eight still strong at the end.|

`store.ts` 146–182, 211–232 changes waiting to shown through presentation, then accepts a grade. `Pack.practice` uses the exercise's apparent choice count. The later clean game use feeds the album. Time since a prior success includes the interval before the demonstration. **Zero answers needed information retained from an earlier visit.** A simple evidence filter requiring one successful delayed probe before that day's presentation would qualify zero of these eight for a retention claim.

**Challenge to that result.** I also ran the normal planner for 18 visits with new intake allowed, three seeds, one game per visit at route index 1. A within-visit learner cached demonstrated or corrected associations. The control retained them between visits. [Results](independent-b-evidence/recall.json)

|Spacing|Within-visit learner, cold correct / probes|Game hits|Learned at end, pooled|Album ≥ mastered, pooled|Persistent control learned at end|
|---|---:|---:|---:|---:|---:|
|Daily|63/346|432/432|0|1|81|
|Six days|63/346|432/432|0|6|67|
|Seven days between starts|63/346|432/432|0|6|67|
|Eight days|19/65|432/434|0|12|12|
|Fifteen days|15/67|432/432|0|12|12|

At eight days the temporary-memory policy succeeded on all **113** counted refresh probes. By visit five it had eight learned cards across the three histories with no successful cold review of those cards. Later cold failures removed the current credit. The peak persisted. Seven calendar days between starts falls just short of seven days since the last graded answer. With longer absences the four-answer warm-up restarts on every visit and even the perfect histories were confined to four IDs each. This is a one-pack-per-visit edge case. A second pack can allow new words.

**Action.** Keep the refresher as supported practice, mark its origin through the game, then offer an optional no-loss choice before the next demonstration or on a subsequent visit. Reward effort immediately. Count retention only when the player had to bring something back from memory. Check that a persistent control can still qualify, including weekly-only users. Do not just block every returned player from progress.

### B5 · The mean wait hides two queues

**Design of the controlled comparison.** I reused the live planner, store, deals, grading, correction and outcome machinery. I isolated vocabulary scheduling by opening the full pool, with a pictured early-stop comparison. Four ordinary game hosts rotate. No navigation, real body movements or full family-year rerun. Most profiles start empty. The returner starts with 320 mature cards, takes 61 days off after day 45 and returns on day 107. The teenager has three extended interruptions.

On an attended day, visits offer 1, 2, 3, 4, 4, 2 and 3 packs respectively in the table order below. I sampled attendance and responses separately. A chance of retrieval decays as `2^(-days / half-life)`, reduced by a profile's slip tendency and print access where needed. Otherwise the answer is a uniform visible choice. Initial half-lives range from 0.75 to 5 days for new words. A stable random harder subset has shorter memory. A spaced first response can change strength once per pack. Immediate practice refreshes the trace. These are assumptions, with no fit to Palabra learners. The resulting 7.6–43 hours across baseline and early-route budgets are modeled active time. All profiles and equations are in [schedule.mjs](../scripts/inspect/independent-b/schedule.mjs).

[Baseline histories](independent-b-evidence/schedule.tsv). Each cell is **newly introduced IDs / current learned / currently due**. Learned includes any surviving starting inventory. “Due” excludes never-graded cards with no scheduled date.

|Profile|Day 7|Day 30|Day 90|Day 365|Visits / packs|
|---|---|---|---|---|---:|
|Five, nonreader|7 / 0 / 6|17 / 2 / 15|35 / 4 / 21|120 / 8 / 44|217 / 217|
|Six, frequent guesses|9 / 1 / 6|26 / 5 / 18|66 / 5 / 43|264 / 7 / 102|267 / 534|
|Eight, successful beginner|23 / 16 / 4|72 / 61 / 12|169 / 137 / 63|501 / 381 / 67|316 / 948|
|Teen, irregular|28 / 20 / 3|45 / 33 / 44|107 / 92 / 91|462 / 389 / 127|177 / 708|
|Adult, regular|35 / 25 / 3|138 / 113 / 36|352 / 310 / 64|1,095 / 895 / 183|365 / 1,460|
|Struggling|11 / 1 / 4|29 / 1 / 26|68 / 2 / 53|269 / 4 / 176|267 / 534|
|Advanced returner|36 / 337 / 71|60 / 320 / 147|72 / 307 / 265|385 / 500 / 146|264 / 792|

|Annual profile|Cold / ≥24 h probes|Mean gap in days|Asks per word, mean / max|Mean hosts / cue kinds|>7 / >30 days late|Worst days late|Never graded|
|---|---:|---:|---:|---:|---:|---:|---:|
|Five|1,605 / 853|4.00|79 / 1,423|1.86 / 1.05|36 / 31|352|67|
|Six|3,981 / 1,281|1.86|58 / 1,424|1.64 / 1.03|88 / 79|349|154|
|Eight|6,716 / 3,714|11.96|34 / 131|3.93 / 1.35|32 / 2|35|0|
|Teen|4,627 / 2,893|10.04|27 / 80|3.81 / 1.31|94 / 0|22|0|
|Adult|9,759 / 6,316|16.83|23 / 65|3.76 / 1.34|87 / 0|26|0|
|Struggling|3,986 / 1,180|1.78|45 / 1,110|1.46 / 1.03|160 / 148|349|84|
|Returner|5,455 / 3,520|23.58|20 / 65|3.44 / 1.30|89 / 16|34|0|

Mean gap is time since last modeled contact for **returned cold items**. It excludes those still waiting. Asks include introductory questions, corrections that require a response and game turns. Cue kinds group picture, spelling and English meaning. Host and foil variety overstate conceptual variety. These are opportunities for selected responses. Open spoken retrieval opportunities in these scripts were zero.

* **Adaptation has benefits.** In the eight-year profile, 155/501 IDs were harder by construction. They received 5,940/17,146 asks (35%) and 113 became learned. Easier cards got 11,206 asks and 268/346 became learned. In the struggling profile the harder 88/269 took 6,464/12,115 asks (53%) and only one became learned. Individual item difficulty was assigned, so this is not a verdict on particular Spanish words.
* **Two kinds of wait.** In the six-year history *eres* received 1,424 asks. Meanwhile 141 of 154 ungraded cards were at least 30 days old, the oldest 338 days. None of the 154 received a subsequent cold probe. Of those 154, 93 were never asked in play during their initial pack and 39 lacked a clean first answer in the introduction. Flags can overlap. The five-year history had 82/120 words with no ≥24-hour probe and a maximum stretch of 19 attended visits without new content. *Soy* had 1,423 asks. These extremes include repeated guesses on English-only cards.
* **Mechanism.** First fresh checks usually do not start a graded schedule. If a game ends early, or a missed word's immediate success is suppressed, a presented word can remain at zero right and wrong. It can still return. But `mostUrgent` places refreshers and last failures above ordinary due cards. Relative lateness in `priority` saturates at three gaps. There is no hard wait limit. The floor for new content and a narrow pack can compete with old obligations. See `lesson.ts` 51–54, 145–189, `pack.ts` 52–67, 90–124 and `srs.ts` 69–77, 153–171. The data show long waits, without establishing permanent starvation.
* **Recovery is possible.** The returner had 288 due on day 106, 273 after day 107, then 115 by day 120. Sixteen still counted as strong despite being over a month late at year end. A due date is a scheduling signal. It does not by itself establish forgetting.

### Two targeted follow-up passes

**Pass 1 · Change the assumptions.** [Memory scales and second seed](independent-b-evidence/sensitivity.tsv) · [Early route and guided repeats](independent-b-evidence/variants.tsv). Multiplying initial memory by 0.6 or 1.6 produced 357–424 learned in the eight-year case and 826–900 in the adult case. The worst overdue wait stayed 316–350 days for five and 344–354 for six. The second seed put them at 301 and 350 days. With the early pictured pool, the nonreader had **zero ungraded**, a much smaller 171 maximum asks, yet a 313-day worst overdue wait. Taking help promptly on repeated lesson questions cut five's 9,510 asks to 4,705, with 113 ungraded. The very high repetition depends heavily on literacy and willingness to seek help. Under a stricter rule withholding memory gains for lucky guesses, eight fell from 381 to 363 learned and adult from 895 to 872.

**Pass 2 · Test one protected review slot and count its costs.** The first prototype substituted the oldest scheduled card over seven days late when compatible, leaving pack size and refreshers alone. The second included ungraded cards using introduction date, waited 30 days and also checked calendar conflicts. No extra turns were added. The detailed run reproduced every original baseline column for the five repeated profiles. [Follow-up](independent-b-evidence/follow.tsv)

|Profile|Worst late days, base → 7-day slot → 30-day inclusive slot|Ungraded, same order|Introductions, base → inclusive|Due, base → inclusive|
|---|---|---|---|---|
|Five|352 → 44 → 100|67 → 35 → 13|120 → 86|44 → 64|
|Six|349 → 49 → 88|154 → 120 → 37|264 → 221|102 → 177|
|Struggling|349 → 85 → 99|84 → 78 → 23|269 → 251|176 → 219|
|Eight|35 → 23 → 31|0 → 0 → 0|501 → 513|67 → 89|
|Returner|34 → 26 → 31|0 → 0 → 0|385 → 392|146 → 167|

The second seed for six also reduced the worst wait, 350 → 93 days, and ungraded, 141 → 19. But on the main six-year seed, over-30-day graded debt rose from 79 to 119 under the inclusive variant. Its delayed probes increased from 1,281 to 1,412 while successful simulated retrievals from memory fell from 361 to 332. More scheduling activity can mask a worse experience. **Do not ship either setting unchanged.** Try one compatible old or never-graded item in selected packs with high tail waits. Measure both queues, the difficult-word success rate, introduced words, cold responses and time together. Prioritize first access to meaning before adding more repetition.

## 6. Arcade skill versus language skill

### B6 · Charge a word mistake only when there was a word decision

[216 Chromium trials](independent-b-evidence/motor.json) used the actual scenes and input handlers at 60 simulated updates per second. Six paired seeds in each cell, levels 1 and 6, an eight-picture bank and identical prior grades. I preloaded even the weak-language controller with the same cards to measure the effect on the record. A strong language policy identified the intended answer from the call and pictures. A weak one chose a uniform visible slot, with permission to copy an explicitly corrected market order. Scene coordinates substitute for vision. The game controls determined where a choice landed. The scenes ran without an automatic win, scene solver, hint or purchased equipment.

|Level 6, wins per six starts|Strong Spanish, precise play|Weak Spanish, precise play|Strong Spanish, impaired play|Weak Spanish, impaired play|
|---|---:|---:|---:|---:|
|Flipper · manual 0.08 s or 1.10 s after clear alignment|6|0|0 finished|0 finished|
|Carrera · 0.45 s with avoidance or 4.4 s direct steering|6|0|4|0|
|Bandejas · exact shelf or 25% chance of slipping one shelf|6|0|0|0|

Unfinished runs were censored at 260 simulated seconds. The market had a 400-second cap. These are specific input policies. The chosen delays are stress conditions, with no claim they are typical by age. At low levels, protections matter. Across the two levels the three fast random-language policies won **0/36**. One slow random player won one level-1 pinball run. Good arcade control alone looked insufficient in these games. Remembering cues made a far bigger difference in section 3.

**Pinball.** At 1.10 s after a clear alignment the knowing controller won 6/6 at level 1, averaging 183 seconds against 75 for the fast controller. At level 6 it made 300 late presses with zero graded answers across six timeouts. The existing direct picture selection at the same 1.10 s from board onset won 6/6 averaging 49 seconds. It reserves the intended shot until safe. The two timing origins differ. At a manual 1.48 s delay, the intended picture was right but all 18 graded contacts were wrong. All 18 produced card errors and drops to box 0 across runs.

I challenged the possibility of an artificial fixed rhythm with [24 more runs](independent-b-evidence/jitter.json), adding independent uniform variation of ±0.30 s around 1.10. Level 1 went 12/12 with 96 correct. Level 6 went **0/12**, with eight right, 24 card errors and 12 physical hurts. For children who cannot time the pad, show the existing direct-tap route after two missed sweeps. If intent is unclear, offer a subsequent untimed picture check before reducing the word's interval. Validate delayed and random players together. Avoid turning the timing aid into a hint. See `games/table.ts` 110–116, 160–190, 222–225, 376–379 and `games/listening.ts` 158–218.

**Racing.** At level 6, the fast knowing controller won six, earned 143 coins in aggregate and had six hazard contacts. Delaying steering until 4.4 seconds still gave **41 correct, zero wrong**, but 16 hazard contacts, two defeats and 108 coins. Hazard loss itself correctly spared vocabulary. In a separate 6.4-second processing-delay case I started with a neutral touch below the choices and waited. All 15 scored fuel contacts occurred before the controller steered. **Six defaults were counted right and nine wrong**, the latter all entered the cards. Verify by logging first directional input relative to the fuel line. Let a crash cost speed, treasure or a heart. Use a separate response before promotion or lapse when no directional choice occurred. A deliberate choice to stay in the center must remain possible. See `games/arcade.ts` 346–374, 424, 505–540 and `engine.ts` 777–818.

**Market.** Level 6 rewarded all 90 correct orders and six wins both at one second and at 18 seconds per decision. Coins fell modestly from 276 to 254. This is a useful model for separating speed bonuses from comprehension. Eighteen adjacent-shelf slips caused 18 card errors, 11 drops to box 0 and six defeats. The app can reasonably interpret a selected wrong parcel as an error. It has no direct knowledge of intent. Retain the existing forgiving delivery area, and test a short undo or a neutral recheck for an isolated slip after a clean recap. Distinguish repeated confident wrong selections. See `games/brain.ts` 1910–1926, 2040–2055, 2277–2298.

**After defeat.** A [controlled hazard-only loss](independent-b-evidence/credit.json) followed by three immediate *Aviones* replay wins grew the stop from zero to three lights and paid 45 coins. The first retry had four hearts in place of three. The same eight cards generated 24 more game successes. Scheduler rights stayed at **seven** from the initial recap, with zero errors. Requesting new packs after the same loss produced 31 cumulative rights. This is intentional duplicate-credit protection. The risk is time spent replaying a frozen pack. A small choice to keep the level with a refreshed review after repeated wins would preserve practice and reward preference. Avoid converting every replay into a counted repetition. See `QuestApp.tsx` 894–913, `pack.ts` 35–41, `bag.ts` 29–40, `engine.ts` 876–884.

These tests establish local progression barriers, no universal map blockade. At levels 1–3 ordinary damage cannot take the last heart. Other games, alternative controls, repetition and the station threshold provide escape routes. Contact errors are most consequential for slower learners with otherwise strong Spanish. They can turn an access problem into more work on words already understood.

## 7. The first hour and motivation

### What appeared in the phone-size viewport

[Opening trace](independent-b-evidence/opening.json) · [Movement](independent-b-evidence/steps.jpg) · [Gira](independent-b-evidence/teach.jpg) · [First choice](independent-b-evidence/find.jpg) · [Correction](independent-b-evidence/correction.jpg) · [Path](independent-b-evidence/road.jpg)

A real-clock, 393 × 750 Chromium touch walkthrough from the title followed the prompts, deliberately missed the first choice and then selected the demonstrated answers. It supplements [Worker 4B's opening trace](test-evidence-4b/opening.json). Times are from page entry after load, including scripted waits. Timing alone cannot tell us when the first word was learned.

|Time|Expected understanding|Educational reading|
|---|---|---|
|8.0–16.5 s|*Derecha, izquierda, salta, abre*. Follow the hand and try each action.|The first meaning can be grounded at 8 s. A child can also copy the motion. Left and right are conceptually demanding even in a familiar language.|
|19 s|*Gira*. Link the moving hero and small picture to the sound.|Five commands have now been modeled. Spanish and English text are present. The action carries useful meaning without reading.|
|21.9–26.6 s|Choose between opposite arrows for *derecha*. Observe a miss, the correct picture and replay.|The first plausible listening check comes about 14 seconds after the model. The correction identifies the intended answer clearly. The next item is *salta*.|
|30–38.9 s|Choose from five, including opposing directions. Revisit the missed direction.|The jump from two to three to five choices increases search and memory demands together. The return is 17 seconds after the first test. Early taps can be queued through the audio, so waiting for the recording to finish does not establish listening.|
|43.1 s onward|Apply controls on the first moving path.|Useful action transfer. The planned opening sequence uses five forms in 14 slots, with a reserve for recovery. The route adds spatial navigation, hazards, rewards and timing.|

The first potential meaning arrived quickly. The most informative moment is the first unprompted action after the model disappears. Count that separately from a hand-following tap. Meet waits for speech, offers replay and an eye after replay or about six seconds, and has a written fallback. It does not impose a six-second deadline. For a child unable to read, silence plus text still needs an accessible visual route. See `Meet.tsx` 71–84, 327–379, 541–565 and `paths/link.ts` 186–235, 302–350, 417–430. On the path, early directional intent can be stored before the call ends (`paths/road.gen.mjs` around 20980–21014 and 21089–21097).

### First three stops

[Two first-hour content budgets](independent-b-evidence/hour.json) use the live next step, levels, lesson planner, road sequence and card grading. They assume successful slots and three wins at each stop. To show timing sensitivity I allocated 6/8 minutes per road and 2/4 per game in the two histories. Ordinary game slots cycle through their pack. The train uses real Session deals. No menu delays, optional detours or physical losses. These are illustrative content sequences. Only the visible sections above and the train below were timed or inspected in-browser.

|Minutes in faster / slower budget|Where and what the child must do|Likely point of difficulty|
|---|---|---|
|0 / 0|Stop 1, La Ciudad de la Destrucción. Practice the five commands, then take road 1.|A useful first vocabulary for play. Few broadly useful nouns or greetings yet.|
|6–12 / 8–20|Stop 2, El Campo del Evangelista. *Aviones* adds *vuela*. *Piedras* adds *apunta, piedra*. *Simón* draws the same eight words.|Only *vuela* appears in the first how-to strip. The planned *recoge, baja, verde* remain unseen. *Simón* has no fresh strip for *escucha, mira, toca*. The interface must teach the sequence rule.|
|12–18 / 20–28|Road 2. All eight old forms in the faster history. The slower one adds *pan, sigue*.|Useful revisits after intervening games. Novelty varies with schedule and elapsed time.|
|18–24 / 28–40|Stop 3, El Pantano del Desánimo. *Piedras* returns, then *Frases* and *Ahorcado*.|The task moves from choosing pictures to ordering printed wagons and selecting letters. *Tengo* enters without art, despite the early pictured pool.|
|24–60 / 40–60|Road 3 and further play. The slower budget reaches the three games at the next stop. The faster one reaches the end of the fifth road and three more games.|Later packs can carry the same unpictured item into other activities. Fatigue, adult help and individual pacing would change the route.|

The “how” list is a list of intended supports. Missing entries do not prove every omitted word was actually spoken as an instruction. Watch for the first autonomous move and whether the child can explain or demonstrate the rule. Verify that a brief acted example helps before delaying the whole lesson for every command. Sources include `lesson.ts` 19–39, 145–197, `games/chimes.ts` 14–25, `games/rope.ts` 11–23, `kits.ts` 17–31 and `QuestApp.tsx` 361–391.

### B7 · The first sentence is teachable, but its solution can be purely visual

A separate stop-3 entry with no prior vocabulary gave [“I have” as the main card for tengo](independent-b-evidence/tengo.jpg), [one text tile beside pictures](independent-b-evidence/meaning.jpg) and [four wagons](independent-b-evidence/train.jpg). The child hears Spanish and sees *Yo* with a boy, *tengo* in print alone and the objects *pan* and *agua*. The picture at the top also identifies the object. [Entry trace](independent-b-evidence/train.json)

After supervised presentation and quiz, I isolated the game. A policy tuned to these two starter sentences picked the shortest label, then the longest, then the longer remaining label when the sign contained blue water, otherwise the shorter. No understanding of the words, audio or English entered those decisions. A first pixel threshold scored 3 correct and 4 wrong. After calibration it **won 8/8**. Each of *yo, tengo, pan, agua* moved from zero to one scheduler hit with a challenge flag. The strategy was specific to these two lines. [Decisions and grades](independent-b-evidence/wagons.json) · `games/train.ts` 108–175, 207–226, 550–556 · `pack.ts` 69–81

With the faster budget the eight turns alternated the same two lines four times each. With fewer available tokens the slower one produced *Yo tengo pan* eight times. A correctly assembled frame is useful rehearsal. It cannot identify which part the child understood. Retain it, then let the speaker ask for a different object or actor **before** revealing the object sign. Initially demonstrate possession by moving the existing object toward the indicated speaker. Give completion credit to the frame, reserve component mastery for a later discriminating check. If a nonreader cannot access letters, offer another picture game at the same stop. Test whether the child can hand over the right object when the printed strip is covered.

### Engagement signals worth observing

* In the fast/slow hours there were 30/20 introduced forms, 210/116 pre-play responses and 218/126 planned play slots. *Abre* occurred in 17 of 20 fast packs. The first three games share much of their vocabulary. Repetition with changed actions can consolidate an association. Repeating identical solutions gives less new information. No learner in this model could meet the overnight requirement that hour.
* The hand, progress fill, coin, stars, extra lives and near-term road provide frequent acknowledgements. In the engine, action games can give a breather of about 8.1 seconds adjusted by pace after three decisions. A miss can interrupt the action with a corrective pause. A random fixed-bank policy needed an average 167 guided completions per 30 visits under the 14-attempt cap. The cap is mine. It illustrates what repeated unassisted guessing costs.
* Some users may prefer an easy favorite. Keep the choice. If the level has been won twice using the same bank, offer to change the words while retaining the game. If a frame repeats twice, change the task with the same known objects, or let the learner move on. Validate with voluntary replay, requests for help, exits, response latency and the next day's independent check. The evidence does not establish boredom or a human reward drought.

## 8. Examination validity

### B8 · Random guessing is a poor strategy. Remembering feedback works.

The app's “Exámenes oficiales” are five internal activities, separate from the review races. After missions become available at route index 2, the first unpassed exam is suggested within that tab. There is no test of how many items or skills are ready, and a higher exam can be selected. The progress screen can therefore show a seal independently of vocabulary-band position. This is useful freedom for returning speakers. It can be read as readiness by a novice. See `loop.ts` 58, `missions.ts` 36–52, `MissionsPanel.tsx` 14–21, 37–60, `ProgressPanel.tsx` 45–65 and `QuestApp.tsx` 285–296.

For uniform independent guessing, I convolved the actual option probabilities by task type, zeroed mass below each floor, then summed the total-score tail. A separate binomial calculation verifies the upper three. Length policies guess on images and split ties. The last column is the expected score after one feedback pass remembering the unordered visible options and the label that turned green, guessing among conflicts. [All assumptions and outcomes](independent-b-evidence/exams.json)

|Band|Pass and skill minimums|Random mean|Random pass probability|Longest / shortest mean|Set-only retake mean|
|---|---|---:|---:|---:|---:|
|A0|33/41. Heard choice 12/18, action 9/12, verse 8/11|12.75|5.52 × 10⁻¹¹|11.5 / 10.5|38|
|A1|40/50. Heard choice 20/24, action 6/8, gap 6/8, verse 6/7, reading 2/3|16.08|8.93 × 10⁻¹⁴|21.5 / 13|50|
|A2|32/40, all heard choice|13.33|1.84 × 10⁻⁹|14.5 / 11.5|40|
|B1|32/40, all heard choice|13.33|1.84 × 10⁻⁹|22.33 / 8.83|40|
|B2|32/40, all heard choice|13.33|1.84 × 10⁻⁹|12.5 / 14|40|

**Rendered verification.** In fresh Chromium attempts the policy always chose the top position. It recorded only answer-button text as drawn, then sampled the green panel after submission. On the next attempt it used those visible labels, ignoring the prompt. Question positions changed for 38–39 of 40 items. Correct answer positions changed for 23–31. The application recorded all three passes. On a separate retest the decision rule read only the list of previously green labels. It ignored question groupings. [Set memory](independent-b-evidence/retake.json) · [Familiar green labels](independent-b-evidence/green.json)

|Band|First top-slot run → set memory|Separate top-slot run → any prior green label|
|---|---:|---:|
|A2|13 → 40|13 → 39|
|B1|13 → 40|14 → 40|
|B2|12 → 40|8 → 40|

Every upper set has three alternatives. Across each of B1 and B2, only one member of **each** set had ever been a correct display label in that exam. The visible B2 set *bracelet / ring / necklace* is enough to recover *bracelet* after feedback. This is a confirmed weakness for retest interpretation. The controller did not listen or access keys before choosing. It has perfect visual memory and ran accelerated scene updates. Neither assumption estimates children's retake rates.

**Less ideal memory and harder controls.** With independent 70% exact-set retrieval per item and guessing otherwise, an upper candidate is correct with probability 0.80 and passes with probability **0.593**. A0 has three conflicting sets and a 65.6% full-set-memory pass chance. A1 has 50 unique sets. Remembering any prior green label alone gives A1 an estimated 84.8% pass probability. In a separate optimistic transcription model, associating feedback with just the first two normalized spoken words also yielded 40/40 on each upper bank. This assumes perfect recognition of the opening and uses visible alternatives to break ambiguity. Its success depends on these specific cues. We have no observation of a real listener using only the opening.

**What a first attempt measures.**

* A0 includes 12 picture actions, but much of the remainder demands print matching or verse completion. A1 requires reading. Missing two reading items can fail a 48/50 attempt. That protects a minimum in a claimed skill while making two items decisive. Show skill-specific outcomes and retest the short component on new material before treating it as a stable weakness.
* In A2/B1/B2 respectively, 22/24/23 items ask for an English meaning. The remaining 18/16/17 allow recognizing a word heard in the prompt. A speaker strong in Spanish and weak in English is disadvantaged. Matching a heard Spanish form alone cannot pass an upper band. The echo and verse exclusions from word scoring are valuable.
* Upper coverage spans 7/11/15 unit tags, fairly even within band at 5–6, 3–4 and 2–3 items per unit. However 25/32/38 of their 40 target entries have pictures, compared with about 79% of the full inventory in Worker 1's review. That comparison is descriptive because band composition differs. **All 120** are one task family. In 38/39/39 cases the question audio text exactly matches the linked example sentence. It was available to rehearse, whether or not an individual actually heard it.
* There is no fresh dialogue, spoken answer, extended spontaneous production or writing sample here. Report a score for the tested choices and whether the form was repeated. Use a separate response sample for claims about language proficiency. The [European self-assessment grid](https://europass.europa.eu/en/common-european-framework-reference-language-skills) distinguishes listening, reading, spoken interaction, production and writing. The thresholds in `store.ts` 503–510 are internal word-count conventions.

**Intervention test.** Replacing one wrong label with an unseen label defeated the exact-set policy but left a policy matching any two labels at **40/40** in every upper bank. The green-only rule still passed. When both foils instead came from prior correct labels in the same display language, green familiarity fell to **13.33/40** in expectation. This is an abstract balance test. The experimental triples have no linguistic quality review. Never ship the generated triples. Use plausible, reviewed alternatives and hold out a few novel questions or frames for independent verification. Keep corrective feedback. Test both memorization strategies, native-speaker agreement and first-attempt difficulty. Until then label retakes as practice. See `games/exam.ts` 68–140, 177–199 and [exam analysis](../scripts/inspect/independent-b/exam.mjs).

## 9. Five highest-value improvements

Impact concerns educational decisions and who is affected. Confidence describes the demonstrated mechanism. Effort and regression risk are engineering judgments. A low effort change is localized. Medium effort crosses a few call sites. High effort needs content review or broader calibration.

|Rank|Change and timing|Benefit / confidence|Effort / regression risk|Acceptance test|
|---|---|---|---|---|
|1|Choose the next unsolved visible prompt unpredictably. **Before release**.|Very high / high|Low–medium / medium|Six-step history and arrival order lose predictive advantage. Every required word and every retry remains reachable, including after a final miss.|
|2|Separate supported practice, delayed recognition and changed-cue evidence. **Before release** qualify family-facing labels, then stage scoring changes.|Very high / high|Medium / high|The eight-day copying history earns practice and zero verified delayed recalls. One favorite game with a genuine cue change can supply evidence. Merely switching host names cannot. Preserve legacy rewards.|
|3|Show first attempt, retake and skill scores separately. **Before release** qualify badges. Validate a parallel form before proficiency use.|High / high|Low for wording, high for parallel forms / medium|Set, pair, opening and prior-green strategies cannot pass systematically. Verify comparable difficulty using independent speakers and learners.|
|4|Keep arcade costs separate from ambiguous word choices. **Before release** handle unsteered contacts. Follow with a direct-tap demonstration.|High / high for the sampled inputs|Medium / medium|Neutral starts produce no vocabulary gains or losses until intent is explicit. Timed, untimed and random controls preserve meaningful discrimination.|
|5|Protect access to delayed checks for the oldest scheduled and never-graded items. **Trial next**, measure both queues now.|High for struggling profiles / moderate|Medium / high|Reduce the oldest waits and the number never checked at matched time. Reject settings that simply move debt, crowd out new material or increase repeated failures.|

The first sentence support described below is a particularly small improvement to test with nonreaders alongside rank 2. No recommendation requires replacing the games, removing the backpack or drawing thousands of new pictures.

## OPPORTUNITIES THE PREVIOUS WORKERS MISSED

These are additional experiments beyond the reported repair gates. Some build on previously noticed symptoms. The new contribution is the discrimination test or the specific intervention. Ranked by expected impact, confidence and effort.

|Rank and opportunity|Evidence or small demonstration|Effort, risk and next check|
|---|---|---|
|1 · Keep other pictures still and randomize the next prompt|Very high impact, high confidence. With 12 cards in a pack and six visible, arrival memory fell from 1,200/1,200 to 245/1,200 late hits.|Low–medium effort, medium risk of stranding a retry. Preserve identity and test termination under repeated misses.|
|2 · Put a provenance flag on each successful word check|Very high, high. Retain whether this form was just modeled, heard without text, answered through a visual hint, or simply carried into a new host. Eight strong copier results become zero verified delayed uses under a cold-evidence filter.|Medium effort, high risk of slowing irregular players. Keep the refresher, an optional “try first” with immediate help, and full game rewards. Compare against the persistent control.|
|3 · Audit the familiarity of every examination alternative|High, high. Equalizing prior success among the three visible labels takes the green-only model from 39.5–40 to 13.33. Replacing just one foil failed.|Low effort to flag, higher to correct. Medium risk of introducing plausible second answers. Require educator review and fresh frames.|
|4 · Use the existing reserved shot as an access aid|High for slow players, high mechanism confidence. Show the direct picture tap after repeated missed sweeps. Six stalled runs became six wins in the matched delay comparison.|Low effort, medium risk of accidental prompts. Demonstrate the gesture away from the correct target. Track whether intentional errors still count.|
|5 · Teach possession with one object and two actors|High for beginners, moderate confidence. Reuse the *Yo tengo pan/agua* pair. Show a hand receiving the object, then ask for the correct object while the sign waits. On another day contrast a different possessor only with already taught, recorded material.|Low–medium effort, medium risk of too much motion or reducing audio access. Reveal help on request. Compare a new physical object and correct speaker choice, without print.|
|6 · Treat “presented with no first grade” as a waiting group|High for short visits, moderate confidence. In the six-year simulation the oldest-inclusive trial reduced ungraded from 154 to 37. It also shifted debt.|Medium effort, high risk of crowding out difficult items. Start with rare substitutions, preserve compatibility and monitor age at first grade separately from overdue time.|
|7 · Count different meanings and actions separately from different files|Moderate impact, high confidence in the cue problem. Near-duplicate thumbnails still passed 9/9. Use *salta* as a picture one day and a child or hero action another. Count punctuation variants of a sentence once.|Low effort for auditing, medium for implementation. Distinguish intentional grammatical scaffolding from redundant examples. A household transfer probe is the external check.|

For an implementation trial, capture only aggregate counts of cold attempts, supported completions, cue changes and unresolved contacts locally. An information panel can say *Practicadas*, *Reconocidas otro día* and *Usadas en otra actividad* when the corresponding event was observed. Keep earned collection history distinct from “ready to review.” Avoid a single new opaque mastery score.

## 10. A practical human learning test

**Question for a parent.** Can the learner understand or supply yesterday's new Spanish away from the screen? Use a pencil, a few safe household items and two short visits. For a child, get guardian consent and the child's willing agreement. The learner can skip any word or stop at any time. For teens and adults, ask directly and let them choose a suitable task. Keep only anonymous tallies on paper. No names, precise ages, account details, recordings, photos or uploads. No one was recruited for this investigation.

1. **Prepare and check, about two minutes.** Pick four likely words and one or two similar untaught controls that the parent can pronounce. For the opening, try *derecha, izquierda, salta, gira* and safe control actions such as *aplaude* if absent. First establish the child can already do the action in their familiar language. Use a toy if preferred. Mime each action or show an object and ask for Spanish without suggesting a word. Next, from a neutral posture say a Spanish word once and invite an action. Accept “I don't know.” Give no correctness feedback or translation. Mark known words separately. A direction the child cannot distinguish in any language is unsuitable.
2. **Play normally for 10–15 minutes**, or less if the child wants to stop. Offer usual control help. Mark which words actually appeared, roughly how often, and whether the answer was shown before a successful choice. Drop unencountered targets and replace a control that appeared by simply excluding it. Do not interrupt play to test. Count voluntary replays, requests for help, persistent errors and stops. Ask once whether they would like to continue, change games or finish. Record their choice without inferring their mood.
3. **Immediate check, two to three minutes.** Put the device away. First ask for the Spanish for a new example or a mimed action. Then ask the learner to follow a spoken cue with a toy or different object. Only last, offer three real objects or three acted choices, moving their positions. No leading gaze or answer in the question. For a later lesson use a real apple unlike the picture, or enact *Yo tengo pan* with a different person and object. With a reader optionally try a new short instruction made of familiar words. Accept a comprehensible approximation for a young child. Mark a bare noun separately from a complete sentence.
4. **Next day, before more play**, repeat in a new order with different examples. A second willing fluent speaker can supply a different voice. Optional day seven uses another setting. Log intervening play or coaching, and mark any help. If possible leave one played item out of the immediate check as a rough control for the practice provided by testing itself. Keep the activity kind and brief. After a check, give encouragement. Record any corrective teaching before the next check.

Copy one row per word. Mark each skill separately as ✓, missed, helped or skipped. Use “not asked” if speech is inappropriate. A child can understand and act before being ready to speak.

|Word or action|Known before|Played, prompts or hints|Immediate say / do / choose|Day 1 say / do / choose|Day 7 optional|Changed cue or help|
|---|---|---|---|---|---|---|
| | | | | | | |

**Read the results.** Count formerly unknown, actually encountered words correct unaided for each skill, with the number attempted. Keep baseline hits, control items, assisted responses and skipped trials separate. One three-choice hit has a one-in-three guessing chance. One tiny session cannot establish a reliable percentage. A correct choice today with a miss tomorrow suggests fragile recognition. Following a new spoken instruction tomorrow supports delayed comprehension. Supplying the word before hearing it supports recall. Correct use with a different actor, object or sentence supports transfer. A child who can do it off-screen but loses in play may need motor support. Compare patterns across a few short sessions before changing the curriculum.

## 11. Research used to choose the tests

I consulted focused abstracts and research summaries and the European proficiency grid. The findings motivated comparisons. No published effect size, spacing interval, proficiency cutoff or developmental norm was imported into the simulations.

|Evidence|How it shaped this investigation|
|---|---|
|[Roediger & Karpicke, 2006](https://doi.org/10.1111/j.1467-9280.2006.01693.x), primary experiment. [Rowland, 2014](https://doi.org/10.1037/a0037559) and [Yang et al., 2021](https://doi.org/10.1037/bul0000309), meta-analyses.|Retrieval practice can improve delayed performance. Response demands, feedback and delay matter. Separate recognition, immediate successful copying and later recall. A short-term win is a poor substitute for the independent check.|
|[Cepeda et al., 2006](https://doi.org/10.1037/0033-2909.132.3.354) and [Kim & Webb, 2022](https://doi.org/10.1111/lang.12479), quantitative reviews of distributed practice and second-language learning.|Spacing has good support. Appropriate intervals depend on the target delay and task. Compare gaps and wait tails, vary assumed memory and distinguish a post-refresher hit from a cold return.|
|[Brunmair & Richter, 2019](https://doi.org/10.1037/bul0000209), interleaving meta-analysis.|The benefit depends on material and contrasts. Word results do not justify indiscriminate mixing. Keep an understandable first example, then compare varied foils and contexts.|
|[Butler, 2010](https://doi.org/10.1037/a0019902), transfer experiments. [Webb, 2007](https://doi.org/10.1093/applin/aml048), repeated L2 vocabulary encounters.|Practice can transfer under some conditions. Knowledge of form, meaning and grammatical use develops unevenly. Vary the test cue, speaker, frame and response. Look for the learning dimension actually sampled.|
|[Wisniewski, Zierer & Hattie, 2020](https://doi.org/10.3389/fpsyg.2019.03087), feedback meta-analysis. [Sweller, van Merriënboer & Paas, 2019](https://doi.org/10.1007/s10648-019-09465-5), cognitive architecture review.|Informative correction and manageable task demands matter. Keep the model answer, then check later. Separate movement, reading, language and response timing when diagnosing a miss.|
|[Clark, Tanner-Smith & Killingsworth, 2016](https://doi.org/10.3102/0034654315582065), digital games meta-analysis. [Europass CEFR grid](https://europass.europa.eu/en/common-european-framework-reference-language-skills).|Evaluate the learning task inside the game. Compare game success against an independent outcome and describe the actual language skills sampled.|

The case for retrieval, spacing and informative feedback is stronger than the case for a particular seat rule, assistance threshold, slot frequency, motion cue or progress label. Those are product hypotheses to test.

## 12. Limitations and remaining uncertainty

* **Scope and independence.** Snapshot from `origin/palabra-final-review`, branch `codex-independent-B`. I read reported repairs before designing comparisons. I checked the relevant execution paths in the joined code. The investigation was independent and unblinded. Only investigation files are included.
* **Version check.** At `c23bd5cd8a546f7a397fb4f0a335e9f119b682a2` the changed runtime source was `src/lib/voice.ts`. The narrator now uses the replaced standalone *derecha* take instead of the earlier alternate call. The overlap with sampled opening and panel word clips was *derecha* and later *sube*. I rebuilt changed sources and assets in memory on 8218. [The new trace](independent-b-evidence/comparison.json) requested the standalone file, showed the same five opening forms, corrected the deliberate miss and reached the road at 44.2 seconds. These two walkthroughs cannot establish a change in latency. I did not re-rate recording quality. `c52b60efd9057f15f7d7619898546cec12e30450` had no further application source or public-asset differences. No scheduler or assessment change in those comparisons.
* **Strength of evidence.** Rendered traces establish visible behavior in those cases. Planner, Pack and Session simulations isolate mechanisms. The two lesson queues are mirrored from the UI for speed. Ordinary game models omit physical scenes, networking, gear purchases, full travel and most overlays. The first-hour budgets are scenario analyses. Motor scenes use actual input handlers and engine frames with accelerated time. Physical-device ergonomics and speech intelligibility remain untested. No complete route was attempted here.
* **Uncertainty.** Controlled panels deliberately oversample contrasts. Alternative forms can share meaning or differ by sense. Familiarity with English, regional pronunciation, first-language literacy, hearing, motor ability, age, attention, anxiety and enjoyment were not measured. Human guessing, memory for feedback and transfer could be much weaker or stronger than the modeled policies. Profiles and seeds test sensitivity, without providing population estimates or causal estimates of learning gains.
* **What would change the recommendation.** On a post-integration build, repeat the narrow queue, retention, input and retake comparisons. Then compare first-attempt performance on novel cues away from the screen with a consenting learner's baseline and next-day check. If current progress reliably predicts that result across reading and motor needs, retain the simpler measure. Otherwise change only the evidence rule that failed.

[Reproduce the experiments](../scripts/inspect/independent-b/README.md) · [Check the committed receipts](../scripts/inspect/independent-b/verify.py) · [Compact evidence directory](independent-b-evidence/)
