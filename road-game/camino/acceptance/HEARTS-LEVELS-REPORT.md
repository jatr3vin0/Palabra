# Heart prizes and hazard verification

Release build `d51a4202`.

Level coverage uses the five named path levels and the bonus challenge in each of the 40 games. Each proved reward is one heart, earned by completing one of the two designated actions. The two actions were reached at separate points in the recorded gameplay.

The browser replay suite verified 480 reward events across all 240 levels. A separate handset-sized browser sweep checked touch controls and opening Spanish audio requests in all 40 games. The full-route simulation completed every game and exercised all 976 vocabulary prompts.

The hazard sweep follows normal controller inputs from the opening. It varies movement, jump timing and action timing, and repeats branches with equipment enabled. An observed hazard indicates a runtime hit on that route. Shield and rescue results appear only when the corresponding equipment was used during an observed run.

Hazard and level combinations are deduplicated by the source branch and the named level. Separate checkpoint runs assert the actual recovery position and record every observed transition. Hazard verification uses dedicated failure and protection runs. Individual placements and branches outside the recorded paths remain open.

| Game | Path levels and challenge with two prizes | Observed hazard and level combinations | With shield observed | With rescue observed |
| --- | ---: | ---: | ---: | ---: |
| 1. El Campo del Evangelista | 6 | 5 | 5 | 1 |
| 2. El Pantano del Desánimo | 6 | 4 | 4 | 0 |
| 3. La Aldea de la Moralidad | 6 | 4 | 4 | 0 |
| 4. El Monte Sinaí | 6 | 6 | 4 | 3 |
| 5. La Puerta Estrecha | 6 | 6 | 6 | 0 |
| 6. La Casa del Intérprete | 6 | 4 | 4 | 0 |
| 7. La Sala del Polvo | 6 | 2 | 2 | 0 |
| 8. El Cuarto de Pasión y Paciencia | 6 | 2 | 2 | 0 |
| 9. El Fuego tras el Muro | 6 | 8 | 8 | 0 |
| 10. El Baño del Jardín | 6 | 1 | 1 | 0 |
| 11. El Cuarto del Hombre del Rastrillo | 6 | 10 | 5 | 0 |
| 12. El Camino del Muro de la Salvación | 6 | 7 | 6 | 2 |
| 13. La Cruz | 6 | 2 | 2 | 0 |
| 14. La Hondonada de los Tres Durmientes | 6 | 7 | 2 | 2 |
| 15. La Colina Dificultad | 6 | 1 | 1 | 0 |
| 16. El Cenador de la Colina | 6 | 4 | 3 | 1 |
| 17. El Paso del Gigante Maul | 6 | 6 | 5 | 0 |
| 18. El Paso de los Leones Encadenados | 6 | 8 | 7 | 0 |
| 19. El Palacio Hermoso | 6 | 3 | 3 | 0 |
| 20. El Valle de la Humillación | 6 | 6 | 4 | 0 |
| 21. El Valle de Sombra de Muerte | 6 | 4 | 4 | 0 |
| 22. La Cueva a la Salida del Valle | 6 | 5 | 4 | 0 |
| 23. La Posada de Gayo | 6 | 8 | 7 | 0 |
| 24. La Feria de la Vanidad | 6 | 3 | 3 | 0 |
| 25. El Tribunal de la Feria | 6 | 6 | 6 | 0 |
| 26. La Casa de Mnasón | 6 | 1 | 1 | 0 |
| 27. La Mina de Plata de Demas | 6 | 5 | 5 | 0 |
| 28. El Pilar de Sal | 6 | 4 | 3 | 0 |
| 29. El Río de Dios | 6 | 3 | 3 | 0 |
| 30. El Prado del Atajo | 6 | 7 | 6 | 1 |
| 31. El Castillo de la Desesperación | 6 | 5 | 4 | 0 |
| 32. Los Montes Deleitables | 6 | 4 | 2 | 1 |
| 33. El Precipicio del Error | 6 | 6 | 6 | 2 |
| 34. Las Tumbas del Monte Cautela | 6 | 3 | 3 | 0 |
| 35. La Encrucijada del Adulador | 6 | 1 | 1 | 0 |
| 36. La Tierra Encantada | 6 | 5 | 5 | 0 |
| 37. El Cenador del Perezoso | 6 | 3 | 2 | 2 |
| 38. Los Jardines de Beulah | 6 | 3 | 3 | 2 |
| 39. El Río de la Muerte | 6 | 1 | 1 | 0 |
| 40. La Ciudad Celestial | 6 | 9 | 5 | 4 |

