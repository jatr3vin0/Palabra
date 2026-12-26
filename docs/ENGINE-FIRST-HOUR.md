# A beginner’s first hour and three returns

Chromium phone replay, one initially empty save. Days 1 and 7 upright (393 × 750), days 2 and 38 sideways (741 × 323). Day 38 follows 30 missed days. Each hour uses the game clock, accelerated timers and simulated clip completion. No physical phone or child took this test.

The inspector opens lessons and games directly, uses recorded movement, steers wrong on every fifth portal choice starting at the second, and occasionally changes a game answer to a miss. These are recorded outcomes, not estimates of a child’s ability. It samples three games between roads regardless of wins, so this does not test unlocking.

Read each minute left to right. **P** shows a picture with a voice cue, **V** logs the road saying a word, **E** asks by ear with pictures, **B** uses the picture board or road, **W** asks for print, **T** is a text meeting, **+** is right and **−** is wrong. **F+** is a guided find in the lesson. **B** includes road events reported as answers during action. The log cannot tell which required independent recall. Repeated lesson-save notifications are omitted. The last column counts other road voice calls, including repeated directions. Audio output was not verified.

Day | New picture labels | Road answers | Game answers | Misses | Close repeats on roads | Close repeats in games | Unseen at scoring | Other road cues
---|---:|---:|---:|---:|---:|---:|---:|---:
1 | 161 | 176 | 137 | 43 | 16 | 3 | 1 | 570
2 | 109 | 140 | 179 | 47 | 19 | 0 | 0 | 502
7 | 111 | 135 | 184 | 46 | 16 | 0 | 0 | 476
38 | 112 | 124 | 191 | 38 | 10 | 0 | 0 | 519

A close repeat has fewer than three other answers in between. New labels include pictured instructions. “Unseen” checks the store when scoring, which cannot prove the player looked at the image or heard the clip.

**Parent’s verdict.** The four movements are manageable. On day 2 the first four words are castillo, uva, norte and casa. Day 7 starts on oveja and pan. After the break the game opens with familiar olla, rojo, norte and el guardia. The road is still too fast. The child hears “Corre a los techos” before this lesson has explained it. A successful crossing can register a right answer within seconds of the picture. Even a perfect road score would overstate learning. The later games have room to practise, but a miss near the end can wait until another visit.

On day 1 the first road alone gives 32 scored outcomes in 430 seconds, including a second olla with no intervening answer. The game marks escudo unseen at 46:08, although the road said el escudo at 45:23. The word log and the save disagree. See the handoff in ENGINE-REPORT.md.

Run `scripts/inspect/taught.hour.cjs` against the unminified quest build with `SITE` and `PATHS` set. Each event includes seconds, activity, word, mode and outcome.

<details><summary>Day 1 · 21 starts</summary>

