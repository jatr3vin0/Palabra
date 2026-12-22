# Prompt for the games developer: 55-game compatibility audit

```
PALABRA — 55-GAME AUDIT (every rule is mandatory)

Read first: docs/HANDOFF-GAMES.md §2 and §2b, docs/DESIGN-LEARNING-ENGINE.md,
docs/VOICE.md, src/quest/engine.ts lines 1-100. Do NOT edit engine files
(srs.ts, store.ts, engine.ts, voice pipeline). Fix game files only. Branch from
palabra-rebuild. Never merge to master.

GOAL
All 55 games plug into the vocabulary engine (5,000 words) and the F5 voice.
Any word can appear in any game; every word and every line of Spanish the
player sees is also spoken from an existing F5 clip. A game with no swappable
learning words FAILS.

TWO KINDS OF SPANISH
A) FIXED THEME (may be hard-wired): part of the level, e.g. a river labelled
   "Río" you jump over, a "Meta" sign, a boss name, a fixed instruction. Its
   text lives in src/quest/spoken.ts (or the game's name/howto) so it has an
   F5 clip. It is never sent to ctx.answer, never a right/wrong option, never
   counts toward the goal. To also TEACH that word, it must be a normal word in
   the word list; the engine then decides when it is asked.
B) SWAPPABLE LEARNING ITEMS (mandatory, most important): every floating
   object, falling word, target, option, bubble, crate, tile, card, enemy or
   platform label, answer — anything the player identifies, collects, shoots,
   matches, spells or chooses. They come ONLY from ctx.round()/ctx.item(): a
   ball, chair, sun... any word, any picture. Art comes from the word's picture
   via ctx.item, not a hand-picked sprite per word.
Slots per game: each round = 1 target + at least 2 distractors (up to 6 where
the layout allows), all from the engine; at least 8 learning slots per level,
words changing each round; learning slots are the core action, not decoration.
If a game cannot meet this, mark FAIL and propose a redesign.

STEP 1: put at the top of every game file
  // CONTRACT fixed: [río, meta, ...]   swappable: [floating objects, targets, options]
(anything not listed as fixed counts as swappable)

STEP 2: for EACH of the 55 games report PASS/FAIL per check, then fix:
 1 Swappables come only from ctx.round()/ctx.item(): no imports of words.ts,
   stations.json or WORDS; no hard-coded vocabulary outside the fixed list; no
   Math.random() word pick; no fixed word-to-art mapping.
 2 Learning answers go only through ctx.answer(correct,x,y,word?,soft?).
   Hazards use ctx.hurt(x,y) (costs a life, never marks a word wrong). Fixed
   items never call ctx.answer.
 3 Swap test: works with any word: 1-20 letters, accents/ñ/¿¡, picture present
   or absent, 2-6 options; text shrinks or wraps. Run
   node scripts/qa/game-bot.cjs <id> with normal words AND stress sets (very
   long words, 1-2 letter words, words with no picture).
 4 Missed words come back via the engine only: call ctx.round for EVERY round;
   never cache a round, re-ask a miss yourself, or skip a repeat.
 5 Voice: every swappable word is spoken with ctx.say/ctx.setPrompt using the
   exact word text the engine gives (clips are keyed by exact text; never
   modify, concatenate or re-case it). Every fixed line, prompt, howto and
   label is in src/quest/spoken.ts / name+howto. No inline say("...") in game
   files. After any spoken-text change run the voice pipeline;
   python3 scripts/voice-check.py --strict must pass. Never ship a Kokoro draft.
 6 Speed, spawn rates, timers scale with ctx.speed; lives, goal, progress from
   ctx; hint mode highlights the correct target; 10-level ramp.
 7 Input works on touch, keyboard and D-pad/gamepad through engine input
   functions only (no raw window/document listeners); buttons focusable.
 8 None of the removed childish games: globos, topos, escondidas, pesca, canon,
   cesta, plinko, ruleta.

ANSWERS MUST MATTER
The goal, progress, level-complete and stars must be reachable ONLY through
correct Spanish answers. Ignoring the words, spamming, or dodging while
ignoring targets must make the player lose or stall.
 9 WRONG ANSWER = CONSEQUENCE + SPECTACLE. Every wrong word/option must (a)
   cost something real (a life, power-up, shield, armor charge, time or
   progress) through ctx.answer(false) and (b) fire a unique, loud,
   game-specific effect that is visible AND audible: explosion/bang, fire,
   melting, shattering, lightning, screen shake, smoke, crumbling platform,
   flood... fitting the theme (ctx.sfx + the engine's fx). A red flash or a tiny
   popup is NOT enough.
10 RIGHT ANSWER = REWARD + SPECTACLE. Each correct answer gets its own dramatic
   visible and audible effect: fireworks, sparkle burst, target exploding into
   coins, power-up surge, combo flash. Streaks (3/5/10) escalate. Effects must
   read with the sound off, and the sound must read with the screen off.
   If ctx.sfx's built-in sounds are not enough, vary/combine them and tell me
   what extra sounds you need; do not add unlicensed audio files.
11 Hazards (ctx.hurt) are separate and not scored as wrong words; only choosing
   a wrong WORD is a wrong answer.

DELIVERABLE
One table: game id x checks 1-11 (PASS/FAIL, what changed); the CONTRACT line
per game; swappable slots per round and per level; for each game: wrong-answer
effect, right-answer effect, what a wrong answer costs, and why the goal needs
correct answers; bot results after fixes (normal and stress sets); and any game
that cannot comply, with the reason. Tell me when done; I will review the diff
and integrate.
```