Verified 102 checkpoint transitions in the dedicated checkpoint runs.

Observed 182 hazard and level combinations in 40 games. A shield was observed in 152 combinations and a helmet rescue in 21.

## 1. El Campo del Evangelista

Checkpoint transitions observed pilgrimage 2.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Sábanas rojas | Sábanas rojas | pilgrimage.ts:23 ← pilgrimage.ts:248 ← stages.ts:54 (heart, shield)<br>pilgrimage.ts:23 ← pilgrimage.ts:262 ← stages.ts:54 (heart, shield)<br>pilgrimage.ts:23 ← pilgrimage.ts:278 ← stages.ts:54 (heart, shield, revive)<br>pilgrimage.ts:23 ← pilgrimage.ts:299 ← stages.ts:54 (heart, shield)<br>pilgrimage.ts:23 ← pilgrimage.ts:326 ← stages.ts:54 (heart, shield) |
| El tendedero | rojo | adiós | Open |
| Los tejados | verde | mucho gusto | Open |
| El huerto | uva | norte | Open |
| El pozo | amarillo | paloma | Open |
| La cerca | puente | la campana | Open |

## 2. El Pantano del Desánimo

Checkpoint transitions observed pilgrimage 2.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Patos alimentados | Patos alimentados | pilgrimage.ts:23 ← pilgrimage.ts:133 ← pilgrimage.ts:196 (heart, shield)<br>pilgrimage.ts:23 ← pilgrimage.ts:145 ← pilgrimage.ts:196 (heart, shield, ended)<br>pilgrimage.ts:23 ← pilgrimage.ts:146 ← pilgrimage.ts:196 (heart, shield, ended)<br>pilgrimage.ts:23 ← pilgrimage.ts:149 ← pilgrimage.ts:196 (heart, shield) |
| Los troncos | árbol | blanco | Open |
| La balsa | bosque | hasta luego | Open |
| Dos corrientes | cesta | hielo | Open |
| El lodazal | negro | pájaro | Open |
| La orilla | montaña | tren | Open |

## 3. La Aldea de la Moralidad

Checkpoint transitions observed 0.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Horno y fuego | Horno y fuego | village.ts:16 ← village.ts:130 ← stages.ts:54 (heart, shield)<br>village.ts:16 ← village.ts:138 ← stages.ts:54 (heart, shield)<br>village.ts:16 ← village.ts:110 ← stages.ts:54 (heart, shield) |
| La plaza del agua | fuego | gato | Open |
| Los hornos | luz | buenas tardes | Open |
| La balanza | tienda | huevo | Open |
| El mercado del espejo | este | vaca | side.ts:74 ← side.ts:380 (heart, shield) |
| Las dos azoteas | espada | la llave | Open |

## 4. El Monte Sinaí

Checkpoint transitions observed platform 42.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Cornisas | Cornisas | sinai-ascent.ts:68 ← stages.ts:54 (heart, revive, ended)<br>sinai-ascent.ts:95 ← stages.ts:54 (heart, shield, ended)<br>sinai-ascent.ts:31 ← sinai-ascent.ts:112 ← stages.ts:54 (heart, revive) |
| La escalinata del perro | río | oeste | Open |
| El contrafuerte | camino | moneda | side.ts:74 ← side.ts:340 (heart, shield) |
| La chimenea del maíz | plato | roca | Open |
| La senda oculta | morado | luna | side.ts:74 ← side.ts:380 (heart, shield) |
| El balcón del trueno | barco | la flecha | side.ts:74 ← side.ts:379 (heart, shield, revive) |

## 5. La Puerta Estrecha

Checkpoint transitions observed 0.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Notas correctas | Notas correctas | hedge.ts:12 ← hedge.ts:110 ← stages.ts:54 (heart, shield)<br>hedge.ts:12 ← hedge.ts:75 ← stages.ts:54 (heart, shield)<br>hedge.ts:12 ← hedge.ts:78 ← stages.ts:54 (heart, shield, ended)<br>hedge.ts:12 ← hedge.ts:84 ← stages.ts:54 (heart, shield)<br>hedge.ts:12 ← hedge.ts:88 ← stages.ts:54 (heart, shield, ended) |
| La explanada | el viento | el pastor | Open |
| El mirador | el violín | el vestido | route.ts:75 ← route.ts:367 (heart, shield) |
| La galería baja | madre | la venda | Open |
| El doble muro | el girasol | comida | Open |
| La puerta de luz | cielo | tinieblas | Open |

## 6. La Casa del Intérprete

