# For the independent reviewer of Palabra

Everything needed to check this work without me. Written for somebody who has never seen the project. A prompt to start with stands at the end (section 9).

## 1. What to review

| | |
|---|---|
| Repository | https://github.com/jatr3vin0/Palabra |
| Branch | `palabra-final-review`; `master` holds the version of the morning of 30 December (`ad89b1610`) until the owner says his word again |
| Exact version | the head of `palabra-final-review`. The game in it is byte for byte the one of `e89a43140`; after it only documents were changed |
| Complete check of exactly this version | https://github.com/jatr3vin0/Palabra/actions/runs/52716310033 (`e89a43140`, 8 computers; the family year was played on `c804d6afc`: https://github.com/jatr3vin0/Palabra/actions/runs/52684777624; see `docs/FINAL-REVIEW.md`, section 5) |
| What it is | A free game that teaches Spanish to English-speaking families: 55 small games, 40 roads, 41 stops, 5,010 words, 13,242 recordings. TypeScript, React, canvas; plays in the browser of a phone, also without signal |
| What I was asked to do | `docs/FINAL-JOB.md`, `docs/QUALITY-JOB.md` (the owner's words) |
| The rules of the game | `docs/PALABRA-BIBLE.md`, `CLAUDE.md` |

The names of the players, the safer saving and 115 new recordings (30 December) are not on `master` yet: that needs the word of the owner. Please do not push to either branch: read them, and put your own tests on a new branch.

Three comparisons:

```
git diff e95041412 e89a43140 -- src scripts/pwa     what nobody but me has reviewed yet: START HERE (59 files, about 610 new lines; the newest part: git diff c804d6afc e89a43140 -- src, names and saving)
git diff cb5114313 e89a43140 -- src                 everything since the game of 28 December (five workers, Codex A and B, me)
git log --first-parent --oneline cb5114313..e89a43140   in the order in which it happened
```

`e95041412` is the last version Codex A looked at. A's own fifth pass (`1ee608ad8`) is contained in the first comparison; my review of it is `docs/final-review/A-FIFTH-PASS.md`.

## 2. What I changed after everybody else had stopped looking

| Change | Files | What could be wrong with it |
|---|---|---|
| "derecha" always stands on the right, "izquierda" on the left, "arriba" and "sube" above | `draw.ts` (`sided`, `sidedSpots`, `placed`), about 25 files in `games/`, `paths/link.ts`, `Meet.tsx` | The place gives the answer away for these few words (wanted: here the place IS the meaning). It broke Conecta once (F-37); another game could have a place that cannot be asked for |
| No second number beside a number word | `clash.ts`, `draw.ts` `isNumber`, `games/brain.ts` | Too few wrong answers left on a board with many numbers |
| The phone fetches ahead what the next stops need without signal | `ahead.ts`, `lesson.ts` (`longWaiting`, `trainAhead`) | Fetches more than before; a very slow or metered line |
| An empty road file is noticed and asked for again | `paths/link.ts` | Waiting too long, or asking for ever |
| The big map and the missions without filters, the glow of the big button painted once | `WorldMap.tsx`, `MissionsPanel.tsx`, `PicView.tsx` (`flat`, `Grey`, `Shape`), `full.ts` (`.pal-next::after`) | Measured in WebKit on a Linux test computer, never on a real iPhone. Open the map and the missions on one and stay there for a minute |
| The upper row is fitted before the first picture is painted | `fitRow.ts` | Two observers more on every game; look for flicker when the row changes often |
| A short tap on the pad of a road lasts 0.42 s of the road's own pictures, not of the clock | `paths/PathGame.tsx` (`frames`, `stopAfter`) | A tap that never ends, or steers on after the pad has changed its shape (a door, a sign) |
| Empuja adds six more answers for mistakes at most, never more than half the level | `games/depot.ts` | Nothing left to lose after the sixth mistake? (Hearts still count) |
| A page that wanted to load again and is still there asks again: at once when the new worker takes over, otherwise after 4, 12, 30, 60 s | `scripts/pwa/add.sh` | A page that loads itself again although nobody wanted to leave (a download, a link that opens another program) |
| 490 recordings made again | `public/voice-clips`, `scripts/voice-f5` | Heard by programs, not by a native speaker. See section 5 |
| The listening program measures an "e" instead of guessing | `scripts/voice-f5/sounds.py` `second()` | The limit of 2,300 Hz comes from this one voice |
| The simulated family counts words for each visit, with its own calendar | `scripts/sim-family.ts`, `quality/checks.mjs` | I changed a limit that was red. Reason and proof: line B159 in `quality/bugs.tsv`; the example `slow-year` shows that it still finds a lesson with one word less |
| Expected number of `rewards-w4b` lowered from 10,010 to 7,516 | `quality/expected/checks.json`, `test-4b/repair/check.cjs` | 2,496 sentences were counted one by one, now they are one case: "not one of them is ever handed out as a card". The test itself still looks at all of them |

## 3. How to run it yourself

Needs bun, node 22, python 3.11 with pillow and numpy, ffmpeg, 4 cores, about 8 GB of free disk.

```
git clone https://github.com/jatr3vin0/Palabra && cd Palabra && git checkout <version>
bun install --frozen-lockfile
npm i -g playwright@1.63.0 && npx playwright install --with-deps chromium webkit
npm run check:quick        after a change
npm run check:full         everything a release needs. Two to six hours on one computer; 40 minutes on GitHub, where eight computers share it
npm run check:deep         and the year of a family of five, and the way from six older programs
node quality/run.mjs full --plan                  only shows what would run
node quality/run.mjs full --only "game-calle-*,keep" --fresh     a part of it
node quality/selftest.mjs logic                   puts 26 real old faults into copies; every one must be found
node scripts/final/challenge-runner.mjs           25 tricks against the test system
ALLOW_MISSING_VOICE=1 bash scripts/build-static.sh && (cd dist-quest && python3 -m http.server 8080)      to play it: http://127.0.0.1:8080
```

Ends with 0 green, 1 broken, 2 something was not checked (counts like broken), 3 a person has to look. More: `quality/README.md`. On your own fork the workflow `quality` starts by itself at every push and costs nothing in a public repository.

## 4. Where each claim has its proof

| Claim | Proof | How to attack it |
|---|---|---|
| Every finding of the seven others has a verdict | `docs/final-review/register.tsv` (number, who, weight, verdict, proof), counted by `python3 scripts/final/register.py` | Take 20 lines by lot, look for the complaint in the game itself, not in my text |
| My own findings | `docs/final-review/own.tsv` (F-01 to F-58) | Put the fault back in, see whether the named check turns red |
| No old fault can come back unseen | `quality/bugs.tsv`: each kind of fault and the check that watches over it | The same: put it back |
| Saves, restoring, interruptions, two windows | `docs/final-review/A-FIFTH-PASS.md`, `docs/ENGINEERING-A.md`; `node scripts/final/restore-road.mjs` | Kill the browser at moments I did not choose; full storage; private window; clock set back |
| Every player on a phone keeps his own game, also after years | `scripts/inspect/names.cjs`, `players.cjs`, `six-full.cjs` (six players with 5,000 words each, 24 sudden ends, ten more days) | Seven names, the same name twice, close it while the name is being written, erase one while another plays |
| All 550 levels and 40 roads can be won, both ways | checks `game-<name>-p`, `game-<name>-l`, `road-*` | My player knows the answers. Play with your own hands, with wrong answers, slowly |
| It cannot be won without knowing Spanish | `scripts/inspect/family/`, `random` checks in `quality/checks.mjs` | Your own cheating: always left, always the biggest picture, by the sound's length |
| Every recording says its whole text | `python3 scripts/voice-check.py --strict`; what was heard: `scripts/voice-f5/heard.jsonl` | Listen to 100 by lot. `docs/final-review/remade.tsv` lists the ones made again and why |
| Every picture shows its word | `scripts/pics/looked.tsv`, `quality/approved/pictures.tsv` | Show 50 cards to a person without the word |
| The docena has twelve eggs | `docs/final-review/docena-card.jpg`, taken from the running game | `node quality/look.cjs docena` |
| Learning is not flattered | `docs/LEARNING-REPAIRS.md`, `scripts/sim-family.ts`, `src/quest/srs.ts` | Can a word count as learned after help, after guessing, or on the day it was taught? |

## 5. Where I trust my own work least

1. **No real iPhone and no real child.** Two browser engines on Linux, imitated fingers. Heat, battery, the home button, a phone call in the middle, the silent switch: never tried.
2. **The voice.** All recordings are made by one voice program (F5) and checked by two listening programs. They find a missing syllable, a wrong sound, a wrong accent, but only kinds of faults that somebody wrote a rule for: the owner heard a "u" in "¿Quién?" that they had passed (F-52, F-53). They do not tell whether a sentence sounds natural or friendly. No native speaker has heard them all.
3. **Meanings and sentences** were read by machines and by me, not by a teacher of Mexican Spanish.
4. **Pictures** were looked at by me at card size. 17 are right but could be clearer (`docs/FINAL-ASSETS.md`); 188 were exchanged on 30 December, and I alone judged old against new (`docs/final-review/pictures-30dec.tsv`): a second pair of eyes is welcome there.
5. **My simulated children are my own idea of children.** Forgetting and errors in `sim-family.ts` are assumptions. They show that the engine does not stand still, not how much a child really learns.
6. **Checks that were green only at the second try.** A busy computer makes slow tests red, and the runner tries once more alone. Eight times a real fault was hiding there (F-38, F-40, F-42, F-47, F-49, F-50, F-51, F-57). `REPORT.md` and the log ("FIRST TRY OF …") name each of them; read those first.
7. **I judged my own repairs.** Section 2 has had no second pair of eyes.
8. **The newest code is in the saving** (`src/quest/keep.ts` `near`, `alone`; `src/quest/box.ts` `closer`; `src/quest/Start.tsx`). Its first version had a fault of its own (F-58) that only an older test found. Two windows and a phone without room are the place to attack.

## 6. What is open

`docs/FINAL-REVIEW.md`, section 6: one flaw of looks (W3-O1), 17 pictures that could be clearer, no test on a real iPhone, with a real child or by a native speaker, and one way to lose the last seconds on a phone that refuses every write.

## 7. What nobody but the owner decides

Joining to `master`, releasing, money, accounts, and the four questions in `docs/FINAL-REVIEW.md`, section 7.

## 8. How to report

One line for each finding: number, weight (High = teaches something false, loses progress or cannot be won; Medium = a child stumbles; Low = looks), what is wrong, exact steps from a fresh start, expected and seen, screen size, engine, version. A finding without steps cannot be repaired. Say also what you tried and found in order: that is worth as much.

## 9. The prompt

```
You are the independent reviewer of Palabra, a free game that teaches Spanish to families.
Repository: https://github.com/jatr3vin0/Palabra   Branch: palabra-final-review   Program checked as: e89a43140
Read docs/REVIEWER-GUIDE.md first; it tells you what was changed, how to run everything and where the author trusts the work least.

Your job is to prove the author wrong. Do not repeat the author's tests and call that a review: use them only to learn how the game is started. Write your own.

1. Read `git diff e95041412 HEAD -- src scripts/pwa` line by line. Nobody but the author has reviewed it.
2. Play the first 30 minutes as a child who knows no Spanish, upright and sideways, on 375x667 and 430x932. Make mistakes on purpose. Then try to win without reading or listening.
3. Attack the save: close the app at bad moments, two windows, a full phone, six players on one phone, going back to an older copy, no signal, an update in the middle.
4. Attack the test system: put ten real faults into a copy of the game and see whether `npm run check:full` finds them. Look for checks that can be green without having checked anything.
5. Take 20 lines of docs/final-review/register.tsv marked as fixed, chosen by lot, and check in the running game whether the original complaint is really gone.
6. On a real iPhone: open the big map and the missions, leave each open for a minute, then play for 20 minutes without closing the game. Does it get hot, slow, or start again by itself? The author could only measure this in WebKit on Linux (finding F-42).
7. Listen to 50 recordings and look at 50 pictures chosen by lot. Does the sound say the written word? Would a child of five name the picture with that word?

Rules: do not push to master or to any existing branch; put your tests on a new branch. Do not spend money. Do not change the game.
Report each finding as section 8 of the guide asks. End with one verdict: ready for a family to try, ready with named limits, or not ready, and the three things that matter most.
```
