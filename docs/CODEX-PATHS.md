# JOB: the 40 roads ("El Camino"), every task fair, clear and fun

Read this file whole before you touch anything, and **read it again every time your memory is shortened and before each new road**. Nobody is there to answer. Never stop to ask: decide, write down why, go on.

**This is work for many hours: 40 roads, 976 tasks, in four rounds. Do not stop after some roads to report, do not stop when the tests pass.** Quality first, then the next road. You are finished only when you are stopped, or when section 9 is done to its last line.

## 0. What this is

Palabra is a free game for families that teaches **Mexican Spanish** to people who know none, on the theme of *The Pilgrim's Progress*. The journey has 40 roads (platform and running levels, 24 or 25 tasks each). Each task has one Spanish word. Between the roads the player plays 55 arcade games; another worker has those.

**Why you are here.** The owner played road 20 on his iPhone: the word *vende* (sells) stood on the bar, a tulip and a magnet lay on the road, and he was knocked back again and again. The hidden sentence was "La tienda vende imanes" (the shop sells magnets): he had to guess the magnet from that AND press the hand button. His words: "How is a magnet and a hand motion vende? Makes no sense." He is right. It is not one place: of the 591 choices on the roads, a great part (nearly all from road 10 on) has a right thing that has nothing to do with the word. All of them are listed in `docs/ROAD-CHOICES.md`.
Our test never saw it, because it replays a recorded solution. So a green test proves nothing about this: **you must look with the eyes of someone who knows no Spanish.**

**What the owner likes:** big, clear, modern pictures; more pictures than writing; dramatic effects; things to do, not things to read; one glance and you know what to do. **What he dislikes:** being knocked back without knowing why, long lines, things that look alike, small figures, words covering the play, the same fault coming back in another road. "When we do an update, I don't want it to just update one level or one game, but every level, every game, and every path."

## 1. Two folders, two branches

The roads and the app live in the same repository, on different branches:

```
git clone <this repo> app && cd app
git checkout codex-paths-app                       # the app (made from path-link)
git worktree add ../roads codex-paths              # the roads' own source (made from path-doors)
bun install
```
- `../roads/road-game/camino/` = the roads: `paths/00.ts … 39.ts` (the tasks; road 1 = `00.ts`), `route.ts` (roads that run away from us), `side.ts` (roads seen from the side), `host.ts` (what is said, when), `coach.ts` + `coach-lines.ts` (the short spoken lines), `side-view.ts`, `scene.ts`, `art.ts`, `feedback.ts` (drawing), `journeys/NN.mjs` + `journeys/controls.json` + `replays/` (recorded solutions).
- `app` = where a player meets them: `src/quest/paths/` (`link.ts` = the meeting point with the learning engine and the voice, `PathGame.tsx` = the page around the road with the word bar), `src/quest/roadart.ts` + `scripts/art/roads.txt` (which painting each thing has).
- After every change in the roads: `bash scripts/build-paths.sh ../roads` (run in `app`) makes `src/quest/paths/road.gen.mjs`. Never edit that file by hand.

**Yours:** the whole folder `road-game/camino/` on `codex-paths`; on `codex-paths-app` only `src/quest/paths/`, `src/quest/roadart.ts`, `scripts/art/roads.txt` with what `python3 scripts/art/roads.py` makes from it, `src/quest/data/path-lines.json` (made by the build), `scripts/inspect/paths.cjs`, `scripts/inspect/roadbar.cjs`, new inspectors of your own `scripts/inspect/road-*.cjs`, `docs/PATHS-REPORT.md`.
**Not yours, never change:** everything else. The 55 games (`src/quest/games/`) belong to another worker who is busy right now on `codex-night`; the engine, the voice, the words, the pictures, `docs/PALABRA-BIBLE.md` belong to Claude (AGENTS.md asks you to update the bible: not this time). If something there is wrong or lacking, write it in `docs/PATHS-REPORT.md` under "For Claude" (file, line, how to see it, what you suggest) and go on.
Claude does not touch your files until you are finished. Push only to your two branches, never to another one, no pull request, no force push, bring in nothing from other branches.

**No new Spanish text, spoken or written, and no English.** Every line needs a recording and you cannot make one. Lines you may use, letter for letter: the keys of `clips.narrator` in `public/voice-clips/manifest.json`, and every word of the word list. If a road badly needs a line that does not exist, solve it with a picture, a movement or a sound, and write the line under "Lines wanted" with its English meaning.
**Art:** only the paintings we have (`docs/sheets/things-1.jpg` to `things-4.jpg`, `bg.jpg`, `cast.jpg`; look at them first), and the painted picture that every word already has. No emoji, no flat shapes as art. What is missing goes under "Pictures wanted". No new packages.

## 2. ROUND ONE: the rule for all 40 roads at once (shared code, not road by road)

**THE RULE: at every choice the right thing shows the picture of the asked word itself.** The player hears *vende*, sees on the bar the picture of *vende* the first times, and on the road stand two pictures: *vende* and another one. He goes to the one he heard. Nothing else has to be known.

