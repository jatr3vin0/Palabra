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

> **Corrected 29 Dec (owner found *docena* still with 8 eggs): "0 open" was not true.** The script only asks "was it changed?", never "is it right now?". All 430 were looked at again one by one, large, next to the word: see "Looked at again, 29 Dec" below.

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

**Result on 28 December, all 40 roads with the late thumb:** boy upright 39 won, 1 lost fairly (road 23); boy sideways 36 won, 4 lost fairly (roads 4, 32, 33, 34); girl upright 39 won, 1 lost fairly (road 26). All three: 0 stuck, 0 errors, 16 to 22 questions on each road. The girl sideways was not walked.

## Seen by eye in the pictures of all 40 roads (28 December)

| What was wrong | Now |
|---|---|
| paving with a seam down the middle and joints like stairs (all running roads) | laid in thin strips that lean to the horizon |
| road 1: a half-road hump of the old drawing | gone |
| roads 21 and 30: the great wave was made of ovals on a flat box | painted wave |
| road 39: the islands were flat green strips | island with sand and round corners |
| road 7: flat flood | painted water with ripples, seen full size |
| road 36: mist piled up until half the picture was white | thinner and spread out: road and trees seen on both sides all the way |
| *la fuente* showed a fountain and said "the spring" | "the fountain" |
| *dar la mano* | "to shake hands" |
| 33 places with British spelling (colour, neighbour ...) | American, `scripts/vocab/build5000/american.py`, `--check` = 0 |
| *español* showed the flag of Spain; the game is Mexican first | new painting (4 cents): the girl speaks, in her bubble Ñ and the flag of Mexico, like *inglés* |

## All screen sizes (28 December, second look)

New tool: `scripts/inspect/all-sizes.cjs <WxH> <folder>` shows all 55 games on one size, checks buttons, the goal, the edges and, on a computer, real keys and a real mouse. Run on 375x667 and 667x375 (iPhone SE), 820x1180 and 1180x820 (iPad), 1440x900 (computer): 55 games each. The three small changes made after those runs were looked at again on a few games and roads only.

| What was wrong | Now |
|---|---|
| **computer: all 55 games in a narrow upright board between two empty blue sides** | the game fills the whole window, as on phone and iPad; arrow keys, space bar, mouse and buttons reach all 55 |
| on every glass higher than 323 the note "✓ last answer" was half hidden behind the word bar | it stands clear under the bar |
| iPhone SE sideways: the "?" lay on the goal, "1/" instead of "1/8" | readable; the tool now shouts when anything lies on the goal |
| "¡Hora dorada!" stood behind the lightning button (upright) | above the buttons |
| roads on iPad and computer: the word bar stayed as small as on a phone | bar, hearts and hints grow with the glass, the hero stays below the bar |
| after a miss the next question already stood dimly behind the right answer (Laberinto, Empuja) | hidden until the right answer has been seen and heard, all 55 games |

## The games (worker 2) and the joining

| Note | Answer | Proof |
|---|---|---|
| the first sound of a kind came late or not at all (about 30 games) | done for all 55 | sounds are opened before play, `scripts/sfx/gamesounds.py --check` |
| the old question stayed on the bar after the answer (Serpiente) | done for all 55 | answered = picture, word, meaning and a green edge; the bar goes away in the breaks |
| confusing pairs: carro/barato, luego/butterfly, toca/drum, hermano/friend, ganó/prize | done | the shared rule keeps each pair apart, tested one by one |
| sideways taps, covered pictures, cut strips, storage full | done | join worker's retests, game contract run again |
| road card covered on small sideways phones | done | 37 pages on 9 screen sizes |
| *Calle* was lost three times in the first hour | done today | cars slower on levels 1 and 2; on levels 1 to 3 a stumble never takes the last heart, only a wrong word does |

**All 550 levels (28 December):** `LEVELS=1-10 bash gc.sh p`: 55 games, 10 levels each, upright: 4,290 checks passed, 1 failed. The one: a player who only guesses won Barriles level 2. Played 150 times more he won once and was right in 25 of 100 answers, which is pure luck with four choices; worked out from the rules, a guesser wins about 1 game in 1,000. The game stays. The test now plays such a win 40 times again and fails at two wins. **Sideways: 4,291 passed, 0 failed.** After the layout change sideways was run again on levels 1, 5 and 10: 1,673 passed, 0 failed.

**Taught before asked** (`taught.cjs`, a child who knows nothing, levels 1, 5, 10): 165 runs, 0 faults. The test first shouted at "Yo tengo pan" in Frases although *yo, tengo, pan* had been taught; it now accepts a sentence only if every word of it was taught, and it no longer says "0 faults" when it played nothing.

**The right answer after a miss:** 55 of 55 games upright and sideways, sideways all 55 cards looked at.

**True pictures** after the new sheets (`true-pictures.cjs`), Chrome's engine: 4,611 cells and 4,139 words in 5 places each, upright and sideways, no wrong one. Its Safari half could not run here (Playwright's WebKit is not installed); what was seen in Safari's engine is the next line.

