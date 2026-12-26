# NIGHT JOB: the 55 games, all 10 levels

Read this file whole before you touch anything, and **read it again every time your memory is shortened and before each new game**. Nobody is awake to answer. Never stop to ask: decide, write down why, go on.

**This is work for many hours: 55 games × 10 levels = 550 levels, in four rounds. Do not stop after some games to report, do not stop when the tests pass, do not hurry to reach the end.** Quality first, then the next game. You are finished only when you are stopped, or when section 8 is done to its last line.

## 0. What this is

Palabra is a free game for families that teaches **Mexican Spanish** to people who know none, on the theme of *The Pilgrim's Progress*. The player hears a word and acts on its picture: he jumps to it, shoots it, catches it, builds with it. Between the 40 roads of the journey he plays 55 arcade games of 10 levels each. The learning engine chooses the words, so every game must work with any word.

You built these games. Since then every person, monster, thing and ground was painted anew, the hero got his armor, and the shared code moved on. **Look first, do not trust your memory of the files.**

**The goal of this night, in one sentence:** each of the 55 games sounds like itself, and its ten levels are ten different adventures that a person wants to play one more time.

Why: we put the ten levels of games side by side (`scripts/inspect/ten.cjs`). Ladrillos: ten times the same wall, the same giant and the same three locks in another light. Neón: ten times the same grid and the same city in another color. Conecta: the same board with more squares. That is what must change, in every game.

**What the owner has said while playing. This is his taste, it decides when you are in doubt:**
- "more pictures than words" · "too many words" · "are these 3 the same game? they look identical"
- "how do I aim?" (if one must ask, the game has failed to show it)
- "here the right answer was covered up… make it a little more roomy" · "it showed the answers before I pressed"
- "the girl faces the front but moves backwards" · "this hole does not look like a hole" · "it stretches the pictures"
- "make all actual great games" instead of small touch-ups · "you need to think of these things when making these games"
- He wants it modern, beautiful, easy to understand, with natural thumb controls. He finds faults within ten seconds, so look for them first.

It is a family game on a Christian classic: no blood, no horror, no gambling, nothing indecent. Beaten enemies flee, fall over or go up in a puff.

## 1. What is yours, what is not

Another developer (Claude) works at the same time on the teaching engine, the voice, the words, the pictures of words and the 40 roads. This split keeps the two of you out of each other's files.

**Yours:** the file of each game in `src/quest/games/` (for example `masonry.ts`, `swarm.ts`), `src/quest/games/soundkits.ts`, `docs/NIGHT-GAMES.md`, `docs/BOOK-CHECK.md`, and the play strategies inside `scripts/qa/`.

**Not yours, never change:** `coach.ts`, `screen.ts`, `review.ts`, `radio.ts`, `rewards.ts`, `lessons.ts`, `listening.ts`, `playHelp.ts`, `surge.ts`, `impact.ts`, `paint.ts`, `field.ts`, `interrupt.ts`, `thumbs.ts`, `scenery.ts`, `kit.ts`, `art.ts`, `exam.ts`, `padStart.ts`, `index.ts` and every other file in `src/quest/games/` that holds no game of the list below · `engine.ts`, `sound.ts`, `stage.ts`, `draw.ts`, `hero.ts`, `store.ts`, `srs.ts` · everything in `src/quest/data/`, `src/quest/paths/`, `public/`, `src/lib/`, `scripts/inspect/` · `docs/PALABRA-BIBLE.md` (AGENTS.md asks you to update it: not this time, Claude carries your report over) · the `id`, `es`, `en`, `howto` and `goal` of a game.
One exception: after a game uses other paintings than before, run `python3 scripts/art/gameart.py` and commit `src/quest/data/gameart.json`, so that they are fetched in time.

If something that is not yours has a fault or lacks something: do not work around it in the game. Write it under "For Claude" in `docs/NIGHT-GAMES.md` (file, line, how to see it, what you suggest) and go on.

**No new Spanish text, spoken or written, and no English.** Every line needs a recording and you cannot make one. (A line that is already in `public/voice-clips/manifest.json` may be used, letter for letter.) Say it with pictures, movement and sound. No new packages.