Checkpoint transitions observed challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Cartas atrapadas | Cartas atrapadas | scene.ts:16 ← scene.ts:27 ← house-act.ts:38 (heart, shield)<br>scene.ts:16 ← scene.ts:27 ← house-act.ts:63 (heart, shield, ended)<br>scene.ts:16 ← scene.ts:27 ← house-act.ts:74 (heart, shield, ended)<br>scene.ts:16 ← scene.ts:27 ← house-act.ts:91 (heart, shield, ended) |
| Las tres puertas | la cadena | la fuente | Open |
| El balcón de las visitas | la celda | el casco | Open |
| El ascensor del reloj | el murciélago | correo | Open |
| La ventana compartida | la zanahoria | padre | Open |
| El taller del amanecer | día | imagen | Open |

## 7. La Sala del Polvo

Checkpoint transitions observed challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Letras de SAL | Letras de SAL | scene.ts:16 ← scene.ts:27 ← dust-act.ts:39 (heart, shield) |
| Las vigas y el barril | el dragón | soy | side.ts:74 ← side.ts:380 (heart, shield) |
| La galería de aire | el miedo | familia | Open |
| Los azulejos | el bastón | las joyas | Open |
| La rejilla del sótano | el candado | el arcoíris | Open |
| La salida de sol | hija | foto | Open |

## 8. El Cuarto de Pasión y Paciencia

Checkpoint transitions observed challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Paciencia | Paciencia | scene.ts:16 ← scene.ts:27 ← twins-act.ts:31 (heart, shield, ended)<br>scene.ts:16 ← scene.ts:27 ← twins-act.ts:39 (heart, shield) |
| El cristal | me llamo | la hierba | Open |
| Las bandejas | perdón | coche | Open |
| El contrapeso | piso | carta | Open |
| Los tabiques | café | hermana | Open |
| Las dos sillas | tierra | hombre | Open |

## 9. El Fuego tras el Muro

Checkpoint transitions observed challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Cifras del horno | Cifras del horno | scene.ts:16 ← scene.ts:27 ← forge-act.ts:15 (heart, shield)<br>scene.ts:16 ← scene.ts:27 ← forge-act.ts:23 (heart, shield, ended)<br>scene.ts:16 ← scene.ts:27 ← forge-act.ts:36 (heart, shield)<br>scene.ts:16 ← scene.ts:27 ← forge-act.ts:48 (heart, shield)<br>scene.ts:16 ← scene.ts:27 ← forge-act.ts:57 (heart, shield) |
| Las chimeneas | uno | escuela | Open |
| Los pasillos paralelos | ocho | teléfono | side.ts:67 ← side.ts:327 (heart, shield) |
| El torno de barro | once | hospital | side.ts:67 ← side.ts:327 (heart, shield) |
| La cámara de hielo | dieciocho | oscuro | side.ts:67 ← side.ts:327 (heart, shield) |
| Las tres válvulas | dónde | papá | Open |

## 10. El Baño del Jardín

Checkpoint transitions observed challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Gotas de lluvia | Gotas de lluvia | scene.ts:16 ← scene.ts:27 ← bath-act.ts:29 (heart, shield) |
| La señal del muelle | años | miércoles | Open |
| El nivel del agua | nueve | hace frío | Open |
| Las dos burbujas | llueve | frío | Open |
| La fuente circular | mojado | tiempo | Open |
| Las esclusas del jardín | quién | me gusta | Open |

## 11. El Cuarto del Hombre del Rastrillo

Checkpoint transitions observed challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Giros del eje | Giros del eje | scene.ts:16 ← scene.ts:27 ← axle.ts:22 (heart, shield, ended)<br>scene.ts:16 ← scene.ts:27 ← axle.ts:49 (heart)<br>scene.ts:16 ← scene.ts:27 ← axle.ts:51 (heart)<br>scene.ts:16 ← scene.ts:27 ← axle.ts:53 (heart)<br>scene.ts:16 ← scene.ts:27 ← axle.ts:30 (heart, shield) |
| Los dientes de madera | lunes | jueves | side.ts:67 ← side.ts:323 (heart, shield) |
| El altillo de las cestas | seis | radio | side.ts:67 ← side.ts:323 (heart, shield) |
| La palanca del taller | trece | policía | side.ts:67 ← side.ts:323 (heart, shield) |
| El tablón basculante | dieciséis | cerebro | side.ts:67 ← side.ts:323 (heart) |
| El banco de piedra | qué | mira | side.ts:67 ← side.ts:323 (heart) |

## 12. El Camino del Muro de la Salvación

