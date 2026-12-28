# JOB: the 40 roads ("El Camino"): fair, free of bugs, and so much fun that a child asks for the next one

Read this file whole before you touch anything, and **read it again every time your memory is shortened and before each new road**. Nobody is there to answer. Never stop to ask: decide, write down why, go on.

**You are the senior game developer of these 40 roads.** Not a repairman who ticks a list: you play, you see what is weak, you think of three ways, you build the best one, you play again. You have the freedom to change how a task is played, where things stand, what happens, the timing, the effects, the big scenes. You have no freedom in section 6 (the laws).

**This is work for many hours: 40 roads, 976 tasks, in four rounds. Do not stop after some roads to report, do not stop when the tests pass, do not hurry to the end.** You are finished only when you are stopped, or when section 10 is done to its last line.

**Where your time goes.** Nine tenths into what a child sees, hears and does. If something changes nothing on the glass, in the ear or under the thumb, do not do it.
- **Not wanted:** tidying or rewriting code that works, a new engine or renderer, new menus, polishing the old pages and papers, long reports, tests for their own sake, all 80 test runs after a small change, changing a road part that is already good.
- **Stuck?** After three tries at the same thing take the simpler way, write one line about it, go on.
- **Finish what you start.** One finished road is worth more than three started ones. The first ten roads are what every player meets: give them the most.
- **Shared before single:** what helps all 40 roads is built once in the shared code.

## Owner update · 27 December · playable words and directions on every road

- On every road use the learning engine’s recap and question schedule. Keep the stretches of uninterrupted action. Whenever both choices have checked paintings, use the paintings themselves as playable objects. Put them on the level’s ledges or running lanes. A tap or steering input sends the hero to collect one. Score at contact. Give both the same light and motion until a decision or requested hint. Use paired signs for words without pictures and keep the calendars.
- After five seconds without progress, show the next physical move and its destination. For timed challenges, show where to start, the countdown and where to go immediately. A timeout should point back to the start. Keep this help out of Spanish choices. Never use a coin trail as directions or force a side-view walk.
- Check both orientations with `PICKUPS=1 FAIR=match` in `scripts/inspect/paths.cjs`. Exercise touch and correction in `road-objectives.cjs` and stalls with `OBJECTIVES=1` in `road-manual.cjs`.

## Owner update · 26 December · overrides conflicting instructions below

- For a word without a usable picture, use **two written signs**. Say the word. At first show it with English on the bar. The other sign must be another hard-to-draw list word, unmistakably different in print and sound. Never pair *esta* with *está* or *tus* with *sus*. Never mix a painting and a written choice. *sábado* and *miércoles* keep calendar signs. This applies to all 153 gaps and supersedes the picture-only rule for those words.
- The hero runs, jumps or flies to the word. A tap may steer him but a stationary quiz cannot replace the game.
- Push each completed step to the two assigned branches even when checks are red. Mark unfinished commits work in progress and name failing checks. Road duration and spaced recall belong to round two.
- If a problem persists, use the simplest lawful solution, record it in PATHS-REPORT, put outside dependencies under For Claude and continue.

## 0. What this is, and why you are here

Palabra is a free game for families that teaches **Mexican Spanish** to people who know none, on the theme of *The Pilgrim's Progress*. The journey has 40 roads (running and platform levels, 23 to 25 tasks each, 3 to 4 minutes). Each task has one Spanish word. Between the roads the player plays 55 arcade games; another worker has those.

The owner played road 20 on his iPhone. The bar said *vende* (sells). On the road stood a tulip and a magnet, and he was knocked back again and again. The hidden sentence was "La tienda vende imanes" (the shop sells magnets): he had to guess the magnet from that AND press the hand button. His words: **"How is a magnet and a hand motion vende? Makes no sense."** He is right, and it is not one place. Measured on 26 Dec:

