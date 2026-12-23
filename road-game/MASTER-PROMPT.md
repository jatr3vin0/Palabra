# Master prompt — Build “El Camino,” the playable road for Palabra

## Armor on the road

**Playable edition.** Stretches 0–12 use the basic pilgrim in rags. Stretches 13–39 use the animated boy in white. He starts bareheaded. Eight optional helmet tiers follow his movement and have no effect on scores, lives or collisions. All 40 stretches work without equipment. See the [asset guide](design-art/Asset-guide.md).

**Host integration plan.** The Cross story unlocks the Armory in the host. Read saved gear and perk totals independently from the artwork. See [ARMOR.md](ARMOR.md) for planned effects.

## 0. Your role

You are a senior game developer specializing in platformers, arcade controls and mobile web. Design and build **the road game** of Palabra, a free, family-friendly Spanish-learning game themed on John Bunyan’s *The Pilgrim’s Progress*, Parts I and II. The road connects the existing lesson games. The player beats a stretch to reach the next lesson.

The owner’s answers are recorded in §9. The 40 redesigned stretches and eight world maps are documented in [STRETCH-DESIGNS.md](STRETCH-DESIGNS.md). Review the revised designs and show the owner each milestone before proceeding to the next. When a design change needs the owner’s input, ask before implementing it.

## 1. What the owner wants

- “The path should be a game too” and should be entertaining enough to play for its own sake. Players move forward, make choices, avoid hazards, break crates, find secrets and master each stretch to advance.
- The owner likes the **behind-the-character** view for forward-running sections and the **side-scrolling** view for more intricate, layered maps. Use both. Take inspiration from how classic Crash and Mario platformers vary camera, exploration and world structure. Build original Bunyan settings, layouts, mechanics in combination, characters, art and sounds.
- Each lesson stop is a destination. The 40 playable stretches are the road between the 41 stops.
- The audience runs from age seven through adults. The first stretch is the easiest of the entire game. Give it a gentle required route and optional crates, springs and secret routes. Grow the challenge gradually through later worlds.
- Keep the tone inviting and comic. A fall is a quick restart, enemies bonk or bounce away and bosses retreat. Use original art and the host-supplied pilgrim.

## 2. The world

The road has **41 stations and 40 playable stretches**. Stretch `k` joins station `k` to `k+1`. Keep the main lesson sequence in order. Each stretch evokes the environment of its destination, then ends at its recognizable entrance or landmark.

Use **15 depth-view stretches** and **25 side-scrolling stretches**. Most depth-view sections use a behind-the-character camera in Canvas 2D. Authored segments change how the player travels, including slow exploration, timed rafts, visibility pockets, vehicles, front-facing chases and readable route splits. Side-scrolling levels use original room layouts, alternate heights, climbs, doors, lifts, tunnels and shortcuts. Portrait is preferred for steep climbs. Landscape gives a wider view of forward and horizontal travel. Support rotation without forcing it or resetting the run.

Group the route into eight playable overworld maps. Completed stretches can be revisited. Author unlockable shortcuts, purchasable or earned aids, a small inventory, conditional connections and optional encounters with predictable recovery. Side tracks rejoin at the named lesson stops or at the start of the current deck.

| World | Stretches | Map structure |
|---|---:|---|
| La Huida | 0–4 | City, field, swamp, village, mountain and gate. A cottage supply loop rejoins at the village. |
| Las Salas del Intérprete | 5–9 | A building cutaway with rooms on several floors. A courtyard lift reconnects cleared areas. |
| La Cruz y la Colina | 10–14 | Low chambers open into the Cross, a grassy hollow and two winding approaches up the hill. |
| El Palacio y los Gigantes | 15–19 | Two navigable ridge levels around the lion pass and palace. A cleared span reconnects overlooks. |
| De la Sombra a la Feria | 20–24 | Safe lights and an inn anchor a shadow route that opens into the Fair and courtroom. |
| Las Tentaciones del Camino | 25–29 | Guesthouse lanes, mine sidings, salt passes, orchard islands and meadow paths. |
| El Castillo y los Montes | 30–34 | A prison valley and a snowy mountain tier. Cleared lookout points open a switchback shortcut. |
| La Última Jornada | 35–39 | Misty woodland, a shelter, Beulah, the river crossing and the golden gates. |

