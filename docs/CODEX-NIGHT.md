# NIGHT JOB: the 55 games, one by one, all 10 levels

Palabra is a free family game that teaches Mexican Spanish. The player hears a word and acts on its picture. You built these games. Since then every person, monster, thing and ground was painted anew, the hero got his armor, and the shared code moved on. **So look first, do not trust your memory of the files.**

You work on the branch `codex-night` and nowhere else. Another developer (Claude) works at the same time on the teaching engine, the voice, the words and the 40 roads. The split below keeps the two of you out of each other's files. Read `docs/PALABRA-BIBLE.md` §2 and §12 if something is unclear. Nobody is awake to answer: never stop to ask, decide, write down why, go on.

## 1. What is yours, what is not

**Yours:** the file of each game in `src/quest/games/` (for example `masonry.ts`, `swarm.ts`), `src/quest/games/soundkits.ts`, `docs/NIGHT-GAMES.md`, `docs/BOOK-CHECK.md`, and the play strategies inside `scripts/qa/`.

**Not yours, never change:** `coach.ts`, `screen.ts`, `review.ts`, `radio.ts`, `rewards.ts`, `lessons.ts`, `listening.ts`, `playHelp.ts`, `surge.ts`, `impact.ts`, `paint.ts`, `field.ts`, `interrupt.ts`, `thumbs.ts`, `scenery.ts`, `kit.ts`, `art.ts`, `exam.ts`, `padStart.ts`, `index.ts` and every other file in `src/quest/games/` that holds no game of the list below; `engine.ts`, `sound.ts`, `stage.ts`, `draw.ts`, `hero.ts`, `store.ts`, `srs.ts`, everything in `src/quest/data/`, `src/quest/paths/`, `public/`, `src/lib/`, `docs/PALABRA-BIBLE.md` (AGENTS.md asks you to update it: not this time, Claude carries your report over), and the `howto`, `es`, `en`, `id` and `goal` of a game's definition.

If one of those has a fault or lacks something: do not work around it in the game. Write it under "For Claude" in `docs/NIGHT-GAMES.md` (file, line, how to see it, what you suggest) and go on.

**No new Spanish text, spoken or written.** Every spoken line needs a recording and you cannot make one. No English on the field either. Say it with pictures, movement and sound. No new packages. No emoji drawn as art, no new flat shapes as art: use the paintings that are there (`src/quest/data/gameart.json`, `public/hero/art/`). If a game needs a painting that does not exist, describe it under "Pictures wanted".

## 2. For every game, in this order

`conecta parejas bandejas aviones piedras simon frases ahorcado laberinto empuja escalada columnas pildoras carriles burbujas adivina buscaminas calle deletrea piramide pompas vuelo bombas defensor justa ladrillos zona aventura barriles invasores neon bloques campanas gemas escuadron comecocos tunel selva flipper comando meteoros rayo serpiente honda arcoiris carrera misiles modulo ciempies capsulas nieve tuberias excava hamburguesa crucigrama`

(The first ones are what a beginner meets first: they must be the best.)

**A. Look.** Play levels 1, 5 and 10, upright 393×750 and sideways 741×323, and look at real screenshots of the first ten seconds, a right answer, a wrong answer, the win and the loss. Look as a seven-year-old who knows no Spanish and has never seen the game. Write down what is unclear, dull, unfair, ugly or broken before you change anything.

**B. Ten levels that are really different.** Today some levels are mostly the same game with bigger numbers. Every level from 2 to 10 brings one thing the player sees or does in its first ten seconds that the level before did not have: another layout, a new obstacle, a new enemy habit, a new tool, a twist in the goal. More speed alone does not count.
- Level 1: one idea, one danger, slow, won at the first try by a child who listens. Nothing dangerous in the first five seconds.
- Levels 5 and 10 are events. Level 10 ends with a finale (a boss, a last big run, the place itself changing).
- It gets harder in small steps: no level is harder than the next one.
- Keep a round between about 60 and 150 seconds.

**C. The feel.** The answer to a touch is seen in the same frame. Things swing before they strike and settle after. A strong hit stops the picture for 40 to 80 ms and shakes it a little, never the words. Danger is announced at least 0.6 s before it can hurt. A jump forgives: 0.1 s after the edge and 0.1 s before the landing. Losing is always understood ("I saw why"). The win is a small party. Nothing blinks more than three times a second.

