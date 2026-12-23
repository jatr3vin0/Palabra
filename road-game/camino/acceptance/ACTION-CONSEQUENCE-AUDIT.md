# El Camino action and consequence audit

Published build `95c01c74`, Site version 17.

All 40 games were checked in order. The full route replays reached 2,568 authored objective actions and completed all 976 vocabulary objectives. The path inventory contains 3,165 rows including alternate and wrong choices.

Each inventory row has a separate controller probe. There were 2,158 committed wrong-action or blocked-action checks, 1,006 off-target inputs that left the objective and wallet unchanged, and one correct alternate flower. Of the committed probes, 86 ran into a physical jump obstacle twice, first with protection and then without. They asserted one shield charge or one heart, continued contact without repeat damage, and no objective completion on a miss.

The 240 detour stages were checked for failed prerequisites, hazard contact and recovery, or safe off-target input as applicable. Challenges were replayed from their regular opening with deliberate input changes at recorded milestones. Of 1,230 challenge variants, 583 showed a consequence, 395 still completed the challenge without extra loss, and 252 did not change an eligible input in that window. The 40 challenge hazard fixtures independently reached a damaging mistake in each game.

| Game | Positive actions reached | Consequences confirmed | Safe off-target inputs | Challenge variants with an observed effect | Detours checked |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1. El Campo del Evangelista | 45 | 67 | 0 | 9 | 6 |
| 2. El Pantano del Desánimo | 54 | 72 | 0 | 5 | 6 |
| 3. La Aldea de la Moralidad | 55 | 44 | 29 | 8 | 6 |
| 4. El Monte Sinaí | 77 | 50 | 42 | 30 | 6 |
| 5. La Puerta Estrecha | 67 | 90 | 0 | 16 | 6 |
| 6. La Casa del Intérprete | 66 | 40 | 43 | 7 | 6 |
| 7. La Sala del Polvo | 65 | 50 | 34 | 20 | 6 |
| 8. El Cuarto de Pasión y Paciencia | 66 | 40 | 40 | 18 | 6 |
| 9. El Fuego tras el Muro | 60 | 46 | 34 | 16 | 6 |
| 10. El Baño del Jardín | 60 | 37 | 41 | 20 | 6 |
| 11. El Cuarto del Hombre del Rastrillo | 58 | 46 | 32 | 9 | 6 |
| 12. El Camino del Muro de la Salvación | 63 | 87 | 0 | 12 | 6 |
| 13. La Cruz | 61 | 45 | 30 | 15 | 6 |
| 14. La Hondonada de los Tres Durmientes | 70 | 47 | 40 | 20 | 6 |
| 15. La Colina Dificultad | 60 | 35 | 35 | 14 | 6 |
| 16. El Cenador de la Colina | 74 | 40 | 43 | 14 | 6 |
| 17. El Paso del Gigante Maul | 67 | 37 | 40 | 18 | 6 |
| 18. El Paso de los Leones Encadenados | 68 | 90 | 0 | 9 | 6 |
| 19. El Palacio Hermoso | 67 | 39 | 43 | 9 | 6 |
| 20. El Valle de la Humillación | 64 | 82 | 0 | 14 | 6 |
| 21. El Valle de Sombra de Muerte | 65 | 84 | 0 | 18 | 6 |
| 22. La Cueva a la Salida del Valle | 64 | 36 | 37 | 9 | 6 |
| 23. La Posada de Gayo | 67 | 33 | 45 | 14 | 6 |
| 24. La Feria de la Vanidad | 66 | 84 | 0 | 13 | 6 |
| 25. El Tribunal de la Feria | 67 | 44 | 38 | 17 | 6 |
| 26. La Casa de Mnasón | 65 | 30 | 46 | 23 | 6 |
| 27. La Mina de Plata de Demas | 62 | 83 | 0 | 13 | 6 |
| 28. El Pilar de Sal | 59 | 80 | 0 | 21 | 6 |
| 29. El Río de Dios | 72 | 29 | 50 | 14 | 6 |
| 30. El Prado del Atajo | 64 | 85 | 0 | 7 | 6 |
| 31. El Castillo de la Desesperación | 74 | 34 | 46 | 11 | 6 |
| 32. Los Montes Deleitables | 63 | 34 | 34 | 20 | 6 |
| 33. El Precipicio del Error | 70 | 23 | 51 | 10 | 6 |
| 34. Las Tumbas del Monte Cautela | 70 | 27 | 49 | 9 | 6 |
| 35. La Encrucijada del Adulador | 62 | 81 | 0 | 15 | 6 |
| 36. La Tierra Encantada | 60 | 76 | 0 | 12 | 6 |
| 37. El Cenador del Perezoso | 64 | 26 | 43 | 19 | 6 |
| 38. Los Jardines de Beulah | 62 | 79 | 0 | 15 | 6 |
| 39. El Río de la Muerte | 57 | 75 | 0 | 15 | 6 |
| 40. La Ciudad Celestial | 68 | 31 | 41 | 25 | 6 |

The checkpoint sweep confirmed 101 recoveries, and the heart-prize regression confirmed 480 rewards at separate points in 240 levels. All three explicit main-path pits passed heart-loss, helmet rescue, and recovery checks. In a phone-sized Chromium browser, each of the 40 games showed both a wrong-answer heart break and a physical-impact heart break. Four dedicated touch runs cleared their obstacle after a missed jump.

## Evidence

- [Action ledger](ACTION-CONSEQUENCE-LEDGER.csv)
- [Final route action trace](evidence/actions-95c01c74/completed-actions.json)
- [Wrong-action and off-target controller checks](evidence/actions-95c01c74/negative-actions.json)
- [Challenge input variants by frame and outcome](evidence/actions-95c01c74/challenge-input-variants.json)
- [All 240 detour decisions](evidence/actions-95c01c74/detour-inputs.json)
- [Touch recovery at missed jumps in games 2, 12, 27, and 39](evidence/action-touch-95c01c74)

- [Explicit main-path pits and armor outcomes](evidence/actions-95c01c74/path-pits.json)
- [All-game challenge hazard fixtures](evidence/actions-95c01c74/challenge-hazards.json)
- [Browser wrong-answer results](evidence/wrong-answer-95c01c74)
- [Browser physical-impact results](evidence/physical-hit-95c01c74)

- [Checkpoint recovery sweep](evidence/actions-95c01c74/checkpoints.json)
- [Heart rewards across all main levels and challenges](evidence/actions-95c01c74/heart-prizes.log)

## Remaining verification

Untested combinations of timing, route, and equipment remain open. The action ledger and challenge input records show exactly what was exercised. Actual iPhone speaker playback and touch remain pending.
