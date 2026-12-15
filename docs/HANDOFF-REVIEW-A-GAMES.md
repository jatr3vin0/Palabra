# HANDOFF — Builder B: review and upgrade Builder A's 15 games

Owner's request: Builder B (who finished the other 40) now looks at Builder A's 15 games and **upgrades what can be upgraded**. This file replaces the old "do not edit these files" rule in `HANDOFF-GAMES.md §1b` for exactly these games.

## 0. Where to work
* Branch **`games-integration`** (already contains `palabra-rebuild` + all of `games-b`, 55 games registered, `tsc` clean). Create your branch from it: **`games-b-review`**. Never merge to `master`; never push to `palabra-rebuild`. The owner play-tests, Builder A reviews, then it merges.
* On `games-integration` the shooter files `shmup.ts` / `shmup2.ts` are **your versions** (Builder A's earlier fixes were dropped on conflict). Check that the 15 shooter-type games still pass the bot there.
* Read first: `docs/PALABRA-BIBLE.md`, `docs/HANDOFF-GAMES.md` (contract §2, §2b, Definition of Done §5), this file.

## 1. The 15 games and where they live
| game | file | what it is |
|---|---|---|
| aventura | `platformer.ts` (+ world map in `QuestApp.tsx`) | Mario-style platformer, word gates, 4 worlds |
| carrera | `arcade.ts` | the road race / lane runner |
| deletrea | `brain.ts` | spell the word letter by letter |
| frases | `brain.ts` | build the sentence |
| parejas | `brain.ts` | memory pairs |
| conecta | `brain.ts` | drag-match picture ↔ word |
| bandejas | `brain.ts` | sort into bins (you already touched this one) |
| bloques, columnas, pildoras, gemas | `puzzle.ts` | Tetris / Columns / Dr. Mario / Puzzle Fighter; a 4-card gate chooses the next piece |
| burbujas | `burbujas.ts` | bubble shooter |
| barriles, tuberias, comando | `retro.ts` | Donkey Kong / Mario Bros. / Metal Slug |

## 2. Honest weak spots (start here)
1. **Art is mostly flat shapes and emoji.** Puzzle pieces, barrels, turtles, robots, platformer enemies: replace with drawn canvas sprites, add squash/stretch, particles, screen shake, clear hit feedback, `ctx.sfx` cues. Keep it adult-friendly (cartoon "poof", no blood).
2. **Controls on a phone with a thumb.** `puzzle.ts`: drag sideways + tap to rotate + release to drop is cramped; try on-screen buttons / better thresholds. `retro.ts` barriles: prizes are collected by *tapping* them when close (walking/jumping past never answers) — judge whether that is intuitive. `burbujas`: aim by tap — add an aim guide.
3. **Level ramp.** Only speed/goal change with level. Add a real ramp with `ctx.level` (new hazard at 4/7/10, tighter gaps, more enemies) the way you did for your 25.
4. **First-time clarity.** Is it obvious within 5 seconds what to do and that the spoken word is the answer? Does the prompt bar word the task right for each game?
5. **Round length / softlocks.** A round should end in 30–90 s at level 1; a wrong word must never soft-lock.
6. **Performance.** 60 fps on a mid phone, no per-frame allocations (burbujas grid, puzzle rows, retro enemy lists).

## 3. Hard rules (do not break)
* Learning contract (HANDOFF §2): words only via `ctx.round` / `ctx.item`; answers only via `ctx.answer`; hazards via `ctx.hurt` (never marks a word wrong); pace × `ctx.speed`; `hint()` and `solve()` implemented. **Do not change `srs.ts`, `store.ts`, `engine.ts` semantics, `missions.ts`, `kits.ts` or the word data.**
* Wrong card/creature/prize = lose a life and the word comes back; only the right one advances (this is the rule the 8 new games follow).
* **Every new spoken line costs a voice batch.** Keep new `howto`/prompt text to a minimum and list every new/changed line in your report. Spoken text lives in `spoken.ts` / game `name`+`howto` — never inline in components.
* Adult-friendly; no childish games; no trademarks or copied art/music.

## 4. Test and deliver
1. `npx tsc --noEmit 2>&1 | grep '^src/'` empty.
2. `ALLOW_MISSING_VOICE=1 bash scripts/build-static.sh`; `(cd dist-quest && python3 -m http.server 8123 &)`; `NODE_PATH=$(npm root -g) node scripts/qa/game-bot.cjs <id>` must print `FINISHED` with `progress == goal`, no page errors, for **every one of the 15** (fresh page per game; run on an idle machine).
3. Screenshot before/after for each game you change.
4. Deliver on `games-b-review`: small commits per game, plus a short report `docs/REVIEW-A-GAMES-REPORT.md` — per game: what you changed, what you chose **not** to change and why, new spoken lines, remaining issues.
5. Builder A reviews the diff game by game; the owner then play-tests on the phone preview.

## 5. Known state at hand-off
* Builder A's last full bot pass (older build): 38/40 listed games finished; **comecocos** is flaky for the bot (yours); everything of A's passed.
* `games-b` notes: `docs/REQUESTS-B.md` — three of its items are still open for Builder A (shooter prompt text, `Session.level` on `GameCtx`, audio level flags); Builder A handles them, not you.
