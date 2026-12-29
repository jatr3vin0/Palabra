# FINAL REVIEW (29 Dec 2026)

The owner's assignment is `docs/FINAL-JOB.md`. Every single finding with its proof: `docs/final-review/register.tsv`. Open pictures and recordings: `docs/FINAL-ASSETS.md`.

<!-- head -->
{HEAD}
<!-- /head -->

## 1. The numbers

They are counted from the register by `python3 scripts/final/register.py`, never typed by hand.

<!-- numbers -->
| Verdict | Findings | Underlying problems |
|---|---:|---:|
| VERIFIED FIXED | 632 | 510 |
| FIXED DURING FINAL REVIEW | 41 | 31 |
| PARTIALLY FIXED | 1 | 1 |
| STILL BROKEN | 184 | 180 |
| NOT A DEFECT — WITH EVIDENCE | 12 | 12 |
| OUTSTANDING ASSET | 239 | 239 |
| UNVERIFIED | 88 | 68 |
| **All** | **1197** | **1041** |

| Found by | Findings | Verified fixed | Fixed during final review | Partially fixed | Still broken | Not a defect — with evidence | Outstanding asset | Unverified |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Worker 1 | 407 | 125 | 14 | 0 | 19 | 6 | 239 | 4 |
| Worker 2 | 29 | 1 | 0 | 0 | 0 | 0 | 0 | 28 |
| Worker 3 | 50 | 42 | 2 | 0 | 1 | 4 | 0 | 1 |
| Worker 4B | 19 | 18 | 1 | 0 | 0 | 0 | 0 | 0 |
| Worker 4 | 40 | 29 | 0 | 0 | 0 | 0 | 0 | 11 |
| Worker 5 | 430 | 417 | 12 | 1 | 0 | 0 | 0 | 0 |
| Claude, 28 Dec | 77 | 0 | 0 | 0 | 75 | 2 | 0 | 0 |
| Final review | 145 | 0 | 12 | 0 | 89 | 0 | 0 | 44 |

Findings the workers reported: **975**. Found before or during this review by Claude: **222**. The same fault described twice counts once under "underlying problems"; every original number stays in the list.
<!-- /numbers -->

A verdict means:

- **VERIFIED FIXED**: a worker (or the 28 Dec round) repaired it, and it was checked again in the joined game: the original complaint is gone.
- **FIXED DURING FINAL REVIEW**: it was still there, or came back when the parts were joined; repaired now.
- **OUTSTANDING ASSET**: the picture is not false, it shows its word, but it could be clearer. Every one of them was looked at.

## 2. What was joined

| Part | Branch and commit | What it brought |
|---|---|---|
{WORKERS}

All of it lies on the branch `palabra-final-review`. No worker's branch was changed, nothing was forced, nothing went to `master`, nothing was released.

### The points that needed care

| Point | What was done | Proof |
|---|---|---|
| Worker 3, E3: exam report after a perfect exam | Worker 1's way of ending an exam and worker 3's first row (`passed()`) are both in `games/exam.ts` | `test-3/repairs.cjs exam` (A0, A1, B2; three sizes), `test-1/exam-repair.cjs`, `test-4b/exam.mts` |
| Worker 3, G4: cars and planes under the thumbs | Needs worker 2's button work | {G4} |
| Worker 4A, 18: a phone without room for the new version | Answer first, store afterwards, oldest pictures make room. It works from the first start of this version on | `test-4/updates.cjs` |
| Worker 4B, 02 05 06 07 08 09 12 18 | Worker 4A's safeguards were taken as they are; the full set of armor asks the same account for its piece (`rewards.checkSet`) | `test-4b/integration.mts` and the gates of `test-4b` that were red alone, green on the joined game |
| Worker 4B, 03 | see E3 | `test-4b/exam.mts` |
| Worker 4B, 19: two restores in one minute | kept | `test-4b` finalRestore |
| Docena | The owner's own painting is installed as the source picture; worker 1's drawn replacement is gone. Twelve eggs counted on the card, neighbours in the sheet compared, a phone with the old game gets the new sheet | see `docs/FINAL-ASSETS.md` |

## 3. What the workers did not see

These were found by none of the five workers. They were found by reading the joined code, by looking at the pages as a new child sees them, and by running every worker's checks on the joined game.

