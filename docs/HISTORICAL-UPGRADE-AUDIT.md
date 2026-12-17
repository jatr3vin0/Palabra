# Historical game upgrade review

Baseline `0a221ca2`. The three lists cover 55 games. Repeated proposals count separately. A core match identifies the main mechanic in source. It leaves exact tuning, Spanish cues, animation, rewards and player experience open. Partial includes substitutions and unresolved requirements. A missing match indicates a search gap or an absent implementation. The owner has the row-level worksheet separately.

| List | Core found | Partial | No match located | Fixed and retested |
| --- | ---: | ---: | ---: | ---: |
| 40 × 8 | 232 | 87 | 0 | 1 |
| 15 × 15 | 104 | 90 | 31 | 0 |
| 15 × 10 | 36 | 94 | 20 | 0 |

## Checks

Four fixed-step passes across all ten levels of all games, in desktop Chromium and emulated phone WebKit, yielded 4,377 full clears, 14 losses and nine wins short of the word target. Every game, level and browser combination cleared at least once. The main passes used standard, Super and landscape, changed cadence with hints, and rotating vocabulary with the platformer retaining its world vocabulary. Solvers can steer internally. The separate random-input pass tested 1,100 cases. None of this measures frame pacing, audio quality or enjoyment on a phone.

Escuadrón accounted for six short wins, Arcoíris for two and Ladrillos for one. Optional Bloques and Burbujas modes also permit finishing early. Keep physical completion separate from vocabulary credit. Check whether players have enough opportunities and understand their result. The original Bloques sprint cutoff was shorter than its six-minute clock. The three interrupted runs cleared with extra time.

## Campanas

Real browser taps on the original 2P label triggered Super in portrait. The switch now has a dedicated lower control. A second issue intercepted guardian input after the owl. Coordinated co-op reached the word goal but lost all ten phone runs before the event listeners were released at the transition. Afterward all ten cleared in both engines. No new spoken lines.

With the static build on port 8123, run these checks.

```sh
node scripts/qa/check-campanas.cjs
COOP=1 SEED=12345 node scripts/qa/audit-stages.cjs campanas
node scripts/qa/audit-stages.cjs campanas
node scripts/qa/game-bot.cjs campanas
```

The first test uses browser hit testing. The second uses two simulated fingers with solver assistance and switches players using the color cue. Physical two-person play remains open.

## Next review

Prioritize explicit mechanical gaps such as sentence-specific actions and negation in Frases, three-way audio matches in Parejas, a navigable branching world in Aventura, and bridge routing in Conecta. Preserve the newer life penalty where the old Bandejas proposal requests retry-only errors. Review each audio call separately from displayed captions.