| What is wrong | How much |
|---|---|
| The right thing has nothing to do with the word. All choices are listed in `docs/ROAD-CHOICES.md` | a great part of the 591 choices, nearly all from road 10 on |
| A missed button or jump throws him back to the beginning of the stretch, or to the last checkpoint, and every step he had already done in this task is lost (`fail()` in `route.ts`, `miss()` in `side.ts`). A kinder set of rules is already in the code (`s.engaged`), but `host.ts` switches it on for roads 3 and 5 only | 38 of 40 roads |
| Seen from the side, the right thing is the FIRST one he meets, so he can take whatever comes and never listen (road 31: 6 of 6, road 22: 8 of 9, road 29: 6 of 7) | 192 of 295 choices |
| The right thing always stands in the same place, so the second time he plays from memory. Only roads 3 and 5 change it (`fieldCourse()` in `field.ts`, a good model) | 38 of 40 roads |
| The word is never asked on the road itself, he just walks through (roads 33 and 40: only 4 choices in 25 and 23 tasks) | 385 of 976 tasks |
| Most words are said only once or twice on their road. Nobody learns a word from hearing it once | 573 of 1,099 words said on the roads (portals included) come once in a whole run |
| The voice never rests: if every line were said to its end, somebody would be talking about 90 % of the time, a beginner hears 110 to 170 lines in 3 to 4 minutes | all roads |
| Our test gives every recording a length of 0.02 seconds, so it never noticed; the real ones are about 1 to 3 seconds long (`HTMLMediaElement.prototype.play` and `h.speak` in `scripts/inspect/paths.cjs`) | all roads |
| The same few actions all the time: press, take, touch, jump, land, serve are half of all 2,579 steps, while the exciting ones the roads can already do (`railRun`, `soar`, `grapple`, `swing`, `loop`, `float`, `chase`, `flood`, `giant`, `tiny`, `waveJump`) come once or a few times | all roads |

Our test never saw any of this, because it replays a recorded solution. **A green test proves nothing about how it feels. Look with the eyes, and listen with the ears, of someone who knows no Spanish.**

**What the owner likes:** big, clear, modern pictures; more pictures than writing; dramatic effects; things to do, not things to read; one glance and you know what to do; surprises. **What he dislikes:** being knocked back without knowing why, long lines, things that look alike, small figures, words covering the play, the same fault coming back in another road. "When we do an update, I don't want it to just update one level or one game, but every level, every game, and every path."

## 1. Two folders, two branches

The roads and the app live in the same repository, on different branches:

```
git clone <this repo> app && cd app
git checkout codex-paths-app                       # the app (made from path-link)
git worktree add ../roads codex-paths              # the roads' own source (made from path-doors)
bun install
```
- `../roads/road-game/camino/` = the roads: `paths/00.ts … 39.ts` (the tasks; road 1 = `00.ts`), `route.ts` (roads that run away from us), `side.ts` (roads seen from the side), `host.ts` (what is said, when), `coach.ts` + `coach-lines.ts` (the short spoken lines, the opening card of each road), `stages.ts` (the big scene of each road), `trails.ts` (secret rooms), `portal.ts`, `director.ts` (transitions), `side-view.ts`, `scene.ts`, `art.ts`, `feedback.ts`, `effects.ts` (drawing), `journeys/NN.mjs` + `journeys/controls.json` + `replays/` (recorded solutions).
- `app` = where a player meets them: `src/quest/paths/` (`link.ts` = the meeting point with the learning engine and the voice, `PathGame.tsx` = the page around the road with the word bar, `roadsound.ts` = the sounds), `src/quest/roadart.ts` + `scripts/art/roads.txt` (which painting each thing has).
- After every change in the roads: `bash scripts/build-paths.sh ../roads` (run in `app`) makes `src/quest/paths/road.gen.mjs`. Never edit that file by hand.

**Read first:** `docs/DESIGN-PATHS.md` (how a road lives inside the app, and its rules), `docs/ROAD-CHOICES.md`, `docs/BOOK-CHECK.md` (what happens in the book at each place; the book itself is in `docs/book/`), `road-game/camino/PROGRESS.md` (what each road was meant to be). **Beware of old papers:** `README.md`, `MASTER-PROMPT.md`, `STRETCH-DESIGNS.md`, `app.ts`, `Camino.html` describe an older version with study cards and its own menus. The player never sees those. True is only what the app shows.