| k | From → to | Camera | Destination landscape |
|---:|---|---|---|
| 0 | La Ciudad de la Destrucción → El Campo del Evangelista | Behind the character | A windblown field outside the city walls, a single light on the horizon |
| 1 | El Campo del Evangelista → El Pantano del Desánimo | Behind the character | Mud, bubbles and sinking logs |
| 2 | El Pantano del Desánimo → La Aldea de la Moralidad | Side-scrolling | Whitewashed cottages and tidy lanes |
| 3 | La Aldea de la Moralidad → El Monte Sinaí | Side-scrolling | Bare mountainside, thunderclouds, a rock face looming over the path |
| 4 | El Monte Sinaí → La Puerta Estrecha | Behind the character | Thorn hedges and a narrow gate with a light |
| 5 | La Puerta Estrecha → La Casa del Intérprete | Side-scrolling | Warm castle halls, many rooms |
| 6 | La Casa del Intérprete → La Sala del Polvo | Side-scrolling | Dark parlour; every sweep sends dust into shafts of sunlight |
| 7 | La Sala del Polvo → El Cuarto de Pasión y Paciencia | Side-scrolling | Small room, two chairs, bright treasures and empty wrappings |
| 8 | El Cuarto de Pasión y Paciencia → El Fuego tras el Muro | Side-scrolling | Rock-hewn hearth chamber with a hidden passage behind the fire |
| 9 | El Fuego tras el Muro → El Baño del Jardín | Side-scrolling | Open-air washing pool, tiled steps, rippling water |
| 10 | El Baño del Jardín → El Cuarto del Hombre del Rastrillo | Side-scrolling | Cramped room of straw and debris, a crown above the solitary worker |
| 11 | El Cuarto del Hombre del Rastrillo → El Camino del Muro de la Salvación | Behind the character | Long lane between high stone walls, leading to the Cross |
| 12 | El Camino del Muro de la Salvación → La Cruz | Side-scrolling | A green rise, a cross, light |
| 13 | La Cruz → La Hondonada de los Tres Durmientes | Side-scrolling | Quiet grassy hollow, three sleeping figures, chains in the grass |
| 14 | La Hondonada de los Tres Durmientes → La Colina Dificultad | Side-scrolling | Steep switchbacks and slopes |
| 15 | La Colina Dificultad → El Cenador de la Colina | Side-scrolling | Leafy shelter built into a switchback, a bench overlooking the climb |
| 16 | El Cenador de la Colina → El Paso del Gigante Maul | Side-scrolling | Broken ravine for Maul's encounter with Great-heart |
| 17 | El Paso del Gigante Maul → El Paso de los Leones Encadenados | Behind the character | Narrow moonlit causeway between the lions, the gatekeeper's lantern ahead |
| 18 | El Paso de los Leones Encadenados → El Palacio Hermoso | Side-scrolling | Palace with pillars and gold roofs |
| 19 | El Palacio Hermoso → El Valle de la Humillación | Behind the character | Dark valley, Apollyon |
| 20 | El Valle de la Humillación → El Valle de Sombra de Muerte | Behind the character | Dark trail between a bog and a sheer drop, safe patches in the fog |
| 21 | El Valle de Sombra de Muerte → La Cueva a la Salida del Valle | Side-scrolling | Weathered cave, broken stonework, first daylight |
| 22 | La Cueva a la Salida del Valle → La Posada de Gayo | Side-scrolling | Warm roadside inn, long supper table, hearth, sleeping lofts |
| 23 | La Posada de Gayo → La Feria de la Vanidad | Behind the character | Carnival of stalls and banners |
| 24 | La Feria de la Vanidad → El Tribunal de la Feria | Side-scrolling | Courtroom with tiered wooden benches and the judge's oversized seat |
| 25 | El Tribunal de la Feria → La Casa de Mnasón | Side-scrolling | Quiet guesthouse reached through close-set streets and a small courtyard |
| 26 | La Casa de Mnasón → La Mina de Plata de Demas | Behind the character | Silver-veined excavation with timber supports, glitter from below |
| 27 | La Mina de Plata de Demas → El Pilar de Sal | Behind the character | Solitary white pillar on an exposed roadside, salt crust and pale stones |
| 28 | El Pilar de Sal → El Río de Dios | Side-scrolling | Clear gentle water bordered by fruit trees and grassy banks |
| 29 | El Río de Dios → El Prado del Atajo | Behind the character | Lush meadow entered over a stile; rain floods the low path |
| 30 | El Prado del Atajo → El Castillo de la Desesperación | Side-scrolling | Barred stone keep, dungeon corridor, the lock opened by the Key of Promise |
| 31 | El Castillo de la Desesperación → Los Montes Deleitables | Side-scrolling | Snowy peaks and shepherds |
| 32 | Los Montes Deleitables → El Precipicio del Error | Side-scrolling | Jagged cliff high in the mountains, broken ledges far below |
| 33 | El Precipicio del Error → Las Tumbas del Monte Cautela | Side-scrolling | Fog-covered hillside of tombs and winding paths |
| 34 | Las Tumbas del Monte Cautela → La Encrucijada del Adulador | Behind the character | Two equally inviting roads; a concealed net drops across one |
| 35 | La Encrucijada del Adulador → La Tierra Encantada | Behind the character | Sleepy woodland, still air, heavy mist, a path fading away |
| 36 | La Tierra Encantada → El Cenador del Perezoso | Side-scrolling | Secluded vine-covered shelter arranged to make travellers want to sleep |
| 37 | El Cenador del Perezoso → Los Jardines de Beulah | Behind the character | Flowering gardens and orchards, first clear view of the Celestial City |
| 38 | Los Jardines de Beulah → El Río de la Muerte | Behind the character | Wide dark crossing, moving water, the city's lights on the far bank |
| 39 | El Río de la Muerte → La Ciudad Celestial | Side-scrolling | Golden gates and light |

