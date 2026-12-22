# HANDOFF — Builder B: the games (40 of the final 55)

Read first: `docs/PALABRA-BIBLE.md` (vision, rules), then this file. Repo `jatr3vin0/Palabra`, work on a branch **`games-b`** cut from `palabra-rebuild`. **Never merge to `master`. Do not open PRs to master.** The owner play-tests and approves.

## 0. What Palabra is (30 seconds)
A free, family-friendly Spanish-acquisition **game** (not lessons) built on *The Pilgrim's Progress*. The player walks a route of 41 stations; each station has a kit of mini-games. Every mini-game is an arcade game whose **actions are answers**: a word is spoken (and/or shown as a picture) and the player must hit/choose/collect the right one. Correct = progress, wrong = a miss. **Adults must enjoy these** — no childish games.

## 1. The final roster = 55 games (32 exist, 23 new)
Words belong to **stations**, never to games (Bible §9c). A game only asks the engine for the words of each round; so a game never picks, stores or counts words itself.

### 1a. REMOVE (childish) — done by Builder A (me), do not touch
`globos, topos, escondidas, pesca, canon, cesta, plinko, ruleta`. I remap `missions.ts` / `kits.ts` myself.

### 1b. Builder A (me) — 15 flagship games, perfect them
Existing, teaching-core (7): `aventura` (platformer), `carrera`, `deletrea`, `frases`, `parejas`, `conecta`, `bandejas`.
New (8): `bloques` (Tetris), `columnas` (Columns), `pildoras` (Dr. Mario), `burbujas` (Puzzle Bobble), `gemas` (Puzzle Fighter), `barriles` (Donkey Kong), `tuberias` (Mario Bros.), `comando` (Metal Slug).
→ **Do not edit these files.** 

### 1c. Builder B (you) — 40 games
**(i) 15 NEW games** (file per group in `src/quest/games/`; original names, original art, no trademarks):

| id | inspired by | how the Spanish is the game |
|---|---|---|
| `justa` | Joust | Flap-ride a bird; knights carry words; ram the one matching the spoken word from above |
| `piramide` | Q*bert | Hop a pyramid of cubes; each cube shows a word; hop onto the cubes matching the spoken word in order; enemies roll down |
| `excava` | Dig Dug | Tunnel through earth; buried creatures show words; inflate (hold) only the one named; rocks fall |
| `hamburguesa` | BurgerTime | Walk platforms, step over the layers named in the spoken recipe (Spanish food words); chefs chase |
| `pompas` | Bubble Bobble | Blow bubbles to trap enemies carrying words; pop the bubble with the word you heard |
| `arcoiris` | Rainbow Islands | Climb a rising island building rainbow bridges; collect the gems whose word matches; flood rises |
| `nieve` | Snow Bros. | Snow-cover enemies carrying words, roll away the matching one into the others |
| `selva` | Contra | Side-scroller run-and-gun; targets carry words; shoot the one matching the callout; cover/jump/prone |
| `zona` | Xevious | Vertical scroller with ground + air targets: bomb the ground target named, shoot air targets of others |
| `misiles` | Missile Command | Defend cities: incoming missiles carry words; tap to intercept only the named one; wrong ones you let hit the ground harmlessly |
| `bombas` | Bomberman | Grid maze; blow up crates revealing words; collect the named word; enemies |
| `buscaminas` | Minesweeper | Reveal tiles; numbers/words clue the hidden word; spoken clue → flag the right tile |
| `adivina` | Wordle | Guess the spoken word letter by letter; green/yellow feedback; picture + sound hint |
| `crucigrama` | Crossword | Picture clues, spoken clues → fill a small grid; words from the round |
| `flipper` | Pinball | Flippers hit bumpers labelled with words; target lane named by the voice scores, others do not |

**(ii) 25 EXISTING games to UPGRADE** (they already pass the bot; make them *great*): `ladrillos, calle, serpiente, empuja, laberinto, simon, piedras, escalada, carriles, invasores, honda, comecocos, vuelo, ahorcado, escuadron, meteoros, neon, aviones, rayo, campanas, modulo, capsulas, defensor, tunel, ciempies`.
Upgrade list per game: real 10-level ramp (see §4), polished art/FX (no emoji-only sprites where a drawn one is feasible), sound cues (`ctx.sfx`), wrong-prompt wording (the prompt bar of the shooters still says "Escucha y toca" — change to shoot wording), tuned difficulty (`capsulas` and `defensor` currently FAIL the bot: progress 5/8 and 1/7 — make them winnable), and a bot `solve()` that wins a full round.

