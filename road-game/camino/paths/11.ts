import {depthPath} from '../depth-script.ts';
export const rampart=depthPath(11,'El Camino del Muro de la Salvación','El Cuarto del Hombre del Rastrillo','La Cruz y la Colina',['Las troneras','El adarve','Los rodillos','La muralla rota','El último arco'],`
cero|Vacía el saco en el cuenco y salta al bloque cero.|Sin monedas en el saco quedan cero.|8:-1.6:bag:press:empty 8:1.6:coin:miss 18:1.6:#0:jump:coins:1.3
martes|Elige el martes y frena antes de pasar por la abertura pequeña.|El lunes va antes del martes.|8:1.6:@martes:door:lift 8:-1.6:@lunes:miss 18:-1.6:tunnel:press:bow
cuatro|Salta bajo el cuatro y sigue las cuatro monedas hasta la caja.|Elige el cuatro, no el nueve.|8:-1.6:#4:jump:coins:1.3 8:1.6:#9:miss::1.3 22:1.6:chest:press:treasure
viernes|Entrega el paquete del viernes antes del fin de semana.|El sábado ya es fin de semana.|8:1.6:gift:touch:gift 16:-1.6:@viernes:deliver:lift 16:1.6:@sábado:miss 23:0:bell:jump:song
siete|Golpea el siete y rebota en el tambor para alcanzar la torre.|El uno no tiene barra horizontal.|9:1.6:#7:jump:coins:1.2 9:-1.6:#1:miss::1.2 16:0:drum:jump:bounce 19:-1.3:star:jump:torch:1
hoy|Lleva el mensaje de hoy por lo alto de la muralla.|El mensaje de ayer ya llegó.|9:-1.7:@hoy:touch:mail 9:1.7:@ayer:miss 21:-1.6:slot:deliver:torch
diez|Reúne dos grupos de cinco y salta al diez.|Cinco y cinco suman diez.|8:1.5:#5:touch:coins 15:-1.5:#5:touch:coins 22:1.5:#10:jump:coins:1.1 22:-1.5:#15:miss::1.1
febrero|Tira de la palanca de febrero y recoge la hoja de veintiocho días.|Enero tiene treinta y un días.|8:-1.5:@febrero:press:lift 8:1.5:@enero:miss 18:1.5:@28:jump:paper 18:-1.5:@31:miss
hace sol|Hace sol. Abre la puerta iluminada y seca el paño.|La luna deja el paño mojado.|9:1.6:sunGate:door:torch 9:-1.6:moonGate:miss 17:0:linen:jump:linen 23:-1.6:redLine:deliver:dry
catorce|Salta al catorce y toca las dos campanas de la torre.|Busca el uno delante del cuatro.|8:-1.6:#14:jump:coins:1.3 8:1.6:#41:miss::1.3 15:0:bell:jump:song 22:1.6:bell:jump:song
mayo|Abre el paso de mayo y riega las flores antes del rodillo.|Abril tiene otro paso.|8:1.6:@mayo:press:halt 8:-1.6:@abril:miss 15:0:jug:touch:jug 22:-1.6:flower:deliver:grow
nieve|Recoge nieve y congela el charco. Frena sobre la marca.|La arena no congela el agua.|8:-1.6:snow:touch:ice 8:1.6:sand:miss 16:1:pool:wide:ice 23:0:pad:press:stop
nuevo|Lanza el cántaro nuevo al carro desde la raya dorada.|El viejo está agrietado. Toca para lanzar.|9:1.6:jug:touch:jug 9:-1.6:cracked:miss 20:-1.5:wagon:toss:halt
sucio|Recoge el paño sucio y lánzalo a la bañera.|La ropa limpia ya está colgada.|8:-1.6:dirty:touch:dirty 8:1.6:linen:miss 19:1.6:bath:toss:clear
diecisiete|Golpea el diecisiete. Desvía el rodillo con la placa.|Busca un uno y un siete.|9:1.6:#17:jump:coins:1.3 9:-1.6:#71:miss::1.3 18:-1.6:pad:press:halt
agosto|Abre el paso de agosto y salta a la cornisa con el resorte.|Julio llega antes.|9:-1.5:@agosto:press:lift 9:1.5:@julio:miss 17:1.5:spring:dip:bounce 20:1.5:star:jump:coins:1.1
seco|Busca el sendero seco. Lleva la leña a la estufa.|El paso azul está mojado.|8:1.6:sand:dip:dry 8:-1.6:pool:miss 15:0:boards:touch:boards 23:-1.6:fire:deliver:torch
primavera|Planta en primavera y cruza el hueco sobre las flores.|La nieve pertenece al invierno.|9:-1.6:seed:press:grow 9:1.6:snow:miss 16:0:flower:jump:bounce 20:1.5:flower:jump:bounce
cómo|¿Cómo enviarás la carta? Llévala al palomar y salta junto al ave.|La jaula vacía no puede llevarla.|8:1.6:mail:touch:mail 17:-1.6:dove:jump:flight 17:1.6:cell:miss 23:0:slot:deliver:halt
veinte|Activa dos decenas y salta al veinte para abrir el arco.|Diez y diez suman veinte.|8:-1.5:#10:press:coins 15:1.5:#10:press:coins 22:0:#20:jump:lift:1.1 22:2:#12:miss::1.1
diciembre|Lleva la rama de diciembre al pino del último arco.|Busca el mes que cierra el año.|8:1.5:@diciembre:door:branch 8:-1.5:@noviembre:miss 19:-1.6:pine:deliver:torch
cuándo|¿Cuándo sale la luna? Espera al atardecer y entra por la noche.|El amanecer trae el sol.|9:-1.5:sunset:press:night 9:1.5:sunrise:miss 20:1.5:moonGate:door:halt
tengo|Tengo un billete. Súbete a la vagoneta y salta las dos barreras.|Recoge el billete y salta dos veces.|6:-1.6:card:touch:card 10:0:wagon:deliver:cart 16:0:crate:jump:pop 23:0:crate:jump:pop
dice|El guardia dice «toca la campana y entra por el arco».|El tambor suena distinto. Busca la campana.|7:1.6:guard:touch:wave 15:-1.6:bell:jump:song 15:1.6:drum:miss 23:0:arch:door:unlock
`,[[5,16,-1.7,'rampGem'],[8,25,-2,'chest'],[10,4,0,'roller'],[11,13,0,'roller'],[12,5,0,'roller'],[13,24,0,'roller'],[14,13,0,'roller'],[15,20,1.5,'capGem',1.5],[17,4,1,'mana'],[20,4,0,'roller'],[21,9,-1.5,'bayGem'],[21,15,0,'roller'],[23,11,0,'roller']]);