<!-- missed -->
| No. | Weight | What was wrong | Repaired |
|---|---|---|---|
| F-01 | High | A phone with the game installed kept playing the OLD recording after an update: a recording keeps its name when it is made again, and the browser handed out its own old copy, which then stayed for the whole build. Repaired recordings would not have reached the players | scripts/pwa/sw.js asks the site whether the file changed. scripts/inspect/new-recording.cjs: old program fails, new one passes |
| F-02 | High | "Arma la Frase": the English under the pieces of a sentence was often false ("va" = he, "hecho" = fact, "a menudo" = to small, "No quiero" = no I want, "Dos por siete" = two through seven) | All 322 sentences read; 217 sentences, 307 pieces corrected by hand in scripts/link/frases.txt; scripts/link/frases.py fails when a sentence is cut in another way |
| F-03 | High | "Arma la Frase": 34 pictures showed another meaning (a pickaxe over "el pico", the peak; a girl who wants ice cream over "No quiero"; a shirt button over "pulsar el botón") | All 322 sentences looked at with their pictures; the 34 removed or exchanged; 17 more forms got a sense of their own in context.ts |
| F-04 | Medium | scripts/sim-engine.ts, the test of the teaching engine, had been failing since 28 Dec and stood in no list of checks | Rules of today written in, passes; quality/checks.mjs is now the one list of all checks |
| F-05 | High | word_check.py called a picture repaired when only its file had CHANGED. So the 8-egg docena was reported as fixed | A picture counts only when somebody looked at exactly this painting (scripts/pics/looked.tsv keeps its fingerprint) |
| F-06 | High | The earlier hearing test of all recordings ran in four lanes that overlapped: 1,064 recordings were heard twice and as many never | listen.py works on a fixed sorted list; "join" fails when one recording is missing or listed twice |
| F-07 | Medium | The new eye button of the lesson (picture help without sound) was nearly invisible on the dark ground | White button, looked at on the phone sizes |
| F-08 | Medium | The recorder filled the hole in a sentence with a missing word ("David … pan en casa.") with a stray vowel | f5_clips.py says each side alone and puts 0.7 s of real silence between |
| F-09 | Medium | Sideways, the counter "0/9" of a village lay on top of its first picture (all nine villages) | Counter stands under "Salir"; all nine villages looked at again at 741x323 |
| F-10 | Medium | Before the Cross a chest said in writing "¡Una pieza de armadura!" (never spoken) and gave fifteen coins; no armor ever came | The chest shows as a picture what is really given; page and giving ask the same question (armorComes). scripts/final/chest-look.cjs: coins before, armor after the Cross, both ways, 4 of 4; looked at |
| F-11 | High | Joining fault (worker 1 + worker 4B): after three answers in a hard exam at stop 2, untaught words ("tribu", "alergia") entered his practice | games/exam.ts no longer marks a repeated word as "seen"; worker 4B's test second/placement.cjs and its gate |
| F-12 | Medium | The fake sound of seven tests said "finished" without having played: since the rule "an answer counts only when the word could be heard" they would have simulated children who hear nothing | stretch, family-year, ten, paths, taught, peek, backpack: the fake sound now ends like a real one; backpack-guards.cjs and six days of family-year.cjs pass |
<!-- /missed -->

Two things exist only when the repairs are joined. Every worker's branch was right by itself:

- worker 1's exam explained a word and noted it as "seen"; worker 4B's rule says an exam must not touch the learning plan (F-11);
- worker 4's safeguard brings a fuller progress back; three of worker 4B's tests put a smaller progress in by hand and were red for that reason. The tests were taught the rule, the rule stayed.

## 4. Recordings

{VOICE}

## 5. The complete check of the final version

`node quality/run.mjs full` runs everything (`deep` adds the family year and the older programs). A check that did not run, or did fewer cases than it is known to have, is never called good.

{ACCEPTANCE}

## 6. What remains

{REMAINS}

## 7. For the owner to decide

1. After the daily limit "Descansar" closes the rest page and the child can still start a game (the page comes back at every return to the map). Should it lock instead?
2. The "?" on the page with the parents' number sets a new number after one multiplication. It is the only way for a parent who forgot it. Is that enough?
3. The daily limit counts the minutes of each child, not of the phone.
4. The word list of 5,000 holds a few words for adults: "vino" and "fumar" (A2), "casino" (B1), "whisky" (B2). Keep them in a family game?

## 8. To repeat the work

- Register and numbers: `python3 scripts/final/register.py`
- Everything at once: `node quality/run.mjs full`, or a part: `--only game-*`, `--only road-*,voice`. Everything about it: `quality/README.md`
- Every recording listened to: `scripts/voice-f5/listen.py measure`, `join`, `judge`; to be made again: `scripts/voice-f5/again.py`
- The words under the pieces of "Arma la Frase": `scripts/link/frases.txt`, `python3 scripts/link/frases.py`
