# The five workers: every note, checked (bible §12, step 5m)

Started Monday 28 December 2026. Nothing here is taken from a worker's word alone: each line says how it was checked.
**Done** = in the game and seen working. **Waits** = finished, but its recording comes from the Google batch (`colab/batch.json`). **Not a fault** = looked at, left as it is, with the reason.

| Worker | Branch | What they made | Joined |
|---|---|---|---|
| 1 | `app-reward` | pages around the games: league, missions, progress, album, bakery, settings, armor | yes |
| 2 | `games-night` | all 55 games, ten levels each | yes |
| 3 | `engine` | which word comes when | yes |
| 4 | `paths-night` | the 40 roads | yes |
| 5 | `word-check` | every word, picture and sentence looked at | yes |

## Words, pictures, sentences (worker 5: 430 findings)

`python3 scripts/vocab/build5000/word_check.py` compares all 430 findings with the game's data of today. Result: **350 done, 80 wait for a recording (all 80 are in the batch), 0 open.**

| Kind | Findings | Done | Waits |
|---|---:|---:|---:|
| Pictures and artwork | 138 | 138 | 0 |
| Meanings | 75 | 75 | 0 |
| Look-alike pairs | 72 | 72 | 0 |
| Sentences | 145 | 65 | 80 |

Found only by this second look, after the list was thought finished:

| Point | What was done |
|---|---|
| *cuadrada* showed a window, a box and a circle | plain red square, never beside *cuadrado* |
| *agachar, desmayar, esforzar, jubilar* are said with "se" in Mexico | *agacharse, desmayarse, esforzarse, jubilarse*: ready, go in with their recordings |
| *florar* is hardly said | *florecer* takes its place (station 22) |
| *navidad* | *Navidad*, also in its sentences |
| *título* showed a diploma and said "title" | "degree (diploma), title" |
| *¿Cómo te llamas?* and *¿Cómo se llama usted?* had the same English | "(to a friend)" and "(polite)" |

## Recordings

| Note | Answer | Proof |
|---|---|---|
| 73 road lines without a voice | done | all 2,110 road lines have a clip |
| 13 flagged recordings | done | voice check: 12,914 clips, problems 0 |
| 8 missing recordings | 3 done (hiedra, géiser, overol), 5 wait | batch |
| league, missions, progress need a spoken explanation | lines written and built in, 3 wait | stay silent and unwritten until recorded |
| "Oeste", "cae" sound off (owner) | 136 words with the wrong strong syllable, re-record waits | every one-word clip was measured (5,624) |
| words rejected for spelling although they sound right | done | checker knows ie/hie, y/i, n/m before p, b, v |

## The engine (worker 3)

| Note | Answer | Proof |
|---|---|---|
| tell the engine how many choices were on the board | done | `engine.ts` passes `offered`, `link.ts` passes 2; 90,258 answers logged, all with a number |
| a skipped lesson must not count as seen | done | in code |
| orders without a practice card | done | in code |
| a listening mode for children who do not read | done | in code |
| first stop has 33 words, test wanted more than 100 | done | plan and test agree; both simulations pass |
| road names spelled differently from the word list (119) | done | `scripts/inspect/road-words.ts`: 1,616 places, 1,066 words, all 119 found, 0 problems |
| the same object asked twice in a row on road 1 | done | never the word just asked, never one spoken a moment ago |

## The roads (worker 4)

| Note | Answer | Proof |
|---|---|---|
| a player who follows only the lit buttons got stuck on many roads | done, and not fully before today | see "The slow thumb" below |
| the hero is hard to see on some roads | done | light edge and dark shadow on all 40 |
| wooden ledges melt into brown rooms (11, 22, 26) | done today | light edge and shadow under every ledge, all roads |
| one slip in the last flight lost the whole road | done today | another landing while hearts are left |
| one obstacle could take three hearts | done today | one obstacle, one heart at most |
| a stumble took the last heart | done today | only a wrong word can end a walk |
| up to 127 seconds without a question | done today | questions spread over the time that is left |
| market of road 3, stone push | done | road 3 won by the walker both ways |
| B1, B2, B5, B6, C1 | did not come back | walked again |
| old saves can open a road before three wins | not a fault | nobody loses anything |