Minute | Word events | Other road cues
---|---|---:
1 | **road1** P derecha · P izquierda · P salta · P abre · P casa · V casa · B+ casa · P rojo · V rojo | 22
2 | **road1** V rojo · B+ rojo · P hola · V hola · B+ hola · P adiós · V adiós | 26
3 | **road1** B+ adiós · P leche · V leche · B+ leche · P castillo · B+ adiós · B− hola · B+ derecha · V castillo · V castillo · B+ castillo · P verde · V verde · B+ verde | 10
4 | **road1** P campo · V campo · B+ campo · P mucho gusto · V mucho gusto · P olla · V olla · B+ olla · P ventana · B+ olla · B+ verde · B+ izquierda · V ventana · V ventana | 11
5 | **road1** B+ ventana · P uva · V uva · B+ uva · P barro · V barro · P norte · V norte · B+ norte · P colina · V colina · P ciudad · B− barro · B+ ventana | 12
6 | **road1** B+ salta · V ciudad · V ciudad · B+ ciudad · P amarillo · V amarillo · B+ amarillo · P pez · V pez · B+ pez · P paloma · V paloma · B+ paloma · P estrella · V estrella · P corona | 10
7 | **road1** B+ ciudad · B+ estrella · B− barro · V corona · V corona · B+ corona · P puente · V puente · P la niebla · V la niebla · B+ la niebla · P la campana · V la campana · B+ la campana · P el guardia · V el guardia | 12
8 | **road1** B+ el guardia / **simon** P escucha · P mira · F+ mira · F+ escucha · P escucha · P mira · P toca · E− hola · E+ adiós · E+ casa · E+ rojo · E+ casa · E+ leche | 1
9 | **simon** E+ rojo · E+ casa · E− adiós · E+ leche / **piedras** P apunta · P piedra · F+ apunta · F+ piedra · P apunta · P salta · P piedra · E+ hola · E+ rojo · E+ adiós · E+ casa | 0
10 | **piedras** E− leche · E+ hola · E+ rojo · E− adiós / **aviones** P vuela · P recoge · F+ recoge · F+ vuela · P vuela · P recoge · P baja · P verde · E− leche | 0
11 | **aviones** E+ casa · E+ hola · E+ adiós · E+ rojo · E− leche · E+ casa · E+ hola | 0
12 | **aviones** E+ adiós · E+ rojo / **road2** P sigue · P cruza · P pan · P árbol · F+ sigue · F+ cruza · F+ pan · V pan | 12
13 | **road2** V pan · B+ pan · V árbol · B+ árbol | 26
14 | **road2** P oveja · V oveja · B+ oveja · P blanco · V blanco · B+ blanco · P planta · V planta · B+ planta · P queso · B+ pan · B− árbol · B+ leche · V queso · V queso | 13
15 | **road2** B+ queso · P bosque · V bosque · P buenos días · V buenos días · B+ buenos días · P hasta luego · V hasta luego · P mesa · V mesa · B+ mesa · P puerta · B+ queso | 12
16 | **road2** B+ hasta luego · B+ derecha · V puerta · V puerta · B+ puerta · P cesta · V cesta · P fruta · V fruta · B+ fruta · P hielo · V hielo · B+ hielo · P sur · V sur | 10
17 | **road2** B+ sur · P cueva · B− cesta · B+ puerta · B+ casa · V cueva · V cueva · B+ cueva · P negro · V negro · B+ negro · P caballo · V caballo · B+ caballo · P pájaro · V pájaro | 14
18 | **road2** B+ pájaro · P flor · V flor · P playa · B+ cueva · B+ pájaro · B− cesta · V playa · V playa · B+ playa · P montaña · V montaña | 16
19 | **road2** P el mosquito · V el mosquito · P tren · V tren · P la bota · V la bota · B+ la bota / **bandejas** P lleva · P comida · F+ comida · F+ lleva · P lleva · P comida · P rápido · E+ hola · E+ adiós | 5
20 | **bandejas** E+ casa · E+ rojo · E+ leche · E− olla · E+ adiós · E+ casa · E+ rojo · E+ olla · E+ leche | 0
21 | **bandejas** E+ casa · E+ castillo / **escalada** P sube · P salta · P sube · P montaña · E+ campo · E− verde · E+ olla · E− hola | 0
22 | **parejas** P toca · P une · F+ une · F+ toca · P mira · P toca · P une · P igual · B+ adiós · B− leche · B+ rojo · B+ hola · B+ verde · B− casa | 0
23 | **parejas** B+ castillo · B+ olla · B+ leche · B− casa / **road3** P corre · P vuelve · P agua · P fuego · F+ corre · F+ vuelve · F+ agua · B+ agua · V fuego | 2
24 | **road3** V fuego · B+ fuego · P lago · V lago · B+ lago · P gato · V gato | 27
25 | **road3** B+ gato · P sal · V sal · B+ sal · V piedra · B+ fuego · B− lago · B+ casa · V piedra · B+ piedra · P luz · V luz | 14
26 | **road3** B+ luz · P pantano · V pantano · B+ pantano · P buenas tardes · V buenas tardes · B+ buenas tardes · P por favor · V por favor · B+ por favor · P silla · V silla · B+ pantano · B+ piedra · B+ campo · V silla | 17
27 | **road3** B+ silla · P tienda · V tienda · B+ tienda · P saco · V saco · B+ saco · P huevo · V huevo · B+ huevo · P trigo · V trigo | 6
28 | **road3** B+ trigo · P serpiente · V serpiente · B− saco · B+ tienda · B+ hola · V serpiente · B+ serpiente · P este · V este · B+ este · P naranja · V naranja · B+ naranja · P vaca · V vaca | 15
29 | **road3** B+ vaca · P sol · V sol · B+ sol · P espada · B+ serpiente · B+ sol · B− verde · V espada · V espada · B+ espada · V el barro | 12
30 | **road3** P la carga · V la carga · B+ la carga · P la llave · V la llave · B+ la llave / **simon** P escucha · P mira · P toca | 2
31 | **simon** E+ castillo · E− olla · E+ casa · E− leche · E+ campo · E+ rojo · E− hola / **piedras** P apunta · P salta · P piedra · E− verde · E− olla | 0
32 | **piedras** E+ leche · E− hola / **aviones** P baja · P vuela · P recoge · P baja · P verde · E+ verde · E+ olla · E− leche · E+ hola | 0
33 | **aviones** E+ adiós · E+ verde · E− olla · E+ leche · E+ hola · E+ castillo / **road4** P rebota | 0
34 | **road4** P pisa · P perro · P río · F+ rebota · F+ pisa · F+ perro · V perro · B+ perro · V río · P azul · V azul · B+ azul · P oeste · V oeste · B+ oeste · P buenas noches · V buenas noches | 10
35 | **road4** P gracias · B+ buenas noches · B− oeste · B+ casa · V gracias · V gracias · P camino · V camino · V camino · B+ camino · P cama · V cama · B+ cama · P moneda · V moneda | 16
36 | **road4** B+ moneda · P pared · V pared · B+ pared · P miel · B+ gracias · B+ moneda · B+ olla · V miel · V miel · B+ miel · P plato · V plato | 20
37 | **road4** V plato · P maíz · V maíz · B+ maíz · P roca · V roca · P desierto · V desierto | 11
38 | **road4** B+ desierto · P santuario · B− miel · B+ maíz · B+ verde · V santuario · V santuario · B+ santuario · P morado · V morado · B+ morado · P león · V león | 22
39 | **road4** P luna · V luna · B+ luna · P libro · V libro · P barco · V barco · B+ luna · B+ león · B− leche · V barco · P parque · V parque | 20
40 | **road4** B+ parque · P la ayuda · V la ayuda · P la flecha · V la flecha · B+ la flecha / **bandejas** P rápido · P lleva · P comida · P rápido · E+ hola · E− casa | 7
41 | **bandejas** E+ castillo · E+ leche · E+ campo · E+ olla · E+ casa · E+ adiós · E+ rojo · E+ izquierda · E+ uva | 0
42 | **bandejas** E+ campo · E+ verde / **escalada** P salta · P sube · P montaña · E+ leche · E+ casa · E+ norte · E+ ventana | 0
43 | **escalada** E+ hola · E− salta · E− castillo / **parejas** P igual · P mira · P toca · P une · P igual · B+ olla | 0
44 | **parejas** B+ leche · B+ adiós · B+ casa · B+ castillo · B+ salta · B+ campo · B+ izquierda · B+ rojo | 0
45 | **parejas** B− castillo · B+ leche · B− uva · B+ verde · B+ campo · B+ norte / **road5** P toma · P gira · P el mapa · P el viento · F+ toma · F+ gira · F+ el mapa | 0
46 | **road5** B+ el mapa · V el viento · B+ el viento · V el escudo · P el pastor · V el pastor · B+ el pastor · P muchas gracias · V muchas gracias · B+ muchas gracias · P la lámpara | 11
47 | **road5** B+ muchas gracias · B− escudo · B+ ventana · V la lámpara · V la lámpara · B+ la lámpara · P el violín · V el violín | 22
48 | **road5** V el violín · B+ el violín · P la nube · V la nube · B+ la nube · P el vestido · V el vestido · B+ el vestido · P la araña · V la araña · B+ la araña · P disculpe · B+ la lámpara | 13
49 | **road5** B+ el violín · B+ escudo · V disculpe · V disculpe · B+ disculpe · P madre · V madre · B+ madre · P el polvo · V el polvo · B+ el polvo · P la venda · V la venda · B+ la venda · P la máscara · V la máscara | 11
50 | **road5** B+ la máscara · P el tambor · B− la máscara · B+ madre · B+ olla · V el tambor · V el tambor · B+ el tambor · P el girasol · V el girasol · B+ el girasol · P la abeja · V la abeja | 16
51 | **road5** B+ la abeja · V comida · B+ comida · P hijo · V hijo · B+ hijo · P Dios · B+ el girasol · B+ el tambor · B− casa · V Dios · V Dios · B+ Dios · P cielo · V cielo | 14
52 | **road5** B+ cielo · P película · V película · B+ película · P tinieblas · V tinieblas · B+ tinieblas · V llave / **simon** E+ salta | 7
53 | **simon** E+ rojo · E− izquierda · E+ ventana · E+ castillo · E+ olla · E+ leche · E+ verde · E+ uva / **piedras** E+ norte · E+ casa · E+ izquierda · E+ amarillo | 0
54 | **piedras** E+ castillo · E+ uva · E+ casa · E+ izquierda / **aviones** E+ pez · E+ paloma | 0
55 | **aviones** E+ hola · E+ adiós · E+ salta · E− campo · E+ rojo · E+ ventana | 0
56 | **aviones** E+ olla / **road6** P atrapa · P libera · P avión · P la cadena · F+ atrapa · F+ libera · F+ avión · V avión · B+ avión · V la cadena · B+ la cadena · P la escoba · V la escoba | 4
57 | **road6** B+ la escoba · P la fuente · V la fuente · B+ la fuente · P hotel · V hotel · B+ hotel · P usted · B+ la cadena · B− la fuente · B+ campo · V usted · V usted · P la celda · V la celda | 18
58 | **road6** V la celda | 14
59 | **road6** B+ la celda · P fiesta · V fiesta · P el casco · V el casco · B+ el casco · P la biblioteca · V la biblioteca · B+ la biblioteca · P baño · V baño · B+ usted · B+ el casco · B+ amarillo · V baño | 18
60 | **road6** B+ baño · P el murciélago · V el murciélago · B+ el murciélago · P el anillo · V el anillo · P correo · V correo · B+ correo · P tarjeta · V tarjeta | 9