**Difficulty curve.** Stretches 0–7 are gentle, 8–19 moderate, 20–31 demanding and 32–39 hard. Increase the required challenge gradually, with occasional breathing room between set pieces. Maul is on **16**, Apolión on **19**, the Castle of Desesperación encounter on **30**, the river crossing on **38**, and the golden-gate finale on **39**.

## 3. Game design requirements

- **Duration.** Every main route takes **at least two minutes** for a good player. Added time should come from route decisions and authored play. The full road is at least 80 minutes, plus the station lessons.
- **Feel.** Use variable-height jumps, coyote time around 0.1 s, jump buffering, acceleration, stomp bounce, squash and stretch, particles, restrained screen shake, parallax and readable cues. The existing La huida prototypes demonstrate double jump, slam, crate breaking and spring crates. Keep those moves optional on the opening stretch’s main route. Later stretches may combine moves the player has already learned.
- **World and level variation.** Use a new mechanic, obstacle rhythm, or set piece in each stretch. Alternate broad running, timed crossings, short chambers, vertical routes and layered map transitions. Consider liftable crates or produce, charge jumps on selected routes, locked side rooms with a visible release, alternate versions of a room, currents, slippery surfaces, conveyor lifts and late-world multi-stage set pieces. Every chapter should change how the player navigates.
- **Secrets and fairness.** Place coins and three hidden light shards in each stretch. Provide fair restart lanterns roughly every 20 seconds and just before major encounters. A station is a lesson destination. A lantern is an in-level restart. Keep a safe landing, a route back from detours and a clear way forward. Use seeded assembly with authored set pieces.
- **Hazards and power-ups.** Use at least five distinct hazard or enemy types across the road, such as bichos, thorns, mud, stones and fire. Provide shield bubble, magnet, speed shoes and star power-ups. Main routes must be completable with the base moves.
- **Stars.** Return ★ for finishing, ★★ for finishing with at least 70% of collectible course coins, or ★★★ for finishing with all three shards and at most one death. The three-star condition takes precedence. Coin multipliers increase awarded coins and leave the collection percentage based on actual course pickups.
- **Play help.** Honor host-supplied lives, shield hits, up to three fall rescues, hints, enemy slowdown and coin multiplier. Help never changes the learning score. `enemySlow` affects enemies only. The hero’s normal run and jump physics stay consistent.
- **Phone controls.** In the forward-view demo, the pilgrim moves forward automatically. Use a button-free playfield. Drag anywhere to steer, tap anywhere to jump, tap again in midair for a double jump, and swipe down to slam or brake. Support a second finger tapping while the first steers. On side-scrolling stages, use left/right movement, Jump and contextual Down. Keep touch targets at least 72 logical px. Place them in raised thumb zones above browser and device insets, with space between buttons. Support a steering finger and a jump finger at the same time. Prevent text selection and copy callouts during play. Fit both dimensions of the iPhone’s visible embedded browser viewport and keep the start, pause and sound controls inside it. A rotation must preserve progress, lives and pickups.
- **Laptop controls.** Left/Right or A/D for movement, Space to jump, Down or S for brake, slam or contextual action, Escape to pause. Keep keyboard controls available in both camera styles. Support tab focus, pointer input for choice prompts, and host input setters.
- **Spanish.** Make vocabulary visible, audible and playable. See §6b for all 976 words, the 100 challenge designs, recall behavior and scoring.