## 2. The contract (read `src/quest/engine.ts` lines 1–100; it is short)
A game is a `GameDef` object `{ id, mechanic, name{es,en}, icon, howto{es,en}, goal, theme, dpad?, swipe?, repeat?, make(ctx) → Scene }`. `make` returns a `Scene { update(dt), draw(g), down/move/up, dir, act, hint, solve, destroy, dbg }`. Canvas logical size **720×1000 portrait**; the playfield is `ctx.PLAY` (y 175–1000); the prompt bar (top) and HUD are React overlays — do not draw them.

Use only the `ctx`:
* `ctx.round(n, {mode, speak, from})` → `{target, options[], mode}`: gets the words (the engine chooses them; **never pick words yourself, never import `words.ts` lists directly**). `ctx.setPrompt/say` shows+speaks the prompt. `ctx.item(...)` draws a word as picture or text per `mode` (w2p / p2w / w2e / e2w) — **always draw words through `ctx.item`** so the picture/sound/text staging rule (picture+sound first, then sound only, then picture→word, then word⇄English) is respected.
* `ctx.answer(correct, x, y, word?, soft?)` — the ONLY way to record a learning answer. `ctx.hurt(x,y)` — lose a life to a hazard (never marks a word wrong). `ctx.finish(win)` for custom ends; `ctx.manualEnd` for level games.
* `ctx.speed` — the level+armor speed multiplier. **Every speed/spawn rate/timer you write must be multiplied/divided by `ctx.speed`.** `ctx.lives`, `ctx.goal`, `ctx.progress`, `ctx.hintOn`/`hint()` (hint = highlight the right target), `ctx.held(dir)`, `ctx.ptr`.
* Everything spoken comes from `ctx` / `~/lib/voice`. **No inline Spanish strings in game code except `name`/`howto`/prompt text that goes through the voice pipeline (see §6).**

## 2b. HOW THE GAME PLUGS INTO THE WHOLE APP (read this — it is what makes a finished game "plug and play")

**The chain, top to bottom (nothing below the line needs your game to know about it):**