</details>

<details><summary>Day 2 · 24 starts</summary>

Minute | Word events | Other road cues
---|---|---:
1 | **bandejas** E+ castillo · E+ uva · E− norte · E+ casa · E+ salta · E+ izquierda · E+ pez · E− campo · E+ paloma | 0
2 | **bandejas** E+ norte · E+ leche · E+ amarillo · E+ campo · E+ paloma / **escalada** E+ ciudad · E+ estrella | 0
3 | **escalada** E+ corona · E+ norte · E+ campo · E+ la niebla · E− la campana | 0
4 | **escalada** E+ verde / **parejas** B− campo · B− hola · B+ adiós · B+ norte · B+ rojo | 0
5 | **parejas** B+ la campana · B+ ventana · B+ campo · B+ corona · B− castillo / **road6** P barre · P espera · P la mariposa · P la zanahoria · F+ barre · F+ espera · F+ la mariposa · V avión | 1
6 | **road6** B+ avión · V la cadena · B+ la cadena · V la escoba · B+ la escoba · V la fuente · B+ la fuente · V hotel · B+ hotel | 7
7 | **road6** B+ la cadena · B− la fuente · B+ ciudad · V usted · V usted · V la celda | 23
8 | **road6** V la celda · B+ la celda · V fiesta · V el casco · B+ el casco · V la biblioteca | 10
9 | **road6** B+ la biblioteca · V baño · B+ la biblioteca · B+ usted · B+ estrella · V baño · B+ baño · V el murciélago · B+ el murciélago · V el anillo | 19
10 | **road6** V correo · B+ correo · V tarjeta · B+ tarjeta · V la mariposa · B− el anillo · B+ el murciélago · B+ la niebla · V la mariposa | 15
11 | **road6** B+ la mariposa · V la zanahoria · B+ la zanahoria · P lo siento · V lo siento · P padre · V padre · P música · V música | 10
12 | **road6** P amor · B+ música · B+ lo siento · B− el anillo · V amor · V amor · P día · V día · B+ día · P creó · V creó | 16
13 | **road6** B+ creó · P imagen · V imagen · B+ imagen · P mañana · V mañana / **simon** E+ hola · E+ la niebla · E+ norte · E+ casa | 4
14 | **simon** E+ la campana · E+ izquierda · E+ campo · E+ rojo / **piedras** E+ corona · E− castillo · E+ ciudad · E+ estrella · E− hola | 0
15 | **piedras** E+ olla · E+ castillo · E+ uva / **aviones** E+ hola · E+ el guardia · E− oveja · E+ castillo | 0
16 | **aviones** E+ salta · E+ hola · E+ pez · E− oveja · E− leche / **road7** P sal · P atrae · P la vela · P el dragón · F+ sal · F+ atrae · F+ la vela · V la vela | 0
17 | **road7** V la vela · B+ la vela · V el dragón · P hasta mañana · V hasta mañana | 18
18 | **road7** T soy · V soy · B+ soy · P el piano · V el piano · B+ el piano · P el telescopio · B+ la vela · B− hasta mañana · B+ la campana · V el telescopio · V el telescopio · B+ el telescopio · P el miedo · V el miedo | 16
19 | **road7** P de nada · V de nada · B+ de nada · P familia · V familia · P el aceite · V el aceite · B+ el aceite · P noche · B+ familia · B+ el telescopio · B+ hasta mañana · V noche · V noche | 16
20 | **road7** B+ noche · P el bastón · V el bastón · B+ el bastón · P el cactus · V el cactus · B+ el cactus · P las joyas · V las joyas · B+ las joyas · P el globo · V el globo | 9
21 | **road7** B+ el globo · P el reloj · B− el globo · B+ noche · B+ campo · V el reloj · V el reloj · B+ el reloj · P el candado · V el candado · B+ el candado · P el gigante · V el gigante | 15
22 | **road7** B+ el gigante · P el arcoíris · V el arcoíris · P hermano · V hermano · B+ hermano · P hija · V hija · B+ el reloj · B+ el candado · B− el guardia · V hija · B+ hija · P canción · V canción | 18
23 | **road7** B+ canción · P vio · V vio · B+ vio · P foto · V foto · B+ foto / **bandejas** E+ castillo · E− hola | 6
24 | **bandejas** E+ campo · E− oveja · E+ adiós · E+ leche · E+ la campana · E+ casa · E+ el guardia · E+ hola · E+ uva | 0
25 | **bandejas** E− amarillo / **escalada** E+ oveja · E+ el guardia · E+ hola · E+ amarillo | 0
26 | **escalada** E+ castillo · E+ blanco · E+ oveja | 0
27 | **parejas** B+ amarillo · B+ la campana · B+ paloma · B+ estrella · B+ ventana · B+ verde · B+ la niebla | 0
28 | **parejas** B+ leche · B+ norte · B+ izquierda · B+ hola · B+ rojo / **road8** P cambia · P pasa · P el cuadro · P me llamo · F+ cambia · F+ pasa · F+ el cuadro · V el cuadro | 4
29 | **road8** V el cuadro · B+ el cuadro · V me llamo · P aeropuerto · V aeropuerto | 18
30 | **road8** B+ aeropuerto · P la hierba · V la hierba · B+ la hierba · P el dulce · V el dulce · B+ el dulce · T eres · B+ me llamo · B− aeropuerto · B+ el guardia · V eres · V eres · P perdón · V perdón | 17
31 | **road8** P el sudor · V el sudor · B+ el sudor · P coche · V coche · B+ coche · P la batalla · V la batalla · B+ la batalla · P la fe · B+ el sudor | 12
32 | **road8** B+ perdón · B+ blanco · V la fe · V la fe · P piso · V piso · B+ piso · P la bandera · V la bandera · P carta · V carta · B+ carta · P la esperanza · V la esperanza | 17
33 | **road8** P la manzana · V la manzana · B− carta · B+ piso · B+ oveja · V la manzana · B+ la manzana · P café · V café · P regalo · V regalo · B+ regalo · P hermana · V hermana | 18
34 | **road8** P bueno · V bueno · B+ bueno · P tierra · V tierra · B+ regalo · B+ café · B− amarillo · V tierra · B+ tierra · T principio · V principio | 17
35 | **road8** T era · V era · P hombre · V hombre · B+ hombre / **simon** E− hola · E− casa | 5
36 | **simon** E+ el guardia · E+ olla · E− ventana / **piedras** E+ amarillo · E− hola · E+ blanco · E+ casa · E+ ventana · E+ oveja | 0
37 | **piedras** E+ hola · E+ amarillo / **aviones** E+ ventana · E+ árbol · E+ planta · E+ casa | 0
38 | **aviones** E+ pan · E+ hola · E+ árbol · E+ buenos días / **road9** P ve · P golpea · P jardín · P uno · F+ ve · F+ golpea · F+ jardín | 0
39 | **road9** V jardín · B+ jardín · V uno · T sábado · V sábado · B+ sábado · P escuela · V escuela · B+ escuela · P estudiante · V estudiante · P hace viento | 10
40 | **road9** B+ jardín · B− uno · B+ mesa · V hace viento · V hace viento · B+ hace viento · P ocho · V ocho · P fecha · V fecha · B+ fecha · P teléfono · V teléfono · B+ teléfono · P cámara · V cámara | 12
41 | **road9** B+ cámara · T tienes · V tienes · B+ fecha · B+ teléfono · B+ uno · V tienes · P once · V once · P junio · V junio | 19
42 | **road9** B+ junio · P hospital · V hospital · B+ hospital · P nublado · V nublado · P salud · B− once · B+ junio · B+ amarillo · V salud · V salud · B+ salud · P dieciocho · V dieciocho | 19
43 | **road9** V dieciocho · P septiembre · V septiembre · B+ septiembre · P oscuro · V oscuro | 20
44 | **road9** P invierno · V invierno · B+ invierno · P bebé · V bebé · B+ salud · B+ dieciocho · B− once · V bebé · B+ bebé · P dónde · V dónde · B+ dónde · P cuál · V cuál · B+ cuál · P papá · V papá | 16
45 | **road9** P paz · V paz · B+ paz / **bandejas** E+ planta · E+ la campana · E+ casa · E+ pan · E− hola | 3
46 | **bandejas** E− adiós · E+ árbol · E+ pez · E+ buenos días · E+ hola · E+ izquierda · E+ adiós · E+ amarillo · E− corona | 0
47 | **escalada** E+ hola · E+ adiós · E+ ciudad · E− corona · E+ salta · E+ planta | 0
48 | **escalada** E+ casa · E+ pan | 0
49 | **parejas** B+ árbol · B+ la niebla · B+ corona · B+ buenos días · B− pan · B+ queso · B+ campo · B+ uva · B− oveja | 0
50 | **parejas** B+ castillo · B+ olla · B− pan / **road10** P nada · P entrega · P español · P años · F+ nada · F+ entrega · F+ español · V español · B+ español · V años | 6
51 | **road10** P dos · V dos · B+ dos · T miércoles · V miércoles · B+ miércoles · P cinco · V cinco · P domingo · B+ dos · B− cinco · B+ hola | 14
52 | **road10** V domingo · V domingo · B+ domingo · P nueve · V nueve · B+ nueve · P hora · V hora · P hace frío · V hace frío · B+ hace frío · P doce · V doce · P marzo · B+ domingo · B+ hace frío | 14
53 | **road10** B+ cinco · V marzo · V marzo · B+ marzo · P llueve · V llueve · V llueve · P viejo · V viejo | 20
54 | **road10** B+ viejo · P frío · V frío · B+ frío · P quince · V quince · P julio · B− quince · B+ viejo · B+ corona · V julio · V julio · B+ julio · P mojado · V mojado | 14
55 | **road10** B+ mojado · P verano · V verano · B+ verano · P tiempo · V tiempo · P diecinueve · V diecinueve · P octubre · B+ verano · B+ mojado · B− quince | 14
56 | **road10** V octubre · V octubre · B+ octubre · P quién · V quién · B+ quién · T hay · V hay · P me gusta · V me gusta · P ora · V ora / **simon** E− queso | 10
57 | **simon** E+ pez · E+ oveja · E+ ventana · E+ pan · E+ olla · E+ leche · E− castillo · E+ hola · E− paloma / **piedras** E+ queso · E+ castillo · E+ corona | 0
58 | **piedras** E+ paloma · E+ oveja · E+ pan · E− queso · E+ castillo / **aviones** E− paloma | 0
59 | **aviones** E+ estrella · E+ queso · W+ verde · E+ norte · E− paloma · E− rojo / **bandejas** E+ queso · E+ olla | 0
60 | **bandejas** E+ el guardia · E+ paloma · E+ planta · E+ rojo · E+ blanco · E+ castillo · E+ la campana · E+ corona · E+ rojo | 0

