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
Eleven stations in a line (bottom → top). The road has **10 stretches**; stretch *k* joins station *k* to station *k+1*. Beating stretch *k* opens the way on.

| k | from → to (Spanish, as shown) | theme / suggested twist (you may improve — tell the owner) |
|---|---|---|
| 0 | La Ciudad de la Destrucción → El Pantano del Desánimo | escape: burning rooftops/alleys, run + jump basics (tutorial feel, forgiving) |
| 1 | El Pantano del Desánimo → La Puerta Estrecha | swamp: mud pits, sinking logs, stepping stones, bubbles |
| 2 | La Puerta Estrecha → La Casa del Intérprete | thorn hedges, arrows of light, a gate to climb |
| 3 | La Casa del Intérprete → La Cruz | castle halls: moving platforms, levers, secret rooms |
| 4 | La Cruz → La Colina Dificultad | gentle, uplifting; the burden-bundle on the hero's back falls off at the end (a short, joyful level) |
| 5 | La Colina Dificultad → El Palacio Hermoso | steep hill: climbing sections, rolling stones, slopes |
| 6 | El Palacio Hermoso → El Valle de la Humillación | palace garden: sleeping lions (timing/stealth), narrow ledges |
| 7 | El Valle de la Humillación → La Feria de la Vanidad | dark valley, **boss: Apolión** (cartoon dragon; dodge fireballs, use shield; he retreats when beaten) |
| 8 | La Feria de la Vanidad → Los Montes Deleitables | carnival: moving stalls, balloon bounce-pads, jugglers, tempting traps |
| 9 | Los Montes Deleitables → La Ciudad Celestial | snowy peaks then a river crossing; the hardest; glowing finale |

Each stretch has its own palette/parallax background. Make every stretch feel **different** (a new mechanic or hazard each time) but share one control scheme.

## 3. Game design requirements
* **Genre:** side-scrolling run-and-jump platformer (Mario-like feel), with the per-stretch twists above. 60–120 s per stretch for a good player.
* **Feel (this is what makes it fun):** variable-height jump (hold = higher), coyote time (~0.1 s), jump buffering, acceleration/deceleration, stomp bounce,
  squash & stretch, particles, screen-shake on hits, parallax, juicy collectible feedback, readable telegraphing, fair checkpoints (every ~20 s),
  no cheap deaths, no unwinnable states, no dead ends.
* **Difficulty curve:** stretch 0 is trivial for a 7-year-old; stretch 9 is genuinely challenging for an adult. Introduce one new thing per stretch,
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
A one-page design for each of the 10 stretches: layout sketch in text, hazards, new mechanic, set-pieces, secrets, expected duration, difficulty 0–1, boss/finale.

## 5. Technical constraints (hard)
* **TypeScript, no framework, no external libraries, no network, no external assets, no fonts to download** (system font stack). Canvas 2D only.
* Draw everything with code (vector shapes/gradients) — a small consistent art style — **except the hero** (see §7). Target ≤ 250 KB of source.
* **Logical resolution 720 × 1000 (portrait)**; the host letter-boxes/scales the canvas. The top ~175 px is covered by the host's HUD (hearts, progress):
  keep gameplay and your own HUD below it, or draw nothing important there.
* 60 fps on an iPhone 11 / mid Android (frame < 8 ms); fixed-timestep physics (e.g. 120 Hz) with interpolation; no per-frame allocations in hot loops.
* Deterministic: same `seed` + same inputs ⇒ same level. The generator must guarantee **every level is completable**: provide a physics-based reachability check
  or a bot, and a test that runs **10 stretches × 50 seeds** and fails on any unwinnable level. State the jump physics numbers (max jump height/distance) and keep
  every gap/step within 75% of them.
* All visible Spanish text must be (a) listed in `STRINGS` (§6) and (b) spoken via `host.speak()`. **Assume some players cannot read:** use icons, pictures and
  speech for everything; text is only a backup. No English on screen (the host adds English glosses itself).
* Sound: do not ship audio. Call `host.sfx(name)` with: `good | bad | pop | flip | tick | win | jump`.
* Pause/resume/destroy must be clean (no leaks, remove all listeners).

## 6. The contract (the host integrates this — keep it exactly)
```ts
export type SfxName = "good" | "bad" | "pop" | "flip" | "tick" | "win" | "jump";
export interface RoadConfig {
  stretch: number;                 // 0..9
  seed: number;                    // deterministic level generation
  difficulty: number;              // 0..1, the host may nudge it per child
  fromEs: string; toEs: string;    // station names, for banners
  help: { lives: number; shield: number; revive: number; hints: number; enemySlow: number /* 0.7..1 */; coinBonus: number /* 1..2 */ };
  hero: { stage: number /* 1..10 */; gender: "boy" | "girl"; sprite?: HTMLImageElement | null /* painted standing figure, see §7 */ };
  words?: Array<{ es: string; en: string; emoji: string }>;   // optional learning pick-ups
  host: { speak(es: string): void; sfx(name: SfxName): void };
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

## 7. The hero
The hero is a painted character (10 stages, rags → golden armor). The host supplies one transparent PNG/WebP **front-facing standing figure** (`cfg.hero.sprite`).
Draw him walking/jumping by transforming that single image (bob, tilt, squash/stretch, flip for direction) with a small vector shadow — this must look good.
Also implement a **vector fallback hero** (simple, charming) used when `sprite` is null (e.g. the girl art does not exist yet). Keep the hitbox independent of the art.
(Better: if you want proper side-view animation frames, list exactly which poses you need and the owner will generate them — walk A/B, jump, hurt, victory.)

## 8. Milestones — stop and show the owner after each
1. **M1 Feel:** stretch 0 playable in `demo.html`: movement, jump, enemies, coins, checkpoints, win/lose, mobile controls. The owner plays it and approves the feel.
2. **M2 Systems:** all mechanics/hazards/power-ups/boss, help perks, stars, `state()`, bot + 500-level solvability test.
3. **M3 Content:** all 10 stretches, themes/backgrounds, difficulty curve, set-pieces, secrets.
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
