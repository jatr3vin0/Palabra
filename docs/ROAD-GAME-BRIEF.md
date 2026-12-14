# Brief: build "El Camino" — the playable road for Palabra

Paste everything below into the other LLM (OpenAI). It is written so that what comes back can be integrated into the Palabra app without rework.

---

## 0. Your role
You are a senior game developer (2D platformers / arcade, mobile web). You will design and build **the road game** of Palabra, a free, family-friendly,
Spanish-learning game themed on *The Pilgrim's Progress*. First ask the owner the questions in §9, write a one-page design per stretch (§4) and get a "go",
then build in the milestones of §8. Do not start coding before you have the owner's answers.

## 1. What the owner wants (their words)
* "The path should be a game too — **having to go forward, very entertaining, avoiding obstacles**… I'd prefer **Mario style**… arcade style. Very engaging."
* "On the path I wanted it to be playable, and **they have to beat the level to get to the next station**. I want the path to be **just as fun and challenging**."
* "Each pit stop (the Evangelist, Obstinate, …) is a destination." (Destinations are separate games already built; the road is what connects them.)
* Players are 7-year-olds up to teens and adults. It must be fun for adults too, not babyish, and fair for children.
* Original art only. **No Nintendo (or other) characters, sprites, names or music.** Family-friendly: no blood, no gore; enemies bonk/bounce away; a boss retreats.

