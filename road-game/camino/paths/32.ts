import {scenePath} from '../side-script.ts'
export const abyss=scenePath(32,'El Precipicio del Error','Los Montes Deleitables','El Castillo y los Montes',`
Las grietas doradas|91|3|4
2:18:4 19:24:6:7 24:34:6 30:63:8 15:69:12 7:63:16 33:88:20
13:0:shard 17:4:net 39:4:ladder:8 75:20:mana
reconocer|Debes reconocer el sello de la carta y entregarla a la paloma que lo lleva.|Busca la carta junto a la insignia.|8:4:crest 15:4:mail:take 21:6:stone:land 29:6:dove:bird
suponer|No basta con suponer el camino. Guía la luciérnaga al farol del rellano.|Elige el insecto luminoso.|35:8:firefly:take 43:8:bee:wrong 55:8:darkLamp:light
torre|Gira la rueda de la torre y sube por las escaleras hasta el banderín.|Usa la rueda y no el reloj.|61:8:gear 49:12:steps:climb:16 36:16:flag:land
mina|Ilumina la mina y usa la carga mágica para abrir el muro agrietado.|Elige el farol del túnel.|20:16:darkLamp:light 12:16:sparkBomb:take 29:16:cracked:blast 42:16:hidden:open
los celos|Los celos despiertan al dragón. Huye por encima de los sacos hasta la cornisa.|Busca el primer escalón de la derecha.|45:16:dragon:chase 58:20:sack:land 78:20:crate:land 86:20:arch:walk

La escalera partida|63
2:55:4 13:61:8 11:51:12 2:21:16 22:35:16:7 36:49:16 17:61:20 14:60:24 3:49:28
16:4:net 27:8:net 48:16:shard 38:24:chest
estudiar|Para estudiar las grietas recoge el informe y séllalo arriba.|Elige el documento del geólogo.|8:4:book:wait:1 22:4:paper:take 39:8:stamp:stamp
bolsa|Recoge la bolsa de plata. Lánzala desde el borde dorado al carro.|Lanza desde la derecha.|56:8:bag:take 28:12:wagon:toss:34
el compromiso|Cumple el compromiso de liberar a los dos viajeros. Lanza las estrellas sobre el vacío.|Llega a cada marca antes de actuar.|16:12:star:rescue 30:16:star:rescue
plata|Recupera la plata con el imán y guarda las cinco monedas en el cofre.|El oro no es el objetivo.|40:16:magnet:take 55:20:coin:harvest 46:24:chest:open
la salvación|El botiquín es la salvación de los heridos. Llévalo al puesto alto.|Busca la cruz en el frasco.|35:24:medicine:take 43:24:bottle:wrong 21:28:hospital:serve 8:28:wave:bow

Las sombras del canal|164
2:55:4 19:75:8 34:90:12 79:119:16 120:160:4
17:4:fall:13 37:8:fall:17 58:12:fall:21 98:16:fall:25 136:0:chest
la santidad|La luz de la santidad te protege durante el paso del espino.|Elige la luz que brilla.|9:4:star:protect 15:4:darkLamp:wrong 27:8:thorn:guard
teatro|Entra en el teatro de sombras. Salta para encender la estrella del escenario.|Las escaleras del exterior no llevan al palco.|36:8:door:open 48:12:star:bounce
la eternidad|El reloj de la eternidad no tiene fin. Espera bajo el reloj hasta que desaparezca el sol.|Detente en la zona de sombra.|61:12:clock:wait:2.3 75:12:sunset:walk
el derecho|Los viajeros tienen el derecho de pasar. Empuja la estatua al botón derecho.|Empuja hacia el lado de la luz.|86:16:statue:push:102 114:16:lever
la riqueza|La riqueza de la mina viaja en vagoneta. Baja y salta dos obstáculos con ella.|Salta antes de cada poste.|118:0:wagon:railRun:153 159:4:flag:land

Los pasamanos|96
3:55:4 9:25:8:7 26:78:8 43:94:12 51:87:16 15:67:20 3:47:24
14:4:net 52:8:chair 72:12:net 32:20:net
el rey|Salta con el rey sobre los pasamanos y llévale su corona.|Espera al rey al inicio de la barandilla.|11:4:king:echo 21:8:crown:take 33:8:chair:serve
la confianza|Gana la confianza del herido. Mantén la venda sobre la herida hasta que sane.|Usa Acción para sujetarla.|40:8:bandage:take 50:8:injured:pull:1.4
la traición|La traición soltó al león. Salta las cajas para dejarlo atrás.|No te detengas ante los sacos.|56:8:lion:chase 68:12:crate:land 82:12:sack:land 91:12:arch:walk
la compasión|Demuestra la compasión repartiendo pan a ambos lados del banco.|Comparte la hogaza con los dos.|78:16:bread:take 62:16:child:serve 51:20:neighbor:serve
contar|Cuenta las campanas para contar la historia. Envía el número dos al mensajero.|Son dos campanas en la barandilla.|37:20:bell 27:24:bell 17:24:#2:take 10:24:dove:bird

El último filo|71
2:55:4 18:65:8 26:67:12 14:57:16 4:51:20 19:52:24 27:65:28 43:69:32
31:4:net 53:12:fall:23 48:24:shard 62:32:scope
de hecho|De hecho hay otra salida. Acompaña la luz hasta el arco y enciende el farol.|La luz es una luciérnaga.|9:4:firefly:take 24:4:arch:walk 37:8:darkLamp:light
en definitiva|En definitiva hay que subir. Sella la orden y déjala en el buzón alto.|Recoge la orden en papel.|52:8:paper:take 60:12:stamp:stamp 42:16:slot:serve
levantar|Usa la palanca para levantar la escalera. Alcanza la bandera del viento.|Busca el mecanismo del lado izquierdo.|29:16:lever 16:16:steps:climb:20 9:20:flag:land
el destino|La flecha señala el destino al este. Sube por el cable y toca la señal.|No sigas la del oeste.|26:20:east 19:20:west:wrong 34:24:chain:climb:28 49:28:sign:walk
la apariencia|La apariencia engaña. Ilumina la puerta y descubre la escalera real del mirador.|Evita el espejo.|55:28:lamp:light 60:32:hidden:open 67:32:scope
`)
