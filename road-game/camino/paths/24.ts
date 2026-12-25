import {scenePath} from '../side-script.ts'
export const trial=scenePath(24,'El Tribunal de la Feria','La Feria de la Vanidad','De la Sombra a la Feria',`
La escalinata|145|4|9
1:32:9 18:57:6 38:79:3 84:113:3 117:139:4
9:0:ladder:9 22:9:chair 22:6:shard 7:0:burrow:61 61:0:burrow:7
el médico|El médico necesita ayuda. Rescata a los dos pacientes de los globos.|Busca la señal de la clínica.|9:9:hospital:walk 17:9:star:rescue 29:9:star:rescue
la cena|Comparte la cena. Come el pan y rompe las cajas de provisiones.|La taza está vacía.|37:6:bread:power 43:6:jug:wrong 52:6:crate:smash
bonito|Elige el farol bonito de colores. Usa su luz para cruzar las espinas.|El otro no tiene luz.|60:3:lamp:protect 66:3:darkLamp:wrong 75:3:thorn:guard
los zapatos|Busca los zapatos reforzados y pisa los cristales.|El sombrero no protege los pies.|84:0:boot:protect 90:0:hat:wrong 103:3:ice:guard
loco|El carro loco se soltó. Salta la carga y corre al banco.|Pasa sobre los sacos.|110:0:wagon:chase 122:4:sack:land 137:4:chair:land

Las tribunas|154
3:23:2 25:54:4 38:50:7 55:78:2 80:112:4 106:152:6
30:4:chair 44:7:shard 73:2:pendulum 95:4:chair 131:6:pendulum
planear|Antes de planear la defensa toma el mapa y pásaselo a la paloma.|La carta está en blanco.|9:2:map:take 13:2:paper:wrong 20:2:vine:swing:34 40:4:dove:bird
el pescado|Toma el pescado de la bandeja y rompe la caja del muelle.|El pan es de los guardias.|49:4:fish:power 54:4:bread:wrong 66:2:crate:smash
la fiebre|Lleva agua fría a la clínica para bajar la fiebre.|El café está caliente.|76:2:water:take 80:0:coffee:wrong 94:4:hospital:serve
clima|El clima cambió. Aprovecha la corriente de aire para subir a la cornisa.|Busca el viento y no el fuego.|108:4:gust:float:7 101:4:fire:wrong 121:6:cloud:land
lindo|La lámpara del dibujo lindo protege del espino. Toma su luz.|La luz está en la flor.|132:6:flower:protect 137:6:stump:wrong 149:6:thorn:guard

La balanza|142
4:43:3 30:53:6:5 52:81:3 86:124:4 103:134:6
27:3:pad 41:6:chest 72:0:chair 119:6:pendulum
el precio|El precio es de cinco monedas. Usa el imán y mueve la pesa hasta la placa.|Empuja el peso desde el lado izquierdo.|7:3:magnet:take 14:3:coin:harvest 20:3:statue:push:27 35:6:shop:pay:5
cocinar|Para cocinar usa la sartén y el huevo. Come y rompe la caja.|La cubeta no sirve de sartén.|48:6:pan:take 52:0:jug:wrong 63:3:egg:power 78:3:crate:smash
triste|El niño triste se lastimó. Mantén Acción para ayudarlo y luego salúdalo.|Busca al niño sentado.|88:4:injured:pull:1.2 97:4:wave:bow
la talla|Elige la talla tres y usa el abrigo contra el viento.|La talla cinco es grande.|106:4:#3:protect 111:4:#5:wrong 121:6:gust:guard
pronto|Llegaste pronto. Espera a la sombra hasta que se ponga el sol.|Busca el banco cubierto.|128:6:chair:wait:1.8 139:0:sunset:walk

Los tres golpes|185
3:48:3 23:48:6 55:76:3 128:152:3 144:182:6 163:180:9:5
20:3:meal 50:0:mana 176:9:shard
la alegría|Comparte la alegría dando pan a dos viajeros. Salta la onda de la primera baldosa.|Salta cuando llegue la raya roja.|7:3:bread:take 14:3:child:serve 22:3:neighbor:serve 30:3:pad:gavel 39:6:steps:bounce
amargo|El café amargo te da fuerza. Rompe la caja y evita el segundo golpe.|El jugo es dulce.|50:0:coffee:power 47:0:juice:wrong 58:3:crate:smash 68:3:pad:gavel 75:3:steps:bounce
rico|El mercader rico te presta su carro. Supera las dos barreras.|Sube al carro y salta las vallas.|79:0:shop:walk 85:0:wagon:railRun:123
cobarde|No seas cobarde. Escapa del león y salta la última onda.|Aléjate del león y salta al llegar la luz.|127:0:lion:chase 137:3:crate:land 148:3:pad:gavel 157:6:steps:bounce
honesto|El testigo honesto señala dos globos. Libera a sus amigos y toma la llave.|Lanza las estrellas y sube la escalera.|162:6:star:rescue 170:6:star:rescue 180:6:bigKey:take

El pasaje del veredicto|125
2:31:3 14:61:6 32:61:9 56:87:6 82:124:3 102:124:6
29:0:burrow:79 79:0:burrow:29 66:0:chest
difícil|Abre la puerta difícil con la llave grande y levanta la escalera hasta la bandera.|La llave pequeña no gira.|6:3:bigKey:take 11:3:key:wrong 19:3:lock:unlock 23:3:steps:climb:6 29:6:flag:land
opinar|Antes de opinar guía la luciérnaga hasta la lámpara del testigo.|La abeja no ilumina el texto.|37:6:firefly:take 43:6:bee:wrong 56:9:darkLamp:light
quizás|El mensaje dice «quizás». Recógelo y séllalo en la torre.|Busca el papel y no el libro.|62:6:paper:take 68:6:book:wrong 81:6:stamp:stamp
corto|Busca el camino corto. Salta por las piedras hasta la puerta pequeña.|El camino largo pasa por el arco.|88:3:stone:land 94:3:rock:land 101:3:door:open
sin duda|Sin duda la paloma blanca lleva el veredicto. Entrégale la carta.|El cuervo no lleva el sello.|106:3:mail:take 113:6:crow:wrong 118:6:dove:bird
`)
