# El Camino vocabulary integration

## Route and coverage

Use the updated route of 41 stations connected by 40 stretches. Each stretch has its own environment on the approach to the next station. Stretch 0 now leads to El Campo del Evangelista. Stretch 1 leads from there to El Pantano del Desánimo. Keep the early road suitable for a seven-year-old, with optional lofts and crate routes as extra challenges. Use two minutes as the target floor for a good player, following the owner’s answer and the updated route overview.

Stretch k is associated with tier floor(k / 4) + 1. The sample pack has 976 rows, including 98 words in each of tiers 1–9 and 94 in tier 10. For the demo, split each tier's rank-ordered sample across its four stretches by round robin. This produces 24–25 entries per stretch in tiers 1–9 and 23–24 in tier 10. Verify every row is assigned once. Keep the fixture out of gameplay selection in the integrated app. The mock uses it for the standalone demo, and the learning engine supplies the live playlist. The live host can select different words on different runs. A complete standalone run offers every one of the stretch’s assigned 23–25 words as a playable decision.

The JSON and CSV agree on every common field. All JSON rows point to the expected four stretches. There are four repeated sample IDs:

| Sample ID | Entries |
|---|---|
| bebe | bebé / bebe |
| como | cómo / como |
| esta | está / esta |
| oro | oró / oro |

Use the unique sample rank as a fixture-only ID. The production host must provide the engine's unique ID for each entry, including accent and meaning distinctions. The road returns that exact ID. An emoji can represent several different words. Provide distinct situations when images overlap, and keep every assigned decision in the level.

## Play

The standalone campaign gives all 976 ranks a decision. Five groups per stretch contain 23–25 encounters in total. A displayed word or a pickup alone earns no credit. The player hears Spanish, then carries, jumps, steers, adjusts, pushes or otherwise acts. The 36 vocabulary families use 41 physical room types. Only puente deploys the bridge. Neighboring rooms always use different mechanics. Many use a pair of world objects and a follow-through action. Abstract terms have short situational clues where available. These cues still need review by a Spanish educator. See [the complete action ledger](REDESIGN-WORD-CHOICES.csv).

**Worked example • Stretch 2.** Fill the bucket at the spring. Carry it into the next room and pour it over the fire. Pouring on ice empties the bucket and sends the player to the spring. Later a light switch reveals stairs. The sun door melts the ice wall, while the moon door costs one heart. In stretch 3, waking the lion starts a chase through three hurdles. The separate trial deck demonstrates both size-changing fruits. The sample fixture uses *la manzana* and does not contain *plátano*.

**Scoring and recovery.** The current build records exposure locally, scores the first correct attempt once per target, and allows retries. A missed interaction usually gives corrective feedback and a retry. Warm-door challenges cost a heart on a miss. Three lost hearts allow continuation at the current word. The production host must receive each exposure and attempted result with its live ID. Every main route must retain all slots.

The Spanish [100-challenge catalog](RETOS-DE-VOCABULARIO.md) is a source of optional variants. The action ledger takes precedence for this build.

## F5 voice handoff

The first line of README.md will read **Voice lines: STRINGS.json**. The root STRINGS.json will be one flat array of scripted Spanish, including all 41 station names, banners, UI, mechanic hints, and boss lines. Engine-supplied practice words already have voices and are excluded. Use npm run strings to regenerate from source and npm run check:strings to fail on uncovered Spanish copy or a stale catalogue.

## Confirmed boss and finale positions

Maul is on stretch 16, Apolión on 19 and Desesperación on 30. The river crossing is stretch 38. Stretch 39 is the golden-gate finale. The owner confirmed the separation between the river crossing and the final approach. See [the forty stretch designs](STRETCH-DESIGNS.md) for the layout and vocabulary placement for each stretch.

## Encounter assignments

The [Spanish catalog](RETOS-DE-VOCABULARIO.md) defines 100 reusable encounter and reward designs and lists three compatible variants per stretch. The [976-choice sheet](REDESIGN-WORD-CHOICES.csv) records the current actions, outcomes and section assignments for all targets in the standalone build.
