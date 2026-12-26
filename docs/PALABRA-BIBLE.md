# PALABRA — THE BIBLE (single source of truth)

> **Read this first. Update it at the end of every work session** (status tables, decisions, next steps). The chat history gets compacted and forgets; this file does not.
> Last updated: 2026-12-24 (rev 2: recovered early-conversation details, §15–§17). Branch: `palabra-rebuild` (mirror: `fix/game-layout-and-build`). `master` is untouched.

---

## 1. What Palabra is

A **free, family-friendly Spanish-acquisition GAME** (not lessons), themed on *The Pilgrim's Progress* (Bunyan, Parts I and II). Owner: Jorge (non-technical; plays on a Mac/Safari and an iPhone). The assistant is **fully in charge of the whole app** (the CTO is gone).

Core promises, in the owner's words:
- A **game**, not a course: "better than Duolingo, but through games". Beginner (A0) → fluent (C2) in the long run; **5,000 words (A1–B2) is the near target**.
- **Everything readable is also spoken. Every word has a picture AND is spoken** (some users cannot read).
- First meeting of a word is **picture + sound, no written word**; then sound-only; then picture→word; then word⇄English.
- **Words a player misses keep coming back until passed repeatedly. Words already learned keep coming back later** (spaced repetition).
- One shared Spanish level across all games; any game can teach the whole pool; the player can stay in a game they love or travel on.
- **Armor/gear helps PLAY only** (lives, hints, slower speed…) — never the learning score, never the exams.
- All games adult-friendly from the start; **no childish games** (balloon pop etc. to be removed).
- Voice: **F5-TTS Spanish cloned from Kokoro "em_alex"** (the owner picked "F5 (clone of Alex)" after an audition because the first voices sounded "Spaniard and weird"). Latin-American pronunciation.

## 2. Standing rules (do not forget)

**Process**
- **Never merge to `master` without the owner's approval** (their play-test is the merge gate). Work on `palabra-rebuild`; also push `fix/game-layout-and-build`. **Do not open a PR unless asked.**
- Push with: `git -c push.negotiate=true push -q origin HEAD:fix/game-layout-and-build HEAD:palabra-rebuild` (`gh` auth is invalid).
- Commit trailers: the `Co-Authored-By` line given by the session, and `Claude-Session: https://claude.ai/code/session_01TM6oKw4WtAoL2NS8TQqigk`. **No model identifiers in repo files.**
- The Stop hook "N unpushed commits and no remote branch" is a **false positive** (shallow clone). Verify with `git ls-remote origin fix/game-layout-and-build palabra-rebuild | cut -c1-8` vs `git rev-parse --short=8 HEAD`. The hook "uncommitted changes" is real: commit + push.
- Temp files go in the scratchpad: `/tmp/claude-0/s/231072096503/scratchpad/`.
- The cloud sandbox restarts every ~40–60 min and kills background jobs; scratch files in `/tmp` have survived so far.