1. **Words → stations.** `src/quest/data/stations.json` lists the 41 stations on ONE route (`route` 0…40, e.g. Pantano, Puerta Estrecha, Intérprete, Valle de la Humillación, Feria de la Vanidad, Castillo de la Desesperación, Montes Deleitables, … Ciudad Celestial). The vocabulary (858 words today, 5,000 target) is split **evenly across the stations by position in the list (~21 each now, ~122 each at 5,000)**. A station's words = its "current" set. Players meet them in order, only at their station (plus review everywhere).
2. **Station → kit → games.** Each station names a `game` kit (`balloons, match, lanes, platformer, boss, runner, sweep, choice, match3, stealth, fog, court, mine, feast, market, escape, telescope, rest-review, finale, …`). `kits.ts` maps kit → game ids (`KIT_GAMES`) and `stationGames(station)` returns the 3 games offered at that station: its own kit first, then rotating alternatives from `ALT` (a list of adult-friendly game ids). **Registering a game id in `games/index.ts` is all the game needs; Builder A decides which kit/station uses it** (so you do not edit `kits.ts`). Any game must therefore be able to teach *any* vocabulary.
3. **Station → missions → levels.** `missions.ts` builds ~122 missions (word packs × games); each run = (station, game, level 1…10). Level key = `stationId|gameId|level`; stars (1–3) per level, coins per win, chests on the first 3-star.
4. **Round → words (the learning engine).** When your scene calls `ctx.round(n)`, the session asks `store.pickWords(n)` → `srs.plan()` (src/quest/srs.ts). `plan()` returns the ids for this round using the **word-mix formula**: roughly 30% NEW (the station's words, picture+sound first), 30% PRACTICE (seen, due), 25% TROUBLE (words the player keeps missing — they come back until passed), 15% RECAP (old mastered words, so they are never forgotten). A wrong answer returns within ~1 minute in the same game. **Your game does nothing special for this — it just calls `ctx.round(n)` for every question and `ctx.answer(...)` with the result.** Never cache words across rounds, never reuse the same target twice in a row, never decide difficulty by word.
5. **Answer → learning record.** `ctx.answer(correct, …)` → `store.record()` updates the word's card (box, due, lapses, streak). A hinted/assisted answer is not scored. `ctx.hurt()` (hazard hits) costs a life but never marks a word wrong.
6. **Finish → rewards.** The session returns `Result {win, correct, wrong, score, stars, coins, practiced[]}` → stars, coins, chests, armor goals (belt = words learned, breastplate = 3-star games, …), and the station map unlock. **The game does not compute stars or coins**: it only reports progress through `ctx.answer/hurt/finish`; stars come from lives lost and speed.

**The five things that make a game drop straight in (checklist):**
* a `GameDef` with unique lowercase `id`, `mechanic`, `name`, `howto`, `icon`, `goal`, `make`; exported from its file; added to the array in `games/index.ts`;
* every question through `ctx.round` + `ctx.item` (words, pictures and sound handled for you, incl. the 4 teaching modes);
* every answer through `ctx.answer`, every hazard through `ctx.hurt`;
* pace multiplied by `ctx.speed`, `hint()` implemented, `solve()` implemented;
* bot test prints `FINISHED` (§5) and `tsc` is clean.

If those five hold, the game appears automatically in station rotations once Builder A lists it in `ALT`/a kit; the learning engine, armor perks, levels, stars, coins, chests, review mixing and the map need **zero** changes.

**Pacing guard to respect:** a round asks for `n` words (usually 5–10) and the engine mixes new/practice/trouble/recap inside those `n`. Design rounds so one round = one run of 8–12 questions (the goal) and **never show more than 3 brand-new words at once** (the engine already limits that; do not request more via `from:`).

**Future 5,000-word scale (design for it now):** words per station will grow from ~21 to ~122, so a game must never hard-code a vocabulary size, never assume the same words every visit, and must keep working when `ctx.pool()` is large (use `ctx.round`, never iterate the whole pool per frame).

## 3. Armor (play help only) — you get it automatically
`Session` (engine.ts) applies armor `perks()` for every game: extra **lives** (breastplate), **hints** (belt, sword), **slower play** (shoes → `ctx.speed`), **forgiven mistakes** (shield), **revives** (helmet), **bonus coins** (sword). Armor never changes the learning score and exams ignore it. **To support it, a game must:** (1) scale all pace by `ctx.speed`; (2) implement `hint()` (flash/arrow the correct target); (3) use `ctx.answer`/`ctx.hurt` so lives/forgive/revive work; (4) never end the game itself on a mistake except through `ctx.lives`. Optional game-specific armor flavour (nice to have, not required): e.g. show the shield forgive as a bubble effect via `ctx.fx`.

## 4. Levels
Each game has **10 levels**, set by `ctx.speed` (+6%/level, cap 1.8) and `ctx.goal` (+2 every 2 levels). A game may add its own ramp *beyond* that (more enemies, smaller gaps, new hazard at level 4/7/10) using `ctx.level` if exposed — if it is not, read `Session.level` through the def (ask Builder A to expose it; do not fork the engine).

## 5. Definition of Done — for EVERY game
1. File compiles: `npx tsc --noEmit 2>&1 | grep "^src/"` is empty.
2. Registered in `src/quest/games/index.ts` (one line; I own `kits.ts`/`missions.ts`).
3. **Bot passes:** `bash scripts/build-static.sh`, `cd dist-quest && python3 -m http.server 8123 &`, `NODE_PATH=$(npm root -g) node scripts/qa/game-bot.cjs <id>` prints **FINISHED** with no page errors. Implement `Scene.solve()` (returns the point to click/steer toward) and `Scene.dbg()`.
4. Playable on a **phone in portrait** with a thumb: ≥44 px targets, works with touch + keyboard, optional on-screen d-pad (`dpad: true`).
5. A wrong word never softlocks; a round ends in 30–90 s at level 1.
6. Adult-friendly look and tone; no violence beyond cartoon arcade "poof"; no blood; no real trademarks, characters or music; original sprites drawn on canvas (see `draw.ts`).
7. `howto` text ≤ 12 words in each language, written so it is also speakable.
8. 60 fps on a mid phone: no per-frame allocations in hot loops.

## 6. Voice rule (mandatory, from CLAUDE.md)
Any new spoken text (game `name`, `howto`, prompt strings) must go through the voice pipeline: add it where the corpus collects it (`src/quest/spoken.ts` / `corpus.ts`), then run `bun scripts/gen-voice-clips.ts` (adds a draft + manifest line). **Final clips are generated by Builder A on the GPU** — do not hand-record anything. Do not run the full `bun run voice` (it starts a slow CPU pass).

## 7. Working agreement
* Branch `games-b`; commit small; push often: `git push origin games-b`. Commit trailers per the project's attribution rule. No model/tool identifiers in repo files.
* **File ownership:** you own the new game files you create and the 25 existing ones listed above. You do **not** edit: `engine.ts`, `srs.ts`, `store.ts`, `armor.ts`, `kits.ts`, `missions.ts`, `stations.*`, `map.ts`, `spoken.ts` (except adding your own lines), voice scripts, or Builder A's games. If you need an engine change, write it as a request in `docs/REQUESTS-B.md` and carry on.
* Order of work: first make `capsulas` and `defensor` winnable; then the 15 new games in table order; then upgrades. Report progress by updating `docs/HANDOFF-GAMES.md` §8.
* Keep a short log in §8 below: id · status (`todo / built / bot-pass / polished`) · notes.

## 8. Status board (Builder B updates)

**22 December · Clave de colores**  Green slots open physical arches. The Camaleón adds timed shutters and a chase out of the vault. The level-one bot finished 3/3 in 51 seconds. See [the finale report](REVIEW-A-GAMES-REPORT.md#clave-de-colores--camaleón-de-la-mentira).

**22 December · Vigas y Barriles**  The Giant Despair finale now has two hammer latches, a working lift, a broken catwalk and a rescue through three physical drops. The level-one bot finished 7/7 in 76 seconds. See [the finale report](REVIEW-A-GAMES-REPORT.md#vigas-y-barriles--gigante-desesperación).

**21 December · Barriles level 10**  The escape launches a different roller pattern from each deck gate. Fuses, fire lunges and the Giant Despair finale show their attack paths. See [the review report](REVIEW-A-GAMES-REPORT.md) for the original loss, trace correction and replay coverage.

**22 December · Bloques finale**  The Arquitecto de Babel now fights over the original falling-block board. The square foundations, ash drill and crown keyways require powered Spanish deliveries and real row clears. The fresh level-one bot finished 10/10 in 39 seconds with three hearts and no page errors. See [the finale review](REVIEW-A-GAMES-REPORT.md#bloques-de-palabras--arquitecto-de-babel).

**21 December · Bloques**  Ten workshops have different objectives, art and rewards. The Abismo requires an impact, a row clear and a turned placement. A blocked drag or cancelled touch keeps the active piece in play. See [the review report](REVIEW-A-GAMES-REPORT.md) for the controls, campaign and audio checks.

**21 December · Aventura level 10**  Apolión uses a three-part platforming fight with one-way shelves, a Spanish ward that grants a second jump, two wing latches and a timed heart stomp. See [the review report](REVIEW-A-GAMES-REPORT.md#aventura--apolións-broken-bridge).

**21 December · Aventura level 26**  Patrollers leave room to pass under the birds. Gold takeoff lines and mint landing lines mark the crossings. The level-26 loss was reproduced. The updated guided replays cleared with zero flyer hits and pit falls. See [the review report](REVIEW-A-GAMES-REPORT.md) for the remaining damage and device scope.

**21 December · Mesa de estrellas**  Ten pinball cabinets now differ in geometry, look and shot rewards. The level-ten crown changes its moving ward after each seal. Two thumb contacts release independently. See [the review report](REVIEW-A-GAMES-REPORT.md) for touch, physics and playback coverage.

**21 December · Parejas de la Memoria**  Ten Solo rooms have distinct board footprints, optional crests and different match rewards. Card playback queues in selection order. See [the review report](REVIEW-A-GAMES-REPORT.md) for touch, audio and regression coverage.

**21 December · Clave de colores**  Ten vault routes and ward challenges verified in browser tests on `games-b-review`. Physical touch timing remains open. See [the review report](REVIEW-A-GAMES-REPORT.md).

**21 December · El Ahorcado Amable**  Ten playable crossings with touch and keyboard steering. A missed landing keeps the built span and Spanish result. See [the review report](REVIEW-A-GAMES-REPORT.md) for test scope.

**21 December · Pompas de luna**  Safe retry moorings, enemy fire warnings and a short-range guide fix. All 729 level-seven carrier orders now clear in the model. See [the review report](REVIEW-A-GAMES-REPORT.md) for browser coverage.

**21 December · Deletrea**  Ten shelf layouts and gold rope routes now pay only after a correct delivered letter. Escriba del Olvido has two distinct glyph paths and three readable attacks. See [the review report](REVIEW-A-GAMES-REPORT.md).

**21 December · Defensor del Valle**  Ten valleys vary the shelters, terrain, rescue rings and relief rewards. Hunters commit to a marked dive and then slow for a counterattack. Raptor de Peregrinos requires an actual flight through a high rescue ring. See [the review report](REVIEW-A-GAMES-REPORT.md).

**21 December · Comando Palabra**  Ten patrol routes change the bridge collapse, river crossing, wall and train. The named hit opens a marked supply cache. Capitán Tirano uses firing decks, bombardment and opposing crawlers. See [the review report](REVIEW-A-GAMES-REPORT.md).

**21 December · Tuberías y Tortugas**  Ten pipe maps route players and enemies through different deck openings. Bank the named shell into the marked wall for the local valve reward. The final Drain Guardian uses steam shafts, ricocheting shells and a rising flood. See [the review report](REVIEW-A-GAMES-REPORT.md) for touch, audio and campaign checks.

**21 December · Cumbres de jade**  Ten routes and 24 peak maps have reachable starting paths. The first correct rune opens the blue shortcuts and pays the local perk. See [the review report](REVIEW-A-GAMES-REPORT.md) for campaign, touch and audio checks.

**21 December · Vigas y Barriles**  Ten scaffold routes now use different deck elevations, ladders, lifts, exits and prize perks. Barrels remain dangerous on the player's deck and cannot hit through the floor above. See [the review report](REVIEW-A-GAMES-REPORT.md) for seeded damage and touch tests.

**21 December · Aventura del Peregrino**  Thirty-two approaches now use distinct ridges and authored obstacles. The first correct supply pays the local favor. The guide accounts for a low flyer's path before jumping. See [the review report](REVIEW-A-GAMES-REPORT.md) for controls, stage progression and voice checks.

**21 December · Gemas Rompedoras**  Ten arenas now start with distinct wells on both sides. The first charged break in the marked lane pays a local favor. See [the review report](REVIEW-A-GAMES-REPORT.md) for portrait and landscape controls, the Spanish retry and forecast checks.

**21 December · Ordena el Mercado**  Ten market tracks now use different belt geometry, scanners, dock directions and routing rewards. The first correct customer handoff through the marked belt pays the local perk. See [the review report](REVIEW-A-GAMES-REPORT.md) for touch controls and live order playback.

**21 December · Arma la Frase**  Ten harbor layouts and escape routes now differ in bridge positions, cover, patrols and steering. Delivering a correct order after reaching the optional seal earns a local favor. Higher-rank dispatches play the full order at the start. See [the review report](REVIEW-A-GAMES-REPORT.md) for touch and playback results. The spoken order now moves one crate at a time. The mic waits until the radio is silent and releases after pause, replay or permission failure. The level-ten tower now uses radio sweeps, patrol boats and closing gates. Its ferry clears on the Spanish direction call and the last antenna requires a ground relay.

**21 December · Cocina a contrarreloj**  Twenty shift layouts bring different ladder detours and walkways. Stocking the optional pantry and completing the named order earns its kitchen-specific reward. See [the review report](REVIEW-A-GAMES-REPORT.md) for the walkway, animation and voice checks.

**21 December · Campo de pistas**  Ten territories have different hazard contours and safe recommendations. The optional relay awards a local perk after a correct Spanish call. The daily word field retains its spelling layout. See [the review report](REVIEW-A-GAMES-REPORT.md) for the independent solver, touch and radio checks.

**21 December · Galería de chispas**  Twenty rooms use different walls, tool caches and exit positions. Each room awards its original favor for the first correct tool. The first pair of caches can be approached without breaking a relic crate. A wrong pickup leaves the active Spanish order in play. See [the review report](REVIEW-A-GAMES-REPORT.md) for the controls, audio and route audit.

**21 December · Comecocos de Palabras**  Twenty labyrinths use different turns, bypasses and tunnel mouths. The first correct fruit earns its territory's favor. A wrong fruit costs a life and keeps the same Spanish order. See [the review report](REVIEW-A-GAMES-REPORT.md) for routing, input and playback checks.

[Arcade regression](ARCADE-REGRESSION.md) · All 55 games checked through stage ten on games-b-review. Includes independent control and recovery tests, Spanish pack stress tests and scope limits.

**21 December · Conecta y Aprende**  A canceled finger releases only its own wire. Rotation and pause leave the board intact. Continue either partial cable from its loose end. Both selected wires keep their Spanish cues when the train calls. See the [control review](REVIEW-A-GAMES-REPORT.md#conecta--independent-contacts-and-interrupted-cables).

**21 December · Araña del Lisonjero**  Conecta's level-ten guardian uses called-color circuits, a folding web bridge and an insulated final coil. The town keeps its doubled wires, and the encounter preserves all earned Spanish credit. See the [finale review](REVIEW-A-GAMES-REPORT.md#conecta--the-flatterers-web).

**21 December · Parejas daily score**  A completed UTC challenge opens a score card after a full tap. The card offers native Share and Copy on supporting browsers and selectable text on the local phone preview. See the [daily score review](REVIEW-A-GAMES-REPORT.md#parejas--daily-score-sharing).

**21 December · Gemelos de la Apariencia**  The Parejas finale uses vocabulary from the finished room. Match the mirrors, follow the shifting row, then bind each word, picture and recorded echo. See the [finale review](REVIEW-A-GAMES-REPORT.md#parejas--the-twins-of-appearance).

**21 December · Mercader de Almas**  The Bandejas finale calls for a single delivery, an inspected delivery with a timed shutter, and a packed two-item shipment to a moving truck. See the [finale review](REVIEW-A-GAMES-REPORT.md#bandejas--the-merchants-last-order).

**21 December · Ariete de Incredulidad**  Invasores uses named bunker repairs, shell trajectories, a shielded escort, and two emitters that expose a timed core. See the [finale review](REVIEW-A-GAMES-REPORT.md#invasores--the-rams-siege-batteries).

[Historical upgrade review](ARCADE-695.md) · All 695 items indexed across 55 games. [Checks, adaptations and outstanding physical phone review](REVIEW-A-GAMES-REPORT.md).

Follow-up on the historical lists · [Burbujas, retry feedback, directional speech and Conecta bridges](REVIEW-A-GAMES-REPORT.md#shared-recovery-display-and-burbujas-follow-up). All 550 recovery checks include the visible correction and the successful retry.

[A2 passport](ENGAGEMENT-A1.md#a2-follow-up--shared-passport) · All 55 games contribute to shared cards and miles. Checked all 550 stages on two browser layouts.

[Engagement playtest](ENGAGEMENT-A1.md) · 55 games × 10 stages on games-b-review. Browser progression verified on two layouts. Human timing, readability and fun review open.

[Pilgrimage encounters](PILGRIMAGE-BOSSES.md) · 55 chapter finals and 150 regular opponents on games-b-review. See the verification section for browser results. Physical acceptance remains open.

The [third pass](REVIEW-A-GAMES-V2.md) covers 15 game updates and shared streak and recovery changes across 55. Awaiting phone review.

**Second pass · games-b-review · 15 December**

The [mission and mode table](REVIEW-A-GAMES-UPGRADES.md) supersedes the first review for the fifteen transferred games. These are playable builds for review. Owner phone acceptance, the remaining feature requests and the twelve final narrator clips are open.

**18 December · games-b-review**  Gemas now reflects incoming patterns on a color match. Conecta adds rival overpasses, a repair van and width based on spelling. All routes now honor cable width, including the final town and its single bridge. Parejas keeps payouts off the album and mode menu. Invasores stops counterfire when the final fleet falls. Comando clears rocket lock during boss transitions. Píldoras delivers remaining prescriptions after a cure or early exit. Pompas requires a moon bounce to unlock the upper shelf. Each room calls La luna and shows the four letter slots with the next pickup highlighted. Tuberías keeps the six chapters in order through the storm, warns on every flipped enemy and brings the first gust in before the valves open. Frases hands the five escape orders to the driver. Columnas retains color practice. Conecta has two hidden feed swaps, row-by-row flooding and a lower load limit for mixed word families. Módulo carries guided or floor missiles. Píldoras rewards rapid cures and checks the full inlet. Arcoíris requires catching each gem. Simón has a processed duet and harmonized finale. No new spoken lines. Check the existing silla clip. Aventura has eight individual finales and weight-sensitive seesaws. All 32 stages passed the campaign and control checks. See REVIEW-A-GAMES-REPORT.md.

**15-game review · games-b-review · 15 December**

The transferred games aventura, carrera, deletrea, frases, parejas, conecta, bandejas, bloques, columnas, pildoras, gemas, burbujas, barriles, tuberias and comando have individual results in the [review report](REVIEW-A-GAMES-REPORT.md). Bloques now uses a second board in Duelo and tower level six. Its bot finished 10/10 in 39 seconds. Deletrea uses two-axis statue rooms from level three. The real-time bot finished 8/8 in 76 seconds. Frases now carries paired crates on a moving crane. Both browsers cleared ten missions by stacking the first pair. The real-time bot finished 11/11 in 44 seconds. This checkout retains all 55 registry positions. The prior integration snapshot lacked the later local arcade pass. Its restoration is a separate commit. Keep the browser results distinct from hands-on acceptance. Columnas now protects cascades from bonus drops and plays danger music. Gemas reserves rising chain calls for the player. Active stars now carry Spanish placement and timing signals above the controls. Players can cycle through the calls earned from rivals. See the review report for browser checks. Píldoras now warns before adjacent outbreaks and supports queued treatment across ten starting layouts. Carrera now signals before steering and pays two seconds for a clean pass. Auriga’s level-ten circuit keeps an independent rival, physical overtakes, named fuel and the drawbridge. See [the race review](REVIEW-A-GAMES-REPORT.md#carrera--aurigas-storm-circuit). Bloques level seven now marks the full Mantis sweep lane. The matched one-heart recovery passed in both browsers.

**2026-12-15 · games-b** — 15 new games and 25 upgrades. Existing registry positions are unchanged because mission packs depend on the index. The two original failures count once each in the 25.

- A bot pass requires a full goal, lives remaining, and an empty page-error list. Times below are individual level-one samples in Chromium. They include the solver's listening time. Random layouts and human timing vary.
- The static build passed for all 858 vocabulary entries. No TypeScript diagnostics under `src/`. The 22 diagnostics elsewhere matched the base checkout.
- All 40 scenes opened at level 10 in 375 × 667 portrait emulation with hints available. A separate simulation used four seeds, ten speeds and goals, and all four display modes. It exercised 1,600 rounds with synthetic words. That check does not measure rendering or real-device performance.
- Touch input reached one correct answer in each new game. A full touch run of `misiles` saved one play, three stars, 15 coins and a chest across reload. A separate run recovered after a wrong tap and accepted keyboard input.
- Draft narration is staged for Builder A. See `docs/REQUESTS-B.md` for the shared prompt and voice checks. Physical phone performance, target-size audit, final audio and owner play-testing remain open. Keep these rows at `bot-pass` pending those checks.

| id | status | notes |
|---|---|---|
| capsulas | bot-pass | 5/5 in 80s · Ten canyons and three-phase Dragon of the Burden |
| defensor | bot-pass | 3/3 in 79s · Ten landmarks, radar rescues, Pulso nets and final extraction |
| justa | bot-pass | 3/3 in 72s · Ten flight courses, named eggs and the Rider of Envy duel |
| piramide | bot-pass | 3/3 in 73s · 24 peak maps, named runes, disc return and Sphinx ward jumps |
| excava | bot-pass | 3/3 in 50s · Ten tunnel approaches, named supplies, falling armor breaker, aligned pump and lift rescue |
| hamburguesa | bot-pass | 3/3 in 62s · Twenty shifts, falling stack finale, steam lanes and oven-to-door delivery |
| pompas | bot-pass | 3/3 in 56s · Ten lagoon routes, captive volleys, moon lifts, pearl shutters and tide escape |
| arcoiris | bot-pass | 3/3 in 62s · Ten cliff routes, named tide freezes, falling arcs and a physical summit escape |
| nieve | bot-pass | 3/3 in 79s · Ten ice routes, rolling Bear hits, hail cover, snowball ride and avalanche escape |
| selva | bot-pass | 3/3 in 75s · Ten routes with different bridge and waterfall layouts. Three Jaguar phases with a ravine, scanner and elevated final shot. |
| zona | bot-pass | 3/3 in 86s · Ten routes, moving gate rewards and three air-and-ground Ojo phases |
| misiles | bot-pass | 3/3 in 72s, three hearts, no page errors · Ten city routes and the three-phase Lluvia de Azufre finale |
| bombas | bot-pass | 3/3 in 67s · Mecha finale uses timed sparks, thrown chains and a playable escape |
| buscaminas | bot-pass | 3/3 in 50s · Sembrador minefields, Spanish relays and a physical escape |
| adivina | bot-pass | 3/3 in 45s · Two-lock wolf setback, tower movement and illustrated daily chest across ten levels |
| crucigrama | bot-pass | 3/3 in 62s · Crossed streets and a physical Censor finale with Spanish audio |
| flipper | bot-pass | 3/3 in 51s · Physical gear lanes, multiball and sliding escapement |
| ladrillos | bot-pass | Wing returns and protected catches · Level 10 has a continuous three-phase Hammer rally |
| calle | bot-pass | Truck horn and night crossings · Level 10 has sinking rafts, a moving prow and ferry locks |
| serpiente | bot-pass | Length gates and swipe steering · Level 10 keeps the tail through pressure plates and venom lanes |
| empuja | bot-pass | Weighted gates, one-way freight and two-worker workshop · Level 10 has three pushable freight rooms |
| laberinto | bot-pass | 30 layouts and guard recovery · Level 10 adds a patrol, timed portcullises and a prisoner escort |
| simon | bot-pass | Conductor timing and shield recovery · Level 10 adds forward echo, reverse echo and a two-contact chord |
| piedras | bot-pass | Gust forecast and checkpoint retry · Level 10 uses real charge jumps, a tongue sweep and a moving throat |
| escalada | bot-pass | Summit braking and moving flight rings · Level 10 keeps automatic bounces and adds a high spring gap and rockfall |
| carriles | bot-pass | Beam balance and same-fork retries · Level 10 keeps real lanes and adds a closing gate and rival |
| invasores | bot-pass | Ten sectors with distinct fleets, cover and repair powers · three attacks for the Ram of Unbelief · see the [review report](REVIEW-A-GAMES-REPORT.md#invasores-de-palabras--ten-sectors-and-the-ram-of-unbelief--21-december) |
| honda | bot-pass | Ten terraces, fifty structures, local favors and a three-part sling duel · see the [review report](REVIEW-A-GAMES-REPORT.md#honda--the-colossuss-quarry) |
| comecocos | bot-pass | Hunter tactics, live route hints and the three-chamber Night Hunger finale · see the [review report](REVIEW-A-GAMES-REPORT.md#comecocos--the-night-hungers-chase) |
| vuelo | bot-pass | Breathing gates, timed count and the Gavilán storm route · see the [review report](REVIEW-A-GAMES-REPORT.md#vuelo--the-gaviláns-storm-route) |
| ahorcado | bot-pass | Word families, flood retries and Nudo’s three timed crossings · see the [review report](REVIEW-A-GAMES-REPORT.md#ahorcado--the-knots-letter-bridge) |
| escuadron | bot-pass | 3/3 in 46s · Diving escorts, wing rescue, weapon banks and physical extraction |
| meteoros | bot-pass | 3/3 in 66s, three hearts, no page errors · Ten belts and a continuous drift-shooter finale · see the [review report](REVIEW-A-GAMES-REPORT.md#lluvia-de-meteoros--cometa-del-juicio) |
| neon | bot-pass | 3/3 in 66s with three hearts and no page errors · Ten arena layouts and a playable twin-stick Queen finale · see the [review report](REVIEW-A-GAMES-REPORT.md#enjambre-de-neón--reina-de-luz-falsa) |
| aviones | bot-pass | Ten coastlines and a three-part Albatros sortie · see the [review report](REVIEW-A-GAMES-REPORT.md#aviones--the-albatross-carrier-sortie) |
| rayo | bot-pass | 3/3 in 58s · Ten citadel landscapes, live gun modes and plasma through Aguijón’s three phases |
| campanas | bot-pass | 3/3 in 53s, three hearts, no page errors · Ten flight routes and a co-op owl finale with juggling, bombs and extraction |
| modulo | bot-pass | 3/3 in 53s · Ten yards and three-phase Iron Circle |
| tunel | bot-pass | 3/3 in 58s · Ten wells, 30 audio checks and three-phase Abyss Worm |
| ciempies | bot-pass | 3/3 in 59s · Ten gardens and Oruga root, split, bunker key and poison exit |
| columnas | bot-pass | 10/10 in 35s · Ten chambers and an Idol finale built on diagonal circuits, horizontal matches and buried-prism cascades · see the [finale review](REVIEW-A-GAMES-REPORT.md#columnas-de-gemas--el-pozo-del-ídolo) |
| pildoras | bot-pass | 10/10 in 31s · Timed germ actions, audible warnings and the three-part Peste del Rencor finale · see the [warning review](REVIEW-A-GAMES-REPORT.md#píldoras--audible-germ-warnings) |
| gemas | bot-pass | 10/10 in 37s · Steerable called breakers, rival warnings and the Demas finale · see the [steering review](REVIEW-A-GAMES-REPORT.md#gemas--steerable-breakers-and-rival-cues) |
| burbujas | bot-pass | 12/12 in 43s · Ten wells, trajectory rewards, touch cancellation and safe Leviathan hints · see the [review report](REVIEW-A-GAMES-REPORT.md#burbujas--safer-leviathan-approaches) |
| comando | bot-pass | 7/7 in 72s · Ally warnings above, to either side and below the train · see the [grate review](REVIEW-A-GAMES-REPORT.md#comando--scout-warnings-below-the-train) |
