# Arcade regression review

Baseline `ef3d70e9` on `games-b-review`. The [stage guide](PILGRIMAGE-BOSSES.md) lists encounters. The [engagement guide](ENGAGEMENT-A1.md) describes replay and runner rules. No new spoken lines. Vocabulary, learning records, the engine, missions and kits are unchanged.

## Findings and fixes

A twelve-second timer had been silently marking slow players as assisted. It now offers the trail. Only explicit help removes credit. Missed moving targets can return on the next compatible deal with their options rotated. Custom boards, explicit pools and silent rounds keep their own dealing behavior. No failed response is converted to a successful one.

The following table records opening-stage time across four fixed-step runs, total clean wins before retries across ten levels and two browser pairs, and elapsed time for the separate fresh-page check where applicable. Games with no individual change retained their native mechanics to avoid disturbing a working route. The shared guide and retry changes apply to all.

| Game | First stage | First attempts | Fresh page | Individual change |
| --- | ---: | ---: | ---: | --- |
| ladrillos | 44–51s | 39/40 | — | Shared changes only |
| calle | 70–78s | 40/40 | — | Shared changes only |
| serpiente | 76–90s | 40/40 | — | Reduced early food quotas and separation. A crowded board now searches closer cells before clearing. |
| empuja | 57–75s | 40/40 | — | Shared changes only |
| laberinto | 54–60s | 40/40 | — | Shared changes only |
| parejas | 39–40s | 40/40 | 39s | Shared changes only |
| conecta | 39–39s | 40/40 | 38s | Shared changes only |
| deletrea | 47–60s | 40/40 | 62s | Shared changes only |
| bandejas | 57–70s | 40/40 | 59s | Put trays on their conveyor at deal time so the first drag starts on the food. |
| simon | 85–85s | 40/40 | — | Shorter opening sequences retain the final call and response. The counter follows the actual sequence count. |
| frases | 36–37s | 40/40 | 37s | Raised the early rescue goal to eleven to extend the mission without delays. |
| piedras | 54–54s | 40/40 | — | Shared changes only |
| escalada | 47–48s | 40/40 | — | Shared changes only |
| carriles | 73–74s | 40/40 | — | Shared changes only |
| invasores | 78–81s | 40/40 | — | Shared changes only |
| honda | 43–44s | 40/40 | — | Shared changes only |
| aventura | 39–40s | 40/40 | 43s | Shared changes only |
| comecocos | 68–73s | 40/40 | — | Matching a named fruit collects dots along connected corridors. Walls stop the wave. |
| vuelo | 69–69s | 39/40 | — | Shared changes only |
| ahorcado | 56–61s | 40/40 | — | Shared changes only |
| carrera | 48–50s | 40/40 | 48s | Shared changes only |
| escuadron | 42–53s | 39/40 | — | Shared changes only |
| meteoros | 62–72s | 40/40 | — | Shared changes only |
| neon | 66–67s | 40/40 | — | Shared changes only |
| bloques | 53–54s | 40/40 | 52s | Shared changes only |
| columnas | 55–57s | 40/40 | 55s | Shared changes only |
| pildoras | 50–53s | 40/40 | 53s | Shared changes only |
| gemas | 51–52s | 40/40 | 53s | Shared changes only |
| burbujas | 41–42s | 40/40 | 39s | Shared changes only |
| barriles | 39–68s | 39/40 | 58s | Shared changes only |
| tuberias | 41–56s | 39/40 | 47s | Shock and rescue preserve longer protection. Removed simultaneous countdown ticks. |
| comando | 62–70s | 40/40 | 70s | Moved the landscape jump button away from low targets on the right. |
| aviones | 57–58s | 40/40 | — | Shared changes only |
| rayo | 51–55s | 40/40 | — | Shared changes only |
| campanas | 51–55s | 40/40 | — | Shared changes only |
| modulo | 57–58s | 40/40 | — | Shared changes only |
| capsulas | 80–85s | 40/40 | — | Condensed the first two flights. Rescaled all bends, vents, gates and warnings together. Prevented a fourth checkpoint label on a three-sector route. |
| defensor | 81–84s | 40/40 | — | Shared changes only |
| tunel | 61–65s | 40/40 | — | Shared changes only |
| ciempies | 58–71s | 40/40 | — | Shared changes only |
| justa | 72–75s | 40/40 | — | Shared changes only |
| piramide | 53–73s | 40/40 | — | Shared changes only |
| excava | 50–57s | 40/40 | — | Shared changes only |
| hamburguesa | 49–53s | 40/40 | — | Serving a named order accelerates ladders and cascades. At level one it also drops an extra floor and prepares one stack for the second shift. |
| pompas | 66–73s | 38/40 | — | Shared changes only |
| arcoiris | 59–61s | 38/40 | — | Shared changes only |
| nieve | 67–69s | 40/40 | — | Shared changes only |
| selva | 75–75s | 40/40 | — | Shared changes only |
| zona | 88–88s | 40/40 | — | Shared changes only |
| misiles | 72–72s | 40/40 | — | Shared changes only |
| bombas | 67–72s | 40/40 | — | Shared changes only |
| buscaminas | 59–75s | 40/40 | — | A correct opening scan reveals safe neighboring cells without disturbing flags. |
| adivina | 44–44s | 40/40 | — | Shared changes only |
| crucigrama | 65–67s | 40/40 | — | Shared changes only |
| flipper | 39–55s | 40/40 | — | Shared changes only |