How (this was thought through; do it better if you find better, but keep the rule):

1. **Is the thing itself the word?** Go through `docs/ROAD-CHOICES.md` and decide for each of the 591 by eye. If the painting of the thing clearly means the word (*leche* = milk, *casa* = house, *campana* = bell, *perro* = dog, a number, a day on a sign) it stays as it is. Put the list of these in one table in the source (road, task). Be strict: *vaca = leaves*, *perro = whistle*, *médico = hospital* are not the word.
2. **Everywhere else both things become word cards:** a painted card or sign standing (or hanging) at the thing's place, big enough to read at a glance (about 90 pixels on the glass when he has to decide), with the word's own picture on it. The right card shows the asked word, the wrong card shows **another word's** picture. The two cards look exactly alike apart from the picture: no colour, size, glow or movement may give the answer away.
   - The other word: the wrong thing's own word if it is one the list knows (tulip = *flor*; `word:` lines in `scripts/art/roads.txt`), otherwise a word the player has met before on the journey. Never one that `clash()` (`src/quest/clash.ts`) refuses, and never two pictures that look alike. It must be the same card for the same task every time he tries again, but may be another one the next time he walks the road.
   - `linkPath()` in `src/quest/paths/link.ts` already gives `pics` (word → its picture) to the page; `drawPic` in `src/quest/pictos.ts` draws it and `picReady` says whether it has arrived. The roads ask the app to draw through `painter` (`road-game/camino/art.ts`, `src/quest/roadart.ts`): add one function there, for example `painter.card(...)`. The simulation does not change, so the recorded solutions stay valid.
   - Only the picture is changed, not the thing: when he has chosen right, the card turns over with a sound and **becomes the thing** (the magnet), which he then uses as today. Now the full sentence of the task may be said, if it is recorded ("La tienda vende imanes."): now it makes sense, because he sees it.
3. **Never two questions at once.** On the roads that run away from us he must not be stopped at the RIGHT card because he did not press the hand button. A `press` (or any other button) that belongs to a choice happens by itself when he runs into the right card; his figure does the movement. Pressing it is still allowed. A `jump` at a choice: the card stands where the jump begins, so that choosing comes first and jumping second. The hand button is for the steps after the choice, where it glows and shows its picture.
4. **Never knocked back without knowing why.** Look at `answerBlock`, `actionBarrier`, `block`, `loseAnswer` in `route.ts` and `down`, `rejectAnswer`, `refused` in `side.ts`:
   - He stands between the two cards: he waits softly in front of them (no crash, no shake, no lost heart), both cards rock a little, the word is said again after about 3 seconds.
   - He takes the wrong one: it costs a heart (it must always cost something), the wrong card falls, the right card lights up, the word is said, and he may go on through the right one. Never a second heart for the same word without a new choice.
   - He misses a jump or a button: the picture of what to do stands large beside him, and he gets another try at once.
