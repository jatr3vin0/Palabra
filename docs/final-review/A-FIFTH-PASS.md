# Independent review of Codex A's fifth pass (29 Dec 2026)

Reviewed: `codex-independent-A`, `9e74bb74`, all changes since `589442bd` (report: `docs/ENGINEERING-A.md`). Reviewer: Claude, who had not written any of it.
Method: read the whole difference; put down in writing what could be wrong; then attack it with new scenarios that use **none** of A's own tests, on the joined program and, as a control, on the program before A's repairs (`589442bd`). A test that is green on both proves nothing.

## Verdict

**Safe to integrate, and integrated** into `palabra-final-review`. A's central claims are true: on the old program my own attacks broke the page of safety copies, gave a new journey the 60 words of another child, left roads closed after three lost downloads, and got a green from the test system with 7 of 25 tricks. On A's version all of that is gone.
Two gaps were left; both are repaired (below). No regression and no lost or mixed journey was found, in the engine of Android (Chromium) nor in that of the iPhone (WebKit).

## What A says, and what an independent attack found

| A's claim | Independent attack | Before A | Joined |
|---|---|---|---|
| A damaged copy no longer closes the page on which a parent rescues the game (CA-38) | 37 kinds of damage, other ones than A's (numbers as text, lists instead of objects, a missing date, half a file, strange signs), three at a time among good copies | **Broken**: the list was empty twice and showed "NaN/NaN NaN:NaN" | All 37 kinds: the good copies stay, nothing senseless is shown |
| The copy the parent agreed to is the one that comes back (CA-35) | There and back again: 300 coins, stop 2, 10 words ↔ 940 coins, stop 7, 60 words; opened anew in between | right | right, coins, stop and words fit together every time |
| A journey never gets the words of the child before it (CA-37) | 13 files a parent can pick: beginner without words, damaged words, words as a list, coins as text, stop 99, no date, another program's file, an empty one, foreign entries | **Broken twice**: a journey without words got the 60 words of the child before it, and "stop 99" was taken in | 13 of 13: a sound file is taken whole, a bad one is refused and changes nothing; the parents' number stays |
| An interruption leaves one whole game | The phone dies 0, 1, 3, 6, 10, 16, 25, 40, 70 and 120 ms after "Sí" | whole | whole: either today's game or the copy, never a mixture, and today's game is in the archive |
| Going back works on a full phone (CA-04) | Storage filled to the last eight letters, then going back, then the app opened anew | whole | whole |
| Only this child is changed | A brother with a game of his own on the same phone | unchanged | unchanged, letter for letter |
| An old window cannot write over it | A second, older window writes 5,000 coins after the return | refused | refused |
| No endless wait | The big store answers but never finishes | n/a | after 8 seconds the page says it did not work; today's game is whole |
| A road opens after three lost downloads (CA-39) | 404, line cut, error 500, an error page sent as a road, an empty file, half a file; once and three times; with and without the installed game: 24 cases | **Broken** after three losses (404, 500, error page) | 22 of 24. The two with the empty file did **not** open: repaired, now 24 of 24 in Chromium and 24 of 24 in WebKit |
| An update never leaves half a game | Last week's version installed, today's on the site; road file 10 s late, missing, empty or cut; program 10 s late; four starts each | n/a | whole at every start: the old game with its roads, or the new one with its roads |
| Nothing unchecked can be green (CA-40 to CA-46) | 25 tricks of my own on a copy of the test system: false numbers, a fault behind good lines, killed at the end, missing files, forged and damaged results, missing, doubled and mixed parts | **7 of 25 tricks got a green** | 1 of 25; that one is repaired, now 0 of 25 |

## What was found and repaired

1. **An empty road file** (Medium, F-35). An answer without a body is a valid module that holds nothing. The browser reports no error, so nobody asked again and the road was given up after 25 seconds.
   Shown by `node scripts/final/restore-road.mjs "road every"` ("road empty 1x"). Repair: `src/quest/paths/link.ts` looks whether the file really holds the roads.
2. **A misspelled input** (Low, F-36). A check may name files that wake it when they change. A name that does not exist protected nothing and stayed green.
   Shown by `node scripts/final/challenge-runner.mjs`. Repair: `quality/run.mjs` answers BLOCKED.

## What I suspected and could not confirm

The new line in the page that names the road file makes the installed helper wait for that file too (1.1 MB) before it shows a new version. On a slow line the first start after an update can take up to eight seconds and still shows the old game.
I built the same program once with and once without that line. Without it the new game appeared at once, but when the upload was only half there **its roads did not open at two starts in a row**. With it the child keeps last week's whole game. So the line stays, and `scripts/pwa/add.sh` says why.

## Two false alarms of my own tests, and what they were

- "A mixture: 940 coins and no words" after a kill, only on a busy computer. The restore goes into the big store in one step and moves back into the normal one afterwards; my test read only the normal one. Asked of the game itself, at once and again after a new start, with twelve programs hogging the computer: 10 of 10 whole.
- "Load failed" in the engine of the iPhone. The new page was asked itself: it complained of nothing in 24 of 24. The message comes, late, from the page that was left in the middle of a download.

## What stays open

- The stricter rules for the family year, the screens and the updates (CA-43, CA-44, CA-45) were read and run with A's own 39 controls, not attacked with new ones. The proof is the real run that has to pass through them (`docs/FINAL-REVIEW.md`, section 5).
- Both browser engines run on Linux. No test here replaces a real iPhone (`quality/HUMAN.md`).
- When both stores of a phone refuse to write and the app is killed in that moment, what was earned since the last write is lost. A says so too.

## Lasting protection

A's checks `independent-restore`, `independent-road`, `independent-trust`, `independent-coverage`, and the second look `second-restore`, `second-road`, `second-runner` run at every push (FULL).