Checkpoint transitions observed challenge scene 2.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Refugios | Refugios | scene.ts:16 ← scene.ts:27 ← parapet.ts:17 (heart, revive, ended)<br>scene.ts:16 ← scene.ts:27 ← parapet.ts:20 (heart, shield)<br>scene.ts:16 ← scene.ts:27 ← parapet.ts:34 (heart, shield)<br>scene.ts:16 ← scene.ts:27 ← parapet.ts:40 (heart, shield, revive, ended)<br>scene.ts:16 ← scene.ts:27 ← parapet.ts:26 (heart, shield) |
| Las troneras | martes | viernes | Open |
| El adarve | diez | hace sol | Open |
| Los rodillos | nieve | sucio | route.ts:75 ← route.ts:363 (heart, shield) |
| La muralla rota | seco | cómo | Open |
| El último arco | diciembre | dice | route.ts:75 ← route.ts:363 (heart, shield) |

## 13. La Cruz

Checkpoint transitions observed 0.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Luces de la cruz | Luces de la cruz | scene.ts:16 ← grace.ts:44 ← scene.ts:43 (heart, shield) |
| La primera pendiente | aquí | obedece | Open |
| El viñedo | come | jugamos | Open |
| El viento del monte | abre | escribe | side.ts:74 ← side.ts:380 (heart, shield) |
| La hondonada | por qué | tiene | Open |
| El claro de la Cruz | mercado | dobla | Open |

## 14. La Hondonada de los Tres Durmientes

Checkpoint transitions observed 0.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Altura de polea | Altura de polea | scene.ts:16 ← slumber.ts:32 ← scene.ts:43 (heart, revive)<br>scene.ts:16 ← slumber.ts:55 ← scene.ts:43 (heart, revive) |
| La raíz hueca | calle | bebo | side.ts:67 ← side.ts:319 (heart, shield) |
| Las madrigueras | junto a | ahora | Open |
| El anclaje | derecha | lee | side.ts:67 ← side.ts:319 (heart, shield) |
| El mirador de las bellotas | porque | tienen | side.ts:67 ← side.ts:319 (heart)<br>side.ts:74 ← side.ts:380 (heart) |
| El claro de los tres | camello | sigue | side.ts:67 ← side.ts:319 (heart) |

## 15. La Colina Dificultad

Checkpoint transitions observed challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Vías del tren | Vías del tren | scene.ts:16 ← scene.ts:27 ← spiral.ts:16 (heart, shield, ended) |
| El primer cable | señala | nada | Open |
| La canal de piedra | chico | pequeña | Open |
| La chimenea de malla | escoge | techo | Open |
| El tren del risco | mío | pueblo | Open |
| La terraza del refugio | abajo | volar | Open |

## 16. El Cenador de la Colina

Checkpoint transitions observed challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Tramos del salto | Tramos del salto | scene.ts:16 ← scene.ts:27 ← timber.ts:24 (heart, shield)<br>scene.ts:16 ← timber.ts:52 ← scene.ts:43 (heart, revive) |
| La pasarela rota | sobre | entre | Open |
| La pared del patio | lejos | lleva | Open |
| El estudio de las cajas | izquierda | aprende | Open |
| El balcón de regreso | nadie | cuántos | side.ts:67 ← side.ts:450 (heart, shield)<br>side.ts:74 ← side.ts:380 (heart, shield) |
| El banco del viajero | burro | cruza | Open |

## 17. El Paso del Gigante Maul

Checkpoint transitions observed challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Tirones | Tirones | scene.ts:16 ← scene.ts:27 ← maul-act.ts:44 (heart, shield, ended)<br>scene.ts:16 ← scene.ts:27 ← maul-act.ts:45 (heart, shield)<br>scene.ts:16 ← scene.ts:27 ← maul-act.ts:48 (heart, shield, ended)<br>scene.ts:16 ← scene.ts:27 ← maul-act.ts:51 (heart, shield, ended)<br>scene.ts:16 ← scene.ts:27 ← maul-act.ts:63 (heart, ended) |
| Los refugios | precio | subir | Open |
| El trampolín de guardia | zapato | estas | Open |
| Dos contrapesos | me acuesto | vender | Open |
| La cadena de Maul | sano | pregunta | side.ts:67 ← side.ts:385 (heart, shield) |
| El puente libre | idea | amable | Open |

## 18. El Paso de los Leones Encadenados