## 4. Write first — one page per stretch

Use the [redesigned stretch and world map plans](STRETCH-DESIGNS.md). Each stretch needs its camera, text map, hazards, mechanic, authored sequence, three secrets, duration, difficulty from 0 to 1, destination, vocabulary placement and boss or finale where applicable. Each chapter map needs the required route, optional branches with rejoin points and at least one meaningful action or route decision. Prototype a room blockout and a depth section before adding art. Bring revisions that change the owner’s intent back for review.

## 5. Technical constraints

- TypeScript, no framework, no external runtime libraries, no external asset or font downloads, and no game-side calls to remote APIs. The standalone build can serve static files. Canvas 2D renders the game. Use the system font stack.
- Draw original environments, effects and fallback heroes with code. The supplied hero is the exception for character imagery. Target at most 250 KB of game source. Treat the demo vocabulary fixture as data.
- The host’s logical portrait view is **720 × 1000**. Keep gameplay and important overlays below the host HUD’s top 175 logical px. A responsive standalone view can frame more of the scene sideways. Camera framing and screen size leave collisions, difficulty and physics unchanged.
- Target 60 fps on iPhone 11 and mid-range Android. Aim for under 8 ms render/update work per frame. Use fixed-step physics, such as 120 Hz, with interpolation and avoid per-frame allocation in hot loops.
- Make generation deterministic for the same seed and inputs. Verify reachability with physics or a bot over **40 stretches × 25 seeds**, failing on unwinnable levels. Document actual jump heights and distances. Keep mandatory gaps and steps within 75% of the applicable tested movement envelope, including moving surfaces and combined rise and run.
- Use the standalone runner and the integrated host through their normal entry points. Test touch, concurrent jump and steering, long presses, short embedded viewports, rotation, keyboard, and pause/resume/destroy cleanup. Remove listeners and timers when the instance is destroyed.
- Use Spanish only for on-screen game copy. Use pictures, icons and speech as the primary communication. Scripted Spanish belongs in `STRINGS` and the F5 handoff. Live practice words are voiced through the host using their existing clips.
- Use `host.sfx` with `good | bad | pop | flip | tick | win | jump`. Ship no audio files.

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

