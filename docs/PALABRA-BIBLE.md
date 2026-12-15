# PALABRA — THE BIBLE (single source of truth)

> **Read this first. Update it at the end of every work session** (status tables, decisions, next steps). The chat history gets compacted and forgets; this file does not.
> Last updated: 2026-12-15. Branch: `palabra-rebuild` (mirror: `fix/game-layout-and-build`). `master` is untouched.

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

## 14. Docs index

`docs/PLAN-5000.md` (word plan) · `docs/PLAN-STATIONS.md` (route, kits, build order) · `docs/DESIGN-LEARNING-ENGINE.md` · `docs/DESIGN-ROAD-AND-TEACHING.md` · `docs/ROAD-GAME-BRIEF.md` + `docs/road-game-pack/` · `docs/VOICE.md` · `docs/HERO-ART.md` · `docs/LAYERED-ART-PROMPTS.md` · `docs/DEPLOY-CLOUDFLARE.md` · `docs/CURRICULUM.md` · `docs/AUDIT-AND-PLAN.md` · `docs/PLAYTEST.md` · `colab/README.md`.
