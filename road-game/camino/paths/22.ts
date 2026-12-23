import {scenePath} from '../side-script.ts'
export const inn=scenePath(22,'La Posada de Gayo','La Cueva a la Salida del Valle','De la Sombra a la Feria',`
La mesa larga|154
4:46:3 49:85:3 91:119:3 122:150:4
18:3:platter 37:3:platter 76:3:platter 101:3:platter 136:0:chest
suyo|El plato con pan es suyo. Cárgalo y lánzalo al carro desde la marca.|Deja la sopa para Gayo.|7:3:bread:take 13:3:soup:wrong 21:3:plate:take 29:3:wagon:toss:35
egoísta|El ratón egoísta quiere todo el queso. Huye y salta la caja con la última ración.|Salta al mantel y escapa por la derecha.|42:0:mouse:chase 56:3:crate:land 68:3:cheese:take
fútbol|Para jugar al fútbol recoge el balón y lánzalo a través de la red.|La naranja no es un balón.|77:0:ball:take 84:0:orange:wrong 97:0:net:throw
jugador|El jugador tiene que saltar sobre el charco. Rebota hasta la portería.|Cae en el centro del resorte.|106:3:spring:bounce 124:4:net:land
llegaste|Llegaste al comedor. Sube por la cuerda del extremo y toca la campana.|Busca el cable junto al banco.|136:0:chain:climb:4 149:4:bell

Los sacos de harina|145
5:40:3 18:39:6 24:35:9 45:78:3 83:113:4 117:141:3
10:0:stack 13:0:shard 19:3:spring 27:6:spring 32:9:shard 51:0:stairs 132:3:platter
oró|El niño oró antes de la cena. Inclínate junto a él y repite sus dos saltos.|Busca al niño que espera junto al pan.|7:3:child:bow 14:3:bread:echo 19:3:sack:bounce 27:6:sack:bounce
gigante|Despierta al gigante de la despensa. Salta la carga y hazte gigante con la manzana para romper la puerta.|Busca la fruta antes de atravesar la puerta.|41:0:maul:chase 53:3:stack:land 62:3:apple:giant 70:3:cracked:crush
gol|Marca un gol desde la izquierda. Recoge el balón blanco y lánzalo a la red alta.|Usa el balón redondo.|87:4:ball:take 80:0:egg:wrong 102:4:net:throw
peleó|El guardia peleó con el viento. Toma su escudo y cruza la ráfaga.|La escoba no sirve de escudo.|111:0:shield:protect 106:0:broom:wrong 121:3:gust:guard
luego|Primero espera en la sombra y luego entra en la despensa al ponerse el sol.|Descansa al lado de la ventana.|129:3:window:wait:1.7 138:3:sunset:walk 143:0:door:open

La cena suspendida|135
4:39:3 16:43:6 46:75:4 76:109:3 90:131:6
23:0:cage:6 71:4:platter 117:6:platter
campeón|El campeón lleva la bandeja dorada. Toma su luz y cruza las espinas con la cena.|El plato vacío no pesa suficiente.|8:3:star:protect 15:3:meal:take 27:3:thorn:guard 37:3:pad:balance
escucharon|Los cocineros escucharon una campana arriba. Devuelve la bandeja y toca la campana con la cabeza.|Lleva el plato al ascensor.|41:6:plate:take 24:6:lift:serve 18:6:bell:bump
honda|Escoge la cesta honda y lanza el balón por su red.|El plato es plano.|39:3:basket 31:3:plate:wrong 52:4:ball:take 68:4:net:throw
se levantan|Al poner la comida en la balanza se levantan los peldaños. Alcanza la bandera.|Usa la bandeja llena.|81:3:meal:take 76:0:plate:wrong 88:3:pad:balance 95:3:steps:climb:6 108:6:flag:land
costa|Cruza el estanque por las piedras que llevan a la costa.|Evita el fondo mojado.|114:6:stone:land 122:6:rock:land 132:0:sand:land

La repisa del fuego|162
3:37:3 14:56:6 45:67:3 96:125:3 109:143:6 140:161:3
26:0:shard 19:0:ladder:6 46:6:platter
diente|Al niño le falta un diente. Libera los dos globos y abre la trampilla del ratón.|Activa las estrellas y baja por la rampa.|8:3:star:rescue 23:6:star:rescue 34:6:hatch:shutter 38:6:slope:slide:58
la maleta|Carga la maleta y sube al carro. Salta los dos obstáculos del almacén.|La cesta se queda en la cocina.|62:0:bag:take 67:3:basket:wrong 71:0:wagon:railRun:101
ruta|Sigue la ruta alta. Sube por la cadena hasta el mapa.|Mira sobre el pasillo.|111:0:chain:climb:6 119:6:map:walk
buscar|Para buscar la escalera secreta usa la vela del estante.|La lámpara está apagada.|125:6:candle:light 134:6:hidden:open
peligroso|Es peligroso despertar al gato. Escapa por encima de los sacos.|Corre hacia la puerta.|139:0:cat:chase 151:3:sack:land 160:3:gate:walk

Las mesas de Gayo|124
2:29:3 31:59:4 64:96:3 98:121:4
19:3:platter 48:4:platter 86:3:platter 114:0:chest
barrio|Entra en la casa de Gayo al final del barrio. Salta para ver la estrella.|Busca la puerta de la casa pequeña.|8:3:house:open 15:0:castle:wrong 26:3:star:bounce
la cabeza|Lleva la venda para la cabeza al médico de arriba.|Busca la venda del botiquín.|33:0:bandage:take 39:0:scarf:wrong 53:4:hospital:serve
el pie|Lava el pie del visitante. Trae agua y mantén Acción para ayudarlo.|No uses leche.|66:3:water:take 74:3:milk:wrong 87:3:injured:pull:1.1
ganado|Llama al ganado con la campana y rebota en la vaca. Comparte la cena con Gayo.|La oveja está dormida.|94:0:bell 99:0:sheep:wrong 105:4:cow:bounce 113:4:meal:take 120:4:table:serve
`)
