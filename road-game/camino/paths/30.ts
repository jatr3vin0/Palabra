import {scenePath} from '../side-script.ts'
export const prison=scenePath(30,'El Castillo de la Desesperación','El Prado del Atajo','El Castillo y los Montes',`
El rastrillo|148|5|3
4:31:3 33:73:4 56:85:7 81:112:3 115:141:4
15:0:shard 26:0:patrol 54:4:patrol 89:0:patrol 137:0:chest
el trabajo|Termina el trabajo de la entrada. Empuja el bloque bajo el rastrillo y baja la palanca.|Empuja desde el lado de la celda.|9:3:crate:push:21 28:3:lever:latch:1
memoria|Reconstruye de memoria el mensaje y dáselo a la paloma.|Usa el papel que coincide con el libro.|36:4:book:wait:1 43:4:paper:take 55:4:dove:bird
lograr|Para lograr el ascenso gira la rueda que levanta la escalera. Alcanza la bandera.|La válvula solo mueve el agua.|61:4:gear 65:0:valve:wrong 69:4:steps:climb:7 82:7:flag:land
la iglesia|Entra en la iglesia tras las rejas. Salta sobre la estrella del altar para abrir la galería.|Busca la cruz de la capilla.|93:3:chapel:open 99:0:house:wrong 108:3:star:bounce
palabra|Ilumina el muro y forma la palabra SUR para abrir la puerta.|Empieza por la ese.|117:4:firefly:take 125:4:lamp:light 130:4:S:spell 135:4:U:spell 140:4:R:spell 146:0:door:open

La galería de celdas|151
3:39:3 21:52:6 51:92:3 71:94:6:3 95:127:4 130:148:3
16:0:patrol 35:0:ladder:6 86:6:shard 115:0:patrol 135:0:chest
cantar|Antes de cantar toca las campanas de las dos celdas y recoge la nota.|Salta para hacerlas sonar.|10:3:bell:bump 22:3:bell:bump 34:6:note:take
el mar|Cruza el mar de la galería. Salta por las islas de piedra hasta la orilla.|La madera está podrida.|45:6:stone:land 59:3:island:land 69:3:sand:land
secreto|Descubre el secreto de la pared. Ilumina el escalón y baja la palanca oculta.|La luz revela el pasadizo.|75:3:darkLamp:light 81:6:lever:latch:2 91:6:hidden:open
el deber|Cumple el deber de rescatar a los cautivos. Lanza estrellas a ambos globos.|Activa las marcas bajo los globos.|102:4:star:rescue 117:4:star:rescue 124:4:lock:free
ayudar|Para ayudar al cautivo lleva el vendaje a la enfermería y abre la celda.|El papel no detiene la sangre.|130:0:bandage:take 135:0:paper:wrong 140:3:hospital:serve 146:3:lever:latch:4

La llave de la promesa|155
4:31:3 36:63:4 68:96:3 101:125:4 127:151:3
16:3:restKey 30:0:patrol 48:4:patrol 62:4:restKey 82:3:patrol 103:4:restKey 130:0:patrol
la ofrenda|Toma la llave y lleva la ofrenda de medicinas. Mantén Acción para curar al viajero.|Puedes dejar la llave sobre una base.|8:3:bigKey:promise 19:3:medicine:take 27:3:injured:pull:1.3
idioma|El idioma del mensaje es español. Copia la palabra del libro y sella la nota.|No copies el mapa.|38:4:book:wait:.8 44:4:map:wrong 51:4:paper:take 59:4:stamp:stamp
la lluvia|La lluvia inundó el pasillo. Salta por las piedras hasta el refugio seco.|El charco es profundo.|71:3:stone:land 82:3:rock:land 92:3:house:land
oír|Para oír la respuesta haz sonar las dos campanas del corredor.|Golpea cada campana desde abajo.|106:4:bell:bump 121:4:bell:bump
el fruto|Elige el fruto del manzano. Rompe la caja y lleva la llave al cierre interior.|Necesitas la llave de una base.|132:3:apple:power 135:0:carrot:wrong 142:3:crate:smash 151:0:lock:keyGate

El eco de Desesperación|166
4:42:3 21:49:6 50:75:3 77:105:4 110:138:3 141:163:3
8:0:lamp 48:0:mana 96:0:chest
crecer|Riega la planta para verla crecer. Trepa al banderín y salta la onda del primer cierre.|La placa vibra antes del golpe.|8:3:water:take 21:3:sprout:climb:6 28:6:flag:land 39:6:pad:quake 46:6:lever:latch:8
habitación|Entra en la habitación y activa la estrella. Salta la onda de la segunda placa.|Mantente en la marca al saltar.|52:3:door:open 59:3:star:bounce 68:3:pad:quake 74:3:lever:latch:16
resolver|Para resolver el acertijo entrega la nota al ave y salta las dos ondas antes de girar el cierre.|Hay un segundo pulso tras la pausa.|82:4:mail:take 89:4:dove:bird 95:4:pad:quake:2 103:4:lever:latch:32
romper|Levanta el saco y lánzalo antes de tocar el muro para romper las grietas.|Deja unos pasos entre el muro y tú.|113:3:sack:take 131:3:cracked:throw
madera|Recoge la madera y lánzala al carro desde la línea del fondo.|Lanza el tablón desde la marca dorada.|142:3:boards:take 151:3:wagon:toss:157

La cerradura central|135
3:57:3 29:76:6 63:103:3 88:128:6 105:131:9
11:3:restKey 39:3:lock 69:0:pool 121:9:shard
soportar|Para soportar el peso del portón empuja la estatua y recupera la llave del pedestal.|Coloca la estatua en el centro.|9:3:bigKey:promise 17:3:statue:push:31 39:3:lock:keyGate
vencer|Para vencer las espinas toma la luz de la promesa y cruza la galería.|El farol debe estar encendido.|48:6:lamp:protect 55:6:darkLamp:wrong 71:6:thorn:guard
hoja|Planta la semilla bajo la hoja y rebota sobre la flor hasta la cornisa.|Usa tierra y agua.|78:3:seed:take 85:3:leaves:plant 94:3:flower:bounce 103:6:flag:land
afirmar|Para afirmar que eres libre guía la luz al farol del corredor y abre la salida.|El pasadizo está arriba.|112:6:firefly:take 118:9:lamp:light 129:9:door:open
`)
