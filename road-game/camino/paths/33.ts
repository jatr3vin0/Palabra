import {scenePath} from '../side-script.ts'
export const tombs=scenePath(33,'Las Tumbas del Monte Cautela','El Precipicio del Error','El Castillo y los Montes',`
La hilera de piedra|96|4|3
3:45:3 27:83:6 50:93:3
9:0:grave 16:0:shard 30:3:grave 41:3:grave 55:0:grave 72:6:grave 89:0:grave
apoyar|Para apoyar al grupo libera a los dos viajeros de los globos sobre las lápidas.|Busca dos estrellas a la altura de las figuras.|12:3:star:rescue 28:3:star:rescue
la redención|Toma la llave con forma de flecha y abre el arco de la redención.|La llave cuadrada no corresponde.|37:3:arrowKey:take 40:3:squareKey:wrong 53:6:lock:unlock
la evidencia|Recoge la evidencia grabada y entrégasela al pájaro blanco de la colina.|Copia el dibujo en el papel.|63:6:picture 75:6:paper:take 85:3:dove:bird
la gracia|Comparte la gracia recibida llevando medicinas hasta el dispensario del otro extremo.|Busca el frasco del botiquín.|83:0:medicine:take 75:0:oil:wrong 58:6:hospital:serve
sugerir|La luz puede sugerir el camino de vuelta. Acompáñala al farol de la entrada.|Busca la luciérnaga entre las lápidas.|45:6:firefly:take 30:3:darkLamp:light 12:0:gate:open

La niebla baja|106
2:44:3 29:68:6 53:103:3 70:102:6 47:68:9 36:52:1.5:6
16:0:grave 31:0:lanternWay:82 82:0:lanternWay:31 61:9:shard 95:0:grave
arrepentirse|Tras arrepentirse el viajero necesita ayuda. Mantén Acción para curarlo y abre el atajo con la luz.|Usa la venda primero.|9:3:bandage:take 20:3:injured:pull:1.2 30:0:lamp:timed
la ley|Recoge el texto de la ley al otro lado de la niebla y séllalo en la galería.|Busca el pergamino de la torre.|85:0:paper:take 96:6:stamp:stamp 81:6:book:serve
la humildad|Practica la humildad compartiendo pan con el mendigo y su hija.|Todos reciben la misma ración.|69:3:bread:take 54:6:neighbor:serve 36:6:girl:serve
el perdón|Concede el perdón a ambos cautivos. Lanza dos estrellas sobre sus marcas.|Toca las dos marcas de rescate.|21:3:star:rescue 41:3:star:rescue 57:0:lock:free
la pobreza|Combate la pobreza. Lleva una cesta de comida al hospital de la colina.|Añade el pan antes de llegar.|67:3:basket:take 79:3:bread:take 97:6:hospital:serve

Los corredores de luz|107
5:49:3 28:88:6:3 60:104:3 82:104:6 38:71:9:5
16:3:grave 48:0:pendulum 60:9:shard 77:3:grave 94:0:pendulum
en efecto|En efecto el mensaje era para ti. Ilumina el puente y envía la respuesta al ave.|Usa la lámpara para ver el paso.|12:3:lamp:light 23:3:mail:take 36:6:dove:bird
la libertad|La libertad está tras el cierre alto. Lleva la llave grande para rescatar al prisionero.|La llave pequeña abre otro pasillo.|44:6:bigKey:take 50:6:key:wrong 67:6:lock:unlock 75:3:guard:free
la justicia|Equilibra la balanza de la justicia. Empuja la estatua desde la izquierda hasta la placa.|Empuja desde la izquierda.|81:3:statue:push:92 101:6:lever:balance
el pueblo|El pueblo se reúne al otro lado. Vuelve por la galería alta y salta con los vecinos.|Busca a los dos vecinos.|87:6:city:walk 69:9:neighbor:echo 47:9:child:echo
la viuda|La viuda espera junto a la lápida. Dale agua y mantén Acción para ayudarla.|Busca el agua en el pozo de abajo.|35:3:well:take 26:3:mother:pull:1.2 12:0:lamp:light

El lazo del regreso|133
5:58:3 21:67:6 62:93:3 90:128:4
23:0:grave 31:3:pendulum 59:0:grave 82:0:grave 98:4:pendulum 122:0:grave
la desconfianza|Vence la desconfianza. Toma el escudo del guardia y pasa las espinas.|La máscara no protege del espino.|12:3:shield:protect 17:3:mask:wrong 33:3:thorn:guard
la soledad|Busca la soledad junto al árbol. Espera a que se oculte el sol y abre la galería de regreso.|Detente en el pino de la colina.|55:6:pine:wait:2 65:6:sunset:walk 74:3:lever:latch:4
la decepción|Alivia la decepción del niño. Lleva el pan de vuelta y comparte otra ración con su madre.|El niño espera bajo la galería.|83:0:bread:take 54:0:child:serve 29:0:mother:serve
traicionar|El guardia quiere traicionar al grupo. Escapa por encima de las cajas hacia el otro lazo.|Salta al corredor alto.|38:3:guard:chase 53:6:crate:land 74:3:stack:land 91:3:gate:walk
la ternura|Muestra la ternura de un buen amigo. Libera los globos y acompáñalos al banco.|Libera ambos antes de llegar al banco.|99:4:star:rescue 113:4:star:rescue 127:4:chair:wait:.7

El hito|148
3:36:3 18:69:6 51:99:3 82:109:6 101:147:3 137:147:5
13:3:grave 59:3:grave 103:0:chest 131:3:net
el anhelo|Sigue el anhelo de llegar a la cima. Toma la luz y cruza los espinos.|Elige el farol encendido.|8:3:lamp:protect 14:3:darkLamp:wrong 28:6:thorn:guard
si bien|Si bien hay niebla, la luciérnaga puede guiarte. Llévala al farol alto.|La mariposa se pierde entre la niebla.|37:6:firefly:take 44:6:butterfly:wrong 58:6:lamp:light
así pues|El camino está abierto. Así pues sella el aviso y déjalo en el buzón.|Falta el sello del archivo.|66:3:paper:take 79:3:stamp:stamp 91:6:slot:serve
la providencia|Lleva el agua de la providencia al hospital y comparte el resto con la niña.|La jarra debe estar llena.|98:6:jug:take 105:3:well:fill 112:3:hospital:serve 118:3:girl:serve
la esencia|Extrae la esencia de la flor y pásasela al ave que cruza el mirador.|Entrega el frasco después del salto.|125:3:flower:pull 132:3:bottle:take 142:5:dove:bird
`)