**D. Its own sounds.** The mixer is ready (`src/quest/sound.ts`, 144 recordings; the names are in `src/quest/data/sfx.json`, what each one is stands in `scripts/sfx/sounds.txt`).
- Give the game its row in `soundkits.ts`: which recording is its pop, flip, tick, jump, win, bad, hit.
- Its special moments call a recording by name: `c.sfx("drum1")`, `c.sfx("boom", { vol: 0.6, pan: -0.5 })`. The drum game has four different drums; Flipper has bumpers, flippers and bells; the brick wall sounds like brick; steps sound like the ground (`stepgrass`, `stepwood`, `stepstone`, `stepsnow`, `stepwater`).
- What is seen is heard: every hit, landing, door, prize, enemy, explosion, once, in the frame in which it is seen.
- Never one sound more than about eight times a second, no loops of clicks, nothing that hides the Spanish voice (the mixer turns everything down while it speaks). The sound of a right answer belongs to the engine: do not add one.
- A sound never tells which picture is right.

**E. Room and answers.** Everything said about an answer stands in the thin strip under the word (shared code). Your job is the field: the first row of answers begins at `stage.free` or lower, and no hero, enemy, prize, spark or panel lies on an answer picture while the player must choose. Answers are at least 44 real pixels wide both ways, and pictures are never stretched. Neon crowded its top rows: that is the kind of thing to find and mend. The inspector's new check "covered" already points at `simon`, `zona` and `invasores`: see what lies on their answers.

**F. The laws (each one was broken once and cost us a day).**
1. The game cannot be won by ignoring the word. A wrong answer always costs something.
2. The right answer is never shown, marked or drawn before the player acts, not by a hint, a reward or a route. After a mistake it may be shown.
3. More pictures than words. An answer plate is never empty, also for words without a picture.
4. The hero looks where he goes, his legs stand still when he stands, his helmet and sword are never cut off. Holes look like holes.
5. Both ways of holding the phone fill the glass. Turning the phone in the middle of a game loses nothing.
6. One thumb or two thumbs, never a keyboard.
7. The game never chooses words itself: it asks `ctx.round(...)` and reports with `ctx.answer(...)`.

**G. Prove it.** Build with `bash scripts/build-static.sh`, serve `dist-quest` and run, for the game:
```
QUEST_URL=… LEVELS=1-10 node scripts/qa/game-contract.cjs <id>
QUEST_URL=… LEVELS=1-10 VIEW=l GENDER=girl ARMOR=1 node scripts/qa/game-contract.cjs <id>
QUEST_URL=… BROWSER=webkit LEVELS=1-10 node scripts/qa/tap-check.cjs <id>
QUEST_URL=… BROWSER=webkit LEVELS=1-10 SHOTS=<folder> node scripts/qa/phone-check.cjs <id>
QUEST_URL=… LEVEL=1 node scripts/inspect/games.cjs p 0/1 7 <id>      (also LEVEL=5 and 10, and with l instead of p)
QUEST_URL=… NOPIC=1 node scripts/inspect/games.cjs p 0/1 7 <id>
```
The owner's phone is an iPhone, so WebKit counts. The inspector must report nothing for the game (its line shows bare 0, blank [], covered -, hid [], clip [], small {}, cuts [], MUTE []). Type check must be clean. Then **look at the screenshots of all ten levels yourself**. A passing test is not a good game.

**H. Save.** One commit per game, pushed at once to `codex-night` (never to another branch, no pull request, no force push): "<game>: ten different levels, own sounds, <what else>". So if you are stopped, nothing is lost and nothing is half done. Then its entry in `docs/NIGHT-GAMES.md`:

| Level | What is new in it | Won by the test player | Hearts left |
|---|---|---|---|

followed by: what was wrong, what you changed, which sounds, what you are still not happy with. **Honest beats complete.** Never write "done" for something you did not see with your own eyes. If a game is good already, change little and say so.

## 3. When all 55 are done

1. Play the ten games you find weakest again, from the start, and make them better.
2. All 55 once more, levels 1, 5 and 10, both ways: contracts and inspector. Put the table at the end of `docs/NIGHT-GAMES.md`.
3. **The book check** (reading only, no code): `docs/book/` holds John Bunyan's original text of both parts of *The Pilgrim's Progress*. Read both from beginning to end and write `docs/BOOK-CHECK.md`: a table in the order of the book (what happens, where, who, which things, with a short quotation), next to it where it is in our game (41 stops: `src/quest/data/stations.json`, 40 roads: `src/quest/paths/`, story cards and villages in `src/quest/`), and whether it is right, missing, wrong, or in the wrong order. Mark what is our own addition (armor in eight tiers, coins, arcade games): that stays. The girl's journey should be Christiana's where the second part differs. End with the twenty changes that would bring the game closest to the book, the smallest first.

## 4. The last message

Short: how many games are finished, which are not, the five biggest improvements, everything under "For Claude", and the last commit. No praise.