Checkpoint transitions observed challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Leones superados | Leones superados | scene.ts:16 ← scene.ts:27 ← chain-act.ts:26 (heart, shield)<br>scene.ts:16 ← scene.ts:27 ← chain-act.ts:54 (heart, shield)<br>scene.ts:16 ← scene.ts:27 ← chain-act.ts:55 (heart, shield, ended) |
| Tras la cerca | camisa | esta | route.ts:75 ← route.ts:322 (heart, shield) |
| Los huecos de piedra | sombrero | dinero | route.ts:75 ← route.ts:322 (heart, shield) |
| Dos rugidos | abrigo | me despierto | route.ts:75 ← route.ts:322 (heart, shield) |
| La isla de sombra | mano | me duele | route.ts:75 ← route.ts:322 (heart, shield) |
| El último farol | mis | generoso | route.ts:75 ← route.ts:322 (heart) |

## 19. El Palacio Hermoso

Checkpoint transitions observed 0.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Cruza con el corazón | Llave del guardia | scene.ts:16 ← clinic.ts:12 ← clinic.ts:25 (heart, shield)<br>scene.ts:16 ← clinic.ts:12 ← clinic.ts:35 (heart, shield)<br>scene.ts:16 ← clinic.ts:12 ← clinic.ts:50 (heart, shield) |
| El balcón de compras | ropa | comprar | Open |
| Las torres gemelas | pantalón | mirar | Open |
| El salón de vitrales | me visto | abrir | Open |
| La sala del tope | llamar | abuela | Open |
| Las fuentes altas | vecino | humilde | Open |

## 20. El Valle de la Humillación

Checkpoint transitions observed challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Sellos rotos | Sellos rotos | scene.ts:16 ← scene.ts:27 ← seals.ts:49 (heart) |
| Ascuas | vestido | cuerpo | route.ts:75 ← route.ts:305 (heart, shield) |
| La cueva de basalto | falda | caro | route.ts:75 ← route.ts:305 (heart, shield)<br>route.ts:84 ← route.ts:307 (heart, shield) |
| Losas del farol | cinturón | temprano | route.ts:75 ← route.ts:305 (heart, shield) |
| Los sellos de Apolión | me peino | dolor | route.ts:75 ← route.ts:287 (heart) |
| La cresta tranquila | prima | orgulloso | Open |

## 21. El Valle de Sombra de Muerte

Checkpoint transitions observed challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Agarres | Agarres | scene.ts:16 ← scene.ts:27 ← night.ts:115 (heart, shield, ended)<br>scene.ts:16 ← scene.ts:27 ← night.ts:30 (heart, shield, ended) |
| Dos luces | jugar | bajó | Open |
| El camino bajo | deporte | isla | Open |
| La crecida | equipo | pastor | route.ts:84 ← route.ts:271 (heart, shield) |
| Grietas de vapor | maestro | perderse | route.ts:75 ← route.ts:272 (heart, shield) |
| Los faroles gemelos | la posada | la boca | Open |

## 22. La Cueva a la Salida del Valle

Checkpoint transitions observed platform 1, challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Puertas de piedra | Puertas de piedra | scene.ts:16 ← cavern-act.ts:109 ← scene.ts:43 (heart, shield)<br>scene.ts:16 ← scene.ts:27 ← cavern-act.ts:123 (heart, shield, ended)<br>scene.ts:16 ← scene.ts:27 ← cavern-act.ts:72 (heart, shield) |
| La entrada húmeda | volvió | entró | Open |
| Las capas de pizarra | llegué | enojado | side.ts:74 ← side.ts:380 (heart, shield) |
| El obelisco | llegaron | trabajó | Open |
| La viga | fiebre | salir | Open |
| Las grietas de luz | cansado | la mano | side.ts:74 ← side.ts:340 (heart) |

## 23. La Posada de Gayo

Checkpoint transitions observed challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Platos servidos | Platos servidos | scene.ts:16 ← scene.ts:27 ← supper.ts:137 (heart, shield, ended) |
| La mesa larga | egoísta | jugador | side.ts:67 ← side.ts:317 (heart, shield)<br>side.ts:74 ← side.ts:380 (shield, ended) |
| Los sacos de harina | gigante | peleó | side.ts:67 ← side.ts:317 (heart, shield)<br>side.ts:74 ← side.ts:380 (heart, shield) |
| La cena suspendida | escucharon | se levantan | side.ts:67 ← side.ts:317 (heart, shield) |
| La repisa del fuego | la maleta | buscar | side.ts:74 ← side.ts:380 (heart, shield) |
| Las mesas de Gayo | barrio | ganado | side.ts:67 ← side.ts:317 (heart) |

## 24. La Feria de la Vanidad