## 2. The world
The journey has **41 stations** in one required route (11 classic places + 30 new ones from *The Pilgrim's Progress*, Parts I and II), so the road has **40 stretches**;
stretch *k* joins station *k* to station *k+1*. Beating stretch *k* opens the way on. **Every stretch is at least 2 minutes for a good player → 80+ minutes of road in total**
(the stations have their own lesson games; the road is the platformer-style game between them).
Each stretch is themed by the landscape of the station it leads **to** (its column below is the look of the destination; draw the road *approaching* it, ending at a small gate/landmark of it).
Make the 40 stretches feel different (a new hazard, rhythm or set-piece every time; recurring themes may return with a twist) but keep one control scheme.

| k | from → to | landscape to evoke (destination) |
|---|---|---|
| 0 | La Ciudad de la Destrucción → El Campo del Evangelista | A windblown field outside the city walls, a single light on the horizon |
| 1 | El Campo del Evangelista → El Pantano del Desánimo | Mud, bubbles and sinking logs |
| 2 | El Pantano del Desánimo → La Aldea de la Moralidad | Whitewashed cottages and tidy lanes |
| 3 | La Aldea de la Moralidad → El Monte Sinaí | Bare mountainside, thunderclouds, a rock face looming over the path |
| 4 | El Monte Sinaí → La Puerta Estrecha | Thorn hedges and a narrow gate with a light |
| 5 | La Puerta Estrecha → La Casa del Intérprete | Warm castle halls, many rooms |
| 6 | La Casa del Intérprete → La Sala del Polvo | Dark parlour; every sweep sends dust into shafts of sunlight |
| 7 | La Sala del Polvo → El Cuarto de Pasión y Paciencia | Small room, two chairs, bright treasures and empty wrappings |
| 8 | El Cuarto de Pasión y Paciencia → El Fuego tras el Muro | Rock-hewn hearth chamber with a hidden passage behind the fire |
| 9 | El Fuego tras el Muro → El Baño del Jardín | Open-air washing pool, tiled steps, rippling water |
| 10 | El Baño del Jardín → El Cuarto del Hombre del Rastrillo | Cramped room of straw and debris, a crown above the solitary worker |
| 11 | El Cuarto del Hombre del Rastrillo → El Camino del Muro de la Salvación | Long lane between high stone walls, leading to the Cross |
| 12 | El Camino del Muro de la Salvación → La Cruz | A green rise, a cross, light |
| 13 | La Cruz → La Hondonada de los Tres Durmientes | Quiet grassy hollow, three sleeping figures, chains in the grass |
| 14 | La Hondonada de los Tres Durmientes → La Colina Dificultad | Steep switchbacks and slopes |
| 15 | La Colina Dificultad → El Cenador de la Colina | Leafy shelter built into a switchback, a bench overlooking the climb |
| 16 | El Cenador de la Colina → El Paso del Gigante Maul | Broken ravine for Maul's encounter with Great-heart |
| 17 | El Paso del Gigante Maul → El Paso de los Leones Encadenados | Narrow moonlit causeway between the lions, the gatekeeper's lantern ahead |
| 18 | El Paso de los Leones Encadenados → El Palacio Hermoso | Palace with pillars and gold roofs |
| 19 | El Palacio Hermoso → El Valle de la Humillación | Dark valley, Apollyon |
| 20 | El Valle de la Humillación → El Valle de Sombra de Muerte | Dark trail between a bog and a sheer drop, safe patches in the fog |
| 21 | El Valle de Sombra de Muerte → La Cueva a la Salida del Valle | Weathered cave, broken stonework, first daylight |
| 22 | La Cueva a la Salida del Valle → La Posada de Gayo | Warm roadside inn, long supper table, hearth, sleeping lofts |
| 23 | La Posada de Gayo → La Feria de la Vanidad | Carnival of stalls and banners |
| 24 | La Feria de la Vanidad → El Tribunal de la Feria | Courtroom with tiered wooden benches and the judge's oversized seat |
| 25 | El Tribunal de la Feria → La Casa de Mnasón | Quiet guesthouse reached through close-set streets and a small courtyard |
| 26 | La Casa de Mnasón → La Mina de Plata de Demas | Silver-veined excavation with timber supports, glitter from below |
| 27 | La Mina de Plata de Demas → El Pilar de Sal | Solitary white pillar on an exposed roadside, salt crust and pale stones |
| 28 | El Pilar de Sal → El Río de Dios | Clear gentle water bordered by fruit trees and grassy banks |
| 29 | El Río de Dios → El Prado del Atajo | Lush meadow entered over a stile; rain floods the low path |
| 30 | El Prado del Atajo → El Castillo de la Desesperación | Barred stone keep, dungeon corridor, the lock opened by the Key of Promise |
| 31 | El Castillo de la Desesperación → Los Montes Deleitables | Snowy peaks and shepherds |
| 32 | Los Montes Deleitables → El Precipicio del Error | Jagged cliff high in the mountains, broken ledges far below |
| 33 | El Precipicio del Error → Las Tumbas del Monte Cautela | Fog-covered hillside of tombs and winding paths |
| 34 | Las Tumbas del Monte Cautela → La Encrucijada del Adulador | Two equally inviting roads; a concealed net drops across one |
| 35 | La Encrucijada del Adulador → La Tierra Encantada | Sleepy woodland, still air, heavy mist, a path fading away |
| 36 | La Tierra Encantada → El Cenador del Perezoso | Secluded vine-covered shelter arranged to make travellers want to sleep |
| 37 | El Cenador del Perezoso → Los Jardines de Beulah | Flowering gardens and orchards, first clear view of the Celestial City |
| 38 | Los Jardines de Beulah → El Río de la Muerte | Wide dark crossing, moving water, the city's lights on the far bank |
| 39 | El Río de la Muerte → La Ciudad Celestial | Golden gates and light |

Difficulty over the whole road: stretches 0–7 gentle (a 7-year-old can finish them), 8–19 moderate, 20–31 demanding, 32–39 hard; bosses at stretches leading to Gigante Maul (k=17), Apolión (k=20), the Castillo de la Desesperación (k=31) and the final river (k=39).
Repeating landscapes (rivers, mountains, fog, caves, gardens) must each get their own twist — not a palette swap.

## 3. Game design requirements
* **Genre:** side-scrolling run-and-jump platformer (Mario-like feel), with the per-stretch twists above. 60–120 s per stretch for a good player.
* **Feel (this is what makes it fun):** variable-height jump (hold = higher), coyote time (~0.1 s), jump buffering, acceleration/deceleration, stomp bounce,
  squash & stretch, particles, screen-shake on hits, parallax, juicy collectible feedback, readable telegraphing, fair checkpoints (every ~20 s),
  no cheap deaths, no unwinnable states, no dead ends.
* **Difficulty curve:** stretch 0 is trivial for a 7-year-old; stretch 39 is genuinely challenging for an adult (see the curve in §2). Introduce one new thing per stretch,
  then combine. Provide a numeric difficulty table (§6 config `difficulty`).
* **Content per stretch:** coins; 3 hidden "light shards" (secrets); 5+ enemy/hazard types across the game (gentle "bichos", thorns, mud, falling stones, fire);
  power-ups (shield bubble, magnet, speed shoes, star); set-pieces + procedurally assembled chunks (seeded, deterministic).
* **Stars (returned to the host):** ★ finish · ★★ finish with ≥70% of coins · ★★★ all 3 light shards and ≤1 death.
* **Help perks (play help only, never the learning score):** the host passes `help` (extra lives, shield hits that are forgiven, one-time revive, hint arrows,
  slower enemies, coin multiplier). The game must honour them. **Never scale the hero's own speed or jump with `enemySlow`** (it would make gaps impossible).
* **Spanish on the road is secondary** (the stations teach). Optional, light: collectible "palabra" tokens that pop up a **picture + the spoken word**
  (from `cfg.words`) — a learning moment, never a quiz that blocks progress.
* **Controls (mobile first):** portrait; big on-screen controls (left/right + JUMP, hit areas ≥ 72 logical px, thumb zones), plus keyboard (arrows/WASD + space).
  Expose input setters so the host can draw its own buttons (§6). Support multi-touch (move + jump together).

## 4. Deliverable per stretch (write first)
A one-page design for each of the 40 stretches: layout sketch in text, hazards, new mechanic, set-pieces, secrets, expected duration, difficulty 0–1, boss/finale.

## 5. Technical constraints (hard)
* **TypeScript, no framework, no external libraries, no network, no external assets, no fonts to download** (system font stack). Canvas 2D only.
* Draw everything with code (vector shapes/gradients) — a small consistent art style — **except the hero** (see §7). Target ≤ 250 KB of source.
* **Logical resolution 720 × 1000 (portrait)**; the host letter-boxes/scales the canvas. The top ~175 px is covered by the host's HUD (hearts, progress):
  keep gameplay and your own HUD below it, or draw nothing important there.
* 60 fps on an iPhone 11 / mid Android (frame < 8 ms); fixed-timestep physics (e.g. 120 Hz) with interpolation; no per-frame allocations in hot loops.
* Deterministic: same `seed` + same inputs ⇒ same level. The generator must guarantee **every level is completable**: provide a physics-based reachability check
  or a bot, and a test that runs **40 stretches × 25 seeds** and fails on any unwinnable level. State the jump physics numbers (max jump height/distance) and keep
  every gap/step within 75% of them.
* All visible Spanish text must be (a) listed in `STRINGS` (§6) and (b) spoken via `host.speak()`. **Assume some players cannot read:** use icons, pictures and
  speech for everything; text is only a backup. No English on screen (the host adds English glosses itself).
* Sound: do not ship audio. Call `host.sfx(name)` with: `good | bad | pop | flip | tick | win | jump`.
* Pause/resume/destroy must be clean (no leaks, remove all listeners).

## 6. The contract (the host integrates this — keep it exactly)
```ts
export type SfxName = "good" | "bad" | "pop" | "flip" | "tick" | "win" | "jump";
export interface RoadConfig {
  stretch: number;                 // 0..39
  seed: number;                    // deterministic level generation
  difficulty: number;              // 0..1, the host may nudge it per child
  fromEs: string; toEs: string;    // station names, for banners
  toLandscape: string;             // the visual description of the destination (§2), to theme the stretch
  isBoss: boolean;
  help: { lives: number; shield: number; revive: number; hints: number; enemySlow: number /* 0.7..1 */; coinBonus: number /* 1..2 */ };
  hero: { stage: number /* 1..10 */; gender: "boy" | "girl"; sprite?: HTMLImageElement | null /* painted standing figure, see §7 */ };
  words?: Array<{ es: string; en: string; emoji: string }>;   // optional learning pick-ups
  host: {
    speak(es: string): void;                 // speak a Spanish line (every line you speak must be in STRINGS, see §6b)
    sfx(name: SfxName): void;
    /** The learning engine's next words for this moment (due and failed words first, new ones paced in). Call whenever a pickup, sign, gate or enemy needs a word. */
    nextWords(n: number): Array<{ id: string; es: string; en: string; emoji: string }>;
    /** Tell the engine what happened to a word: true = the player got it right, false = wrong, null = only shown/heard (no scoring). */
    report(id: string, correct: boolean | null): void;
  };
}
export interface RoadResult {
  win: boolean; stars: 0 | 1 | 2 | 3; coins: number; shards: number; deaths: number; seconds: number; wordsHeard: string[];
}
export interface RoadGame {
  start(): void; pause(): void; resume(): void; destroy(): void;
  setScale(cssPixelsPerLogical: number): void;
  input: { setLeft(v: boolean): void; setRight(v: boolean): void; setJump(v: boolean): void; setDown(v: boolean): void };
  state(): { lives: number; maxLives: number; progress: number /* 0..1 along the stretch */; coins: number; shards: number };   // host HUD reads this ~10×/s
}
export function createRoadGame(canvas: HTMLCanvasElement, cfg: RoadConfig, onDone: (r: RoadResult) => void): RoadGame;
export const STRINGS: string[];   // every Spanish line the game can display or speak, nothing else
```

### 6b. Practice words and the F5 voice file (READ THIS)
* **Words:** the player practises Spanish *while* running. The words come from the file `words-1000.json` (a 1,000-word practice list in 10 tiers of ~100, A1 → B2; see Appendix A).
  Stretch *k* uses tier `floor(k/4)+1` — about 25 new words per stretch — **plus whatever the engine says is due** (via `host.nextWords(n)`, never your own random choice).
  In the standalone `demo.html`, implement `host.nextWords/report` with a small mock that serves the tier's words from `words-1000.json` and logs reports.
* **How words appear (your design, guided by these rules):** picture first — a word token shows its picture (`emoji`) and is **spoken when touched** (`host.speak(es)` then `host.report(id, null)`);
  later words can be asked lightly (pick the matching picture at a signpost / door / enemy; `host.report(id, true|false)`). Wrong answers never block progress and never cost more than a hint:
  the word simply comes back later (the engine handles that). Hearing and seeing come before reading; the written word is a backup.
* **Spoken text hand-off (the owner will put it through the F5 voice):** deliver ONE file named exactly **`STRINGS.json`** at the root of the folder: a flat JSON array of every Spanish
  line the game can show or speak *other than* the practice words (banners, hints, "¡Muy bien!", boss lines, UI). Put a line at the very top of `README.md`: "**Voice lines: STRINGS.json**".
  `npm run strings` regenerates it from the source, and `npm run check:strings` must fail if the source contains a Spanish string literal that is not in `STRINGS.json`.

## 7. The hero
The hero is a painted character (10 stages, rags → golden armor). The host supplies one transparent PNG/WebP **front-facing standing figure** (`cfg.hero.sprite`).
Draw him walking/jumping by transforming that single image (bob, tilt, squash/stretch, flip for direction) with a small vector shadow — this must look good.
Also implement a **vector fallback hero** (simple, charming) used when `sprite` is null (e.g. the girl art does not exist yet). Keep the hitbox independent of the art.
(Better: if you want proper side-view animation frames, list exactly which poses you need and the owner will generate them — walk A/B, jump, hurt, victory.)

## 8. Milestones — stop and show the owner after each
1. **M1 Feel:** stretch 0 playable in `demo.html`: movement, jump, enemies, coins, checkpoints, win/lose, mobile controls. The owner plays it and approves the feel.
2. **M2 Systems:** all mechanics/hazards/power-ups/bosses, help perks, stars, `state()`, bot + 1,000-level solvability test.
3. **M3 Content:** all 40 stretches, themes/backgrounds, difficulty curve, set-pieces, secrets.
4. **M4 Polish + hand-off:** performance pass, `STRINGS.json`, README (how to run, build, tune difficulty), the contract exactly as in §6.

## 9. Ask the owner first (≤ 10 minutes)
1. Camera: pure side-scroller, or add vertical sections (climbing the hill)? Reference games they love (feel, not assets)?
2. How long should a stretch take? How forgiving: lives per stretch, checkpoints?
3. Bosses/finales: only Apolión, or a mini-boss at the end of several stretches?
4. Should collecting Spanish "palabra" tokens exist at all on the road, or none?
5. Any must-have set-pieces from the book (Slough of Despond sinking, Hill Difficulty, Lions, Vanity Fair, River of Death)?
6. Tone for failure (falling in mud, thorns): comic and gentle — confirm.

## 10. Hand-off package
A single folder `road-game/`: `src/*.ts`, `demo.html` (playable: stretch selector 1–10, seed box, help-perk toggles, a "bot plays it" button), `STRINGS.json`,
`README.md`, `tests/` (solvability), and a `CHANGELOG.md`. It must build with one command and run with no server beyond static files.

## Appendix A — the practice word list
`words-1000.json` (also `words-1000.csv`): `{ id, rank, es, en, emoji, tier 1..10, band A1|A2|B1|B2, stretches:[k…] }`, ordered easiest → hardest, picturable and everyday first
(A1 tiers 1–2, A2 tiers 3–4, B1 tiers 5–7, B2 tiers 8–10). It is a sample of the app's 5,000-word curriculum; the real words at run time come from `host.nextWords`.
Pictures are emoji (draw them as text on the canvas). Every word already has its voice clip in the app, so these words do NOT go in `STRINGS.json`.