**Yours:** the whole folder `road-game/camino/` on `codex-paths`; on `codex-paths-app` only `src/quest/paths/`, `src/quest/roadart.ts`, `scripts/art/roads.txt` with what `python3 scripts/art/roads.py` makes from it, `src/quest/data/path-lines.json` (made by the build), `scripts/inspect/paths.cjs`, `scripts/inspect/roadbar.cjs`, new inspectors of your own `scripts/inspect/road-*.cjs`, `docs/PATHS-REPORT.md`.
**Not yours, never change:** everything else. The 55 games (`src/quest/games/`) belong to another worker who is busy right now on `codex-night`; the engine, the voice, the words, the pictures, `docs/PALABRA-BIBLE.md` belong to Claude (AGENTS.md asks you to update the bible: not this time). If something there is wrong or lacking, do not work around it: write it in `docs/PATHS-REPORT.md` under "For Claude" (file, line, how to see it, what you suggest) and go on.
Claude does not touch your files until you are finished. Push only to your two branches, never to another one, no pull request, no force push, bring in nothing from other branches.

**No new Spanish text, spoken or written, and no English.** Every line needs a recording and you cannot make one. You may use the 2,100 or so lines in `COACH.json` that are keys of `clips.narrator` in `public/voice-clips/manifest.json`, letter for letter, and every word of the word list. Those lines already have their pictures and English for beginners; other lines of the manifest do not, so do not use them on a road. If a road badly needs a line that does not exist, solve it with a picture, a movement or a sound, and write the line under "Lines wanted" with its English meaning.
**Art:** only the paintings we have (`docs/sheets/things-1.jpg` to `things-4.jpg`, `bg.jpg`, `cast.jpg`; look at them first: 687 things, 96 lands, 74 figures, most roads use a handful), and the painted picture that every word already has. No emoji, no flat shapes as art. What is missing goes under "Pictures wanted". No new packages.

## 2. The learning engine: work with it, never around it

One engine decides for the whole game which words a player knows, forgets and needs again. The roads talk to it only through `link.ts`. Keep all of this working, and prove it (section 7):

- **A new word is presented first, then asked.** When its task begins the word is said, its picture leaps onto the bar and the world slows down for a breath (`teach()`, `LESSON` in `host.ts`). A word the player knows (`host.knows`) comes without its picture on the bar: he must recognise it by ear. The card on the road has its picture always.
- **`host.report(id, true/false/null, assisted)`** tells the engine what happened. `null` = only shown. `true` or `false` = he had to decide by the word alone. So a task with a choice counts, a task without one does not (`chosen` in `host.ts`): when you add a choice to a task it must count from then on. Exactly one report for each decision. After a hint it is `assisted`. **A fall, a crash or a missed button is never a mistake with the word**: it may cost a heart, it must not be reported as wrong.
- **DOES IT TEACH? Every word of the road is met at least three times:** (1) presented: heard with its picture, no danger; (2) used: he decides by it, in the same task or a little later; (3) again, after several other words: without its picture on the bar, at a later choice, at a portal or in the big moment. Words he got wrong come once more. After the road a beginner should know most of its words by ear: that is what the road is for.
- **Less talk, better heard.** The word is what counts, so it gets the silence around it. An instruction he already follows by himself is not said again; what a picture shows needs no line. Aim: somebody talks less than half of the time, and the asked word is over at least 0.8 seconds before he must decide.
- **Portals** (`gates()` in `link.ts`): a road is broken three or four times by a tunnel of light where the engine asks words it chooses itself: two of this road, one it wants back. Do not touch how words are chosen there. You may make the portals more exciting to look at.
- **Armor helps on every road:** hearts, shield, hints, a second life, slower enemies, more coins (`config.help`, `armor.ts`). Whatever you add must respect it, above all `enemySlow`. Nothing may need armor to be won.
- **The voice:** one line at a time, the word first (`tell()` in `link.ts`: word, task, call, near). Sounds and music always stay under it. Nothing important happens while the word is still being said. Never the same line twice within 20 seconds, unless he asks for it or stands still.
- **The opening of a road** teaches the five instruction words that are heard on it most (*salta*, *cruza*, *toma* …). Say those words again when they are needed, so that he learns them by doing. If you change which lines a road says, list the road under "For Claude", so that its opening can be made anew.

## 3. ROUND ONE: the rule for all 40 roads at once (shared code, not road by road)

