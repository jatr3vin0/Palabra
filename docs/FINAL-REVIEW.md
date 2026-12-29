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
| VERIFIED FIXED | 584 | 471 |
| FIXED DURING FINAL REVIEW | 37 | 28 |
| PARTIALLY FIXED | 1 | 1 |
| STILL BROKEN | 184 | 180 |
| NOT A DEFECT — WITH EVIDENCE | 12 | 12 |
| OUTSTANDING ASSET | 239 | 239 |
| UNVERIFIED | 135 | 107 |
| **All** | **1192** | **1038** |

| Found by | Findings | Verified fixed | Fixed during final review | Partially fixed | Still broken | Not a defect — with evidence | Outstanding asset | Unverified |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Worker 1 | 407 | 125 | 14 | 0 | 19 | 6 | 239 | 4 |
| Worker 2 | 27 | 0 | 0 | 0 | 0 | 0 | 0 | 27 |
| Worker 3 | 50 | 42 | 2 | 0 | 1 | 4 | 0 | 1 |
| Worker 4B | 19 | 0 | 0 | 0 | 0 | 0 | 0 | 19 |
| Worker 4 | 40 | 0 | 0 | 0 | 0 | 0 | 0 | 40 |
| Worker 5 | 430 | 417 | 12 | 1 | 0 | 0 | 0 | 0 |
| Claude, 28 Dec | 77 | 0 | 0 | 0 | 75 | 2 | 0 | 0 |
| Final review | 142 | 0 | 9 | 0 | 89 | 0 | 0 | 44 |

Findings the workers reported: **973**. Found before or during this review by Claude: **219**. The same fault described twice counts once under "underlying problems"; every original number stays in the list.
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

{MISSED}

## 4. Recordings

{VOICE}

## 5. The complete check of the final version

`bash scripts/final/complete.sh <folder>` runs everything; one line for each check, a check that did not run is never called good.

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
- Everything at once: `bash scripts/final/complete.sh <folder>`, or a part: `… logic | workers | app | games | roads | voice`
- Every recording listened to: `scripts/voice-f5/listen.py measure`, `join`, `judge`; to be made again: `scripts/voice-f5/again.py`
- The words under the pieces of "Arma la Frase": `scripts/link/frases.txt`, `python3 scripts/link/frases.py`
