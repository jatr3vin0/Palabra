import {scenePath} from '../side-script.ts';
export const hillCross=scenePath(12,'La Cruz','El Camino del Muro de la Salvación','La Cruz y la Colina',`
La primera pendiente|136
2:15:2 15:27:4 24:42:6 43:56:4 58:76:2 79:101:3.6 104:123:2 125:136:4
20:0:chain:6 42:6:chest 85:0:crate 102:0:crate
niña|Imita los dos saltos de la niña y sube con ella a la terraza.|Salta junto a la niña y sube los peldaños.|8:2:child:echo 19:4:flag:land
aquí|«Aquí», dice el guía. Salta hasta su señal y toca la campana.|Busca la mano que te llama.|31:6:wave 36:0:sign:wrong 49:4:bell:bounce
como|Di «como pan» y salta sobre las cajas después de comer.|La jarra es para beber.|62:2:bread:power 68:2:jug:wrong 74:2:crate:smash 86:3.6:crate:smash
obedece|Obedece al guía. Detente ante el rojo y avanza en verde.|Espera la luz verde.|95:3.6:guard:wait:.6 109:2:signal:traffic
grande|Hazte grande con la fruta y derriba el muro del huerto.|La semilla te haría pequeño.|116:2:seed:wrong 121:2:apple:giant 131:4:cracked:crush

El viñedo|137
5:26:3 26:38:5.2 40:61:3 63:81:2 84:99:4 100:117:2 122:135:3.5
30:5.2:shard 19:0:chain:3 75:0:ladder:2 102:0:chest
debajo|Busca debajo de la parra y lleva las uvas hasta el lagar.|Baja al pie de la parra.|9:3:leaves:wrong 16:0:grape:take 33:5.2:barrel:serve
come|El conejo come hierba. Arráncala y dale de comer.|Las uvas se quedan en el lagar.|44:3:leaves:pull 50:3:grape:wrong 59:3:rabbit:serve
detrás|Entra por detrás de la puerta del viñedo y abre el cerrojo.|Busca la entrada baja.|69:0:hidden:open 76:2:lever:latch:1
jugamos|Jugamos a saltar. Llega por la cuerda y rebota con los niños.|Pulsa ↓ en la cuerda y aterriza junto a los niños.|80:2:vine:swing:90 97:4:child:bounce 111:2:child:bounce
recto|Sigue recto por el pasillo bajo hasta el letrero.|No subas al altillo. Busca la flecha recta.|117:0:east 124:3.5:north:wrong 133:0:sign:walk

El viento del monte|144
4:18:2 11:42:7 45:57:4 63:78:2 80:92:3 96:117:1.8 121:142:6
27:7:shard 16:2:lift:7 59:0:crate 91:0:crate 130:0:ladder:6
muy|Salta muy alto. Sube con la corriente hasta la nube.|Sube por el viento o toma el ascensor.|13:2:gust:float:7 35:7:cloud:land
abre|Encuentra la llave y abre la cancela del monte.|La cuadrada no entra en esta cerradura.|50:4:arrowKey:take 57:4:squareKey:wrong 66:2:lock:unlock
perdición|Escapa del camino de perdición. Corre delante de la roca y salta los obstáculos.|La roca rueda deprisa. Busca el refugio.|74:2:boulder:chase 87:3:crate:land 99:1.8:crate:land 111:1.8:grotto:walk
escribe|Escribe una carta con la pluma y dásela a la paloma.|El pincel es para pintar.|120:0:feather:take 109:0:broom:wrong 127:0:paper:stamp 135:0:dove:bird
voy|Di «voy arriba». Sube por la cadena hasta el mástil.|La flecha hacia abajo vuelve al valle.|124:0:south:wrong 130:0:chain:climb:6 141:6:flag:land

La hondonada|143|2|6
0:18:6 35:55:2 56:73:4 77:89:2 92:116:3.8 118:136:2
42:0:ladder:2 75:0:chest 100:0:crate
nunca|El pozo nunca se seca. Deslízate hasta él y saca agua dos veces.|Toma la pendiente y baja al pozo.|15:6:slope:slide:31 35:0:well:fill 41:0:jug:serve 35:0:well:fill
por qué|¿Por qué no crece la flor? Busca agua y riega la tierra seca.|La tierra seca necesita agua.|45:2:jug:take 49:2:sand:wrong 61:4:soil:pour 71:4:flower:land
comer|Lleva algo de comer al niño del arco.|La pluma no se come.|87:2:bread:take 79:2:feather:wrong 97:3.8:child:serve
tiene|El carro tiene una rueda suelta. Devuelve el eje a su lugar.|Busca la pieza redonda.|110:0:gear:take 104:0:boards:wrong 121:2:wagon:serve
nuestro|Nuestro viaje continúa. Libera los dos globos del patio.|Recoge primero la estrella.|126:2:star:take 117:0:balloon:rescue 139:0:balloon:rescue

El claro de la Cruz|132
4:20:2 25:42:3.5 44:65:2 70:87:3.5 89:99:1.7 102:115:6.8
106:0:cross 111:0:hidden 115:0:shard 110:6.8:bell
bailar|Aprende a bailar. Salta al compás del tambor y de la campana.|Cae sobre cada instrumento.|9:2:drum:bounce 19:2:bell:bounce 31:3.5:drum:bounce
mercado|Compra una cesta en el mercado y llévala al puesto de uvas.|Busca el toldo del mercado.|39:3.5:shop:buy:3 33:0:house:wrong 53:2:grape:serve
reír|Haz reír al niño con la pluma y salta dos veces con él.|Elige la pluma suave.|63:2:feather:take 55:2:rock:wrong 77:3.5:child:serve 85:3.5:child:echo
dobla|Dobla a la izquierda junto a la señal y vuelve por el arco inferior.|Regresa por debajo del camino.|97:1.7:sign:land 70:0:arch:walk
espera|Espera en silencio ante la Cruz. Deja caer la carga y camina hasta la luz.|Detente bajo la Cruz hasta que caiga la carga.|106:0:cross:release:2 129:0:star:walk
`);