### 6b. Practice words and F5 voice handoff

- **Coverage.** The sample pack contains **976 entries** across ten tiers. Use tier `floor(k / 4) + 1` for stretch `k`. Assign every sample rank to exactly one of its tier’s four demo stretches by taking the rank-ordered entries round-robin. Each stretch receives **23–25** entries. Present a playable choice for **every assigned word in every complete standalone run**. Spread the choices across five authored sections, four or five decisions per section. Each section rejoins at its choices or offers equivalent decision points on both routes. The [976-choice design sheet](REDESIGN-WORD-CHOICES.csv) supplies the fixture slot, target, action, correct result, alternative and miss behavior.
- **Live engine.** Use `host.nextWords(n)` to request the words needed at that point. The host chooses due and missed words and paces new material. `words-1000.json` is the fixture for the demo mock, not the production word source. Keep the optional `cfg.words` field for compatibility with the host contract. Use the rank as a fixture-only unique identifier, because the supplied sample has four repeated IDs. In the live app send back each engine-provided ID unchanged.
- **The action is the answer.** For every rank, show and speak the target before commitment. Require an in-world action with a distinct right and wrong outcome. Demonstrate meaning through movement, a changed environment, a carried object, a relationship or a cause and effect. A picture or a spoken pickup alone counts only as exposure. A missed action must allow recovery. Send null on exposure and a boolean per attempt to the host, keeping the original ID. Include heard words in RoadResult.wordsHeard.
- **Rewards and risk.** A correct route or answer can grant temporary speed, shield, wings or another reward from the catalog. Activate motion-changing rewards in a safe visible section. Practice answers leave movement and lesson access available. The marked high-risk detours are an exception to the general no-life-loss rule. In a three-path fork, the word is visible and spoken before the split, two picture lanes are wrong, and the matching lane gives a reward. A wrong lane costs one life and returns the player to a lantern just before the split. Provide a way past on retry without claiming the reward. Keep the general game-over rule when the last life is lost. The engine can repeat missed words later.
- **Variety.** Only puente deploys a bridge. Use at least ten distinct physical room types per stretch. Adjacent rooms must change the required movement or timing. Judge variety by what the player does after choosing.
- **Challenge design.** The 976-row action ledger defines the playable assignments. A later authored scene may replace an existing interaction when it teaches the same word through a clearer action. Keep agua and fuego consecutive, preserve the bucket across the transition and allow a refill. For luz turn on the switch. For león wake the lion and outrun it. For sol choose between sun and moon doors. Keep the optional catalog separate from tested assignments.
- **Testing.** Cover all 976 unique sample ranks and heard, correct, wrong and skipped events. Check that the correct lane grants its reward, a wrong lane costs exactly one life in a marked challenge, and the player can continue from the lantern or a new attempt.
- **F5 voice file.** Deliver exactly one root `STRINGS.json`, a flat array of every scripted Spanish line the game can say or show, including station names, buttons, hints, signs and boss lines. Practice words already have voices and are excluded. The first line of `README.md` must be **Voice lines: STRINGS.json**. `npm run strings` regenerates the catalogue. `npm run check:strings` fails on missing Spanish source literals or a stale catalogue.

## 7. The hero

The host supplies a painted pilgrim in ten stages, from rags to golden armor, with boy and girl artwork. Use the transparent standing sprite through `cfg.hero.sprite`, with transform-driven bob, tilt, squash and stretch and a vector shadow. Keep hitboxes independent of the art. Include a readable original vector fallback for both heroes and for behind-the-character play when a rear-facing sprite is unavailable. If requesting additional art, name the stage, gender, angle and poses needed. Useful rear-view poses are stand, run A/B, jump, slam, hurt and victory.