Checkpoint transitions observed challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Pasos del desfile | Pasos del desfile | scene.ts:16 ← scene.ts:27 ← parade.ts:101 (heart, shield) |
| La calle ambulante | llegó | habló | route.ts:75 ← route.ts:259 (heart, shield) |
| Los toldos | vas | gritó | Open |
| Carros y acróbatas | valle | pescador | route.ts:75 ← route.ts:259 (heart, shield) |
| La galería de premios | la estación | el peligro | Open |
| El puesto tranquilo | descansar | la espalda | Open |

## 25. El Tribunal de la Feria

Checkpoint transitions observed challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Testigos libres | Testigos libres | scene.ts:16 ← scene.ts:27 ← verdict.ts:28 (heart, shield, ended) |
| La escalinata | la cena | los zapatos | side.ts:74 ← side.ts:380 (heart, shield) |
| Las tribunas | el pescado | clima | side.ts:67 ← side.ts:319 (heart, shield) |
| La balanza | cocinar | la talla | side.ts:67 ← side.ts:319 (heart, shield) |
| Los tres golpes | amargo | cobarde | side.ts:67 ← side.ts:381 (heart, shield)<br>side.ts:74 ← side.ts:380 (heart, shield) |
| El pasaje del veredicto | opinar | corto | Open |

## 26. La Casa de Mnasón

Checkpoint transitions observed challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Curación | Curación | scene.ts:16 ← scene.ts:27 ← windows.ts:42 (heart, shield, ended) |
| Las ventanas rojas | fuerte | tener hambre | Open |
| Los toldos de lino | decidir | tener razón | Open |
| Los balcones gemelos | dar gracias | el dinero | Open |
| La galería del agua | el presente | la paciencia | Open |
| La última vuelta | alegrarse | por eso | Open |

## 27. La Mina de Plata de Demas

Checkpoint transitions observed 0.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Cambio de vía | Pasa bajo el tronco | scene.ts:16 ← silver.ts:30 ← silver.ts:126 (heart, shield)<br>scene.ts:16 ← silver.ts:30 ← silver.ts:128 (heart, shield)<br>scene.ts:16 ← silver.ts:30 ← silver.ts:132 (heart, shield)<br>scene.ts:16 ← silver.ts:30 ← silver.ts:80 (heart, shield) |
| El freno | compartir | la cuenta | Open |
| El filón de plata | tonto | débil | route.ts:75 ← route.ts:242 (heart, shield) |
| La pasarela | la ropa | gastar | Open |
| El desvío de los relojes | esperar | fácil | Open |
| El montacargas | creer | además | Open |

## 28. El Pilar de Sal

Checkpoint transitions observed challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Altura de sal | Altura de sal | scene.ts:16 ← brine.ts:31 ← brine.ts:162 (heart)<br>scene.ts:16 ← scene.ts:27 ← brine.ts:166 (shield)<br>scene.ts:16 ← scene.ts:27 ← brine.ts:82 (heart, shield, ended)<br>scene.ts:16 ← scene.ts:27 ← brine.ts:150 (heart, shield) |
| La primera ráfaga | el almuerzo | tener sed | Open |
| El espinazo | pensar | probarse | Open |
| La abertura | ahorrar | el manto | Open |
| El anillo | la promesa | la paz | Open |
| La cima blanca | temer | aunque | Open |

## 29. El Río de Dios

Checkpoint transitions observed challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Letras de LUZ | Letras de LUZ | scene.ts:16 ← scene.ts:27 ← glow.ts:51 (heart, shield, ended)<br>scene.ts:16 ← scene.ts:27 ← glow.ts:78 (heart, shield) |
| El huerto | regla | letra | side.ts:67 ← side.ts:450 (heart, shield) |
| La isla redonda | el error | el salario | Open |
| Las cajas flotantes | congregarse | el mundo | Open |
| La rueda de retorno | cocina | sala | Open |
| Los dos muelles | papel | el propósito | Open |

## 30. El Prado del Atajo

Checkpoint transitions observed 0.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Salta el hoyo | Agáchate bajo el tronco | scene.ts:16 ← rush.ts:134 ← scene.ts:43 (heart, revive, ended)<br>scene.ts:16 ← rush.ts:44 ← rush.ts:106 (heart, shield)<br>scene.ts:16 ← rush.ts:44 ← rush.ts:144 (heart, shield)<br>scene.ts:16 ← rush.ts:44 ← rush.ts:148 (heart, shield, ended)<br>scene.ts:16 ← rush.ts:44 ← rush.ts:152 (heart, shield)<br>scene.ts:16 ← rush.ts:44 ← rush.ts:156 (heart, shield) |
| La hierba seca | el fracaso | la tierra | Open |
| El atajo | la tormenta | obedecer | Open |
| El agua sube | la oración | la unidad | route.ts:84 ← route.ts:220 (heart, shield) |
| Las cercas | la raíz | arreglar | Open |
| Camino al castillo | luchar | demostrar | Open |