**Art:** only the paintings we have. All of them with their names: `docs/sheets/things-1.jpg` to `things-4.jpg`, `bg.jpg` (lands), `cast.jpg` (people and bosses). Look at these sheets before you plan levels: 687 things, 96 lands, 74 figures, most games use a handful. Draw them with `art`, `fill`, `along`, `who`, `scene`, `floor`, `chasm`, `plain`, `post`, `caged` from `games/paint.ts` (nothing gets stretched that way) and the hero as the games do now. No emoji and no new flat shapes as art. If a level needs a painting that does not exist, describe it under "Pictures wanted" and use the nearest one.

## 2. What the engine already does (do not do it twice)

- `ctx.round(...)` chooses the words and has them spoken. The game waits at a new word until the first touch.
- `ctx.answer(right, x, y, word)` scores, teaches, takes a heart, shows the ✓ and the streak in the thin strip under the word, and plays the right or wrong sound. `ctx.hurt(x, y)` takes a heart for a crash and plays its sound. Win and loss have their sound and confetti.
- The goal rises by 2 every second level and the pace by 6 % a level (`ctx.speed`). `ctx.calm` (the Shoes) slows what threatens the player: respect it in what you add.
- Armor gives lives, hints, a shield. `ctx.hintOn` means that the player has used a hint: only then may the right answer be marked.
- With `ctx.manualEnd = true` the round does not end at the goal: a finale can follow, then `ctx.finish(true)`.
- `stage.l`, `stage.r`, `stage.free`, `stage.b` are the edges of what is seen. Sideways the world is wider than 720.

## 3. How to play and look

`bun install`, `bash scripts/build-static.sh`, serve `dist-quest` (`python3 -m http.server 8123`), `QUEST_URL=http://127.0.0.1:8123/`. Playwright with Chromium and WebKit (the owner plays on an iPhone: WebKit counts; if you cannot install it, use Chromium and say so in the report).
In the page: `__quest.closeAll()`, `__quest.play("neon", undefined, undefined, 7)` = game at level 7, `__quest.save().gender = "girl"`, `__quest.learn(0)` = the words of the first stop are known, `__quest.session()` = the running game (`.t .lives .progress .scene`), `__quest.sounds` = what was heard and when. A first tap on the page opens the sound.
`node scripts/inspect/ten.cjs <game> <p|l> <folder>` = the ten levels side by side as one picture, and every sound of each level. **Do this before and after your work on every game and look at the picture.**
Upright is 393×750, sideways 741×323. Both must be good.

## 4. The work: all 55 games, all 550 levels

First two rounds, so that every game has got something if the night is too short; rounds three and four are in section 8. In every round this order (the first ones are what a beginner meets first: they must be the best):

`conecta parejas bandejas aviones piedras simon frases ahorcado laberinto empuja escalada columnas pildoras carriles burbujas adivina buscaminas calle deletrea piramide pompas vuelo bombas defensor justa ladrillos zona aventura barriles invasores neon bloques campanas gemas escuadron comecocos tunel selva flipper comando meteoros rayo serpiente honda arcoiris carrera misiles modulo ciempies capsulas nieve tuberias excava hamburguesa crucigrama`

### ROUND ONE: sounds and a clean field (short, all 55)

**A. Its own sounds.** The mixer is ready (`src/quest/sound.ts`): 144 recordings, names in `src/quest/data/sfx.json`, what each one is in `scripts/sfx/sounds.txt`.
- Give the game its row in `soundkits.ts`: which recording is its pop, flip, tick, jump, win, bad, and hit (heard when something bursts and the game itself was silent).
- Its special moments call a recording by name, also softer, higher or from one side: `c.sfx("drum1")`, `c.sfx("boom", { vol: 0.6, pan: -0.5 })`. The drum game has four different drums, Flipper bumpers, flippers and bells, a brick wall sounds like brick, steps like the ground (`stepgrass`, `stepwood`, `stepstone`, `stepsnow`, `stepwater`), each enemy and each prize has its own.
- What is seen is heard: every hit, landing, door, prize, enemy, explosion, once, in the frame in which it is seen.
- Never one sound more than 8 times a second (`ten.cjs` prints FAST), no loops of clicks. Small things are quiet (`vol` 0.3 to 0.6), big ones rare. The Spanish voice stays on top: the mixer turns everything down while it speaks. No own sound for a right or wrong answer. A sound never tells which picture is right.
- You cannot hear. So choose by name and description, by length and weight: short and dry for what happens often, long for what happens once.

