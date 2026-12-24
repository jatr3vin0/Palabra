import {depthPath} from '../depth-script.ts'
export const shadow=depthPath(20,'El Valle de Sombra de Muerte','El Valle de la Humillación','De la Sombra a la Feria',['Dos luces','El camino bajo','La crecida','Grietas de vapor','Los faroles gemelos'],`
paciente|Sé paciente. Descansa bajo el pino hasta ver el último rayo de sol.|El tronco no da sombra.|9:1.5:pine:press:rest 9:-1.5:log:miss 21:0:sunset
jugar|Vamos a jugar. Salta sobre el resorte y vuela sobre el agua hasta la pelota.|Usa el resorte azul.|8:-1.5:spring:jump:bounce 8:1.5:stump:miss 17:0:pool 23:1:ball
salió|El niño salió de casa. Entra por su puerta y salta a la estrella que dejó.|Busca la casa pequeña.|9:1.5:house:door 9:-1.5:castle:miss 20:0:star:jump:torch
bajó|La luz bajó al río. Salta de la piedra al islote bajo.|Empieza por la piedra iluminada.|9:-1.5:stone:jump 9:1.5:stump:miss 17:0:island:jump 24:1:lamp
escuchó|¿Qué escuchó el guardia? Salta para tocar la campana sobre tu cabeza.|La señal no es el tambor.|10:1.5:bell:jump:ring:1.4 10:-1.5:drum:miss 21:0:guard
medicina|Busca la medicina en el frasco y mantén Acción para curar a la niña.|El aceite no sirve de medicina.|8:-1.6:medicine:press:bandage 8:1.6:oil:miss 19:1.3:hurtGirl:heal:torch
deporte|Practica el deporte de salto largo. Usa el resorte para pasar la poza.|Empieza en el banderín.|7:1.4:flag 14:0:spring:jump:bounce 22:-1.5:pool
puerto|Entra por la caseta del puerto y salta hacia la estrella del muelle.|La escuela queda lejos del agua.|8:-1.5:house:door 8:1.5:school:miss 15:0:dock 23:1.4:star:jump:torch
isla|Cruza por las piedras hasta la isla de la palmera.|No saltes al tronco.|8:1.6:stone:jump 8:-1.6:log:miss 15:.4:rock:jump 23:-1.5:palm
llegar|Para llegar al arco toma la ruta del oeste y sube la cuerda.|El este lleva al río.|8:-1.5:west 8:1.5:east:miss 16:0:chain:jump:wind 23:1:arch
ganó|El guía ganó una luz. Recógela y cruza las espinas hasta el arco.|Elige la lámpara encendida.|8:1.5:lamp:press:aura 8:-1.5:darkLamp:miss 15:0:thorn:shield 22:1:arch:press
equipo|Salva al equipo de rescate. Activa cada estrella para liberar un globo.|Busca los dos globos entre las rocas.|8:-1.4:balloon:press:free 19:1.4:balloon:press:free
ejército|Busca el escudo del ejército para resistir la ola.|No elijas el saco.|9:1.6:shield:press:aura 9:-1.6:sack:miss 19:0:water:shield
pastor|Salta como el pastor sobre las dos ovejas y alcanza la salida.|Imita al hombre del bastón.|7:-1.5:shepherd 14:0:sheep:jump 22:1.3:sheep:jump
premio|Tu premio está en el arco. Toma el imán, atrae cinco monedas y abre el desagüe.|La llave no atrae monedas.|7:1.5:magnet:press:magnet 7:-1.5:key:miss 14:0:coin:touch:five 22:-1.5:valve:press:drain
llamó|El guardia llamó dos veces. Repite la señal saltando bajo ambas campanas.|Salta antes de pasar por debajo.|9:-1.5:bell:jump:ring:1.4 20:1.5:bell:jump:ring:1.4
maestro|El maestro sujeta el interruptor. Corre hasta la placa de la escuela.|Evita la del mercado.|8:1.5:teacher:press:dash 17:0:school:dash 17:-1.6:shop:miss
a veces|A veces sale vapor. Espera en el hueco y cruza solo con luz verde.|Mantén Acción junto a la señal roja.|8:-1.5:chair:press:rest 18:0:signal:green 24:1.2:vent
perderse|Para no perderse hay que mirar el mapa y subir por la cuerda al norte.|El libro no muestra el camino.|8:1.5:map:press:map 8:-1.5:book:miss 15:0:north 23:-1.4:chain:jump:wind
carretera|La carretera está rota. Salta por las losas hasta la señal de salida.|Busca el tramo de piedra.|8:-1.5:rock:jump 8:1.5:pool:miss 16:0:stone:jump 23:1.3:sign
rápido|Corre rápido para escapar de la roca. Salta las cajas de la grieta.|Elige la salida junto a la luz.|7:1.5:boulder:touch:pursuit 15:0:crate:jump 23:-1.6:lamp:press:free
la posada|Busca la posada entre los faroles. Entra y salta hasta la estrella.|La capilla no es la posada.|9:-1.6:hotel:door 9:1.6:chapel:miss 20:0:star:jump:torch
animal|Llama al animal que rebuzna y rebota sobre su lomo hasta el farol.|El caballo relincha.|7:1.3:whistle:press 15:0:donkey:jump:bounce 15:-1.6:horse:miss 23:1.5:lamp
la boca|Enjuaga la boca del herido. Trae agua y mantén Acción junto a él.|Usa agua limpia de la fuente.|9:-1.5:fountain:press:jug 9:1.5:salt:miss 19:1.5:injured:heal
doler|El hambre puede doler. Reparte el pan entre los dos viajeros.|Busca el pan y no las piedras.|8:1.6:bread:press:bread 8:-1.6:rock:miss 15:0:child:deliver 23:-1.5:mother:deliver
`,[[3,9,-1.5,'capGem'],[10,22,1,'bayGem'],[21,20,0,'capGem'],[14,22,-1.5,'chest']])