5. **The bar says what the road wants now.** At a choice: the picture and the word, nothing else. For a step after it: the picture of the action and of the thing, said once, before he gets there.
6. **THE NEW TEST, `scripts/inspect/road-fair.cjs`:** a player who knows no Spanish. He may use only what the glass shows and what was said: the asked word, the picture on the bar, the pictures on the road (compare picture with picture, never the simulation's data). He takes about 0.4 seconds to react. He must win all 591 choices on all 40 roads upright and sideways. A second player who takes any card without listening must lose hearts on every road. Print every task that fails with a photo. This test must be 0 at the end of round one and stay 0.

Push round one as soon as it is whole and proven on all 40 roads. **It is the most important thing of the whole job.**

## 3. ROUND TWO: road by road, 1 to 40

Start at road 1 (`00.ts`): the first ones are what a beginner meets first, they must be the best. For each road:

1. **Look first.** Photograph the road from end to end at the owner's phone size (section 5), upright and sideways, and look at every picture. Write down what you see.
2. **Ask at each of its tasks:** Would a person who knows no Spanish know what to do, half a second after looking? Does what he does fit the word or the story (carry the bread to the hungry, open the gate)? If the action has nothing to do with it, choose a better one from those the road already knows (`Move` in `route.ts`, the `case` list in `side.ts`), or drop the extra step.
3. **Is it fun?** No stretch longer than about 6 seconds without something to do; never the same action more than twice in a row; each of its sections has its own idea; near the end one big moment (a chase, a fall, a monster of the book) with sound and effects; the end feels like a reward. Difficulty climbs slowly: road 1 forgives nearly everything.
4. **Space.** The hero is big and never covered by words or cards, everything he needs stands where the thumbs do not hide it, nothing overlaps, holes look like holes, people and things stand on the ground and have the size they have in life.
5. Mend it, photograph it again, look again, test (section 6), write its lines in the report, commit, push, next road.

The words of a road and their order stay as they are. If you change where things stand or how something is done, the road's recorded solution must be made anew (section 5), and only by a run that plays fairly.

## 4. The laws (each was broken once and cost us a day)

1. It cannot be won by ignoring the word. A wrong answer always costs a heart (or a shield).
2. The right answer is never marked before he acts: not by a glow, an arrow, the coins on the road, the button or the text on the bar ("Derecha →" beside the word gives it away). After a mistake, or with a hint, it may be shown.
3. More pictures than words. Nothing written that cannot be heard. No sign without its picture.
4. The hero looks where he goes, his legs stand still when he stands, his helmet and sword are never cut off, every action is seen on him. The same hero (boy or girl, with his armor) on every road.
5. Both ways of holding the phone fill the glass; turning it in the middle loses nothing; no picture is ever stretched.
6. One or two thumbs, never a keyboard.
7. Scenes melt into each other, nothing jumps.
8. Never make a check softer and never teach a test player a trick a child does not know, so that a road passes.
9. A fault found on one road is looked for on all 40 and mended in the shared code.

## 5. Build, play, look

```
bash scripts/build-paths.sh ../roads
ALLOW_MISSING_VOICE=1 bash scripts/build-static.sh         # some new recordings are still on their way, that is not yours
(cd dist-quest && python3 -m http.server 8123 &)
QUEST_URL=http://127.0.0.1:8123/ PATHS=../roads FRESH=1 DPR=1 START=100 COUNT=8 node scripts/inspect/paths.cjs 19 p /tmp/v 500
```
The last line photographs road 20 (counted from 0: `19`) upright (`p`, 393×750; `l` = sideways, 741×323), 8 pictures from frame 100, one every 500 ms, as a player who knows nothing yet (`FRESH=1`). `TOUR=16` = 16 pictures spread over the whole road. The top of the file explains the rest.
In the page: `__quest.closeAll()`, `__quest.path(19)` starts road 20, `__quest.save().gender = "girl"`, `__quest.learn(0)` = the words of the first stop are known, `__path.run.debug()` = inside the running road.
The owner plays on an iPhone: test in WebKit too (Playwright; if you cannot install it, say so in the report).

Recorded solutions: `journeys/NN.mjs` (NN = road counted from 1) plays the road's journey, `node journeys/record.mjs` writes `journeys/controls.json` for all of them, `replays/<road from 0>.gz` holds the keys frame by frame, used by `paths.cjs`. Look at how the three belong together before you change the first road, and write it down for yourself in the report.
Spoken lines: after any change of a line `node coach-list.mjs` writes `COACH.json`, `node build.mjs --check-strings` checks `STRINGS.json`. Every line in both must be a key of `clips.narrator` in the manifest (or be on the list of missing ones that was there before you began: save that list first).

## 6. Prove it

After every road (in the app folder; `K` = the road from 0):
```
bunx tsc --noEmit -p . | grep "^src"                                          (must print nothing)
node scripts/inspect/road-fair.cjs K p        and l                           (must be 0)
FRESH=1 PATHS=../roads node scripts/inspect/paths.cjs K p        and l         (whole road won; CUT 0, OLD FIGURE 0, EMPTY SIGN 0, ACTION NOT SEEN 0, hero never covered)
```
and in `../roads/road-game/camino`: `npm test`. If one of its tests was already red before you began, write that down on the first day and do not count it as yours. Slow tests: two at the same time, not more.
**Then look at the pictures yourself.** A passing test is not a good road.

## 7. Save

One commit per road in each branch it touches, pushed at once: "road 20: word cards, chase at the market". The roads first (`codex-paths`), then the app with the freshly built `road.gen.mjs` (`codex-paths-app`). So nothing is lost if you are stopped, and the two always fit together.

`docs/PATHS-REPORT.md` (on `codex-paths-app`) begins with one table of all 40 roads (rounds one to four ✓, last commit), so that you know where you are whatever happens to your memory. Below it for each road: what was wrong, what you changed, what you are still not happy with, tasks failing before and after. Then "Lines wanted", "Pictures wanted", "For Claude". **Honest beats complete.** Never write "done" for something you did not see with your own eyes.

## 8. When round two is done: go on

**ROUND THREE: play all 40 roads as a person.** A player who sees only the glass and hears the voice, reacts in 0.35 seconds, gets one word in five wrong and misses one jump in ten. Every road from 1 to 40, upright and sideways, boy and girl, without armor and with. Write down for each: won or lost, seconds, hearts left, longest time in which nothing happened, every place where he stood still not knowing what to do. A beginner must win road 1 with that play, and lose road 40 without armor now and then. Mend what you find, in the shared code when it can happen elsewhere.

**ROUND FOUR: all 40 side by side.** Make one sheet of photos of each road and look at all 40 together. Which ones are the weakest? Mend the ten weakest until they are as good as the best.

## 9. The end

1. Build both from a fresh clone of your two branches and run section 6 on all 40 roads both ways.
2. The report's table is complete, the three lists are written, nothing is unsaved.
3. Last message to the owner, in simple words without technical terms: how many roads are finished in which rounds, what is new that he will notice, what is not good yet. Name the last commit of both branches.
