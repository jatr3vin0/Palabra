# The quality system of Palabra

It keeps every repair repaired. It is part of the repository, needs no account and no money, and every developer can run it alone.

## Three commands

| Command | When | What it does |
|---|---|---|
| `npm run check:quick` | after every change | what is always checked, and everything the changed files can have broken |
| `npm run check:full` | before joining work and before a release | all 55 games with all 10 levels and all 40 roads, upright and sideways, all pages, words, pictures, recordings, the save, offline, all repairs of the workers |
| `npm run check:deep` | before a big release, every Sunday on GitHub | FULL and: a year with a family of five on three phones, wild fingers, the way from six real older programs to today's |

The last line gives the verdict and the way to the report (`.quality/runs/<time>/REPORT.md`):

| Ends with | Means |
|---|---|
| 0 GREEN | every planned check ran to its end, on exactly this version, and found nothing |
| 1 BROKEN | something is wrong. Do not join, do not release |
| 2 NOT COMPLETE | something was not checked, so nobody knows. It counts like broken |
| 3 A PERSON HAS TO LOOK | a picture, a text or a screen is not the one somebody has approved: `quality/HUMAN.md` |

A computer needs: bun, node 22, python3 with pillow and numpy, `bun install --frozen-lockfile`, and `npm i -g playwright && npx playwright install --with-deps chromium webkit`. If something is missing, the command says what. Without WebKit it says "Chromium only": then the engine of the iPhone was not tested.

Useful: `--plan` only shows what would run. `--only game-calle-*,keep` runs a few. `--fresh` uses no older result. `--shard 2/8` does one part of eight, `merge <folders>` joins the parts. `--site <folder>` tests a finished build.

## What QUICK chooses

`quality/areas.mjs` says which file belongs to which part of the program. QUICK runs the checks of the changed parts. When something shared was changed (the engine, building and offline) or a file belongs to no part, it runs everything of QUICK, all 55 games at all ten levels with additional probes at 1, 5 and 10 (one upright, the next sideways), and the eight roads that broke most often. Then FULL is needed before joining; the report says so.

## Why green can be believed

- **It counts.** `quality/expected/` holds, apart from the program, what must exist: games, levels, exams, stops, roads, each of the words and recordings by name, each check by name, and how many cases each check has. A family year has 73 ordered five-day checkpoints, with the expected family members, games and a clean end at day 365. The day numbers themselves are labels. A check that does less than expected is `INCOMPLETE`, also when it says "all fine".
- **The words a test prints count, not only its end.** `BAD` in the output is a fault, even when the test ends with 0.
- **A test that hangs, crashes or stops halfway is never green.** A red browser check is repeated once, alone, at the end, because a busy computer makes slow tests red. Both results stand in the report.
- **Every result belongs to one version.** It carries the fingerprints of program, pictures, sounds and of the test itself. It is used again only if all of them are the same. If the source changes during the test, the result counts for nothing.
- **"Changed" is not "right".** Pictures, words and screens carry the name of the person who looked and what was seen (`quality/approved/`). Changing an approval table or reference image invalidates its saved result. Each entry needs a unique name, date, reviewer and observation. A new painting is red until somebody has looked at it.
- **The tests are tested** (`quality/selftest.mjs`). Real old faults are put into a copy: the dozen with 8 eggs, "derecha" without its last a, a wrong answer that counts as right, an exam that puts untaught words into practice, a gift every hour, a lost save, two children in one save, a button outside of the screen, a dead touch. The check that has to find it must turn red and name it, and a crash does not count as finding it.

## The rule for every repair

1. First make a check that is **red** because of the fault. Then repair. Then it is green.
2. Enter the fault in `quality/bugs.tsv`: into the line of its kind, or a new line. If only a person can see it: a line in `quality/HUMAN.md`.
3. A commit that begins with `fix`, `repair` or `bug` has a line `Protected-by: <name of the check>`, or it changes `quality/bugs.tsv`. Without that the check `registry` is red.

## A new check

One entry in `quality/checks.mjs`: its name, what must be TRUE afterwards ("the touched plate is the plate that counts", not "the page opens"), the command, the part it belongs to, and how its cases are counted. Then:

```
node quality/run.mjs accept checks            the list of names that may never get shorter unseen
node quality/run.mjs full --only <name>       says "nobody has written down how many cases"
node quality/run.mjs accept cases <name>      after looking at the output: this number, from now on
```

When a script computes paths or loops over file names, declare the input directories or files in the check’s `inputs` list. This lets QUICK select the check after an edit and prevents reuse of its previous result. Keep generated output outside these inputs.

The `accept cases` command skips partial, empty or lower counts. A result with no baseline can supply the first count only after its other checks pass. For a check that runs fewer cases without WebKit, review the named cases on each engine and record the separate `chromiumOnly` minimum in the expected table. Missing half the results does not establish which engine ran.

New words, games, roads or recordings: `node quality/run.mjs accept inventory`, then read `git diff quality/expected`. What is gone there is gone from the game.

A test must not learn from the program what is right. The number of the games comes from `quality/expected`, not from the game itself.

## On GitHub

`.github/workflows/quality.yml`: QUICK on every push, FULL on eight computers for pull requests and for the lines `palabra-final-review`, `path-link` and `master`, DEEP every Sunday on fourteen computers. `[full]` or `[deep]` in a commit message starts that mode on any line of work. The job **verdict** is red when a part is missing or came from another version. Pictures and output of the faults hang on the run as `report-…` for 14 days. In *Settings → Branches* the owner can make `verdict` a condition for joining. The Sunday run begins once this file is on the main line.

## What it cannot do

- It has no real iPhone: no Safari of Apple, no notch, no call in the middle, no two thumbs of a child. `HUMAN.md` H05.
- It does not know if a game is fun or a picture beautiful. H04 and H06.
- It listens to recordings with a sound model that hears missing vowels and wrong words. It does not hear a cold or strange voice. H03. New recordings need the F5 machine (`docs/VOICE.md`); GitHub only checks that each file is one that was listened to.
- The simulated children are honest and patient. Real ones are not always.

## Independent engineering checks

`independent-storage`, `independent-players`, `independent-journeys`, `independent-road` and `independent-update` use synthetic profiles in both browser engines. Missing browser coverage is incomplete. The deep probes `independent-runner`, `independent-delivery` and `independent-reward` challenge the runner with disposable bad results and site copies. Use `node quality/run.mjs full --only independent-*` to select all the independent checks. The frame simulator advances the actual loading cover before sending input. Keep the game transcript intact when investigating. A normal win, a controller win and a blind test are separate cases.

QUICK exercises normal play at every level of a selected shared game and the additional stress, wrong, blind and controller cases at levels 1, 5 and 10. The shared pack and picture preparation affect all games. An unavailable comparison base also widens selection. `sim-journey` checks eight simulated days across all 27 profile/model pairs, including the first weekly road change. The full-year simulation remains in DEEP.

`--site` compares the served files to a separate production build from the checkout. It may build that reference once. It leaves the supplied folder alone. A changed source, changed expectations or a mutated site during execution prevents new results from being cached.

## The start page and the tests

The game asks "¿Cómo te llamas?" on a new phone and "¿Quién juega?" at every start. `quality/direct.cjs` is loaded before every test and takes it past that page. A check that is about players carries `people: true` in `checks.mjs` and meets the real start (`names`); one scene can do the same by setting `window.__palDirect = 0` before the page opens (`first-minutes`). By hand: `node -r ./quality/direct.cjs scripts/inspect/<test>.cjs`.