**How to design (owner, 2026-12-24)**
- Work like the best modern game developer: games must feel **very modern and futuristic**.
- Before building anything: (1) list what could go wrong, (2) think of 3–5 different ways, (3) pick the best and say why. Then build.
- Audit every suggestion or prompt for mistakes before sending it to the owner.
- **Congruency everywhere.** Nothing jumps: every change of scene has a transition and a spoken reason. Same buttons, same places, same look in all games and paths.
- **Look at it as the player before showing it:** at the owner's real phone size, upright (393x750) and sideways (741x323), from start to end.
- **Nothing is written that cannot be heard.** Every instruction and every word is spoken; some players cannot read Spanish yet. Text without a clip is not drawn (`src/quest/heard.ts`): record it or use a picture.
- **Nothing is ever stretched** (owner, 25 Dec: "when phone is horizontal it doesn't stretch the pictures"). The game board is stretched to fill the glass, so whatever is a picture or a figure is drawn in its true shape on top of it: `actor()` for the hero and people, `art()` / `level()` in `games/paint.ts` for things and ground, `fit` text in `games/screen.ts`. The check `scripts/inspect/stretch.cjs` measures every picture of all 55 games x 10 levels, both ways: 38 games were stretched, now 0 of 550 levels. (Allowed: a spinning coin.)
- **No game starts before its pictures are there** (25 Dec, found in our own photos: on a slow line empty white balls, or the old shapes drawn by code, flashed up first). One gate in `src/quest/engine.ts` for all 55 games: the first picture is painted under a cover (the game's icon and a bar) until everything it shows has arrived, at most 7 seconds; nothing moves and nothing can be lost meanwhile; a phone that has everything shows no cover at all. After that the coming word pictures and the bosses are fetched quietly (`data/gameart.json`, made by `scripts/art/gameart.py`), a new question prefers words whose picture is there, and a picture that is late shows its written word, never an empty ball. The word sheets are small (12 paintings, about 110 KB, in teaching order) so the first question needs 100 KB and not a megabyte. Check: `slow.cjs` (300 KB a second, empty cache): every game starts within 1 to 3 seconds.
- **A ring around a word follows its board** (`ringBoard` in `draw.ts`): never a circle across the letters.
- **Fix once for all.** A problem found in one game is fixed in the shared code for all 55 games and all 40 paths, then the inspector (`scripts/inspect/games.cjs`, `scripts/inspect/paths.cjs`) looks for the same problem everywhere. While fixing one bug, look for others.

**Security / privacy**
- Never put the owner's email or personal details in any external request.
- **Never ask the owner to paste secrets in chat.** A Hugging Face token was pasted in chat once (exposed): never reuse or echo it; the owner was told to revoke tokens after use. Tokens go only into the Colab prompt box.
- The owner declined Cloudflare and Google AI Studio credential forms — do not re-ask unless they ask.
- Do not accept licences for the owner (XTTS-v2/Coqui TOS refused).
- The repo `jatr3vin0/Palabra` is **public** on GitHub.

**Owner preferences**
- Concise, **one action at a time**, plain steps; screenshots are read by the assistant. They get frustrated by repeated friction — don't over-explain, don't give instructions that will be reversed (e.g. "close Colab" before the work is truly finished).
- Wants honest status: say what is verified (bot tests) vs. what no human has played.
- Phone preview = private artifact (see §10). They play-test there.

**Code rules** (also in `CLAUDE.md` / `AGENTS.md`)
- Voice standard: every spoken line must be an F5-verified clip; after changing ANY spoken text run `bun run voice`, then `bun run voice:check` must pass (`docs/VOICE.md`).
- Spoken text lives only in `src/quest/spoken.ts` / `corpus.ts` / word + dialogue data — never inline in components.
- Games never pick words themselves: they ask `plan()` (`src/quest/srs.ts`) via the store and report with `review()`. Re-run `bun scripts/sim-srs.ts` after changing the engine.
- Pictures: `src/quest/data/pics.txt` (+ `pics2.txt`) → `python3 scripts/build-pics.py`. Emoji ≤ Unicode 13.

**An update counts only when it is everywhere** (owner, 25 Dec: "when we do an update, I don't want it to just update one level or one game, but every level, every game, and every path"). So: (1) fix it in shared code; (2) a check that visits all 55 games x 10 levels and all 40 roads proves it (`scripts/inspect/avatars.cjs`, `paths.cjs`); (3) the photos are looked at by eye, because a check only finds what it was told to look for; (4) the roadmap (§12) is updated the same day. "Done" without these four is not done.

**Mexican Spanish first** (owner, 25 Dec: tejado -> techo). Words are the ones used in Mexico: `scripts/vocab/build5000/mexico.txt` is the list of replacements (techo, chamarra, platicar, computadora, popote, papa, alberca, elevador, cobija, cubeta...). Never bring back a word that is only used in Spain or is rude in Mexico (coger, chaqueta). Second reading of all 5,000 words on 25 Dec (owner: "What's seta? You mean hongo?"): 61 more words of Spain or Argentina gave their place to Mexican ones (seta, bombilla, pizarra, bañera, baloncesto, azafata, charla, carnet, computador, mate... → curita, pizarrón, basquetbol, aeromoza, plática, credencial, jitomate, pozole, ajolote, alebrije, rebozo, tianguis...). `mexico.py` can be run again and again without harm.

## 3. Stack & architecture

TanStack Start + React 19 + Tailwind 4 + Bun + Vite 7. The quest is a **custom Canvas 2D engine** (logical 720×1000 portrait, DOM overlays in React). All speech via `~/lib/voice` (`speakSpanish`, `warmVoice`, `setClipRate`, `hasClip`).

| Area | File(s) |
|---|---|
| App shell, screens, station card, road dialog, armory, settings | `src/quest/QuestApp.tsx` |
| Engine + Session (the contract every game plugs into) | `src/quest/engine.ts` |
| Learning engine (spaced repetition) | `src/quest/srs.ts` (+ `scripts/sim-srs.ts`) |
| Save/store, mastery, route, pools | `src/quest/store.ts` |
| Map (41 stations) | `src/quest/map.ts`, `stations.ts`, `data/stations.json`, `kits.ts` |
| Armor | `src/quest/armor.ts`, `herostage.ts`, `draw.ts` |
| Games | `src/quest/games/*.ts` (index.ts registers them) |
| Words, pictures | `words.ts`, `data/pics*.txt`, `data/pics.json` |
| Spoken lines | `spoken.ts`, `corpus.ts`, `speakable.ts`, `data/ui-lines.json` |
| Villages / missions | `village.ts`, `villageData.ts`, `missions.ts` |
| **The gentle start** (teaching a beginner) | `lesson.ts` (what is new for this player), `Meet.tsx` (the page before every game, level and road), `gloss.ts` + `data/gloss.json` (a spoken line in pieces with picture and English; made by `scripts/link/gloss.py` from `gloss.txt`, `lines.txt`, `pieces.txt`), `Strip.tsx` / `Told.tsx` (how it is shown), `games/caption.ts` (the same inside the games), `Help.tsx` ("?" of all 55 games), `ui-en.ts` (English of the app's own texts), `heard.ts` (nothing written that has no recording), `clash.ts` (which words may never be answers together) |
| Words in bars and on plates | `Fit.tsx` (`Fit` = never cut; `Ask` = the word bar of all 55 games), `draw.ts` (`drawItem`, letters never under 10 points, `halves` = break at a syllable) |
| Great moments, map, castle, armory | `StagePage.tsx`, `ResultPage.tsx`, `WorldMap.tsx`, `palace.ts`, `Armory.tsx` + `armoryStage.ts`, `Guards.tsx`, `Bakery.tsx` |
| Pictures | `pictos.ts` (word pictures), `art.ts` (things), `cast.ts` (story people), `hero.ts` + `skin.ts` + `stand.ts` (hero and armor), `roadart.ts` (roads), `emo.ts` (no phone emoji anywhere), `scripts/pics/`, `scripts/hero-art/`, `scripts/art/` |
| Sounds | `sound.ts` + `data/sfx.json`, `games/soundkits.ts`, `paths/roadsound.ts`, `docs/SOUNDS.md` |
| Progress, copies | `keep.ts`, `KeepPanel.tsx`; inspector `scripts/inspect/keep.cjs` |
| App on the home screen, without signal | `scripts/pwa/` (worker, manifest, icon), `HomeApp.tsx`; inspector `scripts/inspect/pwa.cjs` |
| Music | `music.ts` (which place plays what, how loud), `public/music`, `scripts/music/pieces.txt` + `build.py`; inspector `scripts/inspect/music.cjs` |
| Shared frame of the 55 games | `games/screen.ts` (upright / sideways), `coach.ts` + `radio.ts` (what the voice says), `padStart.ts`, `surge.ts`, `playHelp.ts`, `dock.ts` |
| **Inspectors** (`scripts/inspect/`) | `games.cjs` (answers blank, covered, cut, tiny, mute), `ten.cjs` (photos of the ten levels), `peek.cjs` (answer shown before the player acts), `taught.ts` + `taught.cjs` (a beginner is never asked what he has not met), `bar.cjs` (all words through the word bar), `bare.cjs` (Spanish without help), `screens.cjs` (the 32 app screens), `paths.cjs` + `roadbar.cjs` (40 roads), `safari.py` (the same in Safari's engine), `avatars.cjs`, `armor.cjs`, `stretch.cjs`, `pictures.cjs`, `slow.cjs`, `level.cjs`, `album.sh` |
| Voice pipeline | `scripts/voice.sh`, `gen-voice-clips.ts`, `scripts/voice-f5/*`, `voice-check.py`, `colab/palabra_voice.ipynb` |

**Debug API** (headless tests): `window.__quest`: `play(id)`, `solve()`, `session()`, `save()`, `hub`, `engine`, `scene`, `games`, `learn(i)`, `arrive(i)`, `setRoute`, `road(k)`, `unlockAll()`, `openStation(i)`, `closeAll()`…

**Tests we have:** bot play-throughs via Playwright (`/tmp` scratch scripts; each game exposes `solve()`), `scripts/ui-audit.cjs` (every visible text must have a clip; writes `ui-lines.json`), `scripts/check-words.ts` (every word has picture/English/clip; run by the build), `scripts/voice-check.py`.

## 4. The learning engine (`srs.ts`)

- Per-word card, boxes 0–7, gaps `[1m, 10m, 1d, 3d, 7d, 16d, 35d, 90d]`, mastered at box 5. Box 0 needs 2 correct. Assisted (hinted) answers never count. Promotion only when due.
- **Wrong:** drops 2 boxes, returns in ~1 min, lapses++ (keeps coming until passed repeatedly).
- **Stages:** 0 new (picture + sound, no text) → 1 listen → 2 picture+word → 3 word⇄English. "Meet" answers at stage 0 don't score, they only `markSeen`.
- `plan({n, now, cards, pool, current, maxNew, exclude})`: due-only reviews, guaranteed new-word share, new words pause when ≥14 words are in learning boxes or the overdue backlog is large.
- Simulation (honest): 40 prompts/day ≈ 440 words/yr, 120/day ≈ 1,460, 250/day ≈ 3,180; recall ≈ 78%; random picking collapses to ~2%. **5,000 words ≈ 2–3 years at ~30 min/day.**
- Store: `learnedCount` (box ≥ 2), `canTravelOn(i)` (≥ 60% of a station's words at box ≥ 1), `route()` (furthest station reached), `pool()` (words of stations ≤ route).

## 5. The journey (41 stations, 40 stretches)

11 existing places + 30 new stops (Bunyan Parts I and II). One required route; player may return to any reached station. Words split evenly (≈21 each at 858 words; ≈122 each at 5,000). Each station: games × **10 levels** (unlock one by one), words-learned bar, "Explorar" village, 🏃 road button. A stretch (road) needs ≥ 60% of the next station's words learned.

| # | Station | Kit | Band |
|---|---|---|---|
| 1 | La Ciudad de la Destrucción | match | A1 |
| 2 | El Campo del Evangelista | balloons | A1 |
| 3 | El Pantano del Desánimo | stepping | A1 |
| 4 | La Aldea de la Moralidad | village | A1 |
| 5 | El Monte Sinaí | climb | A1 |
| 6 | La Puerta Estrecha | lanes | A1 |
| 7 | La Casa del Intérprete | memory-seq | A2 |
| 8 | La Sala del Polvo | sweep | A2 |
| 9 | El Cuarto de Pasión y Paciencia | choice | A2 |
| 10 | El Fuego tras el Muro | maze | A2 |
| 11 | El Baño del Jardín | match3 | A2 |
| 12 | El Cuarto del Hombre del Rastrillo | catch | A2 |
| 13 | El Camino del Muro de la Salvación | platformer | A2 |
| 14 | La Cruz | story | B1 |
| 15 | La Hondonada de los Tres Durmientes | stealth | B1 |
| 16 | La Colina Dificultad | climb | B1 |
| 17 | El Cenador de la Colina | rest-review | B1 |
| 18 | El Paso del Gigante Grim | boss | B1 |
| 19 | El Paso de los Leones Encadenados | stealth | B1 |
| 20 | El Palacio Hermoso | match | B1 |
| 21 | El Valle de la Humillación | boss | B1 |
| 22 | El Valle de Sombra de Muerte | fog | B1 |
| 23 | La Cueva a la Salida del Valle | maze | B1 |
| 24 | La Posada de Gayo | feast | B1 |
| 25 | La Feria de la Vanidad | market | B1 |
| 26 | El Tribunal de la Feria | court | B2 |
| 27 | La Casa de Mnasón | village | B2 |
| 28 | La Mina de Plata de Demas | mine | B2 |
| 29 | El Pilar de Sal | memory | B2 |
| 30 | El Río de Dios | stepping | B2 |
| 31 | El Prado del Atajo | runner | B2 |
| 32 | El Castillo de la Desesperación | escape | B2 |
| 33 | Los Montes Deleitables | telescope | B2 |
| 34 | El Precipicio del Error | climb | B2 |
| 35 | Las Tumbas del Monte Cautela | fog | B2 |
| 36 | La Encrucijada del Adulador | choice | B2 |
| 37 | La Tierra Encantada | runner | B2 |
| 38 | El Cenador del Perezoso | stealth | B2 |
| 39 | Los Jardines de Beulah | rest-review | B2 |
| 40 | El Río de la Muerte | stepping | B2 |
| 41 | La Ciudad Celestial | finale | B2 |

Details: `docs/PLAN-STATIONS.md`. Cross story at station "cruz"; celeste story at the end. New kits without their own game still **borrow the closest adult-friendly game** (`kits.ts` `KIT_GAMES`). Village content for Moralidad/Mnasón currently reuses other villages.

## 6. The road (separate Mario-style game, built by another LLM)

The road between stations must be **a real arcade level to beat** (≥ 2 min per stretch, 40 stretches ≈ 80+ min), landscape-themed per stretch, difficulty ramp, bosses at stretches 17/20/31/39. The owner's OpenAI developer builds it and will return `road-game/` (`createRoadGame(canvas, cfg, onDone)`, tests, **`STRINGS.json` for the F5 voice**).
- Brief: `docs/ROAD-GAME-BRIEF.md` (contract: `host.nextWords(n)`, `host.report(id, correct|null)`). Practice list: `docs/road-game-pack/words-1000.json|csv` (976 words, 10 tiers, my own glosses/emoji).
- **My part when it returns:** write the adapter (hero sprite, armor perks, `nextWords/report` → `plan()`/`review()`, station gating), run its solvability test + bot, put `STRINGS.json` through the voice pipeline.
- Today stretches reuse the 32 platformer levels via `roadLevelFor(k)`. The road does **not** depend on how many games exist.

**OWNER DECISION (2026-12-23), overrides the brief where they differ:** the 40 path games ("El Camino", built by a separate Codex builder; reported build `95c01c74`, code location still to be confirmed) keep their OWN 976 words. Using the 5,000-word engine is NOT a requirement and not a review criterion. Optional later, only if it is easy: keep the 976 and mix in a few engine words. Decide after seeing the code.

**El Camino status (2026-12-23):** code is on branch `road-game`. `5ae52e6` is NOT approved: it lays a flashcard quiz (`recognition.ts`, 67–73 cards a game) over the action.
The in-world choices work without it: 593 of 976 tasks have a wrong object, and touching it costs a heart. Test on game 5 with the quiz off, 10 runs each: a player who knows
the words won 10; one who guesses lost 7, won 1, and 2 runs got stuck (test-bot limitation). The win came from refilled hearts (11 lost, still finished). Object positions never change between plays.
383 tasks have no wrong object (game 3: 6, game 5: 3). Plan: fix games 3 and 5 only, owner plays them, then the other 38.

## 7. Games

**Rule:** every game takes a LEVEL 1…10 (more rounds +2 per 2 levels, speed +6%/level, cap 1.8×), has `solve()` for bot tests, and teaches via `ctx.round()/ctx.answer()`; spoken name + how-to text is in the corpus (needs voice clips).

**Built (40 playable + 2 exams):**
- Original 29: globos, topos, escondidas, pesca, canon, cesta, ladrillos, calle, serpiente, empuja, laberinto, parejas, conecta, deletrea, bandejas, simon, frases, piedras, escalada, carriles, plinko, invasores, honda, aventura (platformer, 32 levels), comecocos, vuelo, ruleta, ahorcado, carrera. Exams A0/A1 (no armor/hints).
- **New shooters (bot-tested, no human play yet):** `shmup.ts` — escuadron (Galaga-style), meteoros (Asteroids-style), neon (twin-stick). `shmup2.ts` — aviones (1942), rayo (Raiden), campanas (TwinBee), modulo (R-Type), capsulas (Gradius), defensor (Defender), tunel (Tempest), ciempies (Centipede).
- **Known issues:** capsulas and defensor failed the bot run (maybe too hard — needs human check). The prompt bar still says "Escucha y toca" in shooters (should say shoot). New game names/how-tos have no voice clips yet.

**Plan: ~49–55 total, adult-friendly.** Owner's wish list (adapt each with levels + teaching): Galaga, Space Invaders, Donkey Kong, Mario Bros., Joust, Frogger, Centipede, Asteroids, Defender, Tempest, Q*bert, Dig Dug, BurgerTime, Bubble Bobble, Rainbow Islands, Snow Bros., Metal Slug, Contra, 1942/1943, Raiden, R-Type, Gradius, Xevious, TwinBee, Puzzle Bobble, Tetris, Columns, Dr. Mario, Super Puzzle Fighter, Geometry Wars. Use **original names/art/music** (mechanics are free; trademarks/sprites are not).

| Batch | Status |
|---|---|
| Shooters (Galaga, Asteroids, Geometry Wars, 1942, Raiden, TwinBee, R-Type, Gradius, Defender, Tempest, Centipede) | ✅ built (see issues) |
| Space Invaders (real marching grid), Xevious (ground bombs) | ⬜ invasores exists as a tap version; upgrade later |
| Puzzle: Tetris, Columns, Dr. Mario, bubble shooter, gem fighter | ⬜ design: answer-gated (pick the piece/gem matching the spoken word; wrong pick = miss + awkward piece) |
| Platform/maze: Donkey Kong, Mario Bros., Joust, Q*bert, Dig Dug, BurgerTime, Bubble Bobble, Rainbow Islands, Snow Bros., Frogger upgrade | ⬜ |
| Run-and-gun: Contra, Metal Slug | ⬜ |
| New station kits: sweep, choice, match3, stealth, fog, court, mine, feast, market, escape, telescope, rest-review, boss framework | ⬜ (currently borrow other games) |
| **Remove childish games:** globos, topos, escondidas, pesca, canon, cesta, plinko, ruleta (remap `missions.ts` (122 missions), `kits.ts` `KIT_GAMES`/`ALT` first!) | ⬜ |

Also wanted: research open-source games with many levels that can be reused (check licences).

## 8. Armor, hero, boy/girl

- **Six pieces** (Ephesians 6): Belt of Truth, Shoes of Peace, Breastplate, Shield of Faith, Helmet, Sword. **Eight tiers each:** wood, bronze, iron, steel, silver of the Word, holy silver, gold, celestial gold. Locked until the player reaches the Cross.
- Base: 3 lives, 1 hint. Perks by tier 1→8: Belt +hints (1,1,2,2,3,3,4,5); Shoes slower games (5–30%); Breastplate +lives (1,1,1,2,2,3,3,4); Shield forgives mistakes (1,1,2,2,3,3,4,5); Helmet second chances (1,1,1,2,2,2,3,3); Sword coins ×1.1→×2 and +1/+2 hints at tiers 4+.
- **Upgrade = a goal AND coins** (belt: words learned; shoes: village touches; breastplate: 3-star games; shield: 3-star missions; helmet: games played; sword: stars). Costs `[20,45,90,160,260,400,600,900]` × piece factor (belt 1, shoes 1.1, breastplate 1.4, shield 1.5, helmet 1.6, sword 2). Treasure chests (first 3-star in each game; ~10% later) give a free upgrade (else +15 coins). Weekly streak chest only increments a counter (check). "Full set" banner is cosmetic (no extra perk).
- **Exams ignore all perks.** Perks never touch mastery.
- **Pieces are independent in gameplay** (mixed tiers allowed). The **painted hero is one of 10 full-body stages** chosen by the average tier (1 rags, 2 white robe, 3–10 = tiers); the **vector fallback shows each piece at its own tier**. Real mix-and-match on the painted hero needs layered art (prompts in `docs/LAYERED-ART-PROMPTS.md`; **waiting on the owner's Gemini images**, test pair: base boy + helmet grid).
- **Boy/girl:** chosen at start (`gender`), same gear/perks. **Girl painted art does not exist** (no `public/hero/girl/`; code already looks for `girl/stage-N.webp`/`body-N.webp`) → girls get the vector hero. 48 piece icons exist (`public/hero/items/`).

## 9. Curriculum & the 5,000-word plan

- **Today: 858 words in 35 units** (A0 287, A1 203, A2 99, B1 90, B2 74, C1 53, C2 52). Every word has a picture (~410 from `pics.txt`, rest symbolic emoji from `pics2.txt`) and a voice clip. **A2–C2 content was written by the assistant — no native-speaker review.**
- **Plan for 5,000 (A1–B2)** — `docs/PLAN-5000.md`, `scripts/vocab/build_candidates.py` + `candidates.json`: wordfreq top forms → simplemma lemmas → blocklist → ARASAAC pictogram match (13,948 pictograms, **CC BY-NC-SA — needs a credit screen: "Pictogramas: ARASAAC (Gobierno de Aragón, autor Sergio Palao)"**; fine for a free app). Coverage of top 5,000: A1 74%, A2 57%, B1 43%, B2 32% have a pictogram. ARASAAC English hints are unreliable.
- **NOT DONE (needs an owner decision to start):** curate the list (drop proper nouns/abbreviations/jargon/adult words; keep Pilgrim's Progress vocabulary), write English meanings (draft + native review), pictures, units, sentences (Tatoeba, i+1), assign words to stations (a written per-station table), voice for words + sentences on a GPU, exams per band, graduation at the Celestial City + an after-the-end review mode. Start with the everyday, picturable words (A1 first).
- Pages' ~20,000-file limit means clips must be packed before deploy.

## 9b. Word-mix formula for one round (spec, owner request 2026-12-15)

Per round of N prompts (example N = 35): **~30% NEW** (picture+sound first meeting, max 3 at a time) · **~30% PRACTICE** (seen, box 1–3, due) · **~25% TROUBLE** (lapses/wrong>right, any box, due first) · **~15% RECAP** (mastered box ≥5, oldest-due first, so old words never die). If a bucket is short, its slots go to TROUBLE, then PRACTICE. Guards stay: backlog > 3N pauses NEW; ≥14 active words pauses NEW; a wrong answer returns within ~1 min in the same game. Example N=35: 10 new, 10 practice, 9 trouble, 5 recap-ish.
**Status: IMPLEMENTED** in `plan()` (srs.ts, constant `MIX`): the four buckets, short buckets hand slots on (trouble → practice → anything due → recap → new → weakest); trouble/recap/practice only when due (asking early does not promote and blocked new words in the simulation). Simulation, 1 year (old → new): 40/day 416→329 words seen, 231→269 known ≥80%, recall 80→87%; 120/day 1443→1189 seen, 750→982 known ≥80%, recall 78→90%; 250/day 3186→2590 seen, 1697→2170 known ≥80%, recall 79→91%. Fewer words are *met*, but clearly more are actually *known* and fewer are failed. To meet more words faster, raise `MIX.new` or `maxNew` and re-run `bun scripts/sim-srs.ts <per-day> 365`.

**Word lists, honest status:** the 5,000-word list does NOT exist yet — only `scripts/vocab/candidates.json` (6,500 raw frequency candidates, uncurated, no English meanings). The road-game practice list is `docs/road-game-pack/words-1000.json|csv` (976 words, 10 tiers). The 858 real game words live in the word data files.

## 9c. The system: words belong to STATIONS, games are just ways to play (decided 2026-12-15)

- **Words are assigned to the 41 stations (≈122 new each at 5,000), never to games.** A game never owns words; it asks `plan()` for the round's words. So 40 or 55 games makes no difference to the word count, and no extra paths are needed.
- **Each station has a kit:** 3 main games + 2 alternates (`kits.ts`). Games rotate within a station so it never repeats; the 40 stretches between stations are the road game.
- **Levels = difficulty, not vocabulary.** 10 levels per game change speed, enemies, lives, goal. New words arrive through the round mix (§9b): ≈10 new per 35-prompt round → a station's 122 words ≈ 12 rounds ≈ 3 games × 4 levels. Old, trouble and recap words fill the rest of every round automatically.
- **Build order:** (1) finish voice · (2) implement the §9b mix in `plan()` + simulate · (3) curate the 5,000 (A1 first, picturable words) · (4) write the per-station table (frequency order, themed where possible) · (5) kits/levels per station · (6) pictures + sentences + English · (7) exams per band · (8) voice for the new words on GPU · (9) finish remaining games, remove childish ones, road-game adapter · (10) armor art, play-test, deploy.

## 9d. The 5,000-word build — STATUS 2026-12-15 (owner goal list, points 3–6)

* **Point 3 — the list (DONE as data, not yet wired into the app):** `src/quest/data/vocab5000.json` = **5,000 unique words** (`docs/VOCAB-5000.md`): the 858 app words + the 159 extra road-pack words (all 976 handed-off words are in) + ~3,980 curated frequency/picture words. English: ~2,860 hand-written or MT+ARASAAC-agreed; **1,124 flagged `draft: true` need native review**. Adult/violent/political/obscure words filtered (deny lists). Build scripts: `scripts/vocab/build5000/`.
* **Point 4 — station table (DONE as data/doc):** `docs/STATION-WORDS.md` (+ `station`/`band` fields in vocab5000.json): teaching order = level (A0→C2) then curriculum order, road-pack order, then picturable+everyday+frequency; 39 teaching stations × ~128 words; the two rest-and-review stations teach none; themed words preferred per station (soft). **To wire in:** make `ALL_WORDS` = vocab5000 order, change `stationRange` to skip `reviewOnly` stations (array of boundaries), produce picture/voice for the new words.
* **Point 5 — games & levels (DONE, live in the app):** `src/quest/data/station-games.json` (3 main + 2 alternates per station, `docs/STATION-GAMES.md`), `stationGames()` uses it; band boost A1 +0, A2 +1, B1 +2, B2 +3 applied to the level a game is played at. Childish games removed from the registry; the 8 hub NPCs re-assigned (Evangelista→aviones, Obstinado→comecocos, Hipocresía→bandejas, Piedad→parejas, Mercader→frases, Conocimiento→conecta, Vigilante→invasores, Sincero→piedras). Old game source (tap.ts etc.) is dead code to delete later. The old "Ana" daily lesson text in `src/lib/frames.ts` still mentions balloons (fix when the daily is reworked).
* **Point 6 — pictures / sentences / exams (DATA READY, not wired):** pictures: `public/pictos/<ARASAAC id>.webp` (160 px) + `map.json` (word id → pictogram) — **the engine still draws only emoji; wiring = `Word.pic` + a drawItem/DOM picture component** — credit text in `public/pictos/LICENSE.txt`; show the ARASAAC credit in the app when wired (CC BY-NC-SA, non-commercial). Sentences: `src/quest/data/sentences5000.json` (Tatoeba CC BY 2.0 FR, i+1 by station with band slack; 3,449 of 5,000 words have ≥1; none are voiced yet). Band exams: `src/quest/data/exams-bands.json` (A2/B1/B2, 40 "hear the sentence, choose the word" items each, pass 32/40) — **not registered** because their spoken lines need the F5 voice first.
* **Everything new and spoken needs ONE more GPU voice run** (≈4,100 words + sentences + exam lines + new game names): `bun scripts/gen-voice-clips.ts` to list them, then the Colab notebook.

## 9e. Games — STATUS 2026-12-15 (owner goal point 7)

* **Roster now 40 adult-friendly games** (32 kept + my 8 new). The 8 childish ones are gone from the registry. **Builder A (me) owns 15:** aventura, carrera, deletrea, frases, parejas, conecta, bandejas + the 8 new ones below. **Builder B** (see `docs/HANDOFF-GAMES.md`) still owes 15 new + 25 upgrades; nothing of B's is merged until reviewed.
* **New, built, bot-tested:** `src/quest/games/puzzle.ts` = bloques (Tetris), columnas (Columns), pildoras (Dr. Mario, linked pills + viruses), gemas (Puzzle Fighter, crash gems) on ONE falling-piece engine; `burbujas.ts` (Puzzle Bobble; a wrong card also drops the ceiling a row); `retro.ts` = barriles (Donkey Kong; **tap the prize when next to it**, jumping/walking past never answers), tuberias (Mario Bros.; bump the floor or stomp, then kick the right turtle), comando (Metal Slug; tap to shoot the robot that carries the word). **Learning rule in all 8:** the prompt names the word, the right card/creature/prize is the ONLY way forward; wrong = life + the word returns; hazards (board too full, barrels, robots) cost a life through `ctx.hurt` and never mark a word wrong.
* **Shooter fairness fixes (all shooters):** the ship fires only while lined up with your finger (sweeping across lanes no longer sprays wrong words); enemies cannot be hit until they are on screen. QA-only `freeLane()` (kit.ts) makes the bot stand where no other word is in the line of fire.
* **Bot (`scripts/qa/game-bot.cjs`):** now clicks/drags (before, tap games only "moved"); `MOVE_ONLY` = shooters. Run it on an idle machine (CPU contention makes shooters fail).
* **Known:** `defensor` (all landers chase you) still loses to the bot; it is B's upgrade list. New games need their name/how-to voiced (manifest regenerated: 2,712 clips, new ones are Kokoro drafts until the next Colab run).

## 9f. The 5,000 words are now LIVE in the game (2026-12-15)

* `src/quest/words.ts`: `ALL_WORDS` = `vocab5000.json` in teaching order; the audited A0–A1 words keep their original id/`say`/unit/emoji, new bands get units `v-A1…v-B2`. `Word.st` = station (route number); `stations.ts` `stationRange` uses it (stations 17 and 39 are empty review stops, 128–129 words elsewhere).
* **Pictures** (sheets as of 25 Dec): our own paintings, 12 to a sheet of 192 px cells, sheet 1000 + 100 x station + part; the remaining ARASAAC pictograms, 24 to a sheet of 96 px cells, sheet 10 x station + part: `public/pictos/s<sheet>.webp` (`scripts/vocab/build5000/build_atlas.py`; raw files in `data-src/pictos-raw`, not shipped). A word with one has `emoji = "pic:<sheet>:<index>"` so every `w.emoji` check still works; `src/quest/pictos.ts` + `PicView.tsx` draw the cell (canvas `emoji()` and DOM `<Pic>`). 3,973 words have a picture (emoji or pictogram); ~1,000 abstract ones are word + meaning. Credit in Settings; `public/pictos/LICENSE.txt`.
* **check-words:** pictures are required only for stations 1–2; `ALLOW_MISSING_VOICE=1` lets a preview build without the new clips. **Never ship that way to production** — the voice batch for ~4,100 new words (+ sentences + exam lines) is still to be generated (`bun scripts/gen-voice-clips.ts` then Colab).
* **Not wired yet:** example sentences (`sentences5000.json`), band exams (`exams-bands.json`), native review of 1,177 draft meanings (`docs/REVIEW-DRAFT-MEANINGS.csv` sent to the owner), levels are frequency estimates, not a verified CEFR list.

## 10. Voice pipeline (F5 clone of Alex)

- `bun run voice` → `gen-voice-clips.ts` (Kokoro draft + manifest, espeak `es-419`) → `scripts/voice-f5/f5_clips.py` (F5-Spanish, 7 s reference `ref_alex.wav`, 32 steps; length prior from the Kokoro clip; strips ¡ ¿; **speaks digits and level codes as words** ("52"→"cincuenta y dos", "A1"→"a uno"); Whisper verification with thresholds 0.5 (≤3 chars) / 0.85 (≤8) / 0.92 (longer); 3 tries; **only verified lines count as done on a rerun**; `--asr` picks the Whisper model, Colab uses medium; `--skip-fallback`) → `f5_install.py` (installs verified clips + `f5-state.json`) → `voice-check.py --strict`.
- **Status (25 Dec):** every spoken line is F5-verified and strict passes; the current count is whatever `python3 scripts/voice-check.py --strict` prints.
- **GPU runs:** `colab/palabra_voice.ipynb` (open: `https://colab.research.google.com/github/jatr3vin0/Palabra/blob/palabra-rebuild/colab/palabra_voice.ipynb`). Runtime must be T4; Run all; paste a Hugging Face **Write** token into the hidden box (or a Colab secret `HF_TOKEN`); results upload every 5 min to the public dataset `jatr3vin0/palabra-voz`; resumes from it; prints "TERMINADO". Colab reclaims idle sessions — keep the Mac awake and the cell running. Pull: `snapshot_download(repo_id="jatr3vin0/palabra-voz", repo_type="dataset", local_dir=<new dir>)` with `HF_HUB_DISABLE_XET=1` (python: `/tmp/claude-0/s/231072096503/scratchpad/tts/venv/bin/python`) → `python3 scripts/voice-f5/f5_install.py --out <dir>/out` → `python3 scripts/voice-check.py` → commit/push → rebuild preview. **After use, delete the Hugging Face token.**
- **Sounds check** (25 Dec, `scripts/voice-f5/sounds.py`, used by `f5_clips.py` on every take): Whisper only proves the *words* are right; a phoneme model now also listens to the *sounds* and refuses an English "j" ("jira" for "gira") and a lisped c/z ("th"). The cause of the English j: a CAPITAL J or G at the start of a word. `say()` gives F5 those words in lower case and c/z as "s" (voice input only; the written line stays the same). Every new line goes through it.
- **Nothing skipped** (25 Dec): a Bible verse passed at 93% although "Zebedeo" was left out. Now every heard word answers for one word of the line only, and the sounds check refuses a take in which a word cannot be heard. All 12,103 recordings were listened to again with both: 16 lines with a word missing and 13 with a number said in English (old takes, from before numbers were spelled out) were recorded again. A level code ("B2") is spelled out in the check too. Stubborn long lines: `--max-chars 40` records them sentence by sentence.
- **c/z like in Latin America** (25 Dec): the sounds check now measures how strong a Spain-style "th" is. Of the old recordings 96 have a clear one (0.8 or more: hacia, izquierda, ciudad, salvación...) and are being recorded again; about 200 more are borderline (0.5-0.8) and wait for a listener's ear.
- F5-Spanish licence: CC-BY-NC 4.0 (non-commercial; fine for a free app).

## 11. Build, preview, deploy

- `bash scripts/build-static.sh` → `dist-quest/` (runs `check-words.ts`; for Cloudflare Pages). `bash scripts/build-preview.sh` → `dist-preview/` (voices packed into `voices.mp3`).
- **Private phone preview artifact:** slug `ae7afe89-1bff-4eb7-87ce-5320bbf67a0b`, url https://claude.ai/artifact/NYeN2wx2XqMPBHjjq892We. Republish with `publish_files` (patch): `index.html`, `assets/quest-<hash>.js|css` (+ **remove** the old hashed assets), `manifest.json`, `voices-index.json`, `voices.mp3`; the artifact's `read` is "owner" so omit `shared_live`. **Last published: map + stations + joystick + the 11 new shooters (before the latest voice installs).**
- Voice audition artifact (kept): slug `e05a01bd-0d1a-4fd4-842f-9af3449a030e`.
- **Cloudflare deploy: pending** until the owner is ready (`docs/DEPLOY-CLOUDFLARE.md`; project `palabra-quest`, build `bash scripts/build-static.sh`, output `dist-quest`; token via the secure credential form, scopes Pages Edit + Account Settings Read).
- Network allow-list: github, huggingface (use `HF_HUB_DISABLE_XET=1`), pypi, npm, `api.arasaac.org`, `static.arasaac.org`. Blocked: fish.audio, bing/edge TTS, wikimedia, pytorch.org.
- A Mac "Documents" folder is attached to this session (`~/Documents/Palabra` created, empty; nothing cloned). No screen-control tool exists, so the assistant cannot see or click the owner's screen.

## 12. ROADMAP TO A FINISHED GAME (2026-12-24; the only list we follow)

**Done means:** a new player, boy or girl, goes from the City of Destruction to the Celestial City through all 40 roads, wearing armor they earned, on a map they can travel freely, on a real phone, with every line spoken.

**How we stay on track:** one step at a time, in this order. A step closes only when its "done when" is true at phone size, upright and sideways, and `voice:check` passes. New ideas go to "Later" below, not into the current step. No new games.

**Measured on 2026-12-24, before steps 1–3 (why this order):**
- The first road opens after 78 learned words = 56 mini-games for a player who never misses; with 15% misses, 70 games were not enough.
- After the title, the map shows six buttons and nothing says what to do.
- Armor cannot be bought before the Cross (station 14 of 41): `check()` in `armor.ts` returns "cross".
- All six pieces at tier 8 cost 21,285 coins; a perfect game pays 15 before bonuses. One wooden set costs 170.
- Lives, hints, shield and second chances change all 55 games. The Shoes (slower games) do nothing in at least 11: pildoras, bloques, burbujas, columnas, gemas, conecta, frases, deletrea, bandejas, parejas, simon.
- On the roads hearts stop at 5 (`paths/link.ts`), so breastplate tiers 6–8 add nothing there.
- Armor is invisible on the roads: rags and full steel look the same (`costume.ts` `visualTier` is never set by the host). In the 55 games the hero is drawn only in the platformer files. No painted girl exists.

| # | Step | Done when |
|---|---|---|
| 0 | **Voices** (Colab, 2,067 lines) **DONE 24 Dec** | installed, strict check passes (12,103 of 12,103), `path-link` + `path-doors` committed, private link updated |
| 1 | **The loop and the map** (same code, built together): road → 3 short games with the words just met → next road opens. One big button always shows what is next. World map: zoom out, tap any place already reached, then choose *go now* or *run the road there* for coins | a new player reaches the first road in under a minute without reading; every reached place can be visited both ways; a missed word still comes back |
| 2 | **One hero, boy and girl, everywhere:** run, jump, climb, push, get hurt, win, on roads, platformer, villages and map; each of the six pieces visible on its own, in its tier | the same outfit is seen on every screen; both characters do every move; all mixes of pieces checked by the inspector |
| 3 | **Armor economy:** prices and rewards from a simulated player, every piece felt in all 55 games and 40 roads, a moment when it saves you | no piece or tier without an effect; an upgrade is always a few sessions away |
| 4 | **Owner plays stops 1–3 on the phone** ← WAITING FOR THE OWNER (25 Dec: first playtest gave five fixes, all done; the new link has them) | the owner says it feels good. Nothing after this starts before that |
| 5 | **The other 37 roads**: **BUILT, all 40 open and measured (25 Dec); the owner tries them on the new link** | each road whole, both ways, as a new player: 0 sudden jumps, hero never covered (done, 80 runs); owner has tried it |
| 5b | ← **ALSO HERE** **Every word picture says its word** (owner, 25 Dec; runs beside step 5, in teaching order: what a new player meets first is drawn first): one painted style for all, no two words that look the same | every word asked by picture has its own drawing in the owner's style; shown alone and next to its rivals, the drawing is understood without the word; `scripts/inspect/pictures.ts` finds 0 unclear and 0 look-alikes; the owner has seen every sheet |
| 5c | **DONE 25 Dec, for the owner to try** **The 40 paths repainted, one at a time** (owner, 25 Dec: "completely update all of the graphics into much nicer games"), in the same 3D style as the word pictures: scenery, things, creatures, bosses. Roads 19–40 are opened and painted in one go | each road: old and new side by side, whole road both ways, 0 cuts, hero and words always clear to see; then the next one |
| 5d | **DONE 25 Dec, for the owner to try** **The 55 games repainted, one at a time, game 1 with all its 10 levels, then game 2...** including every monster and every boss (owner's example: the green ogre of Simón should look like a real 3D ogre "or even better") | each game: all 10 levels photographed both ways, nothing flat or drawn by code left, plays as fast as before; then the next one |
| 5e | ← **WORKING ON THIS NOW** **The owner's second playtest (26 Dec)**: list below, "THE SECOND PLAYTEST" | every line of the list is ticked: fixed in the shared code, looked for on all 40 roads and in all 55 games, photographed both ways, and on the phone link |
| 5g | ← **WORKING ON THIS NOW** **The map, the market and the armory** (owner, 26 Dec, with three pictures): list below, "THE MAP, THE MARKET AND THE ARMORY" | the map joins all 40 paths and the games and is understood without reading; a market the hero walks through; the armor page is the hero himself, as big as the screen; every line of its list ticked |
| 5i | **THE GENTLE START: the teaching engine fine-tuned** (owner, 26 Dec); list below, "THE GENTLE START"; done before 5h and 5f, because it changes what every game asks | a child who knows no Spanish understands what is going on in the first games, meets a few easy words, uses them until they stick, and only then gets new ones; measured, not felt |
| 5h | **THE BOOK CHECK** (owner, 26 Dec): the whole game held against John Bunyan's two originals, *The Pilgrim's Progress* (1678) and its second part, the journey of Christiana (1684), and nothing else; list below, "THE BOOK CHECK" | a child who finishes the road knows the story as well as the Spanish; every place, person and event that we show is in the book, or is on the short list of the owner's own additions |
| 5j | ← **OUT TO A SECOND WORKER** **Every choice on the 40 roads must be fair, and every road clear and fun** (owner's playtest 16, 26 Dec: "the word vende kept showing up but it wasn't an option and it just kept knocking me back … How is a magnet and a hand motion vende? Makes no sense"); list below, "THE FAIR ROADS" | a test player who knows no Spanish wins all 591 choices on all 40 roads by picture and voice alone, both ways; one who does not listen loses hearts on every road |
| 5f | **THE COMPLETE CHECK** (owner, 26 Dec: "make sure all 55 games, all 10 levels in it and all 40 paths are fully updated and bug free. That you didn't miss any. Don't guess but check everything"); list below, "THE COMPLETE CHECK" | every line of that list is ticked, each with its number (checked of how many), nothing assumed from a sample |
| 6 | **Release:** web address, progress kept safe, real iPhone and Android, music, native-speaker check of 1,177 meanings, picture licence settled (see 5b), a few families | families finish stops 1–3 without help |
| 7 | **Later (owner, 26 Dec): short story videos** that he will add himself, one for a stretch of the story; the game keeps a place for them (a story card can play a video) | not now; "right now, just focus on making the game very nice and modern feel with great graphics and art and bug free" |

**Step 6, part a, the music: BUILT 26 Dec** (before the complete check, so that it is checked with everything else). 31 whole pieces by Kevin MacLeod (medieval, folk, harp, lute, strings; CC BY 4.0, the credit stands in the settings), chosen by the kind of place: every one of the 40 roads by its land, every one of the 55 games calm or lively, the map, villages, palace and armory, the Cross, the Celestial City; an exam is quiet.
- The Spanish is always on top: 12 dB under the voice while playing, 23 dB under it while somebody speaks, back slowly after half a second; a little is taken out of the music where the voice lives.
- No short loops: a piece ends, five seconds of quiet, then another one of the same place; a piece that was left goes on where it stopped. Leaving the app stops it at once. Its own button in the settings (Música: sí / no), apart from the sounds.
- One piece is about 0.8 MB, only the last two stay open. No signal: the game goes on without music.
- `music.cjs`: map, palace, armory, Cross, City, 55 of 55 games, 40 of 40 roads: 0 faults. To do: the owner hears it on the phone and says which pieces fit and which do not (one line each in `music.ts`).

**Step 6, part b, the progress kept safe: BUILT 26 Dec** (`src/quest/keep.ts`, `KeepPanel.tsx`; the only place that writes to the phone's storage).
- Before: everything earned lay in one text in the browser; damaged = silently back to zero. Now a second copy lives in another store of the browser and comes back by itself before the first screen; when the phone is full the diary of small events makes room; a copy of each of the last days stays, also after "Borrar progreso".
- For parents (settings → Padres → 💾 Copias): go back to a copy, save it as a file, open that file on another phone. No account, no server, nothing leaves the phone by itself. "Borrar todo" there deletes the copies too.
- `scripts/inspect/keep.cjs` destroys the progress in every way we could think of (23 tests: cleared, cut in half, nonsense, empty, words gone, phone full, erased by a child, wrong files, other phone, browser without the second store): 0 faults.
- Known limit: an iPhone deletes what a website stored after seven days without a visit, unless the game was added to the home screen. So the released game needs the home-screen step (part c) and should ask for it.
- Found on the way: the parents' page (behind its PIN) had every English line twice, and "Voz lenta" said a line without a recording; `screens.cjs` opens these pages now and finds two English lines under one Spanish one everywhere.

**Step 6, part c, an app on the home screen, also without signal: BUILT 26 Dec, waits for the web address** (`scripts/pwa/`, `src/quest/HomeApp.tsx`; only `scripts/build-static.sh` switches it on, never the private link or the tests).
- Starts, speaks and plays without signal everything that was opened before; a game that was never opened does not break. Sound is given piece by piece, as an iPhone asks for it. The icon is put together from our own paintings (`scripts/pwa/icon.py`).
- **Found on the way, would have hurt after the release:** the settings for the web address told every phone to keep a recording for a year. A recording keeps its name when it is made again, so an improved "agáchate" would never have reached a player who had the old one. Now asked anew every day, and at once with every new version.
- "Instalar" on the title and in the settings: Android and computers one button, iPhone three pictures (no website may do it by itself there).
- `scripts/inspect/pwa.cjs`: 9 tests, 0 faults (in Chromium). **To test on a real iPhone at the release:** the three pictures match the phone, sound without signal, and that the app on the home screen begins with its own empty memory (then: Padres → Copias).
- `screens.cjs` also finds every emoji of the phone on the app's pages now (0 left) and opens 35 pages both ways.

**Step 1 is built** (2026-12-24, in `path-link`): `src/quest/loop.ts` is the only place that decides "what is next" (`nextStep()`); `WorldMap.tsx` = the travel map; words met on a road join the pool at once (`store.pool()`), new words come in teaching order. A new player is on the first road two taps after opening. Test: `loop.cjs` (title → road → three games → next road → map, both ways).

**Step 2 is built** (2026-12-24, in `path-link` + `path-doors`): one painter, `src/quest/hero.ts` (`paintHero`), draws the hero on the map, in the villages, in the platformer, in every portrait and on all 40 roads (one hook, `dress.paint` in the road's `costume.ts`; the 3D roads too). Boy or girl, 5 skin colours, rags + burden → white robe → any mix of the six pieces in its own tier; 56 painted poses (run, jump, fall, slide, climb, push, pull, throw, lift, kneel, win, hurt). Art: `public/hero/pose/` (6.9 MB), made from the owner's sheets by `scripts/hero-art/` (`cut.py`, `bake.py`). **The girl is done** (24 Dec): her own Gemini drawings (`src-art/hero-girl/`, cut by `girl.py`), measured against the boy at 95-98% in all 56 poses, so every armor piece fits both; the braid is one painted picture that swings (`braid.py`, `braid()` in `hero.ts`). **The armor is drawn for every body position** (25 Dec): chest, belt and boots in 8 armors come from the owner's Gemini sheets (`src-art/hero-armor/`: running, standing, reaching, bending, back), cut off by comparing with the same figure without armor, and laid on all 56 poses. `bash scripts/hero-art/armor/run.sh` rebuilds all 96 pictures from the project alone (about 4 minutes; checked: identical). Rules: both arms always visible; every foot gets the drawn boot that matches it best; from behind a plain strap, no buckle or emblem; no gloves or forearm armor, the hands stay free. The same layers fit boy and girl, so no armor pictures of the girl are needed. The iron boots are closed (one Gemini drawing had bare toes; closed by `closed()` in `boots.py`). Looked at: each of the 8 armors in all 56 poses with helmet, sword and shield (some on the boy, some on the girl), and both of them side by side in all 8.

**Step 3 is built** (2026-12-24, same branches):
- **Every piece works in all 55 games** (test: `scripts/inspect/armor.cjs`, naked against full armor; 0 games without an effect). Games that set their own pace use `ctx.calm`: the Shoes slow what threatens the player.
- **Roads:** up to 7 hearts, so every breastplate tier counts.
- **The armor visibly saves you:** `Guards.tsx`, one component for games and roads: how many blows the shield and helmet still hold, next to the hearts; when one is spent the painted piece leaps out, the screen edge lights up and steel rings.
- **Prices and goals from a simulated player** (`scripts/sim-armor.cjs`: road + 3 games per stop, 30 minutes a day): one walk through the whole game pays about 4,300 coins (1,450 of them before the Cross); full armor used to cost 21,285 and now costs about 5,850. Shoes, Shield (and in practice Belt) asked for things the normal walk never gives (villages, missions); now: Belt = words learned, Shoes = roads walked, Breastplate = games with 3 stars, Shield = roads with 3 stars, Helmet = games played, Sword = stars. Result: something to forge at most stops after the Cross; a strong player reaches the Celestial City in celestial armor. The simulation cannot see the words learned on the roads, so the Belt's numbers get a second look after step 4.
- **Decided by the owner (24 Dec):** armor stays locked until the Cross (stop 14, roughly two hours of play). The Armory shows how far the Cross is.

**The figure matches the word** (24 Dec): 13 roads showed a boy or a man for "niña", "amiga", "abuela", "maestra"... There are now drawn girls, women, mothers and grandmothers (`lady()` in the roads' `art.ts`, a 3D woman in `graphics/world.js`). Rule: a word for a woman or girl is always shown with a woman or girl.

**The private phone link** (24 Dec; built by `scripts/link/build.sh` in `path-link`): "Start the journey" = the real game as a new player gets it, with its own save; below it, the tester for one road or one game with any armor, with a separate save, so testing never touches the journey. Voices go up as 80 packs of about 1 MB (32 kbit copies; the originals stay as they are): the first roads load first, then the road being played and the next two; a line whose pack is not there yet waits for it (`later:` in `voice.ts`) and is never skipped. Art goes up as ordinary picture files (the server refuses pictures under another name). At most 256 files and 64 MB per upload, so three or four uploads, `index.html` last.

**Step 5, how it is done** (25 Dec, after the owner's first playtest of the roads; the rules now live in shared code, so they hold on all 40 roads):
- **The lesson never stops play.** A new word is said, its picture leaps out of the words bar and the world slows down for a breath; it is asked later in the action and at the next portal (a chain of three picture gates).
- **The hero** is as tall as he can be on every road, both ways, and is drawn in front. Words, signs and tags never cover him: words live in the top row (sideways) or under the hearts (upright), measured so that nothing is cut off.
- **More pictures than words:** signs are pictures; a number is only shown with its picture; one status box under the hearts; long instructions appear one sentence at a time, following the voice.
- **Spinning** is a real 3D turn (side, front, side, back) inside a whirlwind.
- **Scenery** keeps its own place in the world (it used to swap when the camera moved), beams and ledges are solid things, and veils fade: no sudden jumps.
- **How it is checked:** `scripts/inspect/paths.cjs`: `TOUR=12` = a new player's walk photographed from start to end; the plain run compares every frame (sudden jumps), `FIT=1` measures the hero and what covers him. It also reports a word that was not really played, an empty sign, text cut off or too small. Always run it with `FRESH=1` too: a new player's road is not the same as a practised one (on roads 3 and 5 the action button was dead for a second after every new word, and only the new player's walk showed it).
- **The word leads with its picture:** the picture in the words bar is as big as the bar allows and leaps out when the word is new (upright it may cover the speaker; sideways it stays in the bar, because the hero runs just below). Families are drawn in colour (👨👩👧: new phones draw the joined family emoji as a grey silhouette), and no picture has English or a stray brown square in it (`games.cjs` counts all three).
- **What is behind the floor is painted before the floor** (`world('flush')` in `side-view.ts`): a giant, a lamp or a tomb of the background used to hide the ground. Big figures are a relief (`graphics/world.js`), or their eyes sink into the head. Whoever stands near the hero is who the words speak of: the Giant of road 17 waits on the horizon while the hero feeds the leper, and comes close for his own fight.
- **Every road begins sheltered:** six seconds in which nothing can cost a heart, and they only start to count once the player has moved (on roads 14, 18, 20 and 23 a heart was gone before anybody could play).
- **The Cross and the Celestial City are painted scenes** (`HeroPic scene=` in `QuestApp.tsx`): his own sack falls and rolls away, he stands in the white robe, and every line on the card is spoken by itself.
- **The button and the body** (25 Dec, owner: "I don't see the avatar waving"): the picture on the yellow Action button is what the hero does, every time, on all 40 roads, on the ground and in the air. 👋 he turns to the person, laughs and waves; 🤝 holds out a hand; 🙇 bows; 🩹 kneels to heal; ⛏️ 🕹️ 💪 🐴 their own pose; everything else, he reaches out. One table in `costume.ts` (`GESTURES`), started from `host.ts` (`act()`); a new button picture gets its pose there. "Hola" on road 1 is said with 👋 (it was a jump). `paths.cjs` prints `ACTIONS` (every press, by picture) and `ACTION NOT SEEN` (a press with nothing to see): it must be 0.
- **No press is ever lost:** a very quick tap could go down and up between two pictures of a slow phone. `Held` in `engine.ts` keeps it until the game has seen it, for the 55 games, the roads and the keyboard.
- **Rags leave the face alone:** the paint that turns the robe into rags also browned the teeth and the white of the eyes on roads 1–13 (it looked like a moustache). `repaint()` in `hero.ts` skips the head.
- **More checks in `paths.cjs`:** signs behind the hearts or the words, letters trimmed at the top or bottom, a new picture over the hero or past the edge, hearts lost (and lost in the first five seconds).
- **The phone link** (artifact `8305fc6c`; its live version is in the Decisions log, §13): the last one before the overhaul had roads 1–18 and 20. The voice of a first win is in the first packs.
- **Open in the app:** all 40 roads (`LIVE_PATHS` in `src/quest/paths/link.ts`), each driven from beginning to end, upright and sideways, as a new player: 0 sudden jumps, hero never behind the words or hearts, every road can be won. **The owner has tried none of 19 to 40 yet.**

**Order fixed by the owner (25 Dec):** 1. finish the word pictures, 2. pictures for words and phrases that have none, 3. prove that every picture is built in at the right word, 4. the 40 paths (5c), 5. the 55 games (5d).

**THE SECOND PLAYTEST** (step 5e; owner, 26 Dec, on the phone link `1798247076-7de7`, road 1; [ ] = to do, [~] = built, still to be checked, [x] = done everywhere). This list is updated as the work goes on, not at the end:
1. [x] **She runs backwards** ("The girl still faces the front, but moves backwards"; and the owner's own answer: "just flip it so the player looks like he's run the opposite way with the armor and with everything"). The rule: hero and armor are one drawing, mirrored; she looks where the thumb sends her, else where she really moves; standing still = legs still; a blink from the front while she turns. Roads: `stride()` in `costume.ts` (used by the well room, `passage`, `sinai-ascent`, `hedge`, `village`; `scene.ts` and `side-view.ts` already did it). Games: `heading()` in `src/quest/hero.ts`, used by `runner()` and `walker()` in `games/field.ts`. The inspectors must count it: `back` in `avatars.cjs` (55 games), the same in `paths.cjs` (40 roads): both 0. **Progress 26 Dec:** built in the shared painter; thumb test (`TURN=1` in `paths.cjs` and `avatars.cjs`): 40 of 40 roads upright and 55 of 55 games without a fault; he stands still while the game waits for the first touch. Left: the same test sideways on the 40 roads. **Done:** thumb test sideways too, 40 of 40; games at levels 1, 5 and 9, all 55 (what is left there is only the glide after letting go).
2. [x] **A hole must look like a hole** ("It just looks like a blank piece is missing a drawing"): one painter `pit()` in `roadart.ts` (far wall with broken edge, side walls, darkness, broken rim; paintings `edge-roof`, `edge-earth`, `edge-stone`, `edge-lava`). To be used on: road 1 (two gaps, the slit between the roofs), road 4 (cracks in the slide), road 30 (pit), road 36 and `flatter.ts` (holes in the floor), road 35 (ravine: look first). Then look at the pits of the games Selva (`canopy.ts`) and Aventura (`platformer.ts`). **Progress 26 Dec:** `pit()` on the roads, `chasm()` (games/paint.ts) in Aventura (8 worlds), Selva, and in the side-view chapters of roads 5, 19, 22 (`shaft`); lava canals and lava pits (`ter-lava`). Left: look at them sideways. **Done:** looked at both ways.
3. [x] **Rápido looks like a path, lento like mud**: turbo pad with arrows (`r-turbo`), mud with a stuck snail (`r-mudsnail`), jump ramp (`r-jumpramp`), everywhere the two words are used on the roads. **Progress 26 Dec:** done on all roads that use the two words.
4. [x] **Every sign carries the picture of its own word** (rápido = cheetah, gira = turning wheel...): one table for all 40 roads, our own word paintings; the 326 pairs "word + thing" were all looked at. Wrong things to replace: pluma was a dove, rana a lily, tumba / entrada / oro a green pipe, horno a cracked stone, ceniza mud, clavo and mapa an empty sign, concha a serving dish, guardián and sello a carnival mask, azul and rojo white linen, remolino a garden pool. **Progress 26 Dec:** done; all sign pictures are now on one small sheet (`scripts/art/signs.txt` -> `public/hero/road/signs.webp`), fetched before the road opens, so a sign never appears before its picture.
5. [x] **Road 1, seen on the same photos:** the signs "lento" and "rápido" lie on each other; the cart that chases him is drawn over him (he seems to sit in it); red and blue cloths, turtle, iron box, whirlpool, dye, checkpoint and trampoline are still flat shapes or not drawn at all. **Progress 26 Dec:** done and looked at both ways; the cart now catches up beside him, never over him.
6. [x] **Flat ground left in four chapters:** road 21 (ground), road 30 (ground and flood: a real wave, `wave-front`), road 4, road 36. **Progress 26 Dec:** done, plus what turned up while looking at the 40 chapters: slope of road 13, hanging rocks and shafts of road 22, clock face of road 33, rock spikes of road 37, pools of road 38, start cards of Carriles, Zona and Invasores with the painted things. Left: look at them sideways. **Done:** looked at both ways; basins now have stone walls (road 10), small blocks are painted.
7. [~] Full check of all 40 roads and 55 games both ways, then the phone link, then the owner tries again. **26 Dec:** 80 of 80 whole roads won (upright and sideways), 0 jumps; voices strict: 12,082 of 12,082 fine; on the phone link as version `1798253427-d54e`. **Again on the final build (signs, basins, small blocks in): 80 of 80 won, 0 jumps, 0 faults.** Left: the owner tries again. **With the gentle start built in, played as a total beginner: 80 of 80 won, 0 jumps.** It found that sideways the hearts, the coins and the buttons squeezed the words down to 8 px: the words have the whole top row now, the hint and the key stand under the coins.

**THE MAP, THE MARKET AND THE ARMORY** (step 5g, owner 26 Dec, with three pictures: our armor screen, The Witcher 3's inventory, Zelda's armor page; done BEFORE 5f, because 5f checks the final game). His words: "don't forget about the actual map ... to connect all the 40 paths, the paths need to be mandatory when traveling trying to get to the destinations the 55 games ... easily understood ... on the road there needs to be a place where the player can walk around and maybe go and buy the armor or the upgrades ... or where he will return when he meets the place where he gets it. Sort of like a marketplace ... very well done. Instead of having a bunch of lines and words maybe you could have the figure of the player cover the whole page and just insert the armor ... shows the armor and power ups and maybe some animations around the armor ... a very attractive game feature":
1. [x] **The map** joins the 40 paths and the games so that it is understood without reading: the path to a place must be walked before its games open; one look says where I am, what is next, what is closed. **Done 26 Dec:** one painted land (`public/hero/bg/worldmap.webp` upright, `worldmapwide.webp` sideways) from the burnt plains over swamp, meadow, cliffs, desert, river, mountains and the enchanted forest to the river and the golden clouds; every path is a green shoe when walked and a lock when closed; mist lies over the land not yet reached; his own head stands where he is. Looked at with the hero at stops 4, 10, 23, 34 and 41, both ways.
2. [~] **The market**: a real place on the road where the hero walks about, with stalls and people; here he buys and improves the armor, and here he comes back to when he earns a piece. **Changed by the owner the same day: no market but a castle** ("Make the marketplace look like an awesome castle ... because in the pilgrims progress he gets the armor at a place like a church after he passes the lions. Go research it so it should look like that theme"): **the Palace Beautiful** (El Palacio Hermoso): two chained lions at the gate, Watchful the porter, Discretion, Prudence, Piety and Charity in place of the traders, the armory in place of the smith's stall, the supper table in place of the bakery, the study with the old records in place of the picture stall.
3. [x] **The armory** (done 26 Dec: looked at in 8 steps from rags to gold, boy and girl, both ways): the hero fills the page, the six pieces sit around him as pictures and go onto his body when chosen; light, sparks and movement; power-ups shown as pictures; nearly no text.
4. [x] (done 26 Dec: `screens.cjs` looks at 32 screens both ways and also refuses a spoken note that lies on a button; 0 faults) The round close button lay on the title of the armor screen (his screenshot): no close button may lie on words, on any screen, both ways (`screens.cjs` must find it by itself).
5. [~] Everything both ways (upright, sideways), boy and girl, from rags to gold, every word on it spoken; a picture to the owner. Looked at 26 Dec; the picture goes to him with the next phone link.
   **The same care for the great moments (26 Dec):** the page after every game and road (`ResultPage.tsx`: stars, coins, how far to the next chest, the words with their pictures, one big button), the Cross (he kneels, the burden rolls into the tomb, he stands up in white), the City, the gift of the day, the chest, visitors, letters and the rest are full painted places with the hero in them (`StagePage.tsx`), not white cards any more. All looked at both ways.
6. [~] **The helmet looks where the head looks** (owner, 26 Dec, with a picture of the cheering girl: "the helmet is not facing the same direction as the head in all these poses. So it looks weird like it doesn't fit"): in 16 of the 32 side poses the face is turned to us and the helmet was a pure side view. All 8 helmets painted anew on the head itself in all 32 poses (`scripts/hero-art/hats.py`); then the body armor 3 to 8 painted anew on his body in all 32 poses, so the shoulder plates turn with the arms (`scripts/hero-art/plates.py`), and his own face looks out of the helmets 6, 7 and 8, laughing, praying or surprised like the pose. Seen on sheets, boy and girl.

**THE OWNER'S PLAYTEST OF 26 DEC, AFTERNOON** (done before anything else on the list):
1. [~] **"I listened to soy una niña and it sounds like yuna"**: a word that ends in y runs into a word that begins with u ("so-yuna", "a-yuna manzana", "yusted"). All 939 lines with a word that begins with u were listened to: about 50 have it. Recorded again; the sounds check refuses a "yu" from now on.
2. [~] **"Words are spoken but there's nothing ... it was blank. Make sure it doesn't happen in any other place"** (three pictures of Ladrillos: negocio, compañía, relación with empty plates): a word without a picture is asked with its English meaning, and the filter "nothing is written that cannot be heard" wiped the meaning off the plate, in all 55 games. Our tests always played words with pictures and never saw it. Now an answer is always written; `NOPIC=1 scripts/inspect/games.cjs` plays all 55 games with such words only and counts empty plates.
3. [~] **From now on we also look with Safari's own engine** (WebKit, `scripts/inspect/safari.py`), because the owner's phone is not Chrome. **Built 26 Dec:** it plays every game in WebKit and looks at every answer plate; proven with a fault put in on purpose (it shouts). All 55 games, upright level 5 and sideways level 10, with words without a picture: **0 empty plates, 0 errors**. Once more after Codex's games are merged.
4. [~] **"I know they don't say ducha, that's from Spain" · "lámpara or linterna for flashlight?"** Third reading of all 5,000 words and, new, a search through all 11,222 spoken lines: 16 words changed (ducha → regadera, camiseta → playera, dormitorio → recámara, alquilar/alquiler → rentar/renta, apartamento → condominio, penalti → penal; coste, hall, film, coca and the place names murcia, málaga, alicante, nicaragua gave their place to mandil, lonchera, taquería, aventar, chícharo, ejote, betabel, apapachar; toronja is new) and 12 example sentences in the "vosotros" of Spain. Linterna stays the flashlight and lámpara the lamp (both are said in Mexico), but the two never stand in one question. All 16 have their picture, all 3,007 example sentences and both exams were searched again: nothing from Spain left. Still to do: their recordings (running), then the strict voice check.
5. [x] **"I saw big wave in the art, that's English":** only our own file name for the drawing; the wave pictures were looked at, no English is painted in them and the player never sees the name.
6. [~] **"After the second screen it showed all the right answers before I even started"** (Conecta, with a picture): the reward "the dark stands still" also drew all four cables, and it ran on into the next board. Fixed 26 Dec: stopping the dark and showing a way are two things now, nothing is carried over to the next board, the lamp shows only the cable that is asked, the lightning makes wrong pictures grey instead of solving the board, torn wires all look the same. All 55 games read for the same fault: only Conecta had it (three others show the right one only after a mistake, as a correction). Still to do: the inspector plays all 55 games and reports by itself any answer that is shown before the player acts. **Found by a machine from now on:** `scripts/inspect/peek.cjs` plays every game twice with the same dice and another word asked, and nobody touches it: whatever looks different gives the answer away (proven with a ring painted on purpose around the right answer).
7. [~] **"Here's another with blanks"** (Flipper: humano): the same fault as line 2, seen on the phone link made before the fix. Phone link renewed 26 Dec with the fix of all 55 games.
8. [~] **"Should some sounds go here? ... I don't want it to interfere with the wording and Spanish but most times I play games there's cool sound effects"** (Tambor). See THE SOUNDS below.
9. [~] **"Here the right answer was covered up... also any way to make it a little more roomy? Maybe bring the game down some so it's not crowded up there with the words"** (Neón): the streak banner and the "✓ word" plate were one shared drawing, on the field of all 55 games. Now everything that is said about an answer stands in a thin strip under the word bar, never on the field; and upright, like sideways, the first row a game uses begins under that strip. New in the inspector: "covered", an answer that something is drawn over, in any of the 55 games.
10. [~] **"It said ahashate instead of agáchate ... a small sh instead of strong ch Spanish sound"**: the voice said the hard g like a j, its "ch" swelled up slowly (that is how an "sh" is made), and the small copies of the phone link cut the bright part off every voice. All ~2,000 lines with ch or a hard g listened to; the wrong ones recorded again; every "ch" made crisp (`scripts/voice-f5/crisp.py`); phone copies with the full sound; the sounds check refuses all of this from now on.
11. [x] **"The sword is not in the hand ... in this drawing where a player sees the armor is IMPERATIVE"** (armory page): all 8 swords, boy and girl, are held: the fist is drawn around the grip (`scripts/hero-art/fist.py`), looked at one by one in the big view.

**THE SOUNDS** (owner, 26 Dec). Found: seven small beeps for all 55 games, one hum for the 40 roads; no drum in the drum game; and the iPhone's silent switch mutes them while the voice goes on. Rule: **the Spanish voice is always on top; a sound never covers a word.**
1. [x] Real recordings with a free licence (Kenney CC0, VCSL CC0, Oculus Audio Pack CC BY with a credit line), all at the same loudness, small, in one bundle (`src/quest/sound.ts`, `public/sfx`), kept with their source in `docs/SOUNDS.md`.
2. [x] One mixer for games, roads and app: while the narrator speaks everything else goes down by itself; never more than a few sounds at once; the same sound never twice exactly alike; works with the iPhone's silent switch; one on/off button in the settings (the voice stays).
3. [~] What is seen is heard, from the shared code: steps on the right ground (grass, wood, stone, snow), jump, landing, sword, shield, right answer (rising with the streak), wrong answer, life lost, coin, chest, win, lose. **Built 26 Dec** for the roads (one table, `src/quest/paths/roadsound.ts`: steps and landing on the ground that is painted there, what his hands do, what breaks), the map, the palace (steps on stone, the lions growl) and every button and card of the app.
4. [~] Every one of the 55 games gets its own sounds for its own things (drum: four real drums; Flipper: bumpers and flippers; Ladrillos: brick and paddle; ...), ticked game by game in `docs/SOUNDS.md`; every kind of action of the 40 roads too. **Roads: all 40 done.** Games: Codex has given all 55 their own sounds on his branch; looked at and merged when he is ready.
5. [~] The inspector plays all 55 games and all 40 roads and reports: a game with no sound of its own, an effect that is seen but not heard, a sound louder than the voice, a sound that repeats like a machine gun. For the roads built into `paths.cjs` (every run lists its sounds; no steps, or one sound like a machine gun, is a fault).

**THE GENTLE START** (step 5i, owner 26 Dec). His words: "you need to fine tune the engine. Right now I saw you had A0-C2 but in reality I'm not sure if that's entirely accurate since we chose 5000 words for how common they were. So there needs to be a system so the easy words come at the beginning of the game. And then it builds up from there... the words need to be taught and used and learned then adding more words... right now I feel like a lot of instructions and words are thrown in and maybe the engine is incomplete. Find a way to improve the engine from what we have. To gradually increase the vocabulary while the player has fun and can at least understand what's going on.... don't change it all, I think we have a genius very good foundation but it needs to be tailored more for very beginners... specifically the first few games so they can begin to recognize, and understand words". Keep the foundation (stations, spaced repetition, picture first), tune the start:
**The owner again, 26 Dec, evening ("very, very important to me, and to the game"):** "make sure that at the beginning of each game, level or path if new words are introduced that the words are presented before the game... with the proper picture or English translation or whatever method...... this needs to be standardized. Also include at the beginning some words that will be instructed like agáchate, o salta, a la derecha... etc. Those instructions need to be "taught" first, well before apple or something, so they can understand the instructions... so beginners who do not speak or understand or haven't heard Spanish can be introduced to the language and the game and can follow along ... Whenever you are done fixing the engine on this issue, run an audit on it and see how it can be improved. And then make sure it's working correctly in all the games, paths etc... so by the time they get a sword, they know what "espada" is ... be very thorough on how to introduce at least the first 500 words... those words should be very basic, and also teach a player the basics of the game. So he can understand and follow the instructions and know what to do". From this, four rules that hold everywhere:
- **R1. No word is asked, and no command is given, that was not presented before** (picture or movement + sound + English on touch), in the same way before every game, every level and every path. One shared piece of code, no exceptions.
- **R2. The words that play the game come first:** move, jump, duck, touch, right, left, up, down, look, listen, take, open, good, no; taught by DOING them, before manzana.
- **R3. A thing is named when it is given:** he knows espada, escudo, yelmo, moneda, puerta, llave before or while he gets them.
- **R4. The first 500 words are a hand-made list** (basic words + the words of the game), in the order in which the game needs them; written down and checked one by one.

1. [x] **Measure first**, nothing guessed: a pretend beginner (0 words) plays stops 1 to 6; for every minute: which new words, how often each one is met before it is asked, how many Spanish lines he hears that he cannot know, how many words are asked without having been taught. The table goes here. **Measured so far (26 Dec):** every stop has the same 129 words, also the first one (casa next to santuario, pantano, murciélago, venda, joyas). Road 1, 201 seconds: 24 different words and 46 Spanish instructions a beginner cannot know ("Gira para desviar la roca", "Escapa por los techos hasta el pozo"), plus loose labels (alto, techo, pluma, hierro, punto, duro). Roads 2 and 3 the same. The memory part of the engine is sound (new words stop when 14 are still being learned). Tool: `FRESH=1 HEAR=<file> scripts/inspect/paths.cjs`. **After (26 Dec):** a machine beginner walks the whole journey (`bun scripts/inspect/taught.ts`): 123 games, 1,676 questions, words asked before they were shown: **0**, wrong answers he had never seen: **0**. He has met 25 words after stop 1, 45, 60, 82, 102 after stop 5 and 512 at the end if he plays only once everywhere (the album, the review and playing again give the rest). Before: every stop had the same 129 words and road 1 alone threw 24 words and 46 orders at him.
2. [x] **Easy is not the same as common.** Every word gets an ease score: can a picture say it, is it short, is it like English (animal, león, banana), does a child know the thing, how common it is. The order inside and between the stops follows it. Abstract words (negocio, relación, compañía) come only late, never in the first stops. The labels A0 to C2 are held against the official level lists for Spanish (Plan Curricular, DELE) and corrected, or shown only as our own stage. Built: `scripts/vocab/build5000/order.py` with the two hand-made lists `basics.txt` and `first500.txt`; the stops now grow from 34 new words to 80 and more. **The badge is honest now (26 Dec):** it counts the words he has really learned (A0 from 0, A1 from 300, A2 from 1,500, B1 from 2,500, B2 from 3,250; `cefrNow` in `store.ts`) and never claims C1 or C2, which 5,000 words cannot give; no card shows a band that differs from the badge.
3. [~] **Taught, used, learned, then more:** a new word is first shown (picture + sound), then found among few, then many, then used in a road, then in a sentence; new ones join only when the ones in play sit. Few at a time in the first games (3, then 4, then 5). Built: `srs.ts` (few at a time; wrong answers only from words he has met), sentences only when all their words are known (`readyPhrases`).
4. [~] **The first games explain themselves without Spanish:** picture, hand and movement show what to do; few lines, always the same short ones (¡Mira! ¡Toca! ¡Muy bien!), taught like words; story lines in the first stops use only words already met plus their picture. Built: every game shows its two to four "how it is played" words with their picture before it starts (`HOW` in `lesson.ts`); on roads 1 to 3 a hand points at the button that is needed. **The "?" of every game (26 Dec, late):** it was missing in four games (Simón, Carriles, Invasores, Zona) and sideways its "back" button fell off the screen; now one page for all 55 (`src/quest/Help.tsx`): the game's pictures light up one by one with their word, a touch says a word again, then the whole sentence with its English, hare / turtle / snail for the speed, one big ▶. The game stands still meanwhile (`engine.ts`). Checked by machine in all 55 games, both ways: button there, nothing cut, nothing on top of something else, stands still, goes on.
5. [~] **The presentation before every game, level and path** (R1): one standard card, the same everywhere: big picture (or our hero doing the movement), the word said, he touches it, done; at most 3 or 4 new ones, and the ones he knows are not shown again. In front of a path also its commands and its things. Built, one shared card for all: `lesson.ts` (what is new) + `Meet.tsx` (shown big, said, touched, found once among others) before every game, every level and every road; `gloss.ts` + `Strip.tsx` cut every spoken line into pieces with picture and English; `Told.tsx` does the same for what the app says outside the games; every text of the app's own screens has its English (`ui-en.ts`, by itself). The help gets smaller as he learns.
   **Whole instructions too** (owner: "some can have an English version too, like *entra por la casa*, there you can show a picture of a house and then a picture for *entra*, but then also say *entra, go in*"): every instruction of a game or a path stands in pieces, each with its picture, the Spanish word and the English under it. When a word is learned its English goes away first, then its picture: the help gets smaller as he gets better.
6. [~] **The command words** (R2) and **the things of the game** (R3) are real words of the engine: they have a stop, a picture, a recording, they are repeated like all others, and the engine knows which ones he can already understand. Built: all orders are real words of the first seven stops; a piece of armor is named before it is put on, and in the armory when he touches it.
7. [x] **The first 500** (R4): the list stands in `docs/FIRST-500.md`, stop by stop, with the reason for each stop's words. Written by a machine from the engine's own data, so it cannot be wrong: `bun scripts/vocab/first500md.ts`. 505 words at stops 1 to 12, 493 with a picture; 12 (soy, está, por qué...) stand with their English because no picture says them honestly.
8. [~] **A machine watches the rules:** `scripts/inspect/taught.cjs` plays all 55 games, all levels and all 40 paths as a beginner and reports every word asked and every command spoken that was not presented before. Must be 0. `roadbar.cjs`, 26 Dec: all 40 roads, both ways, 7,816 lines, **0 faults**; `bare.cjs` 0 both ways; `screens.cjs` (32 screens, now also refuses the same English twice) 0 both ways. **Four machines now:** `taught.ts` (the journey), `taught.cjs` (all 55 games in the real app; level 1 upright and sideways: 0 faults), `bare.cjs` (23 app screens: no Spanish without English; upright 0, sideways to run again), `roadbar.cjs` (every line of all 40 roads in the word bar: too small, cut off, English twice, picture on a word). All four run again on the last build.
9. [~] The same pretend beginner plays again: before and after side by side. Then **the audit the owner asked for**: what can still be better, done, checked again; then the owner plays stops 1 to 3. **The audit (26 Dec), found and fixed so far:** the title had no English; the results came without help; ~170 app texts were only Spanish; 335 spoken lines had a hole in their meaning (108 left: names, Bible verses, exam labels); letters in the word bar shrank to 8 points sideways; a new word's big picture lay on its own text; "tira de la palanca" was explained as "pull of the lever"; signs on roads 1 and 2 slid behind the word bar; "Escucha" had its English twice. **Third audit (26 Dec, late), every small picture looked at by eye:** 424 emoji paintings and the 1,217 picture-and-word pieces of all instructions. Found and fixed: a plane where a target should be (every "throw" button and the Misiones button); *¡Lanza!* (throw) showed and taught a spear, *el arco* (arch) a bow, *la nota* (music) a school paper, *la concha* a sweet bread, *la cerca* (fence) "near", *al blanco* (target) white paint, *el paciente* a man fishing, *botón* a shirt button, *tu cola* (the snake's tail) a queue of people, a credit card in the Interpreter's house. An order now always means what the voice means (`orderWord` in `gloss.ts`), and 39 things and orders that are not among the 5,000 words have a picture of their own (`scripts/pics/orders.txt`: rebota, pasa, aterriza, el resorte, la placa...). The roads now teach 102 orders before they are needed (32 before), at most two at a time, never two with the same picture.

**THE BOOK CHECK** (step 5h, owner 26 Dec; after 5g and before 5f, because it can change things that 5f must check). His words: "check the book's pilgrims progress and Christiana by John Bunyan only. The originals. To see what we are lacking or need to change to keep it more true to the storyline ... So the kids not only learned the Spanish, but also the story line". The source is the original text of both parts, nothing retold:
1. [x] Both parts read from beginning to end; a table in `docs/BOOK-CHECK.md`: what happens in the book, in order, with place, people and things | where it is in our game (stop, road, game, story card) | right, missing, wrong or in the wrong order | what we do about it. **Done 26 Dec, place by place:** `docs/BOOK-CHECK.md` (every place, person and thing looked up in the text, with its line).
2. [x] The 41 places stand in the order of the book and have their right names; every road shows what happens on that stretch. **Result:** 39 of 41 stand in the order of the book, two pairs are turned round and stay so (reason in the file). One wrong name: stop 18 is Giant **Grim**, not Maul (map, roads, voice).
3. [~] The people say and do what they do in the book (Evangelist, Obstinate, Pliable, Help, Worldly Wiseman, Good-will, Interpreter, the three Shining Ones, Watchful, Discretion, Prudence, Piety, Charity, Apollyon, Faithful, Talkative, Hopeful, By-ends, Giant Despair, the Shepherds, Ignorance; second part: Christiana, Mercy, the four boys, Great-heart, Honest, Ready-to-halt, Feeble-mind, Despondency and Much-afraid, Valiant-for-truth, Stand-fast, Madam Bubble). **Built 26 Dec:** nine stops had the wrong person beside them on the map (Pliable at the Flatterer, Charity in Beulah ...); each has the right one now. Those who are not in the game yet are listed for the story videos.
4. [~] The girl's journey is Christiana's where the second part tells it differently. **26 Dec:** six places are hers (11, 12, 18, 24, 27, 38). Open, for the story videos: in the book she has no burden.
5. [~] The story is told in few easy words with pictures, every word spoken; no long texts. **Done (26 Dec, late), recordings on their way:** 3,610 story and road lines measured (middle 3 words); the 40 opening lines of the roads (13 to 19 words) and 35 other long ones are now one or two sentences of at most 8 words (`coach.ts` `chapters`, `coach-lines.ts` `coachShort`). The opening card of every road shows the road's own painting, the hero standing large in the armor he wears, two things or people of the story and the sentence as picture + word + English (`director.ts` `place`). All 40 looked at upright and sideways, also the won and the secret-room card, the girl and full armor.
6. [x] The owner's own additions stay and are marked as such: armor that gets better in eight steps, coins, power-ups, arcade games. Listed in `docs/BOOK-CHECK.md`.

**THE COMPLETE CHECK** (step 5f; starts when 5b, 5e and 5g are done; run on the very build that goes to the phone). A line is ticked only with "all of all", never from a sample:
1. [ ] 550 of 550 levels **played to the end** (won), upright and sideways: no crash, no stop, no level that cannot be won.
2. [ ] 550 of 550 levels **photographed upright and sideways** and looked at by eye: no old drawing, no flat shape, no phone emoji, nothing cut off, nothing covering the hero or the word.
3. [ ] 550 of 550 levels: the hero turns the way he goes, stands when he stands, wears his armor; boy and girl.
4. [ ] 550 of 550 levels: a wrong answer costs something; no level can be won without the Spanish.
5. [ ] 550 of 550 levels with words that have **no picture**: no empty plate, nothing unreadable; and all 55 games, all roads and the app's screens opened once in Safari's engine.
5b. [ ] 40 of 40 roads **played whole**, upright and sideways, won, 0 sudden jumps; thumb test 40 of 40 both ways; all six rooms of every chapter photographed and looked at.
6. [ ] Every line that can be written can be heard: strict voice check, and every clip is really in the phone link.
7. [ ] Every picture is in the phone link; no word picture missing, none on the wrong word.
8. [ ] The app's own screens (map, villages, shop, album, missions, exam, settings), both ways, boy and girl, new player and full player.

**THE COMPLETE OVERHAUL** (owner, 25 Dec: "updated NPCs, updated avatars, updated aircraft, updated monsters and Goliath too... a complete overhaul in all 550 levels and 40 paths"). Nothing drawn by code may be left: people, animals, monsters, bosses, vehicles, things, ground, sky. How it is worked through, so that nothing slips:
1. **The shared cast first**, because one painting shows up in many places at once: the 29 villagers of the map (Evangelista, Obstinado, Flexible, Esperanza, Servicial, un Resplandeciente, Hipocresia, Ignorancia, Caridad, Ayuda, Buena Voluntad, Sr. Mundano, el Interprete, Paciencia, Pasion, Temeroso, Descuidado, Discrecion, Prudencia, Piedad, Apolion, Pastor Valiente, Mercader, Pregonero, Fiel, Gigante Desesperacion, Pastor Conocimiento, Pastor Vigilante, Pastor Sincero), the people of the villages, the visitors, and the everyday figures of the roads (woman, man, grandmother, child, guard, king, shepherd).
2. **Then road by road and game by game**, with the lists below. A line is ticked only when all its levels were photographed both ways and nothing drawn by code is left in the photos.
3. Every painting is looked at at phone size before it goes in; the hero, the words and the danger must stay easier to see than the scenery.

**List for 5d, the 55 games** (made on 25 Dec from photos of 4 levels of each game; "Old" = still drawn by code). [ ] = to do, [x] = done in all 10 levels: photographed at every level, upright and sideways (1,100 photos), and looked at by eye on 25 Dec.

| # | Game | Old, to be painted | Done |
|---|---|---|---|
| 1 | ladrillos | castle, towers, brick wall, road, hills, paddle, ball, the giant at the end | [x] |
| 2 | calle | frog, 4 cars, logs, turtles, river, road, banks | [x] |
| 3 | serpiente | snake, apple, stones, ground, gates | [x] |
| 4 | empuja | crates, floor, walls, gate, targets (hero done) | [x] |
| 5 | laberinto | **the little figure with the green cap = old avatar**, eye monsters, walls, locks, key | [x] |
| 6 | parejas | table, card backs | [x] |
| 7 | conecta | board, city | [x] |
| 8 | deletrea | letter tiles, ropes, scale, crocodile water (hero done) | [x] |
| 9 | bandejas | the customers, stall, trays | [x] |
| 10 | simon | **the ogre**, drums, stage, mountains | [x] |
| 11 | frases | train, wagons, bridge, desert | [x] |
| 12 | piedras | stones, thorns, coin, swamp | [x] |
| 13 | escalada | platforms, mountains, sky | [x] |
| 14 | carriles | glider, road, gates, torches (hero done) | [x] |
| 15 | invasores | robots, ship, shields, space | [x] |
| 16 | honda | **Goliath**, his shield, the valley, stones (hero done) | [x] |
| 17 | aventura | all worlds: ground, enemies, bosses, castle, chests | [x] |
| 18 | comecocos | the eater, germs, maze | [x] |
| 19 | vuelo | bird, pillars, sky | [x] |
| 20 | ahorcado | crocodile, balloons, basket, cliffs (the child: painted since 25 Dec) | [x] |
| 21 | carrera | cars, road | [x] |
| 22 | escuadron | ship, moth aliens, space, boss | [x] |
| 23 | meteoros | ship, rocks | [x] |
| 24 | neon | light bikes, grid | [x] |
| 25 | bloques | blocks, crane, city | [x] |
| 26 | columnas | gems, crystals | [x] |
| 27 | pildoras | capsules, germs, bottle | [x] |
| 28 | gemas | gems, tower | [x] |
| 29 | burbujas | bubbles, launcher, sea | [x] |
| 30 | barriles | robot boss, barrels, ladders, beams, the prisoner | [x] |
| 31 | tuberias | turtles, pipes, brick | [x] |
| 32 | comando | soldiers robots, cage, bases, tank | [x] |
| 33 | aviones | **aircraft**, warships, islands, sea | [x] |
| 34 | rayo | ship, cannons, fortress | [x] |
| 35 | campanas | bee ship, clouds, bells, towers | [x] |
| 36 | modulo | ship, module, station | [x] |
| 37 | capsulas | ship, cave, enemies | [x] |
| 38 | defensor | ship, landers, mountains | [x] |
| 39 | tunel | claw ship, web, spiders | [x] |
| 40 | ciempies | centipede, mushrooms, spider, garden | [x] |
| 41 | justa | flying mounts, enemy riders, lava | [x] |
| 42 | piramide | cubes, snake, ball | [x] |
| 43 | excava | cats with masks, earth, tunnels, stones | [x] |
| 44 | hamburguesa | burger parts, kitchen, tomato and egg monsters | [x] |
| 45 | pompas | pink monsters, platforms, bubbles | [x] |
| 46 | arcoiris | crab monsters, islands, rainbow, sea | [x] |
| 47 | nieve | snow monsters, ice, mountains, boss | [x] |
| 48 | selva | robots, jungle, cannons, boss | [x] |
| 49 | zona | **ships**, ground targets, river, boss | [x] |
| 50 | misiles | cities, launcher, missiles | [x] |
| 51 | bombas | bombs, crates, walls, monsters | [x] |
| 52 | buscaminas | tiles, mines | [x] |
| 53 | adivina | **the jailer**, dungeon, lock machine | [x] |
| 54 | crucigrama | cliffs, bridge, lava, letter wheel | [x] |
| 55 | flipper | **the dragon**, table, flippers | [x] |

**List for 5c, the 40 roads:** written by the machine (`THINGS=1` in `paths.cjs` names everything a road draws): `docs/ROADS-ART-LIST.md`.

**The old avatar, found and removed for good** (25 Dec, owner: "some games still had the old style avatar"). Three causes: (1) five games drew a little person of their own (honda, empuja, ahorcado, carriles; laberinto was the last, done in 5d); (2) on a slow phone the old figure stepped in after 4 to 5 seconds of loading, and on a road he then stayed to the end: now nobody but the painted hero can appear, in another pose if need be, and his other views are fetched ahead; (3) a pose that does not exist fell back to the old figure without a word: now it is reported. `avatars.cjs` fails for a game without the painted hero unless it is on its list of games with no person in them.

**The hero in the small games** (25 Dec, owner: "What's this? Looks ugly"): 18 of the 55 games still drew a flat stand-in (`runner()` in `games/field.ts`), although step 2 said "everywhere". Now `runner()` is the painted hero in the player's own clothes and armor, he stands, runs, jumps, falls and climbs by himself, with a soft light edge on dark floors; whoever is rescued is the other child (`friend`).

**Step 5b, word pictures** (25 Dec; owner: "two words that the picture doesn't really explain. I'm bilingual and I couldn't understand"):
- **Audit, all 5,000 words looked at one by one:** 3,933 had a picture (2,925 ARASAAC pictograms, 1,008 emoji), 1,067 had none. Clear: 2,326. Not clear: 1,607 (440 emoji that need a real drawing, 237 emoji on words no picture can say, 930 pictograms: coded red balls, wrong sense, or the same drawing as another word). 339 groups of pictograms look the same (814 words). Of the first 500 words, 306 were not clear. The older audit (§9h) only looked for wrong pictograms, not for unclear ones, emoji or look-alikes.
- **Done in the engine (all 55 games and 40 roads):** `src/quest/clash.ts` decides which two words can never be answers to the same question (same meaning, same or look-alike drawing, whole and part such as fruta / manzana). An unclear picture is not shown (`data/pics-unclear.txt`, `pic_deny.txt`): the word is asked with its meaning until a new drawing arrives, and the drawing lifts it by itself. Up to stop 2 the games ask only words with a clear picture (`PICTURES_ONLY` in `store.ts`; the others are played on the road and join when drawn); after that, new words come three with a picture for every one without. 130 unclear pictures of the first 500 words were replaced by a clearer free pictogram for the time being.
- **The style** (owner's example, 25 Dec: "apple, teddy bear and house are sooo much nicer"): bold dark outline, smooth shading and highlights, rich colour, no box. ALL word pictures end in this style, also the clear ones, because emoji look different on every phone. The "teddy bear" was drawn as a puppy: every drawing is checked for its meaning, not only for its beauty.
- **The style, final word** (owner, 25 Dec, with his own prompt and sheet, `src-art/word-pics/sheet-1.jpg`): modern 3D game icons, Pixar / Nintendo Switch quality, bright rim light, the same boy (blue T-shirt) and girl (yellow T-shirt, braid) every time. The prompt lives in `scripts/pics/prompt.py`. Learned from sheet 1 (9 of 12 good): people complete from hair to shoes, no smoke or glass, close-ups instead of whole rooms, six pictures a sheet, a faulty one is drawn again. Our paintings have sheets of their own (192 px: sharp on a phone) and fill their disc.
- **How:** `scripts/pics/scenes.txt` (one line per word: what the picture shows) → `paint.py` or, at half price, `paint_batch.py send/get` → `cut_sheet.py` (names every picture that is cut off, missing or tinted; never installs a faulty one) → `install.sh <folder>` → `build_atlas.py`, `lookalikes.py`. Gemini is connected (owner, 25 Dec): the key sits in the environment's Network secrets, never in chat or repo. Model `gemini-nano-banana-2.1`, 12 pictures a sheet at 2K = about 6 cents, 3 cents in a batch. Sheets starting with g are painted on green (for pink and purple things), with t they may show the numbers or signs named. Every cent is in `src-art/word-pics/ledger.jsonl`; the scripts stop at 18 dollars.
- **Two proofs for every picture** (owner, 25 Dec: "someone who does not speak a language should be able to look at the picture and understand"): `proof.py` = sheets cut from the game's own files with the word under each picture (right picture at the right word); `blind.py` = the picture alone, at button size, without its word: what does it mean? FAIL = redesigned, LOOK = judged by eye. First run: 411 words, 10 wrong, 38 to look at; all of them got a new idea, not only a new painting.
- **Who does it:** "I" = the boy; "you" = a big hand from outside the picture points at the child; "he / she" = another child points at her; "we" = both together; "they" = three children. A quality is shown against its opposite, the opposite pale.
- **Order:** first 500 words, then 1,000, then stop by stop, always ahead of the group of roads being opened.
- **Not fit for a family game, to be taken out or redrawn mildly:** fusilar, fusilamiento, anticonceptivo, sida, autopsia, matadero, ametralladora, braga, embrión, expirar, abismo (its pictogram shows a person stepping off a cliff).
- **Licence:** ARASAAC pictograms are for non-commercial use only (CC BY-NC-SA). The game is free, so this holds; if it ever earns money they must all be replaced. Our own drawings solve it.

**Where 5b stands** (26 Dec): **every word picture in the game is our own painting: 3,012 of the 5,000 words. No old thin drawing, no phone emoji is left.** Every one was looked at on its sheet and again on a card cut from the game's own files, at its word. Look-alikes are kept apart by the machine, 0 pictures sit on two words, 0 unclear.
Next, in this order:
- [x] The **1,988 words without any picture** (they are asked with their meaning), stop by stop from stop 2 (18 there, 28 in stop 3, 21 in stop 4). Many are grammar words that no picture can say (de, también, porque): those keep the meaning. First sort them: "a picture can say it" / "cannot". **26 Dec, counted in the running game: 1,171 of the 5,000 words are asked with their meaning.** A second look found 47 more that a picture can say (guards, seasons of the day, feelings); the rest are real grammar and idea words. **26 Dec, late: 1,059 left, all read again** (soy, muy, porque, aunque, razón, situación ...): no picture says them honestly, they keep their English meaning, which is always written on the plate (checked in all 55 games).
- [~] **183 new words.** Found 26 Dec: 183 words stood in the list twice (once from the old list, once from the new one), so the game really has **4,817 different words**, not 5,000. They are joined now, nothing is taught twice. To do: 183 new words, Mexican, that a picture can say, with painting, recording and sentence, so that it is 5,000 again. **26 Dec:** chosen (`scripts/vocab/build5000/more183.txt`: palomitas, pingüino, patineta, balero, comal, combi, cempasúchil, tlacuache ...), each with sentence and meaning, spread over stops 8 to 41: the game has **5,000 different words** again; the paintings are ordered (0.59 dollars), the recordings are waiting in line. Four more words of Mexico: bandeja → charola, ciervo → venado, escorpión → alacrán, hoguera → fogata.
- [ ] **Money:** 26.94 dollars are spent, nothing on order (26 Dec) (every call is in `src-art/word-pics/ledger.jsonl`). The owner raised his limit to **30 dollars a month** (26 Dec: "ok raised it to 30 and and bought more so youre good"); both scripts stop at 29.70. It goes first to the map, the market and the armory (5g), then to repairs the complete check (5f) finds. A new month starts on 1 January.
- [x] The credit line in the settings: ARASAAC is gone (every word picture in the game is ours, checked in the atlas: 3,921 of 3,921); the sound makers stand there instead.

**Rules for word pictures, learned on the way** (all in `scripts/pics/`):
- **A number word shows its number** (owner, 26 Dec: "add the number 1,000 to mil"): ciento, mil, millón, primero, segundo, octavo, decena, docena, siglo... and Gemini cannot count: runners, floors and coins are counted by us (`mend.py` rebuilds a wrong one by code).
- **Mexican first:** tostada is the crispy tortilla, barbacoa the pit meat in a taco, chapa the door lock; hongo, not seta; techo, not tejado; pizarrón, gis, rehilete, pozole. The list is `scripts/vocab/build5000/mexico.txt`.
- No English inside a picture (`unword.py`), no scraps of the neighbour, no purple tint in glass, the left-handed one writes with the left (`mend.py`; `mended.json` makes sure a repair is done once).
- A lone word that the voice check keeps refusing gets its article (el gis, el pozole, el rehilete), like 266 other words.

**How a complete overhaul is proved** (25 Dec, owner: "every level, every game, and every path"): `album.sh` photographs all 55 games x 10 levels upright and sideways (1,100 photos) into 20 contact sheets, and names every word or sign that is cut off; `scripts/inspect/stretch.cjs` compares every picture drawn with its original (0 of 550 levels stretched); `paths.cjs` drives the 40 roads whole. Looked at by eye, then ticked below.

**How the paintings get into the game** (25 Dec, one way for everything):
- **Order, cut, look, install:** lists of what to paint = `scripts/art/cast.txt` (people, monsters), `things.txt` (things `obj*`, lands `bg-*`, grounds `ter-*`), `scripts/pics/scenes.txt` (words). `paint_batch.py send / get` (3.5 cents a sheet of 12), `scripts/art/cut.py <sheet.png> <sheet> --install`. A sheet name is used ONCE: a second sheet under an old name paints the old list again. Spend is written by itself in `src-art/word-pics/ledger.jsonl`; both scripts stop at 19.70 dollars.
- **The paid originals are kept:** `src-art/word-pics/` (word sheets) and `src-art/sheets/` (people, things, words from sheet b01 on; up to 1600 px).
- **The 55 games** draw through `src/quest/art.ts` (a painting by name), `cast.ts` (people), `games/paint.ts` (ground, bricks, bars), `emo.ts` (our paintings instead of the phone's emoji, in games and menus).
- **The 40 roads** draw through one painter, `src/quest/roadart.ts`, handed to the roads as `cfg.art` (interface `Painter` in the roads' `art.ts`): land (`bg/r00`-`r39`), ground, ledges, walls, water, ladders, roadside things (`EDGE`), light and haze per road, and every thing by name (`scripts/art/roads.txt` → `roads.py` → `data/roads.json`). A road that has no line in the tables still gets the plain ones. The old 3D library and the old hero sheets are out of the app's road file: 1.1 MB instead of 3.5.
- `warmRoad()` fetches a road's pictures before it opens (at most 6 seconds), so nothing old flashes up first.

**Rules found on 26 Dec:** the hero is never squashed by code: ducking, sliding and spinning have their own drawings (`robe()` in the roads' `costume.ts`); he is at least 62 px tall upright and 66 sideways (`paths.cjs` with `FIT=1` measures all 40 roads). Pop-up questions of the browser (`confirm`) are forbidden, some viewers block them: ask inside the page, spoken. A test starts only when the start gate is open (`__quest.ready()`).

**Small things found on the way, not to be forgotten:** about 200 recordings with a borderline Spain-style c/z, to be sampled with the owner; broken draft meanings among the 1,177 ("rebajar: to down", "calamar: to squid", "chofer: to driver"); doubled entries (pez / el pescado, mano / la mano, médico / el médico, cena / la cena); place names taught as words (málaga, murcia, alicante, nicaragua, jamaica, malta, escocia); a checkpoint halfway each road, so a phone call does not cost the whole road.

**Helmet fit rule (owner, 24 Dec):** "not too big, not too small". Every helmet is measured by its shell (without wings, crest and halo) and scaled to the head, the same size for all 8 tiers. No hair, ear or cheek may show outside the shell: open helmets (1-3) show the face and always an eye, closed ones (4-8) show nothing of the head but the neck. `scripts/hero-art/fitcheck.py` measures all 448 pictures (8 helmets x 56 poses); `allhats.py` and `full.py` make the sheets to look at. New art (the girl, chest side and back, boots) goes through the same check.

**Later (not now):** rival races, profiles/sync between devices, handheld version, example sentences and band exams, new games.

**THE FAIR ROADS (step 5j; owner, 26 Dec: "we need to send another worker the 40 paths" and "maybe I can just have you orchestrating").** Of the 591 choices on the roads nearly all from road 10 on have a right thing that has nothing to do with the word (road 20, *vende*: a magnet, from "La tienda vende imanes", said nowhere). Our road test replays a recorded solution, so it never saw it. All of them: `docs/ROAD-CHOICES.md` on `path-link`.
**THE RULE: at every choice the right thing shows the picture of the asked word itself**, beside the picture of another word; never two questions at once (word and button); never knocked back without knowing why.
The whole job: `docs/CODEX-PATHS.md` on `codex-paths-app`; the text the owner pastes: `docs/PATHS-START.txt`. The worker pushes only to `codex-paths` (the roads, from `path-doors` `47e8785d`) and `codex-paths-app` (the app, from `path-link` `7a41a076`). **Until it is finished Claude does not touch** `road-game/`, `src/quest/paths/`, `src/quest/roadart.ts`, `scripts/art/roads.txt`, `scripts/inspect/paths.cjs` and `roadbar.cjs`.
- [x] job written, tried out in a fresh copy (build, photos, tests run)
- [ ] the owner has started the worker
- [ ] round 1: word cards and soft stops on all 40 roads, `road-fair.cjs` 0
- [ ] round 2: roads 1 to 40, one by one
- [ ] round 3: played like a person · round 4: the ten weakest again
- [ ] Claude: looked at all 40 himself, merged into `path-doors` and `path-link`, recorded the "Lines wanted", painted the "Pictures wanted", new phone link

**WHERE EVERYTHING STANDS (26 Dec, 14:30 UTC), for whoever goes on.** The owner's plan until Monday: other workers do the work, Claude only checks and merges. 1. Games: `codex-night`, round 1 55/55, round 2 21/55; merged into `path-link` `c7b4a579`. 2. Roads: see above. 3. Recordings: 310 new ones are in; about 95 words and 303 better example sentences are being recorded on the machine and save themselves on `path-link` when they are finished ("Recordings finished by themselves"); then run `python3 scripts/vocab/build5000/sentences_fix.py`, `python3 scripts/link/gloss.py`, `python3 scripts/voice-check.py --strict`. If that commit is missing, the lists are made again with those scripts. 4. Then: phone link, the owner's pictures (5g), the complete check (5f).

**NIGHT JOB FOR CODEX (owner, 26 Dec: "I want to leave it working for hours … all 55").** Branch `codex-night`, the whole job is `docs/CODEX-NIGHT.md` there. Codex owns the 55 game files + `games/soundkits.ts`: round 1 own sounds and a clean field in all 55, round 2 ten really different levels and the feel, round 3 all 550 levels played like a person, round 4 the weakest games again, then the final check and the book check (`docs/BOOK-CHECK.md`). **Until it is merged Claude does not edit those game files** (only words, voice, teaching engine, roads, app, shared code). Then: read `docs/NIGHT-GAMES.md`, look at all 55 `ten.cjs` pictures both ways, merge into `path-link`, do its "For Claude" and "Pictures wanted" lists.
- [x] **What Codex found in the shared code, fixed for all 55 games (26 Dec), before his work comes in:** the first hit of a game was silent (its sounds were asked for before they had arrived: they wait in a line now); pictures already on their quiet way did not count, so a game could open before they were there; on a slow phone the cover now waits as long as pictures keep coming; the little example at the start (Zona, Invasores ...) has faded before anything moves, so it never lies on the first answers; the progress to the goal was a white strip half behind the upper edge and is now the coin plate itself, which fills up to the flag.
- [~] **Codex's notes "for the developer who owns that file", one by one** (owner, 26 Dec: "are you going to review all those notes?": yes, every one; the list is "For Claude" in `docs/NIGHT-GAMES.md`). He works on an older copy of the shared code, so he may write a fault down again that is already gone here. At each merge: read the new notes, add them here, mend them in the shared code (= for all 55 games), test, tick. The report of every single game is read to the end too ("what I am still not happy with").
  - [x] 11, 14, 15 the ✓ strip covered by a two-line meaning (Crucigrama, Adivina, Frases, Ahorcado): one word bar for all games. · [x] 12, 13 the example hand over the first answers (Zona, Invasores). · [x] 3, 6, 16 sounds missing the first time (Simón's drum, the finish of Laberinto and Escalada); loudness and side are passed on now. · [x] 9 pictures arriving late on a slow phone. · [x] 8, 10 two faults in the phone tester itself (Frases "LATE", a picture that no longer exists). · [x] 14b names of sounds counted as pictures. · [x] 17 type check outside `src`.
  - [x] 4 "carro" asked while "barato" (its picture: a red car for one coin) stood beside it: the two never come together any more (`clash.ts`).
  - [ ] 1, 2, 5 three single runs on a busy computer in which a word was not seen to be spoken (bastar in Columnas 10; olla, cesta, libro, pantano in Escalada 4; adiós in Empuja 2). Play these levels again on the last build in Safari's engine and follow each clip from call to end.
  - [ ] 7 Safari's warning "ResizeObserver loop" around the result page (Ahorcado): find which box it is, mend it.
  - [ ] Pictures wanted: a steaming cup of black coffee on a saucer (Hamburguesa, "El café").
  - [ ] Found while reading note 4: "carro" (in Mexico = car) shows a hay cart. It needs a car of its own, in another color than "coche".
- [~] Codex's work read, looked at, merged
  - His first eight games with ten really different levels (Conecta, Parejas, Bandejas, Aviones, Piedras, Simón, Frases, Ahorcado) are in `path-link` and looked at: very good. To do by Claude when he has let go of the files: Simón sideways, the four drums in one row and bigger; Ahorcado sideways, the balloon with the hero bigger and the letters of the word not flat; Frases sideways, wagons less stretched; Escalada sideways, the hero bigger; Columnas, bigger gems both ways (upright about 20 points, sideways 14: the board may take the room of the two side panels).
- [x] **The word bar of all 55 games (26 Dec, late):** Spanish on top and biggest, its English under it, never cut. All 5,183 words and sentences were put through it upright and sideways (`scripts/inspect/bar.cjs`): 0 cut, 0 covering the strip below.
- [x] **Letters on the answer plates are never smaller than 10 points on the phone;** a long word breaks between its syllables ("menos-cabar") instead of shrinking. `games.cjs` refuses anything smaller ("TINY").
- [~] **The note "you won a card"** lay on the hearts sideways: now it stands over the way to the flag, upright and sideways alike.
- Found while preparing it: our inspector `games.cjs` stood still in every game that waits for the first touch; it plays on now (also `stretch.cjs`, `avatars.cjs`), so earlier "0 faults" of those three must be run again in 5f.

## 13. Decisions log (so we don't re-litigate)
- **26 Dec, owner:** "Quit asking permission for routine stuff. You have permission for everything necessary to make sure this game is amazing and improving meeting all my requirements." = build, paint, test, save, push to our own branches and update the phone link without asking. Still his alone: merging to `master`, going over 30 dollars a month, secrets and accounts, releasing to the public.

- 26 Dec (owner): **save often.** The roadmap is updated and the work pushed (`path-link`, `path-doors`, `palabra-rebuild`) after every finished piece, not only at the end: a long talk gets shortened and nothing may be lost. A saved piece that is not checked yet says so in its commit.
- 26 Dec: **phone link, live version `1798247076-7de7`** (all word pictures repainted, the 55 games and the 40 roads in the new art). One page there may hold 512 files and we have about 1,400 pictures, so the link carries them in bundles: `scripts/link/` on `path-link` (`build.sh`, `packs.py`, `link.html`, README). The real app keeps one file per picture.
- 25 Dec, evening: word pictures travel in small sheets in teaching order; no game starts before its pictures; English words inside a painting (REPORT, NEWS, FLOUR) are a fault like a wrong picture. A line in `scenes.txt` is never deleted or commented out after its sheet was painted (the grid would shift and pictures land on wrong words): an unwanted one gets `-` as its word.
- 24 Dec: the girl gets her own art, not a recoloured boy. Armor needs its own side and back drawings; bending the front view is not good enough.
- 25 Dec (owner's playtest): "gira" must sound like "hira"; a spin must look 3D with wind around it; fewer words and more pictures in the games; the hero must be bigger on the roads; words must never cover him. All five are rules now, not one-time fixes.
- 25 Dec: those drawings are in the game (one set for boy and girl). New armor art = the same poses as `src-art/hero-armor/`, first checked for missing arms.
- 25 Dec: the owner said to go on with the roadmap after the five fixes, so step 5 runs while step 4 waits for their verdict. Red = a heart is lost, nothing else. He sits in carts, he does not stand on them. Subtitles are one line.
- Armor = play help only; exams unaffected. Pictures-first, sound-first teaching. One route, 41 stations, even word split. Adult-friendly new games. Voice = F5 clone of Alex, strict verification, standard for all future text. Road = separate arcade game by another LLM, integrated via an adapter. 5,000 words ≈ 2–3 years at ~30 min/day (honest). New games use original names/art. Never merge to `master` without approval.

## 15. Inherited from the CTO handoff and the owner's early requests (recovered from the full transcript)

**History.** Palabra was started with an outside "CTO" tool (cto.new) that "kept running in circles / too buggy"; the owner then said: *"CTO is no longer involved. You are now in charge."* **Eldoria (the old Phaser world) and the CTO's old plans and sourcing are retired and irrelevant — the owner confirmed on 2026-12-15 that the game has been completely redesigned.** The new `/quest` Canvas engine is the only game. (Old code still sits on old branches and in `public/eldoria`; ignore it, and it can be deleted when convenient.)

**The owner's own description of the game:** a little game based on *The Pilgrim's Progress* that teaches Spanish *natively, instead of by lessons*. "Each NPC is a different type of game", all connected by one shared Spanish level so "when the kid gets bored they can go to another game". Everything on screen must be **both readable AND spoken**. Better than Duolingo/Speak, but "through really fun games", with progress tied to learning. "If a child gets stuck, the same words or phrases keep coming up in different games until he's fluent." Players: **7–8-year-olds up to 12–18 and adults** — the avatar and armor "need a complete overhaul" so adults stay engaged too. Players use any device (the whole family).

**Early requests that shaped the build:** a Mario-style level experience ("where there's levels and it's actually a game but it just teaches Spanish"); at least 20 unique mechanics (now 40); "better graphics, not from the 90s"; **little explorable villages** where kids touch the mud (Pond of Despondency), the castle (Castle of Despair), Vanity Fair — built as 9 villages with 81 touchables; 50–70 mini-games "in an RPG-style game"; open-source games adapted inside the app where useful.

**Outfits (owner directive):** rags → white robe → Armor of God, *visible and genuinely granting benefits*, with 7–10 visible improvement tiers from a basic wooden helmet through iron to full "godly" gold; kids "upgrade or find sandals or complete a mission perfectly to get a better shield"; the improvements must be "very addictive and interesting". The painted art is cel-shaded in the style of Breath of the Wild / Genshin Impact / Dragon Quest (Gemini prompt in `docs/HERO-ART.md`); the owner supplied the 10-stage sheet and per-piece sheets ("don't worry about wings, just a golden glow") and asked how mixed pieces (e.g. upgraded helmet + lesser shield) would work → layered art plan.

**Handoff rules still in force (from the CTO's "owner-ratified pillars"):**
- **Free forever:** no ads, no subscriptions, no pay-to-win. Built on Christian values.
- **Pilgrim hero (2026-11-10/11 directives):** boy/girl by player choice. Four biblical stages: filthy rags → **the Cross (burden falls, white robe, scroll)** → Armor of God (6 pieces, Eph 6:14–17) → **milestone rewards that are story-only, never purchasable:** Ring of Restoration (Lk 15:22), White Stone (Rev 2:17), Crown of Life (Rev 2:10), Bunyan's scroll. **Coins buy game equipment, never salvation or spiritual standing.** The pilgrim **starts UNARMED** (no starting sword; the Sword of the Spirit is earned). *(The milestone items are not built yet.)*
- **Three independent-but-connected progress systems:** Spanish mastery (shared, never resets) · per-game level progression · adventure/story progression.
- **Mission registry:** any NPC/enemy/boss can launch any game by id as an overlay, with a seamless return (122 missions exist in `missions.ts`).
- **CEFR A0→C2, exam-gated:** the old plan had 52 units over 7 bands, a level is *claimed only by passing its exam* (A1 exam = 50 items: hear-choose, hear-act, gap-fill, verse, reading; pass 40 + pattern floors). **Immersion levels 0–3** fade English support as proficiency grows (kept as the "English help" setting). Curriculum text is our own; the standard is CEFR only. Exams A0/A1 exist in the app; exams for the other bands are not built.
- **Scripture:** Reina-Valera **1909** (public domain), every quote verified word-for-word against the open corpus `danielmiranda/rv1909hispano` (ledger `build/SCRIPTURE-rv1909-verified.md` on the old branches). A modernized RV (RV1995/RV1960 rights research) is still the owner's pick. **Scripture must be heard AND read before any verse question.**
- **Verification gates (a game is COMPLETE only when):** genuinely playable; Spanish audio works; **rewards are earned and explained (in Spanish)**; progress saved; a full-loop check passes — "plans, compiles, or isolated tests are never proof".
- **Quality bar:** rounds speak every word; instructions spoken + text *before* play; dialogue speaks every page; labels never block the sprite; a fun pass per game; **a parents' music mute (music only, persisted; voices stay)**; everything learner-facing is in Spanish AND heard; the English gloss is visual only; "readable-but-silent = defect".
- **Merge gate:** nothing merges to the default branch until the owner has played it.

**Open-source games:** the owner still likes the idea of reusing open-source games that have many levels (message of the journey requirements, §17), but the CTO's old repo list is dropped. The new quest games were all written from scratch; any future port must check the licence, ship no third-party assets, and use original art and names.

## 16. The voice journey (so we don't redo it)

The owner played the first build and said the voice "sounds Spaniard and weird" (the first fix was Latin-American `es-419`). Then: *"the voice is still terrible… I use Fish Audio (free) and it sounds good in English — see if it's as good in Spanish, otherwise find free pre-recorded or open-source Spanish… give me 7 options."* Many engines were auditioned (Kokoro, Piper, MeloTTS, Chatterbox, Qwen3-TTS, F5 and others); **Kokoro "em_alex" was the best natural pronunciation**, then the owner asked for 8 more sources to compare; the winner was **"F5 (clone of Alex)"** — its only flaw was a truncated "La cas…" (fixed with a length prior from the Kokoro clip + Whisper verification). Standing orders: *"Make sure F5 is used and tested on everything so far, and make it a standard so future additions automatically use it"*; *"quality over speed"* (so 32 steps and a 7 s reference; do not lower); *"the speech is number 1 priority"*; every first-time word shows **a picture + sound**, "specially first time they encounter it. Make sure this is standard and automatic." Fish Audio is not reachable from this sandbox.

## 17. Journey requirements (owner's list for the 41 stations)

"Since we increased the words I increased the number of gates/checkpoints… you'll have to find a way to make them **repeatable** so all 5,000 words can fit. Learned words need to **constantly keep appearing** so they don't forget them… you'll need **full sentences** to naturally include whatever they learned previously. Keep what you've built and make it better, but for the next games **don't make them so childish** — balloon pop and cannon shooting might be interesting to a four-year-old but not an adult. Pit stops need **multiple levels** in case someone enjoys them: *if someone likes Mario Bros 3 they can use it to learn all 3,000 or 5,000 words, but if they want they can go on to the next part of the journey*. **Divide the words evenly among the stations; make a map so they can return to any part of the journey they enjoyed.** If they fail on words, those words must keep coming until they constantly pass them. It must feel like a game, but the code and the math behind it is what teaches." The 30 new stops (pasted by the owner, Bunyan Parts I and II) are in `data/stations.json`; **all 41 stations on ONE required route = 40 stretches, ≥ 2 min each = 80+ minutes of road play.** Owner answers: all on one route — yes; route order OK — yes; new games adult-friendly from the start — yes. The owner also asked for a ~1,000-word practice list for the road developer (done: `docs/road-game-pack/`) and a prompt so the road game leaves an easily reachable `STRINGS.json` for the voice (in the road brief §6b).

## 14. Docs index

`docs/PLAN-5000.md` (word plan) · `docs/PLAN-STATIONS.md` (route, kits, build order) · `docs/DESIGN-LEARNING-ENGINE.md` · `docs/DESIGN-ROAD-AND-TEACHING.md` · `docs/ROAD-GAME-BRIEF.md` + `docs/road-game-pack/` · `docs/VOICE.md` · `docs/HERO-ART.md` · `docs/LAYERED-ART-PROMPTS.md` · `docs/DEPLOY-CLOUDFLARE.md` · `docs/CURRICULUM.md` · `docs/AUDIT-AND-PLAN.md` · `docs/PLAYTEST.md` · `colab/README.md`.

### 9g. Meaning review (done)
All 1,177 draft English meanings were revised by the builder (owner reviewed the first 50 and delegated the rest). Corrections live in `scripts/vocab/build5000/en/review1-3.txt`; 4 junk non-lemmas (verla, osear, llevada, frutar) were replaced by real words (rendirse→ no: see vocab5000.json; acontecer added). List is 5,000 again, no `draft` flags. Still no native-speaker review and band levels are frequency-based, not CEFR-verified. Full 40-game bot pass on the 5,000-word build: 38/38 listed finished; comecocos is flaky for the bot (lost once).

### 9h. Picture audit (done by the builder; replaced by the audit of 25 Dec, §12 step 5b)
Owner found "pared" showed bricks (an old emoji). All 2,965 pictogram words were reviewed on labelled contact sheets. Wrong or misleading pictures were removed (`scripts/vocab/build5000/pic_deny.txt`, 53 words → no picture rather than a wrong one) and 9 words got hand-picked ARASAAC replacements (`pic_overrides.json`: pared, lago, falda, mesa, cabeza, saco, pantano, celda). Re-run `python3 scripts/vocab/build5000/build_atlas.py` after editing either file. Emoji-pictured words (1,017) were read through; only the clear mismatches were overridden. Not native-reviewed.

## §9j Engine audit (2026-12-15)
Stress harness `scripts/sim-scenarios.ts` (steady/heavy/weak/casual/break/flood, real `plan()`/`review()`). Fixes: practice bucket now covers box 4 (overdue pile gone; recall 85→92–93%); teach card obeys `newPerTen()` pacing and review-only stops; review-only flag reset at non-station entry points; mastery saves debounced (`flushMastery`); counts ignore ids not in the current word list; `GameCtx.level` exposed. Details: `docs/DESIGN-LEARNING-ENGINE.md`.
Open: (1) F5 clip install + `voice-check --strict` + 3 audio-level flags (hashes 9611a38d, a6a3e37b, 74438356) — waits on the owner's Colab link. (2) Games are the owner's other developer's to finish; owner will say when the 55 games / 40 paths are ready. `games-integration` (616f4258) holds B's returned games + engine fixes + shooter prompt (`T.shootWord`/`T.tapWord`); its 55-game bot pass was interrupted at 33/55 (all finishing) — re-run when the owner says go.

## §9k Engagement layer (owner's "File 2", 2026-12-15)
Owner asked for an addictive-but-kid-safe ecosystem engine. Full mapping, decisions and deviations: `docs/DESIGN-ENGAGEMENT.md`. Code: `src/quest/engage/*` (config, state, mastery, rewards, daily, surprise, league, director, bridge, lines) + `src/quest/EngageUI.tsx`; wired at `Session.answer()` (engine.ts), game start/finish and hub (QuestApp). Games are untouched. Tuning numbers: `engage/config.ts` only. Rules: no purchases, no streak loss, no strangers/chat, no notifications, only play earns. Key decisions: scheduler stays Leitner (`srs.ts`) + warm-up; visible mastery is peak-only; miles fill a camp chest, unlocking the road stays learning-gated; league is local ghosts only (family/class need profiles + sync — deferred). Old "días seguidos" streak (loss-based) removed. Open: next Colab batch must include ~110 new UI lines (+ B's ~140).

### §9l — Voice finished (strict check passes)
All 9,496 spoken lines are F5-verified; `python3 scripts/voice-check.py --strict` passes (0 fallback, 0 missing). The last ~70 lines were done by hand on CPU with `f5_clips.py --lone` (lone words are verified by Whisper's likelihood of the word against its ~12 closest-sounding neighbours, because Whisper cannot transcribe a lone word), `--tries`, `--lone-min`, spelling hints (`PRON`, `LONE_VARIANTS`) and `f5_rescore.py` (number formats, "yo sé"≈"José", "Apollón"≈"Apollyon"). The English "house" picture label was removed from the voice corpus (ui-audit skips it). Not done: B's ~140 new narrator lines (next batch); owner should still listen to the hand-fixed words (ficha, harina, pera, la entereza). **Owner can delete the Hugging Face token now.** Roadmap (after merge): profiles + sync + rival races + TrimUI handheld — see docs/BRAINSTORM-PROFILES-SYNC-HANDHELD.md.

### §9m Voice QC correction (supersedes the "strict passes" claim in §9l)
Owner listening QC found real mispronunciations the first check accepted (José→"yo-se", hockey, "rofe", "cuepas"). Fixes: removed the yo-se alias, strict per-word check, `PRON` hints (Xosé, jóquey, en te re za), `ké` respelling, and `f5_clips.py --audit`. 306 borderline clips were sent back; 198 regenerated and installed. **108 remain `fallback` in f5-state.json** (old F5 audio still in place); `voice-check --strict` fails until they are regenerated (`f5_clips.py ... --lone --lone-min 0.5 --tries 6 --seed-base 900`, ~1 h per 100 lines on 4 CPU cores, run in chunks under the 2 h background limit).

### §9n Voice finished again (after QC)
All 306 audited lines regenerated (strict per-word check, PRON/ké hints, lone-word likelihood). The last stubborn long lines were generated sentence-by-sentence or phrase-by-phrase (each piece Whisper-verified) and joined with short pauses; 8 lines were accepted where only Whisper's spelling differed (Ciempiés/"cien pies", Comecocos, "Bum", Joss). `voice-check.py --strict`: 9496 F5-verified, 0 fallback, 0 problems. Fresh QC clips sent to the owner for listening; owner's ear is the final judge. Tooling lesson: run long jobs only as tracked background commands (a detached `&` job dies when the worker is replaced).

### §9o Owner play-test of the 3-game pilot (games-final) and engine changes
Owner feedback: Invasores repeated one word over and over; Simón's purpose was unclear (tune or word?); too much writing, wants pictures at the beginning; touch buttons must sit like a real game (left+right together under the left thumb, up+down or actions together under the right thumb).
Engine: (1) the last 4 targets rest before being asked again; (2) `plan()` leftovers take the longest-unasked word instead of the weakest (60 questions, 129 known words, 30% misses: most-repeated word 12× → 5×; due missed words still come first; all sims pass); (3) on route stops 0–5 pictured words are answered with pictures (80% sound→picture once well known, otherwise always), never English text; (4) the meaning is shown only at a word's first, unscored meeting.

### §9p Voice complete + 28 games rebuilt (2026-12-23)
All 9,191 lines the games can say are recorded in the narrator voice; `voice-check.py --strict` (which now compares with every game line) passes, 9,850 clips. Work is on branch
`voice-final` (games-final + the recordings): **Codex must merge it into `games-final`**. Checker fixes in `f5_clips.py`: big numbers written as digits, and the same word with a capital letter.
Codex has rebuilt 28 of 55 games (see `docs/GAMES-PROGRESS.md` on games-final). My check of those 28: phone 56/56 (levels 1 and 10), real taps 28/28, screenshots viewed. Fun: owner to judge.

### §9q Crash and shot rules (owner play-test, 2026-12-23, branch `play-fixes`)
Owner: "I crashed on purpose and nothing happened", "not sure the bullets do any damage". Cause: most shooters switched crashes and guns off while a word was up, plus hidden shields and long immunity.
Rules for every game from now on:
1. A crash costs a heart, also while a word is up. Exceptions: a short reading grace (about 1–2 s), a brief blink after a hit, the automatic flight to a tapped answer, and an earned shield that visibly takes the blow. In Cápsulas a crash first smashes full armor. Armor bars otherwise stop bullets only.
2. Guns always fire. A shot either damages or visibly bounces off.
3. Protection is always drawn (ring or bars).
4. Ignoring the word has a cost where the scene is live (enemies come back after a few seconds). Games that wait for the first touch stay frozen until then.
Changed: Meteoros, Escuadrón, Aviones, Rayo, Campanas, Módulo, Cápsulas, Defensor, Túnel, Ciempiés, Neón, Comando, Justa, Pompas, Nieve, Selva, Zona, Invasores, Excava, Bombas, Vuelo, Carriles, Pirámide (23).
New checks: `scripts/qa/reckless-check.cjs` (careless or idle player, any game/level) and `ram-check.cjs` (steers into enemies in 10 games).
Results: game-contract 1,565 of 1,567 over 55 games × 10 levels; phone-check 69/69 (23 games, levels 1, 5, 10); tap-check 23/23. The careful bot still loses Barriles level 10 now and then (untouched so far). Not judged: fun, a real iPhone, every level by eye.

**Same day, Codex out of quota:** Builder A now owns the games too (branch `play-fixes`). Codex rebuilt 41; still the older versions: simon, columnas, pildoras, gemas, ahorcado, adivina, crucigrama, deletrea, parejas, bandejas, frases, honda, ladrillos, flipper. Done on them: Spanish text labels replaced by symbols, hidden 2-player switches and the gem-game mode button removed, Honda buttons moved off the towers. Barriles: more time (level 10 was losing on the clock), barrels now hit climbers. Next: real rebuild of the 14, one at a time.

**2026-12-23, all 55 games reviewed (branch `play-fixes`, `b632b90f`):**
- **Root cause of "I can't lose":** `Session.answer` treated every wrong answer on a brand-new word as free, in all games. A new player has only new words. Now one free miss per game, then a heart each. Guard test: `scripts/qa/new-word-check.cjs` (550/550 game levels).
- Rule: running out of time, fuel, shots, pills or travelers costs a heart and refills. It never ends the game at once.
- Honda: no buttons. Pull anywhere, release to shoot, tap in flight for the stone's power.
- Ahorcado, Adivina, Crucigrama: coins, shops, ink, traps and pencil mode removed. Picture, letters, one danger.
- Tuberías and Piedras enemies now hurt from level 1.
- The power button was misplaced on some games when one game replaced another: fixed.
- Checks: contract 1567/1567, phone 110/110 (levels 1 and 10), tap check no wrong answers, voice 9,850 clips 0 problems, random play 0 wins in 385 runs (levels 2-4, 6-9). Defensor level 10: the test bot sometimes loses (about 1 full run in 30), accepted for the hardest level.
- NOT done: the real rebuild of the 14 older games listed above; no check on a real iPhone; tests cannot judge fun.

**2026-12-23, later:** owner renamed Pompas de luna to **Burbujas de luna** (id stays `pompas`; 5 new F5 clips; voice still 9,850/9,850). F5 tends to say an opening "B" as "P" and the normal check lets it pass, so check the first word strictly. Honda: the sling can be pulled at once and while the last stone settles. A release now counts as playing in `listening.ts`; without that the stone froze in the air.

**2026-12-24, 48 of 55 rebuilt (branch `play-fixes`, `9e3e9fdb`):**
- Codex stopped at 47 (`games-final` `e4f79432`, now merged into `play-fixes` with the heart rules kept). Builder A takes the last games to the same standard, logged in `docs/GAMES-PROGRESS.md` on `play-fixes`.
- Honda rebuilt: Goliath walks up a canyon, sling the named boulder down on him, final shot at the forehead. Left: Frases, Simón, Ladrillos, Flipper, Ahorcado, Adivina, Crucigrama. The owner compares Honda with a Codex game before these start.
- Lesson: `listening.ts` stops a scene at every new word until a touch. A moving target can stop somewhere unhittable. Games in `flowing` only wait for the first touch of the run.
- Checks: contract 1567/1567, voice 9,850/9,850. Not checked on a real iPhone.

**2026-12-24, later: all 55 rebuilt (branch `play-fixes`):**
- The owner played Honda ("It was good!") and the last seven followed: Ladrillos (fire ball at Doubting Castle), Flipper (dragon pinball), Ahorcado (friend on balloons over a crocodile), Adivina (crack the vault before the giant comes), Crucigrama (climb out of the volcano on a letter wheel), Simón (drum duel with an ogre), Frases (sentence train). Details in `docs/GAMES-PROGRESS.md` on `play-fixes`.
- Final regression on all 55: contract 1564/1567 (three level 10 losses by the test player), phone 109/110 and the one miss fixed (Comecocos ghosts sleep until a beginner's first answer), new words 550/550, careless play 0 wins in 220 runs, voice 9,850/9,850.
- The owner's phone link has all 55 (round 14). Not yet played by the owner: the last seven. Not checked on a real iPhone. Not merged to `master`.
- Lessons: play with real touches as well as the bots, which missed an ignored first touch, a word starting off screen and swipes catching a neighbouring letter. If F5 keeps blurring a long line, join a verified opening to the verified short line and run the same check.

**The paths are connected (2026-12-24, trial on paths 1, 3 and 20).** Design and rules: `docs/DESIGN-PATHS.md` on branch `path-link`. App side: branch `path-link` (from `play-fixes`). Path side: branch `path-doors` (from `road-game`). Engine words appear in **light portals** (3–4 per path). The other 37 stretches keep the platformer run until the owner has played and approved these three. Then: open the rest in `LIVE_PATHS`, test all 40, look at each one. Paths 5 and 18 run out of hearts after four wrong answers, and 17 and 25 need a closer look at their stops.

Checked on 2026-12-24 (simulated phone and laptop, Chromium; **no real iPhone or Safari test**): the three paths play start to finish with right and wrong answers; all their words reach the engine under the right id; a missed portal word comes back two portals later; losing, quitting, background pause, slow and missing connection, keyboard; all 40 paths pass their own tests; all 55 games end correctly through the shared ending. Voice 9,891 of 9,891 (`path-link`). "¡Cae!" (a line of a path that is not open yet) passed with a weak score and should be listened to by a person.
Private link round 15: the three paths sit on top of the 55 games.
Still open: paths 1 and 20 keep their many word cards (about 67 pop-ups each in a first run; path 3 has none). Owner decides after playing whether portals and in-world teaching should replace them.

**Sideways takes the whole phone, and nothing teleports (owner, 2026-12-24, branches `path-link` and `path-doors`):**
- Owner: "sideways takes all the screen like any other game, not just part of it." Done for all 55 games, the 3 open paths and all 24 screens of the app (title, road, village, results, menus). One shared rule (`stage`), described in `docs/DESIGN-PATHS.md` on `path-link`. Every new background or menu must use it.
- Sideways the road map runs left to right, menus use two columns, long lists have more columns and a ✕ always in reach. New buttons are at least 44 px on the phone.
- Paths: when the story changes and the picture would jump, the old view melts into the new one. For 1–1.6 s after a portal, door or iris nothing can take a heart.
- Pictures may not carry English words (🔜 SOON, 🔙 BACK, 🆕 NEW…): 18 replaced, the inspector looks for them.
- Three inspectors look for the same faults everywhere: `scripts/inspect/games.cjs`, `screens.cjs`, `paths.cjs`. Run all three, upright and sideways, before showing the owner a build.
- Menus write numbers ("Vidas: 3"); each such text has one recorded sentence (`sayAs` in `spoken.ts`). `node scripts/ui-audit.cjs --digits` lists every text on screen and whether it can be heard.
- Voices: the 2,067 lines of this batch are recorded, checked and installed (24 Dec); the work is committed and on the private link.

**El Camino, checked at `road-game` `3f29e5b6`:** paths 3 and 5 teach inside the game world and a wrong side costs a heart. The other 38 still use flashcards. Path 5's end screen shows "La Huida" (fixed text in the shell), menus still mix in English. Work stopped; waiting for the owner on how to go on.
