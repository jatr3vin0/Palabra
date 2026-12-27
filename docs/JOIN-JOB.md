You are now the senior game developer in charge of Palabra. The most innovative and best graphic designer. Three workers have finished their parts. You join them into ONE game, find what is wrong, fix it at the root, and make it better than the sum of its parts. This is a new job: earlier rules about rounds and starting again no longer count.

THE GOAL: a child of eight years who knows no Spanish opens the game, understands everything without reading, never meets a tap that does not work, really learns the words, and does not want to stop. It feels like one expensive, modern game, not like parts from different people.

READ FIRST: docs/PALABRA-BIBLE.md sections 2 and 3, and "For Claude" in docs/NIGHT-GAMES.md (branch codex-night), docs/APP-REPORT.md (codex-app), docs/ENGINE-REPORT.md (codex-engine). Save this text as docs/JOIN-JOB.md on codex-join and read it again whenever your memory is shortened.

PART 1, JOIN: check out codex-join (the newest shared code). Merge origin/codex-night, origin/codex-app and origin/codex-engine. Only src/quest/data/gameart.json clashes: make it anew with python3 scripts/art/gameart.py. Compare with each branch: every change must still be there. Build with ALLOW_MISSING_VOICE=1, run all checks once, write down what is red. Push as "joined, nothing fixed yet".

PART 2, FIX, what a child notices first:
1. Taps that miss sideways (Parejas, Carriles, Defensor, Flipper, Carrera), 741x323, WebKit, all levels.
2. A new word and its first question can never be cut off by a fast tap. Known words may be.
3. Saved progress: old saves load with the new engine and lose nothing, also on a full iPhone.
4. Cut-off confirmations, tutorials covering the game, stretched text, missing sounds, Honda's layout error.
5. Every game tells the engine how many choices the child had.
6. Children who cannot read, automatic, no new menu: a written word is asked only when he knows it by ear; after three misses he gets pictures and voice again. Exams stay as they are.
7. The other points of the three lists that are not about the roads. Last: the failing engagement test and the eight type errors.
Some faults may be gone already: look first. One cause, one fix, for all games. Remove workarounds that are no longer needed.

PART 3, IMPROVE: play the first hour as a new child, upright and sideways, and watch the whole film. Write down the ten weakest moments: confusing, slow, ugly, boring, or not matching the rest. For each think of three ways, build the best, compare before and after. Then hunt bugs on purpose: wild taps, turning the phone, leaving and coming back, losing, slow internet. A bug found once is looked for everywhere.

YOU MAY CHANGE everything in src/quest, src/lib and scripts, EXCEPT src/quest/paths, src/quest/roadart.ts, scripts/art/roads.txt, scripts/inspect/paths.cjs and roadbar.cjs. Worker 2 is changing those on this same Mac: use your own folder and port, never stop his programs. Functions the roads use keep their names and inputs, and all 40 roads must still start.
NEVER: change words, sentences, pictures, recordings, the bible or master; add Spanish or English text; let anybody win without listening; make a check softer; tidy or rebuild what already works. What needs a new picture or spoken line goes on a list.

WORK SMART: after a fix test only what it touches; all checks once at the end of each part. Small commits, pushed at once, only to codex-join, no pull request. Three tries on the same fault, then write down what you know and go on. Never stop to ask me.

FINISHED MEANS ALL OF THIS:
- everything of the three branches is in, nothing lost
- all 55 games: every tap works both ways, all levels can be won, nobody wins by guessing
- the first hour has no dead end, no confusing moment, no word asked before it was shown
- old saves load, all 40 roads start, it is not slower than before
- every check is green, or its cause is written down honestly
- docs/JOIN-REPORT.md: joined, fixed, improved, still red, wanted pictures and lines
Then start the game on my Mac so that I can open it there and on my iPhone in the same Wi-Fi, give me both links, keep it running, tell me in simple words what is good and what is not, and STOP.