First build it on four roads: 20 (the owner's), 1 and 3 (what a beginner meets first), 13. Play them, look at them, make them right. Then all 40.

**THE RULE: at every choice the right thing shows the picture of the asked word itself.** The player hears *vende*, sees on the bar the picture of *vende* the first times, and on the road stand two pictures: *vende* and another one. He goes to the one he heard. Nothing else has to be known.

1. **Is the thing itself the word?** Go through `docs/ROAD-CHOICES.md` and decide for each of the 591 by eye. If the painting of the thing clearly means the word (*leche* = milk, *casa* = house, *campana* = bell, a number, a day on a sign) it stays as it is. Put the list of these in one table in the source. Be strict: *vaca = leaves*, *perro = whistle*, *médico = hospital* are not the word.
2. **Everywhere else both things become word cards:** a beautiful painted card or sign standing (or hanging) at the thing's place, big enough to know at a glance (about 90 pixels on the glass when he has to decide), with a word's own picture on it. The right card shows the asked word, the wrong card **another word's** picture. The two cards look exactly alike apart from the picture: no colour, size, glow, sound or movement may give the answer away.
   - The other word: the wrong thing's own word if the word list has it (tulip = *flor*; `word:` lines in `scripts/art/roads.txt`), otherwise a word the player has already met. Never one that `clash()` (`src/quest/clash.ts`) refuses, never two pictures that look alike.
   - `linkPath()` in `link.ts` already gives `pics` (word → its picture) to the page; `drawPic` in `src/quest/pictos.ts` draws it and `picReady` says whether it has arrived (until then he must not have to decide). The roads ask the app to draw through `painter` (`road-game/camino/art.ts`, `src/quest/roadart.ts`): add one function there, for example `painter.card(...)`.
   - When he has chosen right, the card turns over with a sound and **becomes the thing** (the magnet), which he then uses. Now the full sentence of the task may be said, if it is recorded ("La tienda vende imanes."): now it makes sense, because he sees it.
3. **Both cards are seen together, before he must decide,** also upright, also from the side. Which one is right, left or first is thrown anew for every run and every new try, on all 40 roads, as roads 3 and 5 do. With the seed of the tests it must fall as recorded, so that the recorded solutions still fit, or they are made anew (section 7).
4. **Never two questions at once.** On the roads that run away from us he is not stopped at the RIGHT card because he did not press the hand button: a `press` that belongs to a choice happens by itself when he runs into the right card, and his figure does the movement. Pressing it is still allowed. A `jump` at a choice: the card stands where the jump begins, so choosing comes first and jumping second. The hand button is for the steps after the choice, where it glows and shows its picture.
5. **Never knocked back without knowing why.** Look at `fail`, `answerBlock`, `actionBarrier`, `block`, `loseAnswer` in `route.ts`, at `miss`, `down`, `rejectAnswer`, `refused` in `side.ts`, and at what `s.engaged` already does better; then make one kind set of rules for all 40 roads:
   - He stands between the two cards: he waits softly in front of them (no crash, no shake, no lost heart), both cards rock a little, the word is said again after about 3 seconds.
   - He takes the wrong one: it costs a heart (it must always cost something), the wrong card falls, the right card lights up, the word is said, he goes on through the right one. Never a second heart for the same mistake.
   - He misses a jump or a button: the picture of what to do stands large beside him and he tries again **from right there**, never from the beginning of the stretch.
   - He falls into a hole: a heart, and he stands again at the last safe place, less than 3 seconds back.
6. **The bar says what the road wants now.** At a choice: the picture and the word, nothing else. For a step after it: the picture of the action and of the thing, said once, before he gets there.
7. **Every road asks enough:** at least 14 real choices on every road, and every word of the road is asked at least once, by a choice or at a portal. (This can be done road by road in round two, but plan it now.)

**TWO NEW TESTS, `scripts/inspect/road-fair.cjs`:** a player who knows no Spanish. He may use only what the glass shows and what was said: the asked word, the picture on the bar, the pictures on the road (compare picture with picture, never the simulation's data). He reacts after about 0.4 seconds. He must win every choice on all 40 roads, upright and sideways, with three different seeds. The second player never listens and always takes the first, the nearest, the left or a random card: he loses hearts on every road and wins none from road 3 on. Print every task that fails with a photo. Both must be right at the end of round one and stay right.

Push round one as soon as it is whole and proven on all 40 roads. **It is the most important thing of the whole job.**

## 4. ROUND TWO: make each road a great level, 1 to 40

Start at road 1: the first ones are what a beginner meets first, they must be the best. For each road, in this order:

**A. Play and look.** The whole road, upright and sideways, at the owner's phone size, picture by picture. Write down what is wrong, what is dull, what is beautiful.

**B. Design.** Write six short lines in the report before you build:
- **The place and the story:** where are we in the book, who do we meet, what does the hero want here? What he does must belong to it (bring the bread to the hungry, light the lamp in the dark valley). If an action has nothing to do with word or story, choose a better one from those the roads already know (`Move` in `route.ts`, the `case` list in `side.ts`), or drop the extra step.
- **The one thing only this road has.** Think of three ideas, take the best. No two roads may share it, and neighbours must feel different (after a quiet road a wild one). It is met early and easily, comes back harder in the middle, and is the key to the big moment.
- **The curve:** easy beginning, something new in every section, a breath, then the big moment, then a reward that feels earned.
- **THE BIG MOMENT IS WON WITH THE WORDS.** A chase, a storm, a fall, a monster of the book, and what saves him is what he learned on this road: he hears a word and grabs, throws, jumps to its picture while everything is moving. Three to six words, the ones he knows least first (`gates(met)` in `link.ts` shows how to get them from the engine). So the most exciting minute of the road is also the one that makes the words stick, and it can never be won without Spanish. Build it once as shared code with room for 40 different scenes.
- **The surprise:** one thing a child will tell his mother about.
- **Why play it again:** the three shards, the secret room and a faster way are there: are they found, are they worth it?

**C. Build it so that it feels good in the thumbs.** He answers the thumb at once; a jump pressed a little too early or too late still counts; landing, hitting, taking and breaking each have weight (a short stop, dust, a squash, a sound, the camera gives a little); nothing is longer than about 6 seconds without something to do; never the same action more than twice in a row; the camera shows what is coming in time. Difficulty climbs slowly: road 1 forgives nearly everything, road 40 is for someone who has learned. Look at the ten-frames-a-second film of the jump, the hit and the big moment: that is where you see whether it feels good.

**D. Space.** The hero is big and never covered by words, cards or buttons; nothing he needs is under the thumbs; nothing overlaps; holes look like holes; people and things stand on the ground, look at him, and have the size they have in life.

**E. Hunt bugs** (section 5), prove it (section 7), watch the film and ask the twelve questions (section 7b), lay it beside the film from before: is it clearly better? If not, it is not finished. Write its lines in the report, commit, push, next road.

The words of a road and their order stay as they are. A road takes 3 to 4 minutes, not longer.

## 5. Bugs: find them before a child does

Write `scripts/inspect/road-monkey.cjs`: wild thumbs (left, right, jump, hand button, both at once, taps everywhere) for 2 minutes on every road, both ways, several seeds. And try by hand or by script on every road:
- Can he always go on? Stand still for a minute, go back to the beginning, skip things, take things in the wrong order, jump at the edge of a door, fall in every hole, run out of hearts at the worst moment. **No place from which the road cannot be finished.**
- Turn the phone in the middle of a jump, of a portal, of a transition, of the big scene. Put the game in the background and come back. Leave the road and enter it again; play another road right after it: nothing of the old one is left.
- Lose and try again; use a hint at every kind of task; get a portal wrong; have no armor, all armor, one heart.
- A slow phone line: a picture or the voice comes late. He never has to choose between pictures that are not there.
- Player states: knows nothing (`FRESH=1`), half of the words, all of them; boy and girl.
- No error in the console, no number that is not a number, nothing outside the world, no jump in the picture, no stutter: it must run smoothly on an iPhone, so measure the time of a frame before and after your work and never make it slower. Things that are off the glass are not drawn.

**A bug found on one road is looked for on all 40 and mended in the shared code,** and the test that finds it is added to the inspector, so that it can never come back. Keep a list: bug, roads, cause, mended in, found again by.

## 6. The laws (each was broken once and cost us a day)

1. It cannot be won by ignoring the word. A wrong answer always costs a heart (or a shield).
2. The right answer is never marked before he acts: not by a glow, an arrow, the coins on the road, the button, the camera or the text on the bar ("Derecha →" beside the word gives it away). After a mistake, or with a hint, it may be shown.
3. More pictures than words. Nothing written that cannot be heard. No sign without its picture.
4. The hero looks where he goes, his legs stand still when he stands, his helmet and sword are never cut off, every action is seen on him. The same hero (boy or girl, with his armor) on every road.
5. Both ways of holding the phone fill the glass; turning it in the middle loses nothing; no picture is ever stretched.
6. One or two thumbs, never a keyboard.
7. Scenes melt into each other, nothing jumps.
8. Nothing that contradicts John Bunyan's book, and nothing a small child should not see: exciting, never cruel.
9. Never make a check softer and never teach a test player a trick a child does not know, so that a road passes.

## 7. Build, look, prove

On the first day write down what the checks say BEFORE you change anything (some may already be red), then build the film tool of section 7b and film all 40 roads as they are now: these are the "before" pictures.

```
bash scripts/build-paths.sh ../roads
ALLOW_MISSING_VOICE=1 bash scripts/build-static.sh         # some new recordings are still on their way, that is not yours
(cd dist-quest && python3 -m http.server 8123 &)
QUEST_URL=http://127.0.0.1:8123/ PATHS=../roads FRESH=1 DPR=1 START=100 COUNT=8 node scripts/inspect/paths.cjs 19 p /tmp/v 500
```
The last line photographs road 20 (counted from 0: `19`) upright (`p`, 393×750; `l` = sideways, 741×323), 8 pictures from frame 100, one every 500 ms, as a player who knows nothing yet. `TOUR=16` = 16 pictures spread over the whole road. The top of the file explains the rest.
In the page: `__quest.closeAll()`, `__quest.path(19)` starts road 20, `__quest.save().gender = "girl"`, `__quest.learn(0)` = the words of the first stop are known, `__path.run.debug()` = inside the running road.
The owner plays on an iPhone: test in WebKit too (Playwright; if you cannot install it, say so in the report).

**After every road** (only this road; in the app folder; `K` = the road from 0):
```
bunx tsc --noEmit -p . | grep "^src"                                          (must print nothing)
node scripts/inspect/road-fair.cjs K p        and l                           (0 unfair choices; the one who does not listen loses)
node scripts/inspect/road-monkey.cjs K p      and l                           (0 errors, 0 dead ends)
node scripts/inspect/road-ear.cjs K                                           (section 7b)
node scripts/inspect/road-film.cjs K p        and l                           (then the twelve questions)
FRESH=1 PATHS=../roads node scripts/inspect/paths.cjs K p        and l         (whole road won; CUT 0, OLD FIGURE 0, EMPTY SIGN 0, ACTION NOT SEEN 0, hero never covered)
```
and in `../roads/road-game/camino`: `npm test`. After a change in shared code: first four roads (1, 3, 13, 20), and all 40 when a round is finished. Slow tests: two at the same time, not more. While you build, look at the few seconds you are working on, not at the whole road each time.
**The engine:** a test plays one whole road and compares: every choice he made = exactly one report with the right word and the right yes or no; falls and missed buttons = none; hints = `assisted`; words only shown = `null`.
**Recorded solutions:** `journeys/NN.mjs` (NN = road counted from 1) plays the road's journey, `node journeys/record.mjs` writes `journeys/controls.json` for all of them, `replays/<road from 0>.gz` holds the keys frame by frame, used by `paths.cjs` (which switches `s.engaged` off, also on roads 3 and 5: with new rules the recordings must be made and replayed under the rules the player really has). Look at how the three belong together before you change the first road. If you move things or change how something is done, the road's solution is made anew by a run that plays fairly.
**Spoken lines:** after any change of a line `node coach-list.mjs` writes `COACH.json`, `node build.mjs --check-strings` checks `STRINGS.json`. No line without a recording that was not already missing before you began (save that list first).

## 7b. Your eyes and your ears (the most important tools you have)

You cannot hold a phone. These two tools are your eyes and ears; build them on the first day, they pay for themselves on every road.

**`scripts/inspect/road-film.cjs K p|l`** makes ONE picture of a whole road, a film with subtitles: about 40 small frames in rows (every 4 to 5 seconds, and at each choice, action, hit and scene change one more), under each frame its time, what the voice says just then, which sound plays, what the thumbs do, hearts. With `FROM=… TO=…` the same for a few seconds, ten frames a second: there you see how a jump, a card, a hit, the big moment really move.
**`scripts/inspect/road-ear.cjs K`** plays the road with the REAL length of every recording (the browser gives `duration`) through the real `tell()` queue, and prints a line of time: which line began, ended, was thrown away; every sound; every decision. It fails when: two voices at once; the asked word ends less than 0.8 seconds before he must decide; somebody talks more than half of the time; a line comes twice within 20 seconds; an instruction comes after the moment it was for; a sound that says something important lies on a word; a word of the road is met fewer than three times.

**THE TWELVE QUESTIONS.** When a road is built and its tests are green, put the code away. Take the film (both ways) and the line of time, and answer as the owner, who is strict, and as a child of eight who knows no Spanish. A "no" or an "I think so" = the road is not finished.
1. At every choice: do I know within half a second what I am to do, only from the picture and the word?
2. Could I win without listening? (It must be no.)
3. If I make a mistake, do I see at once what was wrong, and do I go on right there?
4. Did I hear each word at least three times, and would I know it tomorrow?
5. Is there silence around the words, or does somebody chatter all the time?
6. Does every action fit the word or the story?
7. What is the one thing only this road has? Would a child tell his mother about it?
8. Is the big moment really big: movement, light, sound, danger, relief?
9. Does every picture look like a new, expensive phone game: big, sharp, full of life, nothing empty, nothing flat, nothing that covers something else? Put it beside the best road.
10. Is the hero big, whole, armed, and looking where he goes in every frame?
11. Is anything written that is not said, or longer than one glance?
12. Would I press "again"?

## 8. Save

One commit per road in each branch it touches, pushed at once: "road 20: the market at sunset, chase of the thieves". The roads first (`codex-paths`), then the app with the freshly built `road.gen.mjs` (`codex-paths-app`), so that the two always fit together and nothing is lost if you are stopped. With each finished road its two films go in as `docs/paths/<NN>-p.jpg` and `-l.jpg` (under 250 kB each): Claude and the owner look at them. The build also rewrites `Camino.html` and `demo.html` (8 MB, the old version): do not commit them (`git checkout -- Camino.html demo.html`).

`docs/PATHS-REPORT.md` (on `codex-paths-app`) begins with one table of all 40 roads: rounds one to four ✓, last commit, and your honest marks from 1 to 10, before and after, for **clear · fair · teaches · fun · beautiful · smooth**. So you know where you are whatever happens to your memory. Below it for each road, fifteen lines at most: the six lines of the design, what was wrong, what you changed, what you are still not happy with. Then "Bugs", "Lines wanted", "Pictures wanted", "For Claude". **Honest beats complete.** Never write "done" for something you did not see with your own eyes. A road that was good already: change little and say so.

## 9. When round two is done: go on

**ROUND THREE: play the whole journey as a person,** road 1 to 40 in a row, as one player who begins with nothing and learns. He sees only the glass and hears the voice (real lengths), reacts in 0.35 seconds, gets one word in five wrong, misses one jump in ten. Upright and sideways, boy and girl, once without armor and once with. Write down for each road: won or lost, seconds, hearts left, longest time in which nothing happened, every place where he stood still not knowing what to do, how many of its words he had right at the end. A beginner wins road 1 with that play and loses road 40 without armor now and then; in between it climbs evenly. Mend what you find.

**ROUND FOUR: the weakest ten.** Lay all 40 films side by side. Which look alike? Which would you skip? Ask the twelve questions again, with fresh eyes, as if somebody else had built them. Work on the ten weakest until they stand beside the best without shame, then look for the next weakest. Every mark in the table under 8 is work that is left.

## 10. The end: ready to go

1. Build both from a fresh clone of your two branches and run section 7 on all 40 roads both ways, in Chromium and WebKit. All green, the numbers are in the report.
2. The table is complete, the lists are written, nothing is unsaved.
3. Last message to the owner, in simple words without technical terms: how many roads are finished in which rounds, what he will notice, the three roads he should play first, what is not good yet and why. Name the last commit of both branches.