## The slow thumb (28 December, found by the second look)

The old test player answered a light in a tenth of a second and won nearly everything. A child's thumb is later. With a thumb 0.6 seconds late, eleven roads could not be finished. Nobody had seen it. Fixed in the shared code, for all side roads:

| Dead end | Where it was seen | Now |
|---|---|---|
| he ran past the place where the light says "down", the arrow turned round, he ran past again, for ever | 3, 6, 25, 26, 29, 32 | he stops at the lit place until the thumb lifts |
| he jumped over the small ledge and back, six times | 4 | he comes down on the ledge he has to land on |
| the same at places where he must stand still, also at the Cross | 13, 29, 32 | he stops there |
| fallen into the water under a palm: no stroke was high enough to get out | 10 | he leaps out onto the ledge |
| the hand pressed twice on the cart dropped him through the rail, and it pushed against a post for ever | 15 | the hand does nothing on the ride; if he ever falls he is back at the start of the rail |
| bouncing on springy ground the lights never came on, because he never "stood still" | 33 | they come after six seconds |

New: whoever loses a game or a road starts the next try with one more heart (two after a second loss). A win ends it. (`comeback` in `bag.ts`.)

Test for the future: `STEPS=12 bash walkall.sh` (road walker with the late thumb); it belongs to every check of the roads.

**Result on 28 December, all 40 roads with the late thumb:** upright 39 won, 1 lost fairly (road 23); sideways 36 won, 4 lost fairly (roads 4, 32, 33, 34). Both ways: 0 stuck, 0 errors, 16 to 22 questions on each road.

## Seen by eye in the pictures of all 40 roads (28 December)

| What was wrong | Now |
|---|---|
| paving with a seam down the middle and joints like stairs (all running roads) | laid in thin strips that lean to the horizon |
| road 1: a half-road hump of the old drawing | gone |
| roads 21 and 30: the great wave was made of ovals on a flat box | painted wave |
| road 39: the islands were flat green strips | island with sand and round corners |
| road 7: flat flood | painted water; close-up still to be looked at |
| road 36: mist piled up until half the picture was white | thinner and spread out; new picture still to be looked at |
| *la fuente* showed a fountain and said "the spring" | "the fountain" |
| *dar la mano* | "to shake hands" |
| 33 places with British spelling (colour, neighbour ...) | American, `scripts/vocab/build5000/american.py`, `--check` = 0 |
| *español* shows the flag of Spain; the game is Mexican first | **open:** new painting ordered in words, not painted yet |

## The games (worker 2) and the joining

| Note | Answer | Proof |
|---|---|---|
| the first sound of a kind came late or not at all (about 30 games) | done for all 55 | sounds are opened before play, `scripts/sfx/gamesounds.py --check` |
| the old question stayed on the bar after the answer (Serpiente) | done for all 55 | answered = picture, word, meaning and a green edge; the bar goes away in the breaks |
| confusing pairs: carro/barato, luego/butterfly, toca/drum, hermano/friend, ganó/prize | done | the shared rule keeps each pair apart, tested one by one |
| sideways taps, covered pictures, cut strips, storage full | done | join worker's retests, game contract run again |
| road card covered on small sideways phones | done | 37 pages on 9 screen sizes |
| *Calle* was lost three times in the first hour | done today | cars slower on levels 1 and 2; on levels 1 to 3 a stumble never takes the last heart, only a wrong word does |

**All 550 levels (28 December):** `LEVELS=1-10 bash gc.sh p`: 55 games, 10 levels each, upright: 4,290 checks passed, 1 failed. The one: a player who only guesses won Barriles level 2. Played 150 times more he won once and was right in 25 of 100 answers, which is pure luck with four choices; worked out from the rules, a guesser wins about 1 game in 1,000. The game stays. The test now plays such a win 40 times again and fails at two wins. Sideways: running.

## Still open

| Point | What it needs |
|---|---|
| 458 lines to record (80 sentences, 136 wrong strong syllables, new and missing lines) | the owner starts the Google notebook; until then the strict voice check is red and there is no new phone link |
| every asked word was taught before (`taught.cjs`) on the newest build | to be run |
| right answer after a miss, sideways; the girl; iPad and computer by eye; Safari's engine; true pictures after the new picture sheets | to be run |
