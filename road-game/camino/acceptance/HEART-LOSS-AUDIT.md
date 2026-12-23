# El Camino heart-loss verification

Published build `eda6fda1`, Site version 15. Published build `c6cba655`, Site version 16, adds collision handling to 20 powered-stomp crates.

Wrong vocabulary answers consume one heart. Physical hazards consume one heart unless a relevant piece of equipment absorbs the hit. Held contact with a solid box is charged once. Correctly handling the obstacle clears it and can advance a checkpoint.

The placement checks use fixtures to position the actual controller at each authored object, then submit movement, jump, or action inputs. The full walkthroughs start at the normal opening. The browser checks assert the visible Spanish heart-loss message and the accessible life counter.

One physical hazard per game passed the phone-sized Chromium check, including the visible heart break. The checkpoint sweep verified 101 recovery transitions across 40 games. The nine games affected by the final crate fix were rerun on version 16. Dynamic hazard placements outside the recorded input paths and actual iPhone touch and speaker playback remain open.

| Game | Wrong-choice placements passed | Static obstacles passed | Checkpoint transitions from challenge fixtures |
| --- | ---: | ---: | ---: |
| 1. El Campo del Evangelista | 22 | 11 | 1 |
| 2. El Pantano del Desánimo | 18 | 6 | 1 |
| 3. La Aldea de la Moralidad | 18 | 4 | 0 |
| 4. El Monte Sinaí | 15 | 2 | 0 |
| 5. La Puerta Estrecha | 23 | 0 | 0 |
| 6. La Casa del Intérprete | 17 | 1 | 1 |
| 7. La Sala del Polvo | 19 | 0 | 1 |
| 8. El Cuarto de Pasión y Paciencia | 14 | 0 | 1 |
| 9. El Fuego tras el Muro | 20 | 0 | 1 |
| 10. El Baño del Jardín | 18 | 0 | 1 |
| 11. El Cuarto del Hombre del Rastrillo | 20 | 0 | 1 |
| 12. El Camino del Muro de la Salvación | 24 | 0 | 2 |
| 13. La Cruz | 14 | 5 | 0 |
| 14. La Hondonada de los Tres Durmientes | 17 | 0 | 0 |
| 15. La Colina Dificultad | 10 | 0 | 1 |
| 16. El Cenador de la Colina | 9 | 5 | 1 |
| 17. El Paso del Gigante Maul | 10 | 1 | 1 |
| 18. El Paso de los Leones Encadenados | 22 | 0 | 1 |
| 19. El Palacio Hermoso | 15 | 0 | 0 |
| 20. El Valle de la Humillación | 18 | 0 | 2 |
| 21. El Valle de Sombra de Muerte | 19 | 0 | 1 |
| 22. La Cueva a la Salida del Valle | 9 | 2 | 1 |
| 23. La Posada de Gayo | 11 | 1 | 1 |
| 24. La Feria de la Vanidad | 18 | 0 | 1 |
| 25. El Tribunal de la Feria | 15 | 0 | 1 |
| 26. La Casa de Mnasón | 11 | 0 | 1 |
| 27. La Mina de Plata de Demas | 21 | 0 | 0 |
| 28. El Pilar de Sal | 21 | 0 | 1 |
| 29. El Río de Dios | 7 | 3 | 1 |
| 30. El Prado del Atajo | 21 | 0 | 0 |
| 31. El Castillo de la Desesperación | 6 | 0 | 1 |
| 32. Los Montes Deleitables | 5 | 0 | 0 |
| 33. El Precipicio del Error | 4 | 0 | 1 |
| 34. Las Tumbas del Monte Cautela | 6 | 0 | 1 |
| 35. La Encrucijada del Adulador | 19 | 0 | 1 |
| 36. La Tierra Encantada | 16 | 0 | 1 |
| 37. El Cenador del Perezoso | 5 | 0 | 1 |
| 38. Los Jardines de Beulah | 17 | 0 | 2 |
| 39. El Río de la Muerte | 18 | 0 | 1 |
| 40. La Ciudad Celestial | 4 | 0 | 0 |

- [596 wrong-choice placements and the valid alternate flower](evidence/authored-wrong-eda6fda1.json)
- [41 physical obstacle placements](evidence/authored-contact-eda6fda1.json)
- [40 challenge hazard fixtures with equipment and recovery outcomes](evidence/armored-hazard-eda6fda1.json)
- [40 full walkthroughs and 976 correct Spanish interactions](evidence/full-route-eda6fda1.log)
- [Detour test covering 75 authored hazardous stages](detour-contact.mjs)
- [40 phone-sized Chromium physical hazard records](evidence/physical-hit-eda6fda1)
- [20 powered-stomp crate fixtures across games 4, 8, 13, 15, 22, 25, 26, 29 and 31](objective-crates.mjs)
- [Final 40-game walkthroughs](evidence/full-route-c6cba655.log)
- [Final static obstacle results](evidence/authored-contact-c6cba655.json) and [wrong-choice results](evidence/authored-wrong-c6cba655.json)
- [40 browser wrong-answer records](evidence/wrong-answer-eda6fda1) and [40 browser reward records](evidence/heart-prizes-eda6fda1)
- [Browser replay and reward checks for the nine affected games on version 16](evidence/heart-prizes-c6cba655)
- [Checkpoint sweep for all 40 games](evidence/checkpoints-eda6fda1.json) and [version 16 checkpoint rechecks](evidence/checkpoints-c6cba655.json)

## Pending real iPhone check

1. Open the permanent link in Safari, start Game 1, and tap the audio control. Listen for the Spanish cue before moving.
2. Hold Run into a box. Check that one heart breaks and the counter drops by one. Keep holding against the same box to confirm the counter stays steady, then use Gira.
3. Try a wrong vocabulary choice in another game. Check that the heart breaks and the prompt plays again. Repeat one physical hit with a shield equipped and check for the shield effect.
4. Verify the same controls in portrait and landscape, including movement and the action button held together.
