import {scenePath} from '../side-script.ts';
export const arbor=scenePath(15,'El Cenador de la Colina','La Colina Dificultad','El Palacio y los Gigantes',`
La pasarela rota|68
3:28:2 12:18:4:7 18:41:6 33:61:10 38:65:14 25:41:14:7 6:40:18 4:63:22 17:32:26 34:42:26:7 45:63:26
16:2:shard 27:6:chain:10 46:14:mana 28:18:chain:22
quieres|¿Quieres enviar una carta? Alcánzala en el tablón y dásela al pájaro.|La hoja verde no es una carta.|14:4:mail:take 10:2:leaves:wrong 24:6:dove:bird
sobre|Sube por la cuerda sobre la puerta. Deja la carta sobre el banco.|Busca el extremo superior.|36:6:chain:climb:10 45:10:mail:take 58:10:chair:serve
chica|La chica del lazo hace dos saltos. Salta con ella y toca la cinta.|El niño espera en el nivel de abajo.|52:14:mother:echo 41:14:scarf:take
entre|Pasa entre los pinos y trepa por la cadena del centro.|La cuerda de la derecha se ha roto.|33:18:pine:walk 19:18:chain:climb:22 9:22:pine:walk
suelo|Evita el suelo roto. Salta por las piedras hasta el suelo firme.|Salta dos veces para atravesar los huecos.|22:26:stone:land 38:26:rock:land 55:26:stone:land

La pared del patio|65
1:34:4 20:60:8 27:62:12 13:49:16 3:29:20 13:44:24 24:61:28 24:52:32 7:31:36 9:15:8:7 5:12:12:7 6:13:16:7
5:0:vine 39:8:chain:12 54:28:chest
patio|Entra en la casa del patio, abre la ventana y salta sobre la estrella.|La torre no tiene patio.|8:4:house:open 15:4:castle:wrong 21:4:window:open 32:8:star:bounce
lejos|Busca la cuerda que está más lejos del pozo y trepa hasta el nido.|La primera cuerda está demasiado cerca.|45:8:chain:climb:12 36:8:chain:wrong 58:12:nest:land
también|La luciérnaga también da luz. Guíala hasta la lámpara apagada.|La abeja no brilla.|44:12:firefly:take 53:12:bee:wrong 29:16:darkLamp:light 16:20:lamp:walk
lleva|Lleva el plato al borde dorado y lánzalo al carro.|Lanza desde la franja dorada.|23:24:plate:take 33:28:wagon:toss:39
bonita|Busca la flor más bonita y salva a las dos amigas de los globos.|El cardo tiene espinas.|48:28:flower:take 54:28:thorn:wrong 38:32:star:rescue 27:36:star:rescue

El estudio de las cajas|75
6:52:3 29:70:7 13:66:11 10:50:15 21:66:19 32:69:23 16:60:27 5:38:31 2:21:35 20:28:7:1
18:3:crate 38:3:stack 23:7:shard 44:19:brick 60:23:stack
adulto|Un adulto sujeta el botón. Corre al otro y empuja la caja hasta la placa.|Ponte a la izquierda de la caja para moverla.|8:3:neighbor:wait:.6 24:3:pad:dash:4 29:3:crate:push:39
izquierda|Recoge la flecha de la izquierda y trepa por la cuerda hacia el muro.|La del este señala la derecha.|40:7:west:take 47:7:east:wrong 52:7:chain:climb:11 32:11:flag:serve
muro|Levanta el saco y lánzalo contra el muro agrietado desde unos pasos atrás.|Lánzalo antes de tocar la pared.|17:15:sack:take 30:15:cracked:throw
aprende|Aprende el mensaje del libro, recupera el papel y séllalo en lo alto de la torre.|La tinta sola no contiene el mensaje.|36:19:book:wait:1 49:19:paper:take 65:23:stamp:stamp 49:27:slot:serve
novia|Lleva flores a la novia e imita sus dos saltos de alegría.|Busca el ramo del balcón.|34:31:flower:pull 18:35:mother:echo 7:35:ring:serve

El balcón de regreso|109
5:49:4 27:64:8 42:76:12 60:79:16 92:101:3 25:55:3 66:96:4 47:82:8 48:74:12
18:4:thorn 24:4:thorn 58:12:rail 98:3:shard 41:0:crate
cree|El viajero cree en la promesa. Toma la luz y cruza las espinas.|Busca la luz del escudo.|9:4:star:protect 21:4:thorn:guard 32:8:lamp:land
nadie|No hay nadie bajo el roble. Descansa hasta la puesta del sol y baja por la rampa.|El banco está ocupado.|46:8:pine:wait:2 52:8:chair:wrong 61:12:sunset:walk 72:16:slope:slide:91
miedo|¡Qué miedo! Despierta a la bestia y salta la carga antes de que te alcance.|Corre hacia la derecha y salta las cajas.|39:0:dragon:chase 54:3:crate:land 70:4:stack:land 86:4:gate:walk
cuántos|¿Cuántos huevos hay? Cuenta tres y entrega el número al mensajero.|Hay tres huevos en el nido.|70:4:egg:walk 76:4:egg:walk 82:4:egg:walk 91:4:#3 76:8:dove:bird
plaza|Entra en el mercado de la plaza y activa la estrella del reloj.|Pasa por la tienda antes de subir.|70:8:shop:open 59:12:clock:clock 49:12:star:bounce

El banco del viajero|82
3:33:3 26:72:7 46:79:11 8:55:15 5:79:19 14:27:23 29:37:23:7 39:46:23:7 48:55:23:7 57:79:23
14:3:wheat 51:7:chain:11 28:15:chest 74:23:pine
burro|Llama al burro con el silbato y rebota sobre su lomo hasta el heno.|No llames al caballo.|9:3:whistle 16:3:horse:wrong 23:3:donkey:bounce 32:7:wheat:land
viaje|Paga el viaje con el billete y sube al ascensor de equipaje.|El mapa no sirve de billete.|45:7:card:take 38:7:map:wrong 53:7:lift:climb:11 69:11:bag:serve
ven|Grita «ven» al viajero, toca la campana y sube con él por la cuerda.|Espera al viajero bajo la campana.|51:15:neighbor:wait:.8 35:15:bell 24:15:chain:climb:19 11:19:wave
cruza|Cruza el último tramo por las piedras y descansa en el banco del cenador.|Aterriza en cada piedra antes de seguir.|23:23:stone:land 33:23:rock:land 43:23:stone:land 51:23:rock:land 69:23:chair:wait:1.5
`);