## 31. El Castillo de la Desesperación

Checkpoint transitions observed challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Guardias distraídos | Guardias distraídos | scene.ts:16 ← scene.ts:27 ← promise-act.ts:91 (heart, shield, ended) |
| El rastrillo | memoria | la iglesia | side.ts:67 ← side.ts:313 (heart, shield) |
| La galería de celdas | el mar | el deber | side.ts:67 ← side.ts:313 (heart, shield) |
| La llave de la promesa | idioma | oír | side.ts:67 ← side.ts:313 (heart, shield) |
| El eco de Desesperación | habitación | romper | side.ts:67 ← side.ts:310 (heart) |
| La cerradura central | soportar | afirmar | Open |

## 32. Los Montes Deleitables

Checkpoint transitions observed 0.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Corderos | Corderos | scene.ts:16 ← flock.ts:193 ← flock.ts:264 (heart, shield, ended)<br>scene.ts:16 ← flock.ts:222 ← scene.ts:43 (heart, revive) |
| El redil | el siervo | la reunión | Open |
| La escalera de abrigo | el vecino | resistir | Open |
| La canal nevada | el esfuerzo | el culto | side.ts:67 ← side.ts:302 (heart, shield) |
| Los vientos altos | el trueno | intentar | side.ts:74 ← side.ts:380 (heart) |
| La casa del pastor | la lucha | negar | Open |

## 33. El Precipicio del Error

Checkpoint transitions observed platform 25, challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Relojes cruzados | Relojes cruzados | scene.ts:16 ← hour.ts:202 ← scene.ts:43 (heart, shield, revive)<br>scene.ts:16 ← hour.ts:41 ← hour.ts:68 (heart, shield, revive, ended)<br>scene.ts:16 ← scene.ts:27 ← hour.ts:178 (heart, shield) |
| Las grietas doradas | suponer | mina | side.ts:74 ← side.ts:380 (heart, shield) |
| La escalera partida | bolsa | plata | Open |
| Las sombras del canal | teatro | el derecho | side.ts:74 ← side.ts:340 (heart, shield) |
| Los pasamanos | la confianza | la compasión | side.ts:74 ← side.ts:380 (heart, shield) |
| El último filo | en definitiva | el destino | Open |

## 34. Las Tumbas del Monte Cautela

Checkpoint transitions observed challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Destellos | Destellos | scene.ts:16 ← scene.ts:27 ← mirrors.ts:60 (heart, shield, ended) |
| La hilera de piedra | la redención | la gracia | Open |
| La niebla baja | la ley | el perdón | Open |
| Los corredores de luz | la libertad | el pueblo | Open |
| El lazo del regreso | la soledad | traicionar | side.ts:67 ← side.ts:319 (heart, shield)<br>side.ts:74 ← side.ts:380 (heart, shield) |
| El hito | si bien | la providencia | Open |

## 35. La Encrucijada del Adulador

Checkpoint transitions observed challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Regalos evitados | Regalos evitados | scene.ts:16 ← scene.ts:27 ← flatter.ts:96 (heart, shield, ended) |
| Dos sendas | la conclusión | museo | Open |
| La trampa | preguntar | palacio | Open |
| El tabique | la gratitud | edificio | Open |
| Las imágenes | el consuelo | la angustia | Open |
| El puente estrecho | regresar | empezar | Open |

## 36. La Tierra Encantada

Checkpoint transitions observed challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Hierbas | Hierbas | scene.ts:16 ← dream.ts:55 ← dream.ts:155 (heart, shield)<br>scene.ts:16 ← scene.ts:27 ← dream.ts:188 (heart, shield)<br>scene.ts:16 ← scene.ts:27 ← dream.ts:84 (heart, shield) |
| El brezo | la culpa | contradecir | Open |
| El enjambre | el pecado | el castigo | route.ts:75 ← route.ts:201 (heart, shield) |
| La niebla viajera | la envidia | el gobierno | Open |
| Bajo la raíz | consolar | el rencor | Open |
| El claro | a propósito | el misterio | route.ts:75 ← route.ts:201 (heart, shield) |

## 37. El Cenador del Perezoso

