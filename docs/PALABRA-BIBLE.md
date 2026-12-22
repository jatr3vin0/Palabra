# PALABRA — THE BIBLE (single source of truth)

> **Read this first. Update it at the end of every work session** (status tables, decisions, next steps). The chat history gets compacted and forgets; this file does not.
> Last updated: 2026-12-15 (rev 2: recovered early-conversation details, §15–§17). Branch: `palabra-rebuild` (mirror: `fix/game-layout-and-build`). `master` is untouched.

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
- Commit trailers: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_01TM6oKw4WtAoL2NS8TQqigk`. **No model identifiers in repo files.**
- The Stop hook "N unpushed commits and no remote branch" is a **false positive** (shallow clone). Verify with `git ls-remote origin fix/game-layout-and-build palabra-rebuild | cut -c1-8` vs `git rev-parse --short=8 HEAD`. The hook "uncommitted changes" is real: commit + push.
- Temp files go in the scratchpad: `/tmp/claude-0/s/231072096503/scratchpad/`.
- The cloud sandbox restarts every ~40–60 min and kills background jobs; scratch files in `/tmp` have survived so far.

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
| Voice pipeline | `scripts/voice.sh`, `gen-voice-clips.ts`, `scripts/voice-f5/*`, `voice-check.py`, `colab/palabra_voice.ipynb` |

**Debug API** (headless tests): `window.__quest`: `play(id)`, `solve()`, `session()`, `save()`, `hub`, `engine`, `scene`, `games`, `learn(i)`, `arrive(i)`, `setRoute`, `road(k)`, `unlockAll()`, `openStation(i)`, `closeAll()`…

**Tests we have:** bot play-throughs via Playwright (`/tmp` scratch scripts; each game exposes `solve()`), `scripts/ui-audit.cjs` (every visible text must have a clip; writes `ui-lines.json`), `scripts/check-words.ts` (every word has picture/English/clip; run by the build), `scripts/voice-check.py`. **No human has play-tested the newest build on a real phone.**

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
| 18 | El Paso del Gigante Maul | boss | B1 |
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
* **Pictures:** 2,956 ARASAAC pictograms packed into 33 sprite sheets `public/pictos/s<station>.webp` (`scripts/vocab/build5000/build_atlas.py`; raw files in `data-src/pictos-raw`, not shipped). A word with one has `emoji = "pic:<station>:<index>"` so every `w.emoji` check still works; `src/quest/pictos.ts` + `PicView.tsx` draw the cell (canvas `emoji()` and DOM `<Pic>`). 3,973 words have a picture (emoji or pictogram); ~1,000 abstract ones are word + meaning. Credit in Settings; `public/pictos/LICENSE.txt`.
* **check-words:** pictures are required only for stations 1–2; `ALLOW_MISSING_VOICE=1` lets a preview build without the new clips. **Never ship that way to production** — the voice batch for ~4,100 new words (+ sentences + exam lines) is still to be generated (`bun scripts/gen-voice-clips.ts` then Colab).
* **Not wired yet:** example sentences (`sentences5000.json`), band exams (`exams-bands.json`), native review of 1,177 draft meanings (`docs/REVIEW-DRAFT-MEANINGS.csv` sent to the owner), levels are frequency estimates, not a verified CEFR list.

## 10. Voice pipeline (F5 clone of Alex)

- `bun run voice` → `gen-voice-clips.ts` (Kokoro draft + manifest, espeak `es-419`) → `scripts/voice-f5/f5_clips.py` (F5-Spanish, 7 s reference `ref_alex.wav`, 32 steps; length prior from the Kokoro clip; strips ¡ ¿; **speaks digits and level codes as words** ("52"→"cincuenta y dos", "A1"→"a uno"); Whisper verification with thresholds 0.5 (≤3 chars) / 0.85 (≤8) / 0.92 (longer); 3 tries; **only verified lines count as done on a rerun**; `--asr` picks the Whisper model, Colab uses medium; `--skip-fallback`) → `f5_install.py` (installs verified clips + `f5-state.json`) → `voice-check.py --strict`.
- **Status:** manifest 2,541 lines; **2,093 F5-verified, ~441 still fallback (old Kokoro voice), 7 long passages never attempted** (5 Bible verses, 2 long instructions → split them into sentences). Non-strict `voice-check` passes; **strict does not yet**. New shooter game names/how-tos and later UI strings still need clips.
- **GPU runs:** `colab/palabra_voice.ipynb` (open: `https://colab.research.google.com/github/jatr3vin0/Palabra/blob/palabra-rebuild/colab/palabra_voice.ipynb`). Runtime must be T4; Run all; paste a Hugging Face **Write** token into the hidden box (or a Colab secret `HF_TOKEN`); results upload every 5 min to the public dataset `jatr3vin0/palabra-voz`; resumes from it; prints "TERMINADO". Colab reclaims idle sessions — keep the Mac awake and the cell running. Pull: `snapshot_download(repo_id="jatr3vin0/palabra-voz", repo_type="dataset", local_dir=<new dir>)` with `HF_HUB_DISABLE_XET=1` (python: `/tmp/claude-0/s/231072096503/scratchpad/tts/venv/bin/python`) → `python3 scripts/voice-f5/f5_install.py --out <dir>/out` → `python3 scripts/voice-check.py` → commit/push → rebuild preview. **After use, delete the Hugging Face token.**
- **In progress (2026-12-15):** a retry run of the 441+7 lines (the first attempt ended instantly because of a resume bug, now fixed in commit `e3c7551d`; the owner must refresh, Run all, paste a token again).
- F5-Spanish licence: CC-BY-NC 4.0 (non-commercial; fine for a free app).

## 11. Build, preview, deploy

- `bash scripts/build-static.sh` → `dist-quest/` (runs `check-words.ts`; for Cloudflare Pages). `bash scripts/build-preview.sh` → `dist-preview/` (voices packed into `voices.mp3`).
- **Private phone preview artifact:** slug `ae7afe89-1bff-4eb7-87ce-5320bbf67a0b`, url https://claude.ai/artifact/NYeN2wx2XqMPBHjjq892We. Republish with `publish_files` (patch): `index.html`, `assets/quest-<hash>.js|css` (+ **remove** the old hashed assets), `manifest.json`, `voices-index.json`, `voices.mp3`; the artifact's `read` is "owner" so omit `shared_live`. **Last published: map + stations + joystick + the 11 new shooters (before the latest voice installs).**
- Voice audition artifact (kept): slug `e05a01bd-0d1a-4fd4-842f-9af3449a030e`.
- **Cloudflare deploy: pending** until the owner is ready (`docs/DEPLOY-CLOUDFLARE.md`; project `palabra-quest`, build `bash scripts/build-static.sh`, output `dist-quest`; token via the secure credential form, scopes Pages Edit + Account Settings Read).
- Network allow-list: github, huggingface (use `HF_HUB_DISABLE_XET=1`), pypi, npm, `api.arasaac.org`, `static.arasaac.org`. Blocked: fish.audio, bing/edge TTS, wikimedia, pytorch.org.
- A Mac "Documents" folder is attached to this session (`~/Documents/Palabra` created, empty; nothing cloned). No screen-control tool exists, so the assistant cannot see or click the owner's screen.

## 12. Open items / next steps (priority order)

1. **Finish the voice:** owner runs the Colab retry → install → fix what still fails (reword/split) → strict check passes → add the strict check to the build → regenerate clips for new game names and UI strings.
2. **Continue the games** (see §7): puzzle batch → platform/maze batch → run-and-gun → real Space Invaders/Xevious → new station kits → remove childish games (remap missions/kits) → fix capsulas/defensor and the shooter prompt text.
3. **Owner play-test** of the latest preview (map, stations, joystick, shooters) → fix what they report. Republish the preview after each batch.
4. **5,000-word build** (§9) — needs the owner's go; start with curation of A1.
5. **Road game integration** when the developer returns it (§6).
6. **Layered armor art + girl art** (waiting on the owner's Gemini images).
7. Native-speaker review of A2–C2; Cloudflare deploy; decide whether 41 stations / ~50 games is final.

## 13. Decisions log (so we don't re-litigate)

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

### 9h. Picture audit (done by the builder)
Owner found "pared" showed bricks (an old emoji). All 2,965 pictogram words were reviewed on labelled contact sheets. Wrong or misleading pictures were removed (`scripts/vocab/build5000/pic_deny.txt`, 53 words → no picture rather than a wrong one) and 9 words got hand-picked ARASAAC replacements (`pic_overrides.json`: pared, lago, falda, mesa, cabeza, saco, pantano, celda). Re-run `python3 scripts/vocab/build5000/build_atlas.py` after editing either file. Emoji-pictured words (1,017) were read through; only the clear mismatches were overridden. Not native-reviewed.
## Builder B checkpoint · 2026-12-15 · games-b only

The 15 new games are appended after the original 40 to preserve mission pack assignments. Builder B upgraded 25 existing games, including capsulas and defensor. See [the status board](HANDOFF-GAMES.md#8-status-board-builder-b-updates) for individual browser results and [integration requests](REQUESTS-B.md) for the shared shooter prompt and remaining audio checks. This branch still includes the eight games assigned to Builder A for removal. Builder A owns kits, missions, final voice generation and integration. Physical phone testing and owner approval remain open. No merge or deployment.

### 9i. Game ownership (owner decision, 2026-12-15)
Builder B finished its 40 games. The owner is giving Builder A's 15 games to Builder B for an upgrade pass (brief: `docs/HANDOFF-REVIEW-A-GAMES.md`, branch `games-b-review` cut from `games-integration`). While B holds them, Builder A does **not** edit those 15 games' files (`platformer.ts`, `arcade.ts` carrera, `brain.ts` deletrea/frases/parejas/conecta/bandejas, `puzzle.ts`, `burbujas.ts`, `retro.ts`). When B returns them, Builder A reviews the diff and takes **all 55 games** back (integration, station assignment, final test passes, owner play-test).

### 9j. Game review handback · 15 December

Builder B prepared the [15-game review](REVIEW-A-GAMES-REPORT.md) on `games-b-review` from `games-integration` at `34a99248`. All 55 games return to Builder A for review. The restored 40-game pass requires [voice processing](REVIEW-A-GAMES-VOICE.md). Physical playtesting and owner approval remain open. This checkpoint records branch work only.

### 9k. Second arcade pass · 15 December

The [updated 15-game review](REVIEW-A-GAMES-UPGRADES.md) records new objectives, optional challenges, remaining work and twelve revised instructions. All changes stay on `games-b-review`. Keep final narration and owner playtesting open.

### 9l. Third arcade pass · 15 December

See the [playtest notes](REVIEW-A-GAMES-V2.md) for 15 game-specific updates, shared effects and outstanding features. No new spoken lines. Owner acceptance remains open.

### 9m. Ten-level review · 15 December

The [engagement playtest](ENGAGEMENT-A1.md) adds local pace rivals, rallies, stage retries and remix runs. Runner slots share the learning save. Never interpret a local rank or a guide target as vocabulary mastery.

The [pilgrimage chapter guide](PILGRIMAGE-BOSSES.md) supersedes the shared crown finale. Each game has a route, relic, skyline, final opponent and bonus challenge. No new voice lines.

### 9n. Arcade closeout · 21 December

The remaining historical upgrades are under review on `games-b-review`. Gemas now has placement and timing calls, saved rival abilities, invasions that crush the side they name, and rival cadence tied to its Spanish audio. The static build and 382 focused browser scenarios passed. The full 55-game acceptance pass and physical phone checks are open.

Pompas now announces its spelling bonus in each room and shows the full letter sequence. All ten levels passed focused browser and campaign checks.

Selva adds extra-heart rewards for score milestones at 5,000 and 15,000 points. The 10,000-point checkpoint rescue remains a separate reward.

Buscaminas reveals the full daily word on the minefield, including long words from restricted packs. The added mine positions retain the starting letter pattern and a safe, deducible opening.

Crucigrama builds a market, farm or fortress from the solved entries. The finished scene displays every word from its grid.

Tuberías speaks the recovery countdown for every flipped enemy. Simultaneous recoveries share the call and the stand-up caption stays over the affected enemy. The final storm now starts before the first valve opens.

Burbujas gives armored anchors a quieter, breathy Otra vez cue on the first crack. The cue reuses the existing recording and plays once even when a shot cracks several anchors.

Conecta now uses the full spelling width in every town. The 9×9 finale has eight circuits and a single bridge whose upper deck folds after the named cable passes. All 256 possible width combinations in the finale retain a constructive solution.

The [historical closeout](REVIEW-A-GAMES-REPORT.md) records all 28 tracked implementation items. The [pilgrimage audit](PILGRIMAGE-BOSSES.md) records the new guardian attack and shape tests. Physical phone play, voice listening and the owner's acceptance remain open.

The canvas uses cached paints for tile highlights, explosion glows and reward ribbons. The mobile projection reuses the aspect calculation within a drawing state. See the [rendering audit](REVIEW-A-GAMES-REPORT.md) for measured coverage and remaining device checks.

Clave de colores has ten keyed routes with distinct ward rhythms and rewards. Green letter positions open safe passages. Timing a second tap on gold earns a perk. Red costs a coin or heart while the Spanish word remains in play. The Camaleón finale keeps those color rules and gives each green slot a physical door. Read yellow clues, walk through each seal, time the moving shutters, then leave the Chamber of Discernment during a real chase.

Letras cruzadas carries real crossword intersections into the Censor's finale. Copy each Spanish clue to pave the letter path, take the witness seals, brace the clamp from a shared tile, then bind the testimony at the far desk while the Censor follows the printed route. See the [finale review](REVIEW-A-GAMES-REPORT.md#letras-cruzadas--censor-del-testimonio).

El Ahorcado Amable now requires a physical crossing after each solved word. Its ten courses combine stepped ledges, moving ferries, lifts and wind. A missed landing spends a heart and keeps the current span and its Spanish grade. Touch drag and keyboard steering both work in the browser checks.

Pompas de luna resumes at a safe mooring after a physical hit. Targeting lines warn of shots, and the hazard banner names what cost the heart. The level-seven recovery regression covers 729 carrier orders. The original Spanish target and progress survive the hit.


Tuberías y Tortugas now has ten playable deck layouts. Openings give access to the higher pipes and alter how shells fall. Each arena's high-plate maneuver earns a different perk when the player kicks the named shell in the channel. The spoken calls and coin race keep their original behavior. The next level-variety review starts with Cumbres de jade.


Cumbres de jade now has 24 connected peak maps with different outlines and directional jumps. On every peak the first correct Spanish rune opens blue shortcut bridges and pays its local perk. The route audit and browser play retained the serpent, twins, escapes, and physical loss and retry paths. The next audit starts with the Barriles portrait failure reported before the guardian.


Vigas y Barriles no longer damages an airborne pilgrim with a barrel that is still on the deck above. It has ten scaffold layouts with individual lifts, routes, escape exits and named-prize perks. Its touch check follows the glowing exit on each lower girder and jumps rolling barrels during the escape. The next level-variety audit starts with Aventura's common opening ridge.


Aventura del Peregrino uses 32 distinct approaches across its eight worlds. Each approach combines a level-specific ridge with two physical obstacles before the existing seeded journey. The first correct Spanish supply pays the world's local favor. A repeatable level-21 loss cleared after the guide learned to wait for a low flight path. The next level-variety audit starts with Gemas.


Gemas Rompedoras now opens with ten individually designed formations for both player and rival. The first Spanish-charged break in the marked lane earns the local favor. An uncharged break earns no arena favor. The same color commands and rival rules continue after the opening. The next level-variety audit starts with Bandejas.


Ordena el Mercado has ten conveyor routes. Players can follow the local scanner, dock and surge patterns to stage a marked delivery and collect its perk by completing the correct Spanish order. Drag and drop uses the visible belt centers. The market's shared clock and festival purchases are preserved. The next level-variety audit starts with Frases.


Arma la Frase now uses ten harbor layouts and convoy bridge patterns. Reach a harbor seal, then act on the Spanish transmission to claim its favor. Higher-rank orders play at the beginning and rival chatter waits for a clear radio. The next level-variety audit starts with Hamburguesa.


Cocina a contrarreloj uses twenty shift layouts across ten kitchens. Gaps force detours, and the pantry provides its local favor after the named order. The sausage, egg and pickle now have distinct drawn forms. The radio gives the order priority before the opening ingredient and cascade calls. The next level-variety audit starts with Buscaminas.


Campo de pistas has ten minefield territories with their own relief, hazard density and optional relay. Only a matched Spanish call pays the territory’s perk. Wrong calls keep the order visible and play a queued correction. The daily word retains its stable spelling board. The next level-variety audit starts with Bombas.


Galería de chispas has twenty room layouts across ten galleries. The opening caches have separate routes from the entry. The first correct Spanish tool grants a room favor. Missed tools stay in place and play a correction once the radio is clear.

Mecha de Contienda preserves the spark maze after the final native exit. A charged cross blast opens the fuse, a throw over a bulkhead joins two live sparks, and timed blasts break three shutters before a physical escape. The named tools activate equipment and the player retains earned native supplies. See the [finale review](REVIEW-A-GAMES-REPORT.md#galería-de-chispas--mecha-de-contienda).

Sembrador de Tropiezos continues the native clue field through three authored minefields. Use eight-neighbor counts, flags and chords to reach the radio relays. Resolve the existing spoken Spanish orders, then step across cleared ground as the far terraces shake. Earned survey gear supplies a ward or extra sonar. See the [finale review](REVIEW-A-GAMES-REPORT.md#campo-de-pistas--sembrador-de-tropiezos).


Comecocos de Palabras has twenty labyrinths across ten territories. Tunnels change rows and interruptions in the main halls have lateral bypasses. The first matching fruit grants the territory's favor, and the two marked fruits have independent approaches. Incorrect choices retain the spoken word and briefly protect the retreat. The next level-variety audit starts with Parejas.


Parejas de la Memoria now uses ten Solo room layouts. The crest belongs to its board slot and a correct Spanish set earns its local favor. Tapped cards queue to a single voice lane. Casa and the challenge modes retain their existing routes. The next level-variety audit starts with Flipper.


Mesa de estrellas has ten cabinets with their own rail and lane geometry. The named bumper still teaches the Spanish. Claim it to arm an optional return shot for the cabinet's favor. The Celestial Crown adds a three-seal endgame built from real ricochets. Relojero de Vanidad adds a gear table, a physical ball lock with two simultaneous balls, and a final escapement with sliding blockers. Launch the ball through the return lane named in Spanish, then use physical flipper shots to break the gears, banks and dial. Two thumb contacts hold and release the flippers independently.


Aventura now marks the takeoff and landing lips on all 114 crossings. Moving shadows follow the birds overhead. Ground patrols stay outside the flight corridor where their routes approach it, so ordinary ground movement can pass beneath the birds. The guide looks for a safe landing when a jump falls short of a pit. Level 26 is covered by dedicated hazard and slow-play checks.


Bloques has ten workshop contracts driven by actual placements and correct Spanish deliveries. Its last chamber uses three physical seals under a rising wall and changing gravity. A blocked drag keeps the current piece active, and a cancelled touch keeps the delivery open. The optional game modes retain their own objectives.

The Arquitecto de Babel finale stays on the falling-block board. Build square foundations, turn the drill into four-row ash vents, and fit irregular keys into the crown while its jaws cycle. Spanish determines which receiver can power each rack. Placing a support in the other keyway then clears the rows and hits the Architect. See [the finale review](REVIEW-A-GAMES-REPORT.md#bloques-de-palabras--arquitecto-de-babel).


Vigas y Barriles telegraphs reversing barrels and fire lunges. During the rescue, each deck has a marked source and roller type. The detours keep the existing exit jumps and collapsing-deck timer. Gigante Desesperación keeps side-view running, jumping and climbing through all three rooms. The called hammer breaks physical latches, the called clutch powers the lift before the catwalk jump, and the called key frees the captive. The player must take three marked drops and reach the courtyard gate with the captive while the Giant still attacks.


Invasores de Palabras now has ten sectors with different formation heights, cover, descent, countershot sequences and repair powers. Correct orders still advance the Spanish quota. The Ram of Unbelief ends level ten with a locked cannon, crossing escorts and a plasma front with two openings. Human audio and phone acceptance remain open. See the [Invasores report](REVIEW-A-GAMES-REPORT.md#invasores-de-palabras--ten-sectors-and-the-ram-of-unbelief--21-december).


La Honda de David now has fifty terrain arrangements across ten terraces. The terrain changes where stones bounce and structures settle. The named tower refunds the shot and unlocks a local favor. Coloso de Soberbia throws marked rocks, rolling slabs and broken shock rings in its own finale. The wood call reuses the clearer existing “Siguiente: Madera” recording. See the [Honda report](REVIEW-A-GAMES-REPORT.md#la-honda-de-david--ten-terraces-and-the-colossus-of-pride--21-december).


Escuadrón de Palabras now flies through ten sectors with new gaps in the flight formations, diving patterns and named-cargo powers. The level-ten mothership changes cannon geometry twice before the Accuser's Ship encounter. Its three fights use direct projectile hits, named cargo docking, a wing rescue through the mine screen, and paired blast doors that block outgoing fire. The pilot then flies through the opened exit. The radio queues the native ordinal calls against the active squad and uses previously earned words for finale cargo. See the [Escuadrón finale report](REVIEW-A-GAMES-REPORT.md#escuadrón-de-palabras--nave-del-acusador).


Lluvia de Meteoros has ten asteroid belts with thirty opening routes, ten ore powers, and independent touch turning and thrust. The Cometa del Juicio finale keeps drifting and edge wrapping from ore fracture through cargo delivery and the pulsing core. It reuses three native Spanish words, with a written order if an audio clip fails to start. See the [Meteoros review](REVIEW-A-GAMES-REPORT.md#lluvia-de-meteoros--cometa-del-juicio).


Neón has ten well powers, ten arena layouts, and independently controlled movement and aim. Reina de Luz Falsa carries the same twin sticks and physical well gravity through reflected shots, a timed cage and an exposed core. The wrong well repeats the current order and adds a counterattack. See the [Neón review](REVIEW-A-GAMES-REPORT.md#enjambre-de-neón--reina-de-luz-falsa).


The Neón regression exposed an Invasores level-nine trench loss after full Spanish credit. The prize escort now pauses vertical descent during the earned repair window. Flight and countershots continue. All 340 matched level-nine simulations cleared after the correction.

Columnas now deals a matching stack when a recolor leaves the last prism capped by a different hue. The played match clears the cover, and the exposed prism still needs a two-wave cascade. The sixth-floor deadline and Spanish quota still apply. See the [Columnas report](REVIEW-A-GAMES-REPORT.md#columnas--the-last-prism-under-a-recolored-gem).

Columnas has ten authored gem chambers. Frozen ledges, early tides, fuse stacks and masonry affect placement. Charge with the named Spanish item and match in the marked lane to claim that chamber's favor. The Ídolo de la Codicia finale stays inside the falling-jewel well. Cycle the called Spanish color into place, close diagonal and horizontal lines, and extract both crown prisms through actual cascades. Salt rain, the press and the crown waves can hit the descending group or leave rubble. See the [falling-well review](REVIEW-A-GAMES-REPORT.md#columnas-de-gemas--el-pozo-del-ídolo).

Píldoras has individually seeded infection contours and ten prescribed treatment rewards. A correct Spanish prescription primes the dose, and curing the marked color claims its reward. In Peste del Rencor, place both ends of one pill over linked drains, split and steer halves to separate relays, and treat the three-color nucleus before and after reversing gravity. Red leaps, gold forks and cold fronts cross the actual bottle. See [the containment review](REVIEW-A-GAMES-REPORT.md#pastillas-y-virus--contención-del-rencor).

The visible mutation warning allows the current Spanish recording to finish, then gives the player time to hear the germ cue. Capsule controls stay live and a stalled clip falls back to the caption. See the [warning timing checks](REVIEW-A-GAMES-REPORT.md#píldoras--audible-germ-warnings).

Gemas now stores the color of a reflected attack in its final duel. A correctly charged breaker can release the seam by clearing a matching group in that color. The strike damages the opposing well while preserving normal vocabulary credit. Demas el Avaro now has a mine train, paired counterweights and a cave-in with a marked opening. See the [mine review](REVIEW-A-GAMES-REPORT.md#gemas-rompedoras--reflected-ore-and-the-demas-mine).

Gemas breakers and diamonds can change columns during a called fast drop. The piece reaches the well at the original time, and a stack can block a late adjustment. See the [cue and steering review](REVIEW-A-GAMES-REPORT.md#gemas--steerable-breakers-and-rival-cues).

Burbujas now uses ten authored wells with distinct supports and local rewards. A charged bank, ring crossing or anchor cut can earn the well's reward. The cannon cancels an interrupted touch without firing. The Foam Leviathan keeps the cannon, actual banks and matching. Cut the foam anchors, thread the tide gate and return behind the crown via the wall and the roof. Enemy banks, the pressure ring and rising foam share their warning and hit geometry. See the [Leviathan cannon review](REVIEW-A-GAMES-REPORT.md#burbujas-de-palabras--el-pozo-del-leviatán).

Tuberías y Tortugas now has ten wall valves with separate course rewards. The correct named shell must bank first into the indicated wall. An ordinary bank still travels up the ledges. Guardián del Desagüe uses targeted steam, shells on two decks and a rising flood. Its first latches must be opened from below. See the [Drains review](REVIEW-A-GAMES-REPORT.md#tuberías-y-tortugas--return-valves-and-the-drain-guardian).

Comando Palabra now has ten patrol routes with different crossing distances, bridge collapse, raft widths, wall grips and train sequences. A correct shot arms a directional supply cache. A physical shot into the marked cache claims the route reward. Capitán Tirano uses deck tracers, a marked bombardment and two armored crawlers. Operate the first cover switch and leave shelter to fire. See the [fortress review](REVIEW-A-GAMES-REPORT.md#comando-palabra--ten-patrol-routes-and-capitán-tirano).

The train's service grate can open during a rescue or cache break. The ally calls ¡Abajo! and tracks the attacker rising beneath the deck. A shot aimed down the grate must still hit the moving attacker. The opening stays clear of the touch controls. See the [grate review](REVIEW-A-GAMES-REPORT.md#comando--scout-warnings-below-the-train).

Defensor del Valle now has ten ridge and shelter arrangements with asymmetric passes and ten relief rewards. A correct delivery opens a high flight ring. Hunters telegraph a dive, commit to that altitude and slow before turning. Raptor de Peregrinos uses crossing raptors, nets and diving guards. Its first escape route requires carrying the rescued traveler through the high ring before docking. See the [valley review](REVIEW-A-GAMES-REPORT.md#defensor-del-valle--pursuit-recovery-and-the-high-rescue-route).

Deletrea now has ten shelf arrangements and gold ropes at different positions and heights. Carry the correct carved letter, reach the pulley and land the throw to earn the room reward. The original side rooms and full-word grading remain. Escriba del Olvido uses letter columns, ink rows and quill passes with two different glyph routes. The trón chamber reuses the existing tron recording. See the [archive review](REVIEW-A-GAMES-REPORT.md#deletrea--the-gold-ropes-and-escriba-del-olvido).

Frases waits for both game-radio and system playback before opening its optional microphone. Only a final exact Spanish order starts the automatic crate crane. It places one crate at a time and retains sabotage, harbor actions and driving. Replay, pause, timeouts and service errors close the capture. See the [speech input review](REVIEW-A-GAMES-REPORT.md#frases--mic-timing-and-the-dispatch-crane).

The Arma la Frase finale now uses the layout and decisions from its radio desk, harbor and convoy. The three relay posts lead to a ferry receiving the named left or right route, then a ground relay opens the final antenna. The Messenger uses moving static sweeps, patrol boats and closing gate bands. See the [tower review](REVIEW-A-GAMES-REPORT.md#arma-la-frase--the-messengers-tower).

Conecta retains its wire placements and Spanish credit when the phone rotates or the session pauses. Each finger owns its own cable on the two-contact levels, and either unfinished cable can resume from its loose end. Cable vocabulary cues play in selection order ahead of routine rail chatter. See the [touch review](REVIEW-A-GAMES-REPORT.md#conecta--independent-contacts-and-interrupted-cables).

Conecta's level-ten Araña del Lisonjero has three wired routes. Trace the called source, cross the folding bridge, and stay connected long enough to charge the final coil. A wrong source shorts the wire and repeats the color. Finishing the bridge grants a shield for the expanding rings. See the [finale review](REVIEW-A-GAMES-REPORT.md#conecta--the-flatterers-web).

Parejas now shares the completed daily score from its own score card. Native Share and Copy are offered when the browser supports them. Selectable text stays available on the phone preview and after a browser denial. The card opens on a completed tap and survives rotation. See the [daily score review](REVIEW-A-GAMES-REPORT.md#parejas--daily-score-sharing).

Parejas level ten now carries words from the finished memory room into Gemelos de la Apariencia. Remember and reveal pairs by moving between mirrors. The second phase shifts a row. The final phase requires its spoken echo as a third match. The earned reflection absorbs one projectile. See the [finale review](REVIEW-A-GAMES-REPORT.md#parejas--the-twins-of-appearance).

Bandejas now enters the Mercader de Almas arena with Spanish goods delivered in the market. Complete a single dispatch, weigh an order through the timed gate, then stage both named ingredients for the moving truck. Roller weights and red shipments keep the floor dangerous while the order is in motion. See the [finale review](REVIEW-A-GAMES-REPORT.md#bandejas--the-merchants-last-order).

Invasores now carries its named bunker repairs into the Ariete de Incredulidad fight. A charged bunker arms real shells. Break the escort and its engine, then disable two siege emitters and stop below the core while its shutter is open. See the [batteries review](REVIEW-A-GAMES-REPORT.md#invasores--the-rams-siege-batteries).

Ladrillos keeps its paddle and ball in the Mazo de las Obras finale. Direct a return into the named brick, charge a second return into the sliding Hammer, then hit the open core after banking off a wall. A wrong brick repeats its recording. A missed ball drains a life or the earned shield and keeps Spanish progress. See the [Hammer review](REVIEW-A-GAMES-REPORT.md#ladrillos--the-hammers-last-rally).

Calle carries its hop and raft timing into Barquero del Pantano. Deliver a named passenger past sinking platforms, then open the capstan before the prow lane, and finally ride the moving ferry to an open named lock. Wrong docks replay the original order. The crossing rope absorbs a hit. See the [swamp review](REVIEW-A-GAMES-REPORT.md#calle--the-boatmans-last-crossing).

Serpiente keeps its body and steady grid movement through Serpiente del Engaño. The named antidote trims the tail and exposes the fang. Use the remaining body to hold two plates, then touch two seals and enter the final crown while it is open. The three boards send different venom patterns. See the [Serpiente finale review](REVIEW-A-GAMES-REPORT.md#serpiente--the-venom-orchard).

Empuja keeps grid-based pushing in Prensa del Agobio. Deliver the named freight, keep a box on the blue switch to run the freight lift, then place two counterweights and time the cargo through the final press. A rejected crate repeats the same order. Undo and local reset recover an awkward push. See the [press review](REVIEW-A-GAMES-REPORT.md#empuja--the-live-freight-press).

Laberinto keeps real walls and directional movement in Carcelero sin Rostro. Find the named key and avoid the corridor guard, open the lantern lever to time the portcullises, then release a prisoner with two named keys and escort them past the eye’s beam. A wrong chest repeats the request without changing the earned Spanish grades. See the [jailer review](REVIEW-A-GAMES-REPORT.md#laberinto--the-faceless-jailers-escape).

Simón Dice keeps its music pads in Director del Silencio. Echo the called phrase on green beats, reverse the second register, then play two distinct pads together and close with a separate note. Two fingers, quick taps and direction keys can play the chord. The browser uses the cue playback boundary before opening the response. See the [conductor review](REVIEW-A-GAMES-REPORT.md#simón--the-directors-organ).

Piedras carries charge and release across Sapo de la Pereza. Jump into the current, land on the called stone and use spring stones past the tongue. The named checkpoint carries into the moving final approach, which needs an open throat at landing. See the [toad review](REVIEW-A-GAMES-REPORT.md#piedras--the-toads-crossing).

Escalada keeps automatic bouncing and air steering in Cabra del Vértigo. Land on the named tool to save a high camp. Reach the upper ledges on a real spring, then cross the rockfall shaft and bounce through the open summit crest. See the [mountain review](REVIEW-A-GAMES-REPORT.md#escalada--the-goats-summit).

Carriles keeps the scrolling road and physical lane changes in Corredor de la Prisa. Jump or slide under real obstacles, use the named fork to set a checkpoint, and pass a moving sweeper and a rival on the last road. See the [road review](REVIEW-A-GAMES-REPORT.md#carriles--the-rivals-last-road).

La Honda keeps pull, release and projectile physics through Coloso de Soberbia. Hit the named moving plate or hinge, then bank through both clasps and strike the open crown. See the [quarry review](REVIEW-A-GAMES-REPORT.md#honda--the-colossuss-quarry).

Aventura keeps gravity and the native joystick and jump button in Apolión del Valle. The called ward enables a second jump, two latch stomps and a descending strike through the moving heart’s opening. See the [bridge review](REVIEW-A-GAMES-REPORT.md#aventura--apolións-broken-bridge).

Comecocos keeps queued maze turns, named-fruit reversals and real chasers through Hambre de la Noche. Clear the embers, cross a tunnel and catch a pair of hunters, then light both lanterns to expose the final hunter. See the [chase review](REVIEW-A-GAMES-REPORT.md#comecocos--the-night-hungers-chase).

Vuelo keeps one-button flight through Gavilán del Temor. The named feathers give a shield, reduce wind drift or strengthen the stroke. Tap through moving canyons and both storm seals to reach the open eye. See the [storm review](REVIEW-A-GAMES-REPORT.md#vuelo--the-gaviláns-storm-route).

El Ahorcado keeps jump arcs, crosswind and moving decks in Nudo de Desesperación. Land on the missing letters to rebuild the word, then time the weight and jaws. Wrong letters replay the order and keep the last safe deck. See the [letter bridge review](REVIEW-A-GAMES-REPORT.md#ahorcado--the-knots-letter-bridge).

La Gran Carrera keeps steering, braking, nitro and an independent rival in Auriga de Vanagloria. The named fuel grants grip on the canal and powers the drawbridge approach. The garage pays the level-ten prize only after the final first-place finish. See the [race review](REVIEW-A-GAMES-REPORT.md#carrera--aurigas-storm-circuit).

Escuadrilla del Pacífico has ten authored coastlines. Albatros de la Tempestad keeps flight, twin and triple gunfire, limited loops, a guns-off rescue and a sustained landing on the named moving deck. See the [sortie review](REVIEW-A-GAMES-REPORT.md#aviones--the-albatross-carrier-sortie).

Rayo Violeta has ten authored citadel landscapes. The Aguijón finale uses the native flight and gun choices across three physical encounters. The called module equips spread or beam and reloads plasma. Close parries earn armor. Live relays, the moving prism slit and the final shutter require real projectile contact. See the [Aguijón review](REVIEW-A-GAMES-REPORT.md#rayo-violeta--aguijón-de-la-ira).

Vigías de la selva has ten drawn routes with distinct bridge and waterfall layouts. Jaguar de la Trampa uses the same style of run-and-gun controls through a ravine, a sustained crouch under a scanner and an elevated shooting ledge. The portrait and landscape joystick can be held while a second finger presses Jump or Duck. See the [Jaguar review](REVIEW-A-GAMES-REPORT.md#vigías-de-la-selva--jaguar-de-la-trampa).

The Selva transition now clears stale native score announcements before the Jaguar's live orders. The new silla and ¡Agáchate! recordings keep their existing text and archive keys. The earlier scanner warning and the bounded visible order fallback preserve the physical mission when playback takes longer. The [review](REVIEW-A-GAMES-REPORT.md#selva-speech-follow-up) records the comparison.

Zona Celeste has ten distinct river routes, moving gate openings and route-specific gate rewards. Ojo de la Jactancia uses the native separation between forward air fire and bombs. The player bombs the named receivers, flies the called floodgate's gap and hits the exposed iris with actual air projectiles. See the [observatory review](REVIEW-A-GAMES-REPORT.md#zona-celeste--ojo-de-la-jactancia).

Escudo de la ciudad has ten skyline routes with different comet approaches and chain rewards. Lluvia de Azufre keeps ballistic travel, ammunition and expanding blast clouds through the marked district, moving convoy and timed furnace. The called station arms the local defense. A wrong station costs a heart and repeats the word while the previous Spanish grades carry forward. All orders reuse the recorded vocabulary.

Las Campanas Voladoras now flies through ten authored routes with different cloud entrances, ground-sign lanes, formations, scenery and catch perks. Búho del Sueño keeps two-pilot steering and the named receiver, physical bell juggling, falling catches and a separate ground strike. Its three phases end with a caught extraction bell. See the [Campanas review](REVIEW-A-GAMES-REPORT.md#las-campanas-voladoras--búho-del-sueño).

Nave con Módulo has ten authored flight yards with distinct shutters, silhouettes and equipment perks. Cerco de Hierro keeps the real two-axis ship and its dockable pod through all three phases. Use the called shutter, guided and terrain missiles, then the rear-mounted module and three-count shot to earn extraction. The orders reuse existing vocabulary recordings. See the [Módulo review](REVIEW-A-GAMES-REPORT.md#nave-con-módulo--cerco-de-hierro).

Cápsulas de Poder flies through ten canyons with separate scenery, vent rhythms, enemy formations and clean-flight perks. Dragón del Fardo carries the native gun tier and escorts into three side-on phases. Spoken cargo orders arm the shackle volley, paired wall crawlers and the close-range laser. Destroying the exposed heart starts a real retreat through two moving gaps. See the [Cápsulas review](REVIEW-A-GAMES-REPORT.md#cápsulas-de-poder--dragón-del-fardo).

The Mantis de Pereza at Bloques level seven now forecasts a full sweep lane. Dodge the claws and use the opening to finish the glyph trace. The workshop quota and one-heart stakes carry through to the guardian. See the [level-seven recovery](REVIEW-A-GAMES-REPORT.md#bloques--mantis-de-pereza-level-seven-recovery).

Defensor del Valle now has specific landmarks for each of its ten routes. Raptor de Peregrinos uses wraparound flight and radar through the finale. Shoot the carrier, catch the traveler, cross the high ring and land at the spoken shelter. Pulso clears the falling nets. The last carrier commits to a marked dive and can be shot during recovery. The final shelter opens a live exit. See the [Raptor finale review](REVIEW-A-GAMES-REPORT.md#defensor-del-valle--raptor-de-peregrinos).

El Túnel de Palabras uses each well’s own depth colors. Gusano del Abismo stays inside the rim shooter. Park at the called vent and use aimed fire against the worm’s exposed segments. Named fuel reloads one held Clear, then the last jaws open a real three-shelf descent to the called exit. See the [Abyss finale review](REVIEW-A-GAMES-REPORT.md#el-túnel-de-palabras--gusano-del-abismo).

El Ciempiés de Palabras has ten authored garden layouts. Oruga de la Culpa stays inside the mushroom shooter. Shoot the named root, split the chain and clear both branches. Carry a falling key through the escort to earn Clear, then use the poison warnings and the exposed head to open the exit. See the [Oruga finale review](REVIEW-A-GAMES-REPORT.md#el-ciempiés-de-palabras--oruga-de-la-culpa).

Justa del cielo has ten authored courses with distinct ledges, winds and skies. The Jinete de la Envidia finale keeps flap timing, screen wrap, lance height and hatching eggs. Recognize the called egg, land at the signal tower to bank armor, then capture the banner and counter from above after each dive. See the [Jinete finale review](REVIEW-A-GAMES-REPORT.md#justa-del-cielo--jinete-de-la-envidia).

Cumbres de jade keeps the pyramid controls through Esfinge del Mérito. A named rune freezes the hunters and opens the broken seam. Earn and ride a real disc, then read the changing ward lanes and light three seals before jumping to the summit. See the [Sphinx finale review](REVIEW-A-GAMES-REPORT.md#cumbres-de-jade--esfinge-del-mérito).

The Burbujas finale aim guide uses the same trajectory as the live shot. It accounts for the wall, moving tide gate, crown and roof return. See the [Leviathan cannon review](REVIEW-A-GAMES-REPORT.md#burbujas-de-palabras--el-pozo-del-leviatán).

Galerías de ámbar now explains how to dig to a named supply and recover from a blocked route. Its Topo de la Incredulidad finale keeps the air hose and the real tunnels. Drop a boulder through its prop, equip the named tanks, and bring the miner back to the lift through the warning columns. See the [Mole finale review](REVIEW-A-GAMES-REPORT.md#galerías-de-ámbar--topo-de-la-incredulidad).

Cocina a contrarreloj keeps its ladders, food layers, and earned pepper through Glotón del Banquete. Match the called ingredient, crush the Glutton under a falling stack, serve a named order at the oven, and return with the final plate through marked steam lanes. See the [Glutton finale review](REVIEW-A-GAMES-REPORT.md#cocina-a-contrarreloj--glotón-del-banquete).

Pompas de luna runs through ten distinct lagoon routes. Carcelera de Nácar uses the same platforming and bubble capture across all three phases. Burst the named captive through a pearl opening, ride La luna to the upper chains, and race the tide to the exit. See the [Pearl Warden review](REVIEW-A-GAMES-REPORT.md#pompas-de-luna--carcelera-de-nácar).

Puentes de luz has ten authored cliff routes. The Diluvio de la Duda finale carries the native spring and bridge controls into a scrolling climb. A named gem freezes the tide, a charged falling arc breaks a sluice, and the pilgrim must outrun the remaining flood to reach the summit. See the [Deluge finale review](REVIEW-A-GAMES-REPORT.md#puentes-de-luz--diluvio-de-la-duda).

Alud de palabras has ten authored snowfields. Oso de la Frialdad keeps the snow shots, kick, moving snowballs, frozen penguin cover and the ride-and-dismount gate. Kick the named prisoner through the bear's armor and use the ice shelves to escape the avalanche. See the [Bear finale review](REVIEW-A-GAMES-REPORT.md#alud-de-palabras--oso-de-la-frialdad).

The 55-game arcade preview played opening Spanish cues in desktop Chromium and phone-sized WebKit without overlap in the sampled openings. Five unclear existing calls use checked recordings of the same words. See the [collection-wide narrator playback review](REVIEW-A-GAMES-REPORT.md#collection-wide-narrator-playback--22-december) for the scope of the checks and the listening and device work still open.

The shared ¡Agáchate! recording now has enough signal to hear during the Selva finale. Its Spanish wording and duration are unchanged. Both browsers decoded all 2,169 standalone arcade clips. The full app voice catalog still needs clearance for missing mission menu recordings, older fallback assets and unchecked pronunciations. See the [narrator signal and Selva warning review](REVIEW-A-GAMES-REPORT.md#narrator-signal-and-selva-warning).

The mobile canvas now reuses its transform state for sprite, ring and label placement. The landscape audit measured 91% fewer native transform reads across all 550 standard stages. Current before-and-after projections matched in both test browsers. See the [mobile drawing and playback audit](REVIEW-A-GAMES-REPORT.md#mobile-drawing-and-follow-up-playback) for coverage and remaining device and performance checks.

The warmed-up landscape audit recorded zero native gradient creations across all 550 standard stages and the opening and closing phases of all 55 final encounters. Moving word cards, road scenery and lantern light keep their existing appearance. See the [arcade drawing follow-up](REVIEW-A-GAMES-REPORT.md#arcade-drawing-follow-up).

Regular guardian fights now telegraph moving volleys with arrows along the actual shot paths. Once a shot is live, its wake shows its direction. See the [regular guardian attack review](REVIEW-A-GAMES-REPORT.md#regular-guardian-attack-warnings) for the desktop and phone-sized browser checks.

Carriles and Cápsulas now give Spanish obstacle warnings on approach. The narrator checks the time left against the recording length at the selected voice speed. The road caption and the vent marker help when an earlier announcement fills that window. See the [movement warning review](REVIEW-A-GAMES-REPORT.md#spanish-warnings-during-movement).

The starter words pan and uva use clearer recordings of the same vocabulary. Both play at normal and slow speed in the desktop and phone-sized browser checks. See the [starter vocabulary pronunciation review](REVIEW-A-GAMES-REPORT.md#starter-vocabulary-pronunciation) for transcription evidence and pending listening checks.

The input and reward audits now cover all 55 arcade games and all 32 physical Aventura maps. The browser checks exercise damage, retry, language correction, the visible reward and the three-match coin bonus. See the [independent input and reward regression](REVIEW-A-GAMES-REPORT.md#independent-input-recovery-and-reward-regression) for test scope.

Restarting an arcade game now stops a backup voice clip owned by the departing session. The new game can speak through Web Audio or the backup player. See the [arcade restart voice review](REVIEW-A-GAMES-REPORT.md#arcade-voice-during-restarts).

The mobile canvas reuses the existing projection when drawing sprites, the reward and damage overlays, and guardians. In the landscape browser audit, native transform reads fell by 69% during the 550 standard stage samples and by 50% during the closing phases of the 55 final encounters. See the [landscape drawing review](REVIEW-A-GAMES-REPORT.md#landscape-drawing-under-effects-load).

Neón shows the curve of the current aim during a spoken order. Both wells use the same trace color, and the trace disappears when aim is released. See the [Neón aiming and level-seven review](REVIEW-A-GAMES-REPORT.md#neón-aiming-and-level-seven-follow-up).

The four falling-piece games identify the power received on a correct match and show a distinct ribbon when the player earns the room reward. See the [puzzle charges and room rewards review](REVIEW-A-GAMES-REPORT.md#puzzle-charges-and-room-rewards) for the tested actions on all ten stages.

Rotating the playfield now releases held controls through the same input cleanup used for pauses. A resize within the current orientation keeps the shared held controls. See the [rotation input review](REVIEW-A-GAMES-REPORT.md#held-input-during-rotation).

Bloques, Columnas, Píldoras and Gemas now cancel a held board action when the browser cancels the touch or loses capture. See the [puzzle board interruption review](REVIEW-A-GAMES-REPORT.md#canceled-touches-on-the-puzzle-boards).

Pending vocabulary recordings now follow the active round. An old recording that finishes loading after the word changes or is solved expires before it starts. See the [vocabulary loading and playback review](REVIEW-A-GAMES-REPORT.md#vocabulary-calls-during-audio-loading).

Aventura's river chase calls ¡Agáchate! when the player needs to duck. The radio checks whether the recording fits before the obstacle arrives. The gameplay calls ¡Cerca! and ¡Yo! also have checked replacements. See the [chase warning and pronunciation review](REVIEW-A-GAMES-REPORT.md#chase-warnings-and-short-gameplay-recordings).

Regular guardian families now preview distinct projectile silhouettes before firing. Each projectile follows the marked route. See the [guardian projectile review](REVIEW-A-GAMES-REPORT.md#regular-guardian-projectile-silhouettes) for the timing, collision and browser checks.

Twenty-eight level ten fights now have purpose-built arenas, including the Alivio aqueduct, the Vanidad market and the Hipocresía mirror hall. The painted landmarks frame the native encounter. See the [arena review](REVIEW-A-GAMES-REPORT.md#level-ten-arena-art).

Barriles now checks whether each spoken roller warning can finish before the throw. The launcher shows the warning early, and the fire hunter preserves a visible dodge window after the word. See the [Barriles timing review](REVIEW-A-GAMES-REPORT.md#barriles--spoken-hazard-timing).

Frases now holds the order timer while the browser opens its microphone permission prompt. On the local HTTP preview, the game explains the microphone restriction and keeps the crate controls ready. See the [permission and recovery tests](REVIEW-A-GAMES-REPORT.md#frases--microphone-permission-and-recovery).

Selva now shows the storm's next jump or duck lane and checks that the Spanish warning will fit before the attack. Conecta drops outdated lightning and rising-water calls as players shield wires, drain water or leave a board. See the [Selva timing review](REVIEW-A-GAMES-REPORT.md#selva--spoken-storm-and-scanner-warnings) and [Conecta timing review](REVIEW-A-GAMES-REPORT.md#conecta--storm-and-flood-warning-deadlines).

A canceled touch now clears the pending action in six native missions and five final fights. Rotating or pausing retains the active round. See the [touch cancellation review](REVIEW-A-GAMES-REPORT.md#touch-cancellation-in-the-arcade).

Regular guardian warnings now show the full width of the coming volley. The live shot outline shows its current contact edge. See the [guardian lane and collision review](REVIEW-A-GAMES-REPORT.md#regular-guardian-danger-lanes).

Both ways of replaying an arcade prompt now use the game's radio. Repeated taps queue one replay and a queued word expires when play moves on. See the [prompt replay review](REVIEW-A-GAMES-REPORT.md#prompt-replay-through-the-game-radio).

Mission results keep the game's radio through the end of the result announcement and practiced-word playback. The downloadable build includes the existing result recordings. See the [results narration review](REVIEW-A-GAMES-REPORT.md#narration-on-the-results-screen).

Starting an arcade game ends the outgoing menu narration. A selected mission or stage title and its first vocabulary prompt play in order on the same game radio. See the [game launch narration review](REVIEW-A-GAMES-REPORT.md#narration-when-opening-a-game).

Regular projectile guardians now mark a player standing in an imminent hit zone. The preceding vocabulary card clears when a guardian encounter begins. See the [guardian warning and Nieve touch check](REVIEW-A-GAMES-REPORT.md#guardian-collision-warning-at-the-player).

The results screen uses clearer recordings of the existing 11, 12, 13 and 60 coin announcements. The recorded range now reaches the maximum 70-coin payout. See the [coin announcement review](REVIEW-A-GAMES-REPORT.md#clearer-spoken-coin-totals).