</details>

<details><summary>Day 7 · 25 starts</summary>

Minute | Word events | Other road cues
---|---|---:
1 | **escalada** E− oveja · E+ pan · E+ hola · E+ castillo · E+ casa · E+ oveja | 0
2 | **escalada** E+ leche · E+ queso | 0
3 | **parejas** B+ paloma · B+ corona · B+ rojo · B+ campo · B+ amarillo · B+ adiós · B+ uva · B+ salta | 0
4 | **parejas** B+ izquierda · B+ ventana · B+ norte · B+ leche / **simon** E+ el guardia · E+ ciudad · E+ hola · E+ árbol · E+ salta · E+ izquierda | 0
5 | **simon** E+ oveja · E+ blanco / **road11** P desliza · P usa · P televisión · P lunes · F+ desliza · F+ usa · F+ televisión · V televisión · B+ televisión · V lunes · B+ lunes · P tres · V tres · P jueves · V jueves | 5
6 | **road11** B+ jueves · P profesor · V profesor · B+ profesor · P hace calor · B+ televisión · B− jueves · B+ paloma · V hace calor · V hace calor | 15
7 | **road11** B+ hace calor · P seis · V seis · P enero · V enero · B+ enero · P radio · V radio · P cine · V cine · B+ cine · P universidad · V universidad · B+ cine · B+ seis | 12
8 | **road11** B+ la niebla · V universidad · B+ universidad · P trece · V trece · B+ trece · P abril · V abril · B+ abril · P policía · V policía · P caliente · V caliente | 11
9 | **road11** B+ caliente · P limpio · V limpio · V limpio | 22
10 | **road11** B+ limpio · P dieciséis · V dieciséis · P noviembre · V noviembre · B+ noviembre · P cerebro · V cerebro · P otoño · V otoño · B+ otoño · P qué · B− noviembre · B+ dieciséis · B+ oveja · V qué · V qué | 16
11 | **road11** B+ qué · P mamá · V mamá · B+ mamá · T está · V está · B+ está · V mira · B+ mira / **piedras** E+ paloma · E− buenos días | 5
12 | **piedras** E+ pez · E+ estrella · E+ planta · E− la campana · E− buenos días / **aviones** E+ olla · E+ verde | 0
13 | **aviones** E+ la campana · E− buenos días · E+ pan · E+ castillo · W+ casa · E+ la campana | 0
14 | **aviones** E+ buenos días / **bandejas** E+ oveja · E− campo · E+ hasta luego · E− buenos días · E+ casa · E+ queso · E+ campo | 0
15 | **bandejas** E− la niebla / **road12** P suma · P frena · P cero · P martes · F+ suma · F+ frena · F+ cero · V cero · B+ cero · V martes · B+ martes · P cuatro · V cuatro · B+ cuatro · P viernes · V viernes | 6
16 | **road12** B+ viernes · P siete · V siete · B+ siete · P hoy · B+ viernes · B− martes · B+ buenos días · V hoy · V hoy · B+ hoy · P diez · V diez | 15
17 | **road12** B+ diez · P febrero · V febrero · B+ febrero · P hace sol · V hace sol · B+ hace sol · P catorce · V catorce · B+ catorce · P mayo · B+ hace sol · B+ diez · B+ la campana · V mayo · V mayo | 13
18 | **road12** B+ mayo · P nieve · V nieve · B+ nieve · P nuevo · V nuevo · B+ nuevo · P sucio · V sucio · B+ sucio · P diecisiete · V diecisiete | 8
19 | **road12** V diecisiete · B+ diecisiete · P agosto · B− nieve · B+ diecisiete | 20
20 | **road12** B+ hasta luego · V agosto · V agosto · B+ agosto · P seco · V seco · B+ seco · P primavera · V primavera · B+ primavera · T cómo · V cómo · B+ cómo · P veinte · V veinte | 12
21 | **road12** B+ veinte · P diciembre · B+ seco · B+ veinte · B− campo · V diciembre · V diciembre · B+ diciembre · P cuándo · V cuándo · B+ cuándo · T tengo · V tengo | 15
22 | **road12** P dice · V dice · B+ dice / **escalada** E+ la niebla · E+ buenos días · E+ la campana · E+ campo | 2
23 | **escalada** E+ derecha · E+ fruta · E+ hielo · E+ corona | 0
24 | **parejas** B+ hola · B+ campo · B+ rojo · B+ sur · B+ hasta luego · B+ leche · B+ ciudad · B+ puerta | 0
25 | **parejas** B+ negro · B+ sur · B− adiós · B+ amarillo · B+ el guardia · B+ uva · B− ventana / **simon** E+ buenos días | 0
26 | **simon** E+ estrella · E+ adiós · E+ norte · E+ ciudad · E+ derecha · E− fruta · E− hola · E+ hielo · E+ amarillo / **road13** P entra · P rompe · P niña · P aquí · F+ entra · F+ rompe · F+ niña · V niña | 1
27 | **road13** V aquí · B+ aquí · P como · V como · B+ como · P obedece · V obedece · P grande · V grande · B+ grande · P debajo · B+ obedece · B− grande | 13
28 | **road13** B+ campo · V debajo · V debajo · B+ debajo · P come · V come · B+ come · P detrás · V detrás · P jugamos · V jugamos · P recto · V recto · B+ recto · T muy | 14
29 | **road13** B+ detrás · B+ come · B+ puerta · V muy · V muy · V abre · B+ abre · T perdición · V perdición · P escribe · V escribe · B+ escribe · P voy · V voy | 17
30 | **road13** B+ voy · T nunca · B− escribe · B+ voy · B+ negro · V nunca · V nunca · T por qué · V por qué · B+ por qué · P comer · V comer · B+ comer · T tiene · V tiene | 18
31 | **road13** B+ tiene · P nuestro · V nuestro · P bailar · B+ nuestro · B+ comer · B− sur · V bailar · V bailar · P mercado · V mercado · B+ mercado · P reír · V reír | 18
32 | **road13** B+ reír · P dobla · V dobla · V espera · V espera | 10
33 | **piedras** E+ ventana · E+ buenos días · E+ adiós · E+ derecha · E− fruta | 1
34 | **piedras** E+ hola · E+ hielo · E− campo / **aviones** E− puerta · E− sur · E+ fruta · E− campo | 0
35 | **bandejas** E+ negro · E+ puerta · E+ ciudad · E+ sur · E+ campo · E+ estrella · E+ caballo · E+ árbol · E− cueva | 0
36 | **bandejas** E+ fruta · E+ puerta · E+ ciudad · E+ cueva / **road14** P llena · P ponte · P vamos · P calle · F+ llena · F+ ponte · F+ vamos · V vamos · B+ vamos · V calle | 2
37 | **road14** B+ calle · P delante · V delante · P bebo · V bebo · B+ bebo · P joven · V joven · B+ joven · P dentro · B+ joven · B− delante | 15
38 | **road14** B+ campo · V dentro · V dentro · B+ dentro · P junto a · V junto a · T hacer · V hacer · B+ hacer · T ahora · V ahora | 15
39 | **road14** V toca · B+ toca · P reina · B+ toca · B+ junto a · B+ delante · V reina · V reina · B+ reina · V derecha | 15
40 | **road14** B+ derecha · P bebe · V bebe · B+ bebe · P lee · V lee · B+ lee · P esposa · V esposa · T tampoco · V tampoco · B− bebe · B+ esposa | 16
41 | **road14** B+ sur · V tampoco · T porque · V porque · B+ porque · V lámpara · P tienen · V tienen · B+ tienen · P correr · V correr · P arriba | 14
42 | **road14** V arriba · V arriba · P camello · V camello · B+ camello · P caminar · V caminar · V sigue · B+ sigue · P pesebre · V pesebre | 17
43 | **road14** B+ pesebre / **escalada** E+ caballo · E+ fruta · E+ puerta · E+ cueva · E+ campo | 1
44 | **escalada** E+ pájaro · E+ playa | 0
45 | **parejas** B+ izquierda · B+ salta · B− verde · B+ blanco · B+ paloma · B+ ventana | 0
46 | **parejas** B− verde · B+ fruta · B+ caballo · B+ leche · B+ sur · B+ puerta · B− planta / **simon** E+ verde | 0
47 | **simon** E− pez · E− sur · E+ planta · E+ fruta · E+ hielo · E+ amarillo · E+ cueva · E+ norte · E+ ciudad / **road15** P llega · P aterriza · P vivo · P señala · F+ llega · F+ aterriza · F+ vivo · V vivo | 0
48 | **road15** B+ vivo · V señala · B+ señala · P crece · V crece · P nada · V nada · B+ nada · P vive · V vive · T están | 12
49 | **road15** B+ crece · B− señala · B+ campo · V están · V están · P chico · V chico · B+ chico · P duermo · V duermo · B+ duermo · P pequeña · V pequeña | 15
50 | **road15** B+ pequeña · P gente · V gente · P cerca · V cerca · B+ gente · B+ chico · B+ pájaro · V cerca · B+ cerca · P escoge · V escoge · B+ escoge · P dormir · V dormir · P techo · V techo | 19
51 | **road15** P alfombra · V alfombra · P beber · B− alfombra · B+ techo · B+ playa · V beber · V beber · B+ beber · P mío · V mío · B+ mío · P saltar · V saltar | 22
52 | **road15** V saltar · P pueblo · V pueblo | 17
53 | **road15** P llorar · V llorar · P abajo · B+ pueblo · B+ saltar · B− alfombra · V abajo · V abajo · P carro · V carro | 20
54 | **road15** P van · V van · P volar · V volar / **piedras** E+ verde · E− pez · E− sur · E+ planta | 7
55 | **piedras** E+ cueva · E+ pájaro · E+ pez · E− sur / **aviones** E+ playa · E+ olla | 0
56 | **aviones** E+ pez · E+ sur · E+ la bota · E+ agua · E+ gato · E+ pan | 0
57 | **bandejas** E+ sur · E+ playa · E+ castillo · E+ sal · E+ lago · E− caballo · E− verde · E− oveja / **escalada** E+ lago | 0
58 | **escalada** E+ caballo · E+ verde · E+ oveja · E− casa · E+ queso | 0
59 | **escalada** E− caballo · E+ pez / **parejas** B− verde · B+ olla · B− casa | 0
60 | **parejas** B+ agua · B+ la bota · B+ gato · B+ adiós · B+ sur · B+ caballo · B+ verde · B+ izquierda · B+ sal | 0

