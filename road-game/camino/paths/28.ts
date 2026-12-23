import {scenePath} from '../side-script.ts'
export const garden=scenePath(28,'El Río de Dios','El Pilar de Sal','Las Tentaciones del Camino',`
El huerto|147
4:31:3 32:53:4 69:98:3 102:122:4 125:145:3
18:0:apple 21:0:shard 37:4:thorn 85:0:chest
cuidado|Ten cuidado con las ramas. Ponte el casco y pasa por el jardín.|El sombrero se rompe.|8:3:helm:protect 14:3:hat:wrong 26:3:branch:guard
regla|Lee la regla del muelle y entrega el aviso al pájaro antes de embarcar.|Busca el cartel del puerto.|36:4:sign:wait:.7 44:4:mail:take 49:4:dove:bird 53:4:raft:ferry:71
el éxito|Para alcanzar el éxito toma la luz y cruza las espinas sin tocar el agua.|La rama seca no da luz.|74:3:star:protect 80:3:branch:wrong 92:3:thorn:guard
letra|Guía la luciérnaga a la lámpara y busca cada letra de LUZ en orden.|Empieza por la ele.|101:0:firefly:take 107:4:lamp:light 111:4:L:spell 116:4:U:spell 121:4:Z:spell
frase|Termina la frase del libro y sella el papel en la torre.|El mapa no contiene la frase.|127:3:book:wait:.7 134:3:paper:take 143:3:stamp:stamp

La isla redonda|136
3:27:3 58:89:3 90:132:4
15:0:sprout 48:0:shard 65:0:pool 102:4:chest
sembrar|Para sembrar toma la semilla, planta la flor y rebota hacia la balsa. Salta en verde.|Toca el muelle verde en el extremo del recorrido.|8:3:seed:take 15:3:soil:plant 21:3:flower:bounce 27:3:raft:loop:60
el error|Corrige el error del aviso y entrega el papel al ave cuando pase.|Borra la marca antes de enviarlo.|65:3:chalk:take 71:3:paper:take 76:3:dove:bird
el trabajador|El trabajador salta dos veces al acabar. Imítalo y toca la campana.|Busca al trabajador junto al molino.|84:3:neighbor:echo 96:4:bell
el salario|Reúne el salario de cinco monedas con el imán y deposítalo en la bolsa.|El martillo no atrae metal.|101:4:magnet:take 106:4:stick:wrong 111:4:coin:harvest 118:4:bag
dirigir|Para dirigir la balsa mira al este. Sube por la cuerda al puesto del guía.|La señal del oeste apunta al huerto.|123:0:east 117:0:west:wrong 128:0:chain:climb:4 132:4:flag:walk

Las cajas flotantes|146
3:29:3 23:61:6 47:93:3 76:96:6 117:141:4
13:0:crate 49:0:crate 65:3:stairs 88:0:crate 130:4:mana
la limosna|Entrega la limosna de pan a la niña y al anciano del huerto.|Busca pan en la cesta.|8:3:bread:take 16:3:child:serve 28:6:neighbor:serve
congregarse|Para congregarse en el huerto espera al niño y corre al botón de reunión.|Corre en cuanto se reúna la gente.|35:6:child:wait:.7 51:6:pad:dash:4 59:6:bell
el ministerio|Lleva la medicina del ministerio a la clínica sobre el embarcadero.|Evita la botella de vino.|65:3:medicine:take 73:3:bottle:wrong 87:6:hospital:serve
el mundo|El mundo está en el mapa. Llama a la balsa y llévalo al otro lado.|Embarca después de tocar la campana.|92:3:map:take 95:0:bell 100:0:raft:ferry:121 127:4:table:serve
lengua|La lengua de la campana está trabada. Salta dos veces bajo las campanas.|Toca ambas con la cabeza.|133:4:bell:bump 140:4:bell:bump

La rueda de retorno|147
3:36:3 19:44:6:3 45:71:4 73:109:3 99:126:6 126:144:3
34:0:mill 45:0:dock 91:0:dock 117:0:chest
el relámpago|El relámpago revela la escalera. Enciende la lámpara y gira la rueda del río.|Sube al escalón iluminado.|8:3:darkLamp:light 25:6:hidden:open 34:0:gear:balance
cocina|Entra en la cocina. Come sopa y rompe el cajón del fogón.|Elige la olla caliente.|48:4:pot 56:4:soup:power 65:4:crate:smash
la creación|Cuida la creación. Planta una flor, riégala y rebota sobre sus pétalos.|No plantes una piedra.|74:3:seed:take 79:3:soil:plant 85:3:water:take 95:3:flower:bounce
sala|Entra en la sala por la puerta alta y salta sobre la estrella del techo.|La puerta baja da al molino.|104:6:door:open 109:0:door:wrong 121:6:star:bounce
ganar|Para ganar el paso del espino toma el escudo que brilla.|El plato solo refleja la luz.|130:3:shield:protect 135:3:plate:wrong 143:3:thorn:guard

Los dos muelles|145
3:28:3 61:95:3 88:116:6 114:142:3
23:0:dock 47:0:shard 66:3:lamp 99:6:chest
caer|Para no caer al agua salta de piedra en piedra y desembarca cuando el muelle brille.|Toca para saltar al llegar a la isla.|8:3:stone:land 16:3:rock:land 25:3:raft:loop:63
papel|Guía la luz hasta la lámpara para leer el papel de la orilla.|La abeja no brilla.|67:3:firefly:take 74:3:darkLamp:light 81:3:paper:take
la razón|Busca la razón del mensaje en el libro y sella tu respuesta en la torre.|Lee la página antes de sellar.|90:3:book:wait:.7 94:6:paper:take 102:6:stamp:stamp
el propósito|Comunica el propósito del viaje. Da el mensaje al ave blanca.|El cuervo no conoce el destino.|110:6:mail:take 119:3:dove:bird
caja|Recoge la caja y lánzala al carro desde la marca dorada del muelle.|Sube al borde de la isla para lanzar.|124:3:crate:take 133:3:wagon:toss:139
`)
