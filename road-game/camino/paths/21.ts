import {scenePath} from '../side-script.ts'
export const cavern=scenePath(21,'La Cueva a la Salida del Valle','El Valle de Sombra de Muerte','De la Sombra a la Feria',`
La entrada húmeda|148
4:34:3 31:45:5 43:72:2 76:109:4 112:145:2
13:0:pool 21:0:shard 38:0:fall:9 68:2:fall:10 89:4:fall:11 129:2:fall:9
tuyo|El bulto azul es tuyo. Lánzalo desde la marca al carro.|El regalo rojo es del guía.|9:3:blueDye:take 15:3:gift:wrong 19:3:wagon:toss:25
volvió|El guía volvió por su farol. Sube al cable, recógelo y vuelve a la entrada.|Busca la luz sobre la cuerda.|39:0:chain:climb:5 43:5:lamp:take 29:3:neighbor:serve
lanzó|El viajero lanzó un saco al muro. Repite su lanzamiento antes de llegar al borde.|Suelta el saco antes de la pared.|57:2:sack:take 70:2:cracked:throw
entró|La niña entró en la casa de piedra. Pasa tras ella y salta sobre la estrella.|El túnel lleva al agua.|82:4:house:open 77:0:tunnel:wrong 103:4:star:bounce
escudo|Alza el escudo azul y pasa bajo las piedras.|El cinturón no cubre la cabeza.|118:2:shield:protect 124:2:belt:wrong 139:2:rock:guard

Las capas de pizarra|148|3|9
1:43:9 12:76:6 35:101:3 108:127:3 130:146:4
18:6:brick 32:6:cracked 77:3:chest 127:0:fall:8
rey|Saluda al rey y repite sus saltos sobre la pizarra. Rompe el ladrillo inferior con la cabeza.|Busca al hombre con corona.|11:9:king:echo 18:9:guard:wrong 24:6:brick:bump
llegué|Llegué al segundo piso. Sube por la cuerda por última vez y baja por la rampa.|La cuerda sale del suelo de piedra.|41:6:chain:climb:9 43:9:slope:slide:63
la oreja|Cura la oreja del conejo. Recoge la venda y mantén Acción a su lado.|El ratón no está herido.|70:0:bandage:take 78:3:mousePet:wrong 86:3:rabbit:pull:1.2
enojado|El dragón enojado te sigue. Salta las cajas y busca refugio.|Corre sin parar hacia el arco.|94:0:dragon:chase 113:3:crate:land 125:3:arch:land
celebró|El pueblo celebró la victoria. Haz sonar las dos campanas con la cabeza.|Busca las campanas encima de la piedra.|132:4:bell:bump 143:4:bell:bump

El obelisco|127
5:31:3 22:62:6 36:71:9 62:83:5 84:121:2 58:65:12
30:3:chain:9 62:12:shard 92:2:chest
entonces|Espera bajo la roca hasta que caiga el sol. Entonces abre el pasadizo.|Detente en la sombra antes de seguir.|12:3:rock:wait:1.6 23:3:sunset:walk 28:3:hidden:open
llegaron|Llegaron los viajeros. Sube por la cuerda y guía al grupo hasta la columna.|Usa el cable del lado seco.|30:3:chain:climb:9 46:9:neighbor:walk 53:9:flag:land
red|Recoge la red, baja al túnel y lánzala contra la telaraña.|Lanza la red a unos pasos de la pared.|55:9:net:take 56:0:seed:tiny 67:0:branch:crawl 78:0:web:throw
trabajó|El cantero trabajó toda la noche. Empuja su estatua sobre la placa.|Empieza a la izquierda de la estatua.|91:2:statue:push:104 110:2:lever
cuestan|Las provisiones cuestan cinco monedas. Atráelas al imán y paga al mercader.|Reúne las cinco con el imán.|114:2:magnet:take 120:2:coin:harvest 125:0:shop:pay:5

La viga|142
3:30:3 28:56:5 55:89:2 88:116:4 119:140:3
19:0:shard 76:0:ladder:2 104:4:fall:11 132:3:chest
almuerzo|Come el pan del almuerzo, rompe la caja y hazte pequeño para buscar el atajo.|La jarra no te da fuerza.|7:3:bread:power 13:3:jug:wrong 22:3:crate:smash 10:0:seed:tiny 18:0:branch:crawl
fiebre|Los niños tienen fiebre. Libera los globos para que puedan bajar al médico.|Activa una estrella por niño.|35:5:star:rescue 51:5:star:rescue
el viajero|El viajero levanta la viga. Corre con la piedra lisa y sujeta la puerta.|Deja la piedra en la placa.|61:2:stone:take 69:2:neighbor:wait:.7 83:2:pad:dash:4 90:4:door:balance
salir|Entra en la caseta y activa la estrella para salir por detrás.|La salida está tras la caseta.|96:4:house:open 104:4:star:bounce 115:4:door:walk
encontrar|Para encontrar la escalera oculta enciende las dos antorchas.|No sigas el reflejo del agua.|121:3:darkLamp:light 127:0:water:wrong 135:3:darkLamp:light 140:3:hidden:open

Las grietas de luz|132
4:38:3 17:64:6 43:86:9 64:108:12 89:130:15
13:0:fall:9 41:6:fall:14 72:9:fall:16 91:12:fall:20 119:15:fall:23
seguro|Ponte el casco para pasar seguro por el primer canal.|El sombrero no detiene las piedras.|7:3:helm:protect 11:3:hat:wrong 24:6:rock:guard
cansado|Estás cansado. Descansa en rojo y sigue en verde hasta el banco.|Espera la señal.|33:6:signal:traffic 47:9:chair:wait:.8
el compañero|El compañero de viaje salta dos veces. Síguelo hasta la repisa.|Espera al viajero de la mochila.|58:9:neighbor:echo 70:12:bag:land
la mano|Lleva agua limpia a la clínica para lavar la mano del niño.|El aceite mancha.|79:12:water:take 85:12:oil:wrong 99:15:hospital:serve
la medicina|Busca la medicina y mantén Acción para curar al guía antes de salir al sol.|Usa el frasco marcado.|107:15:medicine:take 119:15:injured:pull:1 128:15:sunrise:land
`)