**B. A clean field.** The first row of answers begins at `stage.free` or lower. No hero, enemy, prize, spark, crosshair or panel lies on an answer picture while the player must choose. Answers are at least 44 real pixels wide both ways. Run the inspector (section 6) at levels 1, 5 and 10, both ways, and mend everything it lists that is the game's own fault. `docs/NIGHT-START.txt` holds what it found at level 3 upright before you began (`simon`, `zona` and `invasores` had things lying on their answers).

Commit and push each game, one line in the report. Then the next.

### ROUND TWO: ten real levels and the feel (deep, as many as the night allows, one after the other, never two half done)

**C. Look and plan.** Play levels 1, 5 and 10 both ways. See the first ten seconds, a right answer, a wrong one, the win, the loss. Look as a seven-year-old who knows no Spanish and has never seen the game. Write down what is unclear, dull, unfair, ugly or broken. Think of three to five different ways to make its ten levels, choose the best, say in one sentence why. Keep the hook that makes the game itself (`docs/GAMES-PROGRESS.md`): deepen it, do not swap it for another game, and do not make two of the 55 alike.

**D. Ten levels that are really different.**
- Every level from 2 to 10 brings one thing that is seen or done within its first ten seconds and that the level before did not have: another place, another layout, a new obstacle, a new habit of an enemy, a new tool, a twist in the goal. Another light, more speed or more of the same does not count.
- Level 1: one idea, one danger, slow, three answers, won at the first try by a child who listens. Nothing dangerous in the first five seconds.
- A new thing teaches itself, without a word: it comes first alone and where it cannot hurt, so that one sees what it does; then with the rest.
- Later levels bring back earlier things in new mixtures: 4 = 2 + 3, 9 = everything.
- Levels 5 and 10 are events. Level 10 ends with a finale (a boss, a last big run, the place itself changing), and its last blow is a Spanish answer.
- Harder in small steps: no level is harder than the one after it. A round lasts about 60 to 150 seconds.
- Different also means different to look at: the lands and people of the sheets, so that one knows the level by its picture.

**E. The feel.** A touch is answered in the same frame. Things swing before they strike and settle after. A strong hit stops the picture for 40 to 80 ms and shakes it a little, never the words. Danger is announced at least 0.6 s before it can hurt. A jump forgives: 0.1 s after the edge and 0.1 s before the landing. One always understands why one lost. The win is a small party. Nothing blinks more than three times a second. It stays smooth on a phone: no shadowBlur, no filters, no new canvas or big list in every frame.

**F. New things sound** as in round one.

## 5. The laws (each one was broken once and cost us a day)

1. The game cannot be won by ignoring the word. A wrong answer always costs something.
2. The right answer is never shown, marked or drawn before the player acts, not by a reward, a route, a helper or a sound (only with `ctx.hintOn`). After a mistake it may be shown.
3. More pictures than words. An answer plate is never empty, also for a word without a picture and for a long word.
4. The hero looks where he goes, his legs stand still when he stands, his helmet and sword are never cut off. A hole looks like a hole.
5. Both ways of holding the phone fill the glass. Turning the phone in the middle of a game loses nothing. No picture is ever stretched.
6. One thumb or two thumbs, never a keyboard.
7. The game never chooses words itself.
8. The words in the game change all the time: short and long ones, with and without a picture. It must work with all.
9. Never make a check softer, and never teach a test player a trick a child does not know, so that a game passes.

## 6. Prove it