**Safari's engine** (`safari.py`, upright, level 2): 55 games opened, 0 errors, no blank plate. In 11 games it has no plates to look at (bare pictures); photos of those 11 were looked at by eye, all pictures there. That is how the next fault was found:

| What was wrong | Now |
|---|---|
| a game that starts straight from another one still showed the question of the last one on the bar ("God is love" in Carriles and Escalada) | the bar is empty at every start; `all-sizes.cjs` looks for it |

**After all these changes:** levels 1, 5 and 10 of all 55 games again: upright 1,673 passed, 0 failed; sideways 1,673 passed, 0 failed. The runs over all ten levels were made just before the layout changes.

## Worker 1, the family branch (29 December 2026)

| What the worker did | Checked | Now |
|---|---|---|
| Conecta: the loudspeaker of a missed word comes back | `wire-retry.cjs`, all ten levels both ways | joined |
| Frases: two wagons never sound alike | `train-cue.cjs`, all ten levels both ways | joined with the Spanish syllables of the main branch |
| open point: a sign on path 3 repeated the word of the bar | followed: every word without a painting did that, in games, paths and opening lesson | repaired by the main session (family year, rows 58 to 61) |

## Still open

| Point | What it needs |
|---|---|
| ~~458 lines to record~~ | done 28 Dec: 13,236 of 13,236 lines recorded and checked |
| the last word on the recordings | a native Mexican speaker |

## Looked at again, 29 Dec (owner: "Can you check your work?")

Nothing was changed in the game; this is the list for the next round of repairs. The 138 pictures were looked at one by one (205 px) next to the word and the complaint, the 75 meanings and 145 sentences were read, the 72 look-alike pairs were run through `clash()`.

| Kind | Findings | Right | Still to do |
|---|---:|---:|---|
| Pictures | 138 | 126 | **wrong:** *docena* (8 eggs), *casi* (hits the target), *retroceder* (arrow points forward), *ligamento* (arrow on the pad between the bones), *pestaña* (arrow beside the lashes). **stains left by my repairs:** *ayer*, *sobrino*, *cuchilla*, *manantial*. **unclear:** *mudo* (reads OK), *de nada* (reads goodbye), *modesto* |
| Meanings | 75 | 64 | nine names small in Spanish (*vaticano, moisés, buda, hércules, calvario, nochebuena, venus, napoleón, escocia*; worker 1 shows them with a capital in codex-test-1), *cisterna* (picture is a *tinaco*, sentence says toilet), *sentar* (she sits down by herself: that is *sentarse*) |
| Sentences | 145 | 144 | *nacionalidad*: new sentence still waits for its recording |
| Look-alikes | 72 | 72 | |

- **docena:** the owner's own picture (12 eggs, two rows of six, the number 12) is ready, cut out, in `docs/pictures-waiting/docena.png`. Use it, not the egg cups of codex-test-1.
- **Worker 1's 260 pictures:** all looked at. Really wrong: *casi, sentar, cisterna, retroceder, ligamento, mudo, equivocar, equivocarse, bacteria* (a virus), *capítulo* (an empty yellow page). The others are right and could be clearer.
- **THE LAST VOWEL (new, a hole in `voice-check.py`):** worker 1 heard *derecha, cosecha, capucha, catorce* without their last vowel. True: the sound model (wav2vec2 phonemes) hears no last vowel either. All 3,334 recorded words that end in a vowel were run through it: **77 suspects** (softly said or cut). Record them new, and add this test to `voice-check.py`. In order of the road: derecha (1), sube (2), parque (4), oso (10), catorce (11), come (13), tampoco (14), esposa (14), mapache (15), parte (16), leproso (16), caso (18), corte (18), generoso (18), peso (19), muerto (19), defensa (19), proceso (20), permiso (20), puerto (21), perderse (21), la boca (21), comienzo (22), curioso (23), extenso (23), poderoso (24), regreso (24), beso (24), jitomate (25), sonrisa (25), fracaso (25), anoche (25), exceso (25), chayote (25), marca (26), gesto (26), preciso (26), paraíso (26), rendirse (27), moverse (27), perfume (28), probarse (28), banca (29), descuento (30), vistazo (30), tope (30), retraso (31), cosecha (31), payaso (32), noroeste (33), broche (33), impulso (35), balanza (35), huerto (35), envase (35), dique (35), incienso (35), realista (36), peluche (36), lluvioso (36), mazo (36), yate (36), marisco (36), popote (36), sauce (36), bache (36), cacahuate (37), boliche (37), peludo (37), maza (37), recluso (38), papalote (38), capucha (40), medusa (40), estuche (40), atreverse (41), oponerse (41).
- **New rules:** a finding is done when somebody has LOOKED at the result (picture large, next to its word), never because it was changed. A picture that shows an amount is built by copying the thing, never by asking the painter to count.