## Evidence

- Each stage ran in desktop Chromium and portrait WebKit, then on desktop and landscape WebKit with Super, then on desktop and portrait WebKit with rotating 80-word focus packs. Aventura retained its own route. Only the affected games were rerun after individual tuning. The table counts the first four attempts per stage. The pack stress test adds two more.
- Of 3,300 first attempts, 3,286 finished at full progress, ten ran out of lives and four won the physical mission short of the word target. Each of the fourteen affected cases subsequently cleared with full progress. The physical objective remains playable without perfect Spanish. A replay records a separate attempt and never awards retroactive word credit.
- The tests exercised 846 distinct Spanish strings across the six configurations. The 330 opening samples took 34–90 simulated seconds. These are observations rather than guaranteed player times. In a separate live practice check the Cápsulas final cleared with touch. Desktop lost twice and won with more frequent pointer updates.
- The catalogue checks found 550 distinct place names, 550 named power combinations, 150 regular opponents, and 55 game-specific final opponents. Each game uses ten different opponents. Final fights had three phases. Names alone do not establish distinct gameplay.
- For all 550 stages the separate landscape test used a browser tap and a fresh controlled session. It checked hazard separation, a wrong answer, a second hit in the same tick, a repeat, guided credit, a loss and retry. The synthetic clock measures the switch to a new session. The free-play test also ran all stages with mixed pointer and keyboard events, including cancellation, without calling the solver.
- All 55 first-stage wins offered a working remix. The local preview started 55 Spanish instruction clips and the narrator manifest contained a file for each of the 5,000 word strings. Draft speech remains. File presence cannot establish pronunciation or playback in every encounter.
- The source diagnostic filter was empty. The full project check still reports 22 diagnostics outside src. The static build used the missing-voice override.

## Reproduction and remaining work

Serve the static build locally on port 8123. With Playwright and TypeScript available, run the following commands individually. The two stage runs use the game solver. Some native solvers change scene state directly. The free-play, recovery and feedback audits avoid it.

```sh
SEED=1511 node scripts/qa/audit-stages.cjs
POWER=1 WIDE=1 SEED=374 node scripts/qa/audit-stages.cjs
bun -e 'import {ALL_WORDS} from "./src/quest/words"; console.log(JSON.stringify(ALL_WORDS))' > /tmp/palabra-audit-words.json
WORD_POOL=/tmp/palabra-audit-words.json SEED=840 node scripts/qa/audit-stages.cjs
node scripts/qa/audit-freeplay.cjs
node scripts/qa/audit-recovery.cjs
node scripts/qa/audit-feedback.cjs
node scripts/qa/check-caravan.cjs
node scripts/qa/check-pilgrimage.cjs
```

For Aventura's additional maps, pass `aventura` as the game argument and set `LEVELS="$(seq 11 32 | paste -sd, -)"` on each of the three input and feedback commands. The retry test checks that the new session opens the same physical map. Aventura's ten expedition profiles cycle across its 32 physical maps.

This is a regression audit. The 320, 225 and 150 original suggestions have no one-to-one executable acceptance suite. The earlier [implementation notes](REVIEW-A-GAMES-V2.md) retain the known design differences. In particular, the encounter system shares attack families, some vocabulary boards require exact placements, several scenes use illustrated symbols, and rivals use the pace strip. Check genuine thumb reach, all tap sizes, sustained frame rate, live speech, reward anticipation, variety and enjoyment on real phones. The browser checks cannot certify every visual or physical interaction, zero allocations or all original design items.