After round one of a game: type check, contract at levels 1, 5, 10 (`game-contract.cjs <id>` without LEVELS), inspector at 1, 5, 10 both ways, `ten.cjs`. After round two all of this:
```
bunx tsc --noEmit -p . | grep "^src"                                              (must print nothing)
LEVELS=1-10 node scripts/qa/game-contract.cjs <id>
LEVELS=1-10 VIEW=l GENDER=girl ARMOR=1 node scripts/qa/game-contract.cjs <id>
BROWSER=webkit LEVELS=1-10 node scripts/qa/tap-check.cjs <id>
BROWSER=webkit LEVELS=1-10 SHOTS=<folder> node scripts/qa/phone-check.cjs <id>
LEVELS=1,10 node scripts/qa/reckless-check.cjs <id>          (playing carelessly must cost hearts)
LEVEL=1 node scripts/inspect/games.cjs p 0/1 10 <id>         (also LEVEL=5 and 10, and with l instead of p)
NOPIC=1 node scripts/inspect/games.cjs p 0/1 10 <id>         (words without a picture)
node scripts/inspect/stretch.cjs l 0/1 1,5,10 <id>
node scripts/inspect/ten.cjs <id> p <folder>                 (and l)
```
The inspector must report nothing (bare 0, blank [], covered -, hid [], clip [], small {}, cuts [], MUTE []). Where it is wrong, prove it with a picture and write it down. Then **look at the pictures of all ten levels yourself**. A passing test is not a good game.

## 7. Save

One commit per game and round, pushed at once to `codex-night` (never to another branch, no pull request, no force push, bring in nothing from other branches): "<game>: own sounds, clean field" or "<game>: ten different levels, <the hook>". So if you are stopped, nothing is lost and nothing is half done.

`docs/NIGHT-GAMES.md` begins with one table of all 55 games (rounds one to four ✓, last commit) so that you know where you are, whatever happens to your memory. Below it, for each game of round two:

| Level | What is new in it | Won by the test player | Seconds | Hearts left |
|---|---|---|---|---|

then in a few lines: what was wrong, what you changed, which sounds, what you are still not happy with. **Honest beats complete.** Never write "done" for something you did not see with your own eyes. If a game is good already, change little and say so.

## 8. When both rounds are done: go on

**ROUND THREE: play all 550 levels as a player.** Not the solver: a test player that sees only the picture and the sound, with the reaction of a person (about 0.35 s), who gets one word in five wrong. Every game from level 1 to 10, one after the other. Write down for each level: won or lost, seconds, hearts left, longest time in which nothing happened. Then mend:
- a level that is harder than the next one, that nobody wins, or that is won without a scratch from level 6 on;
- more than 5 seconds in which there is nothing to do;
- a level whose picture (`ten.cjs`) you cannot tell from its neighbour's;
- anything you did not understand at once.
Put the 550 lines as a table at the end of `docs/NIGHT-GAMES.md`.

**ROUND FOUR: the weakest first.** Sort the 55 games by how much you would like to play them again (be hard on them; one sentence each). Take the last twenty and make them better: a stronger moment every 20 seconds, a better finale, a clearer picture, a funnier enemy, a better way to lose. Then the next twenty. Do not make two games alike.

**FINAL CHECK.** All 55 once more on the last build, levels 1, 5 and 10, both ways, boy and girl, bare and with full armor: contracts, taps, inspector, stretched pictures. The table goes to the end of `docs/NIGHT-GAMES.md`.

**THE BOOK CHECK** (reading only, no code): `docs/book/` holds John Bunyan's original text of both parts of *The Pilgrim's Progress*. Read both from beginning to end and write `docs/BOOK-CHECK.md`: a table in the order of the book (what happens, where, who, which things, with a short quotation), next to it where it is in our game (41 stops: `src/quest/data/stations.json`, 40 roads: `src/quest/paths/`, story cards and villages in `src/quest/`), and whether it is right, missing, wrong or in the wrong order. Mark what is our own addition (armor in eight tiers, coins, arcade games): that stays. The girl's journey should be Christiana's where the second part differs. End with the twenty changes that would bring the game closest to the book, the smallest first.

**And if there is still time:** round four again, from the game you like least.

## 9. The last message

Short: how many games have been through each round, the five biggest improvements, everything under "For Claude", "Pictures wanted", and the last commit. No praise.