## 8. Milestones — stop and show the owner after each

1. **M1 Feel.** Playable La huida in a browser with movement, jumping, obstacles, crates, coins, lanterns, win and lose. The two camera prototypes are available for comparison. Verify basic-route difficulty, reachable Jugar, touch input in both orientations, laptop keyboard and restart behavior. Show all 25 playable decisions in La huida, its first map connection, and a separately playable graybox of a layered side-scrolling route.
2. **M2 Systems.** Complete shared world-map logic, both camera modes, hazards, power-ups, boss systems, help perks, stars, state and learning-engine integration. Include the demo fixture mock, report logs and the 1,000-case solvability test. Show the owner before full content build-out.
3. **M3 Content.** Build all 40 stretches, eight world maps, distinctive environments, difficulty progression, secrets, vocabulary moment placement and the confirmed boss/finale sequence.
4. **M4 Polish and hand-off.** Verify performance and phone/laptop usability, deliver the F5 catalogue and validation scripts, and preserve the integration contract in §6.

## 9. Owner answers already recorded

- **Camera.** Fifteen depth-view stretches with camera changes where justified, and twenty-five side-scrolling stretches. Use landscape look-ahead where it helps, with portrait preferred for steep climbs. Preserve orientation choice and laptop support.
- **Time and forgiveness.** At least two minutes for a good player. A checkpoint lantern is a retry point, not a lesson stop. The existing starter uses three lives and restarts about every 20 seconds, plus major encounters.
- **Bosses and finale.** Apolión is the main boss. Other confirmed encounters include Maul and the giant Desesperación. The river crossing is stretch 38. The golden-gate finale is stretch 39.
- **Spanish learning.** Show and speak every target word. Give every assigned word playable picture or scene options through level elements. A marked wrong turn may cost one life. Cover all 976 entries across the 40 standalone decks.
- **Book material.** Preserve the swamp, Hill Difficulty, lions, Vanity Fair, Castle of Desesperación, river and Celestial City. Use the additional approved destinations in §2.
- **Tone.** Comic, gentle failure and original presentation that also appeals to teenagers and adults.
- **Current implementation.** Palabra-Aventura.html runs 40 standalone decks with 36 vocabulary families and 41 physical room types, five traversal interludes per deck and local reports. The older demos are separate. Production map progression, host reports, finished art, unique course construction and device testing remain separate acceptance requirements.

## 10. Hand-off package

Deliver one `road-game/` folder containing TypeScript sources, a static-build command, `demo.html` with visible stretch selector **1–40** mapped to host indices **0–39**, seed, help toggles, a bot control and the vocabulary mock report log, plus `STRINGS.json`, `README.md`, `tests/`, `CHANGELOG.md` and the current stretch designs. A build must run from static hosting with no application server. Include the handoff links and say which milestone is ready to review.

## Appendix A — source pack and designs

- [Previous public brief](https://raw.githubusercontent.com/jatr3vin0/Palabra/palabra-rebuild/docs/ROAD-GAME-BRIEF.md)
- [976-entry vocabulary fixture in JSON](https://raw.githubusercontent.com/jatr3vin0/Palabra/palabra-rebuild/docs/road-game-pack/words-1000.json)
- [Vocabulary spreadsheet in CSV](https://raw.githubusercontent.com/jatr3vin0/Palabra/palabra-rebuild/docs/road-game-pack/words-1000.csv)
- [40 stretch designs and eight world maps](STRETCH-DESIGNS.md)
- [100 vocabulary challenges and their assignments](RETOS-DE-VOCABULARIO.md)
- [Platformer reference and corrected mechanics](PLATFORMER-REFERENCES.md)
- [976 decisions mapped to specific sections, words and draft options](REDESIGN-WORD-CHOICES.csv)
