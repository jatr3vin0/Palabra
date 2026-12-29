# Independent B experiments

The [report](../../../docs/INDEPENDENT-B.md) defines the questions, limits and results. Everything runs from the repository root in a disposable checkout. The tested application is `89e9aadae7d0c805518129e42e02b81b56262c6e`. These are standalone diagnostics. There is no registration in the shared suite.

## Check receipts without rerunning simulations

```sh
D=scripts/inspect/independent-b
O=docs/independent-b-evidence
python3 "$D/verify.py"
```

Python 3, standard library only. The check compares five rerun baselines column by column, recomputes key totals and verifies an independent binomial calculation. Its expected values refer to the committed evidence. Running the browser scripts again can replace traces and selected screenshots. Use another disposable copy to retain both.

## Run the models

Node 24 and Bash. Dependencies can also be resolved from the normal project tree. The isolated install used here was confined to the ignored dependency directory under `$D`.

```sh
npm install --prefix "$D" --no-save --no-package-lock --ignore-scripts --no-audit --no-fund \
  esbuild@0.27.4 react@19.2.4 react-dom@19.2.4 tailwindcss@4.1.18 @tailwindcss/vite@4.1.18 vite@7.3.1
for t in players recall transfer credit hour exam
do
  file="$t"
  if [ "$t" = exam ]; then file=exams; fi
  node "$D/run.cjs" "$t" > "$O/$file.json" || exit 1
done
node "$D/run.cjs" schedule {five,six,eight,teen,adult,struggle,return}:1:77 > "$O/schedule.tsv"
node "$D/run.cjs" schedule {five,six,eight,teen,adult,struggle,return}:{0.6,1.6}:77 {five,six,eight,return}:1:205 > "$O/sensitivity.tsv"
node "$D/run.cjs" schedule {five,six}:1:77:early {five,six}:1:77:aid {five,six,struggle,eight,return}:1:77:oldest > "$O/variants.tsv"
node "$D/run.cjs" schedule --detail {five,six,struggle,eight,return}:1:77:{base,reserve} {five,eight,teen,adult}:1:77:strict six:1:205:reserve > "$O/follow.tsv"
```

`run.cjs` bundles in memory. `model.mjs` imports the real store, game definitions and Session. It mirrors the two Meet queues including shuffling, effective choices, first scoring, hand-guided corrections and return of misses. Only `rotate=true` changes queue selection. The model omits clock-driven help, art loading and the physical scene. An empty scene exercises the actual draw, scoring and finish code. Host wrappers, real hazards, animation delays and menus are outside that estimate. The calendar is UTC, starts 4 January 2027, and advances explicitly. Each seed restarts the store and engagement history.

* `players.mjs` separates sensory tokens from positions. Only the scorer resolves the correct position, except to carry out an explicit guided action. `recap` includes unassisted retries. `samples` arrays hold visit, host, box, right, wrong, learned flag, album peak, retention count and second host flag for derecha. `firstOpen=0` means never. `spacing=true` means eight days between starts.
* `recall.mjs` studies the refill rule and the absence threshold. `witness` holds ID, box, right, wrong, peak and retention count. `shownOnly` requires a correct check after re-presentation and no successful unrefreshed earlier review in the logged history. `credit.mjs` isolates explicit aid, warmed checks and retry behavior.
* `transfer.mjs` joins 39 selected spellings to presentations, prompt modes, paths, sentences and exact exam keys. Road and sentence probes use separate histories. `hour.mjs` estimates two illustrative itineraries from assumed session lengths. `exam.mjs` computes the distribution over independent choices and skill floors. Its interventions operate on label sets only.
* `schedule.mjs` accepts `profile:memoryScale:seed[:policy]`. The profile table gives expected weekly attendance, packs per visit, print access, guess probability, initial half-life, strengthening factor, initial inventory and zero-based absence windows. `newIDs` excludes starting cards. `asks` includes lesson questions, prompts and retries. Cue kinds group by picture, English meaning or spelling. Host, foil, position and cue counts are per word. `repeats` are further asks within a pack. `p95Reps` is the descending rank at floor(0.05 × word count). `cold` is a first question this pack without a presentation and at least two viable options. `delayed` also requires 24 hours since last contact in the model. Neither guarantees an independent answer. `avgLateDays` conditions on overdue cold returns. `due` includes graded cards due as of snapshot time. `late7` and `late30` require strictly more than that many days past due. `ungraded` has zero right and wrong. `stalled` is its subset with no cold probe. `unplayed` and `missedNew` flag absence of a game attempt in the introduction pack and lack of a clean first answer, respectively. They can overlap. `hours` counts simulated presentation, response and transition time only. `peak4Plus` is the album peak, while `strong` is current scheduler status. Hard/easy are fixed random assignments for memory sensitivity.
* `oldest` tries the oldest positive due time beyond seven days in the last replaceable slot. It is a preliminary ordering probe with a clash check. `reserve` counts ungraded waits from introduction, uses 30 days and additionally checks calendar pairs. Both reuse only previously presented forms and leave refreshers alone. Neither is a production-ready planner. `strict` strengthens only remembered answers. `aid` models taking help on a repeat in Meet. `early` restricts entry to route index 1.

## Browser observations

Use Playwright resolvable by Node and Chromium at `/usr/bin/chromium` or set `CHROME`. Start `node "$D/serve.mjs"` in another shell at the project root. It builds `quest.html` in memory and serves only on `127.0.0.1:8218`. Use a fresh browser for each script. No player profiles, remote writes or persistent saves are required.

```sh
node "$D/opening.cjs"
node "$D/train.cjs"
node "$D/train.cjs" --wagons
node "$D/cues.cjs"
node "$D/seats.cjs"
node "$D/retake.cjs"
node "$D/retake.cjs" --green-only
node "$D/motor.cjs"
node "$D/motor.cjs" 12 --jitter
```

Opening and train taps are supervised setup and observation, independent of the decision policies. `wagons.cjs` receives tile lengths, screen locations and sign color in a separate game phase. `cues.cjs` draws six native cells and compares the rendered samples. `seats.cjs` logs card state only after a tap. `retake.cjs` reads labels from the canvas drawing calls and visible green feedback pixels. It advances virtual time. `motor.cjs` uses the live scenes and their input methods at 60 updates per simulated second. A player can aim at a visible picture or choose a random position. `over=0` means censored. The complete scenes run synchronously, so browser audio and human timing are outside those estimates. The browser can vary the shuffle, wall clock, first color pilot and receipts across runs.

For the changed opening recording, stop the base server and run these in separate shells with that commit already fetched. The server reads changed source and public assets from Git in memory. No branch switch is needed.

```sh
REV=c23bd5cd8a546f7a397fb4f0a335e9f119b682a2
node "$D/serve.mjs" "$REV"
# In the second shell, after assigning D and REV
node "$D/opening.cjs" "$REV"
```

`comparison.json` is the second opening trace. It also logs requests for the two candidate narrator clips. Stop the local server after testing.