</details>

<details><summary>Day 38 · 25 starts</summary>

Minute | Word events | Other road cues
---|---|---:
1 | **simon** E− olla · E+ rojo · E+ norte · E+ el guardia · E+ pájaro · E+ caballo · E+ corona · E+ la niebla · E+ lago / **piedras** E+ oveja · E+ pez | 0
2 | **piedras** E+ casa · E+ agua · E+ la bota · E+ gato · E+ olla · E− sur / **aviones** E+ hola | 0
3 | **aviones** E+ verde · E+ campo · E+ sal · E+ sur · E+ castillo · E+ adiós | 0
4 | **aviones** E+ ventana / **road16** P cae · P lanza · P quieres · P sobre · F+ cae · F+ lanza · F+ quieres · V quieres · B+ quieres · V sobre · P chica · V chica | 5
5 | **road16** P entre · V entre · P suelo · V suelo · P patio · B+ quieres · B− suelo · B+ caballo · V patio · V patio | 19
6 | **road16** B+ patio · P lejos · V lejos · B+ lejos · T también · V también · B+ también · V lleva · P bonita · V bonita · B+ bonita · P adulto · B+ lejos · B+ bonita | 15
7 | **road16** B+ suelo · V adulto · V adulto · V izquierda · B+ izquierda · P muro · V muro · P aprende · V aprende | 12
8 | **road16** P novia · V novia · T cree · V cree · B− adulto · B+ aprende · B+ oveja · V cree · P nadie · V nadie | 17
9 | **road16** B+ nadie · V miedo · V miedo · P cuántos · V cuántos | 12
10 | **road16** P plaza · V plaza · P burro · B+ nadie · B+ cuántos · B− adulto · V burro · V burro · B+ burro · P viaje · V viaje · B+ viaje · P ven · V ven | 18
11 | **road16** V cruza · V cruza | 12
12 | **bandejas** E+ casa · E+ puerta · E+ verde · E+ sur · E+ caballo · E+ árbol · E+ leche · E− hasta luego · E+ la campana | 0
13 | **bandejas** E+ buenos días · E+ norte · E+ paloma · E+ hasta luego / **escalada** E+ fruta · E+ oveja · E+ planta | 0
14 | **escalada** E+ pan · E+ queso · E+ amarillo · E+ negro · E+ derecha | 0
15 | **parejas** B+ hielo · B+ casa · B+ cueva · B− sur · B+ paloma · B+ playa · B+ uva · B− la bota | 0
16 | **parejas** B+ estrella · B+ castillo · B+ blanco · B+ salta · B+ la bota · B+ negro · B+ hasta luego / **road17** P prepárate · P escribir · P precio | 0
17 | **road17** F+ prepárate · F+ escribir · F+ precio · V escribir · B+ escribir · V precio · P barato · V barato · B+ barato · P subir · V subir · P tela · V tela | 11
18 | **road17** B+ tela · P cabeza · B+ precio · B− subir · B+ sur · V cabeza · V cabeza · P zapato · V zapato · B+ zapato · P entrar · V entrar · B+ entrar · T estas · V estas | 15
19 | **road17** B+ estas · P me levanto · V me levanto · B+ me levanto · P escuchar · V escuchar · V escuchar | 21
20 | **road17** P me acuesto · V me acuesto · B+ me acuesto · T siempre · V siempre · P vender · V vender · P boca · V boca · B+ boca · T usar · V usar | 14
21 | **road17** B+ me acuesto · B+ entrar · B+ subir · V usar · P sano · V sano · P leproso · V leproso · P pregunta · V pregunta | 24
22 | **road17** P tía · V tía · P amigo · B− pregunta · B+ sano · B+ casa · V amigo · V amigo · P idea · V idea · P nuestra · V nuestra | 20
23 | **road17** B+ nuestra · P amable · V amable · P juego · V juego / **simon** E+ la bota · E+ corona · E+ hasta luego · E+ leche · E− sur · E+ castillo | 6
24 | **simon** E− ciudad · E+ izquierda · E− derecha / **piedras** E+ sur · E+ ciudad · W− rojo · E+ derecha · E+ fuego · E+ sur | 0
25 | **piedras** W+ el guardia · E+ rojo / **aviones** E+ ciudad · E+ derecha · E+ luz · E− rojo | 0
26 | **aviones** E+ la bota · E+ pájaro · E+ hasta luego · E+ la niebla · E− rojo / **road18** P suelta · P dale · P mercader · P camisa | 0
27 | **road18** F+ suelta · F+ dale · F+ mercader · V mercader · B+ mercader · V camisa · B+ camisa · T cuesta · V cuesta · T esta · V esta · B+ esta · P cara · V cara | 10
28 | **road18** B+ cara · P médico · B+ cara · B− mercader · B+ rojo · V médico · V médico · B+ médico · P sombrero · V sombrero · B+ sombrero · P abuelo · V abuelo | 14
29 | **road18** B+ abuelo · P dinero · V dinero · B+ dinero · T ese · V ese · B+ ese · P te levantas · B+ médico · B+ sombrero · B+ fuego · V te levantas · V te levantas · B+ te levantas | 16
30 | **road18** P abrigo · V abrigo · B+ abrigo · P me lavo · V me lavo · B+ me lavo · P me despierto · V me despierto · B+ me despierto · P después · V después · P cena | 9
31 | **road18** B− después · B+ abrigo · B+ sur · V cena · V cena · B+ cena · P mano · V mano · B+ mano · P pie · V pie · V pie | 18
32 | **road18** B+ pie · P me duele · V me duele · B+ me duele · P primo · V primo · B+ primo · P amiga · B+ cena · B+ mano · B− después · V amiga · V amiga | 16
33 | **road18** B+ amiga · T mis · V mis · B+ mis · P nuestros · V nuestros · B+ nuestros · P generoso · V generoso · B+ generoso · P celoso · V celoso / **bandejas** E+ luz | 8
34 | **bandejas** E+ la bota · E+ olla · E+ rojo · E+ castillo · E+ fuego · E− buenas tardes · E+ buenos días · E+ por favor · E+ sur | 0
35 | **bandejas** E− lago · E+ campo · E+ pez · E+ agua / **escalada** E+ buenas tardes · E+ lago · E+ pantano | 0
36 | **escalada** E+ piedra · E+ gato · E+ buenas tardes · E+ lago | 0
37 | **parejas** B+ huevo · B+ agua · B+ silla · B+ hola | 0
38 | **parejas** B− rojo · B+ cueva · B+ adiós · B+ sal · B+ playa · B+ olla · B+ ventana · B+ por favor | 0
39 | **parejas** B+ casa · B+ verde · B+ puerta / **road19** P protege · P comparte · P compro · P ropa · F+ protege · F+ comparte · F+ compro · V compro · B+ compro · V ropa · B+ ropa · P cerrar · V cerrar | 6
40 | **road19** B+ cerrar · P comprar · V comprar · B+ comprar · P bajar · V bajar · P púrpura · B+ bajar · B− compro · B+ pantano · V púrpura · V púrpura | 22
41 | **road19** B+ púrpura · P pantalón · V pantalón · B+ pantalón · T esto · V esto · B+ esto · P mirar · V mirar · P se levanta · V se levanta · B+ se levanta · P primero · B+ púrpura · B+ mirar · B+ piedra · V primero · V primero | 19
42 | **road19** B+ primero · P me visto · V me visto · B+ me visto · P tenemos · V tenemos · B+ tenemos · P abrir · V abrir · P brazo · V brazo · P corazón · V corazón | 16
43 | **road19** V corazón · P llamar · V llamar · B+ llamar · P te duele · V te duele · P abuela · V abuela · B+ abuela · P respuesta · V respuesta | 16
44 | **road19** P vecino · V vecino · B− llamar · B+ te duele · B+ buenas tardes · V vecino · T tus · V tus · B+ tus · P sueño · V sueño | 21
45 | **road19** P humilde · V humilde · B+ humilde / **simon** E+ lago · E+ huevo · E− verde · E− silla · E+ puerta · E+ fruta · E+ la bota · E+ rojo · E+ agua | 3
46 | **simon** E+ fuego / **piedras** E+ por favor · E+ pantano · E+ piedra · E− verde · E− silla · E+ buenas tardes · E+ rojo | 0
47 | **piedras** E+ caballo / **aviones** E+ verde · E+ silla · E+ saco · E+ huevo · E+ trigo | 0
48 | **aviones** E+ tienda · E+ verde · E+ silla / **road20** P enciende · P elige · P vende · P cuerpo · F+ enciende · F+ elige · F+ vende · V vende | 1
49 | **road20** B+ vende · V vestido · T estos · V estos · B+ estos · V cuerpo · P ojo · V ojo · B+ ojo | 9
50 | **road20** P tío · B+ vende · B− cuerpo · B+ saco · V tío · V tío · B+ tío · P falda · V falda · B+ falda · P malo · V malo | 15
51 | **road20** P caro · V caro · B+ caro · P color · V color · B+ color · T esa · B+ color · B+ caro · B+ cuerpo · V esa · V esa · B+ esa · P cinturón · V cinturón | 16
52 | **road20** B+ cinturón · P nos levantamos · V nos levantamos · B+ nos levantamos · P temprano · V temprano · B+ temprano · P desayuno · V desayuno · B+ desayuno · P pierna · V pierna | 10
53 | **road20** V pierna · P me peino · V me peino | 25
54 | **road20** B+ me peino · P enfermo · V enfermo · B+ enfermo · P dolor · V dolor · P le duele · V le duele · B+ le duele · P prima | 13
55 | **road20** B− cinturón · B+ dolor · B+ rojo · V prima · V prima · B+ prima · P vecina · V vecina · T sus · V sus · B+ sus · P orgulloso · V orgulloso | 15
56 | **bandejas** E+ trigo · E− izquierda · E+ tienda · E+ verde · E+ el guardia · E+ silla · E+ saco · E+ izquierda · E+ campo | 0
57 | **bandejas** E+ este · E+ el guardia · E+ naranja · E+ izquierda / **escalada** E+ vaca · E+ serpiente · E− sol | 0
58 | **escalada** E− árbol / **parejas** B+ tienda · B+ la campana · B+ norte · B+ sol · B+ árbol · B+ la niebla | 0
59 | **parejas** B+ oveja · B− leche · B+ planta · B− caballo · B+ pan · B+ árbol · B+ silla · B− leche | 0
60 | **simon** E+ saco · E+ este · E+ uva · E− buenos días · E+ naranja · E+ queso · E+ fuego · E+ vaca · E+ agua / **piedras** E− serpiente · E+ sol | 0

</details>