Checkpoint transitions observed challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Rebotes seguidos | Rebotes seguidos | scene.ts:16 ← elastic.ts:119 ← elastic.ts:206 (heart, revive)<br>scene.ts:16 ← elastic.ts:196 ← elastic.ts:211 (heart, shield, revive, ended)<br>scene.ts:16 ← scene.ts:27 ← elastic.ts:165 (heart, shield, ended) |
| El primer rebote | cambiar | la cumbre | Open |
| Las cuerdas gemelas | construir | la plenitud | Open |
| Los dos impulsos | el profeta | ensalzar | Open |
| La cortina de hojas | amonestar | la clemencia | Open |
| La bajada del jardín | número | internet | Open |

## 38. Los Jardines de Beulah

Checkpoint transitions observed challenge scene 2.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Flores abiertas | Flores abiertas | scene.ts:16 ← scene.ts:27 ← bloom.ts:79 (heart, shield, revive, ended)<br>scene.ts:16 ← scene.ts:27 ← bloom.ts:89 (heart, shield, revive, ended)<br>scene.ts:16 ← scene.ts:27 ← bloom.ts:115 (heart, shield) |
| La primera flor | de repente | la perseverancia | Open |
| El huerto alto | el sendero | la profecía | Open |
| Las terrazas giratorias | el abismo | enaltecer | Open |
| Los puentes vivos | la sensatez | la rectitud | Open |
| La curva del río | la codicia | mono | Open |

## 39. El Río de la Muerte

Checkpoint transitions observed challenge scene 1.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Compuertas | Compuertas | scene.ts:16 ← scene.ts:27 ← locks.ts:166 (heart, shield) |
| Los tres muelles | la prudencia | tener paciencia | Open |
| La primera isla | minuto | hacer caso | Open |
| Las balsas cruzadas | esclarecer | crear | Open |
| El agua honda | la mesura | siglo | Open |
| La orilla iluminada | la avaricia | noticia | Open |

## 40. La Ciudad Celestial

Checkpoint transitions observed 0.

| Level | Earlier prize | Later prize | Observed damage branches |
| --- | --- | --- | --- |
| Bonus challenge | Sellos del rey | Sellos del rey | scene.ts:16 ← relay.ts:36 ← relay.ts:137 (heart, shield)<br>scene.ts:16 ← relay.ts:36 ← relay.ts:178 (heart, revive)<br>scene.ts:16 ← relay.ts:36 ← relay.ts:238 (heart, revive)<br>scene.ts:16 ← relay.ts:36 ← relay.ts:241 (heart, revive)<br>scene.ts:16 ← relay.ts:36 ← relay.ts:150 (heart, shield)<br>scene.ts:16 ← relay.ts:36 ← relay.ts:251 (heart, revive) |
| El pozo de marfil | dar fruto | la parábola | Open |
| La galería de la espera | la templanza | sin querer | side.ts:74 ← side.ts:380 (heart, shield) |
| La galería de los pasos | la gloria | fomentar | Open |
| La galería de la integridad | exhortar | la integridad | side.ts:67 ← side.ts:310 (heart, shield)<br>side.ts:74 ← side.ts:380 (shield) |
| La puerta del rey | la generosidad | mensaje | Open |

## Evidence files

- [hazard-sweep-1-40.json](hazard-sweep-1-40.json)
- [hazard-sweep-checkpoints-1-40.json](hazard-sweep-checkpoints-1-40.json)
- [hazard-sweep-fixtures-1-40.json](hazard-sweep-fixtures-1-40.json)
- [hazard-sweep-mutations-1-40.json](hazard-sweep-mutations-1-40.json)
- [hazard-sweep-targeted-1-40.json](hazard-sweep-targeted-1-40.json)
- [Prize event ledger](path-heart-prizes.json)
- [Damage-source register and unresolved branches](hazard-source-register.json)
- [Game 25 false-witness heart loss, checkpoint return and shield protection](evidence/25-decoy-d51a4202.json)
- [Game 22 air depletion, cave-in and subsequent recovery](evidence/22-lower-d51a4202.json)
- [Game 40 bridge, current, guard, elevator, bells and delivery](evidence/40-full-d51a4202.json)
- [Game 38 final-terrace fall](evidence/38-finish-d51a4202-out-of-rhythm-falls-to-lower-terrace.png)
- [Game 2 first hidden prize in the mobile browser](evidence/heart-prizes-d51a4202/02-challenge-first.png)
- [Game 2 second hidden prize in the mobile browser](evidence/heart-prizes-d51a4202/02-challenge-second.png)

Real iPhone speaker and touch testing remains pending.
