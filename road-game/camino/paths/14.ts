import {scenePath} from '../side-script.ts';
export const difficulty=scenePath(14,'La Colina Dificultad','La Hondonada de los Tres Durmientes','La Cruz y la Colina',`
El primer cable|48
7:26:3 22:45:7 4:26:11 2:25:15 16:44:19 18:46:23 4:28:27 3:22:31
18:0:shard 18:3:gear 23:3:chain:7 31:19:pool
vivo|Vivo en la casa de madera. Entra y salta sobre la estrella del tejado.|El castillo es de piedra.|9:3:house:open 15:3:castle:wrong 20:3:star:bounce
señala|La flecha señala el este. Sube por el cable y marca el extremo derecho.|El oeste queda al otro lado.|23:3:chain:climb:7 15:3:west:wrong 42:7:east:land
crece|Riega el brote. Cuando crece, sube por el tallo hasta la bandera.|El árbol seco no crece.|24:7:water:take 21:11:sprout:climb:15 6:15:flag:land
nada|El pato nada en el estanque. Cruza por las piedras que deja atrás.|Busca las huellas del pato.|17:15:duck:walk 11:15:fish:wrong 24:19:stone:land 36:19:rock:land 42:23:stone:land
vive|¿Dónde vive la paloma? Sube al palomar y haz rebotar la estrella.|En la cueva vive el murciélago.|26:23:dove:walk 19:27:house:open 7:31:star:bounce

La canal de piedra|48
4:26:4 20:46:8 17:46:12 5:27:16 4:25:20 18:45:24 13:46:28 3:30:32
10:0:lift:4 37:8:fall:17 26:12:mana 32:24:branch
están|Los niños están arriba. Sube por la cuerda o por el lado de las rocas y reúnete con ellos.|Búscalos en el rellano alto.|10:0:chain:fork:12 25:12:child:walk
chico|El chico salta dos veces. Imita sus saltos y salúdalo.|El hombre del bastón es el abuelo.|19:16:child:echo 24:16:neighbor:wrong 7:16:wave:bow
duermo|Duermo bajo el pino hasta que se pone el sol. Descansa sin moverte.|La roca no da sombra.|15:20:pine:wait:2 8:20:rock:wrong 23:24:sunset:walk
pequeña|Elige la semilla pequeña para pasar por debajo de la rama.|La manzana es demasiado grande.|28:24:seed:tiny 24:24:apple:wrong 37:24:branch:crawl 43:28:flower:land
gente|La gente sostiene un botón. Espera su señal y corre al segundo.|Vuelve a intentarlo cuando se reúnan.|28:28:child:wait:.6 13:32:pad:dash:5 5:32:bell

La chimenea de malla|25
2:12:4 9:23:8 5:23:12 9:24:16 4:17:20 2:22:24 9:23:28 10:24:32 2:17:36
7:4:chain:8 22:16:shard 8:24:signal
cerca|Sube por la cuerda que está cerca de la entrada y toca el farol.|La otra está lejos de la puerta.|11:4:chain:climb:8 18:0:chain:wrong 20:8:lamp
escoge|Escoge la carta y pásasela al ave cuando se abra la ventana.|El ave solo acepta cartas.|12:12:mail:take 8:12:book:wrong 17:16:dove:bird
dormir|Deja dormir al guardia. Cuando veas verde, pasa ante su cama.|Espera la luz verde para cruzar.|14:20:bed:traffic 6:24:guard:traffic
techo|Levanta la escalera hasta el techo y pisa la bandera del tejado.|Usa la palanca junto a la escalera.|10:24:lever:climb:28 21:28:flag:land
alfombra|Enrolla la alfombra y lánzala desde la línea dorada al carro.|Acércate a la franja amarilla.|20:32:linen:take 10:36:wagon:toss:16

El tren del risco|81
2:28:4 20:78:8 43:80:12 34:58:16 10:41:20 3:36:24 16:38:28 30:53:32 42:70:36
41:8:rail 16:24:shard 8:24:chest
beber|Antes de romper la caja, busca zumo para beber. Cae sobre la tapa.|El aceite no se bebe.|6:4:juice:power 11:4:oil:wrong 19:4:crate:smash
mío|Ese vagón es mío. Súbete al rojo y salta las dos barreras.|Toca para saltar justo antes de cada barrera.|25:8:wagon:railRun:69 21:8:car:wrong 75:12:sign:walk
saltar|Usa el resorte para saltar sobre el arroyo y aterriza en el puente.|Cae encima del resorte.|57:12:spring:bounce 45:16:bridge:land
pueblo|Baja la campana del pueblo. Entra en la capilla y salta sobre la estrella.|La posada no tiene campanario.|36:20:bell:pull 24:20:chapel:open 11:24:star:bounce
llorar|Los niños empiezan a llorar. Lanza una estrella a cada globo para liberarlos.|Busca las dos marcas de rescate.|20:28:star:rescue 34:32:star:rescue 51:32:child:walk

La terraza del refugio|61
3:33:4 19:43:8 30:56:12 31:58:16 11:39:20 3:29:24 2:24:28 10:26:32 42:60:28
31:12:stone 22:24:chain:28 34:24:pool
abajo|Mira abajo desde la roca. Sigue las piedras hasta el cauce inferior.|El refugio está en la dirección contraria.|9:4:rock:land 17:0:stone:land 21:4:stone:walk 31:8:bridge:land
carro|Llama al carro con la campana. Pasa del primer ascensor al segundo cuando coincidan.|Baja un peldaño para volver a subir.|41:12:bell 53:16:lift:transfer 31:20:house:land
van|¿Adónde van los viajeros? Sube por su cuerda y busca el camino del oeste.|Sigue las pisadas hacia la izquierda.|22:24:neighbor:walk 12:24:chain:climb:28 6:28:west:land
volar|Extiende la capa para volar sobre el embalse. Aterriza en el refugio.|Busca la capa en el borde alto.|22:32:feather:soar:48 56:28:house:open
`);
