# FINAL REVIEW (29 and 30 Dec 2026)

The owner's assignment is `docs/FINAL-JOB.md`. Every single finding with its proof: `docs/final-review/register.tsv`. Open pictures and recordings: `docs/FINAL-ASSETS.md`.

<!-- head -->
**Recommendation: READY WITH KNOWN LIMITATIONS.** Ready for the owner's own playtest now. No open problem is known that loses progress, teaches something false or blocks the way. The limits stand in section 6; the biggest is that no real child, no native speaker and no real iPhone has tried this version.

**The version:** what stands on `master` is what the family plays (https://palabra-f4g.pages.dev). It is prepared on `palabra-final-review` and reaches `master` only as the same commit, after its full run was green on all eight computers (owner, 30 Dec 2026: "have it merged and published and On cloudflare"). `git log master` lists every version since.

**In short:** the five workers, Codex A and Codex B are all joined with their latest commits (section 2). Every finding and its verdict is counted in section 1. Still broken: 0. Pictures: of the 239 that could be clearer 203 are exchanged and 34 stay with proof (30 and 31 Dec), 2 stay for now (después, luego); none is false. Open recordings: 0.
<!-- /head -->

## 1. The numbers

They are counted from the register by `python3 scripts/final/register.py`, never typed by hand.

<!-- numbers -->
| Verdict | Findings | Underlying problems |
|---|---:|---:|
| VERIFIED FIXED | 744 | 592 |
| FIXED DURING FINAL REVIEW | 549 | 526 |
| PARTIALLY FIXED | 0 | 0 |
| STILL BROKEN | 0 | 0 |
| NOT A DEFECT — WITH EVIDENCE | 45 | 45 |
| OUTSTANDING ASSET | 2 | 2 |
| UNVERIFIED | 0 | 0 |
| **All** | **1340** | **1165** |

| Found by | Findings | Verified fixed | Fixed during final review | Partially fixed | Still broken | Not a defect — with evidence | Outstanding asset | Unverified |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Worker 1 | 407 | 124 | 243 | 0 | 0 | 38 | 2 | 0 |
| Worker 2 | 29 | 29 | 0 | 0 | 0 | 0 | 0 | 0 |
| Worker 3 | 50 | 42 | 4 | 0 | 0 | 4 | 0 | 0 |
| Worker 4B | 19 | 18 | 1 | 0 | 0 | 0 | 0 | 0 |
| Worker 4 | 40 | 40 | 0 | 0 | 0 | 0 | 0 | 0 |
| Codex A | 47 | 47 | 0 | 0 | 0 | 0 | 0 | 0 |
| Codex B | 27 | 27 | 0 | 0 | 0 | 0 | 0 | 0 |
| Worker 5 | 430 | 417 | 13 | 0 | 0 | 0 | 0 | 0 |
| Claude, 28 Dec | 77 | 0 | 75 | 0 | 0 | 2 | 0 | 0 |
| Final review | 214 | 0 | 213 | 0 | 0 | 1 | 0 | 0 |

Findings the workers reported: **1049**. Found before or during this review by Claude: **291**. The same fault described twice counts once under "underlying problems"; every original number stays in the list.
<!-- /numbers -->

A verdict means:

- **VERIFIED FIXED**: a worker (or the 28 Dec round) repaired it, and it was checked again in the joined game: the original complaint is gone.
- **FIXED DURING FINAL REVIEW**: it was still there, or came back when the parts were joined; repaired now.
- **OUTSTANDING ASSET**: the picture is not false, it shows its word, but it could be clearer. Every one of them was looked at.

## 2. What was joined

| Part | Branch and commit | What it brought |
|---|---|---|
| Before | `path-link` `cb5114313fc8811db2dae185b7e0b58c53b890fd` | The game of 28 December: 55 games, 41 stops, 5,010 words, worker 5's 430 word faults already repaired |
| Worker 1 | `codex-test-1` `167635ec882be4d0013de285e1bd41aecca4e5d4` | Every picture graded without its word; meanings, orders, exams; what may count as "learned"; four levels nobody could reach |
| Worker 2 | `codex-test-2` `78f7e4dc419414697dff801c740d96cf9811d987` | The 55 games in the hand: nothing under the thumb buttons, notices never over an answer, clearer goals in eleven games |
| Worker 3 | `codex-test-3` `01f6968ba732c2ea831557c7904bd20138c51833` | The 40 roads and all pages as seen on small, large and sideways phones |
| Worker 4A | `codex-test-4` `823adbbf9cfaa7ab9bd541693921d932a737ab5b` | The save, several children, clock, signal, updates; and eleven old checks that said "all right" when it was not |
| Worker 4B | `codex-test-4b` `bea00342b454743bd7e6ecaa8342efea8a114703` | Rewards, collections, exams and restoring a save never pay twice and never teach falsely |
| Worker 5 | reports on `codex-repair-reports` `670ed2b28eaa40e37a9a2f104ca9884150c6f870` | 430 faults in words, meanings, sentences and pictures |
| Codex A (five passes) | `codex-independent-A` `1ee608ad8570002789921c07a3ece88bb71d2136` | Saves that survive a second window, a full phone and an interrupted restore; an offline game that no error page can break; announcements that do not follow into the next page; a stricter test system; no choice of a child can undo another window's purchase; the safety copy a parent agrees to is the one that comes back; a road opens after three lost downloads. The fifth pass was attacked independently before it was joined: `docs/final-review/A-FIFTH-PASS.md` |
| Codex B | `codex-learning-repairs` `c16b8514e80860df5e0aa80cf22fc92668bc31a2` | Only an independent choice counts as learned; old words get their turn; exams that cannot be copied; a slow thumb is no longer a word mistake; no exam can be won by comparing the buttons |
| The 40 roads | `path-doors` `c2b1bd78ceb8132bf495ca942e7a0ed994499930` | Source of the roads; built into the joined game |

All of it lies on the branch `palabra-final-review` and, since 30 December 2026, on `master`. No worker's branch was changed and nothing was forced.

### The points that needed care

| Point | What was done | Proof |
|---|---|---|
| Worker 3, E3: exam report after a perfect exam | Worker 1's way of ending an exam and worker 3's first row (`passed()`) are both in `games/exam.ts` | `test-3/repairs.cjs exam` (A0, A1, B2; three sizes), `test-1/exam-repair.cjs`, `test-4b/exam.mts` |
| Worker 3, G4: cars and planes under the thumbs | Needs worker 2's button work | Looked at in the joined game: Calle 667x300 and Aviones 375x560, levels 1 and 6. Every answer and every place where the hero can stand is clear of the buttons; cars only drive in and out under the see-through buttons at the edge |
| Worker 4A, 18: a phone without room for the new version | Answer first, store afterwards, oldest pictures make room. It works from the first start of this version on | `test-4/updates.cjs` |
| Worker 4B, 02 05 06 07 08 09 12 18 | Worker 4A's safeguards were taken as they are; the full set of armor asks the same account for its piece (`rewards.checkSet`) | `test-4b/integration.mts` and the gates of `test-4b` that were red alone, green on the joined game |
| Worker 4B, 03 | see E3 | `test-4b/exam.mts` |
| Worker 4B, 19: two restores in one minute | kept | `test-4b` finalRestore |
| Docena | The owner's own painting is installed as the source picture; worker 1's drawn replacement is gone. Twelve eggs counted on the card, neighbours in the sheet compared, a phone with the old game gets the new sheet | see `docs/FINAL-ASSETS.md` |

## 3. What the workers did not see

These were found by none of the five workers. They were found by reading the joined code, by looking at the pages as a new child sees them, and by running every worker's checks on the joined game.

<!-- missed -->
| No. | Weight | What was wrong | Repaired |
|---|---|---|---|
| F-01 | High | A phone with the game installed kept playing the OLD recording after an update: a recording keeps its name when it is made again, and the browser handed out its own old copy, which then stayed for the whole build. Repaired recordings would not have reached the players | scripts/pwa/sw.js asks the site whether the file changed. scripts/inspect/new-recording.cjs: old program fails, new one passes |
| F-02 | High | "Arma la Frase": the English under the pieces of a sentence was often false ("va" = he, "hecho" = fact, "a menudo" = to small, "No quiero" = no I want, "Dos por siete" = two through seven) | All 322 sentences read; 217 sentences, 307 pieces corrected by hand in scripts/link/frases.txt; scripts/link/frases.py fails when a sentence is cut in another way |
| F-03 | High | "Arma la Frase": 34 pictures showed another meaning (a pickaxe over "el pico", the peak; a girl who wants ice cream over "No quiero"; a shirt button over "pulsar el botón") | All 322 sentences looked at with their pictures; the 34 removed or exchanged; 17 more forms got a sense of their own in context.ts |
| F-04 | Medium | scripts/sim-engine.ts, the test of the teaching engine, had been failing since 28 Dec and stood in no list of checks | Rules of today written in, passes; quality/checks.mjs is now the one list of all checks |
| F-05 | High | word_check.py called a picture repaired when only its file had CHANGED. So the 8-egg docena was reported as fixed | A picture counts only when somebody looked at exactly this painting (scripts/pics/looked.tsv keeps its fingerprint) |
| F-06 | High | The earlier hearing test of all recordings ran in four lanes that overlapped: 1,064 recordings were heard twice and as many never | listen.py works on a fixed sorted list; "join" fails when one recording is missing or listed twice |
| F-07 | Medium | The new eye button of the lesson (picture help without sound) was nearly invisible on the dark ground | White button, looked at on the phone sizes |
| F-08 | Medium | The recorder filled the hole in a sentence with a missing word ("David … pan en casa.") with a stray vowel | f5_clips.py says each side alone and puts 0.7 s of real silence between |
| F-09 | Medium | Sideways, the counter "0/9" of a village lay on top of its first picture (all nine villages) | Counter stands under "Salir"; all nine villages looked at again at 741x323 |
| F-10 | Medium | Before the Cross a chest said in writing "¡Una pieza de armadura!" (never spoken) and gave fifteen coins; no armor ever came | The chest shows as a picture what is really given; page and giving ask the same question (armorComes). scripts/final/chest-look.cjs: coins before, armor after the Cross, both ways, 4 of 4; looked at |
| F-11 | High | Joining fault (worker 1 + worker 4B): after three answers in a hard exam at stop 2, untaught words ("tribu", "alergia") entered his practice | games/exam.ts no longer marks a repeated word as "seen"; worker 4B's test second/placement.cjs and its gate |
| F-12 | Medium | The fake sound of seven tests said "finished" without having played: since the rule "an answer counts only when the word could be heard" they would have simulated children who hear nothing | stretch, family-year, ten, paths, taught, peek, backpack: the fake sound now ends like a real one; backpack-guards.cjs and six days of family-year.cjs pass |
| F-13 | Low | Smallest phone held sideways, full armor and more than 12,000 points: the goal counter slid 5 pixels under the "?" (only in the engine of the iPhone) | fitRow.ts lets the row become smaller before it covers anything; worker 2's notices.cjs in WebKit on GitHub |
| F-14 | Medium | One look round the armory once stopped every new word for ever (family year 7, repaired on 28 Dec), but no test would have noticed its return | scripts/sim-engine.ts looks round 40 words and counts the free places; quality/selftest.mjs puts the fault back and it is found |
| F-15 | Medium | A test (pwa.cjs) rewrote the very program the other tests were playing; the first push of a new branch counted as "nothing changed" | quality/run.mjs works on real copies, compares the fingerprint of the program at the end, and an unknown beginning means everything; three examples in quality/selftest.mjs |
| F-16 | Medium | The "?" page was up to 22 pixels too high for a small phone (320x525; in the engine of the iPhone also 375x560): the green button that leads back reached over the lower edge | Help.tsx makes the whole page a little smaller when it does not fit; scripts/inspect/help-fits.cjs: 55 games on six phones, 330 pages, 0 bad (before: 4 of 8 games bad on the small phone) |
| F-17 | Medium | When the file with the roads was lost once on the way, the road was replaced by a level of another game | paths/link.ts asks a second time by itself; scripts/inspect/dark-page.cjs, "roads missing once" |
| F-18 | Low | Laberinto: the longest meanings ("accommodation", "representative") stood in letters of 8 pixels or lost their first letter at the edge of the glass; in Pirámide two neighbours that had no room both stepped up and covered each other ("neverthele psychological") | draw.ts: never under 9 pixels, never off the glass, neighbours step up and down in turn, in every game; new check plates-long-p and plates-long-l with the twelve longest meanings of the bank |
| F-19 | Medium | The listening program called good recordings "lisped, like in Spain": it learned from Castilian books and writes θ for c and z out of habit (347 recordings, 90 of 258 with "-ción"). Good new takes were thrown away for it, and 8 recordings that really lisp (procesión, traicionar, dieciocho, voz, celoso …) were lost in the crowd | sounds.py lisps(): the air itself is measured; a real θ is as weak as an f, 21 dB under an s, the wrongly accused ones 1 dB. All 352 were measured; the 8 real ones are named by listen.py judge and made again |
| F-20 | Low | "el serpiente" instead of "la serpiente" in 32 recordings of the first prototype (src/games, crossing the road) | Not part of the game that is delivered: none of these sentences is in its program (dist-quest/assets searched). The prototype stays as it was; when it is ever used again: articleFor() in src/games/templates/road-cross-word/rounds.ts |
| F-21 | Medium | The eye button of the lesson (help with a picture) and the ear in "listen, then touch" above most games were the word cards of "ojo" and "oreja": a grey head with an arrow. In the size of a button it looked like a duck | Our own clear eye and ear in the sheet of small signs (scripts/art/emo.txt); looked at on the lesson and the exam |
| F-22 | Low | Nothing noticed when the sheet of small signs was painted anew without new fingerprints; the game then shows the emoji of the phone | New check picture-prints in every run; example old-prints in the self-test |
| F-23 | Low | A won game is kept with its coins and its chest at once, the words of the last half second only 0.6 s later: a phone that dies exactly on the result forgot them | QuestApp.tsx settle(): the words are written first; w4-transactions win, killed 0 ms after the result |
| F-24 | Low | In the iPhone's browser engine a saving step that had run out of time got its answer late and tried to write into the closed step (an error in the log; the step is repeated, nothing was lost) | box.ts after(), used at all four places; w3-town in WebKit on GitHub |
| F-25 | Medium | When the file with the 40 roads was lost on the way, some browsers never ask again for the same address: no road could be opened until the game was started again | link.ts asks again under a new address; dark-page with the file missing once and three times, Chromium and WebKit |
| F-26 | Medium | 98 recordings began with another vowel than they should ("ol es" for "Él es", "eyuda" for "ayuda") | All 166 lines that the ear suspected were made again; measured afterwards, 98 of the old ones were really wrong and 68 had been right (a short e). Today 0 of 13,235 recordings begin with a wrong vowel; list docs/final-review/remade.tsv; voice-check --strict |
| F-27 | Low | Five tests asked too early and were right or wrong by luck: they took a promise for an answer, or pressed a key while the train still showed its sentence | The registry check refuses such a wait in every test file; game-frases 70 of 70 |
| F-28 | Medium | The test "random thumbs on the roads" played no road at all (it looked for the road NaN), and "wild fingers" played one phone for one minute | road-monkey plays all 40 roads, wild-fingers four phones for four minutes each; both count what they really played |
| F-29 | Low | The voice check took 6 minutes on GitHub instead of 8 seconds because it measured all 13,000 unchanged clips each time; the self-test then ran out of time | scripts/voice-f5/loudness.json: measured once per clip, tied to the fingerprint of its bytes |
| F-30 | High | "derecha" stood on the left side at half of all gates (all 40 roads) and in most games: a child who hears "derecha" and steers to the right was told he was wrong | One rule in shared code (draw.ts sided, sidedSpots) for games, lessons and roads; 0 of 40 roads right before, 40 of 40 after; positions measured on the glass in all games, both ways |
| F-31 | Medium | "sube" and "arriba" stood below "baja" and "abajo" in Cápsulas, Módulo, Selva and Barriles | Same rule for stacked answers; measured both ways |
| F-32 | Medium | A second number stood beside a number word in Conecta, the market and Misiles ("cuatro ×2") | numbers-alone.cjs: red on the old game in all three, green now in all games |
| F-33 | High | "piedra" was a large hand with a pebble, "mano" a grey body with a tiny hand: who hears "mano" picks the stone | Hand and stones from our own paintings; both looked at on the real card; all 3,938 pictures looked at again in card size, no third one found |
| F-34 | Low | After three lost downloads in a row a road was replaced by another level | Found by Codex A at the same time (CA-39); that better repair is in: four tries under four addresses |
| F-35 | Medium | A road file that arrived empty (an answer without a body) was taken for a road: no error, nobody asked again, and after 25 seconds the road was given up | link.ts looks whether the file really holds the roads and asks again; scripts/final/restore-road.mjs road: six kinds of loss, once and three times, with and without the installed game |
| F-36 | Low | Quality system: a slip of the pen in the name of an input would have protected nothing, and the check stayed green | quality/run.mjs says BLOCKED; scripts/final/challenge-runner.mjs tries this and 24 other tricks, none works |
| F-37 | High | Conecta from level 6 on: "derecha" or "izquierda" could be asked for without a socket on the board, so the round could not be solved. My own repair F-30 had made it | games/brain.ts: the word that is asked for always changes places with a neighbour that has a socket; all ten levels played both ways, 160 of 160 |
| F-38 | Medium | A child without signal was asked for words without a voice (the written word stood there instead): the phone fetches ahead what the next stops need, but not the dictionary form of an order ("cierra" was there, "cerrar" not), nor words missed ten minutes ago, words that had waited more than a week, and the sentences of the train. The check for it had been green "at the second try" | ahead.ts asks the same functions as the lesson; new check ahead-complete: 41 stops, 16,479 words, 0 missing (the old program fails at 37 of 41); the runner prints the first output of every check that is only green at the second try |
| F-39 | Low | The listening program wrote "i" for a short, right e before n or m ("enfermedad", "encina"): fourteen takes each were thrown away for it | sounds.py second(): the second resonance of the vowel is measured. Our own words with en-/em- lie at 1,740 to 2,315 Hz, those with in-/im- at 2,337 to 2,582 |
| F-40 | Low | The first game after opening, in the golden hour: for up to a third of a second the row with hearts, notice and goal reached 25 to 106 pixels over the edge of an upright phone | fitRow.ts hears of a new notice and of a new screen size before the picture is painted; scripts/inspect/hud-first.cjs looks at every picture: old program 4 of 6 games over the edge, new one none |
| F-41 | Medium | Quality system: the check of the upper row in all 55 games did 330 cases, but only 1 was written down as expected, so a run that stopped after the first game would have been green | lib.mjs judge() refuses a number that lies far under what is really done; example "many" in the self-test; all other numbers compared, this was the only one |
| F-42 | High | In the iPhone engine the big map took up to 14 GB of memory and stood still: 24 of 24 openings, at stop 1, 20 and 40, upright and sideways; every place, medal and lamp had a soft shadow or grey of its own (134 to 330 filters on one page). The page of the missions had it too (43 filters, 4.9 GB), and the page of levels of the game Aventura had 40 of them (its memory stood still) | The same look without filters (PicView.tsx: flat, Grey, Shape): 0 of 24 openings, highest 1.25 GB, open in a quarter of a second; scripts/inspect/page-memory.cjs watches 30 pages, 55 games and 40 roads. Measured in WebKit on a test computer, not on a real iPhone |
| F-43 | Medium | In the iPhone engine the golden glow of the big button was painted again for every single picture, on almost every page: 9 to 20 pictures a second | full.ts: the glow is painted once and fades in and out; bakery sideways 13 to 37, missions 9 to 32, home page sideways 16 to 43 pictures a second on the same computer |
| F-44 | Medium | Quality system: a test could stand still without end (second-restore, 25 minutes, no word where), and browsers it left behind slowed down the tests after it | run.mjs ends everything a test leaves behind; restore-road.mjs names the question that got no answer. Cause found on 30 Dec: Chromium on GitHub's computers loses a "close" that arrives while the page is loading itself anew (3 of 3 there, 0 of 27 here); the page answered all the time, so it was the test and not the game. The test asks the page a question and closes it a second time; a page that does not answer is still a fault |
| F-45 | Medium | The page with the credits (settings, i) named music and sounds, but not the example sentences (Tatoeba, CC BY 2.0 FR), the word list (wordfreq, CC BY-SA 4.0) and the voice (F5-Spanish, CC BY-NC 4.0). Their licences ask for it as soon as the game is public. The README also claimed a permission for Bible verses that are not in the game | scripts/inspect/credits.mjs: 3 faults on the old version, 0 now; README written anew |
| F-46 | Medium | The finished folder had no 404.html. Cloudflare Pages then answers every missing file with the start page and "200": a page that waits for its program during an update would have loaded itself again and again, and a missing recording would have looked like a good one until it was played | scripts/build-static.sh writes 404.html; scripts/inspect/web-address.mjs: 1 fault on the old folder, 0 now |
| F-47 | High | "derecha" on the left or "izquierda" on the right on SOME boards of fifteen games: those that spread their answers over the glass (Empuja, Comecocos, Barriles, Buscaminas, Conecta, Túnel, Tambores) and those that change places after the same spot was right twice (Tuberías, Columnas, Bloques, Píldoras, Gemas, Neón, Excava, Hamburguesa), and "arriba"/"sube" below or "abajo"/"baja" above in twelve. My repair F-30 was only proved on the first two or three boards of each game | draw.ts placed: both rules at once for answers that lie about in both ways; every question of whole games, three levels of 52 games: 63 of 1,064 questions wrong on the old version for left and right and 103 of the first 653 for above and below, 0 of 1,174 and 0 of 1,136 now (scripts/inspect/sides-many.cjs, both screen directions) |
| F-48 | Medium | Empuja: every mistake made the level one answer longer, without end. A child in full armor who guessed a lot was asked for 28 answers where 14 were announced, more than five minutes (found by the family year) | games/depot.ts: six more at most, never more than half the level; scripts/inspect/many-mistakes.cjs plays all 52 games with a guessing child in full armor: 1 of 52 grew without end before, 0 now |
| F-49 | Low | The first game after opening, on a busy phone: for about a third of a second the row with hearts and goal could reach 47 to 65 pixels over the right edge (the goal under the "?"), because the glass got its final width after the row had been measured. The repair of 29 Dec only knew the other order | fitRow.ts watches the shell from its first moment, its class, and the arrival of the "?"; hud-first.cjs now also plays "a busy phone" (class and size news late): 4 of 12 wrong before, 0 now. Seen in the first try of w2-notices on GitHub (412 pixels on a screen of 360) |
| F-50 | Medium | Roads, thumb pad: a short tap to the left or right was timed with the clock (0.42 s). On a phone that paints nothing for half a second just then (a road that is still loading, an old phone) the hero went a third of the way or did not move at all | paths/PathGame.tsx: a tap is counted in pictures of the road, 85 ms each at most; scripts/inspect/slow-tap.cjs: 0.35 to 0.48 instead of 1.49 before, 1.54 with and without the stand-still now. Seen in the first try of w3-movement on GitHub |
| F-51 | High | Right after an update, on phones with Chrome: a child touches his animal (or somebody pulls the page down) in the second in which the new version takes over, and the page never comes. The browser shuts the old worker down with the request still in its hand. 5 of 252 reloads beside an update on GitHub, 0 of 252 without one; it had been taken for a slow test computer | scripts/pwa/add.sh: a page that wanted to go and is still here asks again, at once when the new worker takes over, otherwise after 4 s, then with more patience; new check reload-lost: one request lost 4.7 s, two lost 16.6 s, a slow line, twelve moments of a real update |
| F-52 | High | The silent u of que, qui, gue, gui was SAID in 42 recordings ("cu-ién", "cu-iero"; found by the owner in "¿Quién?"). The ear had written it down, but no rule asked for it, and the spelling that prevents it was only used for newer recordings | sounds.py silent_u + Ear.says_u (how sure the ear is of a u between k/g and e/i: below 0.06 in right ones, above 0.4 in wrong ones); all recordings asked; voice-check.py --strict is red with one of them |
| F-53 | High | In 68 recordings one letter was said as quite another one ("kranquilízate", "flonero", "pirar" for "girar", "musea" for "bucea"): every rule before knew only faults that somebody had complained about | sounds.py other + Ear.odd: a letter that three hearings take for another one; asked of all old recordings (RULES in sounds.py, listen.py due); voice-check.py --strict |
| F-54 | High | The game opened in the last player's place without asking when only one played on the phone, had no names, and only four players fitted: a brother who picked up the phone played on in somebody else's game (owner, 30 Dec 2026) | WhoPlays.tsx, players.ts, gate.ts: name, animal, round faces at every start, Editar behind the PIN, six players; names.cjs on the real start, both ways, five sizes |
| F-55 | Medium | Whoever was erased by his parents while others played on the same phone got another place when he began again, and his copies ("Copias") could not be found from there | EngageUI.tsx: he begins again in his own place; players.cjs and names.cjs |
| F-56 | Medium | Six players with years of progress do not fit into the quick store of a browser together. Their entries went to the big store in the order they came, also those of whoever was playing; there a save takes a moment, and a game closed in that very moment lost its last answer (3 to 4 of 24 sudden ends; found by the test the owner asked for: "not lost or overwhelming even after long use") | box.ts closer, keep.ts near: whoever plays has the quick store, the others wait in the big one; six-full.cjs: 0 of 24, six full players start in 0.16 s, at most eight copies each. The complete check then found the last gap: on a very busy computer the game let him in after 1.5 s, before his entries were there (2 of 2 with a store that takes three seconds); now it waits |
| F-57 | Medium | The smith's show (a piece of armor gets better) has no way out before it ends, and it counted painted pictures: 5 seconds normally, 32 on a device that paints three a second (found because way-out was red once on a busy computer) | Armory.tsx follows the clock: 5.3 s at three pictures a second; slow-show.cjs |
| F-58 | Medium | The repair F-56 made a second window own the game as soon as it was opened on a phone with a full store: what he then earned in the first window did not count (my own fault, found by worker 4B's test in the complete check before anybody got this version on the main line) | keep.ts alone: whoever opens a second window moves nothing and owns nothing until he plays there; rewards-pages gate-wins 14 of 14 |
| F-59 | Low | In the memory game (Parejas) the pictures filled less than half of their card, on a phone 54 points wide: small things in them could not be made out | brain.ts: 126 instead of 99, looked at on 18 cards at phone size |
| F-60 | Low | The family year stopped phone A with "Unpenalized wrong word" in Pompas: a false alarm of the test. The game forgives one miss on a word that is new to him, the test asked the round (which says stage 1 in a backpack) instead of the word | game-contract.cjs asks the same question as coach.ts; the same game with only wrong answers: old test red, new test one free miss, then three hearts |
| F-61 | Medium | Six players with years of progress on one phone, the window closed and opened again at once: the closing window still answered "I am here" for a moment, so the entries of whoever played stayed in the slow store, and his last answers were gone when the game ended suddenly (once in 24 sudden ends in the engine of the iPhone, in the complete check of 30 December; coins were kept) | keep.ts lone: the question is asked again for 2.5 seconds, a closed window falls silent; with a window that answers for 0.7 seconds 6 of 12 were lost before, 0 of 12 now; six-full plays it in both engines |
| F-62 | Medium | The year of the robot family proved less than it said: since the lessons count only words that were heard (29 December), the robot tapped before each word was spoken, so an adult ended the year with 64 words instead of about 1,500, and the check was green because it never asked. A fault of the test, not of the game: the word model with the same program gave 1,510 | the robot listens like a person (a few taps are still too early), a month without learning is a fault, and the words after the year have a lower limit; all three phones played the year again |
| F-63 | Low | The four buttons of the English help in the settings did only two things: Mucho and Algo were the same, Poco and Nada too, and nothing said what a step means (found when the owner asked how it works) | english.ts: every place that writes English asks one of three questions (pages, words, painted into a game); Poco shows a word for five seconds after a tap; one line under the buttons says and writes what the step means; english-help walks through all four, both ways, and a self-test makes two the same |
| F-64 | Low | The year of the robot family stood still after the day its phone is full: such a game asks for a third of a second at its start whether another window is open, and the clock of the test did not run while it waited for the start. A fault of the test: with a real clock the same saved game was there after 0.7 seconds | the clock of the test runs while the robot waits; from the same evening the old robot stood still and the new one played on; six-full starts such full phones with a real clock in both engines |
| F-65 | Low | In the private phone link only: on the big map the towns he has not reached yet were empty grey circles, and the stars not won yet were missing. Their paintings were asked for by a style with a bare address, and in the link the paintings lie in packs | PicView.tsx Grey and Shape ask through cssUrl like all other styles; css-pictures refuses a bare address; the big map of the new link looked at: 0 paintings missing instead of 38 |
| F-66 | Critical | On an older iPhone (before iOS 16.4) the first game stopped with "Algo ha fallado": the shared drawing code used a search that looks back, (?<=...), which such a phone does not know. Six other places (the spoken lines, the exam, four in the roads) had the same. Every test had only ever run in the newest engines (found by the first child of the family, photos of the owner) | draw.ts meaning(), Told.tsx, exam.ts and the roads (scripts/older-roads.mjs, part of build-paths.sh) say the same in the old way: 33,060 lines and 9,774 signs give the same result as before; the engine of iOS 15.4 plays from the first page to the end of the first game, all 55 games, all 40 roads and every page: old-phone-*; old-code finds it in a second |
| F-67 | High | On an iPhone before iOS 16.0 the roads 1, 14 and 37 and the exam would have stopped too: they draw with roundRect, which came with iOS 16.0 | src/quest/older.ts brings it along (called by Start.tsx: a bare import was thrown out of the build); old-phone-roads was red on road 1, 14 and 37 before and is green now |
| F-68 | High | From the icon on the home screen, on old and new iPhones, the buttons of the map and the X and ? of the games lay under the clock, and a dark strip stayed free at the bottom. No test had ever told the page that a phone has such places | full.ts GLASS_ROOM keeps the whole game clear of clock, camera and the line at the bottom; quest.html asks for a status bar of its own; notch-1 to notch-5 (five phones, 24 pages each) are red on the version before |
| F-69 | Low | On a small iPhone held sideways a spoken line on the page of the Cross was wider than its card and left the glass | Told.tsx: a line is never wider than its card, on every page; notch-5 was red on the cross page and is green |
| F-70 | Low | On an older iPhone the dark shade behind the titles was missing (colours blended in oklab, iOS 16.2) and the picture of the steps for the home screen would have had no size (units of a container, iOS 16.0) | bg-linear-to-* everywhere, HomeApp.tsx measures its square; old-code and old-phone-first look for both |
| F-71 | Medium | On the card of a stop three games looked alike and the arrow on the map pointed to the road: nobody could know what to do first, and nothing said what the games are for (the owner on his own first evening) | One thing at a time at all 41 stops: loop.ts gameOpen and nextStep, the first road closed until the three games of the city are won, a spoken line that says what they are for; one-by-one-p and -l play all 41 stops, first-evening-p and -l the way of a new player |
| F-72 | Medium | Beside an update nobody saw that something was being loaded, and on a slow line whoever opened the game looked at a dark page for up to ten seconds | sw.js opens the game that is in the phone at once and the newer one only when it is whole; update.js offers it with one button and a bar of real bytes, checks every file and never goes back to an older version; update-page plays it in twelve ways, also on a phone without any room |
| F-73 | High | The first road moved one picture at a time on the iPhone 7 of the owner's son. Fifteen roads laid their painted ground in 411 to 911 pieces of a pattern for every picture, each piece prepared anew from a painting of 1280 x 1280; every test was green, because none asked how much work one picture is | The ground is laid in plain rows and cuts of one sheet, never with a pattern (art.ts layGround, layRows), for the 40 roads, the floors of the games and the pages; speed.ts draws a little coarser on a phone that still shows too few pictures, and leaves every other phone at full sharpness; speed-roads, speed-games and speed-pages count the work of one picture in all 40 roads, 55 games and the map, speed-belt plays slow and fast phones |
| F-74 | Medium | With the game open in two windows, a touch on a face of "¿Quién juega?" only loaded the page again while the other window went on saving: nobody could be chosen | The page where a player is chosen no longer counts as out of date (keep.ts, choosing): whoever is chosen is loaded anew anyway; the scenario newwhileopen of w4-players plays it |
| F-75 | High | Road 18 stood at 20 pictures a second on the iPhone 7 of the owner's son, at full sharpness and at the lightest, while road 1 ran at 47: every strip of the ground got its haze, its colour and its smooth edges in strokes of its own, the walls in slices with a second piece each, and a coloured light lay over the whole picture | Light, haze and colours are mixed into the ground once (art.ts groundIn); what has one colour is painted in one stroke (roadart.ts flushMarks); what will be covered is not painted: road 18 needs a quarter of its shapes and lines; the left bank of road 2, a flat green stripe until now, is painted ground as well. How fast it is on the real phone, its own next photo says |
| F-76 | High | On the iPhone 7 of the owner's son the painted ground of fifteen roads still cost up to 128 thousandths of a second for one picture (road 30) where 33 are there: a cut laid SLANTED costs that phone 0.21 to 0.30, a straight one 0.009 to 0.015, about twenty times less; the ground of a lane, a wall and a bank was laid in up to 524 slanted ones | Measured on his phone with a page that asks for the price of every single stroke (scripts/speed/cost.js), then: all ground lies in straight rows (art.ts layRows, both directions), a leaning wall or bank is painted straight on a glass of its own and laid down once (roadart.ts), the braid of the girl is cut once. By the prices of that phone the worst road needs 18 thousandths now, before 128. speed.cjs counts slanted cuts and adds up the prices (`slanted`, `ms`) for 40 roads, 55 games and the pages; self-test slanted-ground |
| F-77 | Medium | Sideways the clue picture of Adivina, Crucigrama and Ahorcado, the only thing beside the voice that says which word is meant, was a stamp of 23 to 26 points in the middle of empty space | The card takes the room that is there: 38 to 44 points; the floor of picture-size for these three is raised |
| F-78 | High | By pure chance the loose letters of the letter games could stand as a rude word: the wheels of Adivina began on a vulgar one, seen in a photo of level 1 | src/quest/games/decent.ts: Adivina, Crucigrama, Ahorcado and Deletrea deal again until the row is clean, and the wheels cannot be turned to one either. Tried with every word of the game: 30,978 sets of wheels, 61,956 rows, none |
| F-79 | Medium | Deletrea took its wrong letters from the other words as they are written, so beside a name like Dios a capital stood among the small tiles (or an accented twin of a letter of the word) and gave itself away as wrong | strays() in src/quest/games/decent.ts: always small, never a twin; tried with every word of the game |
| F-80 | High | The walls of roads 12 and 18, painted anew the same day for speed, had slits of up to three dots with the grass behind them in nine pictures of ten: two neighbouring pieces rounded their common end differently. Seen by eye in the old iPhone engine before the version went out | Both ends are rounded to one dot, however wide the columns are (layColumns); the test looks at the walls too now (400 walls a road) |
| F-81 | Low | On road 12 the foot of a castle that stands behind the wall came out under the wall, on the side of the player | What stands behind a wall is moved out by half its own width (edge() in src/quest/roadart.ts), for every road with walls |
<!-- /missed -->

Two things exist only when the repairs are joined. Every worker's branch was right by itself:

- worker 1's exam explained a word and noted it as "seen"; worker 4B's rule says an exam must not touch the learning plan (F-11);
- worker 4's safeguard brings a fuller progress back; three of worker 4B's tests put a smaller progress in by hand and were red for that reason. The tests were taught the rule, the rule stayed.

## 4. Recordings

Every one of the 13,237 spoken lines (13,242 files) was listened to from the first to the last sound by a program that writes down sounds, not words, so it cannot guess. Today: **0 with a fault of a kind the program knows**, 0 with the weight on the wrong syllable, 0 missing.

An earlier version of this report said "0 with a missing, wrong or extra sound". That was too much: the program only finds what it has a rule for. On 30 December the owner heard a "u" in "¿Quién?". The program had written that u down, and no rule asked for it. 42 recordings had it, and 68 more had one letter that sounded like another. All of them were asked again with the new rules, not only the new ones, and that is now a law of its own (`docs/VOICE.md`).

<!-- remade -->
**490 recordings were made again** since the workers' game. What was wrong with the old ones, measured with today's better ear (`docs/final-review/remade.tsv`, made by `scripts/final/remade.py`):

| | Recordings |
|---|---:|
| The end or a part of a word missing ("derech"), or lisped as in Spain | 110 |
| A strange or missing sound at the beginning ("engo" for "tengo", a leftover breath of another sentence) | 85 |
| Another first vowel ("ol es" for "Él es") | 98 |
| The silent u of que, qui, gue, gui is said ("cu-ién" for "¿Quién?"; found by the owner) | 42 |
| One letter said as another one ("flonero" for "florero") | 68 |
| **Really defective** | **403** |
| Marked by a worker or a sentence with a gap; the ear found nothing | 20 |
| Called wrong by the ear, but right after all: a short "e", measured afterwards (F-39) | 67 |
<!-- /remade -->

The last vowel, the first sound, the first vowel, missing syllables, the lisp, "ch" and hard "g", the silent u, letters said as others, and the strong syllable are checked by `voice-check.py --strict` for every recording, by name and by the fingerprint of its bytes: a new or changed one that nobody has listened to makes it red.

What this does not say: whether a sentence sounds natural. No native speaker has listened to all of them.

## 5. The complete check of the final version

`node quality/run.mjs full` runs everything (`deep` adds the family year and the older programs). A check that did not run, or did fewer cases than it is known to have, is never called good.

The result for `d0261626c`, 31 December 2026, the version that is live, on eight computers of GitHub, in the engines of Android (Chromium) and iPhone (WebKit, also the one of iOS 15.4): https://github.com/jatr3vin0/Palabra/actions/runs/52897828693

| Part | Result |
|---|---|
| Everything that must be green before a release (`full`) | **408 of 408 checks green**, 404 at the first try, 4 only alone at the second (`rewards-pages`, `memory-roads`, `old-phone-update`, `chest-look`: read, a busy computer each time; the memory goes up and down between 1.1 and 2.4 GB in the test engine and after 160 roads stands where it stood after 20) |
| The older programs and wild fingers of `deep`, on `c804d6afc` (run 52684777624) | 8 of 8 green |
| The year of a family | <!-- year -->was played again to the end on 30 December: three phones, five players, 365 days each, 73 evenings a phone looked at, 0 faults, nobody stuck, nothing lost (`docs/FAMILY-YEAR.md`, "The second year"). It was played with the start from before "one thing to do at a time"; two of the phones went on after the repair F-64<!-- /year --> |

The same program had two runs before that were not green, and neither was a fault of the game: once the list did not know the new examples of the self-test, once `old-phone-first` asked for the same page twice within a second. After the release the step from the version before to this one was played on the finished files, in the newest Android engine and the one of iOS 15.4: the button, the bar, the new version, the same child, the same coins.

In an earlier run (`de177a62b`, 364 of 364 green) two were red at the first try: `lesson-cards` took "no" (which is "no" in English too) for a Spanish word on a card, and `independent-restore` looked for the question on the page while a second text of the same kind was still there. Neither was a fault of the game, and both are repaired.

Every check with its time and number of cases: `docs/final-review/final-run.tsv`.

## 6. What remains

- **2 pictures**, después and luego, could be clearer: `docs/FINAL-ASSETS.md`. They teach nothing false; every other idea was understood as "before". Until 30 December there were 239: 203 were exchanged after old and new had been looked at side by side, 34 stay because somebody who does not know the word understands the old one (`docs/final-review/pictures-30dec.tsv`).
- **Sideways on a small phone the pictures are small.** Measured in 54 games on 30 December (`picture-size-p`, `picture-size-l`): upright a picture is 46 to 80 points wide, sideways on a glass only 323 points high it is 26 to 45 in most games (the smallest: Calle, Nieve, Honda; Adivina, Crucigrama and Ahorcado were made bigger on 31 December). Everything is asked by voice as well, but a family tree cannot be made out there. Upright is better. The size of today is the floor: the check goes red if a picture ever gets smaller.
- **A real iPhone, a real child, a native speaker**: not one of them has tried THIS version. (An iPhone 7 of the family stood still on the first road with the version of 30 December. What each kind of stroke costs on that phone was measured on it, and by those prices the heaviest road needs 18 thousandths of a second a picture now, where 33 are there; that it runs is shown only by that phone.) Everything here was played by programs in the browser engines of iPhone and Android, and looked at by me.
- **The memory of a real iPhone is not measured.** The big map took up to 14 GB in the iPhone engine of the test computer and is repaired there (F-42: 24 of 24 openings bad before, 0 of 24 after). On a real iPhone somebody has to open the map and the missions and leave each open for a minute (`quality/HUMAN.md`, H05).
- **Checks that were red once and green at the second try** are explained now. The backup test stood still because the browser on GitHub's computers lost a "close" (F-44); the armory, the race and road 27 were asked while three heavy neighbours took 8 to 11 processors where there are 4: alone they were right 24 of 24 times, and now they always run alone. Behind five others stood real faults (F-47 to F-51), repaired.
- **Four more were red at the first try in the complete check of `caad65179`** (30 December, 364 of 364 green in the end). One was a real fault, and the reason not to trust a second try: F-61, lost answers. The other three were the tests: `independent-restore` used one name for two things, `wire-retry` tapped a place that had moved since it looked, `hud-first` wanted more looks than a slow computer paints. All repaired.
- **Speed is measured on computers without a graphics chip.** There the iPhone engine paints the games and the page after a game at 10 to 16 pictures a second, all alike; no page stands out any more. What a real iPhone does with it, only a real iPhone shows.
- **When both stores of a phone refuse to write** and the app is closed in that very moment, what was earned since the last write is lost.
- `sfx/sounds.bin` (the sound effects) reaches everybody on a web address of its own (Cloudflare); only the private phone link hands a `.bin` to nobody but the owner.

## 7. For the owner to decide

1. After the daily limit "Descansar" closes the rest page and the child can still start a game (the page comes back at every return to the map). Should it lock instead?
2. The "?" on the page with the parents' number sets a new number after one multiplication. It is the only way for a parent who forgot it. Is that enough?
3. The daily limit counts the minutes of each child, not of the phone.
4. The word list of 5,000 holds a few words for adults: "vino" and "fumar" (A2), "casino" (B1), "whisky" (B2). Keep them in a family game?

## 8. To repeat the work

- Register and numbers: `python3 scripts/final/register.py`
- Everything at once: `node quality/run.mjs full`, or a part: `--only game-*`, `--only road-*,voice`. Everything about it: `quality/README.md`
- Every recording listened to: `scripts/voice-f5/listen.py measure`, `join`, `judge`; to be made again: `scripts/voice-f5/again.py`
- The words under the pieces of "Arma la Frase": `scripts/link/frases.txt`, `python3 scripts/link/frases.py`
