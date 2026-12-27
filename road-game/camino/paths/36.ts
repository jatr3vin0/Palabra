import {scenePath} from '../side-script.ts'
export const trellis=scenePath(36,'El Cenador del Perezoso','La Tierra Encantada','La Última Jornada',`
El primer rebote|78|3|4
2:58:4 24:75:8 17:67:12 6:60:16 18:68:20 36:75:24
13:0:shard 23:4:hammock 48:8:ladder:16 51:16:hammock
el sentido|Descubre el sentido de la flecha. Lleva el mapa al pájaro del este.|Busca la flecha que apunta a la derecha.|8:4:east 15:4:west:wrong 19:4:map:take 28:8:dove:bird
cambiar|Para cambiar la altura de la hamaca empuja la caja sobre el interruptor.|Empuja desde el lado del poste.|43:8:crate:push:55 62:12:lever
de memoria|Recorre de memoria la ruta. Guía la luciérnaga al farol detrás de la primera hamaca.|Toma la luz de la rama.|49:12:firefly:take 38:12:lamp:light 24:16:flag:land
la cumbre|Tira de la cuerda para elevar los peldaños hasta la cumbre y sube a la bandera.|Sube por el tallo de la izquierda.|12:16:chain:pull 24:16:sprout:climb:20 43:20:flag:land
el resplandor|Sigue el resplandor de la luciérnaga y descubre el paso iluminado.|La estrella apagada no marca el camino.|54:20:firefly:take 60:24:darkLamp:light 71:24:hidden:open

Las cuerdas gemelas|76
3:49:3 18:68:7 28:74:11 12:63:15 10:50:19 23:70:23 34:72:27
12:3:hammock 42:7:chain:11 55:11:hammock 37:19:chain:23 62:27:shard
la virtud|Practica la virtud del rescate. Libera los dos globos desde los postes.|Salta a las dos marcas altas.|9:3:star:rescue 23:3:chain:climb:7 37:7:star:rescue
construir|Para construir la pasarela empuja la caja al soporte y eleva la cuerda.|Mueve la carga hacia la derecha.|46:7:crate:push:58 66:11:lever
recibir|Vas a recibir un paquete. Recógelo arriba y lánzalo al carro de la izquierda.|Lanza desde la marca de oro.|53:15:gift:take 29:15:wagon:toss:35
la plenitud|Recoge la plenitud de la luz, atraviesa el espino y sube por el cable.|La estrella protege de las espinas.|16:15:star:protect 27:19:thorn:guard 37:19:chain:climb:23
la peregrinación|Continúa la peregrinación por las tres piedras del camino alto.|Pisa primero la piedra lisa.|46:23:stone:land 56:27:rock:land 69:27:stone:land

Los dos impulsos|72
3:54:3 21:65:7 37:70:11 7:61:15 3:49:19 23:65:23 31:67:27
14:3:hammock 40:7:highVine 45:11:hammock 19:15:highVine 36:23:hammock
sentir|Para sentir alivio lleva la medicina al puesto médico del mirador.|Busca el frasco de la cruz.|8:3:medicine:take 13:3:jar:wrong 31:7:hospital:serve
el profeta|El profeta salta dos veces sobre la rama. Repite sus saltos y escucha su mensaje.|Detente en el libro al final.|51:7:neighbor:echo 63:11:book:wait:1
nacer|Ayuda a nacer una flor. Planta la semilla y rebota sobre la hoja.|Usa la tierra bajo el emparrado.|52:11:seed:take 38:15:soil:plant 25:15:flower:bounce
ensalzar|Para ensalzar la victoria iza el estandarte y sube por los peldaños.|Gira la rueda de la izquierda.|11:19:gear 29:19:steps:climb:23 42:23:flag:land
acatar|Debes acatar la señal. Sube por la cuerda que mira al este.|La cuerda izquierda no sigue la señal.|49:23:east 42:23:west:wrong 55:23:chain:climb:27 63:27:flag:land

La cortina de hojas|87
4:56:4 19:82:8 22:84:12 21:68:16 6:61:20 20:77:24
14:4:hammock 39:8:ladder:20 72:12:leaves 63:16:shard 52:16:hammock
aludir|El guía quiere aludir al jardín. Copia la hoja en el papel y sella el dibujo.|Busca la hoja verde del poste.|9:4:leaves:take 20:4:paper:take 34:8:stamp:stamp
amonestar|Para amonestar a los dormidos haz sonar las campanas de las dos hamacas.|Salta justo debajo de cada campana.|48:8:bell:bump 64:12:bell:bump
segundo|Busca el segundo banco. Espera allí hasta la puesta del sol.|Es el banco más alejado de la campana.|79:12:chair:wait:2 70:12:chair:wrong 57:16:sunset:walk
la clemencia|Muestra la clemencia del guía. Cura al herido debajo de las hojas.|Mantén Acción mientras aplicas la venda.|41:16:bandage:take 27:20:injured:pull:1.3
la entereza|Mantén la entereza. Empuja la estatua por la repisa hasta la placa del poste.|Párate a la izquierda de la estatua.|33:20:statue:push:48 55:24:lever 70:24:gate:open

La bajada del jardín|137|4|9
2:54:9 21:69:5 49:80:3 89:124:4
30:9:hammock 81:0:chest
número|Busca el número siete y envíalo con el pájaro del último emparrado.|El otro número es nueve.|11:9:#7:take 17:9:#9:wrong 27:9:dove:bird
el desprendimiento|Muestra el desprendimiento compartiendo tu pan con ambos viajeros antes de bajar.|Entrega una porción a cada uno.|35:9:bread:take 43:9:child:serve 51:9:neighbor:serve 54:9:slope:slide:78
periódico|Para leer el periódico guía la luciérnaga hasta la lámpara del jardín.|Abre la página bajo la luz.|84:0:firefly:take 98:4:darkLamp:light 109:4:paper:wait:1
internet|Sin internet el mapa está oscuro. Enciende la señal y descubre la escalera hacia el arco de la derecha.|Usa la antena de la terraza.|119:4:aerial:light 128:0:hidden:open 132:0:arch:open
`)
